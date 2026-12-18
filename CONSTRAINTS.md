# Sai Satcharitra App — Engineering Constraints (`CONSTRAINTS.md`)

1. **Zero-Cost & 100% Offline:** No paid APIs, cloud databases, or external CDNs required at runtime. All 48 reading sections, Aartis, Sayings, and Audio (Web Speech API / Web Audio API) must work completely offline.
2. **No Native `alert()` / `confirm()`:** Never use `window.alert` or `window.confirm` for Parayan completion or cycle resets (they can fail or be suppressed in macOS `WKWebView` / `SaiSatcharitra.app`). Always use `#parayan-cycle-modal`.
3. **Cycle Reset & Sync Integrity:**
   - Resetting a Parayan cycle must clear `completedChapters` and `bookmarks`, reset `activeReadingChapter` and `lastReadChapter` to `1`, increment `cycleNumber`, and record `completedCycles` + `cycleHistory` when all 48 sections were finished.
   - `mergeSyncStates()` must never resurrect completed chapters from an older `cycleNumber`.
4. **Local Timezone Dates:** Streak calculations and Parayan completion dates must use local calendar dates (`getLocalDateStr()`), never UTC `toISOString().slice(0, 10)`.
5. **Browser Verification:** Every release must pass end-to-end browser verification with **0 console errors** and **0 uncaught page errors**.
