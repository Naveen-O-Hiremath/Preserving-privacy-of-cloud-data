"use strict";

const express = require("express");
const { addEntry, getEntries, clearEntries } = require("../historyStore");

const router = express.Router();

const ALLOWED_TYPES = new Set(["encrypt", "decrypt"]);

router.get("/api/history", (req, res) => {
  res.json({ entries: getEntries(req.session.deviceId) });
});

router.post("/api/history", (req, res) => {
  const { type, fileName, mode, size } = req.body || {};
  if (!ALLOWED_TYPES.has(type)) {
    return res.status(400).json({ error: "invalid type" });
  }
  if (typeof fileName !== "string" || fileName.length === 0 || fileName.length > 255) {
    return res.status(400).json({ error: "invalid fileName" });
  }
  const entry = addEntry(req.session.deviceId, {
    type,
    fileName: fileName.slice(0, 255),
    mode: typeof mode === "string" ? mode.slice(0, 40) : undefined,
    size: Number.isFinite(size) ? size : undefined,
  });
  res.json({ entry });
});

router.delete("/api/history", (req, res) => {
  clearEntries(req.session.deviceId);
  res.json({ ok: true });
});

module.exports = router;
