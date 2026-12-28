// storage.js  –  the only file that talks to localStorage
// localStorage keeps small pieces of text in the browser, even after the
// tab is closed. We store objects by turning them into text with
// JSON.stringify and back again with JSON.parse.
// All pages of the site share the same localStorage, so the watchlist,
// history and last-used currencies follow you from page to page.

const STORAGE_KEYS = {
  cache: "fx:cache",     // the latest exchange rates + when we fetched them
  watch: "fx:watch",     // watchlist pairs
  history: "fx:history", // saved conversions
  prefs: "fx:prefs",     // last used currencies and amount
};

const MAX_HISTORY = 20;  // keep only the newest 20 conversions

// Read a value. If anything goes wrong we return the fallback instead of
// crashing (storage can be blocked in private mode).
function readStorage(key, fallback = null) {
  try {
    const text = localStorage.getItem(key);
    return text ? JSON.parse(text) : fallback;
  } catch (error) {
    return fallback;
  }
}

// Write a value. Returns true if it worked.
function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    return false;
  }
}

// ----- Watchlist -----------------------------------------------------
function getWatchlist() {
  const list = readStorage(STORAGE_KEYS.watch, []);
  return Array.isArray(list) ? list : [];
}
function saveWatchlist(list) {
  writeStorage(STORAGE_KEYS.watch, list);
}

// ----- Conversion history -------------------------------------------
function getConversions() {
  const list = readStorage(STORAGE_KEYS.history, []);
  return Array.isArray(list) ? list : [];
}
function addConversion(entry) {
  // newest first, then cut the list down to MAX_HISTORY items
  const list = [entry, ...getConversions()].slice(0, MAX_HISTORY);
  writeStorage(STORAGE_KEYS.history, list);
}
function clearConversions() {
  writeStorage(STORAGE_KEYS.history, []);
}

// ----- Preferences (last pair + amount) -----------------------------
function getPrefs() {
  return readStorage(STORAGE_KEYS.prefs, {}) || {};
}
function savePrefs(prefs) {
  writeStorage(STORAGE_KEYS.prefs, prefs);
}
