// EKZM TEAM BATTLE 2026 — 純粋ロジック（得点・順位・表示フォーマット）
// ブラウザと Node の両方から import できるよう、DOM や Firebase に依存しない。

export const TEAMS = ['A', 'B', 'C', 'D', 'E'];

export const TEAM_INFO = {
  A: { label: 'A', color: '#d9483b', text: '#ffffff', glow: 'rgba(217,72,59,.25)', name: '赤' },
  B: { label: 'B', color: '#e9b21c', text: '#112850', glow: 'rgba(233,178,28,.25)', name: '黄' },
  C: { label: 'C', color: '#1f9a55', text: '#ffffff', glow: 'rgba(31,154,85,.25)', name: '緑' },
  D: { label: 'D', color: '#2d63b0', text: '#ffffff', glow: 'rgba(45,99,176,.25)', name: '青' },
  E: { label: 'E', color: '#8a5bb0', text: '#ffffff', glow: 'rgba(138,91,176,.25)', name: '紫' },
};

export const POINTS = [100, 70, 50, 30, 10];
export const ROUND_GAMES = ['ten', 'quiz', 'touch', 'tap', 'tquiz'];
export const DEFAULT_MULT = [1, 1, 1, 1, 1];
export const TOTAL_ROUNDS = 5;
/** クイズ形式のゲーム（早押しクイズ・チーム対抗クイズ）。仕組みは共通で、相談の可否・制限時間・得点の付け方が違う */
export const isQuizGame = g => g === 'quiz' || g === 'tquiz';

// ゲームごとの定数
export const TEN_TARGET = 20000;     // 目標 20 秒
export const TEN_VISIBLE = 3000;     // 最初の 3 秒だけタイマーを見せる
export const TEN_LIMIT = 40000;      // 40 秒で自動停止
export const IAI_MIN_DELAY = 2500;   // 「構え」から「斬れ」までの最短待機
export const IAI_MAX_DELAY = 6500;   // 最長待機
export const IAI_FOUL_MS = 100;      // 100ms 未満の反応は予測押し＝フライング扱い
export const IAI_LIMIT = 3000;       // 「斬れ」から 3 秒で時間切れ
export const TAP_MS = 15000;         // 連打時間
export const TAP_LIVE_UNTIL = 13000; // 観戦画面の連打数は 13 秒まで公開（最後 2 秒は伏せる）
export const TAP_MAX = 400;          // 15 秒で物理的にありえない回数は弾く（ルールでも制限）
export const TOUCH_N = 16;           // 数字タッチ：1〜16
export const TOUCH_LIMIT = 60000;    // 60 秒で時間切れ
export const QUIZ_LIMIT = 15000;     // 早押しクイズ：1 問の制限時間
export const TQUIZ_LIMIT = 30000;    // チーム対抗クイズ：相談するので 1 問 30 秒
export const quizLimitOf = g => (g === 'tquiz' ? TQUIZ_LIMIT : QUIZ_LIMIT);
export const QUIZ_DEFAULT_COUNT = 5;
/** ゲームごとの出題数の初期値（チーム対抗クイズは6問） */
export const quizCountOf = g => (g === 'tquiz' ? 6 : QUIZ_DEFAULT_COUNT);
/** 出題のとき、問題文をタイピング風に流す時間（文字数に比例・0.8〜3秒）。選択肢はそのあとに出る */
export const quizTypeMs = text => Math.max(800, Math.min(3000, [...String(text || '')].length * 55));
export const QUIZ_MAX_COUNT = 10;
// チーム対抗クイズは順位ではなく「正解 1 問ごとに固定点」。点数は管理画面の「QR・設定」で変えられる
export const TQUIZ_PTS_DEFAULT = 30;
export const TQUIZ_PTS_OPTIONS = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
export const tquizPtsOf = config => (TQUIZ_PTS_OPTIONS.includes(Number(config?.tquizPts)) ? Number(config.tquizPts) : TQUIZ_PTS_DEFAULT);
/** 代表者を自分たちで決めず、ランダムで選ぶゲーム（チーム対抗クイズは相談して答えるので、誰が出ても同じ） */
export const isRandomPick = g => g === 'tquiz';

/**
 * 各チームの代表者をランダムに選ぶ。出場回数がいちばん少ない人の中から選ぶ（4人チームでも偏らない）。
 * @param members {uid: {team}}  @param used {uid: {r1: game, ...}}  @returns {team: uid}
 */
export function randomPicks(members = {}, used = {}, rand = Math.random) {
  const picks = {};
  for (const t of TEAMS) {
    const ms = Object.entries(members || {}).filter(([, m]) => m?.team === t).map(([u]) => u);
    if (!ms.length) continue;
    const count = u => Object.keys(used?.[u] || {}).length;
    const min = Math.min(...ms.map(count));
    const pool = ms.filter(u => count(u) === min);
    picks[t] = pool[Math.floor(rand() * pool.length) % pool.length];
  }
  return picks;
}
export const COUNTDOWN_MS = 4000;    // 3,2,1,START!

