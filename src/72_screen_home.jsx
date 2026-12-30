/* ---------- 科目をえらぶ（ホーム＝3階建ての扉の広間。2026-12-30）---------- */
/* 広間の絵（assets/ui/hall.webp）の上に、札・動く先生・明かりを重ねる。
   数字はすべて、元の絵（1449×2576）の上での位置。area＝押せる範囲 [左, 上, 右, 下]、sign＝札の中心 [x, y] */
const HALL_W = 1449, HALL_H = 2576;
const HALL_DOORS = [
  { area: [190, 1575, 548, 2195], sign: [313, 1622], c: "170,110,255" },  // 数学
  { area: [572, 1575, 962, 2195], sign: [725, 1622], c: "255,150,60" },   // 英語
  { area: [975, 1575, 1340, 2195], sign: [1133, 1622], c: "90,160,255" }, // 国語
  { area: [335, 1005, 705, 1590], sign: [465, 1052], c: "90,255,130" },   // 理科
  { area: [838, 1005, 1175, 1590], sign: [973, 1052], c: "255,195,120" }, // 社会
];
const HALL_LOCKED = [ // 3階の、まだ入れない扉（AI・お金）
  { area: [320, 470, 690, 1000], sign: [470, 520], lock: [470, 815] },
  { area: [832, 470, 1220, 1000], sign: [975, 520], lock: [975, 815] },
];
const HALL_LIGHTS = [[83, 690], [1364, 690], [86, 1256], [1361, 1256], [88, 1816], [1361, 1816], [337, 565, 1], [725, 565, 1], [1113, 565, 1]]; // 3つめが1のものは紫のランプ
const HALL_DUST = [[230, 1180], [640, 1150], [770, 1330], [1240, 1300], [560, 1800], [940, 1760], [180, 2260], [1230, 2300]];
/* 先生の動き。1コマ目で少し止まってから動く（止まる長さを変えて、全員がいっせいに動かないようにする） */
const teacherSprite = (id, n, rows, step, hold, box) => ({ cols: 8, idle: { src: "hall_" + id, rows, seq: Array.from({ length: n }, (_, i) => i), ms: (i) => (i === 0 ? hold : step), box } });
const HALL_TEACHERS = [
  teacherSprite("magi", 54, 7, 125, 2600, [25.278, 14.531, 13.611, "147/249"]),
  teacherSprite("rumi", 40, 5, 125, 1200, [53.889, 14.531, 14.167, "153/246"]),
  teacherSprite("sora", 30, 4, 125, 4200, [81.944, 14.531, 11.389, "123/252"]),
  teacherSprite("mils", 54, 7, 160, 700, [36.667, 37.5, 12.778, "138/222"]),
  teacherSprite("kros", 48, 6, 125, 3400, [67.222, 37.5, 14.722, "159/222"]),
];
const hallAt = ([x, y]) => ({ left: x / HALL_W * 100 + "%", top: y / HALL_H * 100 + "%" });
const hallArea = ([l, t, r, b]) => ({ ...hallAt([l, t]), width: (r - l) / HALL_W * 100 + "%", height: (b - t) / HALL_H * 100 + "%" });

/* 起動したらすぐ読み始める（ホームが出たときに、広間がおくれて出ないように） */
function preloadHall() {
  loadBattleFont();
  const im = new Image();
  im.onload = () => HALL_TEACHERS.forEach(s => loadSheet(s.idle.src));
  im.src = UI("hall");
}

