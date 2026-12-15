/* ===========================================================================
   開発者用：隠し進捗パネル
   ▼ 本番リリース時はここを false にするだけで「dev」ボタンごと消えます ▼
   =========================================================================== */
const DEV_PANEL_ENABLED = true;

/* 進捗チェックリスト。最新の設計図＝CLAUDE.md「開発ロードマップ（最新の設計図）」と同じ並び・同じ内容にそろえること。
   future: true のグループは「時期未定の構想」なので、上の「全体 ○/○ 完了」の数には入れない。 */
const PROGRESS = [
  { phase: "土台（できていること）", items: [
    { t: "ローディング画面＋豆知識", done: true },
    { t: "キャラクター選択（2体）・ニックネーム・チュートリアル", done: true },
    { t: "科目選択ホーム＋試練の間（単元選択）", done: true },
    { t: "バトル（4択・数値入力・ならべかえ）", done: true },
    { t: "AI解説（先生ごと・なんで？／もっとかんたんに）", done: true },
    { t: "コイン・レベル（科目ごと）・勝利画面", done: true },
    { t: "5教科：数学3単元・英語・国語（漢字）・理科（植物）・社会（世界の姿）", done: true },
    { t: "PWA（ホーム画面に追加）", done: true },
    { t: "Lottieアニメ（キャラの待機）", done: true },
    { t: "ファイル分割＋push時の自動ビルド", done: true },
    { t: "iPhoneの全画面表示の調整", done: true },
  ]},
  { phase: "フェーズ0：セキュリティ（ログイン・ロック）", items: [
    { t: "匿名ログイン＋セーブの自動引っ越し", done: true },
    { t: "メール＋パスワードの登録・ログイン", done: true },
    { t: "Firestoreのルールをロック（本人だけ読み書き）", done: true },
    { t: "メールアドレス変更・パスワード再設定（＋ログインが切れたときの「ログインし直し」画面）", done: true },
    { t: "娘のアカウント登録（娘のiPhoneで）", done: false },
  ]},
  { phase: "フェーズ1：国語の構造整理＋語彙", items: [
    { t: "国語を2段構成に（科目→単元選択→バトル）", done: true },
    { t: "語彙ユニット（対義語・類義語・四字熟語）", done: true },
  ]},
  { phase: "フェーズ2：国語の文法・古文", items: [
    { t: "文法（言葉の単位・文の成分・品詞・敬語の基本）", done: true },
    { t: "古文（歴史的仮名遣い・古語・竹取物語）", done: true },
  ]},
  { phase: "フェーズ3：検証のしくみ＋漢字の差し替え", items: [
    { t: "問題の自動チェック（正解が1つか・選択肢の重複など）", done: true },
    { t: "漢字を中1の392字から50字ずつ差し替え（教科書の一覧待ち）", done: false },
  ]},
  { phase: "フェーズ4：問題数を増やす", items: [
    { t: "数学を型・数値生成で100問以上に", done: true },
    { t: "選択肢のシャッフル（丸暗記の防止）", done: true },
    { t: "同じ問題が続けて出ないようにする", done: true },
    { t: "英語・国語・理科・社会の問題数を増やす", done: true },
  ]},
  { phase: "フェーズ5：単元を増やす", items: [
    { t: "全教科を「試練の間」に・単元の表を共通化", done: true },
    { t: "数学：比例と反比例／平面図形／空間図形／データの活用（図つき）", done: true },
    { t: "英語：一般動詞／can／三人称単数／疑問詞／現在進行形／過去形", done: true },
    { t: "理科：動物のなかま／身のまわりの物質／光・音・力／大地の変化", done: true },
    { t: "社会（地理）：日本の姿／人々の生活と環境／世界の諸地域", done: true },
    { t: "社会（歴史・東京書籍）：古代／中世", done: true },
  ]},
  { phase: "フェーズ6：整理", items: [
    { t: "多言語対応の仕上げ（残りの画面を t() に）", done: false },
    { t: "単元・教科の並べ替え", done: false },
  ]},
  { phase: "フェーズ7：読解ユニット", items: [
    { t: "設計を決める（短文4択か、読解の間か）", done: false },
    { t: "実装（規模は設計のあとで判断）", done: false },
  ]},
  { phase: "フェーズ8：親の確認画面", items: [
    { t: "何を表示するか決める打ち合わせ", done: false },
    { t: "親の確認画面を作る", done: false },
  ]},
  { phase: "並行：素材", items: [
    { t: "キャラクター2体の画像", done: true },
    { t: "先生7人の画像", done: true },
    { t: "背景（冒険）1枚", done: true },
    { t: "ボスの絵：ダーク・ナンバー", done: true },
    { t: "残りのボスの絵", done: false },
    { t: "科目ごとの背景", done: false },
  ]},
  { phase: "将来の構想：バトルのゲーム性（2026-11-21 本人の要望・まず深掘りの打ち合わせ）", future: true, items: [
    { t: "深掘りの打ち合わせ（何をどの順で入れるか決める）※期限：フェーズ6に入る前", done: false },
    { t: "ピンチ演出（あと1問で負けると画面が赤くふわふわ光る）", done: false },
    { t: "チャンス演出（あと一撃で倒せるときのワクワクする変化）", done: false },
    { t: "倒したとき・負けたときの演出", done: false },
    { t: "コンボ（連続正解で表示、コンボ中はダメージが大きい）", done: false },
    { t: "MPと魔法（不正解を1つ消す・ヒント。MPを使い、回数に上限）", done: false },
  ]},
  { phase: "フェーズ5の続き：部屋を教科書の章ごとに分ける（目次の写真待ち）", future: true, items: [
    { t: "理科 単元1を3部屋に（生物の観察と分類のしかた・植物の分類・動物の分類／各40問以上）", done: true },
    { t: "理科 単元2を4部屋に（物質とその性質・気体・水溶液・状態変化／各40問）", done: true },
    { t: "理科 単元3を3部屋に（光の世界・音の世界・力の世界／各40問）", done: true },
    { t: "理科 単元4を3部屋に（火をふく大地・動き続ける大地・地層から読みとる大地の変化／各40問・計13部屋完了）", done: true },
    { t: "地理 4部屋→9部屋（世界の諸地域を6つの州に）", done: false },
    { t: "歴史 2部屋→6部屋（文明・縄文〜古墳・飛鳥奈良・平安・鎌倉・室町）", done: false },
  ]},
  { phase: "将来の構想（最初の仕様書より・時期未定）", future: true, items: [
    { t: "音・BGM（オン/オフ）", done: false },
    { t: "文字サイズ・夜間モード・ヘルプ", done: false },
    { t: "キャラクターを6種類に", done: false },
    { t: "ショップ・レアリティ", done: false },
    { t: "ボス戦の強化（難易度・タイムアタック）", done: false },
    { t: "復習モード・間違いノート", done: false },
    { t: "気分転換ミニゲーム", done: false },
    { t: "目標設定・救済カード", done: false },
    { t: "デイリーボーナス・通知", done: false },
    { t: "LINE週次レポート・API費用表示", done: false },
    { t: "成長アルバム・親子メッセージ", done: false },
    { t: "プリント読み取り（AI）", done: false },
    { t: "AI・お金の授業（ナビス先生・ルーナ先生）", done: false },
    { t: "次女向け（小学生版は別リポジトリの予定）", done: false },
  ]},
];

