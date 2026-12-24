// Relay between the frame (GitHub) and Board. No Board secret ever reaches the browser.
// Run by .github/workflows/board-exchange.yml. Tested by .github/tests/relay.test.mjs (no real service is called).
const E = process.env, GH = E.GH_API || 'https://api.github.com', REPO = E.GITHUB_REPOSITORY, BR = E.EXCHANGE_BRANCH, DIR = E.EXCHANGE_DIR;
const BOARD = E.BOARD_URL, DM = E.BOARD_DATA_MODEL, PROC = E.BOARD_PROCEDURE, T = Number(E.WAIT_MS || 1000), DAILY = Number(E.BOARD_DAILY_CALLS || 480);
const wait = s => new Promise(r => setTimeout(r, s * T));
const now = () => new Date().toISOString().slice(0, 19) + 'Z', runUrl = E.RUN_URL;
const text = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f"]+/g, ' ').trim().slice(0, n);

/* ---------- GitHub: every write goes through one commit ---------- */
const gh = async (method, path, body) => {
  const r = await fetch(GH + '/repos/' + REPO + path, { method, headers: { Authorization: 'Bearer ' + E.GITHUB_TOKEN, Accept: 'application/vnd.github+json', 'User-Agent': 'board-exchange', 'X-GitHub-Api-Version': '2022-11-28' }, body: body && JSON.stringify(body) });
  if (r.status === 404 && method === 'GET') return null;
  if (!r.ok) { const e = new Error('GitHub ' + method + ' ' + path.split('?')[0] + ' answered ' + r.status); e.status = r.status; throw e; }
  return r.status === 204 ? null : r.json();
};
const url = f => '/contents/' + (DIR + '/' + f).split('/').map(encodeURIComponent).join('/');
const read = async f => { const j = await gh('GET', url(f) + '?ref=' + BR); return j && JSON.parse(Buffer.from(j.content, 'base64').toString('utf8')); };
// files: { 'status.json': object, 'inbox/x.json': null } ; null removes the file. The branch may move meanwhile (a new entry): read it again and retry.
const commit = async (message, files) => {
  const tree = Object.entries(files).map(([f, v]) => ({ path: DIR + '/' + f, mode: '100644', type: 'blob', ...(v === null ? { sha: null } : { content: JSON.stringify(v, null, 1) }) }));
  for (let i = 0; ; i++) {
    const head = (await gh('GET', '/git/ref/heads/' + BR)).object.sha, base = (await gh('GET', '/git/commits/' + head)).tree.sha;
    const t = await gh('POST', '/git/trees', { base_tree: base, tree }), c = await gh('POST', '/git/commits', { message, tree: t.sha, parents: [head] });
    try { await gh('PATCH', '/git/refs/heads/' + BR, { sha: c.sha }); return c.sha; } catch (e) { if (e.status !== 422 || i > 4) throw e; await wait(2); }
  }
};

/* ---------- control of what the frame sends: codes, months, versions, numbers, value read ---------- */
export function check(e) {
  if (!e || !/^FE-\d{8}T\d{6}-[a-z0-9]{4}$/.test(e.entry)) return 'invalid entry code';
  if (!Array.isArray(e.rows) || !e.rows.length || e.rows.length > 5000) return 'number of rows outside 1 to 5000';
  const keys = new Set();
  for (const r of e.rows) {
    if (!/^[A-Z0-9_]{1,12}$/.test(r.store) || !/^[A-Z0-9_]{1,12}$/.test(r.family) || !/^20\d\d(0[1-9]|1[0-2])$/.test(r.month) || !['BU', 'FC_CUSTOM'].includes(r.scenario)) return 'invalid coordinates';
    if (![r.salesLC, r.units, r.costLC].every(v => typeof v === 'number' && isFinite(v) && v >= 0 && v < 1e12)) return 'invalid amount';
    if (!(typeof r.salesRead === 'number' && isFinite(r.salesRead) && r.salesRead >= 0)) return 'old version of the frame, reload the page and enter the change again';
    const k = [r.store, r.family, r.month, r.scenario].join('|'); if (keys.has(k)) return 'the same cell is sent twice'; keys.add(k);
  }
  return null;
}