function SubjectHome({ char, coins, nickname, onMath, onEnglish, onKokugo, onRika, onShakai }) {
  const [soon, setSoon] = useState(false);
  const [go, setGo] = useState(-1); // 押した扉の番号（近づく演出の間だけ）
  const timer = useRef(null), soonTimer = useRef(null);
  useEffect(() => {
    preloadHall();
    const id = setTimeout(preloadBattle, 1500); // 広間の絵を先に読んでから、バトルの画像を読む
    return () => { clearTimeout(id); clearTimeout(timer.current); clearTimeout(soonTimer.current); };
  }, []);
  const handlers = [onMath, onEnglish, onKokugo, onRika, onShakai];
  const sprite = char && HERO_SPRITES[char.id];
  const enter = (i) => { if (go >= 0) return; setGo(i); timer.current = setTimeout(handlers[i], 430); };
  const locked = () => { setSoon(true); clearTimeout(soonTimer.current); soonTimer.current = setTimeout(() => setSoon(false), 2600); };
  const d = go >= 0 ? HALL_DOORS[go] : null;
  const origin = d ? `${d.sign[0] / HALL_W * 100}% ${(d.area[1] + d.area[3]) / 2 / HALL_H * 100}%` : undefined;
  return (
    <div className="bt-root hl-root">
      <BattleCss /><HallCss />
      <div className={"hl-fit" + (d ? " go" : "")} style={{ transformOrigin: origin }}>
        <img className="hl-img" src={UI("hall")} alt="" />
        {HALL_TEACHERS.map((s, i) => <Sprite key={i} set={s} act="idle" />)}
        <div className="hl-dark" />
        {HALL_LIGHTS.map((p, i) => <i key={i} className={"hl-light" + (p[2] ? " lamp" : "")} style={{ ...hallAt(p), animationDelay: `-${(i * 0.73) % 2.4}s` }} />)}
        {HALL_DUST.map((p, i) => <i key={i} className="hl-dust" style={{ ...hallAt(p), animationDelay: `-${i * 0.9}s` }} />)}
        {t("lockedSubjects").map((s, i) => { const L = HALL_LOCKED[i]; return (
          <React.Fragment key={i}>
            <img className="hl-lock" src={UI("lock")} alt="" style={hallAt(L.lock)} />
            <span className="hl-sign off" style={hallAt(L.sign)}><b>{s.name}</b><small>{s.teacher}</small></span>
            <button className="hl-door" aria-label={s.name + " " + s.teacher} style={hallArea(L.area)} onClick={locked} />
          </React.Fragment>); })}
        {t("subjects").map((s, i) => { const D = HALL_DOORS[i]; return (
          <React.Fragment key={i}>
            <span className="hl-sign" style={hallAt(D.sign)}><b>{s.name}</b><small>{s.teacher}</small></span>
            <button className={"hl-door" + (go === i ? " on" : "")} aria-label={s.name + " " + s.teacher} style={{ ...hallArea(D.area), "--c": D.c }} onClick={() => enter(i)} />
          </React.Fragment>); })}
      </div>
      <div className="bt-top">
        <span className="bt-coin">{nickname}</span>
        <span className="bt-coin"><Coins size={15} color="#ffd56b" />{coins}</span>
      </div>
      <div className={"hl-hero" + (sprite ? " sp" : "")}>
        {sprite ? <Sprite set={sprite} act="idle" /> : <img src={assetUrl(char?.img)} alt="" />}
      </div>
      <h2 className="hl-say">{soon ? t("comingSoon") : t("chooseSubject")}</h2>
      <div className={"hl-fade" + (d ? " on" : "")} />
    </div>
  );
}

function HallCss() {
  return <style>{`
  .hl-root{height:100vh;height:100dvh;min-height:0;background:#1b1512}
  .hl-fit{position:absolute;left:50%;bottom:0;width:max(100%,56.25vh);width:max(100%,56.25dvh);aspect-ratio:${HALL_W}/${HALL_H};translate:-50% 0}
  .hl-fit.go{transform:scale(2.5);transition:transform .45s cubic-bezier(.5,0,.8,.5)}
  .hl-img{position:absolute;inset:0;width:100%;height:100%;display:block}
  .hl-dark{position:absolute;left:0;right:0;top:17%;height:23%;background:linear-gradient(rgba(12,9,20,0),rgba(12,9,20,.56) 14%,rgba(12,9,20,.56) 96%,rgba(12,9,20,0))}
  .hl-light{position:absolute;width:120px;height:120px;margin:-60px;border-radius:50%;background:radial-gradient(rgba(255,175,80,.4),rgba(255,150,50,0) 66%);animation:bt-flicker 2.4s ease-in-out infinite;pointer-events:none}
  .hl-light.lamp{width:96px;height:96px;margin:-48px;background:radial-gradient(rgba(220,130,255,.42),rgba(170,80,255,0) 66%);animation-duration:3.6s}
  .hl-dust{position:absolute;width:4px;height:4px;border-radius:50%;background:#ffd98a;box-shadow:0 0 6px 2px rgba(255,200,100,.55);animation:hl-dust 7s ease-in-out infinite;pointer-events:none}
  .hl-sign{position:absolute;transform:translate(-50%,-50%);background:url(${UI("plate")}) center/100% 100%;padding:4px 16px 6px;line-height:1.12;text-align:center;white-space:nowrap;text-shadow:0 2px 3px rgba(0,0,0,.8);filter:drop-shadow(0 3px 4px rgba(0,0,0,.6));pointer-events:none}
  .hl-sign b{display:block;font-size:19px}.hl-sign small{display:block;font-size:11px;color:#ffe2a0}
  .hl-sign.off{filter:brightness(.72) saturate(.6) drop-shadow(0 3px 4px rgba(0,0,0,.6))}
  .hl-lock{position:absolute;width:46px;transform:translate(-50%,-50%);filter:drop-shadow(0 4px 6px rgba(0,0,0,.8));pointer-events:none}
  .bt-root .hl-door{position:absolute;padding:0;background:none;border-radius:26px;-webkit-tap-highlight-color:transparent}
  .bt-root .hl-door:active,.bt-root .hl-door.on{background:radial-gradient(rgba(var(--c,150,150,170),.5),rgba(var(--c,150,150,170),0) 70%)}
  .hl-hero{position:absolute;z-index:3;left:8px;bottom:calc(var(--bot) + 8px);width:104px;pointer-events:none}.hl-hero.sp{left:2px;width:176px}
  .hl-hero:before{content:"";position:absolute;left:14%;right:10%;bottom:-3%;height:14%;border-radius:50%;background:radial-gradient(rgba(0,0,0,.6),rgba(0,0,0,0) 70%)}.hl-hero.sp:before{left:18%;right:42%}
  .hl-hero img{width:100%;display:block;position:relative}
  .hl-say{position:absolute;z-index:3;left:158px;right:16px;bottom:calc(var(--bot) + 24px);margin:0;background:#f1e2bf;color:#4d3322;border-radius:16px;padding:9px 14px 11px;font-size:17px;line-height:1.4;font-weight:800;word-break:keep-all;box-shadow:inset 0 -4px 0 rgba(120,80,40,.2),0 4px 10px rgba(0,0,0,.5);pointer-events:none}
  .hl-say:before{content:"";position:absolute;left:-11px;top:18px;border:8px solid transparent;border-right:12px solid #f1e2bf;border-left:0}
  .hl-fade{position:absolute;inset:0;z-index:6;background:#120d0a;opacity:0;pointer-events:none;transition:opacity .4s ease-in .05s}.hl-fade.on{opacity:1}
  @keyframes hl-dust{0%,100%{transform:translate(0,0);opacity:0}25%{opacity:.9}50%{transform:translate(9px,-26px);opacity:.5}80%{opacity:.8}}
  `}</style>;
}

