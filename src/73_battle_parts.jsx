/* バトル画面の部品（2026-12-30 の新しい見た目）。画像は assets/ui/ の .webp。
   ・Sprite … コマ送りの動き（あいぼう・ボス）／ SpellCards … 魔法カード ／ ExplainPanel … 先生の解説 ／ BattleCss … この画面だけの見た目
   ・ボスやあいぼうの動きを足すときは、BOSS_SPRITES / HERO_SPRITES に1つ足す（コマは横 cols 枚ずつ並べた1枚の画像） */
/* コマ送りの動き。idle はずっとくり返す（ダーク・ナンバーもミャオも最後が最初につながる前進ループ）、attack と hurt は1回だけ再生して idle に戻る。
   loop があるもの（lose / joy）は、最後まで行ったら loop 番目から後ろをくり返す。next があるもの（win）は、最後まで行ったら next の動きへ移る。
   seq は「コマ番号の並び」、ms は1コマの長さ。cols は動きごとに変えてもよい */
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const BOSS_SPRITES = {
  darknumber: {
    poster: "darknumber_poster2", cols: 6, // box＝[左, 下, 幅]（ふだんの体の大きさに対する％）と縦横比
    // 1秒30コマの前進ループ（1呼吸1.5秒・45コマ。まばたき用の11コマを45〜55番に持ち、3呼吸に1回＝4.5秒周期でまばたき）
    idle: { src: "darknumber_idle2", cols: 8, rows: 7, seq: [...range(0, 44), ...range(0, 13), ...range(45, 55), ...range(25, 44), ...range(0, 44)], ms: () => 1000 / 30, box: [-1.05, -1.21, 102.11, "582/506"] },
    attack: { src: "darknumber_attack2", cols: 7, rows: 4, seq: range(0, 26), ms: (i) => (i < 4 ? 40 : i < 12 ? 36 : i < 16 ? 85 : i < 24 ? 42 : 34), box: [-18.6, -1.21, 138.95, "792/620"] },
    hurt: { src: "darknumber_hurt2", rows: 3, seq: range(0, 17), ms: (i) => (i < 5 ? 34 : i < 10 ? 100 : 48), box: [-12.63, -1.21, 127.02, "724/516"] },
  },
};
const HERO_SPRITES = {
  myao: {
    poster: "myao_poster", cols: 6, framed: true, // framed＝自分で横長の枠を持つ。box はその枠に対する％
    idle: { src: "myao_idle", cols: 10, rows: 7, seq: range(0, 69), ms: () => 1000 / 24, box: [1.8, -0.13, 65.26, "248/294"] }, // 1秒24コマ。最後のコマが最初につながる
    attack: { src: "myao_attack", rows: 6, seq: range(0, 33), ms: (i) => (i < 5 ? 34 : i < 14 ? 40 : i < 19 ? 95 : 48), box: [0, 0, 100, "380/295"] },
    hurt: { src: "myao_hurt", rows: 4, seq: range(0, 18), ms: () => 44, box: [-2.75, -1.38, 71.84, "273/292"] },
    lose: { src: "myao_lose", rows: 4, seq: [...range(0, 19), ...range(1, 18).reverse()], ms: () => 125, loop: 0, box: [-4.41, -0.09, 71.58, "272/274"] },
    win: { src: "myao_win_jump", cols: 8, rows: 8, seq: range(0, 59), ms: (i) => 1000 / (i < 9 ? 30 : 60), next: "land", box: [0.42, -8.32, 69.17, "430/595"] }, // 1回ジャンプ → land（着地）→ joy（つえをふるのをくり返す）。足もとの影も絵に入っている
    land: { src: "myao_win_land", cols: 8, rows: 5, seq: range(0, 39), ms: () => 1000 / 60, next: "joy", box: [-0.42, -8.32, 68.02, "422/538"] },
    joy: { src: "myao_win_wave", cols: 8, rows: 4, seq: range(0, 29), ms: () => 1000 / 30, loop: 0, box: [1.88, -8.32, 63.83, "396/525"] }, // 最後のコマが最初につながる
  },
  ruu: {
    poster: "ruu_poster", cols: 6, framed: true,
    idle: { src: "ruu_idle", cols: 10, rows: 7, seq: range(0, 68), ms: () => 1000 / 24, box: [6.059, 0.500, 63.875, "317/380"] }, // 最後のコマが最初につながる
    // 0〜14 ふりかぶってふる、15〜24 ふった形で止まる、25〜31 もどる（1秒30コマ）、32〜 ふだんの最初のコマにとけこむ（60コマ）
    attack: { src: "ruu_attack2", cols: 8, rows: 7, seq: [...range(0, 3), ...range(5, 51)], ms: (i) => 1000 / (i < 3 || i > 30 ? 60 : 30), box: [6.260, 0.500, 73.950, "367/426"] },
    hurt: { src: "ruu_hurt", rows: 5, seq: range(0, 26), ms: () => 1000 / 30, box: [-2.404, 0.500, 74.958, "372/384"] },
    lose: { src: "ruu_lose", cols: 8, rows: 8, seq: range(0, 57), ms: () => 1000 / 24, loop: 0, box: [8.116, 1.289, 56.112, "278/331"] }, // 最後のコマが最初につながる
    win: { src: "ruu_win_jump3", cols: 8, rows: 8, seq: range(0, 57), ms: (i) => 1000 / (i < 10 || (i >= 16 && i < 26) ? 30 : 60), next: "land", box: [2.485, -7.175, 67.822, "372/536"] }, // 1回ジャンプ＋着地の沈みこみ → land（立ち上がり・小跳ね）→ joy（つえを大きくふるのをくり返す）。足もとの影も絵に入っている
    land: { src: "ruu_win_land3", cols: 8, rows: 4, seq: range(0, 31), ms: () => 1000 / 60, next: "joy", box: [2.485, -7.175, 67.822, "372/468"] },
    joy: { src: "ruu_win_wave2", cols: 8, rows: 6, seq: range(0, 44), ms: () => 1000 / 30, loop: 0, box: [3.915, -6.912, 63.941, "351/455"] }, // 最後のコマが最初につながる
  },
};
/* 動きの画像の読み込み。1回読んだら使い回す。ok になるまでは、軽い静止画（poster）を出しておく。
   大きいシートは最初の1回描く瞬間に止まりやすいので、ImageBitmap化＋1pxだけ先に描いて展開を済ませておく */
