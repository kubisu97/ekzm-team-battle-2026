// 参加者画面・管理画面で共通の表示部品
import { TEAMS, TEAM_INFO, GAMES, OVERVIEW, POINTS, ROUND_GAMES, DEFAULT_MULT, TOTAL_ROUNDS, TQUIZ_PTS_DEFAULT, SECRET_GAME, orderRows, computeTotals, overallRanking } from './logic.js?v=15';
import { sfx, confetti, vibrate } from './fx.js?v=15';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** 記録の説明文を、区切りの良いところでだけ折り返すように整形（例：「誤差 −0.12秒」「（記録 9.88秒）」） */
export function detailHTML(d) {
  return String(d ?? '').split(/(?=（)|(?<=・)/).map(x => `<span class="seg">${esc(x)}</span>`).join('');
}

export const tvars = t => `--tc:${TEAM_INFO[t]?.color || '#888'};--tct:${TEAM_INFO[t]?.text || '#fff'};--tg:${TEAM_INFO[t]?.glow || 'transparent'};--tcd:${t === 'B' ? '#9a6f00' : TEAM_INFO[t]?.color || '#888'}`;

/** 見出し：英語ラベル「( Label )」＋日本語タイトル（ekzm.co.jp のセクション見出しのトーン） */
export const head = (en, ja, extra = '') => `<div class="card-head"><div><span class="label">${esc(en)}</span><h2>${ja}</h2></div>${extra}</div>`;

/** ゲーム番号のピル */
export const gameTag = key => `<span class="gnum">GAME ${GAMES[key]?.num || ''}</span>`;

/** 線画のキューブ（サイトのイラストのトーンに合わせた装飾） */
export const cubeSVG = (w = 120) => `<svg class="deco" width="${w}" viewBox="0 0 160 110" aria-hidden="true" fill="none" stroke="#112850" stroke-width="1.6" stroke-linejoin="round">
  <path d="M30 52 L58 38 L86 52 L58 66 Z" fill="#fff"/><path d="M30 52 L30 82 L58 96 L58 66 Z" fill="#c9d6ea"/><path d="M58 66 L58 96 L86 82 L86 52 Z" fill="#fff"/>
  <path d="M86 30 L108 19 L130 30 L108 41 Z" fill="#fdf1c9"/><path d="M86 30 L86 54 L108 65 L108 41 Z" fill="#f5c842"/><path d="M108 41 L108 65 L130 54 L130 30 Z" fill="#fdf1c9"/>
  <rect x="104" y="72" width="16" height="16" fill="#009844" stroke="none"/><rect x="124" y="80" width="10" height="10" fill="#e50012" stroke="none"/><rect x="18" y="20" width="14" height="14" fill="#dbdcdc" stroke="none"/>
</svg>`;

export const ICON = {
  soundOn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
  soundOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
  logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4h4v16h-4"/><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/></svg>',
};

/** 得点表（1位100…5位10、倍率つき） */
export function pointsHTML(mult = 1) {
  const m = Number(mult) || 1;
  return `<div class="points">${POINTS.map((p, i) => `<div><b>${p * m}</b><small>${i + 1}位</small></div>`).join('')}</div>`;
}

/** 参加者に見せるゲームの数。GAME 05 を伏せている間は 4（参加者の画面が render のたびに設定。管理画面は 5 のまま） */
let shownRounds = TOTAL_ROUNDS;
export function setShownRounds(n) { shownRounds = Number(n) || TOTAL_ROUNDS; }

