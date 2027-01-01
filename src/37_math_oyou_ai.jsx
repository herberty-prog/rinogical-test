/* ================= 数学：検算用の計算（OYOU_V・oyouAnswer・mathEval・solveLinear）=================
   もともとはAIが作った応用問題の答えを計算するファイル（ファイル名は並び順を保つためそのまま）。
   2027-01-01 から応用（文章題）は 37_math_oyou.jsx の手書き問題に切りかえたため、AI生成の関数と指示文は外した。
   ・OYOU_V / oyouAnswer：検算用の材料 v から答えを計算する（tools/verify.mjs の expectFromV と突き合わせて検算）。
   ・mathEval / solveLinear / oyouFormulaAnswer：分数で正確に式を計算・1次方程式を解く（tools/verify.mjs の検算で使用）。 */
const OYOU_V = {
  // 比例・反比例（文章題：針金の長さと重さ、水そうに水を入れる時間、歯車、作業の人数と日数 など）
  hirei_y2: { keys: ["x1", "y1", "x2"], ans: v => v.y1 / v.x1 * v.x2, form: "int" },
  hanpi_y2: { keys: ["x1", "y1", "x2"], ans: v => v.x1 * v.y1 / v.x2, form: "int" },
  hirei_a: { keys: ["x", "y"], ans: v => v.y / v.x, form: "int" },
  hanpi_a: { keys: ["x", "y"], ans: v => v.x * v.y, form: "int" },
  // 平面図形（円・おうぎ形。答えは「〇π」）
  circ_len: { keys: ["r"], ans: v => 2 * v.r, form: "pi" },
  circ_area: { keys: ["r"], ans: v => v.r * v.r, form: "pi" },
  arc: { keys: ["r", "deg"], ans: v => 2 * v.r * v.deg / 360, form: "pi" },
  sector: { keys: ["r", "deg"], ans: v => v.r * v.r * v.deg / 360, form: "pi" },
  deg_from_arc: { keys: ["r", "k"], ans: v => 360 * v.k / (2 * v.r), form: "int" },
  // 空間図形（体積・表面積）
  vol_cuboid: { keys: ["a", "b", "c"], ans: v => v.a * v.b * v.c, form: "int" },
  vol_cyl: { keys: ["r", "h"], ans: v => v.r * v.r * v.h, form: "pi" },
  vol_cone: { keys: ["r", "h"], ans: v => v.r * v.r * v.h / 3, form: "pi" },
  vol_pyr: { keys: ["base", "h"], ans: v => v.base * v.h / 3, form: "int" },
  vol_sphere: { keys: ["r"], ans: v => 4 * v.r ** 3 / 3, form: "pi" },
  surf_cube: { keys: ["a"], ans: v => 6 * v.a * v.a, form: "int" },
  surf_cyl: { keys: ["r", "h"], ans: v => 2 * v.r * v.r + 2 * v.r * v.h, form: "pi" },
  surf_sphere: { keys: ["r"], ans: v => 4 * v.r * v.r, form: "pi" },
  // データの活用
  mean: { keys: [], list: "vals", ans: v => v.vals.reduce((s, x) => s + x, 0) / v.vals.length, form: "int" },
  median: { keys: [], list: "vals", ans: v => { const s = v.vals.slice().sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; }, form: "int" },
  range: { keys: [], list: "vals", ans: v => Math.max(...v.vals) - Math.min(...v.vals), form: "int" },
  rel: { keys: ["c", "total"], ans: v => v.c / v.total, form: "dec" },
  prob: { keys: ["k", "n"], ans: v => v.k / v.n, form: "dec" },
};