/* ---------- ホーム（試練の間）---------- */
function Home({ char, level, coins, nickname, onBoss, onBack, subjectKey = "math" }) {
  const [devOpen, setDevOpen] = useState(false);
  useEffect(() => { preloadBattle(); }, []); // バトルの画像を先に読み込む
  // 部屋の並びは SUBJECT_ROOMS（39_kokugo_units.jsx）、name/sub は辞書（t(roomsKey)）から取る
  const R = SUBJECT_ROOMS[subjectKey] || SUBJECT_ROOMS.math;
  const rooms = t(R.roomsKey).map((r, i) => ({ ...r, open: i < R.keys.length }));
  return (
    <div style={{ animation: "rino-pop .4s ease", position: "relative", minHeight: 520 }}>
      <HUD level={level} coins={coins} name={nickname} />
      <div style={{ textAlign: "center", marginBottom: 6 }}><Hero accent={char?.accent} size={120} src={assetUrl(char?.img)} /></div>
      <h2 style={{ textAlign: "center", fontSize: 20, fontWeight: 900, marginBottom: 14 }}>{t("chooseTrial")}</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {rooms.map((r, i) => (
          <button key={i} className="rino-btn" disabled={!r.open} onClick={r.open ? () => onBoss(i) : undefined}
            style={{ ...clay(r.open ? C.bg1 : "#221a3d"), border: "none", padding: "16px 18px", textAlign: "left",
              display: "flex", alignItems: "center", gap: 12, cursor: r.open ? "pointer" : "default", opacity: r.open ? 1 : .55,
              ...(r.open ? { animation: "rino-glow 2.6s ease-in-out infinite" } : {}) }}>
            <div style={{ fontSize: 30 }}>{r.open ? "🗝️" : <Lock size={26} color={C.inkDim} />}</div>
            <div>
              <div style={{ fontWeight: 900, fontSize: 16, color: r.open ? C.aqua : C.inkDim }}>{r.name}</div>
              <div style={{ fontSize: 12, color: C.inkDim }}>{r.sub}</div>
            </div>
          </button>
        ))}
      </div>

      {onBack && (
        <div style={{ textAlign: "center", marginTop: 16 }}>
          <button onClick={onBack} className="rino-btn"
            style={{ background: "transparent", border: "none", color: C.inkDim, fontWeight: 700,
              fontSize: 13, cursor: "pointer", textDecoration: "underline" }}>
            {t("backToSubjects")}
          </button>
        </div>
      )}

      {/* 開発者用：小さめ・薄色の隠しボタン。画面（ビューポート）の右下に固定。DEV_PANEL_ENABLED=false で消える */}
      {DEV_PANEL_ENABLED && (
        <button onClick={() => setDevOpen(true)} aria-label="dev"
          style={{ position: "fixed", right: 6, bottom: "calc(env(safe-area-inset-bottom, 0px) + 6px)", zIndex: 40,
            width: 40, height: 26, padding: 0, background: "rgba(0,0,0,.25)", border: "none", borderRadius: 8,
            color: "rgba(255,255,255,.35)", fontSize: 11, fontWeight: 700, letterSpacing: .5, cursor: "pointer", lineHeight: "26px" }}>
          dev
        </button>
      )}
      {DEV_PANEL_ENABLED && devOpen && <DevPanel onClose={() => setDevOpen(false)} />}
    </div>
  );
}