/* ---------- Board public API ---------- */
let bearer, calls = 0;
const st = (E.RELAY_TEST_ONLY ? null : await read('status.json')) || { entries: [] };
const day = now().slice(0, 10); if (!st.quota || st.quota.day !== day) st.quota = { day, calls: 0, limit: DAILY };
const board = async (method, path) => {
  if (!bearer) {
    const r = await fetch(E.BOARD_TOKEN_URL, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'client_credentials', scope: 'public-api', client_id: E.BOARD_CLIENT_ID, client_secret: E.BOARD_CLIENT_SECRET }) });
    if (!r.ok) throw new Error('Board token request answered ' + r.status);
    bearer = (await r.json()).access_token; console.log('::add-mask::' + bearer);
  }
  if (st.quota.calls >= DAILY) throw new Error('daily limit of Board calls reached (' + DAILY + ')');
  calls++; st.quota.calls++;
  const r = await fetch(BOARD + '/public/' + encodeURIComponent(DM) + path, { method, headers: { Authorization: 'Bearer ' + bearer, Accept: 'application/json' } });
  if (!r.ok) throw new Error('Board ' + method + ' ' + path.split('/').slice(1, 3).join('/') + ' answered ' + r.status);
  return r.json();
};
const query = async q => { const j = await board('GET', '/query/' + q), c = (j.columns || []).map(x => String(x).trim()); return (j.data || []).map(d => Array.isArray(d) ? Object.fromEntries(c.map((k, i) => [k, d[i]])) : d); };
const get = (o, k) => { const f = Object.keys(o).find(x => x.toLowerCase().replace(/[ _]/g, '') === k.toLowerCase().replace(/[ _]/g, '')); return f == null ? null : o[f]; };
const num = v => v == null || v === '' ? 0 : Number(v); // the API returns numbers as text, and nothing at all for zero
const run = async () => {
  const { sessionId } = await board('POST', '/procedure/Execute/' + encodeURIComponent(PROC));
  await wait(4);
  for (let i = 0; i < 48; i++) { const s = await board('GET', '/procedure/Status/' + sessionId); if (s.status === 0) return; await wait(i < 5 ? 3 : 8); }
  throw new Error('the Board procedure is still running after 6 minutes');
};

/* ---------- live values: a cell already published and missing from the answer of Board is now zero ---------- */
export function liveRows(board, before, sent) {
  const key = r => r.slice(0, 4).join('|'), seen = new Set(board.map(key)), out = board.slice(), known = new Map();
  for (const r of [...(before || []), ...(sent || [])]) if (!seen.has(key(r))) known.set(key(r), r);
  if (!board.length && known.size) throw new Error('Board returned no live value: the file is not replaced');
  if (known.size > 50 && known.size > .2 * (seen.size + known.size)) throw new Error(known.size + ' published cells are missing from the answer of Board: the file is not replaced');
  for (const r of known.values()) out.push([...r.slice(0, 4), 0, 0, 0]);
  return out;
}

