/* ================= メインアプリ ================= */
export default function Rinogical() {
  const [screen, setScreen] = useState("loading");
  const [tip] = useState(() => { const a = t("tips"); return a[rint(0, a.length - 1)]; });
  const [character, setCharacter] = useState(null);
  const [nickname, setNickname] = useState("");
  // coins は全科目共通。level/xp は科目ごと、rooms は部屋IDごとの記録、board はきょうの掲示板（古いセーブでも安全に読める）
  const [player, setPlayer] = useState({ coins: 0, subjects: { math: { level: 1, xp: 0 }, english: { level: 1, xp: 0 }, kokugo: { level: 1, xp: 0 }, rika: { level: 1, xp: 0 }, shakai: { level: 1, xp: 0 } }, rooms: {}, board: null });
  const roomsRef = useRef({});
  roomsRef.current = player.rooms || {};
  const boardRef = useRef(null);
  boardRef.current = player.board || null;
  const [subject, setSubject] = useState("math"); // いまプレイ中の科目
  const [unit, setUnit] = useState("seifu");       // いまの単元（数学：正負の数 / 文字式 … 国語：漢字 …）
  const [battleRes, setBattleRes] = useState(null); // 勝ったバトルの記録（開始時レベル・もらったコインとXP）
  const [battleReturn, setBattleReturn] =useState("trials"); // バトル後の戻り先
  const prog = (player.subjects && player.subjects[subject]) || { level: 1, xp: 0 };
  const deviceIdRef = useRef(null);
  const persistReady = useRef(false); // 初回読込が終わるまで保存しない（既存データの上書き防止）

  // 背景画像：読み込めたときだけ切り替える（無ければ今までのグラデーションのまま）
  const [bgUrl, setBgUrl] = useState(null);
  useEffect(() => {
    const url = assetUrl(ASSETS.backgrounds && ASSETS.backgrounds.adventure);
    if (!url) return;
    const im = new Image();
    im.onload = () => setBgUrl(url);
    im.src = url;
  }, []);

  useEffect(() => { preloadHall(); }, []); // ホームの広間の絵を、ロード画面の間に読み始める

  /* 起動時：Firebase初期化 → デバイスID取得 → データ読込（無ければ初期設定へ） */
  useEffect(() => {
    let alive = true;
    (async () => {
      const sleep = new Promise(r => setTimeout(r, 1300)); // ローディング演出の最低表示時間
      await initFirebase();
      // メール登録済みの端末でログインが切れていたら、セーブを読まずに「ログインし直し」画面へ（保存も始めない）
      if (fb.needLogin) { await sleep; if (alive) setScreen("relogin"); return; }
      const { key, data } = await loadSaveData(); // ログインできればuid、できなければ端末IDに保存
      deviceIdRef.current = key;
      await sleep;
      if (!alive) return;
      if (data && data.nickname) {
        const ch = CHARACTERS.find(c => c.id === data.characterId)
          || { id: data.characterId || "myao", accent: data.characterAccent || C.lav };
        setNickname(data.nickname);
        setCharacter(ch);
        // 旧データ（level/xp が直接入っている）→ subjects.math へ自動で引っ越し
        let subjects;
        if (data.subjects && typeof data.subjects === "object") {
          subjects = {
            math: data.subjects.math || { level: 1, xp: 0 },
            english: data.subjects.english || { level: 1, xp: 0 },
            kokugo: data.subjects.kokugo || { level: 1, xp: 0 },
            rika: data.subjects.rika || { level: 1, xp: 0 },
            shakai: data.subjects.shakai || { level: 1, xp: 0 },
          };
        } else {
          subjects = {
            math: { level: data.level ?? 1, xp: data.xp ?? 0 },
            english: { level: 1, xp: 0 },
            kokugo: { level: 1, xp: 0 },
            rika: { level: 1, xp: 0 },
            shakai: { level: 1, xp: 0 },
          };
        }
        const rooms = data.rooms && typeof data.rooms === "object" ? data.rooms : {};
        const board = ensureTodayBoard(data.board, rooms);
        setPlayer({ coins: data.coins ?? 0, subjects, rooms, board });
        setScreen("home"); // 続きから
      } else {
        setScreen("character"); // 新規：初期設定へ
      }
      persistReady.current = true; // ここから保存を有効化
    })();
    return () => { alive = false; };
  }, []);

  /* 保存タイミング：レベルアップ・コイン増加・XP変化（=playerの変化）／ニックネーム・キャラ確定時 */
  useEffect(() => {
    if (!persistReady.current) return;
    if (!nickname || !character) return;
    const ch = character || {};
    saveUserData(deviceIdRef.current, {
      nickname,
      characterId: ch.id || null,
      characterAccent: ch.accent || null,
      coins: player.coins,
      subjects: player.subjects,
      rooms: player.rooms || {},
      board: player.board || null,
      // 互換用（古い形式しか見ない処理があっても困らないように、数学の値を残す）
      level: (player.subjects.math || {}).level ?? 1,
      xp: (player.subjects.math || {}).xp ?? 0,
    });
  }, [player, nickname, character]);

  // ホームや掲示板を開いた時、日付が変わっていれば今日のお題3個を確定させる（同じ日は変わらない）
  useEffect(() => {
    if (screen !== "home" && screen !== "board") return;
    const today = localDateStr();
    const cur = boardRef.current;
    if (cur && cur.day === today && Array.isArray(cur.items) && cur.items.length === 3) return;
    const nextBoard = ensureTodayBoard(cur, roomsRef.current, today);
    setPlayer(pl => ({ ...pl, board: nextBoard }));
  }, [screen]);

  const font = { fontFamily: "'Hiragino Maru Gothic ProN','Yu Gothic UI','M PLUS Rounded 1c',system-ui,sans-serif" };
  const baseGrad = `radial-gradient(1200px 500px at 50% -10%, ${C.bg2}, ${C.bg0} 70%)`;
  // 背景画像が読めた時だけ：上に薄暗いベールを重ねて文字を読みやすくする
  const bgStyle = bgUrl
    ? `linear-gradient(rgba(11,8,26,.30), rgba(11,8,26,.52)), url("${bgUrl}") center/cover no-repeat, ${baseGrad}`
    : baseGrad;

  return (
    <div style={{ ...font, minHeight: "100vh", boxSizing: "border-box", color: C.ink, position: "relative", overflow: "hidden",
      background: bgStyle,
      // iPhoneのホーム画面アプリは時計・電波表示の下まで広がるので、その分（safe-area）を上下に足す
      padding: "calc(env(safe-area-inset-top, 0px) + var(--bar, 0px) + 26px) 18px calc(env(safe-area-inset-bottom, 0px) + 26px)",
      borderRadius: 0 }}>
      <div id="rino-bar" />
      <Keyframes />
      {/* 背景のルーン */}
      {screen !== "battle" && ["✦", "✧", "⚝", "❉", "✺", "✦"].map((r, i) => (
        <span key={i} style={{ position: "absolute", color: C.aqua, fontSize: 16 + (i % 3) * 8,
          left: `${(i * 17 + 5) % 92}%`, top: `${(i * 23 + 8) % 88}%`, animation: `rino-rune ${4 + i}s ease-in-out infinite`, pointerEvents: "none" }}>{r}</span>
      ))}

      <div style={{ maxWidth: 460, margin: "0 auto", position: "relative" }}>
        {screen === "loading" && <Loading tip={tip} />}
        {screen === "relogin" && <ReLogin email0={fb.needLogin} />}
        {screen === "character" && <CharacterSelect onPick={(c) => { setCharacter(c); setScreen("name"); }} />}
        {screen === "name" && (
          <NameInput accent={character?.accent} imgSrc={assetUrl(character?.img)}
            nickname={nickname} setNickname={setNickname}
            onNext={() => setScreen("tutorial")} />
        )}
        {screen === "tutorial" && <Tutorial char={character} nickname={nickname} onStart={() => setScreen("home")} />}
        {screen === "home" && <SubjectHome char={character} coins={player.coins} subjects={player.subjects} board={player.board} nickname={nickname}
          onBoard={() => setScreen("board")}
          onGrimoire={() => setScreen("grimoire")}
          onMath={() => { setSubject("math"); setScreen("trials"); }}
          onEnglish={() => { setSubject("english"); setScreen("trials"); }}
          onKokugo={() => { setSubject("kokugo"); setScreen("trials"); }}
          onRika={() => { setSubject("rika"); setScreen("trials"); }}
          onShakai={() => { setSubject("shakai"); setScreen("trials"); }} />}
        {screen === "board" && <Board char={character} board={player.board} rooms={player.rooms} coins={player.coins}
          onPlay={(sk, uk) => { setSubject(sk); setUnit(uk); setBattleReturn("board"); setScreen("battle"); }}
          onBack={() => setScreen("home")} />}
        {screen === "grimoire" && <Grimoire rooms={player.rooms} onBack={() => setScreen("home")} />}
        {screen === "trials" && <Home char={character} level={prog.level} prog={prog} rooms={player.rooms} coins={player.coins} nickname={nickname} subjectKey={subject}
          onBoss={(i) => { const R = SUBJECT_ROOMS[subject] || SUBJECT_ROOMS.math; setUnit(R.keys[i] || R.keys[0]); setBattleReturn("trials"); setScreen("battle"); }} onBack={() => setScreen("home")} />}
        {screen === "battle" && (
          <Battle char={character} player={player} setPlayer={setPlayer} subjectKey={subject} unitKey={unit} prog={prog} nickname={nickname}
            onWin={(res) => {
              const id = roomId(subject, unit);
              const r = applyRoomWin(roomsRef.current[id], { misses: res.misses, today: res.day });
              const nextRooms = { ...(roomsRef.current || {}), [id]: r.next };
              const b = applyBoardWin(boardRef.current, { id, rooms: nextRooms, today: res.day });
              setPlayer(pl => ({
                ...pl,
                coins: pl.coins + b.bonusCoins,
                rooms: { ...(pl.rooms || {}), [id]: r.next },
                board: b.next,
              }));
              setBattleRes({
                ...res,
                roomId: id,
                lit: r.lit,
                becameGold: r.becameGold,
                roomRec: r.next,
                board: { cleared: b.cleared, allClear: b.allClear, bonusCoins: b.bonusCoins, doneCount: b.doneCount },
              });
              setScreen("victory");
            }} onHome={() => setScreen(battleReturn)} />
        )}
        {screen === "victory" && <Victory char={character} level={prog.level} prog={prog} battleRes={battleRes}
          learned={!battleRes ? [] : newSpells(battleRes.topLv0, topLevel(player.subjects))}
          coins={player.coins} nickname={nickname}
          backLabel={battleReturn === "board" ? t("backToBoardBtn") : t("backToTrialsBtn")}
          onHome={() => setScreen(battleReturn)} />}
      </div>
    </div>
  );
}