const SHEETS = {};
let warmCtx = null;
function warmSheet(src) {
  try {
    if (!warmCtx) { const c = document.createElement("canvas"); c.width = c.height = 1; warmCtx = c.getContext("2d"); }
    if (warmCtx) warmCtx.drawImage(src, 0, 0, 1, 1, 0, 0, 1, 1);
  } catch {}
}
function freeSheet(name) {
  const s = SHEETS[name];
  if (s && s.bm && s.bm.close) { try { s.bm.close(); } catch {} }
  delete SHEETS[name];
}
function loadSheet(name) {
  if (SHEETS[name]) return SHEETS[name];
  const im = new Image(), s = SHEETS[name] = { im, bm: null, ok: false };
  im.onload = () => {
    const ready = (bm) => {
      if (SHEETS[name] !== s) { if (bm && bm.close) { try { bm.close(); } catch {} } return; }
      s.bm = bm || null; warmSheet(s.bm || im); s.ok = true;
    };
    const fallback = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => ready(null));
    if (typeof createImageBitmap === "function") createImageBitmap(im).then(ready, fallback);
    else fallback();
  };
  im.onerror = () => { delete SHEETS[name]; }; // 電波が切れたときは、次に使うときに読み直す
  im.src = UI(name);
  return s;
}
/* act と、そのあとに続く動き（next）の画像をまとめて読む */
function loadNext(set, act) {
  for (let k = act; k && set[k]; k = set[k].next) loadSheet(set[k].src);
}
/* 1コマずつ canvas に描く（大きい画像を背景にして動かすより、iPhoneの負担が軽い） */
function Sprite({ set, act, delay = 0 }) {
  const box = useRef(null), poster = useRef(null), idleAt = useRef(0), lastAt = useRef(0);
  useEffect(() => {
    const t0 = performance.now();
    let cur = "idle", i = idleAt.current, last = act === "idle" && lastAt.current && t0 - lastAt.current < 200 ? lastAt.current : t0, raf, shown = false;
    const from = last + (act === "idle" ? Infinity : delay); // delay の間は idle を続けてから act に入る
    loadNext(set, act); // 続きの動き（win → land → joy）も先に読む
    const stay = set[act].loop != null || !!set[act].next; // win / lose は、読み終わるまで待ってから必ず入る
    const actReady = () => { for (let k = act; k && set[k]; k = set[k].next) if (!loadSheet(set[k].src).ok) return false; return true; }; // 続き（win → land → joy）をすべて展開してから始め、再生途中の待ちや展開負荷を防ぐ
    let done = act === "idle";
    if (stay && actReady()) { done = true; cur = act; i = 0; }
    if (!stay) ["idle", "attack", "hurt"].forEach(k => { if (set[k]) loadSheet(set[k].src); });
    const draw = () => {
      if (stay && !done && !(SHEETS[set.idle.src] && SHEETS[set.idle.src].ok)) return; // 待ちの間、未読の idle をわざわざ読まない（posterのまま待つ）
      const a = set[cur], cv = box.current, sh = loadSheet(a.src);
      if (!cv || !sh.ok) return;
      const src = sh.bm || sh.im;
      const nw = sh.bm ? sh.bm.width : sh.im.naturalWidth, nh = sh.bm ? sh.bm.height : sh.im.naturalHeight;
      const n = a.cols || set.cols;
      const w = Math.floor(nw / n), h = Math.floor(nh / a.rows), f = a.seq[i];
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      if (a.box && cv.dataset.cur !== cur) { cv.style.left = a.box[0] + "%"; cv.style.bottom = a.box[1] + "%"; cv.style.width = a.box[2] + "%"; cv.style.aspectRatio = a.box[3]; }
      cv.dataset.cur = cur;
      const g = cv.getContext("2d");
      g.clearRect(0, 0, w, h);
      g.drawImage(src, (f % n) * w, Math.floor(f / n) * h, w, h, 0, 0, w, h);
      if (!shown) { shown = true; if (poster.current) poster.current.style.display = "none"; }
    };
    const tick = (now) => {
      let moved = !shown;
      if (!done && now >= from) {
        if (actReady()) { done = true; cur = act; i = 0; last = now; moved = true; }
        else if (!stay && now > from + 500) done = true; // まだ読めていなければ、その動きはとばす
      }
      while (now - last + 1.5 >= set[cur].ms(i)) {
        const step = set[cur].ms(i);
        last = now - last < step ? now : last + step; // 60Hzのわずかな揺らぎで2コマ分止まったり飛んだりするのを防ぐ
        i++; moved = true;
        if (now - last > 1000) last = now; // 画面を離れて戻ったとき、早送りにしない
        if (i >= set[cur].seq.length) {
          if (set[cur].next) {
            if (loadSheet(set[set[cur].next].src).ok) { freeSheet(set[cur].src); cur = set[cur].next; i = 0; }
            else { i = set[cur].seq.length - 1; break; }
          } // 終わった動きの画像は手放す。続きを読み終わるまでは、最後のコマで待つ
          else if (set[cur].loop != null) i = set[cur].loop; else { i = 0; cur = "idle"; }
        }
      }
      if (cur === "idle") { idleAt.current = i; lastAt.current = last; }
      if (moved) draw();
      raf = requestAnimationFrame(tick);
    };
    draw(); raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [act]);
  const b = set.idle.box, at = { position: "absolute", left: b[0] + "%", bottom: b[1] + "%", width: b[2] + "%", aspectRatio: b[3] };
  return (
    <div style={set.framed ? { position: "relative", width: "100%", aspectRatio: "616/478" } : undefined}>
      {set.poster && <img ref={poster} src={UI(set.poster)} alt="" style={at} />}
      <canvas ref={box} style={at} />
    </div>
  );
}

const UI = (n) => assetUrl("ui/" + n + ".webp");
/* 静止画ボスの先読みキャッシュと表示部品。transform だけで待機・攻撃・やられたを動かす。
   画像が読めなかったときはダーク・ナンバーへ自動で戻り、真っ白やエラーにしない */
/* ボスごとの拡大倍率と右余白（案2：頭や角がHPの板の下のふちに少し重なる大きさ。HPの数字とバーは隠さない） */
const BOSS_FIT = {
  darknumber:                [1.04,   2],
  boss_01_lost_meridian:     [1.09, -28],
  boss_02_lost_archipelago:  [1.13, -34],
  boss_03_storm_nomad:       [1.09, -28],
  boss_04_monsoon_tiger:     [1.09, -23],
  boss_05_union_griffon:     [1.05, -18],
  boss_06_desert_lion:       [1.08, -28],
  boss_07_tornado_bison:     [1.08, -29],
  boss_08_emerald_jaguar:    [0.95,  -1],
  boss_09_coral_shark:       [1.10, -28],
  boss_10_ancient_crown:     [1.09, -28],
  boss_11_clay_guardian:     [1.10, -29],
  boss_12_crimson_dragon:    [1.11, -37],
  boss_13_midnight_ogre:     [1.09, -27],
  boss_14_shogun_phantom:    [1.07, -25],
  boss_15_tempest_mask:      [1.09, -27],
  boss_16_iron_samurai:      [1.10, -28],
};
const BOSS_IMGS = {};
function preloadBossImg(name) {
  if (!name) return Promise.resolve();
  if (BOSS_IMGS[name]) return BOSS_IMGS[name].ready;
  const im = new Image();
  im.decoding = "sync";
  const ready = new Promise(resolve => {
    im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(resolve);
    im.onerror = () => { delete BOSS_IMGS[name]; resolve(); };
  });
  im.src = UI(name);
  BOSS_IMGS[name] = { im, ready };
  return ready;
}
function BossImg({ name, act }) {
  const [err, setErr] = useState(false);
  useEffect(() => { setErr(false); }, [name]);
  if (!name || err) return <Sprite set={BOSS_SPRITES.darknumber} act={act} delay={act === "hurt" ? 550 : 0} />;
  const cls = "bt-boss-img " + (act === "attack" ? "atk" : act === "hurt" ? "hurt" : "idle");
  return <img className={cls} src={UI(name)} alt="" decoding="sync" fetchPriority="high" onError={() => setErr(true)} />;
}
function Gauge({ pct, color, delay = "0s" }) {
  return <div style={{ width: `${Math.max(0, pct) * 100}%`, height: "100%", borderRadius: 99, background: `linear-gradient(rgba(255,255,255,.28), rgba(255,255,255,0) 45%, rgba(0,0,0,.22)), ${color}`, transition: `width .5s ease ${delay}` }} />;
}

/* 魔法カード。1回押すと効果の説明が出て、「つかう」で発動する */
function SpellCards({ state, ready, onCast }) {
  const [sel, setSel] = useState(null);
  const s0 = SPELLS.find(s => s.id === sel);
  const info = (s) => {
    const left = s.uses - (state.used[s.id] || 0), locked = state.level < s.lv, ok = ready && canCast(s, state);
    const why = locked ? t("btLearnAt", s.lv) : left < 1 ? t("btUsed") : state.mp < s.mp ? t("btNeedMp", s.mp - state.mp) : ok ? "" : t("btCantNow");
    return { left, locked, ok, why };
  };
  return (
    <>
      {s0 && (() => { const n = info(s0); return (
        <div className="bt-pop">
          <div style={{ flex: 1 }}><b>{t("spellNames")[s0.id]}</b><div>{t("spellDo")[s0.id]}</div><small>{n.why || t("btCost", s0.mp, n.left)}</small></div>
          {n.ok ? <button className="rino-btn bt-gold" style={{ width: 104, height: 48, fontSize: 17 }} onClick={() => { onCast(s0); setSel(null); }}>{t("btUse")}</button>
            : <button className="rino-btn bt-ans" style={{ width: 92, height: 42, fontSize: 15 }} onClick={() => setSel(null)}>{t("btClose")}</button>}
        </div>); })()}
      <div className="bt-cards">
        {SPELLS.map(s => { const n = info(s), on = (s.id === "shield" || s.id === "crit") && state[s.id]; return (
          <button key={s.id} className={"rino-btn bt-card" + (n.locked ? " locked" : on || n.ok ? "" : " dim") + (sel === s.id ? " sel" : "")} onClick={() => setSel(sel === s.id ? null : s.id)}>
            {!n.locked && <img src={UI("spell_" + s.id)} alt="" />}
            <span className="nm">{t("spellNames")[s.id]}</span>
            <span className="mp">{n.locked ? `Lv.${s.lv}` : on ? t("btActive") : `MP ${s.mp}`}</span>
          </button>); })}
      </div>
    </>
  );
}

/* 先生の解説。lost は負けたときだけ文字列が入る（ふだんは null） */
function ExplainPanel({ problem, isNum, picked, explain, explaining, teacher, buddy, lost, onWhy, onEasier, onNext }) {
  const dead = lost !== null;
  return (
    <>
      <div className="bt-paper">
        {problem.type === "number" && isNum
          ? <div className="bt-paper-q" style={{ fontSize: 26 }}>{problem.q} = <em>{problem.a}</em></div>
          : <><div className="bt-paper-q" style={{ fontSize: String(problem.q).length > 40 ? 16 : 18 }}>{problem.q}</div><div className="bt-paper-a"><span>{t("btAnswer")}</span><em>{problem.a}</em></div></>}
        <div className="bt-paper-sub">{t("btPicked", String(picked))}</div>
        <div className="bt-line" />
        {dead
          ? <div className="bt-explain bt-lost"><div className={"bt-buddy" + (buddy.type === Sprite ? " sp" : "")}>{buddy}</div>{t("btCheer")}{lost && <small>{lost}</small>}</div>
          : <div className="bt-explain">{explaining && !explain ? teacher + t("thinking") : String(explain).replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu, "")}</div>}
      </div>
      <div className={"bt-foot-space" + (dead ? " one" : "")} />
      <div className="bt-fixed">
        {!dead && <div className="bt-grid" style={{ marginBottom: 6 }}>
          <button className="rino-btn bt-ans" style={{ height: 50, fontSize: 16 }} onClick={onWhy} disabled={explaining}>{t("why")}</button>
          <button className="rino-btn bt-ans" style={{ height: 50, fontSize: 16 }} onClick={onEasier} disabled={explaining}>{t("easier")}</button>
        </div>}
        <button className="rino-btn bt-gold" style={{ width: "100%" }} onClick={onNext}>{dead ? t("retry") : t("btNext")}</button>
      </div>
    </>
  );
}

