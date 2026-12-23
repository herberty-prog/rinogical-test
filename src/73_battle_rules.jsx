/* バトルのルール（数値と計算だけ。画面の部品は入れない）。決定は docs/game-design.md */
const BOSS_HP = 150, PLAYER_HP = 100, HIT_DMG = 25, TAKE_DMG = 20;

/* コンボ：連続正解の2問目は+5、3問目からは+10（上限） */
const COMBO_STEP = 5, COMBO_BONUS_MAX = 10;
// combo は「今の正解も入れた連続正解の数」（1から）
function hitDamage(combo) {
  return HIT_DMG + Math.min(COMBO_STEP * (combo - 1), COMBO_BONUS_MAX);
}

/* 演出の条件 */
// ピンチ：あと1問まちがえると負けるとき
function isPinch(hp) {
  return hp > 0 && hp <= TAKE_DMG;
}
// チャンス：次の正解で倒せるとき（コンボ込みのダメージで判定）。combo は今の連続正解の数
function isChance(bossHP, combo) {
  return bossHP > 0 && bossHP <= hitDamage(combo + 1);
}