/* v から答えを計算して、合格なら { a, form } を返す。だめなら null */
function oyouAnswer(v, allowed) {
  if (v && OYOU_FORMULA[v.t]) return allowed.includes(v.t) ? oyouFormulaAnswer(v) : null;
  const spec = v && OYOU_V[v.t];
  if (!spec || !allowed.includes(v.t)) return null;
  const nums = spec.keys.map(k => v[k]);
  if (nums.some(x => typeof x !== "number" || !Number.isFinite(x) || x <= 0 || x > 2000)) return null;
  if (spec.list) {
    const L = v[spec.list];
    if (!Array.isArray(L) || L.length < 3 || L.length > 12 || L.some(x => typeof x !== "number" || !Number.isInteger(x) || x < 0 || x > 1000)) return null;
  }
  const a = spec.ans(v);
  if (!Number.isFinite(a) || a <= 0) return null;
  if (spec.form === "dec") { if (a >= 1 || Math.abs(a * 100 - Math.round(a * 100)) > 1e-9) return null; return { a: Math.round(a * 100) / 100, form: "dec" }; }
  if (!Number.isInteger(a) && Math.abs(a - Math.round(a)) > 1e-9) return null;
  return { a: Math.round(a), form: spec.form };
}

/* ---------- 式の計算・1次方程式の検算用（2026-11-21〜）----------
   式（expr / eq）と代入する数（vars）から答えを計算する。
   expr：「(-3)×4+5」のような計算式 → 答え＝その値（整数）
   subst：expr に文字（x, a など）をふくむ式、vars に代入する数 → 答え＝式の値（整数）
   eq：「3x+5=20」のような1次方程式（文字は1つ）→ 答え＝解（整数）。1次でない式・解が1つに決まらない式ははじく */
const OYOU_FORMULA = { expr: true, subst: true, eq: true };

/* 分数のまま正確に計算する（0.1+0.2 のような誤差を出さない）。{ n: 分子, d: 分母 } */
const frGcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
function fr(n, d = 1) {
  if (d === 0) throw new Error("÷0");
  if (d < 0) { n = -n; d = -d; }
  const g = frGcd(n, d); n /= g; d /= g;
  if (Math.abs(n) > 1e12 || d > 1e9) throw new Error("大きすぎる");
  return { n, d };
}
const frAdd = (a, b) => fr(a.n * b.d + b.n * a.d, a.d * b.d);
const frSub = (a, b) => fr(a.n * b.d - b.n * a.d, a.d * b.d);
const frMul = (a, b) => fr(a.n * b.n, a.d * b.d);
const frDiv = (a, b) => fr(a.n * b.d, a.d * b.n);
function frPow(a, k) { if (!Number.isInteger(k) || k < 0 || k > 6) throw new Error("指数"); let r = fr(1); for (let i = 0; i < k; i++) r = frMul(r, a); return r; }

/* 式を字句に分ける。× ÷ − （）全角数字なども読む。使える文字は a〜z の1文字ずつ */
function mathTokens(src) {
  // ² ⁴ などの右上の小さな数字は NFKC でふつうの数字に変わってしまうので、先に ^2 ^4 に直す
  const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  const s = String(src).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => "^" + [...m].map(c => SUP.indexOf(c)).join("")).normalize("NFKC").replace(/[−‐‑–—ー]/g, "-").replace(/×|✕/g, "*").replace(/÷/g, "/").replace(/\s+/g, "");
  const out = []; let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/[0-9.]/.test(c)) { let j = i; while (j < s.length && /[0-9.]/.test(s[j])) j++; const t = s.slice(i, j); if (!/^\d+(\.\d+)?$/.test(t)) throw new Error("数"); out.push({ k: "num", v: t }); i = j; continue; }
    if (/[a-z]/.test(c)) { out.push({ k: "var", v: c }); i++; continue; }
    if ("+-*/^()=".includes(c)) { out.push({ k: c }); i++; continue; }
    throw new Error("使えない文字: " + c);
  }
  return out;
}
const decToFr = (t) => { const [a, b = ""] = t.split("."); return fr(Number(a + b), 10 ** b.length); };

/* 式を計算する。vars＝文字の値（{x: 3}）。文字どうし・数と文字のあいだの × は省略してよい（3x, 2ab, 2(x+1)）。
   省略した × は ÷ より先に計算する（6÷2x ＝ 6÷(2x)）。累乗は符号より先（-3² ＝ -(3²)） */