export const GAMES = {
  ten: {
    key: 'ten', num: '01', title: '20秒ぴったり', en: 'Just 20 Seconds', icon: '',
    rule: 'スタートと同時にタイマーが動き出す。最初の3秒だけ数字が見えて、あとは体内時計が頼り。ちょうど20秒だと思った瞬間にSTOPをタップ。20秒との誤差が小さい順に順位が決まる。',
    lead: '体内時計で、ちょうど20秒を当てるゲーム',
    howto: [
      '司会者の合図で、代表者のスマホに <b>3・2・1</b> のカウントダウンが出ます。',
      'スタートと同時にタイマーが動き出します。数字が見えるのは <b>最初の3秒だけ</b>。そのあとは「?.??」に変わります。',
      '心の中で数え続けて、<b>ちょうど20秒だと思った瞬間に「STOP」</b>をタップします。',
    ],
    judge: '20秒との誤差（ズレ）が小さい順。早すぎても遅すぎても同じ扱いです。',
    tips: '時計やほかの人のスマホを見るのはナシ。40秒たつと自動で止まります。',
    spec: '観戦画面にもタイマーが出ます（3秒以降は非表示）。誰がSTOPしたかは分かりますが、記録は結果発表まで秘密です。',
    mc: ['続いてのゲームは「20秒ぴったり」！', 'タイマーが見えるのは最初の3秒だけ。あとは体内時計で、ちょうど20秒だと思ったらSTOPです。'],
    mcGo: 'それではいきます。3・2・1、スタート！',
  },
  quiz: {
    key: 'quiz', num: '02', title: '早押しクイズ', en: 'Speed Quiz', icon: '',
    rule: '司会者が出題する4択クイズに代表者5人が同時に回答。チームメンバーへの相談・ヒントは禁止（代表者が1人で答える）。正解数が多い順、同じ正解数なら「正解した問題の合計回答時間」が短い順。1問の制限時間は15秒。',
    lead: 'Web制作にちなんだ4択クイズに、代表者が1人で早く・正しく答えるゲーム',
    howto: [
      '司会者が問題を出すと、代表者のスマホに <b>問題と4つの選択肢</b> が出ます。',
      '正しいと思う選択肢をタップ。<b>回答は1問につき1回だけ</b>で、変更はできません。',
      '制限時間は <b>1問15秒</b>。司会者が正解を発表したら、次の問題へ進みます。',
      '<b>チームメンバーに聞くのは禁止</b>。代表者が1人で答えます（まわりの人も教えないでね）。',
    ],
    judge: '正解した数が多い順。正解数が同じなら、正解した問題の回答時間の合計が短い方が上位。間違い・時間切れは正解に数えません。',
    tips: 'チームへの相談・ヒントはナシ。速さも大事ですが、落ち着いて選びましょう。',
    spec: '観戦画面にも問題と選択肢が出ます。誰が回答したかは分かりますが、何を選んだかは結果発表まで秘密です。',
    mc: ['続いてのゲームは「早押しクイズ」！テーマはWeb制作です。', '4択の問題に、代表者のみなさんが一斉に答えます。チームのメンバーに聞くのは禁止、代表者が1人で答えてください！', '正解数が多いチームが上位、同じ数なら速い方が勝ちです。'],
    mcGo: 'それでは第1問！',
  },
  iai: {
    key: 'iai', num: '03', title: '居合斬りバトル', en: 'Iai Slash', icon: '',
    rule: '「構え…」のあと、ランダムな間をおいて「斬れ！」が出る。出た瞬間に画面をタップ（スワイプ不要）。反応速度をミリ秒で計測し、速い順に順位決定。「斬れ」より前のタップと100ms未満の反応はフライングで失格。',
    lead: '合図の瞬間に斬る、反射神経のゲーム',
    howto: [
      'カウントダウンのあと、画面に <b>「構え…」</b> と出ます。画面には触れずに待ちます。',
      'しばらくすると突然 <b>「斬れ！」</b> に変わります。待ち時間は毎回ランダムです。',
      '「斬れ！」が出た瞬間に、<b>画面のどこでもいいのでタップ</b>。スワイプはいりません。',
    ],
    judge: '「斬れ！」が出てからタップするまでの時間（ミリ秒）が短い順。',
    tips: '「構え…」の間に触るとフライングで失格（0点）。0.1秒より速い反応も「予測押し」としてフライング扱いです。',
    spec: '観戦画面にも「構え…」「斬れ！」が同時に出ます。勝負の結果は結果発表まで秘密です。',
    mc: ['続いてのゲームは「居合斬りバトル」！', '「構え…」のあと「斬れ！」が出た瞬間に画面をタップ。先に触るとフライングで失格です。'],
    mcGo: '静かに……構えてください。',
  },
  touch: {
    key: 'touch', num: '03', title: '数字タッチ', en: 'Number Touch', icon: '',
    rule: 'バラバラに並んだ1〜16の数字を、1から順番にタップ。16まで押し終わるまでの時間が短い順に順位決定。全員同じ並び。60秒で時間切れ（それまでに押せた数で順位）。',
    lead: '1から16まで、順番にすばやくタップするゲーム',
    howto: [
      'スタートすると、画面に <b>1〜16の数字</b> がバラバラに並びます（全員同じ並び）。',
      '<b>1から順番に</b> タップ。正しい数字を押すと色が変わって、次の数字へ進みます。',
      '<b>16まで押したらゴール</b>。かかった時間で勝負です。',
    ],
    judge: '16まで押し終わるまでの時間が短い順。60秒で終わらなかった人は、押せた数が多い順（ゴールした人より下）。',
    tips: '違う数字を押しても失格にはなりません。落ち着いて次の数字を探しましょう。',
    spec: '観戦画面に、各チームがいくつまで進んだかがリアルタイムで出ます。タイムは結果発表まで秘密です。',
    mc: ['続いてのゲームは「数字タッチ」！', 'バラバラに並んだ1から16の数字を、1から順番にタップ。16まで早く押し終わった人の勝ちです！'],
    mcGo: '準備はいいですか？ 3・2・1、スタート！',
  },
  tap: {
    key: 'tap', num: '04', title: '15秒連打バトル', en: '15 Sec Rapid Tap', icon: '',
    rule: '15秒間でタップした回数を競う。回数が多い順に順位決定。観戦画面には連打数がリアルタイムで流れるが、ラスト2秒は伏せ字になる。',
    lead: '15秒間、とにかく連打するゲーム',
    howto: [
      'カウントダウンのあと、画面いっぱいの <b>「TAP!」ボタン</b> が押せるようになります。',
      '<b>15秒間、とにかく連打</b>。指を何本使ってもかまいません。',
      '15秒たつと自動で終わります。回数は自分の画面に出ます。',
    ],
    judge: 'タップした回数が多い順。',
    tips: '指を何本使ってもOK。最後まで手を止めずに！',
    spec: '観戦画面に、各チームの連打数がリアルタイムで流れます。ただしラスト2秒は「？？？」で隠れます。',
    mc: ['続いてのゲームは「15秒連打バトル」！', '15秒間でタップした回数を競います。とにかく連打です！'],
    mcGo: 'いきます。3・2・1、連打！',
  },
  tquiz: {
    key: 'tquiz', num: '05', title: 'チーム対抗クイズ', en: 'Team Quiz', icon: '',
    rule: 'ラストチャンス！ 代表者は各チームからランダムで選ばれる。エクザムにちなんだ4択クイズを、チームで相談して代表者が回答。正解1問ごとに得点が入る（順位は関係なし）。1問の制限時間は30秒。',
    lead: 'ラストチャンス！ チームで相談して答える、エクザムにちなんだ4択クイズ',
    howto: [
      '代表者は各チームから <b>ランダム</b> で選ばれます。問題と4つの選択肢は <b>全員のスマホ</b> に出ます。',
      '<b>チームで相談してOK</b>。チームで話し合った答えを、代表者がタップします（1問につき1回だけ・変更不可）。',
      '制限時間は <b>1問30秒</b>。司会者が正解を発表したら、次の問題へ進みます。',
    ],
    judge: '順位ではなく、正解した問題の数で得点が入ります。全チームが得点を稼げるので、最後まで逆転のチャンスがあります。',
    tips: '相談は大歓迎。時間切れにならないよう、代表者は早めにタップしましょう。',
    spec: '問題と選択肢はみんなのスマホに出ます。チームで相談して、代表者に答えを伝えよう！',
    mc: ['いよいよ最終ゲーム、ラストチャンスの「チーム対抗クイズ」！', 'テーマはエクザムです。代表者はランダムで選びます。チームで相談してOK、話し合った答えを代表者がタップしてください。', '正解1問ごとに得点が入ります。最後まで逆転のチャンスがあります！'],
    mcGo: 'それでは第1問！',
  },
};

