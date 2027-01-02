/* ===========================================================================
   りのじかる 問題の自動チェック（フェーズ3）
   ---------------------------------------------------------------------------
   src/ を build.mjs と同じ順につないで Node 上で読み込み、全教科・全単元の
   「問題をつくる関数」を Lv1〜8 で何百回も呼んで、次のことを調べます。

   ・4択：選択肢がちょうど4つ／同じ選択肢が2つない／正解がちょうど1つ入っている
   ・4択（文字の問題）：選択肢が6文字以内（バトル画面で折り返さない長さ）
   ・強調する言葉（mark）が、問題文の中にちょうど1回だけ出てくる
   ・ならべかえ：札をつなぐと正解の文になる
   ・数学：問題文の式を実際に計算して、答え（a）と合っている
           方程式は、答えを代入すると左辺＝右辺になる
   ・データ表：同じ問題が2回入っていない
   ・バトルのルール：コンボのダメージ／全問正解なら5問で勝てる／ピンチとチャンスの条件
   ・魔法：ヒントとふたつ消すが正解を消さない／ならべかえのヒントの札が正しい／
           会心は2倍／MP・レベル・回数などの使える条件

   使い方：
     node tools/verify.mjs     … チェックして結果を表示（1つでも問題があれば終了コード1）
   GitHub Actions でも、ビルドの前に毎回これを実行します。問題があると公開されません。
   =========================================================================== */

import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC_DIR = path.join(ROOT, "src");
const LEVELS = [1, 2, 3, 4, 5, 6, 7, 8];
const TRIES = 300; // 1レベルあたりの試行回数

/* ---- src/ を読み込んで評価する（画面は描かないので React は空の代役で足りる）---- */
async function loadApp() {
  const Babel = (await import("@babel/standalone")).default;
  const names = (await readdir(SRC_DIR)).filter(n => n.endsWith(".jsx") || n.endsWith(".js")).sort();
  let src = "";
  for (const n of names) src += (await readFile(path.join(SRC_DIR, n), "utf8")).replace(/\r\n/g, "\n") + "\n\n";
  const header = await readFile(path.join(SRC_DIR, names[0]), "utf8");
  const icons = ((header.match(/import \{([^}]*)\} from "lucide-react"/) || [])[1] || "")
    .split(",").map(s => s.trim()).filter(Boolean);
  src = src.replace(/^import .*$/gm, "").replace(/^export default /gm, "").replace(/\bimport\(/g, "__imp(");
  const code = Babel.transform(src, { presets: ["react"], filename: "rinogical.jsx" }).code;

  const React = { createElement: () => null, Fragment: "Fragment" };
  const hook = () => [undefined, () => {}];
  globalThis.window = globalThis.window || {};
  globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem: () => {}, removeItem: () => {} };
  globalThis.__imp = async () => { throw new Error("verify では外部モジュールを読まない"); };
  const fn = new Function("React", "useState", "useEffect", "useRef", ...icons,
    code + "\n;return (name) => eval(name);");
  return fn(React, hook, () => {}, () => ({ current: null }), ...icons.map(() => () => null));
}

/* ---- 数学の式を計算する（× ÷ ² ³ | | と、2x のような省略したかけ算に対応）---- */
const SUP = { "²": 2, "³": 3, "⁴": 4, "⁵": 5 };
function toJs(expr) {
  let s = expr.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
  s = s.replace(/\|([^|]+)\|/g, "Math.abs($1)");
  s = s.replace(/([a-z])([²³⁴⁵])/g, (m, v, p) => `(${v}**${SUP[p]})`);
  s = s.replace(/(\d+)([²³⁴⁵])/g, (m, d, p) => `(${d}**${SUP[p]})`);
  s = s.replace(/\)([²³⁴⁵])/g, (m, p) => `)**${SUP[p]}`);
  s = s.replace(/(\d)\s*([a-z(])/g, "$1*$2");
  s = s.replace(/\)\s*([a-z(\d])/g, ")*$1");
  return s;
}
function evalExpr(expr, vars = {}) {
  const js = toJs(expr);
  if (/[^\d\s+\-*/().a-zA-Z,]/.test(js.replace(/Math\.abs/g, ""))) throw new Error("計算できない記号: " + expr);
  // eslint-disable-next-line no-new-func
  return Function(...Object.keys(vars), `"use strict"; return (${js});`)(...Object.values(vars));
}
const near = (a, b) => Math.abs(Number(a) - Number(b)) < 1e-9;

