"use strict";

/**
 * Rule-based (not ML) risk analysis. Risk is modeled as
 *   score = (sum of matched content-sensitivity weights) x (exposure multiplier)
 * so a generic, non-sensitive file name never gets flagged just because it's
 * shared broadly — sharing amplifies real content risk, it doesn't invent risk
 * from nothing. See exposureMultiplier() below.
 */

const KEYWORD_GROUPS = [
  {
    label: "Secrets & credentials",
    weight: 5,
    words: ["api key", "apikey", "api_key", "secret key", "secretkey", "secret_key", "client_secret", "private key", "id_rsa", ".pem", ".pfx", ".env", "credentials", "access token", "auth token", "service_account", "aws_secret_access_key", "password"],
    why: "This name suggests it might contain an API key, password, or other credential.",
    actionPublic: "Remove this file from Drive (or revoke/rotate the credential) immediately — anyone with the link can use it as-is.",
    actionExternal: "Revoke or rotate this credential now, then restrict sharing to only the people who truly need it.",
    actionPrivate: "Avoid storing raw credentials in Drive at all — use a secrets manager, and rotate this one if it's ever been shared.",
  },
  {
    label: "ID document",
    weight: 4,
    words: ["passport", "aadhaar", "aadhar", "pan card", "pan_", "pancard", "driving licence", "driving license", "voter id", "national id", "ssn", "social security", "govt id", "government id"],
    why: "Names like this usually point to a government ID document.",
    actionPublic: "Turn off link sharing immediately and switch to specific people only — a public ID scan is a serious identity-theft risk.",
    actionExternal: "Double-check everyone this is shared with actually needs it, and remove anyone who doesn't.",
    actionPrivate: "Consider encrypting it (e.g. a password-protected ZIP) before keeping it in Drive long-term.",
  },
  {
    label: "Financial info",
    weight: 4,
    words: ["salary", "payslip", "pay slip", "income", "bank", "account statement", "bank statement", "credit card", "debit card", "iban", "itr", "tax return", "invoice"],
    why: "Names like this often contain account numbers, income details, or other financial data.",
    actionPublic: 'Switch sharing from "Anyone with the link" to specific people only, right away.',
    actionExternal: "Review who this is shared with and remove anyone who no longer needs it.",
    actionPrivate: "Consider encrypting it before upload if it contains full account or card numbers.",
  },
  {
    label: "Health info",
    weight: 4,
    words: ["medical", "health record", "prescription", "diagnosis", "lab report", "insurance claim", "vaccination"],
    why: "Health-related files are especially sensitive and worth extra protection.",
    actionPublic: 'Switch sharing from "Anyone with the link" to specific people only, right away.',
    actionExternal: "Keep this restricted to only the people who truly need it.",
    actionPrivate: "Consider encrypting it before uploading if possible.",
  },
  {
    label: "Legal / personal document",
    weight: 2,
    words: ["contract", "agreement", "nda", "resume", "cv", "offer letter", "will", "lease"],
    why: "Documents like this can contain personal or legally binding details.",
    actionPublic: "This probably shouldn't be publicly linkable — switch to specific people only.",
    actionExternal: "Double-check who this is shared with, and remove access once it's no longer needed.",
    actionPrivate: "Worth a periodic check that only the right people still have access.",
  },
];

/* ============ mimeType -> friendly type label ============ */
const GOOGLE_APP_TYPES = {
  "application/vnd.google-apps.document": "Google Doc",
  "application/vnd.google-apps.spreadsheet": "Google Sheet",
  "application/vnd.google-apps.presentation": "Google Slides",
  "application/vnd.google-apps.form": "Google Form",
  "application/vnd.google-apps.drawing": "Google Drawing",
  "application/vnd.google-apps.folder": "Folder",
};

const EXACT_MIME_TYPES = {
  "application/pdf": "PDF",
  "application/msword": "DOCX",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "DOCX",
  "application/vnd.ms-excel": "XLSX",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "XLSX",
  "application/vnd.ms-powerpoint": "PPTX",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "PPTX",
  "text/plain": "Text",
  "text/csv": "CSV",
  "application/zip": "ZIP",
};