/* セーブの引き継ぎ：セーブはFirebaseの users/{端末ID} にあり、端末IDはこの端末のlocalStorageにだけある。
   ホーム画面のアイコンを消すと端末IDが消えて新規扱いになるため、番号の確認と切り替えをここでできるようにする。
   iOSのホーム画面アプリでは window.confirm が効かないことがあるので、2回タップで確定する。 */
function DeviceTransfer() {
  const cur = getDeviceId();
  const [v, setV] = useState("");
  const [msg, setMsg] = useState("");
  const [armed, setArmed] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(cur); setMsg("今の番号をコピーしました。メモ帳などに保存しておいてください"); }
    catch (e) { setMsg("コピーできませんでした。番号を長押しして選んでください"); }
  };
  const apply = () => {
    const id = v.trim();
    if (!/^dev-[0-9a-z-]{8,}$/i.test(id)) { setMsg("番号の形がちがいます。dev- で始まる番号をそのまま貼り付けてください"); setArmed(false); return; }
    if (id === cur) { setMsg("今と同じ番号です"); setArmed(false); return; }
    if (!armed) { setArmed(true); setMsg("もう一度押すと切り替えて再起動します（今のセーブは使われなくなります）"); setTimeout(() => setArmed(false), 5000); return; }
    try { localStorage.setItem("rino_device_id", id); localStorage.setItem("rino_force_migrate", "1"); }
    catch (e) { setMsg("保存できませんでした"); return; }
    location.reload();
  };
  const box = { background: "#1b1828", border: "1px solid #34304a", borderRadius: 12, padding: 12, marginBottom: 14 };
  const btn = { border: "none", borderRadius: 8, padding: "7px 12px", fontWeight: 800, cursor: "pointer", fontSize: 12 };
  return (
    <div style={box}>
      <div style={{ fontWeight: 800, color: "#ffd56b", fontSize: 13, marginBottom: 6 }}>セーブの引き継ぎ</div>
      <div style={{ fontSize: 11, color: "#8a83a8", marginBottom: 4 }}>この端末の番号（控えておけばアイコンを消しても戻せます）</div>
      <div style={{ fontSize: 11, color: "#cfc7e6", wordBreak: "break-all", userSelect: "all", WebkitUserSelect: "all", marginBottom: 6 }}>{cur}</div>
      <button onClick={copy} style={{ ...btn, background: "#2a2740", color: "#cfc7e6", marginBottom: 10 }}>番号をコピー</button>
      <div style={{ fontSize: 11, color: "#8a83a8", marginBottom: 4 }}>前の番号に切り替える</div>
      <input value={v} onChange={e => { setV(e.target.value); setArmed(false); }} placeholder="dev-xxxxxxxx-xxxx-..."
        autoCapitalize="off" autoCorrect="off" spellCheck={false}
        style={{ width: "100%", boxSizing: "border-box", background: "#0e0c16", color: "#cfc7e6", border: "1px solid #34304a",
          borderRadius: 8, padding: "8px 10px", fontSize: 16, marginBottom: 8, fontFamily: "inherit" }} />
      <button onClick={apply} style={{ ...btn, background: armed ? "#e8a33a" : "#8be9c0", color: "#12101c" }}>
        {armed ? "もう一度押して確定" : "この番号に切り替える"}
      </button>
      {msg && <div style={{ fontSize: 11, color: "#ffd56b", marginTop: 8, lineHeight: 1.5 }}>{msg}</div>}
    </div>
  );
}

