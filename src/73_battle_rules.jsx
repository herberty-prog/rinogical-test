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

/* 魔導書と灯火のルール（判定はここ1か所にまとめる）。決定は docs/game-design.md */
const FLAME_WAIT_DAYS = 7; // 3個目の灯火までに必要な日数（2個目がともった日から7日以上）
// 並び順の番号ではなく、変わらない部屋IDで記録する
function roomId(subjectKey, unitKey) {
  return `${subjectKey}_${unitKey}`;
}
// 端末の現地日付（YYYY-MM-DD。UTCは使わず、日本時間の夜0時で変わる）
function localDateStr(now = new Date()) {
  const d = now instanceof Date ? now : new Date(now);
  if (isNaN(d.getTime())) return "1970-01-01";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
// YYYY-MM-DD 同士の日数差（b - a）。夏時間や時差の影響を受けないよう日付の整数で比べる
function dateDiffDays(a, b) {
  const pa = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(a || ""));
  const pb = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(b || ""));
  if (!pa || !pb) return null;
  return Math.round((Date.UTC(+pb[1], +pb[2] - 1, +pb[3]) - Date.UTC(+pa[1], +pa[2] - 1, +pa[3])) / 86400000);
}
function normRoom(rec) {
  const src = rec && typeof rec === "object" ? rec : {};
  const arr = Array.isArray(src.f) ? src.f : [];
  return {
    f: [!!arr[0], !!arr[1], !!arr[2], !!arr[3]],
    d1: typeof src.d1 === "string" ? src.d1 : null,
    d2: typeof src.d2 === "string" ? src.d2 : null,
  };
}
function flameCount(rec) {
  return normRoom(rec).f.filter(Boolean).length;
}
function isGoldRoom(rec) {
  return flameCount(rec) === 4;
}
// 3個目の灯火まであと何日か（2個目がともっていて3個目がまだの時だけ 1〜7 を返す。それ以外は 0）
function flame3WaitDays(rec, today = localDateStr()) {
  const r = normRoom(rec);
  if (!r.f[1] || r.f[2]) return 0;
  const diff = dateDiffDays(r.d2, today);
  if (diff === null) return 0;
  const elapsed = Math.max(0, diff); // 端末の日付が前に戻っていても安全に扱う
  return elapsed >= FLAME_WAIT_DAYS ? 0 : FLAME_WAIT_DAYS - elapsed;
}
// 勝った時に呼ぶ：更新後の部屋記録 next、新しくともった灯火の番号配列 lit（0〜3）、今回金色になったか becameGold
function applyRoomWin(rec, { misses = 0, today = localDateStr() } = {}) {
  const prev = normRoom(rec);
  const f = [...prev.f];
  let d1 = prev.d1, d2 = prev.d2;
  const lit = [];
  if (!f[0]) {
    // 1個目：はじめて勝つ
    f[0] = true;
    d1 = today;
    lit.push(0);
  } else if (!f[1]) {
    // 2個目：1個目がともった日とは別の日に勝つ（日付が前に戻っていても消さない・エラーにしない）
    const diff1 = dateDiffDays(d1, today);
    if (diff1 !== null && diff1 >= 1) {
      f[1] = true;
      d2 = today;
      lit.push(1);
    }
  } else if (!f[2]) {
    // 3個目：2個目がともった日から7日以上あけて勝つ
    const diff2 = dateDiffDays(d2, today);
    if (diff2 !== null && diff2 >= FLAME_WAIT_DAYS) {
      f[2] = true;
      lit.push(2);
    }
  }
  // 4個目：1問もまちがえずに勝つ（いつでもよい。1〜3個目と同じバトルでも可）
  if (!f[3] && misses === 0) {
    f[3] = true;
    lit.push(3);
  }
  const next = { f, d1, d2 };
  const becameGold = !isGoldRoom(prev) && isGoldRoom(next);
  return { next, lit, becameGold };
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
