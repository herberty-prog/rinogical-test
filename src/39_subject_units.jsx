/* ================= 教科ごとの単元（部屋）の表 =================
   数学は 38_math_units.jsx の MATH_UNITS（つくり方がちがうので別）。それ以外の教科はこのファイル。
   1つの単元＝{ name, bossName, bossImg(省略可・assets/ui/のwebp名), tokens, gen(問題をつくる), explain(AI先生の設定), localExplain(通信なし時), easier(「もっとかんたんに」) }
   単元を足すときは：①その教科の 〇〇_UNITS に1項目 ②〇〇_UNIT_KEYS に並べる ③40_i18n.jsx の部屋名リストに1行。
   ---- 以下、もとは国語用に作った表（2026-11-21 フェーズ1）----
   数学の MATH_UNITS（38_math_units.jsx）と同じ考え方。Battle は unitKey でここを引き、
   問題の作り方・ボス名・解説を部屋ごとに切り替える。
   部屋を足すときは：①ここに1項目足す ②KOKUGO_UNIT_KEYS に並べる ③40_i18n.jsx の kokugoRooms に部屋名を足す。
   レベル・XPは部屋ごとに分けず、国語全体で1つ（数学と同じ）。 */
const KOKUGO_UNITS = {
  kanji: {
    name: "漢字", bossName: SUBJECT_META.kokugo.bossName, tokens: SUBJECT_META.kokugo.tokens,
    gen: genKokugoProblem, explain: KOKUGO_EXPLAIN_SYSTEM, localExplain: localExplainKokugo,
    easier: "「もっとかんたんに」と言われました。その漢字の覚え方を、別の切り口（へん・つくりの意味、にた形の漢字とのくらべ方、送りがなの見分け方など）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。",
  },
  goi: {
    name: "語彙", bossName: "ツイン・ミラージュ", tokens: ["対", "類", "義", "語", "四", "字", "熟", "反"],
    gen: genGoiProblem, explain: GOI_EXPLAIN_SYSTEM, localExplain: localExplainGoi,
    easier: "「もっとかんたんに」と言われました。そのことばの意味を、身近な場面の短い例文を1つだけ使って、いちばんやさしく説明して。漢字1文字ずつの意味から考えるヒントも1つ添えて。同じ説明のくり返しは避けて。",
  },
  kimari: {
    name: "文法", bossName: "ブロークン・シンタクス", tokens: ["主", "述", "文", "節", "品", "詞", "敬", "語"],
    gen: genKimariProblem, explain: KIMARI_EXPLAIN_SYSTEM, localExplain: localExplainKimari,
    easier: "「もっとかんたんに」と言われました。見分け方の手順（文節は「ネ」を入れて区切る、品詞は自立語か→活用するか→言い切りの形）のうち、この問題に関係する1つだけを、ごく短い例文で、いちばんやさしく説明して。同じ説明のくり返しは避けて。",
  },
  kobun: {
    name: "古文", bossName: "エンシェント・ムーン", tokens: ["昔", "月", "竹", "姫", "翁", "いと", "ゐ", "ゑ"],
    gen: genKobunProblem, explain: KOBUN_EXPLAIN_SYSTEM, localExplain: localExplainKobun,
    easier: "「もっとかんたんに」と言われました。この問題に関係するルールか意味を1つだけ選んで、今のことばとくらべながら、いちばんやさしく説明して。同じ説明のくり返しは避けて。中1で習わない古典文法には立ち入らないで。",
  },
};
/* 部屋の並び順（試練の間の上から）。i 番目 → 単元キー */
const KOKUGO_UNIT_KEYS = ["kanji", "goi", "kimari", "kobun"];

