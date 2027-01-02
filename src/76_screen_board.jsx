/* ---------- きょうの掲示板（2027-01-02）----------
   石・木・羊皮紙の見た目に合わせ、毎日3つのお題と累計スタンプ帳を出す。新しい絵は増やさない。 */

/* 掲示板ミニアイコン（ホームボタン・勝利画面用） */
function BoardIcon({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ flex: "none", display: "block" }}>
      <rect x="3" y="4.5" width="18" height="16.5" rx="2.5" fill="#7c471b" stroke="#4d3322" strokeWidth="2" />
      <path d="M7 9.5H17M7 13.5H17M7 17.2H13" stroke="#fff3cf" strokeWidth="1.9" strokeLinecap="round" />
      <circle cx="12" cy="4.2" r="2.1" fill="#ffd56b" stroke="#4d3322" strokeWidth="1.5" />
    </svg>
  );
}

/* 掲示板画面 */
function Board({ char, board, rooms: roomMap, coins, onPlay, onBack }) {
  const now = new Date();
  const today = localDateStr(now);
  const b = ensureTodayBoard(board, roomMap, today);
  const [calYM, setCalYM] = useState(() => ({ y: now.getFullYear(), m: now.getMonth() }));
  const picking = useRef(false);
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);
  useEffect(() => { preloadBattle(char?.id, { boss: b.items.some(it => !(SUBJECT_ROOMS[it.sub]?.units[it.unit]?.bossImg)) }); }, [char?.id, b.day]);

  const subNames = {};
  const subKeys = HALL_DOORS.map(d => d.key);
  t("subjects").forEach((s, i) => { if (subKeys[i]) subNames[subKeys[i]] = s.name; });

  const items = b.items.map(it => {
    const R = SUBJECT_ROOMS[it.sub] || SUBJECT_ROOMS.math;
    const idx = R.keys.indexOf(it.unit);
    const unit = R.units[it.unit] || R.units[R.keys[0]];
    const lbl = (idx >= 0 ? t(R.roomsKey)[idx] : null) || { name: unit.name, sub: unit.name };
    const [unitName] = String(lbl.sub || "").split(/\s*\/\s*/);
    const meta = SUBJECT_META[it.sub] || SUBJECT_META.math;
    const done = b.done.includes(it.id);
    const note = it.reason === "review" && it.days != null
      ? t("boardReviewNote", it.days)
      : it.reason === "unwon"
      ? t("boardUnwonNote")
      : it.reason === "weak" && it.rate != null
      ? t("boardWeakNote", it.rate)
      : t("boardExtraNote");
    return {
      ...it,
      roomName: lbl.name,
      unitName: unitName || unit.name,
      subName: subNames[it.sub] || "",
      teacherImg: meta.teacherImg,
      bossImg: unit.bossImg,
      done,
      note,
    };
  });

  const doneCount = items.filter(it => it.done).length;
  const allDone = items.length === 3 && doneCount === 3;
  const stampSet = new Set(b.stampDays);

  const playQuest = (it) => {
    if (picking.current) return;
    if (!it.bossImg) { onPlay(it.sub, it.unit); return; }
    picking.current = true;
    Promise.race([preloadBossImg(it.bossImg), new Promise(r => setTimeout(r, 400))]).then(() => {
      picking.current = false;
      if (alive.current) onPlay(it.sub, it.unit);
    });
  };

  // カレンダー（calYM.y 年 calYM.m+1 月）
  const firstDow = new Date(calYM.y, calYM.m, 1).getDay();
  const daysInMonth = new Date(calYM.y, calYM.m + 1, 0).getDate();
  const ymPrefix = `${calYM.y}-${String(calYM.m + 1).padStart(2, "0")}-`;
  const calCells = [];
  for (let i = 0; i < firstDow; i++) calCells.push(null);
  for (let d = 1; d <= daysInMonth; d++) calCells.push(d);
  const shiftMonth = (delta) => setCalYM(({ y, m }) => {
    const dt = new Date(y, m + delta, 1);
    return { y: dt.getFullYear(), m: dt.getMonth() };
  });

  const dow = t("boardDow");
  const dateLabel = t("boardDateOf", now.getFullYear(), now.getMonth() + 1, now.getDate(), dow[now.getDay()]);
  const tags = t("boardTags");

  return (
    <div className="bt-root bd-root">
      <BattleCss /><BoardCss />
      <div className="bd-head">
        <div className="bd-head-bg"><img src={UI("background")} alt="" /></div>
        <div className="bd-top">
          <button className="rino-btn bt-back" onClick={onBack}>{t("grimoireBack")}</button>
          <span className="bt-coin"><Coins size={15} color="#ffd56b" />{coins}</span>
        </div>
        <div className="bd-title-wrap">
          <h2 className="bd-title">{t("boardTitle")}</h2>
          <div className="bd-date">{dateLabel}</div>
        </div>
        <div className="bd-prog">
          <span className="bd-dots">
            <span>{t("boardProg", doneCount)}</span>
            {[0, 1, 2].map(i => <i key={i} className={"bd-dot" + (i < doneCount ? " on" : "")}>{i < doneCount ? "✓" : ""}</i>)}
          </span>
          <span className="bd-reward-hint">{allDone ? t("boardRewardDone") : t("boardRewardHint")}</span>
        </div>
      </div>

      <div className="bt-desk bt-lesson bd-desk">
        <div className="bt-plank" />
        <div className="bt-body bd-body">
          <div className="bd-wrap">
            {allDone && (
              <div className="bd-done-banner">
                <Star size={18} color="#9a5406" fill="#ffd56b" />
                <div>
                  <b>{t("boardAllTitle")}</b>
                  <small>{t("boardAllSub")}</small>
                </div>
                <Star size={18} color="#9a5406" fill="#ffd56b" />
              </div>
            )}

            {items.map(it => (
              <div key={it.id} className={"bd-q" + (it.done ? " done" : "")}>
                <div className="bd-q-ic"><img src={it.teacherImg} alt="" /></div>
                <div className="bd-q-mid">
                  <div className="bd-q-top">
                    <span className={"bd-tag " + it.reason}>{tags[it.reason] || tags.extra}</span>
                    <span className="bd-q-sub">{it.subName}・{it.unitName}</span>
                  </div>
                  <div className="bd-q-name">{it.roomName}</div>
                  <div className="bd-q-note">{it.note}</div>
                </div>
                {it.done ? (
                  <span className="bd-stamp-ok">{t("boardClearedStamp")}</span>
                ) : (
                  <button className="rino-btn bd-go" onClick={() => playQuest(it)}>{t("boardGo")}</button>
                )}
              </div>
            ))}

            <div className="bd-cal">
              <div className="bd-cal-head">
                <span className="bd-cal-nav">
                  <button className="rino-btn bd-mbtn" aria-label={t("boardPrevMonth")} onClick={() => shiftMonth(-1)}>‹</button>
                  <span className="bd-cal-title"><Star size={14} color="#c98014" fill="#ffd56b" />{t("boardCalTitle", calYM.y, calYM.m + 1)}</span>
                  <button className="rino-btn bd-mbtn" aria-label={t("boardNextMonth")} onClick={() => shiftMonth(1)}>›</button>
                </span>
                <span className="bd-cal-sum">{t("boardStampsTotal", b.stamps)}</span>
              </div>
              <div className="bd-cal-dow">{dow.map((w, i) => <span key={i}>{w}</span>)}</div>
              <div className="bd-cal-grid">
                {calCells.map((d, idx) => {
                  if (d === null) return <div key={"e" + idx} className="bd-day empty" />;
                  const ds = ymPrefix + String(d).padStart(2, "0");
                  const isSt = stampSet.has(ds);
                  const isTd = ds === today;
                  return (
                    <div key={ds} className={"bd-day" + (isSt ? " stamped" : "") + (isTd ? " today" : "")}>
                      {d}
                      {isSt && <span className="st" aria-label={t("boardStampLabel")}>★</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function BoardCss() {
  return <style>{`
  .bd-root{animation:hm-in .3s ease-out}
  .bd-head{position:relative;flex:0 0 auto;padding:calc(var(--top) + 4px) 12px 10px;overflow:hidden;background:#1d1512}
  .bd-head-bg{position:absolute;inset:0;overflow:hidden;pointer-events:none;opacity:.62}
  .bd-head-bg img{position:absolute;left:50%;top:-40px;width:124%;min-width:492px;transform:translateX(-50%);display:block}
  .bd-top{position:relative;z-index:2;display:flex;justify-content:space-between;align-items:center;gap:8px}
  .bd-title-wrap{position:relative;z-index:2;text-align:center;margin:7px 0 8px}
  .bd-title{margin:0;display:inline-block;padding:4px 24px 6px;background:url(${UI("board")}) center/100% 100%;font-size:21px;line-height:1.25;color:#ffd97a;letter-spacing:.5px;text-shadow:0 2px 0 #5c330c,0 3px 6px rgba(0,0,0,.85)}
  .bd-date{margin-top:3px;font-size:12px;color:#f4e6c8;text-shadow:0 1px 3px rgba(0,0,0,.9)}
  .bd-prog{position:relative;z-index:2;max-width:430px;margin:0 auto;padding:7px 12px;background:url(${UI("plate")}) center/100% 100%;display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;text-shadow:0 1px 2px rgba(0,0,0,.85)}
  .bd-dots{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
  .bd-dot{width:15px;height:15px;border-radius:50%;border:1.5px solid #d4a34a;background:rgba(20,12,8,.55);display:inline-flex;align-items:center;justify-content:center;font-size:10px;font-style:normal;color:#4d3322;text-shadow:none}
  .bd-dot.on{background:linear-gradient(180deg,#fff3bd,#f2b82e);border-color:#fff0a6;box-shadow:0 0 6px rgba(255,205,70,.8)}
  .bd-reward-hint{font-size:11px;color:#ffe59e;white-space:nowrap}
  .bd-body{padding:10px 14px calc(var(--bot) + 16px)!important}
  .bd-wrap{width:100%;max-width:430px;margin:0 auto;display:flex;flex-direction:column;gap:8px}
  .bd-done-banner{display:flex;align-items:center;justify-content:center;gap:8px;padding:8px 12px;border-radius:12px;background:linear-gradient(180deg,#fff7cb,#f7d36f);border:2px solid #d49012;color:#5a2e08;box-shadow:0 0 12px rgba(255,204,64,.55),inset 0 1px 0 rgba(255,255,255,.8);text-align:center;animation:rino-pop .3s ease-out}
  .bd-done-banner svg{flex:none}
  .bd-done-banner b{display:block;font-size:14.5px;line-height:1.25;color:#7a3806}
  .bd-done-banner small{display:block;font-size:11.5px;line-height:1.25;color:#6e3d10}
  .bd-q{position:relative;display:flex;align-items:center;gap:10px;padding:9px 11px;border-radius:13px;background:linear-gradient(180deg,#f8ecd4,#ecd8b0);border:2.5px solid #7d4e2a;box-shadow:inset 0 0 0 1.5px rgba(255,248,225,.65),0 3px 6px rgba(0,0,0,.45);color:#4d3322;text-align:left}
  .bd-q.done{background:linear-gradient(180deg,#f4ead2,#e5d6b4);border-color:#8a6b48}
  .bd-q-ic{flex:none;width:44px;height:44px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#4d395c,#22182b);border:2px solid #8a5a34;overflow:hidden;display:flex;align-items:center;justify-content:center}
  .bd-q-ic img{width:100%;height:100%;object-fit:contain;object-position:50% 100%;display:block}
  .bd-q-mid{flex:1;min-width:0}
  .bd-q-top{display:flex;align-items:center;gap:5px;margin-bottom:2px}
  .bd-tag{flex:none;font-size:10.5px;line-height:1.1;padding:2px 7px;border-radius:999px;color:#fff;white-space:nowrap}
  .bd-tag.review{background:#5d479c}.bd-tag.unwon{background:#237a57}.bd-tag.weak{background:#b84c35}.bd-tag.extra{background:#8a5a34}
  .bd-q-sub{font-size:11px;color:#7a5134;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .bd-q-name{font-size:15.5px;line-height:1.25;color:#4d3322;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .bd-q-note{font-size:11px;line-height:1.25;color:#8a4a2c;margin-top:1px}
  .bt-root .bd-go{flex:none;height:34px;padding:0 11px;background:url(${UI("button_gold")}) center/100% 100%;color:#4d3322;font-size:12.5px;display:inline-flex;align-items:center;white-space:nowrap;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35));text-shadow:0 1px 0 rgba(255,255,255,.5)}
  .bt-root .bd-go:active{transform:translateY(2px) scale(.97)}
  .bd-stamp-ok{flex:none;padding:4px 9px;border-radius:8px;border:2px solid #c9412b;color:#c9412b;background:rgba(255,244,230,.85);font-size:12px;transform:rotate(-6deg);line-height:1.1;white-space:nowrap}
  .bd-cal{margin-top:2px;padding:10px 12px 11px;border-radius:14px;background:linear-gradient(180deg,#f7ead0,#e9d4a9);border:2.5px solid #7d4e2a;box-shadow:inset 0 0 0 1.5px rgba(255,248,225,.65),0 4px 8px rgba(0,0,0,.45);color:#4d3322}
  .bd-cal-head{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px}
  .bd-cal-nav{display:inline-flex;align-items:center;gap:4px}
  .bt-root .bd-mbtn{width:24px;height:24px;padding:0;border-radius:7px;background:rgba(77,51,34,.14);color:#4d3322;font-size:15px;line-height:22px;display:inline-flex;align-items:center;justify-content:center}
  .bd-cal-title{font-size:13.5px;color:#4d3322;display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
  .bd-cal-sum{font-size:12px;padding:2px 9px;border-radius:999px;background:#7c471b;color:#fff4d0;white-space:nowrap}
  .bd-cal-dow{display:grid;grid-template-columns:repeat(7,1fr);gap:3px;text-align:center;font-size:10.5px;color:#8a5a3a;margin-bottom:4px}
  .bd-cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:3px}
  .bd-day{height:27px;border-radius:7px;background:rgba(77,51,34,.07);display:flex;align-items:center;justify-content:center;position:relative;font-size:11.5px;color:#6e4f37;font-variant-numeric:tabular-nums}
  .bd-day.empty{background:transparent}
  .bd-day.today{box-shadow:inset 0 0 0 2px #d49012;background:rgba(255,236,170,.45);color:#4d3322;font-weight:900}
  .bd-day.stamped{background:linear-gradient(180deg,#fff3c4,#f6d26c);color:#7a3806;box-shadow:inset 0 0 0 1.5px #d49012}
  .bd-day .st{position:absolute;right:2px;bottom:1px;font-size:11px;line-height:1;color:#c96e08}
  `}</style>;
}