/* 数学の問題文の形ごとに、答えを確かめる。確かめられない形は null（チェックしない） */
/* フェーズ5の単元は、問題に v（検算用の材料）を持たせてある。それを使って答えを計算し直す */
const piS = (k) => (k === 1 ? "π" : `${k}π`);
const lineS = (a) => (a === 1 ? "y=x" : a === -1 ? "y=-x" : `y=${a}x`);
const r2v = (x) => Math.round(x * 100) / 100;
const r1v = (x) => Math.round(x * 10) / 10;
const sum = (a) => a.reduce((s, x) => s + x, 0);
function expectFromV(v) {
  const sorted = (a) => a.slice().sort((x, y) => x - y);
  switch (v.t) {
    case "expr": return evalExpr(v.expr);
    case "subst": return evalExpr(v.expr, v.vars);
    case "eq": {
      const sides = String(v.eq).split("=");
      if (sides.length !== 2) return NaN;
      const vs = [...new Set(String(v.eq).match(/[a-z]/g) || [])];
      if (vs.length !== 1) return NaN;
      const x = vs[0], f = (n) => evalExpr(sides[0], { [x]: n }) - evalExpr(sides[1], { [x]: n });
      const f0 = f(0), m = f(1) - f0;
      if (Math.abs(m) < 1e-9 || !near(f(2) - f0, 2 * m) || !near(f(-3) - f0, -3 * m)) return NaN;
      return -f0 / m;
    }
    case "hirei_a": return v.y / v.x;
    case "hirei_y": return v.a * v.x;
    case "hanpi_a": return v.x * v.y;
    case "hanpi_y": return v.a / v.x;
    case "hirei_y2": return (v.y1 / v.x1) * v.x2;
    case "hanpi_y2": return (v.x1 * v.y1) / v.x2;
    case "graph_line": return lineS(v.a);
    case "graph_hyper": return `y=${v.a}/x`;
    case "mean": return sum(v.vals) / v.vals.length;
    case "median": { const s = sorted(v.vals), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; }
    case "mode": { const c = {}; v.vals.forEach(x => (c[x] = (c[x] || 0) + 1)); const mx = Math.max(...Object.values(c)); const ms = Object.keys(c).filter(k => c[k] === mx); return ms.length === 1 ? Number(ms[0]) : NaN; }
    case "range": return Math.max(...v.vals) - Math.min(...v.vals);
    case "rel": return r2v(v.c / v.total);
    case "classmid": return (v.lo + v.hi) / 2;
    case "bars_count": return v.counts[v.i];
    case "bars_modeclass": { const mx = Math.max(...v.counts); if (v.counts.filter(c => c === mx).length !== 1) return NaN; const i = v.counts.indexOf(mx); return (v.edges[i] + v.edges[i + 1]) / 2; }
    case "bars_cum": return sum(v.counts.slice(0, v.i));
    case "bars_total": return sum(v.counts);
    case "prob": return r2v(v.k / v.n);
    case "vol_cuboid": return v.a * v.b * v.c;
    case "vol_cyl": return piS(v.r * v.r * v.h);
    case "vol_cone": { const k = v.r * v.r * v.h / 3; return Number.isInteger(k) ? piS(k) : NaN; }
    case "vol_pyr": { const k = v.base * v.h / 3; return Number.isInteger(k) ? k : NaN; }
    case "vol_sphere": { const k = 4 * v.r ** 3 / 3; return Number.isInteger(k) ? piS(k) : NaN; }
    case "surf_sphere": return piS(4 * v.r * v.r);
    case "surf_cyl": return piS(2 * v.r * v.r + 2 * v.r * v.h);
    case "surf_cube": return 6 * v.a * v.a;
    case "circ_len": return piS(2 * v.r);
    case "circ_area": return piS(v.r * v.r);
    case "arc": { const k = 2 * v.r * v.deg / 360; return Number.isInteger(k) ? piS(k) : NaN; }
    case "sector": { const k = v.r * v.r * v.deg / 360; return Number.isInteger(k) ? piS(k) : NaN; }
    case "deg_from_arc": return 360 * v.k / (2 * v.r);
    // 理科の計算（フェーズ5）
    case "density": return r1v(v.m / v.V);
    case "mass": return r1v(v.d * v.V);
    case "volume": return r1v(v.m / v.d);
    case "conc": return v.s / (v.s + v.w) * 100;
    case "solute": return v.total * v.pct / 100;
    case "water": return v.total - v.total * v.pct / 100;
    case "sound": return v.s * v.sec;
    case "echo": return v.s * v.sec / 2;
    case "spring": return v.per * v.F;
    case "weight": return v.g / 100;
    case "speed": return v.d / v.sec;
    case "time": return v.d / v.s;
    // 社会：時差（日本＝東経135度。答えは24時間表記の「〇時」）
    case "jisa": { const h = v.jp - (135 - v.lon) / 15; return `${((h % 24) + 24) % 24}時`; }
    default: throw new Error("知らない v.t: " + v.t);
  }
}
function checkMath(unit, p) {
  if (p.v) {
    const e = expectFromV(p.v);
    return typeof e === "number" ? near(e, p.a) : String(e) === String(p.a);
  }
  const q = String(p.q).trim();
  if (unit === "houtei") {
    const m = q.match(/^(.+?)\s*=\s*(.+?)\s*を解くと/);
    if (!m) return null;
    return near(evalExpr(m[1], { x: p.a }), evalExpr(m[2], { x: p.a }));
  }
  if (unit === "moji") {
    const m = q.match(/^(.+?)\s*のとき\s*(.+?)\s*の値/);
    if (!m) return null;
    const vars = {};
    for (const part of m[1].split(",")) {
      const mm = part.trim().match(/^([a-z])\s*=\s*(-?\d+)$/);
      if (!mm) return null;
      vars[mm[1]] = Number(mm[2]);
    }
    return near(evalExpr(m[2], vars), p.a);
  }
  if (unit === "seifu") {
    if (!/^[\d\s+\-−×÷()|²³⁴⁵]+$/.test(q)) return null;
    return near(evalExpr(q), p.a);
  }
  return null;
}

