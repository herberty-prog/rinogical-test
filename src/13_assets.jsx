/* ================= 素材パス（画像をここに置けば自動で差し替わる）=================
   ・置き場所：リポジトリ直下の assets/ フォルダ（index.html と同じ階層に作る）。
   ・ファイルが無い／読めない場合は、今までのSVGが自動で表示される（真っ白にならない）。
   ・1枚ずつ足してOK。足したパスのキャラ・ボスだけ絵に入れ替わる。
   ・背景・Lottie は次のステップで実装予定（ここに足していく）。 */
const ASSET_BASE = "assets/";
const assetUrl = (rel) => (rel ? ASSET_BASE + rel : null);
const ASSETS = {
  bosses: {
    darknumber: "bosses/darknumber.png", // ダーク・ナンバー（正負の数のボス）
  },
  backgrounds: {
    adventure: "bg/adventure.webp", // 全画面の背景（無ければ今までのグラデーション）
  },
  teachers: {
    magi: "teachers/magi.webp", // マギ（数学）
    rumi: "teachers/rumi.webp", // ルミ（英語）
    sora: "teachers/sora.webp", // ソラ（国語）
    mils: "teachers/mils.webp", // ミルス（理科）
    kros: "teachers/kros.webp", // クロス（社会）
  },
};

/* ================= Lottie素材パス（あれば使う／無ければ画像→SVGへ自動で戻る）=========
   ・置き場所：assets/lottie/ 配下に .json（または .lottie）を置く。
   ・assetUrl() で参照する（例：assetUrl(LOTTIE.chars.myao) → "assets/lottie/myao.json"）。
   ・ファイルが無い／読めない場合は onFail が呼ばれ、Heroが従来の画像/SVGに自動で戻る。 */
const LOTTIE = {
  chars: {
    // 表情ごとにファイルを分ける。書いていない表情は、画像（無ければSVG）で表示する。
    // myao の happy / sad と ruu の3つは仮の紫の丸なので使わない。本物ができたらここに足す。
    myao: { idle: "lottie/myao_idle.json" },
  },
};
