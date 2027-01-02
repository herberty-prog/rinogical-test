/* ---------- 守護者の魔導書と灯火（2027-01-02）----------
   石・木・羊皮紙の見た目にそろえ、新しい絵は増やさずに組む。
   専用のボス絵が無い部屋は、バトルで使っているダーク・ナンバーの静止画（darknumber_poster2）を使う。 */

/* 開いた本のミニアイコン（ホームの魔導書ボタン用） */
function BookIcon({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ flex: "none", display: "block" }}>
      <path d="M2.5 5.5C5.5 4.5 9.2 4.8 12 6.5C14.8 4.8 18.5 4.5 21.5 5.5V19C18.5 18 14.8 18.3 12 20C9.2 18.3 5.5 18 2.5 19V5.5Z" fill="#7c471b" stroke="#4d3322" strokeWidth="2" strokeLinejoin="round" />
      <path d="M12 6.5V20" stroke="#ffd56b" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M5.5 9.5H9.2M5.5 13H9.2M14.8 9.5H18.5M14.8 13H18.5" stroke="#fff3cf" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/* 灯火1個のアイコン（ともっている時は温かい金橙の光、まだの時はくぼんだ影） */
function FlameIcon({ lit = false, fresh = false, dark = false, size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"
      className={"fl-ic" + (lit ? " on" : "") + (fresh ? " fresh" : "")}
      style={{ flex: "none", display: "block", overflow: "visible", filter: lit ? "drop-shadow(0 0 3.5px rgba(255,175,45,.8))" : undefined }}>
      {lit ? (
        <>
          <path d="M12 2.2C14.8 6.4 19 9.5 19 14.3C19 18.4 15.9 21.5 12 21.5C8.1 21.5 5 18.4 5 14.3C5 11.4 6.5 9.1 8 7.5C7.9 9.3 8.8 10.4 9.6 10.8C9.2 8 10.4 4.8 12 2.2Z"
            fill="#ff8a1f" stroke="#7a3208" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M12 8.2C13.8 10.8 15.8 12.6 15.8 15.2C15.8 17.6 14.1 19.4 12 19.4C9.9 19.4 8.2 17.6 8.2 15.2C8.2 13.4 9.3 12 10.3 11.1C10.4 12.2 10.9 12.8 11.3 13C11.2 11.4 11.4 9.7 12 8.2Z"
            fill="#ffe785" />
          <ellipse cx="12" cy="16.4" rx="1.8" ry="2.2" fill="#fffbe8" />
        </>
      ) : (
        <path d="M12 3.2C14.5 7 18.2 9.8 18.2 14.2C18.2 17.9 15.4 20.8 12 20.8C8.6 20.8 5.8 17.9 5.8 14.2C5.8 11.7 7.1 9.6 8.4 8.2C8.4 9.7 9.1 10.7 9.8 11C9.5 8.5 10.6 5.6 12 3.2Z"
          fill={dark ? "rgba(255,235,200,.14)" : "rgba(77,51,34,.18)"}
          stroke={dark ? "rgba(255,220,165,.34)" : "rgba(77,51,34,.42)"}
          strokeWidth="1.5" strokeLinejoin="round" />
      )}
    </svg>
  );
}

/* 灯火4個の並び（試練の間・魔導書カード・勝利画面で共用） */
function FlameRow({ flames = [false, false, false, false], fresh = [], dark = false, size = 16 }) {
  return (
    <span className="fl-row" aria-label={t("flameTitle")} style={{ display: "inline-flex", alignItems: "center", gap: 3, verticalAlign: "middle" }}>
      {[0, 1, 2, 3].map(idx => (
        <FlameIcon key={idx} lit={!!flames[idx]} fresh={fresh.includes(idx)} dark={dark} size={size} />
      ))}
    </span>
  );
}

