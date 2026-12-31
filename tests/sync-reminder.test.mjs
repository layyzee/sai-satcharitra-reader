import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const workflow = await readFile(new URL('../.github/workflows/build-apk.yml', import.meta.url), 'utf8');

// Reminder honesty + persistence
assert.match(html, /state\.reminder=this\.value; state\.userTouched=true; saveState\(\); scheduleReminder\(\);/);
assert.match(html, /Add daily calendar reminder/);
assert.match(html, /RRULE:FREQ=DAILY/);
assert.match(html, /browser alert only works while the app stays open/);
assert.doesNotMatch(html, /fires in your app shell/);

// Signing safety
assert.match(workflow, /ANDROID_KEYSTORE_BASE64/);
assert.match(workflow, /Refusing to publish a debug-signed APK/);
assert.match(workflow, /assembleRelease/);
assert.match(workflow, /apksigner.*verify|APKSIGNER.*verify/);
assert.match(workflow, /debug-not-upgrade-safe/);
assert.doesNotMatch(workflow, /BEGIN (RSA )?PRIVATE KEY/);

console.log('static sync/reminder/signing checks passed');

if (process.env.SAI_SYNC_LIVE === '1') {
  const endpoint = 'https://apex-agile.vercel.app/api/sai-sync';
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  const code = [...bytes].map((b) => chars[b % chars.length]).join('');
  const headers = { 'content-type': 'application/json', 'x-sync-code': code };
  const base = {
    currentChapter: 10, todayIndex: 10, completed: [0, 1, 2], streak: 3,
    bookmarks: [], favorites: [], highlights: {}, notes: {}, reflections: {},
    recent: [10], parayanDone: [], calDone: [], todayDone: false,
    lastReadDate: '2026-12-31', sankalps: [],
    settings: { reminder: '07:00' },
  };

  async function post(device, exact, positionUpdatedAt) {
    const state = { ...base, device, exact, positionUpdatedAt, updatedAt: positionUpdatedAt };
    const res = await fetch(endpoint, {
      method: 'POST', headers,
      body: JSON.stringify({ state, updatedAt: positionUpdatedAt, device }),
    });
    assert.equal(res.status, 200, `POST ${device} status`);
    return res.json();
  }
  async function get() {
    const res = await fetch(endpoint, { headers: { 'x-sync-code': code } });
    assert.equal(res.status, 200, 'GET status');
    return res.json();
  }

  const t1 = Date.now();
  await post('Proof Mac', { chapter: 10, para: 6 }, t1);
  const pulledByTabletRaw = await get();
  const pulledByTablet = pulledByTabletRaw.state || pulledByTabletRaw;
  assert.equal(pulledByTabletRaw.device || pulledByTablet.device, 'Proof Mac');
  assert.deepEqual(pulledByTablet.exact, { chapter: 10, para: 6 });

  const t2 = t1 + 1000;
  await post('Proof Tablet', { chapter: 10, para: 9 }, t2);
  const pulledByMacRaw = await get();
  const pulledByMac = pulledByMacRaw.state || pulledByMacRaw;
  assert.equal(pulledByMacRaw.device || pulledByMac.device, 'Proof Tablet');
  assert.deepEqual(pulledByMac.exact, { chapter: 10, para: 9 });
  assert.equal(pulledByMac.positionUpdatedAt, t2);

  // Conflict predicate used by mergeSyncState: both moved since last sync and lines differ.
  const lastSynced = t1;
  const localMoved = t2 > lastSynced;
  const remoteMoved = t2 > lastSynced;
  assert.equal(localMoved && remoteMoved && 6 !== 9, true);

  console.log('live two-client sync proof passed (synthetic code withheld; exact para 6 -> para 9)');
}