/** 説明スライド1枚分（参加者の全画面表示と、管理画面のプレビューで共通） */
export function explainSlideHTML(sl) {
  if (!sl) return '';
  // games が 'secret' のときは、最後のゲーム（GAME 05）を一覧に出さない
  const games = () => `<ol class="xs-games">${ROUND_GAMES.map((k, i) => (sl.games === 'secret' && k === SECRET_GAME ? '' : `<li><span class="gnum">GAME ${GAMES[k].num}</span><span class="xg-t"><b>${esc(GAMES[k].title)}</b>${DEFAULT_MULT[i] > 1 ? `<em class="x2">得点${DEFAULT_MULT[i]}倍</em>` : ''}<small>${esc(GAMES[k].lead)}</small></span></li>`)).join('')}</ol>`;
  return `<div class="xs">
    <p class="xs-kicker">${esc(sl.kicker)}</p>
    ${sl.hero ? `<p class="xs-hero">GAME <b>${esc(sl.hero)}</b></p>` : ''}
    <h2 class="xs-title">${esc(sl.title)}</h2>
    ${sl.lead ? `<p class="xs-lead">${esc(sl.lead)}</p>` : ''}
    ${sl.teams ? `<div class="xs-teams">${TEAMS.map(t => `<span class="tbadge" style="${tvars(t)}">${t}</span>`).join('')}</div>` : ''}
    ${sl.games ? games() : ''}
    ${sl.steps?.length ? `<ol class="xs-steps">${sl.steps.map(x => `<li>${x}</li>`).join('')}</ol>` : ''}
    ${sl.list?.length ? `<ul class="xs-list">${sl.list.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}
    ${sl.points ? pointsHTML(sl.points) : ''}
    ${sl.warn ? `<p class="xs-warn">${esc(sl.warn)}</p>` : ''}
    ${sl.note ? `<p class="xs-note">${esc(sl.note)}</p>` : ''}
  </div>`;
}

/** 説明スライドの見出し（「大会の説明」「GAME 02 早押しクイズの説明」） */
export const explainName = key => key === 'opening' ? '大会の説明' : `GAME ${GAMES[key]?.num || ''} ${GAMES[key]?.title || ''}の説明`;

/** ゲームの遊び方（手順・順位の決め方・注意） */
export function howtoHTML(key, { mult = 1, role = 'all', open = false, tquizPts = TQUIZ_PTS_DEFAULT } = {}) {
  const g = GAMES[key];
  if (!g) return '';
  // 手順（3ステップ）は常に表示。細かいルールは「くわしく」に畳んで、画面を短くする
  return `<ol class="howto">${g.howto.map(h => `<li>${h}</li>`).join('')}</ol>
    ${key === 'iai' ? `<div class="infobox alert"><span class="k">注意</span>${esc(g.tips)}</div>` : ''}
    <details class="more" ${open ? 'open' : ''}><summary>順位の決め方・得点をくわしく見る</summary>
      <div class="infobox"><span class="k">順位の決め方</span>${esc(g.judge)}</div>
      ${key !== 'iai' ? `<div class="infobox"><span class="k">ポイント</span>${esc(g.tips)}</div>` : ''}
      ${role !== 'rep' ? `<div class="infobox"><span class="k">観戦する人は</span>${esc(g.spec)}</div>` : ''}
      <div class="infobox"><span class="k">得点${Number(mult) > 1 ? `（このゲームは${mult}倍）` : ''}</span>${key === 'tquiz' ? `<p class="tq-pts">正解1問ごとに <b>${(Number(tquizPts) || TQUIZ_PTS_DEFAULT) * (Number(mult) || 1)}点</b></p>` : pointsHTML(mult)}</div>
    </details>`;
}

/** ゲームの進み具合 */
export function progressHTML(round, phase) {
  return `<div class="progress" aria-label="${shownRounds}ゲーム中${round}ゲーム目"><em>GAME</em>${Array.from({ length: shownRounds }, (_, i) => i + 1).map(n => {
    const cls = n < round || (n === round && (phase === 'results' || phase === 'mid' || phase === 'final')) ? 'done' : n === round ? 'cur' : '';
    return `<span class="${cls}">${n}</span>`;
  }).join('')}</div>`;
}

/** 画面上部の「いまやること」 */
export function nowHTML({ tag = 'いま', title, sub = '', kind = '' }) {
  return `<div class="now ${kind}"><span class="tag">${esc(tag)}</span><span class="txt"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span></div>`;
}

/** 全体の遊び方（ヘルプ） */
export function helpHTML({ secret = false } = {}) {
  return `${head('How to play', 'EKZM TEAM BATTLE の遊び方')}
    <ol class="howto">${OVERVIEW.flow.map(h => `<li>${h}</li>`).join('')}</ol>
    <h3>得点</h3>${pointsHTML(1)}<p class="fine">${esc(OVERVIEW.scoring)}</p>
    <h3>${secret ? TOTAL_ROUNDS - 1 : TOTAL_ROUNDS}つのゲーム</h3>
    ${ROUND_GAMES.map(k => GAMES[k]).map(g => (secret && g.key === SECRET_GAME
      ? ''
      : `<div class="game-mini"><p>${gameTag(g.key)}<b>${esc(g.title)}</b></p><p class="muted" style="margin:0">${esc(g.lead)}。${esc(g.judge)}</p></div>`)).join('')}
    <h3>困ったときは</h3>
    <ul class="checklist">${OVERVIEW.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>`;
}

export function openHelp(opts = {}) {
  const ov = document.createElement('div');
  ov.className = 'help-modal';
  ov.innerHTML = `<div class="help-sheet" role="dialog" aria-label="遊び方"><button class="btn btn-sm close" type="button">閉じる</button>${helpHTML(opts)}</div>`;
  ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('.close')) ov.remove(); });
  document.body.appendChild(ov);
}
export const teamBadge = (t, extra = '') => `<span class="tbadge ${extra}" style="${tvars(t)}">${esc(t)}</span>`;

export function toast(msg, kind = 'info', ms = 3200) {
  let box = document.getElementById('toasts');
  if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, ms);
}

/** サーバー時刻 → この端末の performance.now() 基準時刻 */
export function perfAt(be, serverT) {
  return performance.now() + (Number(serverT) - be.serverNow());
}

/** 指定時刻まで rAF で待ち、ちょうど描画するフレームで onGo(now) を呼ぶ */
export function waitUntil(perfTarget, { onTick, onGo }) {
  let raf = 0;
  let to = 0;
  let last = null;
  let dead = false;
  const loop = () => {
    cancelAnimationFrame(raf); clearTimeout(to);
    if (dead) return;
    const now = performance.now();
    const remain = perfTarget - now;
    if (remain <= 0) { dead = true; onGo?.(now); return; }
    const n = Math.ceil(remain / 1000);
    if (n !== last) { last = n; onTick?.(n, remain); }
    schedule();
  };
  // 通常は rAF（描画フレームに合わせる）。rAF が止まる環境ではタイマーで代替
  const schedule = () => { raf = requestAnimationFrame(loop); to = setTimeout(loop, 60); };
  schedule();
  return () => { dead = true; cancelAnimationFrame(raf); clearTimeout(to); };
}

/** カウントダウン表示（3,2,1,START!）。COUNTDOWN 中の大きな数字。 */
export function countdownOverlay(host, perfGo, { label = '', sub = '', onGo, sound = true } = {}) {
  const ov = document.createElement('div');
  ov.className = 'cd-overlay';
  ov.innerHTML = `<div class="cd-label">${esc(label)}</div><div class="cd-num">…</div>${sub ? `<div class="cd-sub">${esc(sub)}</div>` : ''}`;
  host.appendChild(ov);
  const num = ov.querySelector('.cd-num');
  const stop = waitUntil(perfGo, {
    onTick(n) {
      if (n > 3) { num.textContent = 'READY'; num.className = 'cd-num small'; return; }
      num.textContent = n; num.className = 'cd-num'; void num.offsetWidth; num.classList.add('pop');
      if (sound) sfx.tick();
      vibrate(20);
    },
    onGo(now) {
      ov.remove();
      onGo?.(now);
    },
  });
  return () => { stop(); ov.remove(); };
}

export function scoreboardHTML(results, adjust, { me = null, title = '総合ランキング', compact = false } = {}) {
  const totals = computeTotals(results, adjust);
  const ranking = overallRanking(totals);
  const max = Math.max(1, ...ranking.map(r => r.pts));
  const played = Object.keys(results || {}).length;
  return `<section class="card scoreboard ${compact ? 'compact' : ''}">
    ${head('Ranking', esc(title), `<span class="chip">${played}/${shownRounds} ゲーム終了</span>`)}
    <ol class="ranklist">${ranking.map(r => `
      <li class="rankrow ${me === r.team ? 'me' : ''}" style="${tvars(r.team)}">
        <span class="rk">${r.rank}<small>位</small></span>
        ${teamBadge(r.team)}
        <span class="bar"><i style="width:${Math.round((r.pts / max) * 100)}%"></i></span>
        <b class="pts">${r.pts}<small>pt</small></b>
      </li>`).join('')}
    </ol>
  </section>`;
}

/** 5チームを1行で見せる小さな一覧（cells: [{t, top, sub, cls}]） */
export function teamStripHTML(cells, { me = null, title = '' } = {}) {
  return `<div class="tstrip">${title ? `<p class="tstrip-h">${title}</p>` : ''}<ol>${cells.map(c => `<li class="${c.cls || ''} ${me === c.t ? 'mine' : ''}" style="${tvars(c.t)}">${teamBadge(c.t)}<b>${c.top ?? ''}</b><small>${c.sub ?? ''}</small></li>`).join('')}</ol></div>`;
}

/** 総合順位を1行で（順位・チーム・合計点） */
export function rankStripHTML(results, adjust, { me = null, title = '総合順位' } = {}) {
  const ranking = overallRanking(computeTotals(results, adjust));
  const played = Object.keys(results || {}).length;
  return teamStripHTML(ranking.map(r => ({ t: r.team, top: `${r.rank}位`, sub: `${r.pts}pt`, cls: r.rank === 1 ? 'top' : '' })), { me, title: `${title}<span>${played}/${shownRounds} ゲーム終了</span>` });
}

/**
 * 司会者のボタンで1つずつ出す発表（ゲーム結果・総合結果で共通）
 * step = 出した数（下位から）。showAt = いちばん新しく出したものを見せるサーバー時刻（それまではドラムロール）
 * 戻り値の update(step, showAt) で進める。step が減ったら（もう一度発表）最初から。
 */
function stepReveal(host, { be, items, onEach, onDone }) {
  const wait = host.querySelector('.reveal-wait');
  let shown = 0;
  let timer = 0;
  let doneTimer = 0;
  let drumTimer = 0;
  const n = items.length;
  const paintWait = () => { if (wait) wait.hidden = shown >= n; };
  function update(step, showAt) {
    const target = Math.max(0, Math.min(n, Number(step) || 0));
    if (target < shown) {
      clearTimeout(timer); clearTimeout(doneTimer); clearTimeout(drumTimer);
      items.forEach(el => el.classList.remove('shown'));
      shown = 0;
      onDone?.(false);
    }
    if (target === shown) { paintWait(); return; }
    clearTimeout(timer);
    // 間の分（あとから開いた人・まとめて出したとき）はすぐ見せ、いちばん新しい1つだけ合図に合わせて出す
    for (let i = shown; i < target - 1; i++) items[i].classList.add('shown');
    const last = target - 1;
    const delay = perfAt(be, Number(showAt) || 0) - performance.now();
    const show = () => {
      items[last].classList.add('shown');
      onEach?.(last, last === n - 1, delay > -800);
      if (target === n) doneTimer = setTimeout(() => onDone?.(true), 1400);
      paintWait();
    };
    shown = target;
    clearTimeout(drumTimer);
    if (delay > 50) {
      const sec = Math.min(2.5, delay / 1000);
      drumTimer = setTimeout(() => sfx.drum(sec), Math.max(0, delay - sec * 1000));
      timer = setTimeout(show, delay);
    }
    else show();
    paintWait();
  }
  return { update, destroy() { clearTimeout(timer); clearTimeout(doneTimer); clearTimeout(drumTimer); } };
}

/** ラウンド結果の発表（司会者が「次を発表」を押すたびに、5位から1つずつ全員のスマホに出る） */
export function mountRoundReveal(host, { be, result, round, results, adjust, me = null, step = 0, showAt = 0, hideTotals = false }) {
  const game = GAMES[result.game] || {};
  const rows = orderRows(result.rows);
  const seq = [...rows].reverse(); // 下位から発表
  host.innerHTML = `<section class="card reveal-card">
      <div class="reveal-title"><span class="label">Result</span>
      <h2>${gameTag(result.game)}${esc(game.title || '')} 結果発表${Number(result.mult) > 1 ? `<span class="x2">得点${result.mult}倍</span>` : ''}</h2>
      <p class="fine">${result.game === 'tquiz' ? '正解数の少ないチームから順に発表。「+」は正解1問ごとの得点の合計です。' : '5位から順に発表。「+」はこのゲームの得点です。'}</p></div>
      <p class="reveal-wait">司会者の発表を待っています<span class="wait-dots"><i></i><i></i><i></i></span></p>
      <ol class="reveal-list">${seq.map(r => `
        <li class="reveal-item ${r.rank === 1 ? 'first' : ''} ${me === r.team ? 'me' : ''}" style="${tvars(r.team)}">
          <span class="rk">${r.rank ? `${r.rank}<small>位</small>` : '<small>失格</small>'}</span>
          ${teamBadge(r.team)}
          <span class="who"><b>${esc(r.name)}</b><small>${detailHTML(r.detail)}</small></span>
          <b class="gain">+${r.pts}</b>
        </li>`).join('')}</ol>
    </section><div class="reveal-after"></div>`;
  const items = [...host.querySelectorAll('.reveal-item')];
  const after = host.querySelector('.reveal-after');
  const ctl = stepReveal(host, {
    be, items,
    onEach(i, isLast, live) {
      if (!live) return;
      if (isLast) { sfx.fanfare(); confetti(3500, [TEAM_INFO[seq[i].team].color, '#112850', '#f5c842', '#ffffff']); vibrate([60, 40, 120]); }
      else sfx.reveal();
    },
    onDone(done) { after.innerHTML = done && !hideTotals ? `<section class="card slim">${rankStripHTML(results, adjust, { me, title: `第${round}ゲーム終了時点の総合順位` })}</section>` : ''; },
  });
  ctl.update(step, showAt);
  return ctl;
}

/** 総合結果発表（司会者が「次を発表」を押すたびに5位から1つずつ。1位のあとに優勝チームを大きく） */
export function mountFinalReveal(host, { be, results, adjust, members = {}, me = null, step = 0, showAt = 0, mid = false }) {
  const totals = computeTotals(results, adjust);
  const ranking = overallRanking(totals);
  const seq = [...ranking].reverse();
  const champs = ranking.filter(r => r.rank === 1);
  const memberNames = t => { const ns = Object.values(members || {}).filter(m => m.team === t).map(m => m.name); return ns.map((n, i) => `<span class="seg">${esc(n)}${i < ns.length - 1 ? '・' : ''}</span>`).join(''); };
  host.innerHTML = `<section class="card final-card">
      <div class="reveal-title"><span class="label">Final Result</span><h2>総合結果発表</h2><p class="fine">${mid ? Object.keys(results || {}).length : TOTAL_ROUNDS}ゲームの合計点で、5位から順に発表します。</p></div>
      <p class="reveal-wait">司会者の発表を待っています<span class="wait-dots"><i></i><i></i><i></i></span></p>
      <ol class="reveal-list final">${seq.map(r => `
        <li class="reveal-item ${r.rank === 1 ? 'first' : ''} ${me === r.team ? 'me' : ''}" style="${tvars(r.team)}">
          <span class="rk">${r.rank}<small>位</small></span>${teamBadge(r.team)}
          <span class="who"><b>${esc(r.team)}チーム</b><small>${memberNames(r.team) || '&nbsp;'}</small></span>
          <b class="gain">${r.pts}<small>pt</small></b>
        </li>`).join('')}</ol>
      <div class="champion">${champs.map(c => `<div class="champ" style="${tvars(c.team)}"><span class="crown">CHAMPION</span><b>${esc(c.team)}チーム</b><span>総合優勝！</span></div>`).join('')}</div>
    </section>`;
  const items = [...host.querySelectorAll('.reveal-item')];
  const champ = host.querySelector('.champion');
  const ctl = stepReveal(host, {
    be, items,
    onEach(i, isLast, live) {
      if (!live) return;
      if (isLast) sfx.fanfare(); else sfx.reveal();
    },
    onDone(done) {
      const was = champ.classList.contains('shown');
      champ.classList.toggle('shown', done);
      if (done && !was) {
        vibrate([80, 60, 80, 60, 200]);
        confetti(6000, champs.map(c => TEAM_INFO[c.team].color).concat(['#112850', '#f5c842', '#e50012', '#009844']));
      }
    },
  });
  ctl.update(step, showAt);
  return ctl;
}

/**
 * 最終チャンス演出（パチンコ風の全画面カットイン、約6.6秒）。司会者が結果発表中に出すと全員のスマホに同時に出る
 * 0〜1.3秒：赤点滅のサイレン → 1.3秒：「最終チャンス！！！」が叩きつけられる → 2.6秒：背景が虹色に変化 → 6秒でフェードアウト
 * 1.5秒：Pちゃんが下から飛び出して、2.6秒にくるっと回り、そのあとは跳ねながら左右に揺れる
 * sub は1行ずつの配列（行の途中で折り返さないように）
 */
export const CHANCE_MS = 8200;
export const CHANCE_IMG = 'img/pchan.png?v=15'; // 会社のマスコット Pちゃん
export function playChance({ note = '', sub = [], lead = '', head1 = 'ラスト' } = {}) {
  const lines = [].concat(sub).filter(Boolean);
  document.querySelector('.chance')?.remove();
  const el = document.createElement('div');
  el.className = 'chance';
  el.setAttribute('role', 'alert');
  el.innerHTML = `<div class="ch-stage">
      <div class="ch-rays"></div><div class="ch-rays ch-rainbow"></div><div class="ch-glow"></div>
      <div class="ch-main" aria-label="${esc(head1)}チャンス！！！"><b class="ch-l1">${esc(head1)}</b><b class="ch-l2">チャンス</b><b class="ch-l3">！！！</b></div>
      <div class="ch-pchan"><img src="${CHANCE_IMG}" alt="Pちゃん"></div>
      ${lines.length || note || lead ? `<div class="ch-sub">${lead ? `<em>${esc(lead)}</em>` : ''}${note ? `<small>${esc(note)}</small>` : ''}${lines.map(l => `<b>${esc(l)}</b>`).join('')}</div>` : ''}
    </div>
    <div class="ch-pre"><span>！？</span></div><div class="ch-flash"></div>`;
  document.body.appendChild(el);
  sfx.chance();
  vibrate([80, 80, 80, 80, 80, 80, 80, 740, 400]);
  const t = setTimeout(() => el.remove(), CHANCE_MS);
  return () => { clearTimeout(t); el.remove(); };
}

export function rosterHTML(members, { me = null, used = {}, online = null } = {}) {
  const byTeam = Object.fromEntries(TEAMS.map(t => [t, []]));
  for (const [uid, m] of Object.entries(members || {})) if (byTeam[m.team]) byTeam[m.team].push({ uid, ...m });
  return `<div class="roster">${TEAMS.map(t => `
    <div class="roster-team" style="${tvars(t)}">
      <div class="roster-head">${teamBadge(t)}<span>${byTeam[t].length}人</span></div>
      <ul>${byTeam[t].sort((a, b) => String(a.slot).localeCompare(String(b.slot))).map(m => `<li class="${m.uid === me ? 'me' : ''}">${online ? `<i class="dot ${online[m.uid] ? 'on' : ''}"></i>` : ''}${esc(m.name)}${used?.[m.uid] ? ' <small class="played">出場済</small>' : ''}</li>`).join('') || '<li class="empty">まだいません</li>'}</ul>
    </div>`).join('')}</div>`;
}
