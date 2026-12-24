// Test of the relay against a simulated GitHub and a simulated Board. Run: node .github/tests/relay.test.mjs
import http from 'http'; import crypto from 'crypto'; import { spawn } from 'child_process'; import assert from 'assert';
const sha = s => crypto.createHash('sha1').update(s).digest('hex'), D = 'multiframe_02/exchange/', ROOT = new URL('../..', import.meta.url).pathname;
const rows = (store, o = {}) => ['HOME', 'LESS'].map(f => ({ store, family: f, month: '202701', scenario: 'BU', salesLC: 100.5, units: 3, costLC: 50, salesRead: 90, ...o }));
async function scenario(name, setup, verify) {
  const S = { files: {}, commits: 0, move: 0, board: { cells: { 'PAR|HOME|202701|BU': [90, 2, 40], 'PAR|LESS|202701|BU': [90, 2, 40] }, live: {}, ledger: {} }, calls: 0, runs: 0 };
  S.files[D + 'status.json'] = '{"updatedAt":null,"entries":[]}'; S.files[D + 'live.json'] = '{"rows":[]}'; S.entry = (id, o) => S.files[D + 'inbox/' + id + '.json'] = JSON.stringify({ entry: id, comment: 'test', ...o });
  setup(S); const trees = {}, commits = {}; let head = 'c0';
  const srv = http.createServer((q, s) => { let b = ''; q.on('data', d => b += d); q.on('end', () => {
    const u = new URL(q.url, 'http://x'), p = decodeURIComponent(u.pathname), J = (c, o) => { s.writeHead(c, { 'content-type': 'application/json' }); s.end(JSON.stringify(o)); };
    if (p === '/connect/token') return /client_secret=sss/.test(b) ? J(200, { access_token: 'tok' }) : J(400, {});
    if (p.startsWith('/public/')) {
      S.calls++; if (q.headers.authorization !== 'Bearer tok') return J(401, {});
      if (/Execute/.test(p)) { S.runs++; const x = JSON.parse(S.files[D + 'pending.json']), stale = x.some(r => Math.abs((S.board.cells[[r.store, r.family, r.month, r.scenario].join('|')] || [0])[0] - r.salesRead) > .01);
        S.board.ledger[x[0].entry] = [stale ? 'Refused: changed in Board since it was read' : 'Loaded', x[0].enteredAt, 'x', x[0].rows, stale ? 0 : x.length];
        if (!stale) x.forEach(r => { const k = [r.store, r.family, r.month, r.scenario].join('|'); S.board.cells[k] = [r.salesLC, r.units, r.costLC]; if (r.salesLC || r.units || r.costLC) S.board.live[k] = [r.salesLC, r.units, r.costLC]; else delete S.board.live[k]; });
        return J(202, { sessionId: 's1' }); }
      if (/Status/.test(p)) return J(200, { status: 0 });
      if (/Frame_Entries/.test(p)) return J(200, { columns: ['Frame Entry', 'status', 'enteredAt', 'loadedAt', 'rowsSent', 'rowsLoaded'], data: Object.entries(S.board.ledger).map(([k, v]) => [k, ...v]) });
      if (/Frame_Control/.test(p)) return J(200, { columns: ['Scenario', 'Month', 'salesEUR', 'units'], data: [['BU', '202701', '180.00', '4']] });
      return J(200, { columns: ['Store', 'Family', 'Month', 'Scenario', 'salesLC', 'units', 'costLC'], data: Object.entries(S.board.live).map(([k, v]) => [...k.split('|'), ...v.map(x => x ? x.toFixed(2) : null)]) }); }
    const r = p.replace('/repos/o/r', ''), o = b && JSON.parse(b);
    if (r === '/commits') return J(200, [{ sha: 'c0ffee', author: { login: 'someone' }, commit: { committer: { date: '2026-12-24T08:00:00Z' } } }]);
    if (r === '/git/ref/heads/board-exchange') return J(200, { object: { sha: head } });
    if (r.startsWith('/git/commits/')) return J(200, { tree: { sha: 't' } });
    if (r === '/git/trees') { const k = 't' + Object.keys(trees).length; trees[k] = o.tree; return J(201, { sha: k }); }
    if (r === '/git/commits') { const k = 'k' + Object.keys(commits).length; commits[k] = { ...o }; return J(201, { sha: k }); }
    if (r === '/git/refs/heads/board-exchange') { if (S.move-- > 0) { head = 'moved' + S.move; return J(422, {}); } if (commits[o.sha].parents[0] !== head) return J(422, {});
      for (const f of trees[commits[o.sha].tree]) { if (f.sha === null) delete S.files[f.path]; else S.files[f.path] = f.content; } head = o.sha; S.commits++; return J(200, {}); }
    const m = r.match(/^\/contents\/(.*)$/);
    if (m && q.method === 'GET') { const f = m[1]; if (S.files[f] != null) return J(200, { sha: sha(S.files[f]), content: Buffer.from(S.files[f]).toString('base64') }); const l = Object.keys(S.files).filter(k => k.startsWith(f + '/')).map(k => ({ name: k.slice(f.length + 1) })); return l.length ? J(200, l) : J(404, {}); }
    J(500, {}); }); });
  await new Promise(r => srv.listen(0, r)); const port = srv.address().port, base = 'http://127.0.0.1:' + port;
  const out = await new Promise(r => { let t = ''; const c = spawn(process.execPath, [ROOT + '.github/scripts/board-relay.mjs'], { env: { PATH: process.env.PATH, GH_API: base, GITHUB_REPOSITORY: 'o/r', GITHUB_TOKEN: 'g', EXCHANGE_BRANCH: 'board-exchange', EXCHANGE_DIR: 'multiframe_02/exchange', BOARD_URL: base, BOARD_TOKEN_URL: base + '/connect/token', BOARD_DATA_MODEL: 'DM', BOARD_PROCEDURE: 'P', BOARD_CLIENT_ID: 'i', BOARD_CLIENT_SECRET: 'sss', WAIT_MS: '1', RUN_URL: 'u', ...S.env } }); c.stdout.on('data', d => t += d); c.stderr.on('data', d => t += d); c.on('close', code => r({ code, t })); });
  srv.close(); S.get = f => S.files[D + f] && JSON.parse(S.files[D + f]); S.status = id => (S.get('status.json').entries.find(e => e.entry === id) || {}).status;
  try { verify(S, out); console.log('ok   ' + name); } catch (e) { console.log('FAIL ' + name + '\n' + e.message + '\n' + out.t); process.exitCode = 1; }
}
const A = 'FE-20261224T080000-aaaa', B = 'FE-20261224T080100-bbbb';
await scenario('one entry: two commits, values and totals published', S => S.entry(A, { rows: rows('PAR') }), (S, o) => { assert.equal(o.code, 0); assert.equal(S.status(A), 'Loaded'); assert.equal(S.commits, 2); assert.equal(S.get('live.json').rows.length, 2); assert.equal(S.get('control.json').rows[0][2], 180); assert.ok(!S.files[D + 'inbox/' + A + '.json']); assert.ok(S.get('archive/' + A + '.json')); assert.equal(S.get('status.json').quota.calls, S.calls); });
await scenario('second entry on a value read too early is refused', S => { S.entry(A, { rows: rows('PAR') }); S.entry(B, { rows: rows('PAR', { salesLC: 200 }) }); }, (S, o) => { assert.equal(S.status(A), 'Loaded'); assert.match(S.status(B), /^Refused: changed/); assert.equal(S.board.cells['PAR|HOME|202701|BU'][0], 100.5); assert.equal(S.commits, 3); });
await scenario('second entry after a fresh read is loaded', S => { S.entry(A, { rows: rows('PAR') }); S.entry(B, { rows: rows('PAR', { salesLC: 200, salesRead: 100.5 }) }); }, S => { assert.equal(S.status(B), 'Loaded'); assert.equal(S.board.cells['PAR|HOME|202701|BU'][0], 200); });
await scenario('a value back to zero is published as zero', S => { S.board.live['PAR|HOME|202701|BU'] = [90, 2, 40]; S.files[D + 'live.json'] = JSON.stringify({ rows: [['PAR', 'HOME', '202701', 'BU', 90, 2, 40]] }); S.entry(A, { rows: rows('PAR', { salesLC: 0, units: 0, costLC: 0 }).slice(0, 1) }); S.board.live['LON|HOME|202701|BU'] = [5, 1, 2]; }, S => { assert.equal(S.status(A), 'Loaded'); assert.deepEqual(S.get('live.json').rows.find(r => r[0] === 'PAR').slice(4), [0, 0, 0]); });
await scenario('units rounded to zero stay in the file', S => S.entry(A, { rows: rows('PAR', { units: 0 }) }), S => assert.equal(S.get('live.json').rows[0][5], 0));
await scenario('an empty answer of Board never replaces the file', S => { S.files[D + 'live.json'] = JSON.stringify({ rows: [['PAR', 'HOME', '202701', 'BU', 90, 2, 40]] }); }, (S, o) => { assert.equal(o.code, 1); assert.equal(S.get('live.json').rows[0][4], 90); assert.match(S.get('status.json').liveError, /no live value/); });
await scenario('old frame without the value read is refused, Board not called for it', S => S.entry(A, { rows: rows('PAR').map(({ salesRead, ...r }) => r) }), S => { assert.match(S.status(A), /old version of the frame/); assert.equal(S.runs, 0); });
await scenario('codes, amounts and duplicates are controlled', S => { S.entry(A, { rows: rows('PAR; DROP') }); S.entry(B, { rows: [...rows('PAR'), ...rows('PAR')] }); }, S => { assert.match(S.status(A), /coordinates/); assert.match(S.status(B), /twice/); assert.equal(S.runs, 0); });
await scenario('branch moved during the commit: the commit is done again', S => { S.move = 2; S.entry(A, { rows: rows('PAR') }); }, S => { assert.equal(S.status(A), 'Loaded'); assert.equal(S.commits, 2); });
await scenario('daily limit of Board calls', S => { S.env = { BOARD_DAILY_CALLS: '1' }; S.entry(A, { rows: rows('PAR') }); }, (S, o) => { assert.equal(o.code, 1); assert.match(S.status(A), /daily limit/); });
await scenario('missing credentials: nothing sent', S => { S.env = { BOARD_CLIENT_SECRET: '' }; S.entry(A, { rows: rows('PAR') }); }, (S, o) => { assert.equal(o.code, 1); assert.match(S.status(A), /credentials missing/); assert.equal(S.calls, 0); assert.ok(S.files[D + 'inbox/' + A + '.json']); });
