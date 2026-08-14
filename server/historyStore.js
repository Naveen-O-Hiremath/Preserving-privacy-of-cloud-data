"use strict";

const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "..", "data");
const DATA_FILE = path.join(DATA_DIR, "history.json");
const MAX_ENTRIES_PER_DEVICE = 200;

function readAll() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch {
    return {};
  }
}

function writeAll(data) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

function addEntry(deviceId, entry) {
  const data = readAll();
  const list = data[deviceId] || [];
  const record = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, timestamp: new Date().toISOString(), ...entry };
  list.unshift(record);
  data[deviceId] = list.slice(0, MAX_ENTRIES_PER_DEVICE);
  writeAll(data);
  return record;
}

function getEntries(deviceId) {
  const data = readAll();
  return data[deviceId] || [];
}

function clearEntries(deviceId) {
  const data = readAll();
  delete data[deviceId];
  writeAll(data);
}

module.exports = { addEntry, getEntries, clearEntries };
