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
   アプリを開いている間はバトルをまたいで覚えている。AIの応用問題は対象外（毎回ちがうため）。 */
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
    ? { ...SUBJECT_META.math, bossName: U.bossName, tokens: U.tokens, explain: U.explain }
    : KU
    ? { ...SUBJECT_META[subjectKey], bossName: KU.bossName, tokens: KU.tokens, explain: KU.explain }
    : (SUBJECT_META[subjectKey] || SUBJECT_META.math);
  const [bossHP, setBossHP] = useState(BOSS_HP);
  const [hp, setHp] = useState(PLAYER_HP);
  const [combo, setCombo] = useState(0); // 連続正解の数
  // MPと魔法（ルールは 73_battle_rules.jsx）
  const [spellLv] = useState(() => topLevel(player.subjects)); // バトル開始時のレベル。途中で上がった分は次のバトルから
  const [mp, setMp] = useState(0);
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
  useEffect(() => () => clearTimeout(winTimer.current), []); // とどめの演出中に画面を出たら、勝利画面へ飛ばさない

  async function nextProblem() {
    setPhase("loading"); setPicked(null); setExplain(""); setMood("idle"); setBuilt([]);
    setHelped(false); setErased([]); setHintText(""); setGuarded(false);
    const lv = prog.level;
    const rkey = subjectKey + "/" + (U || KU ? unitKey : "");
    const recent = RECENT_PROBLEMS[rkey] || (RECENT_PROBLEMS[rkey] = []);
    let p;
    for (let i = 0; i < RECENT_TRIES; i++) {
      p = await makeProblem(lv, i > 0); // 引き直しのときはAIを呼ばない（通信で待たせないため）
      if (p.kind === "応用" || !recent.includes(p.rid || `${p.q}|${p.a}`)) break;
    }
    // それでも直前とまったく同じなら、もう少しだけ引き直す（「立て続けに同じ問題」だけは必ず避ける）
    for (let i = 0; i < 20 && p.kind !== "応用" && recent[0] === (p.rid || `${p.q}|${p.a}`); i++) p = await makeProblem(lv, true);
    recent.unshift(p.rid || `${p.q}|${p.a}`); // rid（同じ問題の目印）があればそれで覚える
    recent.length = Math.min(recent.length, RECENT_N);
    const ch = p.choices || (p.type === "number" ? makeChoices(p.a) : []);
    setProblem(p); setChoices(ch);
    setMode(p.ui || "choice"); setInputVal("");
    setPhase("answer");
  }

  /* 1問つくる（教科・単元・レベルで出し分け） */
  async function makeProblem(lv, noAi) {
    let p;
    if (KU) {
      p = KU.gen(lv);
    } else {
      const roll = Math.random();
      try {
        if (!noAi && U.genOyou && lv >= 5 && roll < 0.5) p = await U.genOyou(lv);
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
        convo.current = [{ role: "user", content: `問題：${problem.q || problem.a}　正解：${problem.a}。生徒が間違えました。まずは2〜3行だけ。やさしい励ましと、答えにつながる小さなヒントを1つだけ伝えて。くわしい手順はまだ書かないで。` }];
      } else if (extra) {
        convo.current.push({ role: "user", content: extra });
      }
      const txt = await callClaude(convo.current, meta.explain);
      convo.current.push({ role: "assistant", content: txt });
      setExplain(txt);
    } catch {
      setExplain(KU ? KU.localExplain(problem) : (U ? U.localExplain(problem) : localExplain(problem)));
    } finally { setExplaining(false); }
  }

  function answer(val) {
    if (phase !== "answer") return;
    setPicked(val);
    const correct = sameAns(val, problem);
    setPhase("result");
    if (correct) {
      setMood("happy");
      setBossHit(true); setTimeout(() => setBossHit(false), 500);
      const nc = combo + 1; setCombo(nc);
      const nb = Math.max(0, bossHP - hitDamage(nc, crit)); setBossHP(nb);
      setCrit(false);
      setMp(m => Math.min(MP_MAX, m + 1));
      setPlayer(pl => {
        const cur = (pl.subjects && pl.subjects[subjectKey]) || { level: 1, xp: 0 };
        const xp = cur.xp + 1;
        const need = cur.level * 3;
        const coins = pl.coins + 10;
        const nextCur = xp >= need ? { level: cur.level + 1, xp: 0 } : { level: cur.level, xp };
        return { ...pl, coins, subjects: { ...pl.subjects, [subjectKey]: nextCur } };
      });
      if (nb <= 0) { winTimer.current = setTimeout(() => onWin(spellLv), 1500); } // とどめの演出が終わってから
    } else {
      setMood("sad");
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

  const dead = hp <= 0;
  const pinch = isPinch(hp, shield), chance = isChance(bossHP, combo, crit), defeated = bossHP <= 0;

  return (
    <div style={{ animation: "rino-pop .35s ease" }}>
      {/* ピンチ：画面のふちが赤くゆっくり光る ／ とどめ：画面が1回だけやわらかく光る */}
      {pinch && !defeated && <div aria-hidden="true" style={{ position: "fixed", inset: 0, zIndex: 5, pointerEvents: "none", boxShadow: `inset 0 0 70px ${C.danger}`, opacity: .5, animation: "rino-pinch 2.8s ease-in-out infinite" }} />}
      {defeated && <div aria-hidden="true" style={{ position: "fixed", inset: 0, zIndex: 5, pointerEvents: "none", background: "#fff8e0", opacity: 0, animation: "rino-flash .9s ease" }} />}
      <HUD level={prog.level} coins={player.coins} name={nickname} />
      <div style={{ ...clay(C.bg1), padding: 14, marginBottom: 12, position: "relative" }}>
        <div style={{ textAlign: "center", fontWeight: 900, color: C.danger, marginBottom: 4 }}>👾 {meta.bossName}</div>
        <DarkNumber hit={bossHit} chance={chance} defeated={defeated} tokens={meta.tokens} />
        {chance && <div style={{ position: "absolute", top: 40, right: 14, zIndex: 1, background: C.gold, color: C.bg0, fontWeight: 900, fontSize: 16, padding: "4px 12px", borderRadius: 999, animation: "rino-pop .35s ease" }}>{t("chanceLabel")}</div>}
        <HPBar label={t("bossHP")} value={bossHP} max={BOSS_HP} color={C.danger} />
      </div>

      <div style={{ display: "flex", alignItems: "flex-end", gap: 10, marginBottom: 10 }}>
        <div style={dead ? { transform: "rotate(14deg) translateY(8px)", opacity: .75, animation: "rino-faint .8s ease" } : undefined}>
        <Hero accent={char?.accent} mood={mood} size={92} src={assetUrl(char?.img)}
          lottieSet={char && char.id && LOTTIE.chars[char.id] ? {
            idle: assetUrl(LOTTIE.chars[char.id].idle),
            happy: assetUrl(LOTTIE.chars[char.id].happy),
            sad: assetUrl(LOTTIE.chars[char.id].sad),
          } : null} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ minHeight: 26, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontWeight: 900, fontSize: 16, color: guarded ? C.aqua : C.danger }}>{guarded ? t("shieldSaved") : pinch ? t("pinchLabel") : ""}</span>
            {combo >= 2 && <span key={combo} style={{ display: "inline-block", fontWeight: 900, fontSize: 18, color: C.gold, animation: "rino-pop .35s ease" }}>{t("comboCount", combo)}</span>}
          </div>
          <HPBar label={t("hpOf", nickname)} value={hp} max={PLAYER_HP} color={C.mint} />
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 6, fontSize: 13, fontWeight: 700, color: C.inkDim }}>
            {t("mpLabel")}
            {Array.from({ length: MP_MAX }, (_, i) => (
              <span key={i} style={{ width: 14, height: 14, borderRadius: "50%", background: i < mp ? C.aqua : "rgba(0,0,0,.4)", boxShadow: i < mp ? `0 0 8px ${C.aqua}` : "inset 1px 1px 3px rgba(0,0,0,.6)", transition: "background .3s ease" }} />
            ))}
          </div>
        </div>
      </div>

      {!dead && !defeated && (
        <SpellBar state={{ level: spellLv, mp, used, helped, mode, shield, crit }} ready={phase === "answer"} onCast={castSpell} />
      )}
      {dead ? (
        <div style={{ ...clay(C.bg1), padding: 18, textAlign: "center" }}>
          <p style={{ color: C.peach, fontWeight: 900, margin: "0 0 10px" }}>{meta.teacher}：{t("loseCheer")}{bossHP < BOSS_HP && t("loseKeep")}</p>
          {problem && <p style={{ color: C.mint, fontWeight: 800, margin: "0 0 10px" }}>{t("loseAnswer", problem.a)}</p>}
          <p style={{ fontWeight: 800, marginBottom: 12 }}>{t("deadMsg")}<br />{t("deadMsg2")}</p>
          <Btn full bg={C.aqua} onClick={() => { setHp(PLAYER_HP); nextProblem(); }}>
            <RefreshCw size={18} style={{ verticalAlign: "-3px" }} /> {t("retry")}
          </Btn>
        </div>
      ) : phase === "loading" ? (
        <div style={{ ...clay(C.bg1), padding: 26, textAlign: "center" }}>
          <div style={{ margin: "0 auto 10px", width: 40, height: 40, borderRadius: "50%", border: `5px solid rgba(255,255,255,.12)`, borderTopColor: C.aqua, animation: "rino-spin 1s linear infinite" }} />
          <span style={{ color: C.inkDim, fontWeight: 700 }}>{t("callingProblem")}</span>
        </div>
      ) : (
        <div style={{ ...clay(C.bg1), padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <span style={{ fontSize: 12, fontWeight: 800, color: C.bg0, background: C.butter, padding: "3px 10px", borderRadius: 999 }}>{problem.kind}</span>
            <span style={{ fontSize: 12, color: C.inkDim }}>{t("attackHint")}</span>
          </div>
          <Figure fig={problem.fig} />
          <div style={{ textAlign: "center", fontSize: problem.text ? 18 : problem.type === "number" ? 28 : 22, fontWeight: 900, margin: "10px 0 18px", letterSpacing: problem.type === "number" && !problem.text ? 1 : 0, lineHeight: problem.text ? 1.6 : undefined }}>
            {mode === "arrange" ? t("arrangeHint") : <><MarkedText text={problem.q} mark={problem.mark} />{(problem.type === "number" && problem.kind !== "応用" && !problem.text) ? " =" : ""}</>}
          </div>
          {hintText && phase === "answer" && <div style={{ textAlign: "center", color: C.gold, fontWeight: 900, marginBottom: 10 }}>{hintText}</div>}
          {mode === "arrange" ? (
            <div>
              <div style={{ ...clay(C.bg2, false), minHeight: 52, padding: "10px 12px", marginBottom: 10, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", justifyContent: "center" }}>
                {built.length === 0
                  ? <span style={{ color: C.inkDim, fontWeight: 700, fontSize: 13 }}>{t("arrangeTrayHint")}</span>
                  : built.map((ti, k) => (
                      <span key={k} style={{ ...clay(C.lav), padding: "6px 12px", fontWeight: 900, color: C.bg0, fontSize: 18 }}>{problem.tiles[ti]}</span>
                    ))}
                {/* 文の最後の記号（? か .）。札ではなく、はじめから枠の右はしに出しておく */}
                {problem.end && <span style={{ fontWeight: 900, fontSize: 22, color: C.gold }}>{problem.end}</span>}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center", marginBottom: 10 }}>
                {problem.tiles.map((w, i) => (
                  <button key={i} className="rino-btn" disabled={phase === "result" || built.includes(i)} onClick={() => pickTile(i)}
                    style={{ ...clay(built.includes(i) ? "#5b5080" : C.butter), border: "none", padding: "10px 14px", fontSize: 18, fontWeight: 900, color: C.bg0,
                      opacity: built.includes(i) ? .4 : 1, cursor: phase === "result" ? "default" : "pointer" }}>{w}</button>
                ))}
              </div>
              {phase !== "result"
                ? <div style={{ display: "flex", gap: 8 }}>
                    <Btn bg={C.peach} style={{ flex: "0 0 auto", padding: "12px 16px" }} onClick={undoTile}>{t("clearBtn")}</Btn>
                    <Btn full bg={C.lav} onClick={submitArrange}>{t("answerBtn")}</Btn>
                  </div>
                : <div style={{ textAlign: "center", fontWeight: 800, color: sameAns(picked, problem) ? C.mint : C.danger }}>
                    {t("yourAnswer")}{picked}{sameAns(picked, problem) ? t("correctMark") : t("answerWas", problem.a)}
                  </div>}
            </div>
          ) : mode === "input" ? (
            <div>
              {phase !== "result" && (
                <div style={{ fontSize: 12, color: C.inkDim, textAlign: "center", marginBottom: 8 }}>
                  {t(problem.type === "number" ? "inputHint" : "inputHintText")}
                </div>
              )}
              <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                {problem.type === "number" && (
                  <button className="rino-btn" onClick={toggleSign} disabled={phase === "result"}
                    style={{ ...clay(C.butter), border: "none", width: 56, fontSize: 22, fontWeight: 900, color: C.bg0, cursor: phase === "result" ? "default" : "pointer" }}>±</button>
                )}
                <input type="text" inputMode={problem.type === "number" ? "numeric" : "text"} value={inputVal}
                  onChange={e => setInputVal(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") submitInput(); }}
                  disabled={phase === "result"} placeholder={t("inputPlaceholder")}
                  style={{ ...clay(C.bg2, false), flex: 1, border: "none", outline: "none", color: C.ink, fontSize: 24, fontWeight: 900, textAlign: "center", padding: "12px 10px" }} />
              </div>
              {phase !== "result"
                ? <Btn full bg={C.lav} onClick={submitInput}>{t("answerBtn")}</Btn>
                : <div style={{ textAlign: "center", fontWeight: 800, color: sameAns(picked, problem) ? C.mint : C.danger }}>
                    {t("yourAnswer")}{picked}{sameAns(picked, problem) ? t("correctMark") : t("answerWas", problem.a)}
                  </div>}
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {choices.map((c, i) => {
                const isCorrect = sameAns(c, problem), isPicked = c === picked;
                const gone = erased.includes(c);
                let bg = gone ? "#5b5080" : C.lav;
                if (phase === "result") { if (isCorrect) bg = C.mint; else if (isPicked) bg = C.danger; else bg = "#5b5080"; }
                return (
                  <button key={i} className="rino-btn" disabled={phase === "result" || gone} onClick={() => answer(c)}
                    style={{ ...clay(bg), border: "none", padding: "16px 0", fontSize: 22, fontWeight: 900, color: C.bg0, opacity: gone ? .3 : 1, textDecoration: gone ? "line-through" : "none", cursor: phase === "result" ? "default" : "pointer" }}>
                    {c}
                  </button>
                );
              })}
            </div>
          )}

          {phase === "result" && sameAns(picked, problem) && (
            <div style={{ textAlign: "center", marginTop: 14 }}>
              <p style={{ color: C.mint, fontWeight: 900, fontSize: 18 }}>{t("correctPlus")} <Coins size={16} style={{ verticalAlign: "-2px" }} /></p>
              {bossHP > 0 && <Btn full bg={C.aqua} style={{ marginTop: 10 }} onClick={nextProblem}>{t("nextSpell")}</Btn>}
            </div>
          )}

          {phase === "result" && !sameAns(picked, problem) && (
            <ExplainPanel explain={explain} explaining={explaining} teacher={meta.teacher} teacherImg={meta.teacherImg} teacherEmoji={meta.emoji}
              onWhy={() => fetchExplain("「なんで？」と聞かれました。なぜその答えになるのか、考え方のステップを順番に、わかりやすく説明して。")}
              onEasier={() => fetchExplain(KU
                ? KU.easier
                : "「もっとかんたんに」と言われました。これまでとは別の、身近なたとえ（温度計・エレベーターの階・おこづかいの貸し借りなど）を1つだけ使って、いちばんやさしく説明して。同じ説明のくり返しは避けて。")}
              onNext={nextProblem} />
          )}
        </div>
      )}

      <div style={{ textAlign: "center", marginTop: 12 }}>
        <button className="rino-btn" onClick={onHome} style={{ background: "none", border: "none", color: C.inkDim, fontWeight: 700, cursor: "pointer", textDecoration: "underline" }}>{t("backToTrials")}</button>
      </div>
    </div>
  );
}

/* 魔法のボタン4つ。使えないものは暗く、まだ覚えていないものは鍵つきで出す */
function SpellBar({ state, ready, onCast }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, marginBottom: 10 }}>
      {SPELLS.map(s => {
        const locked = state.level < s.lv;
        const active = (s.id === "shield" || s.id === "crit") && state[s.id];
        const ok = ready && canCast(s, state);
        return (
          <button key={s.id} className="rino-btn" disabled={!ok} onClick={() => onCast(s)}
            style={{ border: "none", borderRadius: 16, padding: "6px 0", textAlign: "center", lineHeight: 1.35, fontWeight: 800, fontSize: 11,
              background: active ? C.gold : ok ? C.aqua : C.bg2, color: active || ok ? C.bg0 : C.inkDim, opacity: locked ? .5 : 1,
              cursor: ok ? "pointer" : "default", boxShadow: active ? `0 0 14px ${C.gold}` : "3px 4px 9px rgba(0,0,0,.35)" }}>
            {s.icon} <span style={{ fontSize: 10 }}>{active ? t("spellActive") : locked ? t("spellLocked", s.lv) : t("spellCost", s.mp, s.uses - (state.used[s.id] || 0))}</span><br />
            {t("spellNames")[s.id]}
          </button>
        );
      })}
    </div>
  );
}

/* AI解説パネル */
function ExplainPanel({ explain, explaining, onWhy, onEasier, onNext, teacher = TEACHER, teacherImg = null, teacherEmoji = null }) {
  const [imgErr, setImgErr] = useState(false);
  const avatar = teacherImg && !imgErr
    ? <img src={teacherImg} alt="" width={72} height={72} onError={() => setImgErr(true)}
        style={{ width: 72, height: 72, objectFit: "contain", display: "block" }} />
    : teacherEmoji
      ? <div style={{ fontSize: 52, lineHeight: 1 }}>{teacherEmoji}</div>
      : <Magi size={84} />;
  return (
    <div style={{ marginTop: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "center", marginBottom: 6 }}>
        {avatar}
        <p style={{ color: C.peach, fontWeight: 900, textAlign: "left", margin: 0 }}>
          {teacher}：<br />{t("teacherIntro")}
        </p>
      </div>
      <div style={{ ...clay(C.bg2, false), padding: 16, minHeight: 70, fontSize: 14, lineHeight: 1.8, whiteSpace: "pre-wrap" }}>
        {explaining && !explain ? (
          <span style={{ color: C.inkDim, display: "inline-flex", alignItems: "center", gap: 8 }}>
            <span style={{ width: 16, height: 16, borderRadius: "50%", border: `3px solid rgba(255,255,255,.15)`, borderTopColor: C.aqua, animation: "rino-spin 1s linear infinite", display: "inline-block" }} />
            {teacher}{t("thinking")}
          </span>
        ) : (
          <span><Lightbulb size={16} color={C.gold} style={{ verticalAlign: "-3px", marginRight: 4 }} />{explain}</span>
        )}
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
        <Btn bg={C.butter} style={{ flex: 1, padding: "11px 0", fontSize: 14 }} onClick={onWhy} disabled={explaining}>{t("why")}</Btn>
        <Btn bg={C.peach} style={{ flex: 1, padding: "11px 0", fontSize: 14 }} onClick={onEasier} disabled={explaining}>{t("easier")}</Btn>
      </div>
      <Btn full bg={C.aqua} style={{ marginTop: 10 }} onClick={onNext}>{t("nextProblem")}</Btn>
    </div>
  );
}
