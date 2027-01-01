/* ================= 数学の「応用」（Lv5以降の文章題）=================
   文章は手書き、数だけをその場で決める。q（問題文）・a（答え）・v（検算用の式）・why（考え方）をいつも一緒に作る。
   2027-01-01 まではAIに文章と式を書かせていたが、話と式が合わない問題（ビルの階など）が出たためやめた。
   ・0にあたる階がない「ビルの階」のように、数直線とずれる場面は使わない。
   ・neg：答えが負の数でも自然な問題（ダミーに符号ちがいを入れる）。choices があれば、それを使う。 */
const sgn = (n) => (n > 0 ? `+${n}` : `${n}`);
const notEq = (f, x) => { let n; do n = f(); while (n === x); return n; };
function diffs4() { // 差が4つ。合計が4でわり切れる
  for (;;) { const d = [nz(-9, 9), nz(-9, 9), nz(-9, 9), nz(-9, 9)]; if (d.reduce((s, x) => s + x, 0) % 4 === 0) return d; }
}
const fanPair = () => { const deg = pickOne([45, 60, 90, 120]); return [deg, { 45: 4, 60: 6, 90: 2, 120: 3 }[deg]]; }; // 中心角と、半径をその倍数にすれば弧も面積も整数になる数
const expr = (e) => ({ t: "expr", expr: e }), eqn = (e) => ({ t: "eq", eq: e }), sub = (e, k, x) => ({ t: "subst", expr: e, vars: { [k]: x } });