/** 全体のルール説明（参加画面・ヘルプで使用） */
export const OVERVIEW = {
  flow: [
    '司会者の合図で <b>「参加する」を押して、チーム（A〜E）と名前を入れる</b>',
    '待機画面で、<b>チームで相談して代表者を1人決める</b>。代表者になる人が、自分のスマホで「代表者として参加する」を押します（席はそのままでOK）。',
    '代表者のスマホはゲーム画面に、それ以外の人は <b>観戦画面</b> に自動で切り替わります。',
    '<b>結果発表</b> はみんなのスマホに同時に出ます。これをくり返して、合計点で総合優勝を決めます。',
  ],
  scoring: '各ゲームの順位で得点が入ります。同じ記録なら同じ順位・同じ得点（次の順位は飛ばします）。フライング・記録なしは0点。',
  notes: [
    '代表者はなるべく交代して、チームの全員が1回は代表者になるのが目安です。',
    '画面を閉じても、同じスマホ・同じブラウザで開き直せば続きから参加できます。',
    'LINEなどのアプリでQRを開いた場合は、最後までそのアプリで開いてください（別のブラウザだと別人扱いになります）。',
    '効果音が鳴ります。マナーモードを解除しておくと盛り上がります。',
    '観戦中は、画面の下の「応援ボタン」で代表を応援できます。たくさん押すと……いいことがあるかも？',
  ],
};

