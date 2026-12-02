import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';

const members = { a: { name: 'A子', team: 'A' }, b: { name: 'B男', team: 'B' }, c: { name: 'C太', team: 'C' }, d: { name: 'D美', team: 'D' }, e: { name: 'E吉', team: 'E' } };
const reps = { A: 'a', B: 'b', C: 'c', D: 'd', E: 'e' };

test('10秒：誤差の小さい順、同誤差は同順位・同得点、次は飛ばす', () => {
  const T = L.TEN_TARGET;
  const subs = { a: { res: { v: T + 50 } }, b: { res: { v: T - 50 } }, c: { res: { v: T + 500 } }, d: { res: { v: T + 1000 } }, e: { res: { v: T - 2000 } } };
  const r = L.rankRows('ten', L.buildRows('ten', reps, members, subs), 1);
  assert.equal(r.A.rank, 1); assert.equal(r.B.rank, 1);
  assert.equal(r.A.pts, 100); assert.equal(r.B.pts, 100);
  assert.equal(r.C.rank, 3); assert.equal(r.C.pts, 50);
  assert.equal(r.D.rank, 4); assert.equal(r.D.pts, 30);
  assert.equal(r.E.rank, 5); assert.equal(r.E.pts, 10);
  assert.match(r.A.detail, /誤差 \+0\.050秒/);
  assert.match(r.B.detail, /誤差 −0\.050/);
});

test('10秒：記録なしは順位なし0点', () => {
  const subs = { a: { res: { v: 10001 } } };
  const r = L.rankRows('ten', L.buildRows('ten', reps, members, subs), 1);
  assert.equal(r.A.rank, 1); assert.equal(r.A.pts, 100);
  assert.equal(r.B.rank, null); assert.equal(r.B.pts, 0); assert.equal(r.B.detail, '記録なし');
});

test('居合：フライング・100ms未満は失格0点、速い順', () => {
  const subs = { a: { res: { v: 250, f: false } }, b: { res: { v: 0, f: true } }, c: { res: { v: 80, f: false } }, d: { res: { v: 210, f: false } }, e: { res: { v: 3000, f: false } } };
  const r = L.rankRows('iai', L.buildRows('iai', reps, members, subs), 1);
  assert.equal(r.D.rank, 1); assert.equal(r.A.rank, 2); assert.equal(r.E.rank, 3);
  assert.equal(r.B.status, 'foul'); assert.equal(r.B.pts, 0);
  assert.equal(r.C.status, 'foul'); assert.equal(r.C.pts, 0);
  assert.equal(r.E.pts, 50);
});

test('連打：多い順・同数は同順位、2倍', () => {
  const subs = { a: { res: { v: 60 } }, b: { res: { v: 72 } }, c: { res: { v: 72 } }, d: { res: { v: 55 } }, e: { res: { v: 999 } } };
  const r = L.rankRows('tap', L.buildRows('tap', reps, members, subs), 2);
  assert.equal(r.E.rank, 1); assert.equal(r.E.pts, 200); // 999 は上限に丸め
  assert.equal(r.B.rank, 2); assert.equal(r.C.rank, 2); assert.equal(r.B.pts, 140); assert.equal(r.C.pts, 140);
  assert.equal(r.A.rank, 4); assert.equal(r.A.pts, 60);
  assert.equal(r.D.rank, 5); assert.equal(r.D.pts, 20);
});

test('クイズ：正解数→正解時間合計、誤答は下位、全問誤答同士は同順位', () => {
  const answers = [0, 2, 1];
  const subs = {
    a: { q0: { v: 3000, c: 0 }, q1: { v: 4000, c: 2 }, q2: { v: 5000, c: 1 } }, // 3問 12.0s
    b: { q0: { v: 1000, c: 0 }, q1: { v: 1000, c: 2 }, q2: { v: 1000, c: 3 } }, // 2問 2.0s
    c: { q0: { v: 2000, c: 0 }, q1: { v: 9000, c: 2 }, q2: { v: 9000, c: 1 } }, // 3問 20s
    d: { q0: { v: 500, c: 1 }, q1: { v: 500, c: 1 } },                           // 0問
    e: {},                                                                        // 未回答
  };
  const r = L.rankRows('quiz', L.buildRows('quiz', reps, members, subs, { answers, quizTotal: 3 }), 1);
  assert.equal(r.A.rank, 1); assert.equal(r.C.rank, 2); assert.equal(r.B.rank, 3);
  assert.equal(r.D.rank, 4); assert.equal(r.E.rank, 4); assert.equal(r.D.pts, 30); assert.equal(r.E.pts, 30);
  assert.match(r.D.detail, /0\/3問正解/);
});

test('管理者の手動修正（順位指定・失格）', () => {
  const subs = { a: { res: { v: L.TEN_TARGET } }, b: { res: { v: L.TEN_TARGET + 100 } } };
  const r = L.rankRows('ten', L.buildRows('ten', { A: 'a', B: 'b' }, members, subs), 1, { A: 'dq', B: '1' });
  assert.equal(r.A.pts, 0); assert.equal(r.A.rank, null); assert.equal(r.B.rank, 1); assert.equal(r.B.pts, 100);
});