const textWidth = (x) => [...String(x)].reduce((w, ch) => w + (ch.charCodeAt(0) < 0x2000 ? 0.6 : 1), 0);

/* 魔法（先生のヒント・ふたつ消す）が、その問題で正しくはたらくか */
function checkSpells(p, where, fails) {
  const sameAns = get("sameAns"), ui = p.ui || "choice";
  if (ui === "choice" || p.type === "number") { // 数字の入力は、ヒントで4択に変わる
    const c = p.choices || get("makeChoices")(p.a);
    if (c.length !== 4 || c.filter(x => sameAns(x, p)).length !== 1) fails.push(`${where} 魔法で使う4択に、正解がちょうど1つ入っていない`);
    for (const n of [1, 2]) {
      const gone = get("pickWrong")(c, p, n);
      if (gone.length !== n || new Set(gone).size !== n) fails.push(`${where} 魔法で消す選択肢が${n}つでない`);
      if (gone.some(x => sameAns(x, p))) fails.push(`${where} 魔法が正解を消した`);
    }
  } else if (ui === "arrange") {
    const w = get("firstTile")(p);
    if (!w || !p.tiles.includes(w) || !(p.a === w || p.a.startsWith(w + " "))) fails.push(`${where} ヒントで出す最初の札がおかしい「${w}」`);
  }
}

/* ---- 1問ぶんのチェック ---- */
function checkProblem(p, where, fails, opt = {}) {
  if (!p || p.a === undefined || p.a === null || p.a === "") { fails.push(`${where} 答え(a)が空`); return; }
  checkSpells(p, where, fails);
  const ui = p.ui || "choice";
  if (ui === "choice") {
    const c = p.choices || [];
    if (c.length !== 4) fails.push(`${where} 選択肢が4つでない（${c.length}個）`);
    if (new Set(c.map(String)).size !== c.length) fails.push(`${where} 選択肢が重複 ${JSON.stringify([...c].map(String).sort())}`);
    if (c.filter(x => String(x) === String(p.a)).length !== 1) fails.push(`${where} 正解が選択肢にちょうど1つ入っていない ${JSON.stringify([...c].map(String).sort())}`);
    // 6文字＝全角6字ぶんの幅。英字・数字・記号（半角）は0.6字ぶんとして数える（"swimming" は 4.8字ぶん）
    if (p.type !== "number") for (const x of c) if (textWidth(x) > 6) fails.push(`${where} 選択肢が6文字をこえる「${x}」`);
  }
  if (ui === "arrange") {
    // 札（"My friends" のように空白入りの札もある）を何かの順にならべて、スペースでつなぐと正解になるか
    const tiles = (p.tiles || []).map(String);
    const target = String(p.a);
    const canBuild = (rest, built) => {
      if (rest.length === 0) return built === target;
      return rest.some((t, i) => {
        const next = built ? built + " " + t : t;
        return target.startsWith(next) && canBuild(rest.filter((_, j) => j !== i), next);
      });
    };
    if (!canBuild(tiles, "")) fails.push(`${where} 札をならべても正解の文にならない`);
  }
  if (p.mark != null && p.mark !== "") {
    const n = String(p.q).split(p.mark).length - 1;
    if (n !== 1) fails.push(`${where} 強調する言葉「${p.mark}」が問題文に${n}回出てくる（1回にする）`);
  }
  if (opt.mathUnit || p.v) { // 数学と、v（検算用の材料）を持つ理科などの計算問題
    try {
      const ok = checkMath(opt.mathUnit, p);
      if (ok === false) fails.push(`${where} 計算すると答えが合わない（a=${p.a}）`);
    } catch (e) { fails.push(`${where} 式を計算できない（${e.message}）`); }
    // 検算用の計算（37_math_oyou_ai.jsx の oyouAnswer）も、同じ答えになるか確かめる
    const OV = get("OYOU_V");
    if (p.v && OV[p.v.t]) {
      const r = get("oyouAnswer")(p.v, Object.keys(OV));
      if (r) {
        const got = r.form === "pi" ? piS(r.a) : r.a;
        if (String(got) !== String(p.a) && !near(Number(got), p.a)) fails.push(`${where} 応用問題用の計算（oyouAnswer）と答えが合わない（${got} と ${p.a}）`);
      }
    }
  }
}

