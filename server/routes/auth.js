"use strict";

const express = require("express");
const crypto = require("crypto");
const {
  getAuthUrl,
  exchangeCodeForTokens,
  clientFromSession,
  getUserEmail,
  revokeSessionToken,
} = require("../googleClient");

const router = express.Router();

router.get("/auth/google", (req, res) => {
  const state = crypto.randomBytes(16).toString("hex");
  req.session.oauthState = state;
  res.redirect(getAuthUrl(state));
});

router.get("/auth/google/callback", async (req, res) => {
  const { code, state, error } = req.query;

  if (error) {
    return res.redirect("/?auth_error=" + encodeURIComponent(String(error)));
  }
  if (!state || state !== req.session.oauthState) {
    return res.redirect("/?auth_error=state_mismatch");
  }
  delete req.session.oauthState;

  try {
    const tokens = await exchangeCodeForTokens(String(code));
    req.session.tokens = tokens;
    const client = clientFromSession(req.session);
    req.session.email = await getUserEmail(client);
    res.redirect("/");
  } catch (err) {
    console.error("OAuth callback failed:", err.message);
    res.redirect("/?auth_error=exchange_failed");
  }
});

router.get("/api/session", (req, res) => {
  if (req.session.tokens && req.session.email) {
    res.json({ connected: true, email: req.session.email });
  } else {
    res.json({ connected: false, email: null });
  }
});

router.post("/api/logout", async (req, res) => {
  await revokeSessionToken(req.session);
  req.session.destroy(() => {
    res.json({ ok: true });
  });
});

module.exports = router;
