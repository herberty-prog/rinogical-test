/* ---------- バトル ---------- */

/* 問題文の中の「答える対象の言葉」だけを目立たせる表示部品。
   ・mark を持つのは今のところ国語だけ。数学・英語・理科は mark が無いので、
     下の if で全文をそのまま返す＝表示はこれまでとまったく同じになる。
   ・mark が文中に見つからないときも全文表示に戻す。文章が欠けることは起きない。 */
function MarkedText({ text, mark }) {
  const i = mark ? String(text).indexOf(mark) : -1;
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <span style={{ color: C.gold, borderBottom: `3px solid ${C.gold}`, padding: "0 2px" }}>{mark}</span>
      {text.slice(i + mark.length)}
    </>
  );
}

/* 同じ問題が続けて出ないように、教科・単元ごとに最近出た問題の目印を覚えておく（フェーズ4）。
   アプリを開いている間はバトルをまたいで覚えている。 */
const RECENT_PROBLEMS = {};
const RECENT_N = 6;      // 直近この数の問題とは重ならないようにする（2026-11-21に4→6。漢字10問の部屋で同じ字が近くに出たため）
const RECENT_TRIES = 12; // 引き直す回数の上限（問題数が少ない単元でも止まらないように）

function Battle({ char, player, setPlayer, subjectKey, unitKey, prog, nickname, onWin, onHome }) {
  // 数学のときは単元（正負の数 / 文字式 …）の設定 U を読む。英語のときは U=null。
  const U = subjectKey === "math" ? (MATH_UNITS[unitKey] || MATH_UNITS.seifu) : null;
  // 数学以外は、教科ごとの単元の表（39_subject_units.jsx）から今の部屋の設定 KU を読む
  const R = !U ? SUBJECT_ROOMS[subjectKey] : null;
  const KU = R ? (R.units[unitKey] || R.units[R.keys[0]]) : null;
  const meta = U
    ? { ...SUBJECT_META.math, bossName: U.bossName, bossImg: U.bossImg, tokens: U.tokens, explain: U.explain }
    : KU
    ? { ...SUBJECT_META[subjectKey], bossName: KU.bossName, bossImg: KU.bossImg, tokens: KU.tokens, explain: KU.explain }
    : (SUBJECT_META[subjectKey] || SUBJECT_META.math);
  const [bossHP, setBossHP] = useState(BOSS_HP);
  const [hp, setHp] = useState(PLAYER_HP);
  const [combo, setCombo] = useState(0); // 連続正解の数
  // MPと魔法（ルールは 73_battle_rules.jsx）
  const [spellLv] = useState(() => topLevel(player.subjects)); // バトル開始時の最高レベル。途中で上がった分は次のバトルから
  const [startLv] = useState(() => prog.level);               // バトル開始時のこの教科のレベル（勝利画面のお祝い用）
  const gained = useRef({ coins: 0, xp: 0, misses: 0 });      // このバトルでもらったコイン・XP・まちがえた回数
  const [mp, setMp] = useState(0);
  const [dmg, setDmg] = useState(0);             // 直前にあたえたダメージ（画面に出す数字）
  const [strike, setStrike] = useState(false);   // まちがえた直後、ボスが襲ってくる間（終わったら解説に切りかわる）
  const [used, setUsed] = useState({});          // 魔法ごとの使った回数
  const [shield, setShield] = useState(false);
  const [crit, setCrit] = useState(false);
  const [helped, setHelped] = useState(false);   // この問題でヒントかふたつ消すを使ったか
  const [erased, setErased] = useState([]);      // この問題で消した選択肢
  const [hintText, setHintText] = useState("");
  const [guarded, setGuarded] = useState(false); // この問題で盾がまもったか
  const [problem, setProblem] = useState(null);
  const [choices, setChoices] = useState([]);
  const [mood, setMood] = useState("idle");
  const [bossHit, setBossHit] = useState(false);
  const [phase, setPhase] = useState("loading"); // loading | answer | result
  const [picked, setPicked] = useState(null);
  const [mode, setMode] = useState("choice");   // "choice" | "input" | "arrange"
  const [inputVal, setInputVal] = useState("");
  const [built, setBuilt] = useState([]);        // 並べ替え：選んだ札の並び
  const [explain, setExplain] = useState("");
  const [explaining, setExplaining] = useState(false);
  const convo = useRef([]);
  const winTimer = useRef(null);
  const strikeTimer = useRef(null);
  useEffect(() => () => { clearTimeout(winTimer.current); clearTimeout(strikeTimer.current); }, []); // とどめの演出中に画面を出たら、勝利画面へ飛ばさない

  function nextProblem() {
    setPhase("loading"); setPicked(null); setExplain(""); setMood("idle"); setBuilt([]);
    setHelped(false); setErased([]); setHintText(""); setGuarded(false);
    const lv = prog.level;
    const rkey = subjectKey + "/" + (U || KU ? unitKey : "");
    const recent = RECENT_PROBLEMS[rkey] || (RECENT_PROBLEMS[rkey] = []);
    let p;
    for (let i = 0; i < RECENT_TRIES; i++) {
      p = makeProblem(lv);
      if (!recent.includes(p.rid || `${p.q}|${p.a}`)) break;
    }
    // それでも直前とまったく同じなら、もう少しだけ引き直す（「立て続けに同じ問題」だけは必ず避ける）
    for (let i = 0; i < 20 && recent[0] === (p.rid || `${p.q}|${p.a}`); i++) p = makeProblem(lv);
    recent.unshift(p.rid || `${p.q}|${p.a}`); // rid（同じ問題の目印）があればそれで覚える
    recent.length = Math.min(recent.length, RECENT_N);
    const ch = p.choices || (p.type === "number" ? makeChoices(p.a) : []);
    setProblem(p); setChoices(ch);
    setMode(p.ui || "choice"); setInputVal("");
    setPhase("answer");
  }

  /* 1問つくる（教科・単元・レベルで出し分け） */
  function makeProblem(lv) {
    let p;
    if (KU) {
      p = KU.gen(lv);
    } else {
      const roll = Math.random();
      try {
        if (U.genOyou && lv >= 5 && roll < 0.5) p = U.genOyou(lv);
        else if (lv >= 3 && roll < 0.7) p = U.genStd ? U.genStd(lv) : genFromPool(U.pool); // 標準：型＋ランダムな数
        else p = U.genKihon(lv);
      } catch { p = genFromPool(U.pool); }
      // フェーズ5の単元（比例・データ・図形）は type / ui / choices を問題側で持つことがある
      p.type = p.type || "number";
      p.ui = p.ui || (p.type === "number" ? pickAnswerMode(lv, p.a) : "choice");
    }
    return p;
  }
  useEffect(() => { nextProblem(); /* eslint-disable-next-line */ }, []);

  async function fetchExplain(extra) {
    setExplaining(true);
    try {
      if (convo.current.length === 0) {
        const why = problem.kind === "応用" && problem.why ? `　考え方：${problem.why}（説明は必ずこの考え方に合わせる）` : "";
        convo.current = [{ role: "user", content: `問題：${problem.q || problem.a}　正解：${problem.a}${why}。生徒が間違えました。まずは2〜3行だけ。やさしい励ましと、答えにつながる小さなヒントを1つだけ伝えて。くわしい手順はまだ書かないで。` }];
      } else if (extra) {
        convo.current.push({ role: "user", content: extra });
      }
      const txt = await callClaude(convo.current, meta.explain);
      convo.current.push({ role: "assistant", content: txt });
      setExplain(txt);
    } catch {
      if (problem.kind === "応用" && problem.why) {
        setExplain(["ナイスチャレンジ！👏 いっしょに見直そう。", `・${problem.why}`, `・答えは ${problem.a} になるよ。`, "もう一回いける！🌟"].join("\n"));
      } else {
        setExplain(KU ? KU.localExplain(problem) : (U ? U.localExplain(problem) : localExplain(problem)));
      }
    } finally { setExplaining(false); }
  }

  function answer(val) {
    if (phase !== "answer") return;
    setPicked(val);
    const correct = sameAns(val, problem);
    setPhase("result");
    if (correct) {
      setMood("happy");
      setBossHit(true); setTimeout(() => setBossHit(false), 1200);
      const nc = combo + 1; setCombo(nc);
      const d = hitDamage(nc, crit); setDmg(d);
      const nb = Math.max(0, bossHP - d); setBossHP(nb);
      setCrit(false);
      setMp(m => Math.min(MP_MAX, m + 1));
      gained.current.coins += COIN_PER_HIT;
      gained.current.xp += XP_PER_HIT;
      setPlayer(pl => {
        const cur = (pl.subjects && pl.subjects[subjectKey]) || { level: 1, xp: 0 };
        const nextCur = addXp(cur, XP_PER_HIT);
        const rid = roomId(subjectKey, unitKey);
        const nextRoom = applyRoomAnswer(pl.rooms && pl.rooms[rid], true);
        return { ...pl, coins: pl.coins + COIN_PER_HIT, subjects: { ...pl.subjects, [subjectKey]: nextCur }, rooms: { ...(pl.rooms || {}), [rid]: nextRoom } };
      });
      if (nb <= 0) {
        const winDay = localDateStr(); // 日付は勝った時点で決める（端末の現地日付）
        winTimer.current = setTimeout(() => onWin({
          topLv0: spellLv, lv0: startLv, coins: gained.current.coins, xp: gained.current.xp,
          misses: gained.current.misses, day: winDay,
        }), 2500);
      } // とどめの演出が終わってから
    } else {
      gained.current.misses += 1;
      setPlayer(pl => {
        const rid = roomId(subjectKey, unitKey);
        const nextRoom = applyRoomAnswer(pl.rooms && pl.rooms[rid], false);
        return { ...pl, rooms: { ...(pl.rooms || {}), [rid]: nextRoom } };
      });
      setMood("sad");
      setStrike(true); strikeTimer.current = setTimeout(() => setStrike(false), 1250);
      if (shield) { setShield(false); setGuarded(true); } // 盾：ダメージ0、コンボも切れない
      else { setCombo(0); setHp(h => Math.max(0, h - TAKE_DMG)); }
      convo.current = [];
      if (shield || hp > TAKE_DMG) fetchExplain(); // 負けたときは解説パネルを出さないので呼ばない
    }
  }

  function castSpell(s) {
    if (phase !== "answer" || !canCast(s, { level: spellLv, mp, used, helped, mode, shield, crit })) return;
    setMp(m => m - s.mp);
    setUsed(u => ({ ...u, [s.id]: (u[s.id] || 0) + 1 }));
    if (s.id === "shield") { setShield(true); return; }
    if (s.id === "crit") { setCrit(true); return; }
    setHelped(true);
    if (mode === "choice") setErased(pickWrong(choices, problem, s.id === "erase2" ? 2 : 1));
    else if (mode === "arrange") setHintText(t("hintTile", firstTile(problem)));
    else if (problem.type === "number") setMode("choice"); // 数字の入力は4択に変わるだけ（不正解は消さない）
    else setHintText(t("hintLetter", String(problem.a)[0]));
  }

  function submitInput() {
    if (phase !== "answer") return;
    if (document.activeElement) document.activeElement.blur(); // キーボードを閉じる
    setTimeout(() => window.scrollTo(0, 0), 60);               // キーボードでずれた画面を元にもどす
    if (problem.type === "number") {
      const v = parseInput(inputVal);
      if (v === null) return; // 空や記号だけのときは何もしない
      answer(v);
    } else {
      const s = inputVal.trim();
      if (s === "") return;
      answer(s);
    }
  }
  // 数字の入力：マイナスを先に押すと、カーソルが前に残って「15-」になることがある。マイナスはいつも先頭にそろえる
  function typeNumber(v) {
    const digits = v.replace(/[-ー－−—‐]/g, "");
    setInputVal((digits.length < v.length ? "-" : "") + digits);
  }
  function toggleSign() {
    setInputVal(s => (s.startsWith("-") ? s.slice(1) : "-" + s));
  }
  // 並べ替え：札をタップで追加／取り消し
  function pickTile(i) {
    if (phase !== "answer") return;
    if (built.includes(i)) return;
    setBuilt(b => [...b, i]);
  }
  function undoTile() {
    if (phase !== "answer") return;
    setBuilt(b => b.slice(0, -1));
  }
  function submitArrange() {
    if (phase !== "answer" || built.length === 0) return;
    const sentence = built.map(i => problem.tiles[i]).join(" ");
    answer(sentence);
  }

  const right = phase === "result" && sameAns(picked, problem), wrong = phase === "result" && !right;
  const dead = hp <= 0;
  const pinch = isPinch(hp, shield), chance = isChance(bossHP, combo, crit), defeated = bossHP <= 0;
  const sprite = char && HERO_SPRITES[char.id]; // 動きの素材があるキャラだけ、コマ送りで動かす
  const heroSrc = assetUrl(char?.img);
  // 勝ち負けが近づいたら、その動きの画像を先に読んでおく
  useEffect(() => {
    if (sprite && sprite.win && bossHP <= BOSS_HP / 2) loadNext(sprite, "win");
    if (sprite && sprite.lose && hp <= PLAYER_HP / 2) loadSheet(sprite.lose.src);
  }, [bossHP, hp]);
  const isNum = problem && problem.type === "number" && !problem.text;
  const mid = !!(problem && (problem.fig || mode === "arrange")) && !(wrong && !strike) && !dead; // 図つき・ならべかえは縦に長いので、舞台を少し低くする
  const deadView = dead && !strike;
  const small = wrong && !dead && !strike;           // まちがいのときは、舞台を低くして解説に場所をゆずる
  const spellState = { level: spellLv, mp, used, helped, mode, shield, crit };

  const lesson = small || deadView; // 解説と負けたときは、先生が大きく出る「見直しの場面」に切りかえる
  const qLen = problem ? String(problem.q).length : 0;
  const qSize = mode === "arrange" ? 18 : isNum ? (qLen > 19 ? 22 : qLen > 13 ? 26 : 34) : qLen > 34 ? 17 : 20;

  if (lesson) return (
    <div className="bt-root">
      <BattleCss />
      <div className="bt-stage bt-class">
        <div className="bt-bg"><img src={UI("background")} alt="" /><i style={{ left: "17%", top: "34.5%" }} /><i style={{ left: "41%", top: "40%", animationDelay: "-.7s" }} /></div>
        <div className="bt-top">
          <button className="rino-btn bt-back" onClick={onHome}>{t("btBack")}</button>
          <span className="bt-coin">Lv.{prog.level}<Coins size={15} color="#ffd56b" />{player.coins}</span>
        </div>
        <img className="bt-sensei" src={meta.teacherImg} alt="" />
        <div className="bt-say"><small>{meta.teacher}</small>{deadView ? t("btLose") : guarded ? t("btWrongShield") : t("btWrong")}</div>
        <div className="bt-me small">
          <div className="bt-row"><span>{t("btHpOf", nickname)}</span><span>{hp}/{PLAYER_HP}</span></div>
          <div className="bt-me-bar"><Gauge pct={hp / PLAYER_HP} color={hp <= TAKE_DMG ? "#e5404a" : "#5fb65a"} /></div>
        </div>
      </div>
      <div className="bt-desk bt-lesson">
        <div className="bt-plank" />
        <div className="bt-body">
          <ExplainPanel problem={problem} isNum={isNum} picked={picked} explain={explain} explaining={explaining} teacher={meta.teacher}
            buddy={sprite ? <Sprite set={sprite} act={sprite.lose ? "lose" : "idle"} /> : <img src={heroSrc} alt="" />}
            lost={deadView ? (bossHP < BOSS_HP ? t("loseKeep") : "") : null}
            onWhy={() => fetchExplain("「なんで？」と聞かれました。なぜその答えになるのか、考え方のステップを順番に、わかりやすく説明して。")}
            onEasier={() => fetchExplain(KU ? KU.easier
                : "「もっとかんたんに」と言われました。これまでとは別の、身近なたとえ（温度計・数直線・おこづかいの貸し借りなど）を1つだけ使って、いちばんやさしく説明して。同じ説明のくり返しは避けて。")}
            onNext={() => { if (deadView) setHp(PLAYER_HP); nextProblem(); }} />
        </div>
      </div>
    </div>
  );

  return (
    <div className="bt-root">
      <BattleCss />
      {/* ---- 舞台 ---- */}
      <div className={"bt-stage" + (mid ? " mid" : "") + (strike ? " shake" : "")} style={mid ? { minHeight: "calc(var(--top) + 312px)" } : undefined}>
        <div className="bt-bg"><img src={UI("background")} alt="" /><i style={{ left: "17%", top: "34.5%" }} /><i style={{ left: "41%", top: "40%", animationDelay: "-.7s" }} /><i style={{ left: "93%", top: "50.5%", animationDelay: "-1.3s" }} /></div>
        <div className="bt-top">
          <button className="rino-btn bt-back" onClick={onHome}>{t("btBack")}</button>
          <span className="bt-coin">Lv.{prog.level}<Coins size={15} color="#ffd56b" />{player.coins}</span>
        </div>
        <div className="bt-boss-plate">
          <div className="bt-boss-name" style={{ fontSize: meta.bossName.length > 10 ? 15 : meta.bossName.length > 8 ? 18 : 21 }}>{meta.bossName}</div>
          <div className="bt-boss-hp"><span>{t("bossHP")}</span><span>{bossHP}/{BOSS_HP}</span></div>
          <div className="bt-boss-bar"><Gauge pct={bossHP / BOSS_HP} color="#c8415a" delay=".56s" /></div>
        </div>
        {(() => { const f = !mid && (BOSS_FIT[meta.bossImg || "darknumber"] || BOSS_FIT.darknumber); return (
        <div className={"bt-boss" + (mid ? " mid" : "")} style={f ? { "--bs": f[0], "--br": f[1] + "px" } : undefined}>
          <div className="bt-shadow" />
          {chance && !defeated && <div className="bt-aura" />}
          <div className="bt-boss-in" style={{ animation: defeated ? "bt-flashhit .3s ease .55s, rino-defeat 1.2s ease .75s both" : bossHit ? "bt-flashhit .3s ease .55s" : undefined }}>
            {meta.bossImg
              ? <BossImg name={meta.bossImg} act={strike ? "attack" : right ? "hurt" : "idle"} />
              : <Sprite set={BOSS_SPRITES.darknumber} act={strike ? "attack" : right ? "hurt" : "idle"} delay={right ? 550 : 0} />}
          </div>
          {right && Array.from({ length: 10 }, (_, i) => <i key={"s" + i} className="bt-spark" style={{ "--a": `${i * 36 + 10}deg`, "--d": `${70 + (i % 3) * 26}px`, background: ["#ffd56b", "#fff", "#b9f3d3"][i % 3] }} />)}
        </div>); })()}
        {right && <div className="bt-shot" />}
        <div className={"bt-hero" + (sprite ? " sp" : "") + (mid ? " mid" : "")}>
          <div className="bt-shadow" />
          {(shield || (guarded && strike)) && <div className={"bt-bubble" + (strike ? " pop" : "")} />}
          {crit && <div className="bt-aura" />}
          {sprite ? <Sprite set={sprite} act={right ? "attack" : strike && !guarded && sprite.hurt ? "hurt" : "idle"} delay={strike ? 420 : 0} />
            : <img src={heroSrc} alt="" style={{ filter: crit ? "drop-shadow(0 0 9px #ffd56b)" : undefined, animation: right ? "bt-cast .5s ease" : wrong ? "rino-sad .7s ease" : "bt-breathe 3s ease-in-out infinite" }} />}
        </div>
        {subjectKey === "math" && !mid && combo < 2 && meta.tokens.filter(n => n.length < 3).slice(0, 2).map((n, i) => <span key={i} className={"bt-token t" + i}>{n}</span>)}
        {combo >= 2 && !mid && <Combo key={combo} n={combo} />}
        {chance && phase === "answer" && <BattleFlag kind="chance" text={t("chanceLabel")} mid={mid} />}
        {pinch && phase === "answer" && <BattleFlag kind="pinch" text={t("pinchLabel")} mid={mid} />}
        {guarded && <div className="bt-flag aqua" style={{ left: 20, top: "calc(var(--top) + 152px)", animation: "bt-dmg .3s ease .42s both" }}>{t("btShield")}</div>}
        {right && <div className="bt-dmg">{dmg}</div>}
        {right && <div className="bt-ok">{t("btRight")}</div>}
        <div className={"bt-me" + (!right ? " up" : "")}>
          <div className="bt-row"><span>{t("btHpOf", nickname)}</span><span>{hp}/{PLAYER_HP}</span></div>
          <div className="bt-me-bar"><Gauge pct={hp / PLAYER_HP} color={hp <= TAKE_DMG ? "#e5404a" : "#5fb65a"} delay={strike ? ".42s" : "0s"} /></div>
          <div className="bt-mp">MP{Array.from({ length: MP_MAX }, (_, i) => <i key={i} className={i < mp ? "on" : ""} />)}</div>
        </div>
      </div>
      {pinch && !defeated && !wrong && <div aria-hidden="true" className="bt-pinch" />}
      {defeated && <div aria-hidden="true" style={{ position: "fixed", inset: 0, zIndex: 9, pointerEvents: "none", background: "#fff8e0", opacity: 0, animation: "rino-flash .9s ease .56s" }} />}

      {/* ---- 木の台 ---- */}
      <div className="bt-desk">
        <div className="bt-shelf">
          {right ? (
            defeated ? null : <button className="rino-btn bt-gold bt-next" onClick={nextProblem}>{t("btNext")}</button>
          ) : (
            <SpellCards state={spellState} ready={phase === "answer"} onCast={castSpell} />
          )}
        </div>
        <div className="bt-body">
          {phase === "loading" || !problem ? (
            <>
              <div className="bt-board"><span style={{ fontSize: 16 }}>{t("callingProblem")}</span></div>
              {/* 問題が出たときに画面が上下に動かないよう、先に場所をとっておく */}
              <div className="bt-grid" aria-hidden="true">{[0, 1, 2, 3].map(i => <div key={i} className="bt-ans off" />)}</div>
            </>
          ) : (
            <>
              <div className={"bt-board" + (problem.fig || qLen > 48 ? " tall" : mode === "input" ? " low" : "")}>
                <Figure fig={problem.fig} />
                <div style={{ fontSize: qSize, lineHeight: isNum ? 1.2 : 1.55 }}>
                  {mode === "arrange" ? t("arrangeHint") : <><MarkedText text={problem.q} mark={problem.mark} />{isNum && problem.kind !== "応用" ? " =" : ""}</>}
                </div>
                {hintText && phase === "answer" && <div style={{ color: "#ffd56b", fontSize: 15, marginTop: 4 }}>{hintText}</div>}
              </div>
              {mode === "arrange" ? (
                <div>
                  <div className="bt-tray">
                    {built.length === 0 ? <span className="bt-note">{t("arrangeTrayHint")}</span> : built.map((ti, k) => <span key={k} className="bt-tile">{problem.tiles[ti]}</span>)}
                    {problem.end && <b style={{ fontSize: 22, color: "#ffd56b" }}>{problem.end}</b>}
                  </div>
                  <div className="bt-tiles">
                    {problem.tiles.map((w, i) => <button key={i} className="rino-btn bt-tile" disabled={phase === "result" || built.includes(i)} onClick={() => pickTile(i)} style={{ opacity: built.includes(i) ? .3 : 1 }}>{w}</button>)}
                  </div>
                  <div style={{ display: "flex", gap: 8, visibility: phase === "result" ? "hidden" : "visible" }}><button className="rino-btn bt-ans" style={{ flex: "0 0 34%" }} onClick={undoTile}>{t("clearBtn")}</button><button className="rino-btn bt-gold" style={{ flex: 1 }} onClick={submitArrange}>{t("answerBtn")}</button></div>
                </div>
              ) : mode === "input" ? (
                <div>
                  <div className="bt-note" style={{ textAlign: "center", marginBottom: 5 }}>{t(problem.type === "number" ? "inputHint" : "inputHintText")}</div>
                  <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                    {problem.type === "number" && <button className="rino-btn bt-ans" style={{ flex: "0 0 84px" }} onClick={toggleSign} disabled={phase === "result"}>±</button>}
                    <input className={"bt-input" + (right ? " ok" : strike ? " ng" : "")} type="text" inputMode={problem.type === "number" ? "numeric" : "text"} value={inputVal} onChange={e => (problem.type === "number" ? typeNumber : setInputVal)(e.target.value)} onKeyDown={e => { if (e.key === "Enter") submitInput(); }} disabled={phase === "result"} placeholder={t("inputPlaceholder")} />
                  </div>
                  <button className="rino-btn bt-gold" style={{ width: "100%", visibility: phase === "result" ? "hidden" : "visible" }} onClick={submitInput}>{t("answerBtn")}</button>
                </div>
              ) : (
                <div className="bt-grid">
                  {choices.map((c, i) => {
                    const ok = right && sameAns(c, problem), gone = erased.includes(c);
                    return <button key={i} className={"rino-btn bt-ans" + (ok ? " ok" : wrong && c === picked ? " ng" : right || wrong || gone ? " off" : "")} disabled={right || wrong || gone} onClick={() => answer(c)}
                      style={{ fontSize: String(c).length > 5 ? 19 : 25, textDecoration: gone ? "line-through" : "none" }}>{c}</button>;
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
