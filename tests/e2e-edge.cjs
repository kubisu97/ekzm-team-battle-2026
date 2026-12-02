// 例外系の通し試験：数字タッチ（同じ並び・押し間違い）、途中リロード→再挑戦許可、やり直し、受付締切、削除
const { chromium, devices } = require('playwright');
const BASE = 'http://localhost:8080';
const SHOTS = require('path').join(__dirname, 'shots');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TEAMS = ['A', 'B', 'C', 'D', 'E'];
const errors = [];
const get = async p => (await (await fetch(BASE + '/__mock/get?path=' + p)).json()).value;
const check = (cond, msg) => { console.log((cond ? 'PASS ' : 'FAIL ') + msg); if (!cond) process.exitCode = 1; };

async function newPage(browser, name, mobile = true) {
  const ctx = await browser.newContext(mobile ? { ...devices['iPhone 13'], deviceScaleFactor: 1 } : { viewport: { width: 1100, height: 900 } });
  const p = await ctx.newPage();
  await p.route('**/*', r => (r.request().url().startsWith(BASE) ? r.continue() : r.abort()));
  p.on('pageerror', e => errors.push(`[${name}] ${e.message}`));
  p.on('dialog', d => d.accept(d.type() === 'prompt' ? (d.message().includes('初期化') ? '初期化' : 'リセット') : undefined));
  return p;
}
const uidOf = p => p.evaluate(() => { for (let i = 0; i < sessionStorage.length; i++) { const k = sessionStorage.key(i); if (k.startsWith('mock-user-')) return JSON.parse(sessionStorage.getItem(k)).uid; } return null; });