test('累計と総合順位（同点は同順位）', () => {
  const results = {
    r1: { rows: { A: { pts: 100 }, B: { pts: 70 }, C: { pts: 50 }, D: { pts: 30 }, E: { pts: 10 } } },
    r2: { rows: { A: { pts: 10 }, B: { pts: 30 }, C: { pts: 50 }, D: { pts: 70 }, E: { pts: 100 } } },
  };
  const totals = L.computeTotals(results, { E: 5 });
  assert.deepEqual(totals, { A: 110, B: 100, C: 100, D: 100, E: 115 });
  const rk = L.overallRanking(totals);
  assert.equal(rk[0].team, 'E'); assert.equal(rk[0].rank, 1);
  assert.equal(rk[1].team, 'A'); assert.equal(rk[1].rank, 2);
  assert.deepEqual(rk.slice(2).map(x => x.rank), [3, 3, 3]);
});

test('名前の正規化', () => {
  assert.equal(L.cleanName('  <b>くりす</b>  '), 'bくりす/b');
  assert.equal(L.cleanName('a'.repeat(30)).length, 16);
});

test('個人賞：応援団長賞・声援王・記録の賞（発表済みのゲームだけ、同数は全員）', () => {
  const results = {
    r1: { runId: 'a', game: 'ten', rows: { A: { uid: 'u1', name: '一', team: 'A', rank: 1, status: 'ok', detail: '誤差 +0.012秒' }, B: { uid: 'u2', name: '二', team: 'B', rank: 2, status: 'ok' } } },
    r2: { runId: 'b', game: 'quiz', rows: { A: { uid: 'u3', name: '三', team: 'A', rank: 1, status: 'ok' }, B: { uid: 'u4', name: '四', team: 'B', rank: 1, status: 'ok' } } },
  };
  const members = { u1: { name: '一', team: 'A' }, u2: { name: '二', team: 'B' }, u3: { name: '三', team: 'A' }, u4: { name: '四', team: 'B' }, u5: { name: '五', team: 'A' } };
  const cheer = { a: { u5: { A: 30, B: 5 }, u3: { B: 12 } }, b: { u1: { A: 20 }, u5: { B: 1 } }, redone: { u2: { A: 999 } } };
  const [given, ten] = L.computeAwards({ results, cheer, members, award2: 'ten' });
  assert.deepEqual(given.winners.map(w => [w.name, w.detail]), [['五', '36回']]);
  assert.deepEqual(ten.winners.map(w => w.name), ['一']);
  const got = L.computeAwards({ results, cheer, members, award2: 'cheerGot' })[1];
  assert.deepEqual(got.winners.map(w => [w.name, w.detail]), [['一', '30回']]);
  assert.deepEqual(L.computeAwards({ results, cheer, members, award2: 'quiz' })[1].winners.map(w => w.name).sort(), ['三', '四']);
  const tie = L.computeAwards({ results, cheer: { a: { u1: { A: 5 }, u2: { B: 5 } } }, members })[0];
  assert.equal(tie.winners.length, 2, '同数は2人とも受賞');
  assert.equal(L.computeAwards({ results: {}, cheer: {}, members })[0].winners.length, 0, '記録がなければ該当なし');
});

test('数字タッチ：ゴールした人は速い順、時間切れは押せた数の順でその下', () => {
  const subs = { a: { res: { v: 21000, n: 16 } }, b: { res: { v: 60000, n: 12 } }, c: { res: { v: 15500, n: 16 } }, d: { res: { v: 60000, n: 12 } }, e: { res: { v: 60000, n: 14 } } };
  const r = L.rankRows('touch', L.buildRows('touch', reps, members, subs), 1);
  assert.equal(r.C.rank, 1); assert.equal(r.A.rank, 2); assert.equal(r.E.rank, 3);
  assert.equal(r.B.rank, 4); assert.equal(r.D.rank, 4, '同じ数なら同順位');
  assert.match(r.C.detail, /15\.50秒/); assert.match(r.B.detail, /12\/16/);
  assert.equal(L.touchBoard('x').join(), L.touchBoard('x').join(), '同じ runId なら同じ並び');
  assert.deepEqual([...L.touchBoard('x')].sort((p, q) => p - q), Array.from({ length: 16 }, (_, i) => i + 1));
});