// ---------- 説明スライド（司会者のボタンで全員のスマホに同時表示） ----------
export const EXPLAIN_PHASES = ['lobby', 'ready'];
/** 受付前（参加受付の合図の前）か。このあいだは、登録前の人にも大会の説明が出て、最後に「チームの登録」のページがつく */
export const isEntryWait = config => !!(config?.preOpen && !config?.regOpen);
/**
 * GAME 05（チーム対抗クイズ）は最後のサプライズ。最終チャンス演出を出すか、GAME 05 に進むまでは
 * 参加者の画面（大会の説明・遊び方・参加画面・進み具合）には出さない。5つ目のゲームがあることも匂わせず「4つのゲーム」に見せる
 */
export const SECRET_GAME = 'tquiz';
/** 参加者に見せるゲームの数（伏せている間は4） */
export const visibleRoundsOf = st => (isSecretHidden(st) ? TOTAL_ROUNDS - 1 : TOTAL_ROUNDS);
/** GAME 04 のあとの「総合結果発表」で出す数（5位〜3位）。2位・1位は伏せたまま、ラストチャンス演出 → Final GAME へ */
export const MID_REVEAL = 3;
/** いまが GAME 05（Final GAME）の直前・最中か（総合の点数を見せない） */
export const isBeforeSecretEnd = st => Number(st?.round) === ROUND_GAMES.indexOf(SECRET_GAME) + 1 && st?.phase !== 'final';
export const isSecretHidden = st => !(Number(st?.round) >= ROUND_GAMES.indexOf(SECRET_GAME) + 1 || Number(st?.chance?.at) > 0);
const plain = h => String(h).replace(/<[^>]+>/g, '');

/**
 * 説明スライドの中身。key は 'opening'（大会全体）または各ゲームのキー。
 * 文字列のうち steps / list / games の各項目だけは固定文のHTML（<b>など）を含む。
 */
