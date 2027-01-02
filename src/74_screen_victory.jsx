/* ---------- 勝利（石・木・金の見た目。2026-12-30）----------
   土台（石の部屋・木の机・札・紙）はバトルの BattleCss を使い、ここでは勝ちの光と並べ方だけを足す */
const WIN_SPARKS = [[8, 0], [17, 2.1], [26, 3.4], [35, 1.2], [45, 2.8], [56, .5], [65, 3.1], [74, 1.7], [83, 2.5], [92, .9]]; // のぼる光の粒 [左からの％, 始まりのずれ（秒）]

function Victory({ char, level, prog, battleRes, coins, nickname, learned = [], backLabel, onHome }) {
  const sprite = char && HERO_SPRITES[char.id]; // 勝ちの動きがあるキャラは、コマ送りで動かす
  const moves = !!(sprite && sprite.win);
  const xpInfo = xpProgress(prog || { level, xp: 0 });
  const boardHit = battleRes && battleRes.board && battleRes.board.cleared ? battleRes.board : null;
  const earnedCoins = (battleRes ? battleRes.coins : 0) + (boardHit ? boardHit.bonusCoins : 0);
  const earnedXp = battleRes ? battleRes.xp : 0;
  const lvFrom = battleRes ? battleRes.lv0 : xpInfo.level;
  const lvUp = xpInfo.level > lvFrom;
  const lit = (battleRes && Array.isArray(battleRes.lit)) ? battleRes.lit : [];
  const becameGold = !!(battleRes && battleRes.becameGold);
  const roomRec = battleRes && battleRes.roomRec ? normRoom(battleRes.roomRec) : null;
  const celebs = (lvUp ? 1 : 0) + (learned.length > 0 ? 1 : 0) + (lit.length > 0 ? 1 : 0) + (boardHit ? 1 : 0);
  const packed = celebs >= 3;
  const extra = celebs >= 4;
  const litNames = lit.map(idx => t("flameShort")[idx]).filter(Boolean).join("・");
  return (
    <div className="bt-root vc-root">
      <BattleCss /><VictoryCss />
      <div className={"bt-stage vc-stage" + (packed ? " packed" : "") + (extra ? " extra" : "")}>
        <div className="bt-bg"><img src={UI("background")} alt="" /><i style={{ left: "17%", top: "34.5%" }} /><i style={{ left: "41%", top: "40%", animationDelay: "-.7s" }} /></div>
        <div className="vc-rays" /><div className="vc-glow" />
        {WIN_SPARKS.map(([x, d], i) => <b key={i} className="vc-spark" style={{ left: x + "%", animationDelay: `-${d}s` }} />)}
        <h2 className="vc-title">{t("sealBroken")}</h2>
        <div className={"vc-hero" + (moves ? " sp" : "") + (packed ? " packed" : "") + (extra ? " extra" : "")}>
          {!moves && <div className="bt-shadow" />}
          {moves ? <Sprite set={sprite} act="win" /> : <img src={assetUrl(char?.img)} alt="" />}
        </div>
      </div>
      <div className={"bt-desk bt-lesson vc-desk" + (packed ? " packed" : "") + (extra ? " extra" : "")}>
        <div className="bt-plank" />
        <div className="bt-body">
          <div className="bt-paper vc-paper">
            <p>{t("guardianReturned")}</p>
            <b>{t("wellDone", nickname)}</b>
            {lvUp && (
              <div className="vc-lvup">
                <Sparkles size={16} color="#9a5406" />
                <span>{t("levelUpTitle")}</span>
                <strong>{t("levelUpRange", lvFrom, xpInfo.level)}</strong>
              </div>
            )}
            {learned.map(s => (
              <div key={s.id} className="vc-learn">
                <img src={UI("spell_" + s.id)} alt="" />
                <span><b>{t("newSpell", t("spellNames")[s.id])}</b><small>{t("newSpellSub")}</small></span>
              </div>
            ))}
            {lit.length > 0 && roomRec && (
              <div className={"vc-flame" + (becameGold ? " gold" : "")}>
                <FlameRow flames={roomRec.f} fresh={lit} size={17} />
                <div className="vc-flame-tx">
                  <b>{becameGold ? t("cardBecameGold") : lit.length === 1 ? t("flameLitOne") : t("flameLitMany", lit.length)}</b>
                  <small>{becameGold ? t("flameGoldSub") : litNames}</small>
                </div>
              </div>
            )}
            {boardHit && (
              <div className={"vc-board" + (boardHit.allClear ? " all" : "")}>
                <BoardIcon size={18} />
                <div className="vc-board-tx">
                  <b>{boardHit.allClear ? t("boardAllVictoryTitle") : t("boardClearOneTitle")}</b>
                  <small>{boardHit.allClear ? t("boardAllSub") : t("boardClearOneSub", boardHit.doneCount)}</small>
                </div>
              </div>
            )}
            <div className="vc-xp">
              <div className="vc-xp-head">
                <span className="vc-xp-lv"><Star size={14} color="#c98014" fill="#ffd56b" />{t("lvLabel", xpInfo.level)}</span>
                <span className="vc-xp-next">{t("xpToNext", xpInfo.left)}</span>
              </div>
              <div className="vc-xp-track">
                <div className="vc-xp-bar"><Gauge pct={xpInfo.pct} color="#eba22a" /></div>
                <small>{xpInfo.xp}/{xpInfo.need}</small>
              </div>
            </div>
          </div>
          <div className="vc-stats">
            <div className="vc-stat">
              <Coins size={20} color="#ffd56b" />
              <div><b>{t("battleCoins", earnedCoins)}</b><small>{t("totalCoins", coins)}</small></div>
            </div>
            <div className="vc-stat">
              <Sparkles size={20} color="#ffe08a" />
              <div><b>{t("battleXp", earnedXp)}</b><small>{t("nowLv", xpInfo.level)}</small></div>
            </div>
          </div>
          <button className="rino-btn bt-gold vc-back" onClick={onHome}>{backLabel || t("backToTrialsBtn")}</button>
        </div>
      </div>
    </div>
  );
}