/* 魔導書画面（教科ごとのタブ＋全部屋のカード＋詳細モーダル） */
function Grimoire({ rooms: roomMap, onBack, initialSubject = "math", initialCard = null }) {
  const [subKey, setSubKey] = useState(initialSubject);
  const [sel, setSel] = useState(initialCard); // { subKey, unitKey, idx }
  const today = localDateStr();
  const subKeys = HALL_DOORS.map(d => d.key);
  const subjectsList = t("subjects");

  // 全47部屋の合計（見つけたカード数・ともった灯火数）
  let totalRooms = 0, foundRooms = 0, totalFlames = 0;
  const subCounts = {};
  subKeys.forEach(sk => {
    const R = SUBJECT_ROOMS[sk];
    let got = 0;
    R.keys.forEach(uk => {
      totalRooms++;
      const r = normRoom(roomMap && roomMap[roomId(sk, uk)]);
      if (r.f[0]) { foundRooms++; got++; }
      totalFlames += flameCount(r);
    });
    subCounts[sk] = { got, total: R.keys.length };
  });

  const R = SUBJECT_ROOMS[subKey] || SUBJECT_ROOMS.math;
  const roomLabels = t(R.roomsKey);
  const cards = R.keys.map((uk, i) => {
    const unit = R.units[uk];
    const lbl = roomLabels[i] || { name: unit.name, sub: unit.name };
    const [unitName] = String(lbl.sub || "").split(/\s*\/\s*/);
    const id = roomId(subKey, uk);
    const rec = normRoom(roomMap && roomMap[id]);
    const bossSrc = UI(unit.bossImg || BOSS_SPRITES.darknumber.poster);
    return { id, subKey, unitKey: uk, idx: i, roomName: lbl.name, unitName: unitName || unit.name, bossName: unit.bossName, bossSrc, rec, found: rec.f[0], gold: isGoldRoom(rec) };
  });

  const activeCard = sel ? (() => {
    const SR = SUBJECT_ROOMS[sel.subKey] || SUBJECT_ROOMS.math;
    const unit = SR.units[sel.unitKey];
    if (!unit) return null;
    const lbl = (t(SR.roomsKey)[sel.idx]) || { name: unit.name, sub: unit.name };
    const [unitName] = String(lbl.sub || "").split(/\s*\/\s*/);
    const rec = normRoom(roomMap && roomMap[roomId(sel.subKey, sel.unitKey)]);
    return {
      roomName: lbl.name,
      unitName: unitName || unit.name,
      bossName: unit.bossName,
      bossSrc: UI(unit.bossImg || BOSS_SPRITES.darknumber.poster),
      rec,
      found: rec.f[0],
      gold: isGoldRoom(rec),
      waitDays: flame3WaitDays(rec, today),
    };
  })() : null;

  const conds = t("flameConds");

  return (
    <div className="bt-root gr-root">
      <BattleCss /><GrimoireCss />
      <div className="gr-head">
        <div className="gr-head-bg"><img src={UI("background")} alt="" /></div>
        <div className="gr-top">
          <button className="rino-btn bt-back" onClick={onBack}>{t("grimoireBack")}</button>
          <span className="bt-coin gr-sum"><FlameIcon lit dark size={14} />{t("grimoireFlames", totalFlames, totalRooms * 4)}</span>
        </div>
        <div className="gr-title-wrap">
          <h2 className="gr-title">{t("grimoireTitle")}</h2>
          <div className="gr-sub">{t("grimoireCount", foundRooms, totalRooms)}</div>
        </div>
        <div className="gr-tabs" role="tablist">
          {subjectsList.map((s, i) => {
            const sk = subKeys[i];
            const c = subCounts[sk] || { got: 0, total: 0 };
            const on = sk === subKey;
            return (
              <button key={sk} role="tab" aria-selected={on}
                className={"rino-btn gr-tab" + (on ? " on" : "")}
                style={{ "--c": HALL_DOORS[i].c }}
                onClick={() => setSubKey(sk)}>
                <b>{s.name}</b>
                <small>{c.got}/{c.total}</small>
              </button>
            );
          })}
        </div>
      </div>

      <div className="bt-desk bt-lesson gr-desk">
        <div className="bt-plank" />
        <div className="bt-body gr-body">
          <div className="gr-grid">
            {cards.map(c => (
              <button key={c.id} className={"rino-btn gr-card" + (c.gold ? " gold" : c.found ? "" : " unlit")}
                onClick={() => setSel({ subKey: c.subKey, unitKey: c.unitKey, idx: c.idx })}>
                <div className="gr-art">
                  <img src={c.bossSrc} alt="" className={c.found ? "" : "sil"} />
                  {!c.found && <span className="gr-q">{t("grimoireUnknown")}</span>}
                </div>
                <b className="gr-rname">{c.roomName}</b>
                <small className="gr-bname">{c.found ? c.bossName : t("grimoireUnknown")}</small>
                <div className="gr-fl"><FlameRow flames={c.rec.f} size={17} /></div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {activeCard && (
        <div className="gr-ov" onClick={() => setSel(null)}>
          <div className={"gr-modal" + (activeCard.gold ? " gold" : "")} role="dialog" aria-modal="true" onClick={e => e.stopPropagation()}>
            <div className="gr-m-art">
              <img src={activeCard.bossSrc} alt="" className={activeCard.found ? "" : "sil"} />
              {!activeCard.found && <span className="gr-q big">{t("grimoireUnknown")}</span>}
            </div>
            <h3 className="gr-m-room">{activeCard.roomName}</h3>
            <div className="gr-m-unit">{activeCard.unitName}</div>
            <div className="gr-m-boss">{t("grimoireBossOf", activeCard.found ? activeCard.bossName : t("grimoireUnknown"))}</div>
            {activeCard.gold && (
              <div className="gr-m-gold">
                <Sparkles size={15} color="#8a4a06" />
                <span>{t("grimoireGoldBadge")}</span>
              </div>
            )}
            <div className="gr-conds">
              {[0, 1, 2, 3].map(idx => {
                const lit = activeCard.rec.f[idx];
                const waiting = idx === 2 && !lit && activeCard.rec.f[1] && activeCard.waitDays > 0;
                const ready = idx === 2 && !lit && activeCard.rec.f[1] && activeCard.waitDays === 0;
                return (
                  <div key={idx} className={"gr-cond" + (lit ? " lit" : "")}>
                    <FlameIcon lit={lit} size={20} />
                    <span className="gr-cond-tx">{conds[idx]}</span>
                    <em className={"gr-badge" + (lit ? " on" : waiting ? " wait" : ready ? " ready" : "")}>
                      {lit ? t("flameLit") : waiting ? t("flameWaitDays", activeCard.waitDays) : ready ? t("flameReady") : t("flameUnlit")}
                    </em>
                  </div>
                );
              })}
            </div>
            <button className="rino-btn bt-gold gr-close" onClick={() => setSel(null)}>{t("btClose")}</button>
          </div>
        </div>
      )}
    </div>
  );
}

function GrimoireCss() {
  return <style>{`
  .fl-row{display:inline-flex;align-items:center;gap:3px;vertical-align:middle}
  .fl-ic.on{filter:drop-shadow(0 0 4px rgba(255,175,45,.8))}
  .fl-ic.fresh{animation:fl-pop .5s cubic-bezier(.2,1.6,.4,1) .25s both}
  @keyframes fl-pop{0%{transform:scale(.2);opacity:0}100%{transform:scale(1);opacity:1}}
  .gr-root{animation:hm-in .3s ease-out}
  .gr-head{position:relative;flex:0 0 auto;padding:calc(var(--top) + 4px) 12px 10px;overflow:hidden;background:#1d1512}
  .gr-head-bg{position:absolute;inset:0;overflow:hidden;pointer-events:none;opacity:.62}
  .gr-head-bg img{position:absolute;left:50%;top:-40px;width:124%;min-width:492px;transform:translateX(-50%);display:block}
  .gr-top{position:relative;z-index:2;display:flex;justify-content:space-between;align-items:center;gap:8px}
  .gr-sum{font-size:13px;padding:0 12px;gap:5px}
  .gr-title-wrap{position:relative;z-index:2;text-align:center;margin:8px 0 9px}
  .gr-title{margin:0;display:inline-block;padding:4px 22px 6px;background:url(${UI("board")}) center/100% 100%;font-size:21px;line-height:1.25;color:#ffd97a;letter-spacing:.5px;text-shadow:0 2px 0 #5c330c,0 3px 6px rgba(0,0,0,.85)}
  .gr-sub{margin-top:3px;font-size:12px;color:#f4e6c8;text-shadow:0 1px 3px rgba(0,0,0,.9)}
  .gr-tabs{position:relative;z-index:2;display:grid;grid-template-columns:repeat(5,1fr);gap:4px;max-width:430px;margin:0 auto}
  .bt-root .gr-tab{padding:5px 2px 6px;border-radius:10px;background:linear-gradient(180deg,#523622,#382214);border:1.5px solid #7d5434;color:#e8d6b4;display:flex;flex-direction:column;align-items:center;gap:1px;box-shadow:0 2px 4px rgba(0,0,0,.45)}
  .bt-root .gr-tab.on{background:linear-gradient(180deg,#fff3cd,#f2cb72);border-color:#d49014;color:#4d3322;box-shadow:0 0 0 1px rgba(255,245,200,.7),0 3px 8px rgba(0,0,0,.5)}
  .gr-tab b{font-size:13.5px;line-height:1.2;display:flex;align-items:center;gap:3px}
  .gr-tab b:before{content:"";width:7px;height:7px;border-radius:50%;background:rgb(var(--c));border:1px solid rgba(77,51,34,.38);box-sizing:border-box;box-shadow:0 0 4px rgba(var(--c),.8)}
  .gr-tab small{font-size:10.5px;line-height:1.1;opacity:.85;font-variant-numeric:tabular-nums}
  .gr-body{padding:10px 12px calc(var(--bot) + 18px)!important}
  .gr-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%;max-width:430px;margin:0 auto}
  .bt-root .gr-card{position:relative;padding:8px 8px 9px;border-radius:14px;background:linear-gradient(180deg,#f7ead0,#ead5ab);border:3px solid #7d4e2a;box-shadow:inset 0 0 0 1.5px rgba(255,248,225,.65),0 4px 8px rgba(0,0,0,.48);display:flex;flex-direction:column;align-items:center;text-align:center;color:#4d3322}
  .bt-root .gr-card.unlit{background:linear-gradient(180deg,#dfd1b6,#cbb998);border-color:#68513c}
  .bt-root .gr-card.gold{background:linear-gradient(160deg,#fffbe6 0%,#fae5a7 52%,#fff4cc 100%);border:3px solid #e09a12;box-shadow:0 0 0 2px #fff2a8,0 0 14px 2px rgba(255,204,64,.88),inset 0 0 12px rgba(255,216,95,.5);animation:gr-gold-glow 2.6s ease-in-out infinite}
  @keyframes gr-gold-glow{0%,100%{box-shadow:0 0 0 2px #fff2a8,0 0 12px 1px rgba(255,200,55,.78),inset 0 0 10px rgba(255,216,95,.42)}50%{box-shadow:0 0 0 2.5px #fff9cc,0 0 20px 4px rgba(255,215,75,1),inset 0 0 14px rgba(255,224,115,.62)}}
  .gr-art{position:relative;width:100%;height:88px;border-radius:9px;background:radial-gradient(circle at 50% 62%,#43324c,#1e1524 78%);box-shadow:inset 0 2px 6px rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;overflow:hidden;margin-bottom:6px}
  .gr-card.gold .gr-art{background:radial-gradient(circle at 50% 58%,#6e4b1c,#27180c 82%);box-shadow:inset 0 0 10px rgba(255,205,80,.35)}
  .gr-art img{max-width:86%;max-height:86%;object-fit:contain;display:block;filter:drop-shadow(0 3px 4px rgba(0,0,0,.6))}
  .gr-art img.sil,.gr-m-art img.sil{filter:brightness(0) contrast(1.1);opacity:.44}
  .gr-q{position:absolute;padding:2px 9px;border-radius:999px;background:rgba(20,14,18,.78);border:1px solid rgba(255,224,155,.45);color:#f4e6c8;font-size:13px;letter-spacing:1px;text-shadow:0 1px 2px #000}
  .gr-q.big{font-size:18px;padding:3px 14px}
  .gr-rname{display:flex;align-items:center;justify-content:center;font-size:13px;line-height:1.25;min-height:32px;color:#4d3322;word-break:keep-all}
  .gr-bname{display:block;font-size:10.5px;line-height:1.25;color:#825332;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;margin:2px 0 6px}
  .gr-fl{display:flex;justify-content:center;padding:3px 8px;border-radius:999px;background:rgba(77,51,34,.09)}
  .gr-card.gold .gr-fl{background:rgba(212,144,18,.18)}
  .gr-ov{position:fixed;inset:0;z-index:50;background:rgba(12,8,6,.74);display:flex;align-items:center;justify-content:center;padding:14px;box-sizing:border-box;animation:hm-in .18s ease-out}
  .gr-modal{width:100%;max-width:366px;max-height:calc(100dvh - 28px);overflow-y:auto;box-sizing:border-box;padding:14px 16px 14px;border-radius:18px;background:linear-gradient(180deg,#f8ecd4,#ebd8b0);border:4px solid #7d4e2a;box-shadow:inset 0 0 0 2px rgba(255,248,225,.7),0 14px 32px rgba(0,0,0,.75);color:#4d3322;text-align:center;animation:rino-pop .2s ease-out}
  .gr-modal.gold{background:linear-gradient(160deg,#fffbe6 0%,#fae5a7 52%,#fff4cc 100%);border:4px solid #e09a12;box-shadow:0 0 0 2.5px #fff2a8,0 0 26px 4px rgba(255,204,64,.9),0 14px 32px rgba(0,0,0,.75)}
  .gr-m-art{position:relative;height:122px;border-radius:12px;background:radial-gradient(circle at 50% 60%,#473452,#1c1422 80%);box-shadow:inset 0 2px 8px rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;margin-bottom:10px}
  .gr-modal.gold .gr-m-art{background:radial-gradient(circle at 50% 58%,#75511d,#27180c 82%);box-shadow:inset 0 0 14px rgba(255,205,80,.42)}
  .gr-m-art img{max-width:86%;max-height:88%;object-fit:contain;display:block;filter:drop-shadow(0 4px 6px rgba(0,0,0,.65))}
  .gr-m-room{margin:0;font-size:19px;line-height:1.3;color:#4d3322}
  .gr-m-unit{font-size:13px;line-height:1.35;color:#6b3f8f;margin-top:2px}
  .gr-m-boss{font-size:13px;line-height:1.35;color:#8a4a2c;margin-top:2px}
  .gr-m-gold{display:inline-flex;align-items:center;justify-content:center;gap:5px;margin-top:8px;padding:4px 12px;border-radius:999px;background:linear-gradient(180deg,#fff4c2,#f6d068);border:1.5px solid #c9861d;color:#6b3406;font-size:12.5px}
  .gr-conds{display:flex;flex-direction:column;gap:6px;margin:11px 0 12px;text-align:left}
  .gr-cond{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;background:rgba(77,51,34,.08);border:1.5px solid rgba(120,80,40,.18)}
  .gr-cond.lit{background:linear-gradient(180deg,#fff8e2,#f6e2ae);border-color:#d49828}
  .gr-cond-tx{flex:1;min-width:0;font-size:13px;line-height:1.3;color:#4d3322}
  .gr-badge{flex:none;font-style:normal;font-size:11.5px;line-height:1.2;padding:3px 8px;border-radius:999px;background:rgba(77,51,34,.14);color:#6e4f37;white-space:nowrap}
  .gr-badge.on{background:#e68a1a;color:#fff8e6;text-shadow:0 1px 1px rgba(90,36,4,.5)}
  .gr-badge.wait{background:#5a4332;color:#ffe59e}
  .gr-badge.ready{background:#1f7a53;color:#fff}
  .gr-close{width:100%;height:52px;font-size:18px}
  `}</style>;
}