export function explainSlides(key, { mult = 1, round = 1, phase = 'lobby', award2 = DEFAULT_AWARD2, tquizPts = TQUIZ_PTS_DEFAULT, entry = false, secret = false } = {}) {
  const m = Number(mult) || 1;
  const a2 = AWARDS[AWARD2_OPTIONS.includes(award2) ? award2 : DEFAULT_AWARD2];
  if (key === 'opening') {
    return [
      {
        kicker: 'EKZM TEAM BATTLE 2026', title: 'チーム対抗ゲーム大会、はじめます！', teams: true,
        lead: `5チームに分かれて、${secret ? TOTAL_ROUNDS - 1 : TOTAL_ROUNDS}つのゲームで対決。合計点がいちばん多いチームが総合優勝です。`,
        mc: ['お待たせしました！ ここからは「EKZM TEAM BATTLE 2026」、チーム対抗ゲーム大会です！', `5チームに分かれて${secret ? TOTAL_ROUNDS - 1 : TOTAL_ROUNDS}つのゲームで対決して、合計点がいちばん多いチームが総合優勝です。`],
      },
      {
        kicker: 'Games', title: `今日の${secret ? TOTAL_ROUNDS - 1 : TOTAL_ROUNDS}つのゲーム`, games: secret ? 'secret' : true,
        mc: secret
          ? ['ゲームはこの4つ。20秒ぴったり、早押しクイズ、数字タッチ、15秒連打バトルです！', '1位は100点。最後まで、どのチームにも逆転のチャンスがあります！']
          : ['ゲームはこの5つ。20秒ぴったり、早押しクイズ、数字タッチ、15秒連打バトル、そして最後はラストチャンスのチーム対抗クイズです。', '最後のチーム対抗クイズは、チームで相談してOK。正解1問ごとに得点が入るので、最後まで逆転のチャンスがあります！'],
      },
      {
        kicker: 'How to play', title: '毎回、各チームから代表者を1人選出します',
        steps: [
          'チームで相談して、代表者になる人が自分のスマホで <b>「代表者として参加する」</b> を押す',
          '代表者は席のまま、スマホの <b>「準備OK」</b> を押す',
          'ほかの人のスマホは <b>観戦画面</b> に。一緒に応援！',
          '結果は <b>みんなのスマホに同時に</b> 発表',
        ],
        mc: ['毎回、各チームから代表者を1人選出します。代表者になる人は、自分のスマホで「代表者として参加する」を押してください。', '代表者以外の人のスマホは観戦画面になります。結果はみんなのスマホに同時に発表します。'],
      },
      {
        kicker: 'Points', title: '順位で得点が入ります', points: 1,
        note: secret ? '同じ記録なら同じ順位・同じ得点です。フライング・記録なしは0点。' : '最後のチーム対抗クイズは、順位ではなく正解1問ごとに得点。同じ記録なら同じ順位・同じ得点です。フライング・記録なしは0点。',
        mc: secret ? ['得点は、1位100点、2位70点、3位50点、4位30点、5位10点。'] : ['得点は、1位100点、2位70点、3位50点、4位30点、5位10点。', '最後のチーム対抗クイズだけは、正解1問ごとに得点が入ります！'],
      },
      {
        kicker: 'Cheer', title: '観戦中は「応援ボタン」で応援！',
        lead: 'ゲーム中は、観戦している人の画面の下に応援ボタンが出ます。',
        list: [
          'どのチームの代表にも、<b>何回でも</b>送れます',
          '応援の数は、<b>みんなの画面</b>に出ます',
        ],
        note: 'たくさん押すと……最後に、いいことがあるかも？',
        mc: ['観戦している人は、ゲーム中に画面の下の応援ボタンで代表を応援してください。どのチームにも、何回でもOKです。', 'たくさん押すと……最後に、いいことがあるかもしれません！'],
      },
      {
        kicker: 'Please', title: '楽しむためのおねがい',
        list: [
          '代表者はなるべく交代して、<b>チーム全員が1回は代表者になる</b> のが目安',
          '代表者はゲーム中に <b>画面を閉じない・再読み込みしない</b>',
          '<b>マナーモードを解除</b> すると効果音が鳴ります',
          '迷ったら、画面のいちばん上の <b>「いまやること」</b> を見てください',
        ],
        mc: ['代表者はなるべく交代して、チームの全員が1回は代表者になるのが目安です。', entry ? '迷ったら、スマホのいちばん上の「いまやること」を見てください。' : '迷ったら、スマホのいちばん上の「いまやること」を見てください。それでは、さっそくいきましょう！'],
      },
      ...(entry ? [{
        kicker: 'Entry', title: 'それでは、チームの登録をお願いします！',
        lead: 'このあと、スマホに「参加する」ボタンが出ます。押して、自分のチームと名前を登録してください。',
        steps: [
          '<b>「参加する」</b> ボタンを押す',
          '自分のチーム（A〜E）をタップ。<b>テーブルの立て札</b> に書いてあるチームです',
          '名前を入れて、<b>「◯チームで参加する」</b> を押したら登録完了',
        ],
        note: '名前はニックネームでもOKです。',
        mc: ['それでは、チームの登録をお願いします！', 'このあとスマホに「参加する」ボタンが出ます。押して、テーブルの立て札に書いてあるチームと、名前を登録してください。'],
      }] : []),
    ];
  }
  const g = GAMES[key];
  if (!g) return [];
  const perQ = (TQUIZ_PTS_OPTIONS.includes(Number(tquizPts)) ? Number(tquizPts) : TQUIZ_PTS_DEFAULT) * m;
  const slides = [
    {
      kicker: `GAME ${g.num}${m > 1 ? `・得点${m}倍` : ''}`, title: g.title, hero: g.num, lead: g.lead,
      mc: [...g.mc.map((l, i) => (i === 0 && round === 1 ? l.replace('続いてのゲームは', '最初のゲームは') : l)), ...(m > 1 && key !== 'tap' ? [`このゲームは得点${m}倍です！`] : [])],
    },
    {
      kicker: 'How to play', title: '遊び方', steps: g.howto,
      warn: key === 'iai' ? g.tips : '',
      mc: g.howto.map(plain).concat(key === 'iai' ? [g.tips] : []),
    },
    key === 'tquiz' ? {
      kicker: 'Points', title: `正解1問ごとに ${perQ}点！`, lead: g.judge,
      note: '全問正解も夢じゃない。チームみんなで考えよう！',
      mc: [`このゲームは順位ではなく、正解1問ごとに${perQ}点が入ります。`, '全チームが得点を稼げるので、最後まで逆転のチャンスがあります！'],
    } : {
      kicker: 'Ranking', title: '順位の決め方', lead: g.judge, points: m,
      note: key === 'iai' ? 'フライングは0点です。' : g.tips,
      mc: [g.judge, m > 1 ? `今回は得点${m}倍、1位は${POINTS[0] * m}点です！` : `1位は${POINTS[0]}点です。`],
    },
  ];
  if (phase === 'ready') {
    slides.push({
      kicker: 'Next', title: '代表者は「準備OK」を押そう', lead: '代表者は席のままでOK。スマホの「準備OK」を押してください。ほかの人のスマホは観戦画面になります。', action: 'ok',
      list: [
        ...(key === 'quiz' ? ['このゲームは <b>代表者が1人で回答</b>。チームのみんなは教えないでね！'] : []),
        ...(key === 'tquiz' ? ['このゲームは <b>チームで相談OK</b>。決まった答えを代表者がタップ！'] : []),
        `観戦のポイント：${g.spec}`, 'ゲーム中は、画面の下の <b>応援ボタン</b> で代表を応援できます。',
      ],
      mc: ['代表者のみなさん、席のままでOKです。スマホの「準備OK」を押してください。'],
    });
  } else if (isRandomPick(key)) {
    slides.push({
      kicker: 'Next', title: '代表者はランダムで決まります', lead: '各チームから、代表者をランダムで1人選びます。選ばれた人のスマホに「ランダムで、あなたが選ばれました」と出ます。',
      list: ['回答のときは、<b>チームで話し合った答え</b> を代表者がタップします。', '問題はみんなのスマホにも出ます。チーム全員で考えよう！'],
      mc: ['このゲームの代表者は、ランダムで選びます！ 選ばれた人のスマホに出ています。', '回答のときは、チームで話し合った答えを代表者がタップしてください。'],
    });
  } else {
    slides.push({
      kicker: 'Next', title: 'チームで代表者を1人決めよう', lead: '代表者になる人が、自分のスマホで「代表者として参加する」を押してください。全チームそろったら、代表者を発表します。', action: 'pick',
      list: [...(round > 1 ? ['まだ代表になっていない人から選ぶのがおすすめです。'] : []), '観戦する人は、ゲーム中に <b>応援ボタン</b> で代表を応援しよう。'],
      mc: ['それでは各チーム、代表者を1人決めてください！', '代表者になる人は、自分のスマホで「代表者として参加する」を押してください。'],
    });
  }
  return slides;
}