const OYOU_BUN = {
  seifu: [
    () => { const m = -rint(1, 8), u = rint(4, 12), d = rint(3, 14); return { q: `朝の気温は${m}℃で、昼までに${u}℃上がり、そこから夜までに${d}℃下がった。夜の気温は何℃？`, a: m + u - d, neg: true, v: expr(`${m}+${u}-${d}`), why: `上がるのは＋、下がるのは−。${m}+${u}-${d} を計算するよ。` }; },
    () => { const b = rint(5, 8) * 10, d = diffs4(), s = d.reduce((x, y) => x + y, 0); return { q: `4人のテストの得点を、${b}点との差で表すと、${d.map(x => sgn(x) + "点").join("、")}。4人の平均点は何点？`, a: b + s / 4, choices: choices4(b + s / 4, [b - s / 4, b + s, b + s / 4 + 2, b + s / 4 - 2, b + s / 4 + 1, b + s / 4 - 1].filter(x => x > 0 && x <= 100 && x !== b + s / 4)), v: expr(`${b}+(${d.map(fmt).join("+")})÷4`), why: `差の合計は${s}点。4でわって差の平均を出し、${b}点にたすよ。` }; },
    () => { const h = rint(1, 9), l = -rint(2, 12); return { q: `ある日の最高気温は${h}℃、最低気温は${l}℃だった。最高気温は、最低気温より何℃高い？`, a: h - l, v: expr(`${h}-(${l})`), why: `高いほうから低いほうをひく。${h}-(${l}) は ${h}+${-l} と同じだよ。` }; },
    () => { const w = rint(2, 5), l = rint(1, 4), m = rint(2, 6), n = rint(2, 7); return { q: `勝つと${w}点もらえ、負けると${l}点ひかれるゲームをした。0点から始めて${m}回勝ち、${n}回負けた。今は何点？`, a: w * m - l * n, neg: true, v: expr(`${w}×${m}+(-${l})×${n}`), why: `勝った分は ${w}×${m}、負けた分は (-${l})×${n}。この2つをたすよ。` }; },
    () => { const a = rint(2, 9) * 10, b = notEq(() => rint(2, 9) * 10, a); return { q: `家を0mとし、東の方向を正の数で表す。家から東へ${a}m進み、そこから西へ${b}m進んだ。今いる場所は何m？`, a: a - b, neg: true, v: expr(`${a}+(-${b})`), why: `東へ進むのは＋、西へ進むのは−。${a}-${b} を計算するよ。` }; },
    () => { const k = rint(2, 5), t = rint(2, 8); return { q: `水そうの水面が、毎分${k}cmずつ下がっている。今の水面の高さを0cmとすると、${t}分前の高さは何cm？`, a: k * t, neg: true, v: expr(`(-${k})×(-${t})`), why: `下がるのは -${k}、${t}分前は -${t}。(-${k})×(-${t}) で、今より高かったと分かるよ。` }; },
    () => { const h = rint(5, 30), d = rint(3, 20); return { q: `海面から${h}mの高さに鳥がいて、その真下の、海面から${d}mの深さに魚がいる。鳥と魚は何mはなれている？`, a: h + d, v: expr(`${h}-(-${d})`), why: `海面を0mとすると、鳥は+${h}m、魚は-${d}m。${h}-(-${d}) で求めるよ。` }; },
    () => { const b = rint(20, 40), d = [nz(-6, 6), nz(-6, 6), nz(-6, 6)]; return { q: `月曜に本が${b}冊売れた。前の日との差は、火曜が${sgn(d[0])}冊、水曜が${sgn(d[1])}冊、木曜が${sgn(d[2])}冊。木曜は何冊売れた？`, a: b + d[0] + d[1] + d[2], v: expr(`${b}+${d.map(fmt).join("+")}`), why: `前の日との差だから、月曜の${b}冊に3日分の差を順番にたすよ。` }; },
    () => { const g = rint(5, 25), k = rint(2, 8); return { q: `気温は、1km高くなるごとに6℃ずつ下がるとする。地上の気温が${g}℃のとき、地上から${k}kmの高さの気温は何℃？`, a: g - 6 * k, neg: true, v: expr(`${g}+(-6)×${k}`), why: `${k}km高くなると、6×${k}＝${6 * k}℃下がる。${g}-${6 * k} を計算するよ。` }; },
    () => { const s = -rint(1, 9), r = rint(3, 12), l = rint(3, 12); return { q: `数直線の上で、${s}の点から右に${r}進み、そこから左に${l}進んだ。着いた点が表す数は？`, a: s + r - l, neg: true, v: expr(`${s}+${r}-${l}`), why: `右に進むのは＋、左に進むのは−。${s}+${r}-${l} を計算するよ。` }; },
  ],
  moji: [
    () => { const p = rint(10, 18) * 10, d = rint(9, 16) * 10, x = rint(2, 7); return { q: `1個${p}円のパンをx個と、${d}円のジュースを1本買う。x=${x}のとき、代金は何円？`, a: p * x + d, v: sub(`${p}x+${d}`, "x", x), why: `代金は (${p}x+${d}) 円。x に ${x} を入れるよ。` }; },
    () => { const p = rint(8, 15) * 10, x = rint(2, 6); return { q: `1本${p}円のペンをx本買い、1000円を出した。x=${x}のとき、おつりは何円？`, a: 1000 - p * x, v: sub(`1000-${p}x`, "x", x), why: `おつりは (1000-${p}x) 円。x に ${x} を入れるよ。` }; },
    () => { const P = rint(12, 24) * 10, k = rint(8, 15), x = rint(3, 7); return { q: `${P}ページの本を、1日に${k}ページずつx日間読んだ。x=${x}のとき、残りは何ページ？`, a: P - k * x, v: sub(`${P}-${k}x`, "x", x), why: `残りは (${P}-${k}x) ページ。x に ${x} を入れるよ。` }; },
    () => { const b = rint(5, 15), a = notEq(() => rint(3, 12), b); return { q: `縦がacm、横が${b}cmの長方形がある。a=${a}のとき、まわりの長さは何cm？`, a: 2 * (a + b), v: sub(`2(a+${b})`, "a", a), why: `縦と横が2つずつあるから 2(a+${b}) cm。a に ${a} を入れるよ。` }; },
    () => { const g = rint(5, 25), x = rint(2, 8); return { q: `地上の気温が${g}℃のとき、地上からxkmの高さの気温は(${g}-6x)℃とする。x=${x}のとき、気温は何℃？`, a: g - 6 * x, neg: true, v: sub(`${g}-6x`, "x", x), why: `-6x は -6×${x}。先にかけ算をしてから、${g} とたすよ。` }; },
    () => { const x = rint(4, 15); return { q: `マッチ棒で正三角形を横につなげてx個作ると、マッチ棒は(2x+1)本いる。x=${x}のとき、マッチ棒は何本いる？`, a: 2 * x + 1, v: sub("2x+1", "x", x), why: `2x は 2×${x}。それに1をたすよ。` }; },
    () => { const s = pickOne([60, 65, 70, 75, 80]), r = rint(2, 9) * 100, x = rint(5, 12); return { q: `家から駅まで、分速${s}mでx分歩くと、残りが${r}mになった。x=${x}のとき、家から駅までは何m？`, a: s * x + r, v: sub(`${s}x+${r}`, "x", x), why: `歩いた道のりは ${s}x m。残りの ${r}m をたすよ。` }; },
    () => { const n = rint(40, 60), k = rint(3, 4), x = rint(5, 9); return { q: `みかんが${n}個ある。x人に${k}個ずつ配る。x=${x}のとき、残りは何個？`, a: n - k * x, v: sub(`${n}-${k}x`, "x", x), why: `残りは (${n}-${k}x) 個。x に ${x} を入れるよ。` }; },
  ],
  houtei: [
    () => { const x = nz(-6, 12), k = rint(2, 6), b = rint(2, 9); return { q: `ある数を${k}倍して${b}をたすと、${k * x + b}になる。ある数はいくつ？`, a: x, neg: true, v: eqn(`${k}x+${b}=${k * x + b}`), why: `ある数を x とすると ${k}x+${b}=${k * x + b}。` }; },
    () => { const x = rint(2, 8), p = rint(8, 15) * 10, n = rint(10, 20) * 10; return { q: `1本${p}円のペンを何本かと、${n}円のノートを1冊買うと、代金は${p * x + n}円だった。ペンは何本買った？`, a: x, v: eqn(`${p}x+${n}=${p * x + n}`), why: `ペンを x 本とすると ${p}x+${n}=${p * x + n}。` }; },
    () => { const k = rint(3, 6), r = rint(2, 9), s = rint(1, 6); return { q: `あめを何人かの子どもに配る。1人に${k}個ずつだと${r}個あまり、${k + 1}個ずつだと${s}個たりない。子どもは何人？`, a: r + s, v: eqn(`${k}x+${r}=${k + 1}x-${s}`), why: `子どもを x 人とすると、あめの数は ${k}x+${r} とも ${k + 1}x-${s} とも表せる。この2つは等しいよ。` }; },
    () => { const k = rint(2, 3), c2 = k === 3 ? rint(13, 18) : rint(24, 30), x = rint(1, 8), c = c2 - x, f = k * c2 - x; return { q: `今、父は${f}才、子は${c}才。父の年れいが、子の年れいのちょうど${k}倍になるのは何年後？`, a: x, v: eqn(`${f}+x=${k}(${c}+x)`), why: `x 年後は、2人とも x 才ふえる。${f}+x=${k}(${c}+x) を解くよ。` }; },
    () => { const x = rint(3, 20); return { q: `連続する3つの整数の和が${3 * x + 3}になる。いちばん小さい整数は？`, a: x, v: eqn(`x+(x+1)+(x+2)=${3 * x + 3}`), why: `いちばん小さい数を x とすると、3つの数は x、x+1、x+2 だよ。` }; },
    () => { const x = rint(10, 40), d = rint(4, 20); return { q: `長さ${2 * x + d}cmのリボンを2本に切る。長いほうが短いほうより${d}cm長いとき、短いほうは何cm？`, a: x, v: eqn(`x+(x+${d})=${2 * x + d}`), why: `短いほうを x cm とすると、長いほうは (x+${d}) cm。合わせて ${2 * x + d}cm だよ。` }; },
    () => { const [v1, v2, m] = pickOne([[60, 80, 3], [60, 90, 2], [50, 75, 2], [60, 75, 4]]), t0 = rint(3, 6); return { q: `弟が家を出た${t0}分後に、姉が同じ道を追いかけた。弟は分速${v1}m、姉は分速${v2}m。姉は出発して何分後に追いつく？`, a: m * t0, v: eqn(`${v2}x=${v1}(x+${t0})`), why: `姉が x 分進む間に、弟は (x+${t0}) 分進んでいる。追いつくとき、2人の道のりは等しいよ。` }; },
    () => { const x = rint(4, 15), d = rint(2, 8); return { q: `横が縦より${d}cm長い長方形がある。まわりの長さが${2 * (2 * x + d)}cmのとき、縦は何cm？`, a: x, v: eqn(`2(x+x+${d})=${2 * (2 * x + d)}`), why: `縦を x cm とすると、横は (x+${d}) cm。まわりの長さは、縦と横の和の2倍だよ。` }; },
    () => { const p = pickOne([120, 130, 150]), r = pickOne([40, 50, 60]), n = rint(8, 12), x = rint(2, n - 2); return { q: `1個${p}円のりんごと、1個${r}円のみかんを合わせて${n}個買うと、代金は${p * x + r * (n - x)}円だった。りんごは何個？`, a: x, v: eqn(`${p}x+${r}(${n}-x)=${p * x + r * (n - x)}`), why: `りんごを x 個とすると、みかんは (${n}-x) 個だよ。` }; },
    () => { const x = rint(2, 10), a = rint(3, 5) * 100, d = rint(1, 2) * 100, B = rint(5, 15) * 100, A = B + d * x; return { q: `貯金が兄は${A}円、弟は${B}円ある。毎月、兄は${a}円、弟は${a + d}円ずつ貯金すると、何か月後に同じ金額になる？`, a: x, v: eqn(`${A}+${a}x=${B}+${a + d}x`), why: `x か月後の貯金は、兄が (${A}+${a}x) 円、弟が (${B}+${a + d}x) 円だよ。` }; },
  ],
  hirei: [
    () => { const x1 = rint(2, 6), k = rint(2, 5) * 5, x2 = notEq(() => rint(3, 12), x1); return { q: `針金${x1}mの重さをはかると${x1 * k}gだった。同じ針金${x2}mの重さは何g？`, a: k * x2, v: { t: "hirei_y2", x1, y1: x1 * k, x2 }, why: `重さは長さに比例する。1mの重さは ${x1 * k}÷${x1}＝${k}g だよ。` }; },
    () => { const x1 = rint(2, 6), k = rint(2, 5), x2 = notEq(() => rint(3, 12), x1); return { q: `直方体の空の水そうに一定の割合で水を入れると、${x1}分で深さが${x1 * k}cmになった。入れ始めて${x2}分後の深さは何cm？`, a: k * x2, v: { t: "hirei_y2", x1, y1: x1 * k, x2 }, why: `深さは時間に比例する。1分に ${x1 * k}÷${x1}＝${k}cm ふえるよ。` }; },
    () => { const x1 = rint(2, 6), k = rint(10, 20), x2 = notEq(() => rint(3, 12), x1); return { q: `ガソリン${x1}Lで${x1 * k}km走る自動車がある。同じように走ると、${x2}Lでは何km走る？`, a: k * x2, v: { t: "hirei_y2", x1, y1: x1 * k, x2 }, why: `走る道のりはガソリンの量に比例する。1Lでは ${x1 * k}÷${x1}＝${k}km 走るよ。` }; },
    () => { const n1 = pickOne([10, 20]), k = rint(2, 5), n2 = notEq(() => rint(3, 12) * 5, n1); return { q: `同じくぎ${n1}本の重さは${n1 * k}gだった。このくぎが${n2 * k}g分あるとき、くぎは何本？`, a: n2, v: { t: "hirei_y2", x1: n1 * k, y1: n1, x2: n2 * k }, why: `重さは本数に比例する。1本の重さは ${n1 * k}÷${n1}＝${k}g だよ。` }; },
    () => { const g = rint(6, 12), m = rint(2, 5), n = notEq(() => rint(2, 5), m), k = rint(2, 6); return { q: `歯の数が${g * m}の歯車Aと、${g * n}の歯車Bがかみ合っている。Aが${n * k}回転すると、Bは何回転する？`, a: m * k, v: { t: "hanpi_y2", x1: g * m, y1: n * k, x2: g * n }, why: `かみ合って進む歯の数は同じ。${g * m}×${n * k} を ${g * n} でわるよ。` }; },
    () => { const g = rint(1, 2), m = rint(2, 5), n = notEq(() => rint(2, 5), m), k = rint(2, 5); return { q: `${g * m}人ですると${n * k}日かかる仕事がある。どの人も1日に同じ量をするとき、${g * n}人では何日かかる？`, a: m * k, v: { t: "hanpi_y2", x1: g * m, y1: n * k, x2: g * n }, why: `日数は人数に反比例する。仕事全体は ${g * m}×${n * k}＝${g * m * n * k}人分。それを ${g * n}人でわるよ。` }; },
    () => { const m = rint(3, 5), n = notEq(() => rint(3, 5), m), k = rint(2, 6); return { q: `家から駅まで、分速${20 * m}mで進むと${n * k}分かかる。分速${20 * n}mで進むと、何分かかる？`, a: m * k, v: { t: "hanpi_y2", x1: 20 * m, y1: n * k, x2: 20 * n }, why: `道のりが同じなら、時間は速さに反比例する。道のりは ${20 * m}×${n * k}＝${20 * m * n * k}m だよ。` }; },
  ],
  heimen: [
    () => { const r = rint(3, 20); return { q: `半径${r}mの円の形をした池がある。池のまわりの長さは何m？`, pi: 2 * r, v: { t: "circ_len", r }, why: `円周は 2π×半径。2π×${r} だよ。` }; },
    () => { const r = rint(3, 12); return { q: `直径${2 * r}cmの円の形をしたピザがある。このピザの面積は何cm²？`, pi: r * r, v: { t: "circ_area", r }, why: `半径は直径の半分で ${r}cm。面積は π×半径×半径だよ。` }; },
    () => { const [deg, s] = fanPair(), r = s * rint(1, 4) * (s === 2 ? 2 : 1); return { q: `半径${r}cm、中心角${deg}°のおうぎ形に切った紙がある。まるい部分（弧）の長さは何cm？`, pi: 2 * r * deg / 360, v: { t: "arc", r, deg }, why: `弧の長さは、円周 2π×${r} の ${deg}/360 だよ。` }; },
    () => { const [deg, s] = fanPair(), r = s * rint(1, 3) * (s === 2 ? 2 : 1); return { q: `半径${r}mの円の形をした花だんのうち、中心角${deg}°のおうぎ形の部分に花を植えた。花を植えた面積は何m²？`, pi: r * r * deg / 360, v: { t: "sector", r, deg }, why: `おうぎ形の面積は、円の面積 π×${r}×${r} の ${deg}/360 だよ。` }; },
    () => { const [deg, s] = fanPair(), r = s * rint(2, 4), k = 2 * r * deg / 360; return { q: `半径${r}cmのおうぎ形のせんすを開くと、弧の長さが${piStr(k)}cmになった。中心角は何度？`, a: deg, choices: choices4(deg, shuffle([30, 45, 60, 90, 120, 135, 150, 180].filter(x => x !== deg))), v: { t: "deg_from_arc", r, k }, why: `円周は ${2 * r}πcm。弧がその何分のいくつかを考えて、360°にかけるよ。` }; },
    () => { const [min, s] = pickOne([[10, 3], [15, 2], [20, 3]]), r = s * rint(2, 5), deg = min * 6; return { q: `長さ${r}cmの時計の長針がある。${min}分間に、長針の先が動く長さは何cm？`, pi: 2 * r * deg / 360, v: { t: "arc", r, deg }, why: `長針は60分で360°まわるから、${min}分で${deg}°。半径${r}cmの弧の長さを求めるよ。` }; },
  ],
  kukan: [
    () => { const a = pickOne([10, 15, 20]), b = pickOne([20, 25, 30]), c = pickOne([10, 12, 15]); return { q: `内側の縦が${a}cm、横が${b}cm、深さが${c}cmの直方体の水そうがある。いっぱいまで入れると、水は何cm³？`, a: a * b * c, v: { t: "vol_cuboid", a, b, c }, why: `直方体の体積は、縦×横×高さ。${a}×${b}×${c} だよ。` }; },
    () => { const r = rint(2, 5), h = rint(5, 12); return { q: `底面の直径が${2 * r}cm、高さが${h}cmの円柱の形をした缶がある。この缶の体積は何cm³？`, pi: r * r * h, v: { t: "vol_cyl", r, h }, why: `底面の半径は直径の半分で ${r}cm。体積は π×${r}×${r}×${h} だよ。` }; },
    () => { const r = rint(2, 6), h = rint(2, 4) * 3; return { q: `底面の半径が${r}cm、高さが${h}cmの円錐の形をしたろうそくがある。このろうそくの体積は何cm³？`, pi: r * r * h / 3, v: { t: "vol_cone", r, h }, why: `円錐の体積は、同じ底面と高さの円柱の3分の1だよ。` }; },
    () => { const s = rint(3, 10), h = rint(2, 5) * 3; return { q: `底面が1辺${s}cmの正方形で、高さが${h}cmの正四角錐の置物がある。この置物の体積は何cm³？`, a: s * s * h / 3, v: { t: "vol_pyr", base: s * s, h }, why: `底面積は ${s}×${s}。角錐の体積は、底面積×高さの3分の1だよ。` }; },
    () => { const r = pickOne([3, 6, 9]); return { q: `直径${2 * r}cmの球の形をしたガラス玉がある。このガラス玉の体積は何cm³？`, pi: 4 * r ** 3 / 3, v: { t: "vol_sphere", r }, why: `半径は ${r}cm。球の体積は 4/3×π×半径×半径×半径だよ。` }; },
    () => { const a = rint(3, 12); return { q: `1辺${a}cmの立方体の箱の、すべての面に色をぬる。色をぬる面積は全部で何cm²？`, a: 6 * a * a, v: { t: "surf_cube", a }, why: `立方体の面は6つ。1つの面は ${a}×${a} だよ。` }; },
    () => { const r = rint(2, 6), h = rint(4, 12); return { q: `底面の半径が${r}cm、高さが${h}cmの円柱の積み木の、表面全体に紙をはる。紙をはる面積は何cm²？`, pi: 2 * r * r + 2 * r * h, v: { t: "surf_cyl", r, h }, why: `底面が2つと、側面が1つ。側面を開くと、横の長さが円周 2π×${r} の長方形になるよ。` }; },
    () => { const r = rint(2, 10); return { q: `半径${r}cmの球の形をしたボールがある。このボールの表面積は何cm²？`, pi: 4 * r * r, v: { t: "surf_sphere", r }, why: `球の表面積は 4π×半径×半径だよ。` }; },
  ],
  data: [
    () => { const m = rint(22, 32); let d, e; do { d = [rint(-6, 6), rint(-6, 6), rint(-6, 6), rint(-6, 6)]; e = -d.reduce((s, x) => s + x, 0); } while (Math.abs(e) > 9); const vals = [...d, e].map(x => m + x); return { q: `5人の握力をはかると、${vals.join("、")}（kg）だった。平均値は何kg？`, a: m, v: { t: "mean", vals }, why: `5つの値を全部たして、5でわるよ。` }; },
    () => { const vals = Array.from({ length: 6 }, () => rint(12, 28)); if (Math.max(...vals) === Math.min(...vals)) vals[0] += 3; return { q: `6日間の最高気温は、${vals.join("、")}（℃）だった。分布の範囲は何℃？`, a: Math.max(...vals) - Math.min(...vals), v: { t: "range", vals }, why: `範囲は、最大値から最小値をひいた差だよ。` }; },
    () => { const vals = Array.from({ length: 7 }, () => rint(1, 15)), s = vals.slice().sort((x, y) => x - y); return { q: `7人が1か月に読んだ本は、${vals.join("、")}（冊）だった。中央値は何冊？`, a: s[3], v: { t: "median", vals }, why: `小さい順に並べると、${s.join("、")}。まん中の4番目を見るよ。` }; },
    () => { let s; do s = Array.from({ length: 6 }, () => rint(5, 30)).sort((x, y) => x - y); while ((s[2] + s[3]) % 2 || s[2] === s[3]); const vals = shuffle(s); return { q: `6人の通学時間は、${vals.join("、")}（分）だった。中央値は何分？`, a: (s[2] + s[3]) / 2, v: { t: "median", vals }, why: `小さい順に並べると、${s.join("、")}。まん中の2つ、${s[2]}と${s[3]}の平均だよ。` }; },
    () => { const total = pickOne([20, 25, 40, 50]), c = total === 40 ? rint(2, 10) * 2 : rint(3, Math.floor(total / 2)); return { q: `${total}人の通学時間を調べると、10分以上20分未満の階級に${c}人いた。この階級の相対度数は？`, dec: c / total, v: { t: "rel", c, total }, why: `相対度数は、その階級の度数÷全体の度数。${c}÷${total} だよ。` }; },
    () => { const n = pickOne([100, 200, 500]), k = n / 100 * rint(15, 45); return { q: `びんのふたを${n}回投げると、表が${k}回出た。表が出る確率は、およそいくつと考えられる？`, dec: k / n, v: { t: "prob", k, n }, why: `何回も投げたときの、表が出た割合を確率と考える。${k}÷${n} だよ。` }; },
  ],
};

