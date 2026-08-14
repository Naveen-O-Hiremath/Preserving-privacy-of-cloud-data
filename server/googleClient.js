"use strict";

const { google } = require("googleapis");

const SCOPES = [
  "https://www.googleapis.com/auth/drive.metadata.readonly",
  "https://www.googleapis.com/auth/userinfo.email",
];

function createOAuth2Client() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.REDIRECT_URI
  );
}

function getAuthUrl(state) {
  const client = createOAuth2Client();
  return client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: SCOPES,
    state,
  });
}

async function exchangeCodeForTokens(code) {
  const client = createOAuth2Client();
  const { tokens } = await client.getToken(code);
  return tokens;
}

/**
 * Builds an OAuth2 client hydrated with the tokens stored in the session.
 * When googleapis silently refreshes the access token during an API call,
 * the 'tokens' event fires so we can persist the refreshed value back into
 * the session (req.session is the same object express-session will save).
 */
function clientFromSession(session) {
  if (!session.tokens) return null;
  const client = createOAuth2Client();
  client.setCredentials(session.tokens);
  client.on("tokens", (newTokens) => {
    session.tokens = { ...session.tokens, ...newTokens };
  });
  return client;
}

async function getUserEmail(oauth2Client) {
  const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
  const { data } = await oauth2.userinfo.get();
  return data.email;
}

async function revokeSessionToken(session) {
  const token = session.tokens && (session.tokens.access_token || session.tokens.refresh_token);
  if (!token) return;
  try {
    const client = createOAuth2Client();
    await client.revokeToken(token);
  } catch {
    // Token may already be invalid/expired — nothing more we can do server-side.
  }
}

/** True if a Google API error indicates the stored token is no longer usable. */
function isReauthError(err) {
  const code = err && (err.code || (err.response && err.response.status));
  const reason = err && err.response && err.response.data && err.response.data.error;
  return code === 401 || code === "401" || reason === "invalid_grant";
}

module.exports = {
  SCOPES,
  createOAuth2Client,
  getAuthUrl,
  exchangeCodeForTokens,
  clientFromSession,
  getUserEmail,
  revokeSessionToken,
  isReauthError,
};