// ---------- 応援ボタンと個人賞（すべてゲーム内の記録で自動的に決まる） ----------
export const CHEER_MAX = 3000;       // 1ゲーム・1チームあたりの上限（ルールでも制限）
export const CHEER_MIN_GAP = 70;     // これより速い連打は数えない（1秒に約14回まで）
export const CHEER_SEND_MS = 500;    // 送信の間隔

export const AWARDS = {
  cheerGiven: { title: '応援団長賞', sub: '観戦中に応援ボタンをいちばんたくさん押した人' },
  cheerGot: { title: '声援王', sub: '応援をいちばんたくさんもらった代表者' },
  ten: { title: '神の体内時計賞', sub: '20秒ぴったりで、誤差がいちばん小さかった人' },
  touch: { title: '指先の達人賞', sub: '数字タッチで、いちばん速くゴールした人' },
  quiz: { title: 'クイズ王', sub: '早押しクイズで1位になった人' },
  iai: { title: '居合の達人賞', sub: '居合斬りバトルで、反応がいちばん速かった人' },
  tap: { title: '連打王', sub: '15秒連打バトルで、いちばん多く連打した人' },
};
/** 個人賞の2つ目に選べるもの（どれもゲームの記録で決まる） */
export const AWARD2_OPTIONS = ['ten', 'touch', 'quiz', 'tap', 'cheerGot'];
export const DEFAULT_AWARD2 = 'ten';
export const award2Of = config => (AWARD2_OPTIONS.includes(config?.award2) ? config.award2 : DEFAULT_AWARD2);

/**
 * 個人賞を計算する。発表済みの結果（results）があるゲームだけを数える（やり直したゲームの応援は数えない）。
 * 同数のときは全員を受賞者として返す。
 */
