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
  const d1 = typeof src.d1 === "string" ? src.d1 : null;
  const d2 = typeof src.d2 === "string" ? src.d2 : null;
  const lastWin = typeof src.lastWin === "string" ? src.lastWin : (d2 || d1 || null);
  const ok = Math.max(0, Math.floor(Number(src.ok) || 0));
  const ng = Math.max(0, Math.floor(Number(src.ng) || 0));
  return {
    f: [!!arr[0], !!arr[1], !!arr[2], !!arr[3]],
    d1,
    d2,
    lastWin,
    ok,
    ng,
  };
}
// 1問答えるたびに部屋ごとの正解数・不正解数を記録する（灯火や勝利記録には触れない）
function applyRoomAnswer(rec, correct) {
  const prev = normRoom(rec);
  return {
    ...prev,
    ok: prev.ok + (correct ? 1 : 0),
    ng: prev.ng + (correct ? 0 : 1),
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
  const lastWin = (!prev.lastWin || (dateDiffDays(prev.lastWin, today) ?? 0) >= 0) ? today : prev.lastWin;
  const next = { f, d1, d2, lastWin, ok: prev.ok, ng: prev.ng };
  const becameGold = !isGoldRoom(prev) && isGoldRoom(next);
  return { next, lit, becameGold };
}

/* きょうの掲示板のルール（お題3枠の選定・達成・ごほうび判定をここ1か所にまとめる）。決定は docs/game-design.md */
const BOARD_REVIEW_DAYS = 7;
const BOARD_REWARD_COINS = 100;
function allRoomList() {
  const out = [];
  const subKeys = ["math", "english", "kokugo", "rika", "shakai"];
  for (const sk of subKeys) {
    const R = SUBJECT_ROOMS[sk];
    if (!R) continue;
    for (let i = 0; i < R.keys.length; i++) {
      const uk = R.keys[i];
      out.push({ id: roomId(sk, uk), sub: sk, unit: uk, idx: i });
    }
  }
  return out;
}
function dayHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function normBoard(b) {
  const src = b && typeof b === "object" ? b : {};
  const stampDays = Array.isArray(src.stampDays)
    ? [...new Set(src.stampDays.filter(s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s)))].sort()
    : [];
  const stamps = Math.max(stampDays.length, Math.floor(Number(src.stamps) || 0));
  const items = Array.isArray(src.items) ? src.items.filter(x => x && typeof x.id === "string" && typeof x.sub === "string" && typeof x.unit === "string") : [];
  const done = Array.isArray(src.done) ? [...new Set(src.done.filter(s => typeof s === "string"))] : [];
  return {
    day: typeof src.day === "string" ? src.day : null,
    items,
    done,
    rewarded: !!src.rewarded,
    stamps,
    stampDays,
  };
}
// 毎日3つのお題（1:復習 2:まだの部屋 3:苦手）を重複なしで選ぶ。該当がない枠は他条件で埋める
function pickDailyBoard(rooms, today = localDateStr()) {
  const all = allRoomList();
  const entries = all.map(rm => {
    const r = normRoom(rooms && rooms[rm.id]);
    const total = r.ok + r.ng;
    const rate = total > 0 ? r.ok / total : null;
    const revDays = r.f[0] && r.lastWin ? dateDiffDays(r.lastWin, today) : null;
    return { ...rm, rec: r, total, rate, revDays };
  });
  // 1. 復習：勝ったことがあり最後の勝利から7日以上（古い順）
  const reviewCands = entries
    .filter(e => e.rec.f[0] && e.revDays !== null && e.revDays >= BOARD_REVIEW_DAYS)
    .sort((a, b) => (b.revDays - a.revDays) || (dayHash(today + ":rev:" + a.id) - dayHash(today + ":rev:" + b.id)));
  // 2. まだの部屋：一度も勝っていない部屋（日ごとに変わる並び）
  const unwonCands = entries
    .filter(e => !e.rec.f[0])
    .sort((a, b) => dayHash(today + ":new:" + a.id) - dayHash(today + ":new:" + b.id));
  // 3. 苦手：正答率が低い部屋（誤答が1問以上ある部屋を優先。正答率が低い順→誤答が多い順）
  const weakCands = entries
    .filter(e => e.total > 0 && e.rec.ng > 0)
    .sort((a, b) => (a.rate - b.rate) || (b.rec.ng - a.rec.ng) || (dayHash(today + ":weak:" + a.id) - dayHash(today + ":weak:" + b.id)));
  // 補助プール：勝ったことのある部屋（古い順）＆全室（日替わり順）
  const olderWon = entries
    .filter(e => e.rec.f[0])
    .sort((a, b) => ((b.revDays ?? -1) - (a.revDays ?? -1)) || (dayHash(today + ":old:" + a.id) - dayHash(today + ":old:" + b.id)));
  const anyRate = entries
    .filter(e => e.total > 0)
    .sort((a, b) => (a.rate - b.rate) || (dayHash(today + ":any:" + a.id) - dayHash(today + ":any:" + b.id)));
  const anyAll = entries.slice().sort((a, b) => dayHash(today + ":all:" + a.id) - dayHash(today + ":all:" + b.id));

  const used = new Set();
  const usedSubs = new Set();
  const pickFrom = (list, reason, preferDiffSub = false) => {
    let found = preferDiffSub ? list.find(e => !used.has(e.id) && !usedSubs.has(e.sub)) : null;
    if (!found) found = list.find(e => !used.has(e.id));
    if (!found) return null;
    used.add(found.id);
    usedSubs.add(found.sub);
    return {
      id: found.id,
      sub: found.sub,
      unit: found.unit,
      reason,
      days: reason === "review" && found.revDays !== null ? found.revDays : null,
      rate: reason === "weak" && found.rate !== null ? Math.round(found.rate * 100) : null,
    };
  };

  const slots = [
    { slot: "review", order: [[reviewCands, "review", false], [weakCands, "weak", false], [unwonCands, "unwon", true], [olderWon, "extra", false], [anyAll, "extra", true]] },
    { slot: "unwon",  order: [[unwonCands, "unwon", true], [reviewCands, "review", false], [weakCands, "weak", false], [olderWon, "extra", false], [anyAll, "extra", true]] },
    { slot: "weak",   order: [[weakCands, "weak", false], [reviewCands, "review", false], [unwonCands, "unwon", true], [anyRate, "weak", false], [olderWon, "extra", false], [anyAll, "extra", true]] },
  ];
  const items = [];
  for (const s of slots) {
    let picked = null;
    for (const [list, reason, diffSub] of s.order) {
      picked = pickFrom(list, reason, diffSub);
      if (picked) break;
    }
    if (picked) items.push({ slot: s.slot, ...picked });
  }
  return items;
}
// 今日のお題を返す。同じ日のうちは変えず、日付が変わったら新しくする（持ち越し・ペナルティなし）
function ensureTodayBoard(board, rooms, today = localDateStr()) {
  const b = normBoard(board);
  const validIds = new Set(allRoomList().map(r => r.id));
  if (b.day === today && b.items.length === 3 && b.items.every(it => validIds.has(it.id))) {
    return b;
  }
  const items = pickDailyBoard(rooms, today);
  return {
    day: today,
    items,
    done: [],
    rewarded: b.stampDays.includes(today),
    stamps: b.stamps,
    stampDays: b.stampDays,
  };
}
// バトルに勝った時に呼ぶ：今日のお題達成と、3個ぜんぶ達成のごほうび（スタンプ1個＋コイン+100、1日1回）を判定
function applyBoardWin(board, { id, rooms, today = localDateStr() } = {}) {
  const cur = ensureTodayBoard(board, rooms, today);
  const isTarget = cur.items.some(it => it.id === id);
  if (!isTarget) return { next: cur, cleared: false, allClear: false, bonusCoins: 0, doneCount: cur.done.length };
  const alreadyDone = cur.done.includes(id);
  const done = alreadyDone ? cur.done : [...cur.done, id];
  const allDone = cur.items.length === 3 && cur.items.every(it => done.includes(it.id));
  let rewarded = cur.rewarded, stamps = cur.stamps, stampDays = cur.stampDays, bonusCoins = 0, allClear = false;
  if (allDone && !rewarded && !stampDays.includes(today)) {
    rewarded = true;
    stamps += 1;
    stampDays = [...stampDays, today].sort();
    bonusCoins = BOARD_REWARD_COINS;
    allClear = true;
  }
  const next = { ...cur, done, rewarded, stamps, stampDays };
  return { next, cleared: !alreadyDone, allClear, bonusCoins, doneCount: done.length };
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
