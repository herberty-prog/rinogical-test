/* バトルのルール（数値と計算だけ。画面の部品は入れない）。決定は docs/game-design.md */
const BOSS_HP = 150, PLAYER_HP = 100, HIT_DMG = 25, TAKE_DMG = 20;

/* コンボ：連続正解の2問目は+5、3問目からは+10（上限） */
const COMBO_STEP = 5, COMBO_BONUS_MAX = 10;
// combo は「今の正解も入れた連続正解の数」（1から）
// crit は会心の一撃。コンボ込みのダメージが2倍になる
function hitDamage(combo, crit = false) {
  return (HIT_DMG + Math.min(COMBO_STEP * (combo - 1), COMBO_BONUS_MAX)) * (crit ? 2 : 1);
}

/* 演出の条件 */
// ピンチ：あと1問まちがえると負けるとき（盾があれば負けないので出さない）
function isPinch(hp, shield = false) {
  return !shield && hp > 0 && hp <= TAKE_DMG;
}
// チャンス：次の正解で倒せるとき（コンボと会心込みのダメージで判定）。combo は今の連続正解の数
function isChance(bossHP, combo, crit = false) {
  return bossHP > 0 && bossHP <= hitDamage(combo + 1, crit);
}

/* MPと魔法。MPは0から始まり、正解で+1、上限3。バトルごとにリセット。
   lv＝覚えるレベル（全教科でいちばん高いレベルで決める）／mp＝使うMP／uses＝1バトルで使える回数。
   強さを変えたいときは、この表の数字だけ直す。名前は 40_i18n.jsx の spellNames */
const MP_MAX = 3;
const SPELLS = [
  { id: "hint",   icon: "💡", lv: 1,  mp: 1, uses: 2 }, // 先生のヒント
  { id: "erase2", icon: "✨", lv: 3,  mp: 2, uses: 1 }, // ふたつ消す
  { id: "shield", icon: "🛡️", lv: 5,  mp: 2, uses: 1 }, // まもりの盾
  { id: "crit",   icon: "⚔️", lv: 10, mp: 3, uses: 1 }, // 会心の一撃
];
// 全教科でいちばん高いレベル
function topLevel(subjects) {
  return Math.max(1, ...Object.values(subjects || {}).map(s => (s && s.level) || 1));
}
// レベルが from から to に上がって、新しく覚えた魔法
function newSpells(from, to) {
  return SPELLS.filter(s => s.lv > from && s.lv <= to);
}
/* 経験値（XP）とレベルアップの計算（1か所にまとめる）。上がる速さは「今のレベル×3」のまま変えない */
const COIN_PER_HIT = 10, XP_PER_HIT = 1;
function xpNeed(level) {
  return Math.max(1, Math.floor(Number(level) || 1)) * 3;
}
function xpProgress(prog) {
  const level = Math.max(1, Math.floor(Number(prog && prog.level) || 1));
  const need = xpNeed(level);
  const xp = Math.max(0, Math.floor(Number(prog && prog.xp) || 0));
  return { level, xp, need, left: Math.max(1, need - xp), pct: Math.min(1, xp / need) };
}
function addXp(cur, gain = XP_PER_HIT) {
  let level = Math.max(1, Math.floor(Number(cur && cur.level) || 1));
  let xp = Math.max(0, Math.floor(Number(cur && cur.xp) || 0)) + Math.max(0, gain);
  while (xp >= xpNeed(level)) {
    xp -= xpNeed(level);
    level++;
  }
  return { level, xp };
}
// 消す選択肢を n 個えらぶ。正解は絶対にえらばない
function pickWrong(choices, problem, n) {
  return shuffle(choices.filter(c => !sameAns(c, problem))).slice(0, n);
}
// ならべかえの最初の札（"My friends" のように空白入りの札もあるので、長いものを優先する）
function firstTile(problem) {
  const a = String(problem.a);
  return problem.tiles.filter(w => a === w || a.startsWith(w + " ")).sort((x, y) => y.length - x.length)[0] || "";
}
// 今その魔法を使えるか。st = { level, mp, used, helped, mode, shield, crit }
function canCast(s, st) {
  if (st.level < s.lv || st.mp < s.mp || (st.used[s.id] || 0) >= s.uses) return false;
  if (s.id === "hint") return !st.helped;                             // ヒントとふたつ消すは、同じ問題でどちらか1回だけ
  if (s.id === "erase2") return !st.helped && st.mode === "choice";   // 4択だけ
  return !st[s.id];                                                   // 盾・会心は、効果が残っている間は使えない
}