export function computeAwards({ results = {}, cheer = {}, members = {}, award2 = DEFAULT_AWARD2 } = {}) {
  const runs = Object.values(results || {}).filter(r => r && r.runId);
  const given = {};
  const got = {};
  const repInfo = {};
  for (const r of runs) {
    for (const row of Object.values(r.rows || {})) if (row?.uid) repInfo[row.uid] = { name: row.name, team: row.team };
    const c = cheer?.[r.runId] || {};
    for (const [u, teams] of Object.entries(c)) {
      for (const [t, n] of Object.entries(teams || {})) {
        const v = Math.max(0, Math.floor(Number(n) || 0));
        if (!v) continue;
        if (members?.[u]) given[u] = (given[u] || 0) + v;
        const rep = r.rows?.[t]?.uid;
        if (rep) got[rep] = (got[rep] || 0) + v;
      }
    }
  }
  const person = u => ({ uid: u, name: members?.[u]?.name ?? repInfo[u]?.name ?? '（退出）', team: members?.[u]?.team ?? repInfo[u]?.team ?? null });
  const byCount = (key, map) => {
    const max = Math.max(0, ...Object.values(map));
    const winners = max ? Object.keys(map).filter(u => map[u] === max).map(u => ({ ...person(u), detail: `${max}回` })) : [];
    return { key, ...AWARDS[key], winners };
  };
  const byGame = key => {
    const r = runs.find(x => x.game === key);
    const rows = r ? Object.values(r.rows || {}).filter(x => x && x.uid && Number(x.rank) === 1 && x.status === 'ok') : [];
    return { key, ...AWARDS[key], winners: rows.map(x => ({ ...person(x.uid), name: x.name || person(x.uid).name, team: x.team, detail: x.detail || '' })) };
  };
  const a2 = AWARD2_OPTIONS.includes(award2) ? award2 : DEFAULT_AWARD2;
  return [byCount('cheerGiven', given), a2 === 'cheerGot' ? byCount('cheerGot', got) : byGame(a2)];
}

export const PHASE_LABEL = {
  lobby: '待機中', ready: '代表者発表', running: '対戦中', judging: '集計中', results: '結果発表', mid: '総合結果（途中）', final: '総合結果',
};

/** 競技順位（同記録は同順位、次の順位は人数分飛ばす：1,1,3） */
export function competitionRanks(items, compare) {
  const sorted = [...items].sort(compare);
  let lastRank = 0;
  sorted.forEach((it, i) => {
    if (i > 0 && compare(sorted[i - 1], it) === 0) it.rank = sorted[i - 1].rank;
    else it.rank = i + 1;
    lastRank = it.rank;
  });
  return sorted;
}

/** 順位→得点（同順位は同得点、倍率適用） */
export function pointsForRank(rank, mult = 1) {
  if (!rank || rank < 1 || rank > POINTS.length) return 0;
  return POINTS[rank - 1] * (Number(mult) || 1);
}

const secs = (ms, d = 3) => (ms / 1000).toFixed(d);

/**
 * 提出データから各チームの成績行を作る（順位付け前）。
 * @param game  'ten'|'quiz'|'touch'|'tap'|'tquiz'（'iai' は旧ゲーム）
 * @param reps  {A: uid, ...}
 * @param members {uid: {name, team}}
 * @param subs  {uid: {res: {v, f}, q0: {v, c}, ...}}
 * @param opts  {answers: [0..3], quizTotal}
 */
export function buildRows(game, reps, members, subs, opts = {}) {
  const rows = {};
  for (const team of TEAMS) {
    const uid = reps?.[team];
    if (!uid) continue;
    const name = members?.[uid]?.name ?? '（退出済み）';
    const s = subs?.[uid] || {};
    const row = { team, uid, name, status: 'none', metric: null, detail: '記録なし' };
    if (isQuizGame(game)) {
      const answers = opts.answers || [];
      const total = opts.quizTotal || answers.length;
      let correct = 0, time = 0, answered = 0;
      for (let i = 0; i < total; i++) {
        const a = s['q' + i];
        if (!a) continue;
        answered++;
        if (Number(a.c) === Number(answers[i]) && Number(a.c) >= 0) { correct++; time += Math.max(0, Math.round(Number(a.v) || 0)); }
      }
      row.status = 'ok';
      row.metric = { correct, time };
      // チーム対抗クイズは正解数だけで得点が決まるので、時間は出さない
      row.detail = `${correct}/${total}問正解` + (correct && game === 'quiz' ? `・正解合計 ${secs(time, 2)}秒` : '') + (answered < total ? `（未回答${total - answered}）` : '');
    } else if (s.res && Number.isFinite(Number(s.res.v))) {
      const v = Math.round(Number(s.res.v));
      if (game === 'ten') {
        const diff = Math.abs(v - TEN_TARGET);
        row.status = 'ok';
        row.metric = diff;
        const sign = v >= TEN_TARGET ? '+' : '−';
        row.detail = `誤差 ${sign}${secs(diff)}秒（記録 ${secs(v)}秒）`;
      } else if (game === 'iai') {
        if (s.res.f === true || v < IAI_FOUL_MS) {
          row.status = 'foul';
          row.detail = s.res.f === true ? 'フライング（失格）' : `反応${v}ms＝予測押し（失格）`;
        } else {
          row.status = 'ok';
          row.metric = v;
          row.detail = v >= IAI_LIMIT ? '時間切れ（3秒）' : `反応 ${secs(v)}秒`;
        }
      } else if (game === 'touch') {
        const n = Math.max(0, Math.min(TOUCH_N, Math.round(Number(s.res.n) || 0)));
        row.status = 'ok';
        if (n >= TOUCH_N) { row.metric = v; row.detail = `タイム ${secs(v, 2)}秒`; }
        else { row.metric = TOUCH_LIMIT * 2 + (TOUCH_N - n) * 1000; row.detail = `時間切れ（${n}/${TOUCH_N}まで）`; }
      } else if (game === 'tap') {
        const n = Math.min(TAP_MAX, Math.max(0, v));
        row.status = 'ok';
        row.metric = n;
        row.detail = `${n}回`;
      }
    }
    rows[team] = row;
  }
  return rows;
}