function VictoryCss() {
  return <style>{`
  .vc-root{animation:vc-in .5s ease-out}
  @keyframes vc-in{0%{opacity:0;filter:brightness(2.2)}100%{opacity:1;filter:none}}
  .bt-root .bt-stage.vc-stage{min-height:360px}
  .bt-root .bt-stage.vc-stage.packed{min-height:330px}
  .bt-root .bt-stage.vc-stage.extra{min-height:275px}
  .vc-stage .bt-bg{bottom:0;width:155%;min-width:604px;transform:translate(-50%,45.5%)}
  .vc-rays{position:absolute;left:50%;bottom:-190px;width:760px;height:760px;margin-left:-380px;border-radius:50%;background:repeating-conic-gradient(rgba(255,200,105,.34) 0 9deg,rgba(255,200,105,0) 15deg 24deg,rgba(255,200,105,.34) 30deg);-webkit-mask:radial-gradient(#000 12%,transparent 62%);mask:radial-gradient(#000 12%,transparent 62%);animation:vc-turn 60s linear infinite}
  @keyframes vc-turn{100%{transform:rotate(360deg)}}
  .vc-glow{position:absolute;left:50%;bottom:-20px;width:420px;height:420px;margin-left:-210px;border-radius:50%;background:radial-gradient(rgba(255,214,130,.7),rgba(255,170,70,.28) 42%,rgba(255,150,50,0) 68%);animation:bt-flicker 3.2s ease-in-out infinite}
  .vc-spark{position:absolute;bottom:-14px;width:9px;height:9px;background:#ffe9a0;clip-path:polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%);opacity:0;z-index:3;animation:vc-rise 4s linear infinite}
  .vc-spark:nth-of-type(3n){width:14px;height:14px}
  @keyframes vc-rise{0%{opacity:0;transform:translateY(0) rotate(0)}15%{opacity:1}70%{opacity:.8}100%{opacity:0;transform:translateY(-370px) rotate(120deg)}}
  .vc-title{position:absolute;left:50%;top:calc(var(--top) + 6px);width:calc(100% - 24px);max-width:400px;aspect-ratio:1086/300;transform:translateX(-50%);margin:0;z-index:1;display:flex;align-items:center;justify-content:center;background:url(${UI("board")}) center/100% 100%;font-size:32px;font-weight:900;letter-spacing:1px;color:#ffd97a;text-shadow:0 2px 0 #7a4a10,0 4px 6px rgba(0,0,0,.8),0 0 18px rgba(255,200,90,.55);animation:vc-drop .5s cubic-bezier(.2,1.5,.4,1) .15s both}
  @keyframes vc-drop{0%{transform:translate(-50%,-120px);opacity:0}100%{transform:translate(-50%,0);opacity:1}}
  .vc-hero{position:absolute;left:50%;bottom:22px;width:216px;margin-left:-108px;z-index:2}
  .vc-hero>img{width:100%;display:block;position:relative;transform-origin:50% 100%;animation:vc-hop 1.5s ease-in-out infinite}
  @keyframes vc-hop{0%,45%,100%{transform:none}8%{transform:scale(1.05,.94)}24%{transform:translateY(-24px) scale(.98,1.03)}40%{transform:scale(1.04,.95)}}
  .vc-hero.sp{width:330px;margin-left:-110px;bottom:32px}
  .vc-hero.sp.packed{width:296px;margin-left:-99px;bottom:22px}
  .vc-hero.sp.extra{width:254px;margin-left:-85px;bottom:14px}
  .bt-lesson.vc-desk{flex:0 0 auto}
  .vc-desk .bt-body{min-height:0;padding:4px 20px calc(var(--bot) + 12px)}
  .vc-desk.packed .bt-body{padding:2px 20px calc(var(--bot) + 10px)}
  .bt-lesson .vc-paper{flex:0 0 auto;text-align:center;border-width:15px 18px;padding:0 3px 2px}
  .vc-desk.extra .vc-paper{border-width:12px 16px}
  .vc-paper p{margin:0;font-size:14px;line-height:1.4}.vc-paper>b{display:block;font-size:20px;line-height:1.4;color:#6b3f8f}
  .vc-desk.packed .vc-paper p{font-size:13px;line-height:1.3}.vc-desk.packed .vc-paper>b{font-size:18px;line-height:1.3}
  .vc-lvup{display:flex;align-items:center;justify-content:center;gap:6px;margin-top:7px;padding:6px 12px;border-radius:10px;background:linear-gradient(180deg,#fff4c2,#f7d36f);border:2px solid #c9861d;color:#5a2e08;font-size:15px;line-height:1.25;box-shadow:inset 0 1px 0 rgba(255,255,255,.7),0 2px 5px rgba(90,46,8,.22);animation:rino-pop .35s ease .2s both;white-space:nowrap}
  .vc-desk.packed .vc-lvup{margin-top:5px;padding:4px 10px;font-size:14px}
  .vc-lvup svg{flex:none}.vc-lvup strong{font-size:16px;color:#7a3806;letter-spacing:.2px}
  .vc-learn{display:flex;align-items:center;gap:10px;text-align:left;margin-top:7px;padding-top:7px;border-top:2px solid rgba(120,80,40,.22)}
  .vc-desk.packed .vc-learn{margin-top:5px;padding-top:5px;gap:8px}
  .vc-learn img{width:42px;height:42px;object-fit:contain;flex:none}.vc-desk.packed .vc-learn img{width:38px;height:38px}.vc-desk.extra .vc-learn img{width:34px;height:34px}
  .vc-learn b{display:block;font-size:14.5px;line-height:1.3;letter-spacing:-.4px}.vc-learn small{display:block;font-size:12.5px;color:#8a4a2c}
  .vc-flame{display:flex;align-items:center;gap:10px;text-align:left;margin-top:7px;padding:6px 10px;border-radius:10px;background:linear-gradient(180deg,#fff7e4,#f5e2ba);border:1.5px solid #c6914b;box-shadow:inset 0 1px 0 rgba(255,255,255,.65);animation:rino-pop .35s ease .28s both}
  .vc-desk.packed .vc-flame{margin-top:5px;padding:5px 9px;gap:8px}
  .vc-flame.gold{background:linear-gradient(180deg,#fff8ce,#f9d978);border:2px solid #d49012;box-shadow:inset 0 1px 0 rgba(255,255,255,.85),0 0 12px rgba(255,196,55,.55)}
  .vc-flame-tx{min-width:0;flex:1}
  .vc-flame-tx b{display:block;font-size:14px;line-height:1.25;color:#5a2e08}
  .vc-flame.gold .vc-flame-tx b{color:#7a3806;font-size:14.5px}
  .vc-flame-tx small{display:block;font-size:11.5px;line-height:1.3;color:#8a4a2c}
  .vc-board{display:flex;align-items:center;gap:9px;text-align:left;margin-top:7px;padding:6px 10px;border-radius:10px;background:linear-gradient(180deg,#e9f8ee,#d0eedb);border:1.5px solid #2b8a57;color:#174a30;animation:rino-pop .35s ease .32s both}
  .vc-desk.packed .vc-board{margin-top:5px;padding:5px 9px;gap:8px}
  .vc-board.all{background:linear-gradient(180deg,#fff7cb,#f7d36f);border:2px solid #d49012;color:#6b3406;box-shadow:0 0 10px rgba(255,196,55,.45)}
  .vc-board-tx{min-width:0;flex:1}
  .vc-board-tx b{display:block;font-size:13.5px;line-height:1.25}
  .vc-board-tx small{display:block;font-size:11.5px;line-height:1.25;opacity:.92}
  .vc-xp{margin-top:7px;padding-top:7px;border-top:2px solid rgba(120,80,40,.22);text-align:left}
  .vc-desk.packed .vc-xp{margin-top:5px;padding-top:5px}
  .vc-xp-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px;line-height:1.25}
  .vc-xp-lv{display:inline-flex;align-items:center;gap:3px;color:#5a3316;white-space:nowrap}
  .vc-xp-next{color:#7c471b;white-space:nowrap}
  .vc-xp-track{display:flex;align-items:center;gap:8px;margin-top:4px}
  .vc-xp-bar{flex:1;height:11px;border-radius:99px;background:rgba(77,51,34,.22);box-shadow:inset 0 2px 3px rgba(60,32,12,.35),0 1px 0 rgba(255,255,255,.5);overflow:hidden}
  .vc-xp-track small{flex:none;font-size:11.5px;line-height:1;color:#7a4e2b;font-variant-numeric:tabular-nums}
  .vc-stats{display:flex;gap:8px;margin:8px 0}
  .vc-desk.packed .vc-stats{margin:6px 0}
  .vc-stat{flex:1;min-height:48px;padding:4px 10px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:8px;background:url(${UI("plate")}) center/100% 100%;color:#f4e6c8;text-shadow:0 1px 2px rgba(0,0,0,.85);text-align:left}
  .vc-desk.packed .vc-stat{min-height:44px}
  .vc-stat svg{flex:none}.vc-stat b{display:block;font-size:15px;line-height:1.2;color:#fff4d6;white-space:nowrap}.vc-stat small{display:block;font-size:11px;line-height:1.25;color:#e4c99b;white-space:nowrap}
  .vc-back{width:100%;height:62px}
  .vc-desk.packed .vc-back{height:54px}
  .vc-desk.extra .vc-back{height:50px}
  .fl-ic.fresh{animation:fl-pop .5s cubic-bezier(.2,1.6,.4,1) .25s both}
  @keyframes fl-pop{0%{transform:scale(.2);opacity:0}100%{transform:scale(1);opacity:1}}
  `}</style>;
}
