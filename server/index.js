"use strict";

require("dotenv").config();
const path = require("path");
const express = require("express");
const session = require("express-session");

const REQUIRED_ENV = ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GOOGLE_API_KEY", "SESSION_SECRET", "REDIRECT_URI"];
const missing = REQUIRED_ENV.filter((key) => !process.env[key]);
if (missing.length > 0) {
  console.warn(
    `[DriveGuard] Warning: missing env vars: ${missing.join(", ")}.\n` +
      "Copy .env.example to .env and fill in real values (see README.md) before connecting Google Drive."
  );
}

const crypto = require("crypto");
const authRoutes = require("./routes/auth");
const pickerRoutes = require("./routes/picker");
const scanRoutes = require("./routes/scan");
const historyRoutes = require("./routes/history");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET || "dev-only-insecure-secret",
    resave: false,
    saveUninitialized: true,
    cookie: { httpOnly: true, sameSite: "lax", secure: false },
  })
);

// A device id independent of Google auth, so the encryption tool's history
// works even when the user isn't (or is no longer) connected to Drive.
app.use((req, res, next) => {
  if (!req.session.deviceId) {
    req.session.deviceId = crypto.randomBytes(16).toString("hex");
  }
  next();
});

app.use(authRoutes);
app.use(pickerRoutes);
app.use(scanRoutes);
app.use(historyRoutes);
app.use(express.static(path.join(__dirname, "..", "public")));

app.listen(PORT, () => {
  console.log(`[DriveGuard] listening on http://localhost:${PORT}`);
});