function mathEval(src, vars = {}) {
  const tk = mathTokens(src); let p = 0;
  const peek = () => tk[p] && tk[p].k;
  const atomStart = () => ["num", "var", "("].includes(peek());
  function atom() {
    const t = tk[p++];
    if (!t) throw new Error("式が途中で終わっている");
    if (t.k === "num") return decToFr(t.v);
    if (t.k === "var") { if (!(t.v in vars)) throw new Error("値のない文字: " + t.v); return fr(vars[t.v]); }
    if (t.k === "(") { const v = sum(); if (peek() !== ")") throw new Error(")"); p++; return v; }
    throw new Error("記号の位置");
  }
  function power() {
    let b = atom();
    while (peek() === "^") { p++; const e = unary(); if (e.d !== 1) throw new Error("指数"); b = frPow(b, e.n); }
    return b;
  }
  function unary() { if (peek() === "-") { p++; return frMul(fr(-1), unary()); } if (peek() === "+") { p++; return unary(); } return power(); }
  function factor() { let v = unary(); while (atomStart()) v = frMul(v, power()); return v; }
  function term() { let v = factor(); while (peek() === "*" || peek() === "/") { const op = tk[p++].k; const r = factor(); v = op === "*" ? frMul(v, r) : frDiv(v, r); } return v; }
  function sum() { let v = term(); while (peek() === "+" || peek() === "-") { const op = tk[p++].k; const r = term(); v = op === "+" ? frAdd(v, r) : frSub(v, r); } return v; }
  const v = sum();
  if (p !== tk.length) throw new Error("式のあとに余分なもの");
  return v;
}
const formulaVars = (src) => [...new Set(mathTokens(src).filter(t => t.k === "var").map(t => t.v))];

/* 1次方程式を解く（文字は1つ）。左辺−右辺を f(x) として、f が1次（傾きが一定で0でない）なら解は −f(0)/傾き */
function solveLinear(eq) {
  const sides = String(eq).split("=");
  if (sides.length !== 2 || !sides[0].trim() || !sides[1].trim()) throw new Error("＝が1つの式ではない");
  const vs = formulaVars(eq);
  if (vs.length !== 1) throw new Error("文字は1つだけ");
  const x = vs[0];
  const f = (n) => frSub(mathEval(sides[0], { [x]: n }), mathEval(sides[1], { [x]: n }));
  const f0 = f(0), m = frSub(f(1), f0);
  if (m.n === 0) throw new Error("解が1つに決まらない");
  for (const k of [2, 3, -5]) { const fk = frSub(f(k), f0), want = frMul(m, fr(k)); if (fk.n !== want.n || fk.d !== want.d) throw new Error("1次方程式ではない"); }
  return frDiv(frMul(fr(-1), f0), m);
}

/* expr / subst / eq の答え。整数（負の数も可・絶対値10000まで）だけ合格 */
function oyouFormulaAnswer(v) {
  try {
    let r;
    if (v.t === "expr") {
      if (typeof v.expr !== "string" || v.expr.length > 60 || formulaVars(v.expr).length) return null;
      r = mathEval(v.expr);
    } else if (v.t === "subst") {
      if (typeof v.expr !== "string" || v.expr.length > 60 || !v.vars || typeof v.vars !== "object") return null;
      const names = formulaVars(v.expr);
      if (!names.length || names.some(n => !Number.isInteger(v.vars[n]) || Math.abs(v.vars[n]) > 10000)) return null;
      r = mathEval(v.expr, v.vars);
    } else {
      if (typeof v.eq !== "string" || v.eq.length > 60) return null;
      r = solveLinear(v.eq);
    }
    if (r.d !== 1 || Math.abs(r.n) > 10000) return null;
    return { a: r.n, form: "intneg" };
  } catch (e) { return null; }
}
