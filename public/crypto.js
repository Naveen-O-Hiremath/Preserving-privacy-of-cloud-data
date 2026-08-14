/**
 * Standalone client-side file encryption. Everything here runs entirely in the
 * browser via the Web Crypto API — plaintext, passphrases, and keys never leave
 * the page or touch the server. AES-256-GCM for encryption; PBKDF2-HMAC-SHA256
 * (600,000 iterations, the current OWASP-recommended minimum) to turn a
 * passphrase into a key.
 */
(() => {
  "use strict";

  const MAGIC = "DRIVEGUARD";
  const PBKDF2_ITERATIONS = 600000;

  function arrayBufferToBase64(buf) {
    const bytes = new Uint8Array(buf);
    let binary = "";
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  }

  function base64ToArrayBuffer(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes.buffer;
  }

  async function deriveKeyFromPassphrase(passphrase, salt, iterations = PBKDF2_ITERATIONS) {
    const baseKey = await crypto.subtle.importKey("raw", new TextEncoder().encode(passphrase), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey(
      { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
      baseKey,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }

  async function generateRandomKey() {
    return crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
  }

  async function exportKeyToBase64(key) {
    const raw = await crypto.subtle.exportKey("raw", key);
    return arrayBufferToBase64(raw);
  }

  async function importKeyFromBase64(base64) {
    const raw = base64ToArrayBuffer(base64.trim());
    return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
  }

  function packOutput(header, cipherBuffer) {
    const headerBytes = new TextEncoder().encode(JSON.stringify(header));
    const lenBuf = new Uint8Array(4);
    new DataView(lenBuf.buffer).setUint32(0, headerBytes.length, false);
    return new Blob([lenBuf, headerBytes, cipherBuffer], { type: "application/octet-stream" });
  }

  async function unpackInput(blob) {
    const buf = await blob.arrayBuffer();
    if (buf.byteLength < 4) throw new Error("This doesn't look like a DriveGuard-encrypted file.");
    const dv = new DataView(buf);
    const headerLen = dv.getUint32(0, false);
    if (4 + headerLen > buf.byteLength) throw new Error("This doesn't look like a DriveGuard-encrypted file.");
    const headerBytes = new Uint8Array(buf, 4, headerLen);
    let header;
    try {
      header = JSON.parse(new TextDecoder().decode(headerBytes));
    } catch {
      throw new Error("This doesn't look like a DriveGuard-encrypted file.");
    }
    const cipherBuffer = buf.slice(4 + headerLen);
    return { header, cipherBuffer };
  }

  /**
   * @param {File} file
   * @param {{mode: 'passphrase'|'key', passphrase?: string}} options
   * @returns {Promise<{blob: Blob, downloadName: string, keyBase64: string|null}>}
   */
  async function encryptFile(file, options) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const header = {
      magic: MAGIC,
      v: 1,
      mode: options.mode,
      name: file.name,
      type: file.type || "application/octet-stream",
      iv: arrayBufferToBase64(iv),
    };

    let key;
    let keyBase64 = null;

    if (options.mode === "passphrase") {
      if (!options.passphrase) throw new Error("Enter a passphrase to encrypt with.");
      const salt = crypto.getRandomValues(new Uint8Array(16));
      key = await deriveKeyFromPassphrase(options.passphrase, salt, PBKDF2_ITERATIONS);
      header.salt = arrayBufferToBase64(salt);
      header.iterations = PBKDF2_ITERATIONS;
    } else {
      key = await generateRandomKey();
      keyBase64 = await exportKeyToBase64(key);
    }

    const plainBuffer = await file.arrayBuffer();
    const cipherBuffer = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plainBuffer);
    const blob = packOutput(header, cipherBuffer);

    return { blob, downloadName: `${file.name}.driveguard`, keyBase64 };
  }

  /**
   * @param {File} file
   * @param {{passphrase?: string, keyBase64?: string}} options
   * @returns {Promise<{blob: Blob, downloadName: string}>}
   */
  async function decryptFile(file, options) {
    const { header, cipherBuffer } = await unpackInput(file);
    if (header.magic !== MAGIC) throw new Error("This doesn't look like a DriveGuard-encrypted file.");

    let key;
    if (header.mode === "passphrase") {
      if (!options.passphrase) throw new Error("This file needs a passphrase to decrypt.");
      const salt = new Uint8Array(base64ToArrayBuffer(header.salt));
      key = await deriveKeyFromPassphrase(options.passphrase, salt, header.iterations || PBKDF2_ITERATIONS);
    } else {
      if (!options.keyBase64) throw new Error("This file needs its encryption key to decrypt.");
      key = await importKeyFromBase64(options.keyBase64);
    }

    const iv = new Uint8Array(base64ToArrayBuffer(header.iv));
    let plainBuffer;
    try {
      plainBuffer = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, cipherBuffer);
    } catch {
      throw new Error("Couldn't decrypt — wrong passphrase/key, or the file is corrupted.");
    }

    const blob = new Blob([plainBuffer], { type: header.type || "application/octet-stream" });
    return { blob, downloadName: header.name || "decrypted-file" };
  }

  window.DriveGuardCrypto = { encryptFile, decryptFile, PBKDF2_ITERATIONS };
})();