const main = async () => {
  const put = o => { st.entries = [o, ...st.entries.filter(x => x.entry !== o.entry)].slice(0, 100); };
  const box = ((await gh('GET', url('inbox') + '?ref=' + BR)) || []).filter(f => /\.json$/.test(f.name)).sort((a, b) => a.name < b.name ? -1 : 1);
  let failed = false, files = {}; const sent = [];
  if (!E.BOARD_CLIENT_ID || !E.BOARD_CLIENT_SECRET) {
    for (const f of box) put({ entry: f.name.replace('.json', ''), status: 'Waiting: Board credentials missing in the GitHub secrets', runUrl });
    st.updatedAt = now(); await commit('Exchange: credentials missing', { 'status.json': st }); console.error('BOARD_CLIENT_ID and BOARD_CLIENT_SECRET are not set'); return 1;
  }
  for (const f of box) {
    const id = f.name.replace('.json', ''); const res = { entry: id, runUrl };
    try {
      const e = await read('inbox/' + f.name);
      // Who and when come from GitHub (authenticated), not from the content of the file.
      const c = (await gh('GET', '/commits?sha=' + BR + '&per_page=1&path=' + encodeURIComponent(DIR + '/inbox/' + f.name)))[0];
      res.user = E.EVENT_ENTRY === id && E.EVENT_SENDER ? E.EVENT_SENDER : (c.author?.login || 'unknown');
      res.commit = c.sha; res.enteredAt = c.commit.committer.date.replace('T', ' ').replace('Z', ''); res.comment = text(e.comment, 80);
      const bad = e.entry === id ? check(e) : 'entry code and file name differ';
      if (bad) res.status = 'Refused: ' + bad;
      else {
        // Board reads this file from GitHub, so it is committed before the run, with what the previous entry left to write.
        await commit('Exchange: entry ' + id, { ...files, 'pending.json': e.rows.map(r => ({ entry: id, user: res.user, enteredAt: res.enteredAt, source: 'Board Framy frame (GitHub)', comment: res.comment || '-', commit: res.commit, store: r.store, family: r.family, month: r.month, scenario: r.scenario, salesLC: r.salesLC, units: r.units, costLC: r.costLC, flag: 1, rows: e.rows.length, salesRead: r.salesRead })) });
        files = {};
        for (let i = 0; i < 4 && !res.status; i++) {
          if (i) await wait(20);
          await run();
          const a = (await query('Frame_Entries')).find(x => get(x, 'Frame Entry') === id);
          if (a && Number(get(a, 'rowsSent'))) { res.status = get(a, 'status') || 'Loaded, status missing'; res.loadedAt = get(a, 'loadedAt'); res.rowsSent = get(a, 'rowsSent'); res.rowsLoaded = get(a, 'rowsLoaded'); }
        }
        if (!res.status) { res.status = 'Error: Board did not return the entry'; failed = true; }
        if (res.status === 'Loaded') sent.push(...e.rows.map(r => [r.store, r.family, r.month, r.scenario]));
      }
      files['archive/' + f.name] = { ...e, user: res.user, commit: res.commit, status: res.status }; files['inbox/' + f.name] = null;
    } catch (err) { res.status = 'Error: ' + text(err.message, 160); failed = true; }
    console.log(id, res.status); put(res);
  }
  delete st.liveError;
  try {
    const rows = (await query('Frame_Live_Values')).map(r => [get(r, 'Store'), get(r, 'Family'), String(get(r, 'Month')), get(r, 'Scenario'), num(get(r, 'salesLC')), num(get(r, 'units')), num(get(r, 'costLC'))]);
    const all = liveRows(rows, (await read('live.json'))?.rows, sent);
    files['live.json'] = { updatedAt: now(), columns: ['store', 'family', 'month', 'scenario', 'salesLC', 'units', 'costLC'], rows: all }; st.liveAt = now();
    console.log('live values', all.length, 'of which zero', all.length - rows.length);
    // Entries typed in Board: listed for the frame without the name of the user (public repository); the name stays in the Board audit.
    const known = new Set(st.entries.map(x => x.entry));
    for (const r of (await query('Frame_Entries')).filter(r => /^BE-/.test(get(r, 'Frame Entry') || '')).slice(-20)) {
      const id = get(r, 'Frame Entry'); if (known.has(id)) continue;
      put({ entry: id, user: 'Board user', enteredAt: get(r, 'enteredAt'), comment: 'Budget entry screen (Board)', status: get(r, 'status') || '', loadedAt: get(r, 'loadedAt'), rowsSent: get(r, 'rowsSent'), rowsLoaded: get(r, 'rowsLoaded'), runUrl });
    }
  } catch (err) { console.error(err.message); st.liveError = text(err.message, 160); failed = true; }
  try {
    // Totals of Board by version and month: the frame compares its own totals with them and shows the result.
    const rows = (await query('Frame_Control_Totals')).map(r => [get(r, 'Scenario'), String(get(r, 'Month')), num(get(r, 'salesEUR')), num(get(r, 'units'))]);
    if (!rows.length) throw new Error('Board returned no control total');
    files['control.json'] = { updatedAt: now(), columns: ['scenario', 'month', 'salesEUR', 'units'], rows }; console.log('control totals', rows.length); delete st.controlError;
  } catch (err) { console.error(err.message); st.controlError = text(err.message, 160); failed = true; }
  st.updatedAt = now(); files['status.json'] = st;
  await commit('Exchange: ' + (box.length ? box.length + (box.length > 1 ? ' entries' : ' entry') + ' processed, ' : '') + 'values published', files);
  console.log('Board calls', calls, 'today', st.quota.calls);
  return failed ? 1 : 0;
};
if (!E.RELAY_TEST_ONLY) process.exit(await main());