/* ---- 英語 ---- */
const ENGLISH_UNITS = {
  be: {
    name: "be動詞", bossName: SUBJECT_META.english.bossName, tokens: SUBJECT_META.english.tokens,
    gen: genEnglishProblem, explain: ENGLISH_EXPLAIN_SYSTEM, localExplain: localExplainEn,
    easier: "「もっとかんたんに」と言われました。主語による be動詞の見分け方を、別の身近な言い方で、いちばんやさしく説明して。同じ説明のくり返しは避けて。",
  },
  ippan: {
    name: "一般動詞", bossName: "アイドル・ゴーレム", tokens: ["play", "like", "do", "don't", "have", "go", "?", "eat"],
    gen: genEnIppan, explain: EN_IPPAN_SYSTEM, localExplain: enLocalExplain("ippan"),
    easier: "「もっとかんたんに」と言われました。be動詞の文と一般動詞の文のちがいを、身近な短い例文2つでくらべて、いちばんやさしく説明して。同じ説明のくり返しは避けて。",
  },
  can: {
    name: "can", bossName: "ロックド・ゲート", tokens: ["can", "can't", "Can", "swim", "run", "?", "fast", "well"],
    gen: genEnCan, explain: EN_CAN_SYSTEM, localExplain: enLocalExplain("can"),
    easier: "「もっとかんたんに」と言われました。can のあとの動詞はいつももとの形になることを、「can は動詞の前に立つカギ」のようなたとえで、いちばんやさしく説明して。同じ説明のくり返しは避けて。",
  },
  sansho: {
    name: "三人称単数", bossName: "エス・サーペント", tokens: ["s", "es", "ies", "has", "does", "he", "she", "Tom"],
    gen: genEnSansho, explain: EN_SANSHO_SYSTEM, localExplain: enLocalExplain("sansho"),
    easier: "「もっとかんたんに」と言われました。「自分と相手以外の1人・1つが主語なら動詞に s」のルールを、身近な人を主語にした短い例文で、いちばんやさしく説明して。同じ説明のくり返しは避けて。",
  },
  gimon: {
    name: "疑問詞", bossName: "ハテナ・ウィスプ", tokens: ["What", "Who", "Where", "When", "How", "Whose", "?", "?"],
    gen: genEnWh, explain: EN_WH_SYSTEM, localExplain: localExplainEnWh,
    easier: "「もっとかんたんに」と言われました。答えの文のどこを見れば疑問詞が決まるかを、場所・時・人・ものの4つに分けて、いちばんやさしく説明して。同じ説明のくり返しは避けて。",
  },
  shinkou: {
    name: "現在進行形", bossName: "ナウ・ループ", tokens: ["ing", "now", "am", "is", "are", "-ing", "...", "now"],
    gen: genEnShinkou, explain: EN_SHINKOU_SYSTEM, localExplain: enLocalExplain("shinkou"),
    easier: "「もっとかんたんに」と言われました。「いつもすること」と「いま、しているところ」のちがいを、身近な短い例文2つでくらべて、いちばんやさしく説明して。同じ説明のくり返しは避けて。",
  },
  kako: {
    name: "過去形", bossName: "メモリー・レイス", tokens: ["ed", "did", "was", "were", "went", "ate", "made", "had"],
    gen: genEnKako, explain: EN_KAKO_SYSTEM, localExplain: enLocalExplain("kako"),
    easier: "「もっとかんたんに」と言われました。yesterday などの『過去のしるし』を見つけたら動詞を過去形にする、という見分け方を、短い例文で、いちばんやさしく説明して。同じ説明のくり返しは避けて。",
  },
};
const ENGLISH_UNIT_KEYS = ["be", "ippan", "can", "sansho", "gimon", "shinkou", "kako"];