/* ---- データ表の重複チェック ---- */
function checkDuplicates(name, arr, keyOf, fails) {
  if (!Array.isArray(arr)) return;
  const seen = new Map();
  arr.forEach((d, i) => {
    const k = keyOf(d);
    if (seen.has(k)) fails.push(`${name}：${seen.get(k) + 1}番目と${i + 1}番目が同じ問題「${k}」`);
    else seen.set(k, i);
  });
}

/* ---- 本体 ---- */
const ev = await loadApp();
const get = (name) => { try { return ev(name); } catch { return undefined; } };
const fails = [];
const report = [];

// 数学：単元ごと（超基本＝genKihon、標準＝pool の全問）
const MATH_UNITS = get("MATH_UNITS");
/* バトル画面と同じ補い方：type が無ければ数値、選択肢が無ければ makeChoices（4択で確かめる） */
function asBattle(p) {
  p.type = p.type || "number";
  p.ui = "choice";
  if (!p.choices) p.choices = p.type === "number" ? get("makeChoices")(p.a) : [];
  return p;
}
/* 「この円の面積は？」のように文が同じでも、図の数字が違えば別の問題として数える */
const variantKey = (p) => `${p.q}|${p.fig ? JSON.stringify(p.fig) : ""}|${p.a}`;
/* 標準の目標数。フェーズ4の3単元は100通り、フェーズ5の単元は「1単元50問程度」 */
const STD_GOAL = { hirei: 50, heimen: 50, kukan: 50, data: 50 };
for (const key of get("MATH_UNIT_KEYS") || []) {
  const U = MATH_UNITS[key];
  const seen = new Set();
  for (const lv of LEVELS) for (let i = 0; i < TRIES; i++) {
    const p = asBattle(U.genKihon(lv));
    seen.add(variantKey(p));
    checkProblem(p, `数学/${U.name} Lv${lv}「${p.q}」`, fails, { mathUnit: key });
  }
  // 標準（型＋ランダムな数）：答えを検算し、100通り以上あることも確かめる（フェーズ4の目標）
  if (typeof U.genStd === "function") {
    const std = new Set();
    for (const lv of LEVELS) for (let i = 0; i < TRIES; i++) {
      const p = asBattle(U.genStd(lv));
      std.add(variantKey(p));
      checkProblem(p, `数学/${U.name} 標準 Lv${lv}「${p.q}」`, fails, { mathUnit: key });
    }
    const goal = STD_GOAL[key] || 100;
    if (std.size < goal) fails.push(`数学/${U.name}：標準の問題が${std.size}通りしかない（${goal}通り以上にする）`);
    report.push(`数学/${U.name}：標準（型＋数）${std.size}通り`);
  }
  (U.pool || []).forEach((p, i) => {
    const pp = asBattle({ ...p });
    checkProblem(pp, `数学/${U.name} 標準${i + 1}「${p.q}」`, fails, { mathUnit: key });
  });
  checkDuplicates(`数学/${U.name}の標準プール`, U.pool, d => d.q, fails);
  report.push(`数学/${U.name}：超基本 ${seen.size}通り＋標準 ${(U.pool || []).length}問`);
}

// 数学以外：問題をつくる関数をくり返し呼ぶ
const gens = [];
const SUBJECT_NAMES = { english: "英語", kokugo: "国語", rika: "理科", shakai: "社会" };
const ROOMS = get("SUBJECT_ROOMS") || {};
for (const [sk, R] of Object.entries(ROOMS)) {
  if (sk === "math") continue;
  for (const k of R.keys) gens.push([`${SUBJECT_NAMES[sk] || sk}/${R.units[k].name}`, R.units[k].gen]);
}
for (const [name, g] of gens) {
  if (typeof g !== "function") { fails.push(`${name}：問題をつくる関数が見つからない`); continue; }
  const seen = new Set();
  for (const lv of LEVELS) for (let i = 0; i < TRIES; i++) {
    const p = g(lv);
    seen.add(`${p.q}|${p.a}`);
    checkProblem(p, `${name} Lv${lv}「${p.q || p.a}」`, fails);
  }
  report.push(`${name}：${seen.size}通り`);
}

// データ表の重複
const tables = [
  ["KANJI_DATA", d => d.kaki], ["GOI_DATA", d => d.w], ["KIMARI_DATA", d => d.q],
  ["KOBUN_DATA", d => d.q || d.w], ["RIKA_DATA", d => d.q], ["KANSATSU_DATA", d => d.q], ["SHAKAI_DATA", d => d.q],
  ["HIREI_TERMS", d => d.q], ["HEIMEN_TERMS", d => d.q], ["KUKAN_TERMS", d => d.q], ["DATA_TERMS", d => d.q],
  ["WH_DATA", d => d.q],
  ["DOUBUTSU_DATA", d => d.q], ["BUSSHITSU_DATA", d => d.q], ["KITAI_DATA", d => d.q], ["SUIYOUEKI_DATA", d => d.q], ["JOUTAI_DATA", d => d.q],
  ["HIKARI_DATA", d => d.q], ["OTO_DATA", d => d.q], ["CHIKARA_DATA", d => d.q],
  ["KAZAN_DATA", d => d.q], ["JISHIN_DATA", d => d.q], ["CHISOU_DATA", d => d.q],
  ["NIHON_DATA", d => d.q], ["KANKYOU_DATA", d => d.q], ["SHOCHIIKI_DATA", d => d.q], ["EUROPE_DATA", d => d.q], ["AFRICA_DATA", d => d.q], ["KITAAMERICA_DATA", d => d.q], ["MINAMIAMERICA_DATA", d => d.q], ["OCEANIA_DATA", d => d.q], ["KODAI_DATA", d => d.q], ["JOMON_DATA", d => d.q], ["ASUKA_DATA", d => d.q], ["HEIAN_DATA", d => d.q], ["CHUSEI_DATA", d => d.q], ["MUROMACHI_DATA", d => d.q], ["SENGOKU_DATA", d => d.q],
];
for (const [name, keyOf] of tables) checkDuplicates(name, get(name), keyOf, fails);