(async () => {
  await fetch(BASE + '/__mock/reset', { method: 'POST' });
  const browser = await chromium.launch();
  const admin = await newPage(browser, 'admin', false);
  await admin.goto(BASE + '/admin.html?mock');
  await admin.fill('#em', 'a@a'); await admin.fill('#pw', 'mock'); await admin.click('#loginForm button');
  await admin.waitForSelector('.tabs');
  // 受付前（待機画面）→ 司会者の合図で受付開始
  await admin.waitForSelector('[data-act="openReg"]'); await admin.click('[data-act="openReg"]'); await new Promise(r => setTimeout(r, 300));
  const P = {};
  for (const t of TEAMS) {
    const p = await newPage(browser, t);
    await p.goto(BASE + `/index.html?mock&p=${t}`);
    await p.waitForSelector('#startJoin').then(() => p.click('#startJoin')).then(() => p.waitForSelector('#nameIn'));
    await p.fill('#nameIn', `選手${t}`); await p.click(`.team-btn[data-team="${t}"]`); await p.click('#joinBtn');
    await p.waitForSelector('#lobbyMain');
    P[t] = { p, uid: await uidOf(p) };
  }
  // 数字タッチ
  await admin.selectOption('#gameSel', 'touch');
  await sleep(300);
  // 立候補→交代→辞退→再立候補
  await P.A.p.click('#pickBtn'); await sleep(300);
  check((await get('pick/A')) === P.A.uid, 'A: 立候補できる');
  await P.A.p.click('#unpickBtn'); await sleep(300);
  check(!(await get('pick/A')), 'A: 辞退できる');
  for (const t of TEAMS) { await P[t].p.click('#pickBtn'); }
  await sleep(500);
  check((await admin.textContent('#tabBody')).includes('5/5 チーム決定'), '管理画面に全チーム決定が表示');
  await admin.click('[data-act="announce"]'); await sleep(500);
  for (const t of TEAMS) await P[t].p.click('#okBtn');
  await sleep(300);
  await admin.click('[data-act="start"]');
  await sleep(1500);
  check(await P.A.p.evaluate(() => [...document.querySelectorAll('.tcell')].every(b => b.textContent === '?')), 'A: スタート前は数字が見えない');
  await sleep(3000);
  const board = await P.A.p.evaluate(() => [...document.querySelectorAll('.tcell')].map(b => Number(b.textContent)));
  const board2 = await P.C.p.evaluate(() => [...document.querySelectorAll('.tcell')].map(b => Number(b.textContent)));
  check(board.join() === board2.join() && [...board].sort((a, b) => a - b).join() === Array.from({ length: 16 }, (_, i) => i + 1).join(), '全員同じ並び（1〜16）');
  // A：間違った数字は進まない
  await P.A.p.click('.tcell[data-n="3"]'); await sleep(100);
  check((await P.A.p.textContent('#tNext')) === '1', 'A: 違う数字を押しても進まない');
  for (let n = 1; n <= 5; n++) await P.A.p.click(`.tcell[data-n="${n}"]`);
  check((await P.A.p.textContent('#tNext')) === '6', 'A: 正しい順に押すと進む');
  await P.B.p.reload(); // 途中リロード
  await P.B.p.waitForSelector('.warn h2');
  check((await P.B.p.textContent('#app')).includes('挑戦が中断されました'), 'B: 途中リロードでロック表示');
  await shot(P.B.p, 'edge-locked');
  const st = await get('state');
  for (const t of ['A', 'C', 'D', 'E']) for (let n = t === 'A' ? 6 : 1; n <= 16; n++) await P[t].p.click(`.tcell[data-n="${n}"]`);
  await sleep(500);
  // 管理者が B に再挑戦を許可
  await admin.click(`[data-act="retryOne"][data-uid="${P.B.uid}"]`);
  await P.B.p.waitForSelector('.tcell', { timeout: 5000 });
  check(true, 'B: 再挑戦許可で画面が戻る');
  await sleep(3500);
  for (let n = 1; n <= 16; n++) await P.B.p.click(`.tcell[data-n="${n}"]`);
  await sleep(600);
  const subs = await get(`subs/${st.runId}`);
  check(subs[P.A.uid]?.res?.n === 16, 'A: ゴールが記録された');
  check(subs[P.B.uid]?.res?.n === 16, 'B: 再挑戦の記録が届いた');
  // 二重送信（ブラウザから直接）→ 拒否
  const dup = await P.C.p.evaluate(async ({ run, uid }) => {
    const r = await fetch('/__mock/write', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'update', uid, value: { [`subs/${run}/${uid}/res`]: { v: 1, n: 16, at: { '.sv': 'timestamp' } } } }) });
    return r.status;
  }, { run: st.runId, uid: P.C.uid });
  check(dup === 403, 'C: 同じラウンドの二重送信は拒否');
  await admin.click('[data-act="finish"]'); await sleep(500);
  const judging = await admin.textContent('#tabBody');
  check(/タイム/.test(judging), '集計画面にタイムが表示');
  await shot(admin, 'edge-judging');
  // 手動修正：Aを3位に
  await admin.selectOption('.ovr[data-team="A"]', '3'); await sleep(300);
  await admin.click('[data-act="publish"]'); await sleep(600);
  const r1 = await get('results/r1');
  check(r1.rows.A.rank === 3 && r1.rows.A.manual === true, '手動修正した順位が保存');
  // やり直し
  await admin.click('[data-tab="setup"]'); await sleep(200);
  await admin.click('[data-act="redo"]'); await sleep(500);
  const st2 = await get('state');
  check(st2.phase === 'ready' && st2.runId !== st.runId && !(await get('results/r1')), 'やり直しで結果が消え代表者発表に戻る');
  // 受付締切 → 新規参加不可
  await admin.click('[data-tab="members"]'); await sleep(200);
  await admin.click('[data-act="toggleReg"]'); await sleep(300);
  const late = await newPage(browser, 'late');
  await late.goto(BASE + '/index.html?mock&p=late');
  await late.waitForSelector('#joinGate .note');
  check((await late.textContent('#joinGate')).includes('締め切') && !(await late.$('#startJoin')), '締切後は登録できない表示（参加するボタンも出ない）');
  // 削除 → 本人は登録画面に戻る（代表者以外）
  await admin.click('[data-act="toggleReg"]'); await sleep(300);
  await late.waitForSelector('#startJoin'); await late.click('#startJoin');
  await late.fill('#nameIn', '遅刻者'); await late.click('.team-btn[data-team="A"]'); await late.click('#joinBtn');
  await late.waitForSelector('#lobbyMain, #app .game-intro', { timeout: 5000 });
  const lateUid = await uidOf(late);
  await admin.click(`[data-act="kick"][data-uid="${lateUid}"]`); await sleep(600);
  check(!!(await late.$('#nameIn')), '削除された人は登録画面に戻る');
  // 総合リセット
  await admin.click('[data-tab="setup"]'); await sleep(200);
  await admin.click('[data-act="resetAll"]'); await sleep(600);
  check(!(await get('members')) && (await get('state')).phase === 'lobby', '全データ初期化');
  await sleep(500);
  check(!!(await P.C.p.$('#nameIn')), '初期化後、参加者は登録画面へ');
  check((await P.C.p.textContent('#joinGate')).includes('合図があるまでお待ちください') && !(await P.C.p.$('#startJoin')), '初期化後は受付前：QRを読んでも「栗栖から合図があるまでお待ちください」');
  const early = await newPage(browser, 'early');
  await early.goto(BASE + '/index.html?mock&p=early'); await early.waitForSelector('#joinGate .gate-wait');
  check((await early.textContent('#joinGate')).includes('QRは読むなと書いてありましたよね'), '受付前にQRを読んだ人への一言が出る');
  check(!(await early.isVisible('#nameIn')), '受付前は名前・チームの入力欄が出ない');
  await admin.click('[data-tab="control"]'); await sleep(200);
  await admin.click('[data-act="openReg"]'); await sleep(500);
  check((await early.textContent('#joinGate')).includes('お待たせしました') && !!(await early.$('#startJoin')), '合図（受付開始）で「お待たせしました！」と「参加する」ボタンが出る');
  await early.click('#startJoin'); await sleep(200);
  check(await early.isVisible('#teamPick') && await early.isVisible('#nameIn'), '「参加する」を押すとチームと名前の入力が出る');
  await early.click('.team-btn[data-team="B"]'); await early.fill('#nameIn', '早起きさん'); await early.click('#joinBtn');
  await early.waitForSelector('#lobbyMain', { timeout: 5000 });
  check(true, '受付開始後に登録できる');
  console.log('page errors:', errors.length, errors.join('\n'));
  await browser.close();
})().catch(e => { console.error('EDGE FAILED', e); console.log(errors.join('\n')); process.exit(1); });

async function shot(p, n) { await p.screenshot({ path: `${SHOTS}/${n}.png` }); }