test('チーム対抗クイズ：得点は「正解数 × 1問あたりの点」（順位は関係なし）、失格は0点', () => {
  const answers = [0, 2, 1, 3, 0];
  const subs = {
    a: { q0: { v: 9000, c: 0 }, q1: { v: 20000, c: 2 }, q2: { v: 5000, c: 1 }, q3: { v: 5000, c: 3 }, q4: { v: 5000, c: 0 } }, // 5問
    b: { q0: { v: 1000, c: 0 }, q1: { v: 1000, c: 2 }, q2: { v: 1000, c: 3 } },                                            // 2問
    c: { q0: { v: 2000, c: 0 }, q1: { v: 9000, c: 2 }, q2: { v: 9000, c: 0 } },                                            // 2問（遅い）
    d: { q0: { v: 30000, c: -1 } },                                                                                         // 0問
    e: {},
  };
  const rows = L.buildRows('tquiz', reps, members, subs, { answers, quizTotal: 5 });
  const r = L.rankRows('tquiz', rows, 1, {}, { tquizPts: 30 });
  assert.equal(r.A.pts, 150); assert.equal(r.B.pts, 60); assert.equal(r.C.pts, 60); assert.equal(r.D.pts, 0); assert.equal(r.E.pts, 0);
  assert.equal(r.A.rank, 1); assert.equal(r.B.rank, 2); assert.equal(r.C.rank, 2); assert.equal(r.D.rank, 4); // 順位は表示用（正解数だけ。同数は同順位）
  assert.doesNotMatch(r.B.detail, /秒/);
  const r2 = L.rankRows('tquiz', rows, 1, { A: 'dq', B: '5' }, { tquizPts: 50 });
  assert.equal(r2.A.pts, 0); assert.equal(r2.B.pts, 100, '順位を変えても得点は正解数で決まる');
  assert.equal(L.rankRows('tquiz', rows, 1, {}, {}).A.pts, 5 * L.TQUIZ_PTS_DEFAULT, '未設定はデフォルト点');
  assert.equal(L.rankRows('tquiz', rows, 1, {}, { tquizPts: 7 }).A.pts, 5 * L.TQUIZ_PTS_DEFAULT, '選択肢にない点数はデフォルトに戻す');
  assert.equal(L.tquizPtsOf({ tquizPts: 40 }), 40); assert.equal(L.tquizPtsOf({}), L.TQUIZ_PTS_DEFAULT); assert.equal(L.tquizPtsOf(null), L.TQUIZ_PTS_DEFAULT);
});

test('5ゲーム構成：最後はチーム対抗クイズ、倍率はすべて1倍、制限時間', () => {
  assert.deepEqual(L.ROUND_GAMES, ['ten', 'quiz', 'touch', 'tap', 'tquiz']);
  assert.equal(L.TOTAL_ROUNDS, L.ROUND_GAMES.length);
  assert.deepEqual(L.DEFAULT_MULT, [1, 1, 1, 1, 1]);
  assert.equal(L.quizLimitOf('quiz'), 15000); assert.equal(L.quizLimitOf('tquiz'), 30000);
  assert.ok(L.isQuizGame('quiz') && L.isQuizGame('tquiz') && !L.isQuizGame('tap'));
  for (const k of L.ROUND_GAMES) assert.ok(L.GAMES[k], k);
  // 早押しクイズは相談禁止、チーム対抗クイズは相談OK
  assert.match(L.GAMES.quiz.rule, /禁止/); assert.match(L.GAMES.tquiz.rule, /相談/);
  // 代表者は前に出ない
  const all = JSON.stringify([L.OVERVIEW, ...L.ROUND_GAMES.flatMap(k => [L.explainSlides(k, { phase: 'ready' }), L.explainSlides(k, { phase: 'lobby' })]), L.explainSlides('opening')]);
  assert.doesNotMatch(all, /前へ|前に出/);
  const tqSlides = L.explainSlides('tquiz', { tquizPts: 40 });
  assert.ok(tqSlides.some(s => /40点/.test(s.title)), 'チーム対抗クイズの説明に1問あたりの点が出る');
});

test('チーム対抗クイズの代表者はランダム：出場回数がいちばん少ない人から選ぶ', () => {
  assert.ok(L.isRandomPick('tquiz') && !L.isRandomPick('quiz') && !L.isRandomPick('ten'));
  const mem = { a1: { team: 'A' }, a2: { team: 'A' }, a3: { team: 'A' }, a4: { team: 'A' }, b1: { team: 'B' } };
  const used = { a1: { r1: 'ten' }, a2: { r2: 'quiz' }, a3: { r3: 'touch', r4: 'tap' } }; // a4 だけ未出場
  for (let i = 0; i < 20; i++) assert.equal(L.randomPicks(mem, used).A, 'a4');
  const all1 = { a1: { r1: 'ten' }, a2: { r2: 'quiz' }, a3: { r3: 'touch' }, a4: { r4: 'tap' } }; // 全員1回ずつ → 4人全員が候補
  const seen = new Set(); for (const r of [0, 0.3, 0.6, 0.99]) seen.add(L.randomPicks(mem, all1, () => r).A);
  assert.equal(seen.size, 4);
  const p = L.randomPicks(mem, {});
  assert.equal(p.B, 'b1'); assert.equal(p.C, undefined, 'メンバーのいないチームは選ばない');
  const slides = L.explainSlides('tquiz', { phase: 'lobby' });
  assert.match(slides[slides.length - 1].title, /ランダム/);
});