// 数学の応用（手書き文章題・37_math_oyou.jsx）：
// ①OYOU_BUN の全種類を300回ずつ作り、v から計算した答え（expectFromV）と合うか確かめる
// ②genOyouBun を単元ごとに600回呼び、checkProblem を通す
{
  const OYOU_BUN = get("OYOU_BUN"), genOyouBun = get("genOyouBun");
  if (!OYOU_BUN || typeof genOyouBun !== "function") {
    fails.push("37_math_oyou.jsx の OYOU_BUN または genOyouBun が見つからない");
  } else {
    const keys = [...new Set([...(get("MATH_UNIT_KEYS") || []), ...Object.keys(OYOU_BUN)])];
    for (const key of keys) {
      const U = MATH_UNITS[key], name = U ? U.name : key, list = OYOU_BUN[key] || [];
      if (!list.length) { fails.push(`数学/${name}：OYOU_BUN.${key} が空`); continue; }
      list.forEach((fn, idx) => {
        for (let i = 0; i < 300; i++) {
          const d = fn();
          const ans = d.pi !== undefined ? piS(d.pi) : d.dec !== undefined ? r2v(d.dec) : d.a;
          const where = `数学/${name} 応用[${idx + 1}]「${d.q}」`;
          if (!d.v) { fails.push(`${where} v がない`); continue; }
          if (d.pi !== undefined && !Number.isInteger(d.pi)) fails.push(`${where} pi が整数でない（${d.pi}）`);
          if (d.dec !== undefined && !near(d.dec, r2v(d.dec))) fails.push(`${where} dec が小数第2位をこえる（${d.dec}）`);
          try {
            const e = expectFromV(d.v);
            const ok = typeof e === "number" ? near(e, ans) : String(e) === String(ans);
            if (!ok) fails.push(`${where} v の検算と答えが合わない（expect=${e}, ans=${ans}）`);
          } catch (err) { fails.push(`${where} v を計算できない（${err.message}）`); }
        }
      });
      const seen = new Set();
      for (let i = 0; i < 600; i++) {
        const p = genOyouBun(key);
        seen.add(variantKey(p));
        checkProblem(p, `数学/${name} 応用「${p.q}」`, fails, { mathUnit: key });
      }
      report.push(`数学/${name}：応用 ${list.length}種・${seen.size}通り`);
    }
  }
}

// 検算用の式の計算（37_math_oyou_ai.jsx の mathEval / solveLinear）が正しいか、
// ①決まった式の表 ②正負の数・方程式の問題（答えがわかっている）で確かめる
{
  const E = get("mathEval"), S = get("solveLinear");
  const val = (f) => { try { const r = f(); return r.d === 1 ? String(r.n) : r.n + "/" + r.d; } catch (e) { return "ERR"; } };
  const table = [["(-3)×4+5", "-7"], ["-3²", "-9"], ["(-3)²", "9"], ["(-2)⁴", "16"], ["6÷2x", "1", { x: 3 }], ["2(x+1)", "8", { x: 3 }],
    ["2a²", "18", { a: -3 }], ["0.1+0.2", "3/10"], ["12÷(-4)-(-5)", "2"], ["１２÷３", "4"], ["3+", "ERR"], ["5÷0", "ERR"], ["x+1", "ERR"]];
  for (const [e, want, vars] of table) { const got = val(() => E(e, vars || {})); if (got !== want) fails.push(`式の計算 ${e} が ${got}（正しくは ${want}）`); }
  const eqs = [["3x+5=20", "5"], ["2(x-3)=x+4", "10"], ["x/3+1=4", "9"], ["5x=2x-9", "-3"], ["x²=4", "ERR"], ["2x=2x", "ERR"], ["x+y=3", "ERR"]];
  for (const [e, want] of eqs) { const got = val(() => S(e)); if (got !== want) fails.push(`方程式 ${e} の解が ${got}（正しくは ${want}）`); }
  const U = get("MATH_UNITS"), rint = get("rint");
  for (const g of [U.seifu.genKihon, U.seifu.genStd]) for (let i = 0; i < 600; i++) {
    const p = g(rint(1, 8)); const q = String(p.q).replace(/\s*=\s*$/, "");
    let r; try { r = E(q); } catch (e) { continue; } // 文章の問題は飛ばす
    if (r.d !== 1 || r.n !== p.a) { fails.push(`式の計算が正負の数の問題と合わない：${q}（${r.n}/${r.d}、答えは ${p.a}）`); break; }
  }
  for (const g of [U.houtei.genKihon, U.houtei.genStd]) for (let i = 0; i < 600; i++) {
    const p = g(rint(1, 8)); let r; try { r = S(String(p.q).replace(/を解くと.*$/, "")); } catch (e) { continue; }
    if (r.d !== 1 || r.n !== p.a) { fails.push(`方程式の計算が問題と合わない：${p.q}（${r.n}/${r.d}、答えは ${p.a}）`); break; }
  }
}