export function compareFor(game) {
  if (game === 'tquiz') return (a, b) => b.metric.correct - a.metric.correct; // 得点と同じく正解数だけ（同数は同順位）
  if (isQuizGame(game)) return (a, b) => (b.metric.correct - a.metric.correct) || (a.metric.time - b.metric.time);
  if (game === 'tap') return (a, b) => b.metric - a.metric;
  return (a, b) => a.metric - b.metric; // ten: 誤差、iai: 反応時間（小さいほど良い）
}

/**
 * 成績行に順位と得点を付ける。
 * overrides: {team: 'auto'|'1'..'5'|'dq'} 管理者による手動修正
 * opts.tquizPts: チーム対抗クイズの「正解1問あたりの点」（順位ではなく正解数で得点）
 */
export function rankRows(game, rows, mult = 1, overrides = {}, opts = {}) {
  const list = Object.values(rows).map(r => ({ ...r }));
  const valid = list.filter(r => r.status === 'ok');
  competitionRanks(valid, compareFor(game));
  for (const r of list) {
    if (r.status !== 'ok') r.rank = null;
    r.autoRank = r.rank;
    const o = overrides?.[r.team];
    if (o === 'dq') { r.rank = null; r.manual = true; }
    else if (o && o !== 'auto') { r.rank = Number(o); r.manual = true; }
    if (game === 'tquiz') {
      // 順位は表示用。得点は「正解数 × 1問あたりの点」。失格・記録なしは0点
      const per = TQUIZ_PTS_OPTIONS.includes(Number(opts.tquizPts)) ? Number(opts.tquizPts) : TQUIZ_PTS_DEFAULT;
      r.pts = r.status === 'ok' && o !== 'dq' ? Math.max(0, Number(r.metric?.correct) || 0) * per * (Number(mult) || 1) : 0;
    } else {
      r.pts = pointsForRank(r.rank, mult);
    }
  }
  const out = {};
  for (const r of list) out[r.team] = r;
  return out;
}

/** 表示用：順位の良い順（順位なしは最後） */
export function orderRows(rows) {
  return Object.values(rows || {}).sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99) || a.team.localeCompare(b.team));
}

/** 累計得点 */
export function computeTotals(results, adjust) {
  const totals = {};
  for (const t of TEAMS) totals[t] = Number(adjust?.[t] || 0);
  for (const r of Object.values(results || {})) {
    if (!r || !r.rows) continue;
    for (const [t, row] of Object.entries(r.rows)) if (t in totals) totals[t] += Number(row.pts || 0);
  }
  return totals;
}

/** 総合順位（同点は同順位） */
export function overallRanking(totals) {
  const items = TEAMS.map(team => ({ team, pts: Number(totals?.[team] || 0) }));
  return competitionRanks(items, (a, b) => b.pts - a.pts).sort((a, b) => a.rank - b.rank || a.team.localeCompare(b.team));
}

/** 文字列の正規化（名前入力） */
export function cleanName(s) {
  return String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
}

/** Firebase は配列をオブジェクトで返すことがあるため、どちらでも配列にそろえる */
export function arr(x) {
  if (Array.isArray(x)) return x.filter(v => v !== undefined);
  if (!x || typeof x !== 'object') return [];
  return Object.keys(x).sort((a, b) => Number(a) - Number(b)).map(k => x[k]);
}

export function randomInt(min, max) { return Math.floor(min + Math.random() * (max - min + 1)); }

/** 数字タッチの並び（runId から全員同じ並びを作る） */
export function touchBoard(seedText) {
  let h = 2166136261;
  for (const ch of String(seedText || 'seed')) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; }
  let x = h || 1;
  const rnd = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
  const a = Array.from({ length: TOUCH_N }, (_, i) => i + 1);
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
