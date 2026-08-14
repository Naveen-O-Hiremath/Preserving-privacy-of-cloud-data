"use strict";

const express = require("express");
const { google } = require("googleapis");
const { clientFromSession, isReauthError } = require("../googleClient");
const { scanFolder } = require("../driveScan");
const { analyzeFile, mimeTypeToFriendlyType, deriveSharing } = require("../riskEngine");
const { addEntry } = require("../historyStore");

const router = express.Router();

router.post("/api/scan", async (req, res) => {
  const { folderId } = req.body || {};
  if (!folderId || typeof folderId !== "string") {
    return res.status(400).json({ error: "folderId is required" });
  }

  const oauth2Client = clientFromSession(req.session);
  if (!oauth2Client) {
    return res.status(401).json({ error: "not_connected" });
  }

  const drive = google.drive({ version: "v3", auth: oauth2Client });

  try {
    const folderMeta = await drive.files.get({
      fileId: folderId,
      fields: "id,name",
    });

    const { files: rawFiles, truncated } = await scanFolder(drive, folderId);

    const connectedEmail = req.session.email;
    const files = rawFiles.map((f) => {
      const { sharing, external } = deriveSharing(f, connectedEmail);
      const type = mimeTypeToFriendlyType(f.mimeType);
      const analysis = analyzeFile({ name: f.name, type, sharing, external });
      return {
        id: f.id,
        name: f.name,
        type,
        sharing,
        external,
        webViewLink: f.webViewLink || null,
        modifiedTime: f.modifiedTime || null,
        ...analysis,
      };
    });

    const order = { low: 0, medium: 1, high: 2 };
    const worstLevel = files.reduce((acc, f) => (order[f.level] > order[acc] ? f.level : acc), "low");
    addEntry(req.session.deviceId, {
      type: "scan",
      fileName: folderMeta.data.name,
      mode: worstLevel,
      size: files.length,
    });

    res.json({
      folder: { id: folderMeta.data.id, name: folderMeta.data.name },
      files,
      truncated,
    });
  } catch (err) {
    if (isReauthError(err)) {
      return res.status(401).json({ error: "reauth_required" });
    }
    console.error("scan failed:", err.message);
    res.status(500).json({ error: "scan_failed" });
  }
});

module.exports = router;