/* 連続正解の表示。2 → 3 → 4以上の順に、大きく派手になる（ボスは5問でたおれるので、ふだん見えるのは4まで） */
function Combo({ n }) {
  const lv = Math.min(n, 4), w = t("btCombo");
  return (
    <div className={"bt-combo lv" + lv}>
      {lv >= 3 && <i className="glow" />}
      {lv >= 4 && <i className="ray" />}
      <div className="in"><span className="n" data-t={n}>{n}</span><span className="w" data-t={w}>{w}</span></div>
    </div>
  );
}

/* 「あと一撃！」と「ピンチ！」の表示。コンボと同じ札なしの立体文字と光・火花（ピンチは赤） */
function BattleFlag({ kind, text, mid }) {
  return (
    <div className={`bt-call ${kind}${mid ? " mid" : ""}`}>
      <div className="in">
        <i className="glow" />
        <i className="flare" />
        <i className="sp s1" /><i className="sp s2" /><i className="sp s3" /><i className="sp s4" /><i className="sp s5" /><i className="sp s6" />
        <span className="tx" data-t={text}>{text}</span>
      </div>
    </div>
  );
}

function BattleCss() {
  // 時計の部分の色を、バトルの間だけ石の部屋の色にする
  useEffect(() => {
    const r = document.documentElement.style;
    r.setProperty("--bar-color", "#17130f");
    return () => r.removeProperty("--bar-color");
  }, []);
  return <style>{`
  .bt-root{font-family:"M PLUS Rounded 1c","Hiragino Maru Gothic ProN","Yu Gothic UI",system-ui,sans-serif;--top:calc(env(safe-area-inset-top, 0px) + var(--bar, 0px));--bot:env(safe-area-inset-bottom, 0px);margin:calc(-26px - var(--top)) -18px calc(-26px - var(--bot));min-height:100vh;min-height:100dvh;display:flex;flex-direction:column;background:#2b1a11;color:#f4e6c8;font-weight:800;position:relative;overflow:hidden}
  .bt-root button{font-family:inherit;border:none;cursor:pointer;color:#4d3322;font-weight:900}
  .bt-stage{position:relative;flex:1 0 auto;overflow:hidden}
  .bt-stage:not(.bt-class):not(.mid){min-height:max(calc(var(--top) + 402px), calc(100dvh - var(--bot) - 347px))}
  .bt-bg{position:absolute;left:50%;bottom:-352px;width:124%;min-width:492px;transform:translateX(-50%)}
  .bt-bg img{width:100%;display:block}
  .bt-bg i{position:absolute;width:150px;height:150px;margin:-75px;border-radius:50%;background:radial-gradient(rgba(255,180,80,.42),rgba(255,150,50,0) 66%);mix-blend-mode:screen;animation:bt-flicker 2.3s ease-in-out infinite}
  .bt-top{position:absolute;left:14px;right:14px;top:calc(var(--top) + 4px);display:flex;justify-content:space-between;z-index:3}
  .bt-back,.bt-coin{background:url(${UI("plate")}) center/100% 100%;height:36px;padding:0 15px;display:inline-flex;align-items:center;gap:6px;font-size:14px;color:#f4e6c8!important;text-shadow:0 1px 2px rgba(0,0,0,.7)}
  .bt-boss-plate{position:absolute;left:0;right:0;margin:0 auto;top:calc(var(--top) + 26px);width:100%;max-width:430px;aspect-ratio:1211/361;pointer-events:none}
  .bt-boss-plate:before{content:"";position:absolute;inset:0;background:url(${UI("boss_plate")}) center/100% 100%;z-index:2}
  .bt-boss-name{position:absolute;left:24%;right:24%;top:16%;height:29%;display:flex;align-items:center;justify-content:center;white-space:nowrap;letter-spacing:.5px;text-shadow:0 2px 3px rgba(0,0,0,.8);z-index:4}
  .bt-boss-hp{position:absolute;left:17%;right:17%;top:59.5%;display:flex;justify-content:space-between;font-size:12px;color:#2a211a;text-shadow:0 1px 0 rgba(255,255,255,.18);z-index:4}
  .bt-boss-hp span{background:rgba(30,24,20,.72);color:#f4e6c8;padding:0 6px;border-radius:4px;line-height:16px;text-shadow:none}
  .bt-boss-bar{position:absolute;left:17%;right:17%;top:79%;height:9%;background:rgba(24,16,12,.72);border-radius:99px;z-index:4}
  .bt-boss{--bh:clamp(190px, calc(100dvh - var(--top) - var(--bot) - 419px - min(100vw, 430px) * 361 / 1211), 244px);position:absolute;right:var(--br, 2px);bottom:46px;width:calc(var(--bh) * var(--bs, 1) * 570 / 494);height:calc(var(--bh) * var(--bs, 1));aspect-ratio:570/494;z-index:3;transform-origin:70% 100%}
  .bt-boss.mid{width:150px;height:auto;bottom:44px;right:24px;z-index:1}
  .bt-boss-in{position:absolute;inset:0;transform-origin:55% 100%}
  .bt-boss-img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:50% 100%;display:block;transform-origin:50% 100%;will-change:transform}
  .bt-boss-img.idle{animation:bt-boss-idle 3.2s ease-in-out infinite}
  .bt-boss-img.atk{animation:bt-boss-atk 1.1s ease-in-out}
  .bt-boss-img.hurt{animation:bt-boss-hurt .55s ease .55s}
  .bt-aura{position:absolute;inset:-14% -10%;border-radius:50%;background:radial-gradient(rgba(255,205,90,.6),rgba(255,190,60,0) 68%);animation:bt-flicker 1.6s ease-in-out infinite}
  .bt-hero{position:absolute;left:22px;bottom:112px;width:112px;z-index:3}.bt-hero.mid{width:84px;bottom:62px;left:166px;z-index:0}
  .bt-hero.sp{left:-2px;bottom:110px;width:176px}.bt-hero.sp.mid{left:128px;bottom:58px;width:128px}
  .bt-hero.sp .bt-shadow{left:18%;right:42%;bottom:-2%;height:12%}.bt-hero.sp .bt-bubble{inset:-9% 26% -9% -2%}
  .bt-hero img{width:100%;display:block;position:relative;transform-origin:50% 100%}
  .bt-shadow{position:absolute;left:4%;right:6%;bottom:-3%;height:15%;border-radius:50%;background:radial-gradient(rgba(0,0,0,.62),rgba(0,0,0,0) 70%)}
  .bt-token{position:absolute;z-index:4;font-size:22px;color:#c9b2f5;text-shadow:0 2px 0 #3f2769,0 3px 7px rgba(0,0,0,.78);animation:bt-breathe 2.6s ease-in-out infinite;white-space:nowrap;pointer-events:none}
  .bt-token.t0{left:132px;top:calc(var(--top) + 148px)}.bt-token.t1{left:154px;top:calc(var(--top) + 180px);font-size:19px}
  .bt-combo{position:absolute;left:110px;top:calc(var(--top) + 148px);width:126px;height:70px;z-index:5;isolation:isolate;transform:rotate(-6deg);pointer-events:none}
  .bt-combo .in{position:absolute;inset:0;display:flex;align-items:flex-end;justify-content:center;gap:2px;animation:bt-combo .42s cubic-bezier(.2,1.5,.4,1) both}
  .bt-combo span{position:relative;line-height:1;font-weight:900;color:#43200b;-webkit-text-stroke:7px #43200b;filter:drop-shadow(0 3px 2px rgba(0,0,0,.6))}
  .bt-combo span:after{content:attr(data-t);position:absolute;left:0;top:0;color:transparent;-webkit-text-stroke:0;background:linear-gradient(#fffbe0 14%,#ffdc6a 42%,#e2901a 62%,#ffd255 86%);-webkit-background-clip:text;background-clip:text}
  .bt-combo .n{font-size:54px}.bt-combo .w{font-size:20px;margin-bottom:8px}
  .bt-combo .glow{position:absolute;left:46%;top:58%;width:180px;height:120px;margin:-60px -90px;z-index:-2;background:radial-gradient(closest-side,rgba(255,190,70,.6),rgba(255,150,40,0));animation:bt-flicker 1.6s ease-in-out infinite}
  .bt-combo .ray{position:absolute;left:27%;top:58%;width:150px;height:150px;margin:-75px;z-index:-2;border-radius:50%;background:repeating-conic-gradient(rgba(255,214,110,0) 0deg,rgba(255,226,140,.75) 9deg,rgba(255,214,110,0) 18deg 30deg);-webkit-mask:radial-gradient(closest-side,#000 40%,transparent);mask:radial-gradient(closest-side,#000 40%,transparent);animation:bt-ray 14s linear infinite}
  .bt-combo.lv3 .n{font-size:60px}
  .bt-combo.lv4 .n{font-size:66px}.bt-combo.lv4 span{color:#5a1210;-webkit-text-stroke-color:#5a1210}
  .bt-combo.lv4 span:after{background-image:linear-gradient(#fff6c8 12%,#ffcb45 38%,#f2641f 64%,#ffb43c 88%)}
  @keyframes bt-combo{0%{transform:scale(2);opacity:0}55%{transform:scale(.9);opacity:1}100%{transform:none;opacity:1}}
  @keyframes bt-ray{to{transform:rotate(360deg)}}
  .bt-flag{position:absolute;z-index:6;padding:4px 14px;border-radius:7px;font-size:16px;box-shadow:inset 0 2px 0 rgba(255,255,255,.35),inset 0 -3px 0 rgba(0,0,0,.25),0 3px 8px rgba(0,0,0,.5)}
  .bt-flag.aqua{background:#8fd3d6;color:#17343a}
  .bt-call{position:absolute;z-index:6;isolation:isolate;pointer-events:none;white-space:nowrap}
  .bt-call.chance{right:12px;top:calc(var(--top) + 148px);transform:rotate(-3deg)}
  .bt-call.chance.mid{left:14px;right:auto;top:calc(var(--top) + 144px)}
  .bt-call.pinch{left:12px;top:calc(var(--top) + 148px);transform:rotate(-3deg)}
  .bt-call.pinch.mid{left:14px;top:auto;bottom:118px}
  .bt-call .in{position:relative;display:inline-flex;align-items:center;justify-content:center;animation:bt-call-in .56s ease-out both}
  .bt-call.chance .in{transform-origin:78% 50%}
  .bt-call.pinch .in{transform-origin:22% 50%}
  .bt-call .tx{position:relative;display:inline-block;line-height:1.05;font-weight:900;letter-spacing:.5px;font-size:26px;color:#43200b;-webkit-text-stroke:6.5px #43200b;filter:drop-shadow(0 3px 2px rgba(0,0,0,.78))}
  .bt-call .tx:after{content:attr(data-t);position:absolute;left:0;top:0;color:transparent;-webkit-text-stroke:0;-webkit-background-clip:text;background-clip:text;background-image:linear-gradient(#fffee8 12%,#ffe06a 42%,#e58a12 64%,#ffd554 88%)}
  .bt-call .glow{position:absolute;inset:-20px -30px;z-index:-2;border-radius:50%;background:radial-gradient(closest-side,rgba(255,204,84,.8),rgba(255,148,36,.28) 54%,rgba(255,130,24,0));animation:bt-call-glow 2.2s ease-in-out infinite}
  .bt-call .flare{position:absolute;left:-24px;right:-24px;top:50%;height:16px;margin-top:-8px;z-index:-1;border-radius:50%;background:radial-gradient(closest-side,rgba(255,250,210,.92),rgba(255,204,82,.35) 55%,rgba(255,190,60,0));animation:bt-call-glow 2.2s ease-in-out -.6s infinite}
  .bt-call .sp{position:absolute;width:11px;height:11px;z-index:1;background:radial-gradient(#fffef0 28%,#ffd24c 72%);clip-path:polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%);filter:drop-shadow(0 0 4px rgba(255,206,70,.95));animation:bt-call-sp 2.1s ease-in-out infinite}
  .bt-call .s1{left:-12px;top:-7px;width:14px;height:14px;animation-delay:0s}
  .bt-call .s2{right:-11px;top:-9px;width:13px;height:13px;animation-delay:-.7s}
  .bt-call .s3{left:18%;bottom:-9px;width:10px;height:10px;animation-delay:-1.3s}
  .bt-call .s4{right:14%;bottom:-8px;width:11px;height:11px;animation-delay:-.35s}
  .bt-call .s5{left:54%;top:-11px;width:10px;height:10px;animation-delay:-1.65s}
  .bt-call .s6{left:-6px;bottom:-4px;width:8px;height:8px;animation-delay:-1s}
  .bt-call.pinch .tx{font-size:21px;color:#3d070d;-webkit-text-stroke:5.5px #3d070d}
  .bt-call.pinch .tx:after{background-image:linear-gradient(#ffece6 12%,#ff7a6b 42%,#cf1726 66%,#ff5247 88%)}
  .bt-call.pinch .glow{inset:-16px -22px;background:radial-gradient(closest-side,rgba(235,38,54,.8),rgba(175,14,28,.28) 54%,rgba(160,10,20,0))}
  .bt-call.pinch .flare{left:-16px;right:-16px;background:radial-gradient(closest-side,rgba(255,190,180,.82),rgba(235,38,54,.28) 55%,rgba(230,38,54,0))}
  .bt-call.pinch .sp{background:radial-gradient(#ffece6 28%,#ff505d 72%);filter:drop-shadow(0 0 4px rgba(255,60,75,.95))}
  @keyframes bt-call-in{0%{transform:scale(1.9);opacity:0}16%{transform:scale(1.7);opacity:1}44%{transform:scale(.88);opacity:1}66%{transform:scale(1.1);opacity:1}84%{transform:scale(.98);opacity:1}100%{transform:scale(1);opacity:1}}
  @keyframes bt-call-glow{0%,100%{opacity:.52;transform:scale(.94)}50%{opacity:1;transform:scale(1.08)}}
  @keyframes bt-call-sp{0%,100%{opacity:.55;transform:scale(.75) rotate(0deg)}50%{opacity:1;transform:scale(1.18) rotate(20deg)}}
  .bt-pinch{position:fixed;inset:0;z-index:8;pointer-events:none;box-shadow:inset 0 0 34px 9px #e0232f;animation:rino-pinch2 1.8s ease-in-out infinite}
  .bt-dmg{position:absolute;right:24px;top:calc(var(--top) + 162px);z-index:6;font-size:54px;line-height:1;color:#fff;-webkit-text-stroke:8px #b51f2d;paint-order:stroke fill;transform:rotate(-7deg);animation:bt-dmg .4s cubic-bezier(.2,1.6,.4,1) .58s both}
  .bt-boss.mid ~ .bt-dmg{top:auto;right:20px;bottom:130px;font-size:48px;-webkit-text-stroke-width:6.5px}
  .bt-ok{position:absolute;left:0;right:0;bottom:12px;padding-left:142px;text-align:center;z-index:6;font-size:34px;line-height:1.1;color:#b9f3d3;-webkit-text-stroke:7px #1f4a38;paint-order:stroke fill;animation:bt-dmg .4s cubic-bezier(.2,1.6,.4,1) .75s both}
  @media (max-height:825px), (display-mode:standalone) and (max-height:880px){
    .bt-boss.mid ~ .bt-dmg{right:16px;bottom:118px;font-size:44px;-webkit-text-stroke-width:6px}
  }
  .bt-me{position:absolute;left:12px;bottom:12px;width:150px;height:66px;padding:8px 13px 0;box-sizing:border-box;background:url(${UI("plate")}) center/100% 100%;z-index:4;text-shadow:0 1px 2px rgba(0,0,0,.8);font-size:12px}
  .bt-me{transition:bottom .25s ease}.bt-me.up{bottom:46px}
  .bt-me.small{height:46px;width:134px;padding-top:7px}
  .bt-row{display:flex;justify-content:space-between;white-space:nowrap}
  .bt-me-bar{height:10px;border-radius:99px;background:#24150d;box-shadow:inset 0 2px 3px rgba(0,0,0,.8),0 1px 0 rgba(255,255,255,.18);overflow:hidden;margin-top:2px}
  .bt-mp{display:flex;align-items:center;gap:5px;margin-top:3px}
  .bt-mp i{width:14px;height:14px;border-radius:50%;background:#24150d;box-shadow:inset 0 1px 3px #000,0 1px 0 rgba(255,255,255,.2)}
  .bt-mp i.on{background:radial-gradient(circle at 35% 30%,#fff0b0,#f0a020 45%,#a85a08);box-shadow:0 0 6px rgba(255,180,60,.7)}
  .bt-desk{position:relative;z-index:5;flex:0 0 auto}
  .bt-shelf{position:relative;height:84px;margin-top:-2px;background:url(${UI("desk_shelf")}) center/100% 100%;display:flex;justify-content:center;align-items:flex-end}
  .bt-body{background:url(${UI("desk_body")}) center/100% 100%;padding:7px 20px calc(var(--bot) + 8px);min-height:calc(265px + var(--bot));box-sizing:border-box}
  .bt-cards{position:absolute;left:14px;right:14px;bottom:12px;display:flex;gap:5px;max-width:420px;margin:0 auto}
  .bt-card{flex:1;height:112px;background:url(${UI("card")}) center/100% 100%;padding:12px 0 10px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;filter:drop-shadow(0 4px 4px rgba(0,0,0,.5))}
  .bt-card img{height:44px;max-width:60px;object-fit:contain;margin-bottom:auto;margin-top:2px}
  .bt-card .nm{font-size:12px;line-height:1.25;white-space:nowrap;letter-spacing:-.6px}
  .bt-card .mp{font-size:12px;line-height:1.3;color:#8a4a2c}
  .bt-card.dim{filter:brightness(.62) saturate(.7) drop-shadow(0 4px 4px rgba(0,0,0,.5))}
  .bt-card.locked{background-image:url(${UI("card_locked")})}
  .bt-card.locked .nm{color:#d9c9a4;text-shadow:0 1px 2px #000}.bt-card.locked .mp{color:#d9c9a4;text-shadow:0 1px 2px #000}
  .bt-card.sel{transform:translateY(-9px)}
  .bt-pop{position:absolute;left:14px;right:14px;bottom:134px;z-index:7;border-style:solid;border-width:16px 18px;border-image:url(${UI("card")}) 78 78 78 78 fill stretch;color:#4d3322;display:flex;align-items:center;gap:8px;font-size:15px;line-height:1.45;filter:drop-shadow(0 6px 10px rgba(0,0,0,.6));animation:rino-pop .18s ease}
  .bt-pop b{font-size:17px}.bt-pop small{color:#8a4a2c;font-size:13px}
  .bt-board{background:url(${UI("board")}) center/100% 100%;min-height:100px;margin:0 -8px 8px;padding:14px 34px;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#f4e6c8;font-weight:900;text-shadow:0 2px 3px rgba(0,0,0,.7)}
  .bt-board.tall{background-image:url(${UI("board_tall")});padding:24px 34px 22px}.bt-board svg{width:auto!important;height:136px!important;max-width:100%}
  .bt-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px 8px}
  .bt-ans{height:68px;background:url(${UI("button")}) center/100% 100%;padding:0 12px 2px;font-size:22px;text-shadow:0 1px 0 rgba(255,255,255,.55)}
  .bt-ans.ok{background-image:url(${UI("button_ok")});color:#173d2c}
  .bt-ans.ng{background-image:url(${UI("button_ng")});color:#4a1016}
  .bt-ans.off{filter:brightness(.5) saturate(.6)}
  .bt-gold{height:62px;background:url(${UI("button_gold")}) center/100% 100%;font-size:20px;padding:0 0 2px;text-shadow:0 1px 0 rgba(255,255,255,.5)}
  .bt-next{position:absolute;left:24px;right:24px;bottom:14px;height:72px;font-size:23px}
  .rino-btn.bt-ans:active,.rino-btn.bt-gold:active{transform:translateY(3px) scale(.985);filter:brightness(.92)}
  .bt-tile{height:46px;min-width:62px;padding:0 15px 1px;background:url(${UI("button")}) center/100% 100%;display:inline-flex;align-items:center;justify-content:center;font-size:18px;color:#4d3322}
  .bt-tray{min-height:58px;border-radius:12px;background:rgba(20,10,5,.55);box-shadow:inset 0 3px 7px rgba(0,0,0,.7),0 1px 0 rgba(255,255,255,.12);display:flex;flex-wrap:wrap;gap:5px;align-items:center;justify-content:center;padding:6px 8px;margin-bottom:8px}
  .bt-tiles{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-bottom:8px}
  .bt-note{font-size:13px;color:#e2cfa8}
  .bt-input{flex:1;min-width:0;border:none;outline:none;border-radius:12px;background:rgba(20,10,5,.6);box-shadow:inset 0 3px 7px rgba(0,0,0,.75),0 1px 0 rgba(255,255,255,.14);color:#f4e6c8;font-family:inherit;font-weight:900;font-size:26px;text-align:center;opacity:1}
  .bt-input.ok{background:#1f5a42;color:#d4ffe9;-webkit-text-fill-color:#d4ffe9}.bt-input.ng{background:#6b1f24;color:#ffd9d6;-webkit-text-fill-color:#ffd9d6}
  .bt-board.low{min-height:84px;margin-bottom:5px}
  .bt-input::placeholder{color:#b89f7a;font-size:17px}
  .bt-class{flex:0 0 auto;height:calc(var(--top) + 206px)}
  .bt-class .bt-bg{bottom:-420px}
  .bt-sensei{position:absolute;left:4px;bottom:-14px;width:176px;height:176px;object-fit:contain;object-position:50% 100%;z-index:2;filter:drop-shadow(0 4px 8px rgba(0,0,0,.6));animation:rino-pop .3s ease}
  .bt-say{position:absolute;left:180px;right:16px;bottom:78px;z-index:3;background:#f1e2bf;color:#4d3322;border-radius:16px;padding:9px 14px 11px;font-size:18px;line-height:1.4;box-shadow:inset 0 -4px 0 rgba(120,80,40,.25),0 4px 10px rgba(0,0,0,.5);animation:rino-pop .3s ease .08s both}
  .bt-say{white-space:pre-line}.bt-say small{display:block;font-size:13px;color:#8a4a2c}
  .bt-say:before{content:"";position:absolute;left:-11px;top:34px;border:8px solid transparent;border-right:12px solid #f1e2bf;border-left:0}
  .bt-class .bt-me.small{left:180px;bottom:16px;width:158px;height:50px;padding:8px 14px 0;font-size:13px}
  .bt-lesson{flex:1 0 auto;display:flex;flex-direction:column}
  .bt-plank{height:18px;margin-top:-2px;background:url(${UI("desk_shelf")}) center bottom/100% 84px}
  .bt-lesson .bt-body{flex:1;display:flex;flex-direction:column;padding-top:6px}
  .bt-lesson .bt-paper{flex:1 0 auto;animation:rino-pop .3s ease}
  .bt-lost{text-align:center;font-size:19px!important}.bt-lost small{display:block;font-size:14px;color:#8a4a2c}
  .bt-buddy{height:170px;margin:4px auto 8px}.bt-buddy img{height:100%}.bt-buddy.sp{width:219px;position:relative;left:20px}
  .bt-foot-space{height:128px}.bt-foot-space.one{height:70px}
  .bt-line{height:2px;margin:10px 0;border-radius:2px;background:rgba(120,80,40,.22)}
  .bt-paper{border-style:solid;border-width:22px 24px;border-image:url(${UI("card")}) 78 78 78 78 fill stretch;color:#4d3322;margin:0 -8px;font-size:15px}
  .bt-paper-q{font-size:24px;font-weight:900;line-height:1.5;text-align:center}
  .bt-paper-a{display:flex;align-items:center;justify-content:center;gap:9px;margin-top:4px}.bt-paper-a span{font-size:13px;background:#1f7a53;color:#fff;border-radius:6px;padding:1px 8px}.bt-paper-a em{font-style:normal;color:#1f7a53;font-size:27px;font-weight:900;line-height:1.3}.bt-paper-q em{font-style:normal;color:#1f7a53;font-size:26px}
  .bt-paper-sub{font-size:14px;color:#8a4a2c;text-align:center;margin-top:3px}
  .bt-explain{font-weight:800;line-height:1.75;white-space:pre-wrap;font-size:16px}
  .bt-fixed{position:fixed;left:0;right:0;bottom:0;z-index:7;padding:16px 20px calc(var(--bot) + 8px);background:linear-gradient(rgba(34,20,12,0),#22140c 26%)}
  @keyframes bt-breathe{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
  @keyframes bt-cast{0%{transform:translateX(0) rotate(0)}35%{transform:translateX(16px) rotate(8deg)}100%{transform:none}}
  @keyframes bt-hit{0%,100%{filter:none;transform:none}8%,18%{filter:brightness(2.6);transform:translateX(10px) scale(1.08,.9)}45%{filter:none;transform:translateX(16px) scale(.94,1.05)}72%{transform:translateX(-6px) scale(1.03,.97)}}
  .bt-shot{position:absolute;left:140px;bottom:176px;width:30px;height:30px;z-index:6;opacity:0;background:radial-gradient(#fff,#ffe58a 40%,rgba(255,200,60,0) 72%);clip-path:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%);filter:drop-shadow(0 0 8px #ffd56b);animation:bt-shot .2s ease-in .37s}
  .bt-spark{position:absolute;left:45%;top:48%;width:11px;height:11px;border-radius:3px;opacity:0;z-index:5;animation:bt-spark .55s ease-out .57s}
  .bt-bubble{position:absolute;inset:-12% -10%;border-radius:50%;z-index:3;background:radial-gradient(rgba(143,211,214,0) 55%,rgba(143,211,214,.45) 70%,rgba(200,245,245,.75) 71%,rgba(143,211,214,0) 73%);animation:bt-breathe 2s ease-in-out infinite}
  .bt-stage.shake{animation:bt-shake .4s ease .42s}
  .bt-bubble.pop{animation:bt-pop .5s ease .42s both}
  @keyframes bt-pop{0%{transform:scale(1);opacity:1;filter:none}30%{transform:scale(1.18);opacity:1;filter:brightness(1.8)}100%{transform:scale(1.5);opacity:0}}
  @keyframes bt-flashhit{0%,100%{filter:none}15%,45%{filter:brightness(2.4)}}
  .bt-card{transition:transform .18s ease}
  .bt-next{animation:bt-rise .35s cubic-bezier(.2,1.4,.4,1) .85s both}
  @keyframes bt-flicker{0%,100%{opacity:.65;transform:scale(1)}22%{opacity:1;transform:scale(1.06)}47%{opacity:.55;transform:scale(.96)}71%{opacity:.9;transform:scale(1.03)}}
  @keyframes bt-shot{0%{opacity:1;transform:translate(0,0) scale(.5) rotate(0)}100%{opacity:1;transform:translate(112px,8px) scale(1.5) rotate(300deg)}}
  @keyframes bt-spark{0%{opacity:1;transform:rotate(var(--a)) translateX(10px) scale(1.2)}100%{opacity:0;transform:rotate(var(--a)) translateX(var(--d)) scale(.3)}}
  @keyframes bt-lunge{0%{transform:none}30%{transform:translateX(-46px) scale(1.12)}100%{transform:none}}
  @keyframes bt-boss-idle{0%,100%{transform:rotate(-1.4deg) scale(1,1)}25%{transform:rotate(0deg) scale(1.018,.984)}50%{transform:rotate(1.4deg) scale(1,1)}75%{transform:rotate(0deg) scale(.99,1.016)}}
  @keyframes bt-boss-atk{0%,100%{transform:none}20%{transform:translateX(5%) rotate(3deg) scale(1.03,.95)}38%{transform:translateX(-34%) rotate(-5deg) scale(1.07,.96)}52%{transform:translateX(-29%) rotate(-4deg) scale(1.04,.98)}82%{transform:translateX(2.5%) rotate(1.5deg)}}
  @keyframes bt-boss-hurt{0%,100%{transform:none}15%{transform:translateX(5.5%) rotate(3.5deg) scale(1.03,.96)}32%{transform:translateX(-4.5%) rotate(-3deg) scale(1.02,.98)}50%{transform:translateX(3.5%) rotate(2.5deg)}68%{transform:translateX(-2.5%) rotate(-1.5deg)}84%{transform:translateX(1.5%) rotate(.8deg)}}
  @keyframes bt-shake{0%,100%{transform:none}20%{transform:translateX(-7px)}45%{transform:translateX(6px)}70%{transform:translateX(-3px)}}
  @keyframes bt-rise{0%{transform:translateY(60px);opacity:0}100%{transform:none;opacity:1}}
  @keyframes bt-dmg{0%{transform:scale(.2);opacity:0}100%{opacity:1}}
  @keyframes rino-pinch2{0%,100%{opacity:.6}50%{opacity:1}}
  `}</style>;
}