/* アカウント（親用）：匿名セーブにメール＋パスワードを登録しておくと、アイコンを消しても・別のiPhoneでも同じセーブに戻れる。
   ⚠ いまはdevパネルの中にある。DEV_PANEL_ENABLED を false にする前に、親が使える場所へ移すこと */
function AccountBox() {
  const [, force] = useState(0);
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [armed, setArmed] = useState(false);
  const linked = fb.uid && !fb.isAnonymous;
  const status = !fb.uid ? "ログインしていません（Firebaseの設定待ち。今は端末IDで保存中）"
    : linked ? "登録済み：" + fb.email : "匿名でログイン中（メール未登録）";
  const check = () => {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) { setMsg("メールアドレスの形がちがいます"); return false; }
    if (pw.length < 6) { setMsg("パスワードは6文字以上にしてください"); return false; }
    return true;
  };
  const doRegister = async () => {
    if (!check()) return;
    setBusy(true); setMsg("");
    try { await registerEmail(email, pw); setPw(""); setMsg("登録しました。このメールとパスワードを忘れないように控えてください"); force(n => n + 1); }
    catch (e) { setMsg(authErrorText(e)); }
    setBusy(false);
  };
  const doLogin = async () => {
    if (!check()) return;
    if (!armed) { setArmed(true); setMsg("もう一度押すとログインして再起動します（いまのセーブからそのメールのセーブに切り替わります）"); setTimeout(() => setArmed(false), 5000); return; }
    setBusy(true); setMsg("");
    try { await loginEmail(email, pw); location.reload(); }
    catch (e) { setMsg(authErrorText(e)); setArmed(false); setBusy(false); }
  };
  // パスワードを忘れたとき：登録済みならそのメールへ、未登録の端末なら入力したメールへ再設定メールを送る
  const doReset = async () => {
    const to = linked ? fb.email : email.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to || "")) { setMsg("上の欄に、登録したメールアドレスを入れてください"); return; }
    setBusy(true); setMsg("");
    try { await resetPassword(to); setMsg(to + " にパスワード再設定のメールを送りました。メールのリンクから新しいパスワードを決めてください（届かないときは迷惑メールも確認）"); }
    catch (e) { setMsg(authErrorText(e)); }
    setBusy(false);
  };
  // メールアドレスの変更（登録済みのときだけ）。新しいアドレスに届く確認メールのリンクを押すと切り替わる
  const [newEmail, setNewEmail] = useState("");
  const [curPw, setCurPw] = useState("");
  const doChangeEmail = async () => {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(newEmail.trim())) { setMsg("新しいメールアドレスの形がちがいます"); return; }
    if (newEmail.trim() === fb.email) { setMsg("今と同じメールアドレスです"); return; }
    if (!curPw) { setMsg(authErrorText({ code: "auth/missing-password" })); return; }
    setBusy(true); setMsg("");
    try {
      await changeEmail(curPw, newEmail);
      setMsg(newEmail.trim() + " に確認メールを送りました。そのメールのリンクを押すと切り替わります（押すまでは今のアドレスのまま）。切り替わったあと、次にアプリを開いたとき「ログインし直してね」と出たら、新しいアドレスとパスワードで入ってください。セーブはそのまま残ります");
      setCurPw(""); setNewEmail("");
    } catch (e) { setMsg(authErrorText(e)); }
    setBusy(false);
  };
  const box = { background: "#1b1828", border: "1px solid #34304a", borderRadius: 12, padding: 12, marginBottom: 14 };
  const btn = { border: "none", borderRadius: 8, padding: "7px 12px", fontWeight: 800, cursor: "pointer", fontSize: 12, marginRight: 8, marginBottom: 6 };
  const inp = { width: "100%", boxSizing: "border-box", background: "#0e0c16", color: "#cfc7e6", border: "1px solid #34304a",
    borderRadius: 8, padding: "8px 10px", fontSize: 16, marginBottom: 8, fontFamily: "inherit" };
  return (
    <div style={box}>
      <div style={{ fontWeight: 800, color: "#ffd56b", fontSize: 13, marginBottom: 6 }}>アカウント（親用）</div>
      <div style={{ fontSize: 11, color: linked ? "#9fe8c6" : "#cfc7e6", marginBottom: 8, lineHeight: 1.5 }}>{status}</div>
      <div style={{ fontSize: 11, color: "#8a83a8", marginBottom: 8, lineHeight: 1.5 }}>
        メールとパスワードを登録しておくと、アイコンを消しても・別のiPhoneでも「ログイン」で同じセーブに戻れます。
      </div>
      {linked && (
        <div style={{ borderBottom: "1px solid #34304a", paddingBottom: 10, marginBottom: 10 }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: "#cfc7e6", marginBottom: 6 }}>メールアドレスを変える</div>
          <input type="email" value={newEmail} onChange={e => setNewEmail(e.target.value)} placeholder="新しいメールアドレス"
            autoCapitalize="off" autoCorrect="off" spellCheck={false} style={inp} />
          <input type="password" value={curPw} onChange={e => setCurPw(e.target.value)} placeholder="今のパスワード（本人確認）" style={inp} />
          <button disabled={busy} onClick={doChangeEmail} style={{ ...btn, background: "#8be9c0", color: "#12101c" }}>確認メールを送る</button>
          <button disabled={busy} onClick={doReset} style={{ ...btn, background: "#2a2740", color: "#cfc7e6" }}>パスワードを再設定（メールで）</button>
        </div>
      )}
      <input type="email" value={email} onChange={e => { setEmail(e.target.value); setArmed(false); }} placeholder="メールアドレス"
        autoCapitalize="off" autoCorrect="off" spellCheck={false} style={inp} />
      <input type="password" value={pw} onChange={e => { setPw(e.target.value); setArmed(false); }} placeholder="パスワード（6文字以上）" style={inp} />
      {fb.uid && !linked && (
        <button disabled={busy} onClick={doRegister} style={{ ...btn, background: "#8be9c0", color: "#12101c" }}>このセーブに登録</button>
      )}
      <button disabled={busy} onClick={doLogin} style={{ ...btn, background: armed ? "#e8a33a" : "#2a2740", color: armed ? "#12101c" : "#cfc7e6" }}>
        {armed ? "もう一度押して確定" : "登録済みのメールでログイン"}
      </button>
      {!linked && (
        <button disabled={busy} onClick={doReset} style={{ ...btn, background: "none", color: "#8a83a8", textDecoration: "underline", padding: "7px 4px" }}>パスワードを忘れたとき</button>
      )}
      {msg && <div style={{ fontSize: 11, color: "#ffd56b", marginTop: 4, lineHeight: 1.5 }}>{msg}</div>}
    </div>
  );
}

