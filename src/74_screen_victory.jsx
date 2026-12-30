/* ---------- 勝利（石・木・金の見た目。2026-12-30）----------
   土台（石の部屋・木の机・札・紙）はバトルの BattleCss を使い、ここでは勝ちの光と並べ方だけを足す */
const WIN_SPARKS = [[8, 0], [17, 2.1], [26, 3.4], [35, 1.2], [45, 2.8], [56, .5], [65, 3.1], [74, 1.7], [83, 2.5], [92, .9]]; // のぼる光の粒 [左からの％, 始まりのずれ（秒）]

function Victory({ char, level, coins, nickname, learned = [], onHome }) {
  const sprite = char && HERO_SPRITES[char.id]; // 勝ちの動きがあるキャラは、コマ送りで動かす
  const moves = !!(sprite && sprite.win);
  return (
    <div className="bt-root vc-root">
      <BattleCss /><VictoryCss />
      <div className="bt-stage vc-stage">
        <div className="bt-bg"><img src={UI("background")} alt="" /><i style={{ left: "17%", top: "34.5%" }} /><i style={{ left: "41%", top: "40%", animationDelay: "-.7s" }} /></div>
        <div className="vc-rays" /><div className="vc-glow" />
        {WIN_SPARKS.map(([x, d], i) => <b key={i} className="vc-spark" style={{ left: x + "%", animationDelay: `-${d}s` }} />)}
        <h2 className="vc-title">{t("sealBroken")}</h2>
        <div className={"vc-hero" + (moves ? " sp" : "")}>
          <div className="bt-shadow" />
          {moves ? <Sprite set={sprite} act="win" /> : <img src={assetUrl(char?.img)} alt="" />}
        </div>
      </div>
      <div className="bt-desk bt-lesson vc-desk">
        <div className="bt-plank" />
        <div className="bt-body">
          <div className="bt-paper vc-paper">
            <p>{t("guardianReturned")}</p>
            <b>{t("wellDone", nickname)}</b>
            {learned.map(s => (
              <div key={s.id} className="vc-learn">
                <img src={UI("spell_" + s.id)} alt="" />
                <span><b>{t("newSpell", t("spellNames")[s.id])}</b><small>{t("newSpellSub")}</small></span>
              </div>
            ))}
          </div>
          <div className="vc-stats">
            <span><Star size={18} color="#ffd56b" fill="#ffd56b" />Lv.{level}</span>
            <span><Coins size={18} color="#ffd56b" />{coins}</span>
            <span><Heart size={18} color="#ff8f8f" fill="#ff8f8f" />{t("clear")}</span>
          </div>
          <button className="rino-btn bt-gold vc-back" onClick={onHome}>{t("backToTrialsBtn")}</button>
        </div>
      </div>
    </div>
  );
}

function VictoryCss() {
  return <style>{`
  .vc-root{animation:vc-in .5s ease-out}
  @keyframes vc-in{0%{opacity:0;filter:brightness(2.2)}100%{opacity:1;filter:none}}
  .vc-stage{min-height:400px}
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
  .vc-hero.sp{width:330px;margin-left:-110px}
  .vc-hero.sp .bt-shadow{left:12%;right:46%;bottom:-3%;height:12%}
  .bt-lesson.vc-desk{flex:0 0 auto}
  .vc-desk .bt-body{min-height:0;padding:4px 20px calc(var(--bot) + 12px)}
  .bt-lesson .vc-paper{flex:0 0 auto;text-align:center;border-width:18px 22px}
  .vc-paper p{margin:0;font-size:15px;line-height:1.5}.vc-paper>b{display:block;font-size:22px;line-height:1.5;color:#6b3f8f}
  .vc-learn{display:flex;align-items:center;gap:10px;text-align:left;margin-top:7px;padding-top:8px;border-top:2px solid rgba(120,80,40,.22)}
  .vc-learn img{width:46px;height:46px;object-fit:contain;flex:none}.vc-learn b{display:block;font-size:15px;line-height:1.35;letter-spacing:-.4px}.vc-learn small{display:block;font-size:13px;color:#8a4a2c}
  .vc-stats{display:flex;gap:8px;margin:9px 0}
  .vc-stats span{flex:1;height:44px;display:flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;font-size:16px;background:url(${UI("plate")}) center/100% 100%;color:#f4e6c8;text-shadow:0 1px 2px rgba(0,0,0,.8)}
  .vc-back{width:100%;height:68px}
  `}</style>;
}