/* 1問つくる。同じ話が続かないように、単元ごとに直前の3つは出さない */
const OYOU_LAST = {};
function genOyouBun(unitKey) {
  const list = OYOU_BUN[unitKey], last = OYOU_LAST[unitKey] || (OYOU_LAST[unitKey] = []);
  const i = pickOne(list.map((_, n) => n).filter(n => !last.includes(n)));
  last.unshift(i); last.length = Math.min(last.length, 3);
  const { q, a, v, why, pi, dec, neg, choices } = list[i]();
  const base = { q, v, why, kind: "応用", text: true, ui: "choice" };
  if (pi !== undefined) return { ...base, a: piStr(pi), type: "text", choices: piChoices(pi, [pi * 2, pi + 2, Math.max(1, pi - 2), pi * 3]) };
  if (dec !== undefined) {
    const d = Math.round(dec * 100) / 100, r2 = (x) => Math.round(x * 100) / 100;
    return { ...base, a: d, type: "number", choices: choices4(d, [r2(1 - d), r2(d + 0.1), r2(Math.max(0.01, d - 0.1)), r2(d + 0.2)].filter(x => x > 0 && x < 1 && x !== d)) };
  }
  if (choices) return { ...base, a, type: "number", choices };
  if (neg) return { ...base, a, type: "number", choices: makeChoices(a) };
  const step = Math.max(1, Math.round(a / 10)); // 答えが負の数にならない話なので、ダミーも正の数だけにする
  return { ...base, a, type: "number", choices: choices4(a, [a + step, a - step, a * 2, Math.round(a / 2), a + 2 * step, a - 2 * step].filter(x => x > 0 && x !== a)) };
}