function DevPanel({ onClose }) {
  const allItems = PROGRESS.filter(p => !p.future).flatMap(p => p.items);
  const doneAll = allItems.filter(i => i.done).length;
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 50, background: "rgba(8,5,20,.82)",
      display: "flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box",
      padding: "calc(env(safe-area-inset-top, 0px) + 12px) 12px calc(env(safe-area-inset-bottom, 0px) + 12px)" }}>
      <div onClick={e => e.stopPropagation()} style={{ width: "100%", maxWidth: 440, maxHeight: "100%", overflowY: "auto", boxSizing: "border-box",
        background: "#12101c", borderRadius: 18, border: "1px solid #34304a", padding: 16,
        fontFamily: "ui-monospace,Menlo,Consolas,monospace", color: "#cfc7e6" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
          <span style={{ fontWeight: 800, color: "#8be9c0", fontSize: 14 }}>DEV / 進捗チェックリスト</span>
          <button onClick={onClose} style={{ background: "#2a2740", color: "#cfc7e6", border: "none", borderRadius: 8,
            padding: "5px 12px", fontWeight: 800, cursor: "pointer", fontSize: 13 }}>閉じる ✕</button>
        </div>
        <div style={{ fontSize: 12, color: "#8a83a8", marginBottom: 12 }}>全体 {doneAll}/{allItems.length} 完了</div>
        <AccountBox />
        <DeviceTransfer />
        {PROGRESS.map((p, pi) => {
          const d = p.items.filter(i => i.done).length;
          return (
            <div key={pi} style={{ marginBottom: 14 }}>
              <div style={{ fontWeight: 800, color: "#ffd56b", fontSize: 13, marginBottom: 6, borderBottom: "1px solid #2a2740", paddingBottom: 4 }}>
                {p.phase}　<span style={{ color: "#6f6a88", fontWeight: 600 }}>({d}/{p.items.length})</span>
              </div>
              {p.items.map((it, ii) => (
                <div key={ii} style={{ display: "flex", gap: 8, fontSize: 13, lineHeight: 1.9,
                  color: it.done ? "#9fe8c6" : "#9b95b4" }}>
                  <span>{it.done ? "✅" : "⬜"}</span><span>{it.t}</span>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