/* ---- 理科 ---- */
const RIKA_UNITS = {
  kansatsu: {
    name: "生物の観察と分類のしかた", bossName: "レンズ・ファントム", tokens: ["ルーペ", "線", "観点", "基準", "倍", "ねじ", "目", "分類"],
    gen: (lv) => genTableProblem(KANSATSU_DATA, lv), explain: KANSATSU_EXPLAIN_SYSTEM, localExplain: localExplainKansatsu,
    easier: "「もっとかんたんに」と言われました。その用語や考え方の覚え方を、別の切り口（名前の漢字の意味、対になる用語とのセット、身近な例えなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。器具の使い方なら「何を動かすか」「どの順に合わせるか」を1行で示して。ふつうの顕微鏡や細胞の話には立ち入らないで。",
  },
  shokubutsu: {
    name: "植物の分類", bossName: SUBJECT_META.rika.bossName, tokens: SUBJECT_META.rika.tokens,
    gen: genRikaProblem, explain: RIKA_EXPLAIN_SYSTEM, localExplain: localExplainRika,
    easier: "「もっとかんたんに」と言われました。その用語の覚え方を、別の切り口（名前の漢字の意味、対になる用語とのセット、身近な植物での例えなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。中学1年で習わない光合成や蒸散のくわしい話には立ち入らないで。",
  },
  doubutsu: {
    name: "動物の分類", bossName: "キメラ・ファング", tokens: ["魚", "鳥", "肺", "えら", "毛", "卵", "骨", "牙"],
    gen: (lv) => genTableProblem(DOUBUTSU_DATA, lv), explain: DOUBUTSU_EXPLAIN_SYSTEM, localExplain: localExplainDoubutsu,
    easier: "「もっとかんたんに」と言われました。その用語や考え方の覚え方を、別の切り口（名前の漢字の意味、対になる用語とのセット、身近な例えなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。恒温・変温や進化の話には立ち入らないで。",
  },
  busshitsu: {
    name: "身のまわりの物質とその性質", bossName: "フラスコ・ミミック", tokens: ["g/cm³", "金属", "炎", "有機", "鉄", "cm³", "粉", "光沢"],
    gen: genBusshitsuProblem, explain: BUSSHITSU_EXPLAIN_SYSTEM, localExplain: localExplainBusshitsu,
    easier: "「もっとかんたんに」と言われました。その用語や考え方の覚え方を、別の切り口（名前の漢字の意味、対になる用語とのセット、身近な例えなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。計算の問題なら、式を言葉で1行で示してから数を入れて。器具の使い方なら手順を順番に1行で示して。原子・分子の話には立ち入らないで。",
  },
  kitai: {
    name: "気体の性質", bossName: "バブル・ジン", tokens: ["泡", "酸素", "水素", "風", "線香", "ポン", "石灰水", "煙"],
    gen: (lv) => genTableProblem(KITAI_DATA, lv), explain: KITAI_EXPLAIN_SYSTEM, localExplain: localExplainKitai,
    easier: "「もっとかんたんに」と言われました。その用語や考え方の覚え方を、別の切り口（名前の漢字の意味、対になる用語とのセット、身近な例えなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。気体の問題なら「何でつくるか」「どう集めるか」「どう確かめるか」のうち、その問題に関係する1つだけを1行で示して。化学式や化学変化の話には立ち入らないで。",
  },
  suiyoueki: {
    name: "水溶液の性質", bossName: "クリスタル・スライム", tokens: ["%", "g", "結晶", "溶質", "溶媒", "ろ過", "粒", "しずく"],
    gen: genSuiyouekiProblem, explain: SUIYOUEKI_EXPLAIN_SYSTEM, localExplain: localExplainSuiyoueki,
    easier: "「もっとかんたんに」と言われました。その用語や考え方の覚え方を、別の切り口（名前の漢字の意味、対になる用語とのセット、身近な例えなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。計算の問題なら、式を言葉で1行で示してから数を入れて（溶液＝溶質＋水）。イオンや原子・分子の話には立ち入らないで。",
  },
  joutai: {
    name: "物質の姿と状態変化", bossName: "メルト・シフター", tokens: ["℃", "氷", "湯気", "固体", "液体", "気体", "融点", "沸点"],
    gen: (lv) => genTableProblem(JOUTAI_DATA, lv), explain: JOUTAI_EXPLAIN_SYSTEM, localExplain: localExplainJoutai,
    easier: "「もっとかんたんに」と言われました。その用語や考え方の覚え方を、別の切り口（名前の漢字の意味、対になる用語とのセット、身近な例えなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。状態変化なら、粒の間隔が広がる・せまくなるイメージで1行で示して。原子・分子や化学変化の話には立ち入らないで。",
  },
  hikari: {
    name: "光の世界", bossName: "プリズム・ナイト", tokens: ["光", "鏡", "反射", "屈折", "焦点", "実像", "虚像", "虹"],
    gen: (lv) => genTableProblem(HIKARI_DATA, lv), explain: HIKARI_EXPLAIN_SYSTEM, localExplain: localExplainHikari,
    easier: "「もっとかんたんに」と言われました。その用語や考え方の覚え方を、別の切り口（名前の漢字の意味、対になる用語とのセット、身近な例えなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。光の問題なら、光の道すじや鏡・凸レンズの焦点との位置関係を1行でイメージさせて。電流や運動とエネルギー・水圧・浮力の話には立ち入らないで。",
  },
  oto: {
    name: "音の世界", bossName: "エコー・バンシー", tokens: ["音", "Hz", "振幅", "振動", "弦", "340m", "波", "響"],
    gen: genOtoProblem, explain: OTO_EXPLAIN_SYSTEM, localExplain: localExplainOto,
    easier: "「もっとかんたんに」と言われました。その用語や考え方の覚え方を、別の切り口（名前の漢字の意味、対になる用語とのセット、身近な例えなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。計算の問題なら、式を言葉で1行で示してから数を入れて（やまびこは往復÷2）。電流や運動とエネルギー・水圧・浮力の話には立ち入らないで。",
  },
  chikara: {
    name: "力の世界", bossName: "グラビティ・ゴーレム", tokens: ["N", "重力", "ばね", "弾性", "摩擦", "質量", "抗力", "矢印"],
    gen: genChikaraProblem, explain: CHIKARA_EXPLAIN_SYSTEM, localExplain: localExplainChikara,
    easier: "「もっとかんたんに」と言われました。その用語や考え方の覚え方を、別の切り口（名前の漢字の意味、対になる用語とのセット、身近な例えなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。計算の問題なら、式を言葉で1行で示してから数を入れて（100gで約1N、のびは力に比例）。電流や運動とエネルギー・水圧・浮力の話には立ち入らないで。",
  },
  kazan: {
    name: "火をふく大地", bossName: "マグマ・ドレイク", tokens: ["火山", "溶岩", "斑晶", "石基", "石英", "鉱物", "灰", "岩"],
    gen: (lv) => genTableProblem(KAZAN_DATA, lv), explain: KAZAN_EXPLAIN_SYSTEM, localExplain: localExplainKazan,
    easier: "「もっとかんたんに」と言われました。その用語や考え方の覚え方を、別の切り口（名前の漢字の意味、対になる用語とのセット、身近な例えなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。火山は「ねばりけの強さと形・色・噴火」、岩石は「冷え方と組織」のセットで1行で示して。天気や天体の話には立ち入らないで。",
  },
  jishin: {
    name: "動き続ける大地", bossName: "ガイア・タイタン", tokens: ["P波", "S波", "震源", "震央", "震度", "M", "断層", "隆起"],
    gen: genJishinProblem, explain: JISHIN_EXPLAIN_SYSTEM, localExplain: localExplainJishin,
    easier: "「もっとかんたんに」と言われました。その用語や考え方の覚え方を、別の切り口（名前の漢字の意味、対になる用語とのセット、身近な例えなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。計算の問題なら、式を言葉で1行で示してから数を入れて（速さ＝距離÷時間、時間＝距離÷速さ）。天気や天体の話には立ち入らないで。",
  },
  chisou: {
    name: "地層から読みとる大地の変化", bossName: "クロノ・ストラタ", tokens: ["層", "れき", "砂", "泥", "化石", "時代", "塩酸", "波"],
    gen: (lv) => genTableProblem(CHISOU_DATA, lv), explain: CHISOU_EXPLAIN_SYSTEM, localExplain: localExplainChisou,
    easier: "「もっとかんたんに」と言われました。その用語や考え方の覚え方を、別の切り口（名前の漢字の意味、対になる用語とのセット、身近な例えなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。地層や化石の問題なら「下ほど古い」「示相＝環境・示準＝時代」など1行で結びつけて。天気や天体の話には立ち入らないで。",
  },
};
const RIKA_UNIT_KEYS = ["kansatsu", "shokubutsu", "doubutsu", "busshitsu", "kitai", "suiyoueki", "joutai", "hikari", "oto", "chikara", "kazan", "jishin", "chisou"];

