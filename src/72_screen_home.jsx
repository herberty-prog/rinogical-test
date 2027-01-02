/* ---------- 科目をえらぶ（ホーム＝3階建ての扉の広間。2026-12-30）---------- */
/* 広間の絵（assets/ui/hall.webp）の上に、札・動く先生・明かりを重ねる。
   数字はすべて、元の絵（1449×2576）の上での位置。area＝押せる範囲 [左, 上, 右, 下]、sign＝札の中心 [x, y] */
const HALL_W = 1449, HALL_H = 2576;
const HALL_DOORS = [
  { key: "math",    area: [190, 1575, 548, 2195], sign: [313, 1622], c: "170,110,255" },  // 数学
  { key: "english", area: [572, 1575, 962, 2195], sign: [725, 1622], c: "255,150,60" },   // 英語
  { key: "kokugo",  area: [975, 1575, 1340, 2195], sign: [1133, 1622], c: "90,160,255" }, // 国語
  { key: "rika",    area: [335, 1005, 705, 1590], sign: [465, 1052], c: "90,255,130" },   // 理科
  { key: "shakai",  area: [838, 1005, 1175, 1590], sign: [973, 1052], c: "255,195,120" }, // 社会
];
const HALL_LOCKED = [ // 3階の、まだ入れない扉（AI・お金）
  { area: [320, 470, 690, 1000], sign: [470, 520], lock: [470, 815] },
  { area: [832, 470, 1220, 1000], sign: [975, 520], lock: [975, 815] },
];
const HALL_LIGHTS = [[83, 690], [1364, 690], [86, 1256], [1361, 1256], [88, 1816], [1361, 1816], [337, 565, 1], [725, 565, 1], [1113, 565, 1]]; // 3つめが1のものは紫のランプ
const HALL_DUST = [[230, 1180], [640, 1150], [770, 1330], [1240, 1300], [560, 1800], [940, 1760], [180, 2260], [1230, 2300]];
/* 先生の動き（1秒24コマ・n コマ）。前にだけ進み、最後のコマが最初のコマにつながる。動いている途中どうしでつないであるので、逆再生や止まる時間を足さない（足すと、くり返しのたびに止まって見える）。
   poster は、動きの画像が届くまで出しておく静止画 */
const teacherSprite = (id, n, rows, box) => ({ cols: 12, poster: "hall_" + id + "_loop_still", idle: { src: "hall_" + id + "_loop", rows, box, seq: Array.from({ length: n }, (_, i) => i), ms: () => 1000 / 24 } });
const HALL_TEACHERS = [
  teacherSprite("magi", 131, 11, [29.267, 15.016, 10.709, "150/294"]),
  teacherSprite("rumi", 46, 4, [57.120, 15.044, 11.280, "158/291"]),
  teacherSprite("sora", 158, 14, [79.436, 15.022, 11.137, "156/296"]),
  teacherSprite("mils", 82, 7, [37.800, 38.364, 10.721, "170/292"]),
  teacherSprite("kros", 65, 6, [71.469, 38.377, 10.469, "166/291"]),
];
const hallAt = ([x, y]) => ({ left: x / HALL_W * 100 + "%", top: y / HALL_H * 100 + "%" });
const hallArea = ([l, t, r, b]) => ({ ...hallAt([l, t]), width: (r - l) / HALL_W * 100 + "%", height: (b - t) / HALL_H * 100 + "%" });

/* 起動したらすぐ読み始める（ホームが出たときに、広間がおくれて出ないように） */
function preloadHall() {
  loadBattleFont();
  const im = new Image();
  im.onload = () => HALL_TEACHERS.forEach(s => loadSheet(s.idle.src));
  HALL_TEACHERS.forEach(s => { new Image().src = UI(s.poster); });
  im.src = UI("hall");
}

