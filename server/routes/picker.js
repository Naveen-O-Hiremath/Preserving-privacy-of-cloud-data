"use strict";

const express = require("express");
const { clientFromSession, isReauthError } = require("../googleClient");

const router = express.Router();

router.get("/api/picker-token", async (req, res) => {
  const client = clientFromSession(req.session);
  if (!client) {
    return res.status(401).json({ error: "not_connected" });
  }

  try {
    const { token } = await client.getAccessToken();
    res.json({
      accessToken: token,
      apiKey: process.env.GOOGLE_API_KEY,
      appId: process.env.GOOGLE_APP_ID || "",
      clientId: process.env.GOOGLE_CLIENT_ID,
    });
  } catch (err) {
    if (isReauthError(err)) {
      return res.status(401).json({ error: "reauth_required" });
    }
    console.error("picker-token failed:", err.message);
    res.status(500).json({ error: "picker_token_failed" });
  }
});

module.exports = router;