/* iPhoneの丸ゴシックは細い字しかないので、太い丸ゴシックを読み込む（読めないときは今までの字で出る） */
function loadBattleFont() {
  if (document.getElementById("bt-font")) return;
  const l = document.createElement("link");
  l.id = "bt-font"; l.rel = "stylesheet";
  l.href = "https://fonts.googleapis.com/css2?family=M+PLUS+Rounded+1c:wght@800&display=swap";
  document.head.appendChild(l);
}

/* 教科をえらぶ画面や試練の間で先に読み込んでおく（バトルに入ったとき、ボスやUIがおくれて出ないように）。
   boss=false のときは共通UIとあいぼうだけを読み、ダーク・ナンバーの動く画像は読まない（社会など専用ボス絵がある教科向け） */
let battleBasePreloaded = null; // 共通UI＋あいぼうを読んだ charId
let darkBossPreloaded = false;  // ダーク・ナンバーの動きを読んだか
function preloadBattle(charId, { boss = true } = {}) {
  loadBattleFont();
  const needBase = battleBasePreloaded !== charId;
  const needBoss = boss && !darkBossPreloaded;
  if (!needBase && !needBoss) return;
  const sets = [];
  if (needBase) { battleBasePreloaded = charId; if (HERO_SPRITES[charId]) sets.push(HERO_SPRITES[charId]); }
  if (needBoss) { darkBossPreloaded = true; sets.push(BOSS_SPRITES.darknumber); }
  const first = [...sets.map(s => s.poster)];
  if (needBase) first.push("background", "desk_shelf", "desk_body", "boss_plate", "board", "button", "button_gold", "card", "card_locked", "plate", "spell_hint", "spell_erase2", "spell_shield", "spell_crit");
  const wait = first.map(n => new Promise(r => { const im = new Image(); im.onload = im.onerror = r; im.src = UI(n); }));
  Promise.all(wait).then(() => {
    sets.forEach(s => loadSheet(s.idle.src));
    if (needBase) ["button_ok", "button_ng", "board_tall"].forEach(n => { new Image().src = UI(n); });
    sets.forEach(s => ["attack", "hurt"].forEach(k => { if (s[k]) loadSheet(s[k].src); }));
  });
}