// バトルのルール（73_battle_rules.jsx）：コンボのダメージと、全問正解なら5問で勝てること。決定は docs/game-design.md
{
  const dmg = get("hitDamage"), want = [25, 30, 35, 35, 35];
  want.forEach((w, i) => { if (dmg(i + 1) !== w) fails.push(`コンボ${i + 1}のダメージが ${dmg(i + 1)}（正しくは ${w}）`); });
  let hp = get("BOSS_HP"), n = 0;
  while (hp > 0 && n < 99) hp -= dmg(++n);
  if (n !== 5) fails.push(`全問正解で勝つまで ${n}問（正しくは 5問）`);
  // 演出の条件：ピンチ＝あと1問まちがえると負け、チャンス＝次の正解で倒せる（コンボ込み）
  const pinch = get("isPinch"), chance = get("isChance");
  for (const [h, w] of [[100, false], [40, false], [20, true], [0, false]]) if (pinch(h) !== w) fails.push(`HP${h}のピンチ判定が ${pinch(h)}`);
  for (const [b, c, w] of [[25, 0, true], [30, 0, false], [30, 1, true], [35, 1, false], [35, 2, true], [0, 3, false]]) if (chance(b, c) !== w) fails.push(`ボスHP${b}・${c}コンボのチャンス判定が ${chance(b, c)}`);
  // MPと魔法：会心は2倍、盾の間はピンチにしない、使える条件
  if (dmg(1, true) !== 50 || dmg(3, true) !== 70) fails.push("会心の一撃のダメージが2倍でない");
  if (pinch(20, true)) fails.push("盾があるのにピンチになる");
  if (!chance(70, 2, true) || chance(71, 2, true)) fails.push("会心込みのチャンス判定がおかしい");
  if (get("topLevel")({ math: { level: 2 }, rika: { level: 7 } }) !== 7) fails.push("いちばん高いレベルの計算がおかしい");
  if (get("newSpells")(4, 5).map(s => s.id).join() !== "shield") fails.push("新しく覚えた魔法の判定がおかしい");
  const SP = Object.fromEntries(get("SPELLS").map(s => [s.id, s])), cast = get("canCast");
  const base = { level: 10, mp: 3, used: {}, helped: false, mode: "choice", shield: false, crit: false };
  for (const [id, st, w] of [["hint", {}, true], ["hint", { mp: 0 }, false], ["hint", { used: { hint: 2 } }, false], ["hint", { helped: true }, false],
    ["hint", { mode: "input" }, true], ["erase2", {}, true], ["erase2", { mode: "input" }, false], ["erase2", { helped: true }, false], ["erase2", { level: 2 }, false],
    ["shield", {}, true], ["shield", { mp: 1 }, false], ["shield", { shield: true }, false], ["crit", {}, true], ["crit", { level: 9 }, false], ["crit", { mp: 2 }, false]])
    if (cast(SP[id], { ...base, ...st }) !== w) fails.push(`魔法 ${id} を使えるかの判定がおかしい ${JSON.stringify(st)}`);
  // XPとレベルアップの計算（1か所にまとめた関数が、今のレベル×3の速さを保つこと）
  const xpNeed = get("xpNeed"), xpProgress = get("xpProgress"), addXp = get("addXp");
  if (xpNeed(1) !== 3 || xpNeed(2) !== 6 || xpNeed(10) !== 30) fails.push("必要XPの計算（レベル×3）がおかしい");
  const p1 = xpProgress({ level: 2, xp: 4 });
  if (p1.level !== 2 || p1.need !== 6 || p1.left !== 2 || Math.abs(p1.pct - 4 / 6) > 1e-9) fails.push("xpProgress の計算がおかしい");
  const p10 = xpProgress({ level: 10, xp: 29 });
  if (p10.left !== 1 || p10.need !== 30) fails.push("Lv10の xpProgress 計算がおかしい");
  const a1 = addXp({ level: 1, xp: 2 }, 1);
  if (a1.level !== 2 || a1.xp !== 0) fails.push("Lv1→2のレベルアップ計算がおかしい");
  const aMulti = addXp({ level: 1, xp: 0 }, 9);
  if (aMulti.level !== 3 || aMulti.xp !== 0) fails.push("1回で2つ以上レベルアップする計算がおかしい");
  const aHigh = addXp({ level: 10, xp: 28 }, 5);
  if (aHigh.level !== 11 || aHigh.xp !== 3) fails.push("Lv10→11のレベルアップ計算がおかしい");
  // 魔導書と灯火のルール（73_battle_rules.jsx）：日付差・4つの灯火・金色・日付巻き戻り
  const applyWin = get("applyRoomWin"), waitDays = get("flame3WaitDays"), isGold = get("isGoldRoom"), diffDays = get("dateDiffDays");
  if (diffDays("2027-01-02", "2027-01-03") !== 1 || diffDays("2027-01-03", "2027-01-10") !== 7 || diffDays("2027-01-03", "2027-01-02") !== -1)
    fails.push("dateDiffDays の日数計算がおかしい");
  // (d) はじめての勝利がノーミスなら1個目と4個目がいっしょにともる
  const wFirstNoMiss = applyWin(null, { misses: 0, today: "2027-01-02" });
  if (wFirstNoMiss.lit.join() !== "0,3" || wFirstNoMiss.next.d1 !== "2027-01-02" || wFirstNoMiss.becameGold)
    fails.push("初勝利ノーミスで1個目と4個目が同時にともらない");
  // (a) 同じ日に2回勝っても2個目はともらない
  const wSameDay = applyWin(wFirstNoMiss.next, { misses: 1, today: "2027-01-02" });
  if (wSameDay.lit.length !== 0 || wSameDay.next.f[1]) fails.push("同じ日の2勝目で2個目がともってしまった");
  // 端末の日付が前に戻っていても灯火は消えずエラーも出ない
  const wBackDate = applyWin(wFirstNoMiss.next, { misses: 1, today: "2027-01-01" });
  if (wBackDate.lit.length !== 0 || !wBackDate.next.f[0] || !wBackDate.next.f[3]) fails.push("日付が前に戻った時の灯火判定がおかしい");
  // (b) 翌日（夜0時をまたいで）勝つと2個目がともる
  const wNextDay = applyWin(wSameDay.next, { misses: 1, today: "2027-01-03" });
  if (wNextDay.lit.join() !== "1" || wNextDay.next.d2 !== "2027-01-03") fails.push("別の日勝利で2個目がともらない");
  // (c) 2個目から6日後ではともらず（あと1日）、7日後で3個目がともり金色になる
  if (waitDays(wNextDay.next, "2027-01-09") !== 1) fails.push("3個目待ち（6日後）の残り日数が1日でない");
  const wDay6 = applyWin(wNextDay.next, { misses: 1, today: "2027-01-09" });
  if (wDay6.lit.length !== 0 || wDay6.next.f[2]) fails.push("2個目から6日後で3個目がともってしまった");
  if (waitDays(wNextDay.next, "2027-01-10") !== 0) fails.push("2個目から7日後の残り日数が0日でない");
  const wDay7 = applyWin(wDay6.next, { misses: 1, today: "2027-01-10" });
  if (wDay7.lit.join() !== "2" || !isGold(wDay7.next) || !wDay7.becameGold) fails.push("7日後の勝利で3個目・金色にならない");
  // 金色になった後にもう一度勝っても becameGold は false、灯火は消えない
  const wAfterGold = applyWin(wDay7.next, { misses: 0, today: "2027-01-01" });
  if (wAfterGold.becameGold || !isGold(wAfterGold.next)) fails.push("金色達成後の再勝利判定がおかしい");
  // きょうの掲示板のルール（73_battle_rules.jsx）：お題3枠・重複なし・日付固定/切替・3達成ごほうび1日1回
  const applyAns = get("applyRoomAnswer"), pickBoard = get("pickDailyBoard"), ensureBoard = get("ensureTodayBoard"), applyBWin = get("applyBoardWin");
  const rAns = applyAns(applyAns(null, false), true);
  if (rAns.ok !== 1 || rAns.ng !== 1 || rAns.f[0] || rAns.lastWin !== null) fails.push("applyRoomAnswer が正誤だけを記録していない");
  const bRooms = {
    math_seifu:   { f: [true, false, false, false], d1: "2026-12-20", d2: null, lastWin: "2026-12-20", ok: 5, ng: 0 }, // 13日前（最古の復習）
    math_moji:    { f: [true, false, false, false], d1: "2026-12-25", d2: null, lastWin: "2026-12-25", ok: 5, ng: 0 }, // 8日前
    english_be:   { f: [true, false, false, false], d1: "2027-01-01", d2: null, lastWin: "2027-01-01", ok: 2, ng: 3 }, // 40%（最苦手）
    kokugo_kanji: { f: [true, false, false, false], d1: "2027-01-01", d2: null, lastWin: "2027-01-01", ok: 4, ng: 1 }, // 80%
  };
  const picked = pickBoard(bRooms, "2027-01-02");
  if (picked.length !== 3 || new Set(picked.map(x => x.id)).size !== 3) fails.push("掲示板のお題が重複なし3個でない");
  if (picked[0].id !== "math_seifu" || picked[0].reason !== "review") fails.push("掲示板の復習枠が最古の7日以上前を選んでいない");
  if (picked[1].reason !== "unwon" || bRooms[picked[1].id]) fails.push("掲示板のまだの部屋枠が未勝利部屋でない");
  if (picked[2].id !== "english_be" || picked[2].reason !== "weak") fails.push("掲示板の苦手枠が正答率最低を選んでいない");
  // 初回（全室未プレイ）でも他条件で3個重複なく埋まる
  const pickedEmpty = pickBoard({}, "2027-01-02");
  if (pickedEmpty.length !== 3 || new Set(pickedEmpty.map(x => x.id)).size !== 3) fails.push("初回時の掲示板フォールバックが3個重複なしでない");
  // 同じ日は変わらず、翌日は新しくなる
  const b1 = ensureBoard(null, bRooms, "2027-01-02");
  const b1Same = ensureBoard(b1, {}, "2027-01-02");
  if (b1Same.items.map(x => x.id).join() !== b1.items.map(x => x.id).join()) fails.push("同じ日なのに掲示板のお題が変わってしまった");
  // 3個達成でスタンプ+1・コイン+100（1日1回）、同日再勝利で二重付与しない
  const bw1 = applyBWin(b1, { id: b1.items[0].id, rooms: bRooms, today: "2027-01-02" });
  const bw2 = applyBWin(bw1.next, { id: b1.items[1].id, rooms: bRooms, today: "2027-01-02" });
  const bw3 = applyBWin(bw2.next, { id: b1.items[2].id, rooms: bRooms, today: "2027-01-02" });
  if (!bw3.allClear || bw3.bonusCoins !== 100 || bw3.next.stamps !== 1 || !bw3.next.stampDays.includes("2027-01-02")) fails.push("掲示板3個達成のごほうび判定がおかしい");
  const bwDup = applyBWin(bw3.next, { id: b1.items[2].id, rooms: bRooms, today: "2027-01-02" });
  if (bwDup.allClear || bwDup.bonusCoins !== 0 || bwDup.next.stamps !== 1) fails.push("同日再勝利で掲示板ごほうびが二重付与された");
  // 翌日になると達成は持ち越さず、スタンプ累計はそのまま残る
  const bNext = ensureBoard(bw3.next, bRooms, "2027-01-03");
  if (bNext.day !== "2027-01-03" || bNext.done.length !== 0 || bNext.rewarded || bNext.stamps !== 1) fails.push("翌日の掲示板切替がおかしい");
}