function mimeTypeToFriendlyType(mimeType) {
  if (!mimeType) return "Other";
  if (GOOGLE_APP_TYPES[mimeType]) return GOOGLE_APP_TYPES[mimeType];
  if (EXACT_MIME_TYPES[mimeType]) return EXACT_MIME_TYPES[mimeType];
  if (mimeType.startsWith("image/")) return "Image";
  if (mimeType.startsWith("video/")) return "Video";
  if (mimeType.startsWith("audio/")) return "Audio";
  return "Other";
}

/**
 * Derive a simple sharing classification + external-share count from a Drive
 * `permissions` array. Personal Google accounts share the same @gmail.com
 * domain as everyone else, so "external" is determined by comparing exact
 * email addresses, not domains — domain comparison is only meaningful for
 * `type: "domain"` permissions (a real Workspace-wide share), which personal
 * accounts essentially never have.
 */
function deriveSharing(file, connectedUserEmail) {
  const permissions = Array.isArray(file.permissions) ? file.permissions : [];
  const ownerEmailLower = (connectedUserEmail || "").toLowerCase();
  const ownerDomain = ownerEmailLower.includes("@") ? ownerEmailLower.split("@")[1] : null;

  const isAnyone = permissions.some((p) => p.role !== "owner" && p.type === "anyone");
  if (isAnyone) {
    return { sharing: "anyone", external: 0 };
  }

  let external = 0;
  for (const p of permissions) {
    if (p.role === "owner") continue;
    if (p.type === "user") {
      const email = (p.emailAddress || "").toLowerCase();
      if (email && email !== ownerEmailLower) external += 1;
    } else if (p.type === "domain") {
      const domain = (p.domain || "").toLowerCase();
      if (domain && domain !== ownerDomain) external += 1;
    } else if (p.type === "group") {
      // A shared group is treated as external by default — we can't see its membership.
      external += 1;
    }
  }

  const hasAnyNonOwnerAccess = permissions.some((p) => p.role !== "owner");
  const sharing = hasAnyNonOwnerAccess ? "restricted" : "private";
  return { sharing, external };
}

/**
 * How much a sharing setting amplifies content risk. A file with NO sensitive
 * keyword match always scores 0 regardless of this multiplier (0 x anything
 * = 0) — broad sharing alone never manufactures risk for an ordinary file.
 */
function exposureMultiplier(sharing, external) {
  if (sharing === "anyone") return 1.3;
  if (sharing === "restricted") {
    const ext = Number(external) || 0;
    return ext > 0 ? 0.8 + 0.15 * Math.min(ext, 5) : 0.65;
  }
  return 0.5; // private
}

/* ============ Risk engine ============ */
function analyzeFile(file) {
  const nameLower = file.name.toLowerCase();
  const matchedGroups = KEYWORD_GROUPS.filter((g) => g.words.some((w) => nameLower.includes(w)));
  const external = Number(file.external) || 0;

  const contentWeight = matchedGroups.reduce((sum, g) => sum + g.weight, 0);
  const multiplier = exposureMultiplier(file.sharing, external);
  const score = contentWeight * multiplier;

  const reasons = [];
  const actions = [];

  if (matchedGroups.length > 0) {
    for (const g of matchedGroups) {
      if (file.sharing === "anyone") {
        reasons.push(`${g.why} It's also shared with "Anyone with the link" — combining ${g.label.toLowerCase()} with public link sharing means anyone who finds the link can open it.`);
        actions.push(g.actionPublic);
      } else if (file.sharing === "restricted" && external > 0) {
        reasons.push(`${g.why} It's shared with ${external} external ${external === 1 ? "person" : "people"} outside your own account.`);
        actions.push(g.actionExternal);
      } else {
        reasons.push(g.why);
        actions.push(g.actionPrivate);
      }
    }
  } else if (file.sharing === "anyone") {
    reasons.push('Nothing about this file\'s name suggests sensitive content, and it\'s shared with "Anyone with the link" — that\'s probably fine, just worth remembering it\'s publicly accessible.');
  } else {
    reasons.push("Nothing about this file's name or sharing settings looks especially sensitive.");
  }

  let level = "low";
  if (score >= 4.5) level = "high";
  else if (score >= 2.0) level = "medium";

  const uniqueActions = [...new Set(actions)];

  return { level, score, reasons, actions: uniqueActions, flaggedByName: matchedGroups.length > 0 };
}

module.exports = { KEYWORD_GROUPS, analyzeFile, mimeTypeToFriendlyType, deriveSharing, exposureMultiplier };