/* ---- 社会 ---- */
const SHAKAI_UNITS = {
  sekai: {
    name: "世界の姿", bossName: SUBJECT_META.shakai.bossName, bossImg: "boss_01_lost_meridian", tokens: SUBJECT_META.shakai.tokens,
    gen: genShakaiProblem, explain: SHAKAI_EXPLAIN_SYSTEM, localExplain: localExplainShakai,
    easier: "「もっとかんたんに」と言われました。その用語の覚え方を、別の切り口（言葉の意味、地球儀や地図でのイメージ、対になる知識とのセットなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。政治や歴史の話には立ち入らないで。",
  },
  nihon: {
    name: "日本の姿", bossName: "ロスト・アーキペラゴ", bossImg: "boss_02_lost_archipelago", tokens: ["135°", "12海里", "200海里", "県", "島", "時差", "東", "西"],
    gen: genNihonProblem, explain: NIHON_EXPLAIN_SYSTEM, localExplain: localExplainNihon,
    easier: "「もっとかんたんに」と言われました。その用語やできごとの覚え方を、別の切り口（言葉の意味、地図や年表でのイメージ、対になる知識とのセット、語呂合わせなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。時差の問題なら「経度の差÷15」の手順で。政治的な意見は言わないで。",
  },
  kankyou: {
    name: "人々の生活と環境", bossName: "ストーム・ノマド", bossImg: "boss_03_storm_nomad", tokens: ["熱帯", "温帯", "亜寒帯", "寒帯", "砂漠", "ゲル", "米", "祈"],
    gen: (lv) => genTableProblem(KANKYOU_DATA, lv), explain: KANKYOU_EXPLAIN_SYSTEM, localExplain: localExplainKankyou,
    easier: "「もっとかんたんに」と言われました。その用語やできごとの覚え方を、別の切り口（言葉の意味、地図や年表でのイメージ、対になる知識とのセット、語呂合わせなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。宗教は事実だけを伝え、よしあしは言わないで。",
  },
  shochiiki: {
    name: "アジア州", bossName: "モンスーン・タイガー", bossImg: "boss_04_monsoon_tiger", tokens: ["季節風", "米", "ICT", "石油", "茶", "綿花", "ASEAN", "川"],
    gen: (lv) => genTableProblem(SHOCHIIKI_DATA, lv), explain: SHOCHIIKI_EXPLAIN_SYSTEM, localExplain: localExplainShochiiki,
    easier: "「もっとかんたんに」と言われました。その用語やできごとの覚え方を、別の切り口（言葉の意味、地図や年表でのイメージ、対になる知識とのセット、語呂合わせなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。事実だけを伝え、政治的な意見やよしあしは言わないで。",
  },
  europe: {
    name: "ヨーロッパ州", bossName: "ユニオン・グリフォン", bossImg: "boss_05_union_griffon", tokens: ["EU", "€", "偏西風", "小麦", "酪農", "川", "星", "風"],
    gen: (lv) => genTableProblem(EUROPE_DATA, lv), explain: EUROPE_EXPLAIN_SYSTEM, localExplain: localExplainEurope,
    easier: "「もっとかんたんに」と言われました。その用語やできごとの覚え方を、別の切り口（言葉の意味、地図や年表でのイメージ、対になる知識とのセット、語呂合わせなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。事実だけを伝え、政治的な意見やよしあしは言わないで。",
  },
  africa: {
    name: "アフリカ州", bossName: "デザート・ライオン", bossImg: "boss_06_desert_lion", tokens: ["砂漠", "川", "カカオ", "金", "銅", "石油", "AU", "草原"],
    gen: (lv) => genTableProblem(AFRICA_DATA, lv), explain: AFRICA_EXPLAIN_SYSTEM, localExplain: localExplainAfrica,
    easier: "「もっとかんたんに」と言われました。その用語やできごとの覚え方を、別の切り口（言葉の意味、地図や年表でのイメージ、対になる知識とのセット、語呂合わせなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。事実だけを伝え、政治的な意見やよしあしは言わないで。",
  },
  kitaamerica: {
    name: "北アメリカ州", bossName: "トルネード・バイソン", bossImg: "boss_07_tornado_bison", tokens: ["五大湖", "小麦", "綿花", "ICT", "$", "竜巻", "牛", "湖"],
    gen: (lv) => genTableProblem(KITAAMERICA_DATA, lv), explain: KITAAMERICA_EXPLAIN_SYSTEM, localExplain: localExplainKitaamerica,
    easier: "「もっとかんたんに」と言われました。その用語やできごとの覚え方を、別の切り口（言葉の意味、地図や年表でのイメージ、対になる知識とのセット、語呂合わせなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。政治的な意見は言わないで。",
  },
  minamiamerica: {
    name: "南アメリカ州", bossName: "エメラルド・ジャガー", bossImg: "boss_08_emerald_jaguar", tokens: ["銅", "森", "牛", "大豆", "コーヒー", "赤道", "川", "祭"],
    gen: (lv) => genTableProblem(MINAMIAMERICA_DATA, lv), explain: MINAMIAMERICA_EXPLAIN_SYSTEM, localExplain: localExplainMinamiamerica,
    easier: "「もっとかんたんに」と言われました。その用語やできごとの覚え方を、別の切り口（言葉の意味、地図や年表でのイメージ、対になる知識とのセット、語呂合わせなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。事実だけを伝え、政治的な意見やよしあしは言わないで。",
  },
  oceania: {
    name: "オセアニア州", bossName: "コーラル・シャーク", bossImg: "boss_09_coral_shark", tokens: ["羊", "石炭", "鉄", "珊瑚", "海", "島", "岩", "牛"],
    gen: (lv) => genTableProblem(OCEANIA_DATA, lv), explain: OCEANIA_EXPLAIN_SYSTEM, localExplain: localExplainOceania,
    easier: "「もっとかんたんに」と言われました。その用語やできごとの覚え方を、別の切り口（言葉の意味、地図や年表でのイメージ、対になる知識とのセット、語呂合わせなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。事実だけを伝え、政治的な意見やよしあしは言わないで。",
  },
  kodai: {
    name: "世界の古代文明と宗教", bossName: "エンシェント・クラウン", bossImg: "boss_10_ancient_crown", tokens: ["石器", "文明", "文字", "暦", "絹", "神殿", "宗教", "世紀"],
    gen: (lv) => genTableProblem(KODAI_DATA, lv), explain: KODAI_EXPLAIN_SYSTEM, localExplain: localExplainKodai,
    easier: "「もっとかんたんに」と言われました。その用語やできごとの覚え方を、別の切り口（言葉の意味、地図や年表でのイメージ、対になる知識とのセット、語呂合わせなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。宗教は事実だけを伝え、よしあしは言わないで。",
  },
  jomon: {
    name: "縄文から古墳", bossName: "クレイ・ガーディアン", bossImg: "boss_11_clay_guardian", tokens: ["土偶", "貝塚", "稲作", "銅鐸", "金印", "古墳", "はにわ", "大王"],
    gen: (lv) => genTableProblem(JOMON_DATA, lv), explain: JOMON_EXPLAIN_SYSTEM, localExplain: localExplainJomon,
    easier: "「もっとかんたんに」と言われました。その用語やできごとの覚え方を、別の切り口（言葉の意味、地図や年表でのイメージ、対になる知識とのセット、語呂合わせなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。飛鳥時代より後の話には立ち入らないで。",
  },
  asuka: {
    name: "飛鳥・奈良", bossName: "クリムゾン・ドラゴン", bossImg: "boss_12_crimson_dragon", tokens: ["645", "710", "大仏", "律令", "法隆寺", "都", "租", "和歌"],
    gen: (lv) => genTableProblem(ASUKA_DATA, lv), explain: ASUKA_EXPLAIN_SYSTEM, localExplain: localExplainAsuka,
    easier: "「もっとかんたんに」と言われました。その用語やできごとの覚え方を、別の切り口（言葉の意味、地図や年表でのイメージ、対になる知識とのセット、語呂合わせなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。平安時代より後の話には立ち入らないで。",
  },
  heian: {
    name: "平安", bossName: "ミッドナイト・オーガ", bossImg: "boss_13_midnight_ogre", tokens: ["794", "平安京", "かな", "摂関", "荘園", "和歌", "十二単", "寝殿"],
    gen: (lv) => genTableProblem(HEIAN_DATA, lv), explain: HEIAN_EXPLAIN_SYSTEM, localExplain: localExplainHeian,
    easier: "「もっとかんたんに」と言われました。その用語やできごとの覚え方を、別の切り口（言葉の意味、地図や年表でのイメージ、対になる知識とのセット、語呂合わせなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。鎌倉時代より後の話には立ち入らないで。",
  },
  chusei: {
    name: "武士と鎌倉幕府", bossName: "ショーグン・ファントム", bossImg: "boss_14_shogun_phantom", tokens: ["1185", "1192", "1221", "刀", "幕府", "御恩", "奉公", "禅"],
    gen: (lv) => genTableProblem(CHUSEI_DATA, lv), explain: CHUSEI_EXPLAIN_SYSTEM, localExplain: localExplainChusei,
    easier: "「もっとかんたんに」と言われました。その用語やできごとの覚え方を、別の切り口（言葉の意味、地図や年表でのイメージ、対になる知識とのセット、語呂合わせなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。元寇より後の話には立ち入らないで。",
  },
  muromachi: {
    name: "モンゴルの襲来と室町", bossName: "テンペスト・マスク", bossImg: "boss_15_tempest_mask", tokens: ["1274", "1467", "元", "金閣", "銀閣", "能", "座", "一揆"],
    gen: (lv) => genTableProblem(MUROMACHI_DATA, lv), explain: MUROMACHI_EXPLAIN_SYSTEM, localExplain: localExplainMuromachi,
    easier: "「もっとかんたんに」と言われました。その用語やできごとの覚え方を、別の切り口（言葉の意味、地図や年表でのイメージ、対になる知識とのセット、語呂合わせなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。織田信長より後の話には立ち入らないで。",
  },
  sengoku: {
    name: "ヨーロッパ人との出会いと全国統一", bossName: "アイアン・サムライ", bossImg: "boss_16_iron_samurai", tokens: ["1543", "1582", "鉄砲", "城", "楽市", "検地", "刀狩", "茶"],
    gen: (lv) => genTableProblem(SENGOKU_DATA, lv), explain: SENGOKU_EXPLAIN_SYSTEM, localExplain: localExplainSengoku,
    easier: "「もっとかんたんに」と言われました。その用語やできごとの覚え方を、別の切り口（言葉の意味、地図や年表でのイメージ、対になる知識とのセット、語呂合わせなど）から1つだけ選んで、いちばんやさしく説明して。同じ説明のくり返しは避けて。事実だけを伝え、江戸幕府より後の話には立ち入らないで。",
  },
};
const SHAKAI_UNIT_KEYS = ["sekai", "nihon", "kankyou", "shochiiki", "europe", "africa", "kitaamerica", "minamiamerica", "oceania", "kodai", "jomon", "asuka", "heian", "chusei", "muromachi", "sengoku"];

/* 試練の間（単元選択）の一覧。全教科が「科目→試練の間→バトル」（2026-11-21 フェーズ5-0〜）。
   units は単元の表（数学は MATH_UNITS）、keys は部屋の並び順、roomsKey は 40_i18n.jsx の部屋名リストのキー。 */
const SUBJECT_ROOMS = {
  math: { units: MATH_UNITS, keys: MATH_UNIT_KEYS, roomsKey: "rooms" },
  english: { units: ENGLISH_UNITS, keys: ENGLISH_UNIT_KEYS, roomsKey: "englishRooms" },
  kokugo: { units: KOKUGO_UNITS, keys: KOKUGO_UNIT_KEYS, roomsKey: "kokugoRooms" },
  rika: { units: RIKA_UNITS, keys: RIKA_UNIT_KEYS, roomsKey: "rikaRooms" },
  shakai: { units: SHAKAI_UNITS, keys: SHAKAI_UNIT_KEYS, roomsKey: "shakaiRooms" },
};