function SubjectHome({ char, coins, subjects, board, nickname, onBoard, onGrimoire, onMath, onEnglish, onKokugo, onRika, onShakai }) {
  const [soon, setSoon] = useState(false);
  const [go, setGo] = useState(-1); // 押した扉の番号（近づく演出の間だけ）
  const timer = useRef(null), soonTimer = useRef(null);
  useEffect(() => {
    preloadHall();
    const id = setTimeout(() => preloadBattle(char?.id, { boss: false }), 1500); // 広間の絵を先に読んでから、共通UIとあいぼうを読む（ボスは教科に入ってから）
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
        {t("subjects").map((s, i) => { const D = HALL_DOORS[i], lv = xpProgress(subjects && subjects[D.key]).level; return (
          <React.Fragment key={i}>
            <span className="hl-sign" style={hallAt(D.sign)}>
              <b>{s.name}</b>
              <small>{s.teacher}</small>
              <em className="hl-lv"><Star size={10} color="#ffd56b" fill="#ffd56b" />{t("lvLabel", lv)}</em>
            </span>
            <button className={"hl-door" + (go === i ? " on" : "")} aria-label={s.name + " " + s.teacher + " " + t("lvLabel", lv)} style={{ ...hallArea(D.area), "--c": D.c }} onClick={() => enter(i)} />
          </React.Fragment>); })}
      </div>
      <div className="bt-top">
        <span className="bt-coin hl-nick">{nickname}</span>
        <span className="bt-coin"><Coins size={15} color="#ffd56b" />{coins}</span>
      </div>
      {(onBoard || onGrimoire) && (() => {
        const b = board && board.day === localDateStr() ? normBoard(board) : null;
        const doneN = b ? b.done.length : 0;
        const allDone = b && b.items.length === 3 && doneN >= 3;
        return (
          <div className="hl-menu">
            {onBoard && (
              <button className="rino-btn hl-btn" onClick={onBoard}>
                <BoardIcon size={15} />
                <span>{t("boardBtn")}</span>
                <span className={"hl-pill" + (allDone ? " ok" : "")}>{allDone ? "✓" : `${doneN}/3`}</span>
              </button>
            )}
            {onGrimoire && (
              <button className="rino-btn hl-btn" onClick={onGrimoire}>
                <BookIcon size={15} />
                <span>{t("grimoireBtn")}</span>
              </button>
            )}
          </div>
        );
      })()}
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
  .hl-nick{max-width:156px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .hl-menu{position:absolute;left:14px;right:14px;top:calc(var(--top) + 46px);z-index:4;display:flex;gap:8px}
  .bt-root .hl-btn{flex:1;height:40px;padding:0 12px;background:url(${UI("button_gold")}) center/100% 100%;display:inline-flex;align-items:center;justify-content:center;gap:6px;font-size:14px;color:#4d3322;text-shadow:0 1px 0 rgba(255,255,255,.55);filter:drop-shadow(0 3px 5px rgba(0,0,0,.6));white-space:nowrap}
  .bt-root .hl-btn:active{transform:translateY(2px) scale(.97)}
  .hl-pill{font-size:11.5px;line-height:1.1;padding:2px 7px;border-radius:999px;background:#7c471b;color:#fff4d0;text-shadow:none}
  .hl-pill.ok{background:#1f7a53;color:#fff}
  .hl-fit{position:absolute;left:50%;bottom:0;width:max(100%,56.25vh);width:max(100%,56.25dvh);aspect-ratio:${HALL_W}/${HALL_H};translate:-50% 0}
  .hl-fit.go{transform:scale(2.5);transition:transform .45s cubic-bezier(.5,0,.8,.5)}
  .hl-img{position:absolute;inset:0;width:100%;height:100%;display:block}
  .hl-dark{position:absolute;left:0;right:0;top:17%;height:23%;background:linear-gradient(rgba(12,9,20,0),rgba(12,9,20,.56) 14%,rgba(12,9,20,.56) 96%,rgba(12,9,20,0))}
  .hl-light{position:absolute;width:120px;height:120px;margin:-60px;border-radius:50%;background:radial-gradient(rgba(255,175,80,.4),rgba(255,150,50,0) 66%);animation:bt-flicker 2.4s ease-in-out infinite;pointer-events:none}
  .hl-light.lamp{width:96px;height:96px;margin:-48px;background:radial-gradient(rgba(220,130,255,.42),rgba(170,80,255,0) 66%);animation-duration:3.6s}
  .hl-dust{position:absolute;width:4px;height:4px;border-radius:50%;background:#ffd98a;box-shadow:0 0 6px 2px rgba(255,200,100,.55);animation:hl-dust 7s ease-in-out infinite;pointer-events:none}
  .hl-sign{position:absolute;transform:translate(-50%,-50%);background:url(${UI("plate")}) center/100% 100%;padding:4px 16px 6px;line-height:1.12;text-align:center;white-space:nowrap;text-shadow:0 2px 3px rgba(0,0,0,.8);filter:drop-shadow(0 3px 4px rgba(0,0,0,.6));pointer-events:none}
  .hl-sign b{display:block;font-size:19px}.hl-sign small{display:block;font-size:11px;color:#ffe2a0}
  .hl-lv{position:absolute;left:50%;top:calc(100% - 5px);transform:translateX(-50%);display:inline-flex;align-items:center;justify-content:center;gap:2px;padding:1px 8px 2px;border-radius:999px;font-style:normal;font-size:11px;line-height:1.15;color:#ffe694;background:linear-gradient(#3f2616,#22130a);border:1.5px solid #d4a34a;box-shadow:0 2px 4px rgba(0,0,0,.75),inset 0 1px 0 rgba(255,235,170,.28);text-shadow:0 1px 2px rgba(0,0,0,.9)}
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
function Home({ char, level, prog, rooms: roomMap, coins, nickname, onBoss, onBack, subjectKey = "math" }) {
  const [devOpen, setDevOpen] = useState(false);
  const picking = useRef(false);
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);
  const xpInfo = xpProgress(prog || { level, xp: 0 });
  // 部屋の並びは SUBJECT_ROOMS（39_subject_units.jsx）、name/sub は辞書（t(roomsKey)）から取る
  const R = SUBJECT_ROOMS[subjectKey] || SUBJECT_ROOMS.math;
  const needDarkBoss = R.keys.some(k => !R.units[k]?.bossImg); // 専用ボス絵が無い部屋がある教科だけダーク・ナンバーを読む
  useEffect(() => { preloadBattle(char?.id, { boss: needDarkBoss }); }, [char?.id, subjectKey]); // バトルの画像を先に読み込む
  const pickRoom = (i) => {
    if (picking.current) return;
    const img = R.units[R.keys[i]]?.bossImg;
    if (!img) { onBoss(i); return; }
    picking.current = true;
    // その部屋のボス画像だけを先読みし、展開を待ってからバトルへ入る（最大400ms・失敗時も止めない）
    Promise.race([preloadBossImg(img), new Promise(r => setTimeout(r, 400))]).then(() => {
      picking.current = false;
      if (alive.current) onBoss(i);
    });
  };
  const rooms = t(R.roomsKey).map((r, i) => ({ ...r, open: i < R.keys.length }));
  const meta = SUBJECT_META[subjectKey] || SUBJECT_META.math;
  const color = (HALL_DOORS[["math", "english", "kokugo", "rika", "shakai"].indexOf(subjectKey)] || HALL_DOORS[0]).c; // 番号の玉は、ホームの扉と同じ色
  return (
    <div className="bt-root hm-root" style={{ "--c": color }}>
      <BattleCss /><RoomsCss />
      <div className="bt-stage hm-class">
        <div className="bt-bg"><img src={UI("background")} alt="" /><i style={{ left: "17%", top: "34.5%" }} /><i style={{ left: "41%", top: "40%", animationDelay: "-.7s" }} /></div>
        <div className="bt-top">
          {onBack ? <button className="rino-btn bt-back" onClick={onBack}>{t("backToSubjects")}</button> : <span />}
          <span className="bt-coin">{t("lvLabel", xpInfo.level)}<Coins size={15} color="#ffd56b" />{coins}</span>
        </div>
        <img className="bt-sensei" src={meta.teacherImg} alt="" />
        <h2 className="hm-say">{t("chooseTrial")}</h2>
        <div className="hm-xp">
          <div className="hm-xp-row"><Star size={13} color="#ffd56b" fill="#ffd56b" /><span>{t("xpToNext", xpInfo.left)}</span></div>
          <div className="hm-xp-track">
            <div className="bt-me-bar hm-xp-bar"><Gauge pct={xpInfo.pct} color="#f5b83d" /></div>
            <small>{xpInfo.xp}/{xpInfo.need}</small>
          </div>
        </div>
      </div>
      <div className="bt-desk bt-lesson">
        <div className="bt-plank" />
        <div className="bt-body">
          <div className="hm-list">
            {rooms.map((r, i) => {
              const [unitName, boss] = String(r.sub).split(/\s*\/\s*/);
              const rec = r.open ? normRoom(roomMap && roomMap[roomId(subjectKey, R.keys[i])]) : null;
              const gold = rec ? isGoldRoom(rec) : false;
              return (
              <button key={i} className={"rino-btn hm-room" + (r.open ? "" : " off")} disabled={!r.open}
                onClick={r.open ? () => pickRoom(i) : undefined}>
                <span className="hm-no">{r.open ? i + 1 : <Lock size={20} />}</span>
                <span className="hm-info">
                  <span className="hm-room-head">
                    <b>{r.name}</b>
                    {rec && <span className={"hm-flames" + (gold ? " gold" : "")}><FlameRow flames={rec.f} size={13} /></span>}
                  </span>
                  <em style={unitName && unitName.length > 17 ? { fontSize: 13.5, letterSpacing: "-.3px" } : undefined}>{unitName}</em>
                  <small>{boss}</small>
                </span>
              </button>);
            })}
          </div>
        </div>
      </div>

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

/* 部屋えらびだけの見た目。土台（石の部屋・木の机・札）はバトルの BattleCss をそのまま使う */
function RoomsCss() {
  return <style>{`
  .hm-root{animation:hm-in .35s ease-out}
  @keyframes hm-in{0%{opacity:0}100%{opacity:1}}
  .hm-say{position:absolute;left:180px;right:16px;bottom:76px;z-index:3;margin:0;background:#f1e2bf;color:#4d3322;border-radius:16px;padding:10px 14px 12px;font-size:18px;line-height:1.4;font-weight:800;box-shadow:inset 0 -4px 0 rgba(120,80,40,.2),0 4px 10px rgba(0,0,0,.5)}
  .hm-say:before{content:"";position:absolute;left:-11px;top:20px;border:8px solid transparent;border-right:12px solid #f1e2bf;border-left:0}
  .hm-xp{position:absolute;left:180px;right:14px;bottom:10px;z-index:3;background:url(${UI("plate")}) center/100% 100%;padding:8px 12px 9px;box-sizing:border-box;text-shadow:0 1px 2px rgba(0,0,0,.85);filter:drop-shadow(0 3px 5px rgba(0,0,0,.5))}
  .hm-xp-row{display:flex;align-items:center;gap:4px;font-size:12px;line-height:1.25;color:#fff3cf;white-space:nowrap}
  .hm-xp-row svg{flex:none}
  .hm-xp-track{display:flex;align-items:center;gap:7px;margin-top:4px}
  .hm-xp-bar{flex:1;margin-top:0;height:10px}
  .hm-xp-track small{flex:none;font-size:11px;line-height:1;color:#ffe2a0;font-variant-numeric:tabular-nums}
  .hm-class{flex:0 0 auto;height:calc(var(--top) + 206px)}
  .hm-class .bt-bg{bottom:-420px}
  .hm-list{display:flex;flex-direction:column;gap:7px;width:100%;max-width:430px;margin:0 auto}
  .hm-room{width:100%;box-sizing:border-box;min-height:82px;background:none;border-style:solid!important;border-width:13px 16px!important;border-image:url(${UI("button")}) 46 54 46 54 fill stretch!important;padding:0 2px;display:flex;align-items:center;gap:12px;text-align:left;filter:drop-shadow(0 4px 4px rgba(0,0,0,.45))}
  .hm-room:active{transform:translateY(3px) scale(.99)}.hm-room.off{filter:brightness(.55) saturate(.5)}
  .hm-no{flex:none;width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:20px;color:#fff3cf;background:radial-gradient(circle at 36% 28%,color-mix(in srgb,rgb(var(--c)) 70%,#fff),color-mix(in srgb,rgb(var(--c)) 72%,#201030) 52%,color-mix(in srgb,rgb(var(--c)) 38%,#120a1c));box-shadow:0 0 0 3px #8a5a34,0 0 0 4px #4b2c16,inset 0 -3px 5px rgba(0,0,0,.35);text-shadow:0 2px 2px rgba(0,0,0,.5)}
  .hm-info{flex:1;min-width:0}
  .hm-room-head{display:flex;align-items:center;justify-content:space-between;gap:6px}
  .hm-flames{flex:none;display:inline-flex;align-items:center;padding:2px 5px;border-radius:999px;background:rgba(77,51,34,.08)}
  .hm-flames.gold{background:linear-gradient(180deg,#fff3bd,#f7d36f);box-shadow:0 0 0 1.5px #d4961a,0 0 7px rgba(255,195,55,.65)}
  .hm-room b{display:block;font-size:18px;line-height:1.3}.hm-room em{display:block;font-style:normal;font-size:15px;line-height:1.35;color:#6b3f8f}.hm-room small{display:block;font-size:12px;line-height:1.35;color:#8a5a3a}
  .bt-lesson .bt-body{padding:6px 14px calc(var(--bot) + 14px)}
  `}</style>;
}