// ボス画像の存在チェック：社会16部屋は全員分のファイル（assets/ui/<bossImg>.webp）があること。ほか教科も bossImg があれば確かめる
{
  const shakaiKeys = get("SHAKAI_UNIT_KEYS") || [];
  const shakaiUnits = get("SHAKAI_UNITS") || {};
  let okCount = 0;
  if (shakaiKeys.length !== 16) fails.push(`社会の部屋数が16でない（${shakaiKeys.length}部屋）`);
  for (const k of shakaiKeys) {
    const u = shakaiUnits[k];
    if (!u || !u.bossImg) { fails.push(`社会/${(u && u.name) || k}：bossImg が指定されていない`); continue; }
    const fp = path.join(ROOT, "assets", "ui", u.bossImg + ".webp");
    try {
      const buf = await readFile(fp);
      if (buf.length > 0) okCount++;
      else fails.push(`社会/${u.name}：ボス画像が空（assets/ui/${u.bossImg}.webp）`);
    } catch {
      fails.push(`社会/${u.name}：ボス画像が見つからない（assets/ui/${u.bossImg}.webp）`);
    }
  }
  for (const [sk, R] of Object.entries(ROOMS)) {
    if (sk === "shakai") continue;
    for (const k of R.keys) {
      const u = R.units[k];
      if (!u || !u.bossImg) continue;
      const fp = path.join(ROOT, "assets", "ui", u.bossImg + ".webp");
      try {
        const buf = await readFile(fp);
        if (!buf.length) fails.push(`${SUBJECT_NAMES[sk] || sk}/${u.name}：ボス画像が空（assets/ui/${u.bossImg}.webp）`);
      } catch {
        fails.push(`${SUBJECT_NAMES[sk] || sk}/${u.name}：ボス画像が見つからない（assets/ui/${u.bossImg}.webp）`);
      }
    }
  }
  report.push(`社会ボス画像：${okCount}/${shakaiKeys.length}ファイル存在確認`);
}
const uniq = [...new Set(fails)];
console.log("りのじかる 問題チェック\n" + report.map(r => "  " + r).join("\n"));
if (uniq.length) {
  console.log(`\n❌ ${uniq.length}件の問題が見つかりました：\n` + uniq.slice(0, 60).map(s => "  ・" + s).join("\n"));
  if (uniq.length > 60) console.log(`  …ほか${uniq.length - 60}件`);
  process.exit(1);
}
console.log("\n✅ すべての問題チェックに合格");
