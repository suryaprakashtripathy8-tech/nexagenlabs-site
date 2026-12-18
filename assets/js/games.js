/* NexagenLabs Lab Games: no dependencies. Progress stays in this browser (localStorage key "nx-games").
   Every question is generated fresh, so levels never run out. */
(function () {
  "use strict";

  /* ---------------- progress ---------------- */
  var KEY = "nx-games";
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* private mode: play without saving */ } }
  function rec(id) { var r = load()[id] || {}; return { best: r.best || 1, xp: r.xp || 0, played: r.played || 0 }; }
  function setRec(id, r) { var s = load(); s[id] = r; save(s); }
  function track(n, p) { if (window.gtag) window.gtag("event", n, p || {}); }

  /* ---------------- helpers ---------------- */
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function num(n) { return String(Number(Number(n).toPrecision(3))); }

  var SCALES = {
    conc: [["M", 1], ["mM", 1e-3], ["µM", 1e-6], ["nM", 1e-9], ["pM", 1e-12]],
    vol: [["L", 1], ["mL", 1e-3], ["µL", 1e-6], ["nL", 1e-9]],
    mass: [["g", 1], ["mg", 1e-3], ["µg", 1e-6], ["ng", 1e-9]]
  };
  /* value in base units (M, L, g) -> "1.5 mM" with the prefix that keeps the number between 1 and 999 */
  function qty(v, kind) {
    var s = SCALES[kind], i = 0;
    while (i < s.length - 1 && v < s[i][1] * 0.9995) i++;
    var n = Number((v / s[i][1]).toPrecision(3));
    if (n >= 1000 && i > 0) { i--; n = Number((v / s[i][1]).toPrecision(3)); }
    return n + " " + s[i][0];
  }
  function C(v) { return qty(v, "conc"); }
  function V(v) { return qty(v, "vol"); }
  function G(v) { return qty(v, "mass"); }
  function pct(v) { return String(Number(v.toFixed(1))) + "%"; }
  function deg(v) { return Math.round(v) + " °C"; }

  /* multiple choice from numbers: correct value, distractors [{v, why}], formatter */
  function nopts(correct, ds, fmt) {
    var seen = {}, o = [], c = fmt(correct);
    seen[c] = 1; o.push({ t: c, ok: true });
    ds.forEach(function (d) {
      if (!(d.v > 0) || !isFinite(d.v)) return;
      var t = fmt(d.v); if (seen[t]) return; seen[t] = 1; o.push({ t: t, ok: false, why: d.why });
    });
    [10, 0.1, 2, 0.5, 5, 0.2, 3, 1.5].forEach(function (m) {
      if (o.length >= 4) return; var t = fmt(correct * m); if (!seen[t]) { seen[t] = 1; o.push({ t: t, ok: false }); }
    });
    return shuffle(o.slice(0, 4));
  }
  /* multiple choice from strings */
  function sopts(correct, ds, more) {
    var seen = {}, o = [{ t: correct, ok: true }], k = 0;
    seen[correct] = 1;
    ds.forEach(function (d) { if (!seen[d.t]) { seen[d.t] = 1; o.push({ t: d.t, ok: false, why: d.why }); } });
    while (o.length < 4 && k++ < 40) { var t = more(); if (!seen[t]) { seen[t] = 1; o.push({ t: t, ok: false }); } }
    return shuffle(o.slice(0, 4));
  }

  var NAMES = ["Warm-up", "Bench basics", "Picking up speed", "Busy Monday", "Core facility", "Grant deadline", "Lab manager", "PI mode"];
  function levelName(L) { return L <= NAMES.length ? NAMES[L - 1] : "Unlimited"; }

  /* ================================================================ Dilution Dash */
  function dilution(L) {
    var types = L === 1 ? ["v1"] : L === 2 ? ["v1", "v1u", "v1u"] : L === 3 ? ["v1u", "diluent", "final"] :
      L === 4 ? ["v1u", "diluent", "final", "serial"] : ["v1u", "diluent", "final", "serial", "x"];
    var t = pick(types), tries = 0, q;
    do { q = dilutionQ(t, L); } while (!q && ++tries < 30);
    return q || dilutionQ("v1", 1);
  }
  function dilutionQ(t, L) {
    var folds = L <= 2 ? [2, 5, 10] : L <= 4 ? [4, 10, 20, 50, 100] : [4, 8, 25, 40, 50, 200, 250, 1000];
    var vols = L <= 2 ? [10e-3, 20e-3, 50e-3, 100e-3] : [200e-6, 500e-6, 1e-3, 5e-3, 15e-3, 50e-3, 250e-3, 500e-3];
    var f = pick(folds), V2 = pick(vols), C1, C2, V1;
    if (t === "v1" || t === "v1u" || t === "diluent") {
      if (t === "v1") { var u = pick([1, 1e-3, 1e-6]); C2 = pick([1, 2, 5, 10]) * u; C1 = C2 * f; }
      else { C1 = pick([1, 2, 5, 0.5, 0.1]); C2 = C1 / f; }
      V1 = C2 * V2 / C1;
      if (V1 < 1e-6) return null;
      var core = "C₁V₁ = C₂V₂, so V₁ = C₂ × V₂ ÷ C₁ = " + C(C2) + " × " + V(V2) + " ÷ " + C(C1) + " = <b>" + V(V1) + "</b>.";
      var conv = t !== "v1" ? " Tip: put both concentrations in the same unit first (" + C(C1) + " = " + num(C1 * 1000) + " mM)." : "";
      if (t === "diluent") {
        return {
          prompt: "Your stock is <b>" + C(C1) + "</b>. You need <b>" + V(V2) + "</b> at <b>" + C(C2) + "</b>. How much diluent (water or buffer) do you add to the stock?",
          opts: nopts(V2 - V1, [{ v: V1, why: "That is the volume of stock. The question asks for the diluent added to it." },
            { v: V2, why: "That is the final volume. Part of it is the stock you already added." }], V),
          explain: "Stock first: V₁ = " + C(C2) + " × " + V(V2) + " ÷ " + C(C1) + " = " + V(V1) + ". Diluent = final volume − stock = " + V(V2) + " − " + V(V1) + " = <b>" + V(V2 - V1) + "</b>." + conv
        };
      }
      return {
        prompt: "Your stock is <b>" + C(C1) + "</b>. You need <b>" + V(V2) + "</b> at <b>" + C(C2) + "</b>. How much stock do you pipette?",
        opts: nopts(V1, [{ v: C1 * V2 / C2, why: "The ratio is upside down: that is C₁ × V₂ ÷ C₂. A dilution always needs less stock than the final volume." },
          { v: V2 - V1, why: "That is the volume of diluent, not stock." },
          { v: V1 * 1000, why: "A 1000-fold units slip. Convert both concentrations to the same unit before dividing." }], V),
        explain: core + " That is a 1 in " + f + " dilution: add the stock, then make up to " + V(V2) + "." + conv
      };
    }
    if (t === "final") {
      C1 = pick([1, 10, 100, 0.5, 5]) * pick([1, 1e-3]);
      V1 = pick([1, 2, 5, 10, 20, 50]) * 1e-6;
      var tot = V1 * f, water = tot - V1;
      C2 = C1 * V1 / tot;
      return {
        prompt: "You add <b>" + V(V1) + "</b> of a <b>" + C(C1) + "</b> stock to <b>" + V(water) + "</b> of water. What is the final concentration?",
        opts: nopts(C2, [{ v: C1 * V1 / water, why: "You divided by the water volume only. The final volume includes the stock as well." },
          { v: C1 * f, why: "That multiplies instead of dividing. Diluting always lowers the concentration." }], C),
        explain: "Final volume = " + V(V1) + " + " + V(water) + " = " + V(tot) + ". C₂ = C₁ × V₁ ÷ V(total) = " + C(C1) + " × " + V(V1) + " ÷ " + V(tot) + " = <b>" + C(C2) + "</b>, a 1 in " + f + " dilution."
      };
    }
    if (t === "serial") {
      var sf = L < 6 ? pick([10, 2]) : pick([10, 2, 5, 3]), n = ri(3, L < 6 ? 4 : 6), C0 = pick([1, 10]) * pick([1, 1e-3]);
      var total = Math.pow(sf, n), Cn = C0 / total;
      return {
        prompt: "You make a <b>" + sf + "-fold serial dilution</b> from a <b>" + C(C0) + "</b> stock: " + n + " tubes, each diluted " + sf + "-fold from the one before. What is the concentration in tube " + n + "?",
        opts: nopts(Cn, [{ v: C0 / Math.pow(sf, n - 1), why: "One step short. Tube 1 is already diluted once, so tube " + n + " has been diluted " + n + " times." },
          { v: C0 / (sf * n), why: "Serial dilutions multiply. The overall factor is " + sf + " to the power " + n + ", not " + sf + " × " + n + "." },
          { v: C0 / Math.pow(sf, n + 1), why: "One step too many. Count the stock as tube 0." }], C),
        explain: "Each tube divides by " + sf + ", so tube " + n + " = " + C(C0) + " ÷ " + sf + "<sup>" + n + "</sup> = " + C(C0) + " ÷ " + total + " = <b>" + C(Cn) + "</b>."
      };
    }
    /* "x": buffer strength */
    var X = pick([5, 10, 20, 50]), xf = L < 7 ? 1 : pick([1, 0.5, 2]);
    if (xf >= X) xf = 1;
    V2 = pick([50e-3, 100e-3, 250e-3, 500e-3, 1]);
    V1 = V2 * xf / X;
    return {
      prompt: "You have <b>" + X + "X</b> running buffer. How much of it do you need to make <b>" + V(V2) + "</b> of <b>" + xf + "X</b>?",
      opts: nopts(V1, [{ v: V2 - V1, why: "That is the water you add, not the buffer stock." },
        { v: V2 * X / xf, why: "Divide by the stock strength, do not multiply." }], V),
      explain: X + "X means " + X + " times working strength. V₁ = " + xf + "X × " + V(V2) + " ÷ " + X + "X = <b>" + V(V1) + "</b>, then make up to " + V(V2) + " with water."
    };
  }

  /* ================================================================ Weigh It Right */
  var CMP = [["NaCl", 58.44, [0.5, 1, 2, 5]], ["KCl", 74.55, [0.5, 1, 2]], ["Tris base", 121.14, [0.5, 1]], ["glucose", 180.16, [0.5, 1]],
    ["sucrose", 342.30, [0.25, 0.5, 1]], ["glycine", 75.07, [0.5, 1]], ["NaOH", 40.00, [1, 5, 10]], ["HEPES (free acid)", 238.30, [0.5, 1]],
    ["EDTA disodium dihydrate", 372.24, [0.1, 0.5]]];
  var HYD = [["MgCl₂", 95.21, "MgCl₂·6H₂O", 203.30], ["CaCl₂", 110.98, "CaCl₂·2H₂O", 147.01], ["CuSO₄", 159.61, "CuSO₄·5H₂O", 249.69],
    ["Na₂HPO₄", 141.96, "Na₂HPO₄·7H₂O", 268.07], ["MgSO₄", 120.37, "MgSO₄·7H₂O", 246.47]];
  var PCT = [["SDS", [1, 10, 20]], ["agarose", [0.8, 1, 1.5, 2]], ["glucose", [5, 10, 20, 40]], ["NaCl", [0.9, 5, 10]], ["BSA", [1, 3, 5]]];
  function L_(v) { return num(v) + " L"; }
  function weigh(L) {
    var types = L === 1 ? ["mass"] : L === 2 ? ["mass", "mass", "pct"] : L === 3 ? ["mass", "hyd", "pct"] :
      L === 4 ? ["mass", "hyd", "pct", "molarity"] : ["mass", "hyd", "pct", "molarity", "swap"];
    var t = pick(types), c, M, Vl, mw, m;
    if (t === "mass") {
      c = pick(CMP); mw = c[1];
      M = L === 1 ? pick(c[2]) : pick([pick(c[2]), pick([10, 20, 50, 100, 150, 250, 500]) * 1e-3]);
      Vl = L === 1 ? pick([100e-3, 500e-3, 1]) : pick([25e-3, 50e-3, 200e-3, 250e-3, 1]);
      m = M * Vl * mw;
      return {
        prompt: "How much <b>" + c[0] + "</b> (MW " + mw.toFixed(2) + " g/mol) do you weigh to make <b>" + V(Vl) + "</b> of <b>" + C(M) + "</b>?",
        opts: nopts(m, [{ v: M * mw, why: "That is the mass for a full litre. Multiply by the volume in litres." },
          { v: M * Vl * 1000 * mw, why: "Volume must be in litres: " + V(Vl) + " is " + L_(Vl) + "." },
          { v: mw / (M * Vl), why: "Upside down. Mass = molarity × volume × MW." }], G),
        explain: "Mass = molarity × volume (L) × MW = " + num(M) + " mol/L × " + L_(Vl) + " × " + mw.toFixed(2) + " g/mol = <b>" + G(m) + "</b>."
      };
    }
    if (t === "hyd") {
      c = pick(HYD); M = pick([10, 50, 100, 250, 500, 1000]) * 1e-3; Vl = pick([50e-3, 100e-3, 250e-3, 500e-3]);
      m = M * Vl * c[3];
      return {
        prompt: "Your bottle is <b>" + c[2] + "</b> (MW " + c[3].toFixed(2) + "). The anhydrous salt, " + c[0] + ", is " + c[1].toFixed(2) + ". How much do you weigh for <b>" + V(Vl) + "</b> of <b>" + C(M) + "</b>?",
        opts: nopts(m, [{ v: M * Vl * c[1], why: "That uses the anhydrous MW. Your bottle holds water of crystallisation, so it weighs more per mole. Use the MW printed on your bottle." },
          { v: M * Vl * c[3] * 1000, why: "Volume must be in litres: " + V(Vl) + " is " + L_(Vl) + "." }], G),
        explain: "Use the hydrate's MW, because that is what is in the bottle: " + num(M) + " mol/L × " + L_(Vl) + " × " + c[3].toFixed(2) + " g/mol = <b>" + G(m) + "</b>. With the anhydrous MW you would weigh " + G(M * Vl * c[1]) + " and your solution would be " + Math.round(100 * c[1] / c[3]) + "% of the strength you meant."
      };
    }
    if (t === "pct") {
      c = pick(PCT); var p = pick(c[1]), mL = pick([25, 50, 100, 200, 250, 500]); m = p / 100 * mL;
      return {
        prompt: "How much <b>" + c[0] + "</b> do you weigh for <b>" + mL + " mL</b> of a <b>" + p + "% (w/v)</b> solution?",
        opts: nopts(m, [{ v: p * mL, why: "% w/v is grams per 100 mL, so divide by 100." },
          { v: p, why: "That is the amount for 100 mL. Scale it to " + mL + " mL." },
          { v: p / 100 * mL / 10, why: "Off by 10. 1% (w/v) is 1 g in 100 mL, which is 10 g per litre." }], G),
        explain: p + "% (w/v) means " + p + " g per 100 mL. For " + mL + " mL: " + p + " × " + mL + " ÷ 100 = <b>" + G(m) + "</b>."
      };
    }
    if (t === "molarity") {
      c = pick(CMP); mw = c[1]; M = pick(c[2]) * pick([1, 0.1]); Vl = pick([50e-3, 100e-3, 250e-3]);
      m = Math.round(M * Vl * mw * 100) / 100;
      var Mr = m / (Vl * mw);
      return {
        prompt: "You dissolved <b>" + m.toFixed(2) + " g</b> of <b>" + c[0] + "</b> (MW " + mw.toFixed(2) + ") and made it up to <b>" + V(Vl) + "</b>. What is the molarity?",
        opts: nopts(Mr, [{ v: m / mw, why: "That is the number of moles. Divide by the volume in litres to get molarity." },
          { v: m / (Vl * 1000 * mw), why: "Volume must be in litres: " + V(Vl) + " is " + L_(Vl) + "." }], C),
        explain: "Moles = " + m.toFixed(2) + " g ÷ " + mw.toFixed(2) + " g/mol = " + num(m / mw) + " mol. Molarity = moles ÷ litres = " + num(m / mw) + " ÷ " + num(Vl) + " = <b>" + C(Mr) + "</b>."
      };
    }
    /* swap: recipe written for anhydrous, you hold the hydrate */
    c = pick(HYD); M = pick([50, 100, 250, 500]) * 1e-3; Vl = pick([100e-3, 250e-3, 500e-3]);
    var ma = Math.round(M * Vl * c[1] * 100) / 100, need = ma * c[3] / c[1];
    return {
      prompt: "A recipe says <b>" + ma.toFixed(2) + " g of anhydrous " + c[0] + "</b> (MW " + c[1].toFixed(2) + ") in " + V(Vl) + ". You only have <b>" + c[2] + "</b> (MW " + c[3].toFixed(2) + "). How much do you weigh?",
      opts: nopts(need, [{ v: ma, why: "Same grams means fewer moles: the hydrate is partly water." },
        { v: ma * c[1] / c[3], why: "Ratio upside down. The hydrate is heavier per mole, so you need more grams, not fewer." }], G),
      explain: "Keep the moles the same and scale by the MW ratio: " + ma.toFixed(2) + " g × " + c[3].toFixed(2) + " ÷ " + c[1].toFixed(2) + " = <b>" + G(need) + "</b>."
    };
  }

  /* ================================================================ Strand Sprint */
  var PAIR = { A: "T", T: "A", G: "C", C: "G" };
  function rseq(n) { var s = ""; for (var i = 0; i < n; i++) s += "ACGT"[ri(0, 3)]; return s; }
  function comp(s) { return s.split("").map(function (b) { return PAIR[b]; }).join(""); }
  function rev(s) { return s.split("").reverse().join(""); }
  function rna(s) { return s.replace(/T/g, "U"); }
  function mut(s) { var i = ri(0, s.length - 1), b = s[i] === "U" ? "C" : pick("ACGT".replace(s[i], "").split("")); return s.slice(0, i) + b + s.slice(i + 1); }
  function grp(s) { return s.replace(/(.{3})(?=.)/g, "$1 "); }
  function seq(s, five) { return '<span class="g-seq"><i>' + (five ? "5′" : "3′") + "</i> " + grp(s) + " <i>" + (five ? "3′" : "5′") + "</i></span>"; }
  function strand(L) {
    var types = L === 1 ? ["comp"] : L === 2 ? ["comp", "rc", "rc"] : L === 3 ? ["rc", "mrna"] : L === 4 ? ["rc", "mrna", "gc"] : ["rc", "mrna", "gc", "tm"];
    var t = pick(types), n = Math.min(6 + 2 * (L - 1), 24), s = rseq(n), r;
    if (t === "comp") {
      r = comp(s);
      return {
        prompt: "Write the partner strand of " + seq(s, true) + ", base by base, lined up underneath it.",
        opts: sopts(seq(r, false), [{ t: seq(rev(r), false), why: "Lined up underneath means the same order. Each base sits opposite its partner." },
          { t: seq(s, false), why: "That copies the strand. Each base pairs with its partner: A with T, G with C." },
          { t: seq(mut(r), false), why: "One base is wrong. A pairs with T and G pairs with C." }], function () { return seq(mut(r), false); }),
        explain: "Pair each base (A with T, G with C) in the same order. The partner runs the other way, so it reads 3′ to 5′: " + seq(r, false) + "."
      };
    }
    if (t === "rc") {
      r = rev(comp(s));
      return {
        prompt: "What is the <b>reverse complement</b> of " + seq(s, true) + ", written 5′ to 3′?",
        opts: sopts(seq(r, true), [{ t: seq(comp(s), true), why: "Complemented but not reversed. Read the partner strand backwards so it runs 5′ to 3′." },
          { t: seq(rev(s), true), why: "Reversed but not complemented. Swap each base for its partner too." },
          { t: seq(mut(r), true), why: "One base pairs wrongly. A pairs with T and G with C." }], function () { return seq(mut(r), true); }),
        explain: "Two steps: pair every base (A↔T, G↔C), then reverse the order so it reads 5′ to 3′. This is how you write a reverse primer."
      };
    }
    if (t === "mrna") {
      r = rna(rev(comp(s)));
      return {
        prompt: "This is the <b>template strand</b>: " + seq(s, true) + ". What mRNA is made from it, written 5′ to 3′?",
        opts: sopts(seq(r, true), [{ t: seq(rev(comp(s)), true), why: "Right bases, but that is DNA. In RNA, T becomes U." },
          { t: seq(rna(comp(s)), true), why: "Not reversed. The mRNA is antiparallel to the template, so read it backwards to give 5′ to 3′." },
          { t: seq(rna(s), true), why: "That copies the template. The mRNA is complementary to the template (and matches the coding strand)." }], function () { return seq(mut(r), true); }),
        explain: "RNA polymerase reads the template 3′ to 5′ and builds mRNA 5′ to 3′. So take the reverse complement of the template and swap T for U."
      };
    }
    if (t === "gc") {
      var gc = (s.match(/[GC]/g) || []).length, p = 100 * gc / n;
      return {
        prompt: "What is the <b>GC content</b> of " + seq(s, true) + "?",
        opts: nopts(p, [{ v: 100 - p, why: "That is the AT content. Count G and C." }, { v: p + 10 }, { v: p - 10 }, { v: p + 20 }], pct),
        explain: "Count G and C: " + gc + " of " + n + " bases. " + gc + " ÷ " + n + " × 100 = <b>" + pct(p) + "</b>. Most primers aim for 40 to 60%."
      };
    }
    /* tm: Wallace rule on a short primer */
    s = rseq(ri(12, 14));
    var gcn = (s.match(/[GC]/g) || []).length, at = s.length - gcn, tm = 2 * at + 4 * gcn;
    return {
      prompt: "Estimate the <b>Tm</b> of this primer with the quick Wallace rule: " + seq(s, true),
      opts: nopts(tm, [{ v: 4 * at + 2 * gcn, why: "Swapped. G·C pairs have three hydrogen bonds, so they count 4 °C; A·T pairs count 2 °C." },
        { v: 2 * s.length, why: "Every base counted as 2 °C. G and C count 4 °C each." }, { v: tm + 4 }, { v: tm - 4 }], deg),
      explain: "Wallace rule: Tm = 2 × (A+T) + 4 × (G+C) = 2 × " + at + " + 4 × " + gcn + " = <b>" + tm + " °C</b>. It is a rough guide for primers up to about 14 bases; tools like Primer3 use nearest-neighbour maths for real designs."
    };
  }

  /* ================================================================ Centrifuge Balance */
  function primesOf(n) { var p = [], m = n; for (var d = 2; d * d <= m; d++) { if (m % d === 0) { p.push(d); while (m % d === 0) m /= d; } } if (m > 1) p.push(m); return p; }
  function sumOf(k, ps) { var ok = [true]; for (var i = 1; i <= k; i++) ok[i] = ps.some(function (p) { return p <= i && ok[i - p]; }); return !!ok[k]; }
  /* Sivek's theorem: k tubes balance in an n-place rotor iff k and n-k are both sums of prime factors of n */
  function canBalance(n, k) { var ps = primesOf(n); return k > 0 && k < n && sumOf(k, ps) && sumOf(n - k, ps); }
  function solve(n, k) {
    var polys = [];
    primesOf(n).sort(function (a, b) { return b - a; }).forEach(function (p) { var st = n / p; for (var o = 0; o < st; o++) { var s = []; for (var j = 0; j < p; j++) s.push(o + j * st); polys.push(s); } });
    var used = [], chosen = [];
    function bt(start, left) {
      if (left === 0) return true;
      for (var i = start; i < polys.length; i++) {
        var P = polys[i]; if (P.length > left || P.some(function (x) { return used[x]; })) continue;
        P.forEach(function (x) { used[x] = true; }); chosen.push(P);
        if (bt(i + 1, left - P.length)) return true;
        chosen.pop(); P.forEach(function (x) { used[x] = false; });
      }
      return false;
    }
    return bt(0, k) ? chosen : null;
  }
  var SHAPE = { 2: "an opposite pair", 3: "a triangle", 5: "a pentagon" };
  function rotorFor(L) {
    if (L >= 3 && Math.random() < 0.2) { var bad = pick([[8, 3], [8, 5], [10, 3], [10, 7], [12, 11], [20, 3]]); return { n: bad[0], k: bad[1] }; }
    var pool = L === 1 ? [[6, 2], [8, 2], [8, 4], [6, 4]] : L === 2 ? [[6, 3], [12, 3], [12, 4], [8, 6]] :
      L === 3 ? [[12, 5], [12, 3], [10, 5], [12, 6]] : L === 4 ? [[12, 5], [12, 7], [10, 7], [12, 9]] : null;
    if (pool) { var c = pick(pool); if (c[0] === 10 && c[1] === 7) c = [10, 5]; return { n: c[0], k: c[1] }; }
    var ns = L < 7 ? [12, 18, 24] : [12, 18, 20, 24, 30], n, k, tries = 0;
    do { n = pick(ns); k = ri(3, n - 3); tries++; } while ((!canBalance(n, k) || !solve(n, k) || (k % 2 === 0 && Math.random() < 0.75)) && tries < 200);
    return { n: n, k: k };
  }
  function centrifugeRound(L, box, done) {
    var r = rotorFor(L), n = r.n, k = r.k, possible = canBalance(n, k), sol = possible ? solve(n, k) : null;
    var on = [], wob = 0, hint = 0, size = 300, R = 112, cx = 150, cy = 150, sr = n <= 12 ? 17 : n <= 20 ? 12.5 : 10;
    function pos(i) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; }
    var slots = "";
    for (var i = 0; i < n; i++) { var p = pos(i); slots += '<circle class="g-slot" data-i="' + i + '" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + sr + '" tabindex="0" role="button" aria-pressed="false" aria-label="Slot ' + (i + 1) + '"></circle>'; }
    box.innerHTML = '<p class="g-q">Load <b>' + k + " tubes</b> into this <b>" + n + "-place rotor</b> so it is balanced. No water blanks allowed, unless it truly cannot be done.</p>" +
      '<div class="g-rotor-wrap"><svg class="g-rotor" viewBox="0 0 ' + size + " " + size + '" aria-label="' + n + '-place rotor"><g class="g-spin">' +
      '<circle class="g-disc" cx="150" cy="150" r="140"></circle><circle class="g-hub" cx="150" cy="150" r="20"></circle>' + slots + '</g><g class="g-arrow"></g></svg>' +
      '<p class="g-count" aria-live="polite"><b>0</b> of ' + k + " tubes placed</p></div>" +
      '<div class="g-ctrl"><button class="btn btn-primary" data-a="spin">Spin</button><button class="btn btn-ghost" data-a="blank">It needs a blank tube</button><button class="btn btn-ghost btn-sm" data-a="hint">Hint</button><button class="btn btn-ghost btn-sm" data-a="clear">Clear</button></div>' +
      '<div class="g-msg" aria-live="polite"></div>';
    var svg = box.querySelector("svg"), msg = box.querySelector(".g-msg"), cnt = box.querySelector(".g-count b"), arrow = box.querySelector(".g-arrow");
    function paint() {
      box.querySelectorAll(".g-slot").forEach(function (c) { var i = +c.getAttribute("data-i"), f = on.indexOf(i) >= 0; c.classList.toggle("on", f); c.setAttribute("aria-pressed", f ? "true" : "false"); });
      cnt.textContent = on.length; arrow.innerHTML = "";
    }
    function toggle(i) { if (box.classList.contains("g-solved")) return; var j = on.indexOf(i); if (j >= 0) on.splice(j, 1); else on.push(i); msg.innerHTML = ""; paint(); }
    svg.addEventListener("click", function (ev) { var c = ev.target.closest(".g-slot"); if (c) toggle(+c.getAttribute("data-i")); });
    svg.addEventListener("keydown", function (ev) { var c = ev.target.closest(".g-slot"); if (c && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); toggle(+c.getAttribute("data-i")); } });
    function finish(ok, text) {
      box.classList.add("g-solved");
      box.querySelectorAll(".g-ctrl button").forEach(function (b) { b.disabled = true; });
      done(ok, ok ? 150 - 25 * hint : 50, text);
    }
    function describe() { if (!sol) return ""; var parts = sol.map(function (P) { return SHAPE[P.length] || "a " + P.length + "-sided shape"; }); return " One answer: " + parts.join(" plus ") + "."; }
    box.querySelector(".g-ctrl").addEventListener("click", function (ev) {
      var b = ev.target.closest("button"); if (!b || b.disabled) return;
      var a = b.getAttribute("data-a");
      if (a === "clear") { on = []; msg.innerHTML = ""; paint(); return; }
      if (a === "hint") {
        if (!possible) { msg.innerHTML = '<p class="g-warn">Hint: try every way you can split ' + k + " into groups that sit evenly round a " + n + "-place rotor (" + primesOf(n).join(", ") + " at a time).</p>"; hint++; return; }
        var P = sol[Math.min(hint, sol.length - 1)]; hint++;
        P.forEach(function (i) { var c = box.querySelector('.g-slot[data-i="' + i + '"]'); c.classList.add("hint"); });
        msg.innerHTML = '<p class="g-warn">Hint: the glowing slots form ' + (SHAPE[P.length] || "an even group") + ". Groups spaced evenly round the rotor always balance.</p>"; return;
      }
      if (a === "blank") {
        if (!possible) { finish(wob === 0, "Right. " + k + " tubes can never balance in a " + n + "-place rotor: you can only build balanced sets from evenly spaced groups of " + primesOf(n).join(" or ") + ", and " + (sumOf(k, primesOf(n)) ? "the " + (n - k) + " empty places cannot" : k + " cannot") + " be made that way. At the bench, add one blank tube filled with water to the same mass."); return; }
        wob++; msg.innerHTML = '<p class="g-bad">It can be balanced without a blank. Look for groups that sit evenly round the rotor.</p>'; return;
      }
      /* spin */
      if (on.length !== k) { msg.innerHTML = '<p class="g-warn">Place exactly ' + k + " tubes first (you have " + on.length + ").</p>"; return; }
      var x = 0, y = 0;
      on.forEach(function (i) { var a2 = -Math.PI / 2 + i * 2 * Math.PI / n; x += Math.cos(a2); y += Math.sin(a2); });
      var mag = Math.sqrt(x * x + y * y);
      if (mag < 1e-6) {
        svg.classList.add("spinning");
        finish(wob === 0, "Balanced. The centre of mass sits exactly on the spindle." + describe() + " Rule of thumb: groups spaced evenly round the rotor balance; for odd numbers, a triangle or pentagon plus pairs usually works.");
      } else {
        wob++;
        var L2 = Math.min(90, 22 + mag * 22), ex = cx + L2 * x / mag, ey = cy + L2 * y / mag;
        arrow.innerHTML = '<line x1="150" y1="150" x2="' + ex.toFixed(1) + '" y2="' + ey.toFixed(1) + '"></line><circle cx="' + ex.toFixed(1) + '" cy="' + ey.toFixed(1) + '" r="5"></circle>';
        svg.classList.remove("wobble"); void svg.getBoundingClientRect(); svg.classList.add("wobble");
        msg.innerHTML = '<p class="g-bad">Wobble! The rotor is heavy on the side the arrow points to. Move tubes and spin again.</p>';
      }
    });
    paint();
  }

  /* ================================================================ runner */
  var GAMES = {
    "dilution-dash": { name: "Dilution Dash", rounds: 5, need: 4, gen: dilution },
    "weigh-it-right": { name: "Weigh It Right", rounds: 5, need: 4, gen: weigh },
    "strand-sprint": { name: "Strand Sprint", rounds: 5, need: 4, gen: strand },
    "centrifuge-balance": { name: "Centrifuge Balance", rounds: 3, need: 2, custom: centrifugeRound }
  };

  function run(el, id) {
    var Gm = GAMES[id], r = rec(id), level = r.best, st, keyH = null;
    function dots() {
      var h = ""; for (var i = 0; i < Gm.rounds; i++) h += '<li class="' + (i < st.res.length ? (st.res[i] ? "ok" : "bad") : i === st.res.length ? "now" : "") + '"></li>';
      return '<ol class="g-dots" aria-label="Round ' + Math.min(st.res.length + 1, Gm.rounds) + " of " + Gm.rounds + '">' + h + "</ol>";
    }
    function top() { return '<div class="g-top"><div class="g-lv"><span class="g-lv-n">Level ' + level + '</span><span class="g-lv-name">' + levelName(level) + "</span></div>" + dots() + '<div class="g-pts"><b>' + st.score + "</b> pts</div></div>"; }
    function picker() {
      var h = "", best = r.best, from = Math.max(1, best - 7);
      if (from > 1) h += '<button class="g-chip" data-l="1">Level 1</button><span class="g-gap">…</span>';
      for (var L = from; L <= best; L++) h += '<button class="g-chip' + (L === level ? " cur" : "") + '" data-l="' + L + '">Level ' + L + "</button>";
      h += '<span class="g-chip lock" aria-label="Level ' + (best + 1) + ' is locked">Level ' + (best + 1) + ' <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2M3.5 7h9v6.5h-9z"/></svg></span><span class="g-chip inf" title="Levels never run out">Level ∞</span>';
      return '<div class="g-picker" role="group" aria-label="Choose a level">' + h + "</div>";
    }
    function bindPicker() { el.querySelectorAll(".g-chip[data-l]").forEach(function (b) { b.addEventListener("click", function () { start(+b.getAttribute("data-l")); }); }); }
    function intro() {
      el.innerHTML = '<div class="g-card g-intro"><p class="g-kicker">' + (r.played ? "Welcome back" : "Ready when your samples are") + '</p><h2>Level ' + level + ": " + levelName(level) + '</h2><p>' + Gm.rounds + " rounds a level. Get " + Gm.need + " right to unlock the next one. Every round is new, so the levels never run out.</p>" +
        '<div class="actions"><button class="btn btn-primary" data-go>Start level ' + level + "</button></div>" + picker() + (r.xp ? '<p class="g-fine">Your total: <b>' + r.xp + " pts</b> in this game.</p>" : "") + "</div>";
      el.querySelector("[data-go]").addEventListener("click", function () { start(level); });
      bindPicker();
    }
    function start(L) { level = L; st = { res: [], score: 0, streak: 0 }; track("game_start", { game: id, level: L }); round(); }
    function round() {
      if (keyH) { document.removeEventListener("keydown", keyH); keyH = null; }
      el.innerHTML = '<div class="g-card">' + top() + '<div class="g-body"></div><div class="g-fb" aria-live="polite"></div></div>';
      var body = el.querySelector(".g-body"), fb = el.querySelector(".g-fb"), t0 = Date.now();
      function after(ok, pts, html) {
        st.res.push(ok); st.streak = ok ? st.streak + 1 : 0;
        if (ok && st.streak >= 3) pts += 25;
        st.score += ok ? pts : 0;
        el.querySelector(".g-top").outerHTML = top();
        var last = st.res.length >= Gm.rounds;
        fb.innerHTML = '<div class="g-res ' + (ok ? "ok" : "bad") + '"><p class="g-verdict">' + (ok ? "Correct. +" + pts + " pts" + (st.streak >= 3 ? " (streak bonus)" : "") : "Not quite.") + "</p>" + html +
          '<button class="btn btn-primary g-next">' + (last ? "See your result" : "Next") + "</button></div>";
        var nb = fb.querySelector(".g-next"); nb.focus({ preventScroll: true });
        fb.scrollIntoView({ block: "nearest", behavior: "smooth" });
        nb.addEventListener("click", function () { if (last) end(); else round(); });
      }
      if (Gm.custom) {
        Gm.custom(level, body, function (ok, pts, text) { after(ok, pts, '<p class="g-how">' + text + "</p>"); });
        return;
      }
      var q = Gm.gen(level);
      body.innerHTML = '<p class="g-q">' + q.prompt + '</p><div class="g-opts">' + q.opts.map(function (o, i) { return '<button class="g-opt" data-i="' + i + '"><span class="g-key">' + (i + 1) + "</span><span>" + o.t + "</span></button>"; }).join("") + "</div>";
      function answer(i) {
        if (body.classList.contains("done")) return;
        body.classList.add("done");
        var o = q.opts[i], btns = body.querySelectorAll(".g-opt");
        btns.forEach(function (b, j) { b.disabled = true; if (q.opts[j].ok) b.classList.add("is-ok"); });
        if (!o.ok) btns[i].classList.add("is-bad");
        var dt = Date.now() - t0, pts = 100 + Math.max(0, Math.round(50 * (1 - dt / 20000)));
        after(o.ok, pts, (o.ok ? "" : o.why ? '<p class="g-why">' + o.why + "</p>" : "") + '<p class="g-how"><b>How to work it out.</b> ' + q.explain + "</p>");
      }
      body.querySelectorAll(".g-opt").forEach(function (b) { b.addEventListener("click", function () { answer(+b.getAttribute("data-i")); }); });
      keyH = function (ev) { var n = +ev.key; if (n >= 1 && n <= q.opts.length && !ev.metaKey && !ev.ctrlKey) answer(n - 1); };
      document.addEventListener("keydown", keyH);
    }
    function end() {
      if (keyH) { document.removeEventListener("keydown", keyH); keyH = null; }
      var right = st.res.filter(Boolean).length, pass = right >= Gm.need;
      r = rec(id);
      if (pass) r.best = Math.max(r.best, level + 1);
      r.xp += st.score; r.played += 1; setRec(id, r);
      track("game_level_end", { game: id, level: level, passed: pass, correct: right });
      var head = pass ? (level + 1 > 8 ? "Level " + level + " cleared. Welcome to unlimited." : "Level " + level + " cleared") : "So close";
      var sub = pass ? "Level " + (level + 1) + ", " + levelName(level + 1) + ", is unlocked." : right + " of " + Gm.rounds + " right. You need " + Gm.need + " to unlock level " + (level + 1) + ". Read the explanations, then try again: the questions will be new.";
      el.innerHTML = '<div class="g-card g-end ' + (pass ? "pass" : "") + '"><p class="g-kicker">' + Gm.name + "</p><h2>" + head + '</h2><p class="g-big"><b>' + right + "/" + Gm.rounds + "</b> right · <b>" + st.score + "</b> pts</p><p>" + sub + "</p>" +
        '<div class="actions">' + (pass ? '<button class="btn btn-primary" data-l="' + (level + 1) + '">Play level ' + (level + 1) + '</button><button class="btn btn-ghost" data-l="' + level + '">Replay level ' + level + "</button>" :
          '<button class="btn btn-primary" data-l="' + level + '">Try level ' + level + " again</button>") + '<a class="btn btn-ghost" href="/games/">All games</a></div>' + picker() + "</div>";
      el.querySelectorAll(".actions [data-l]").forEach(function (b) { b.addEventListener("click", function () { start(+b.getAttribute("data-l")); }); });
      bindPicker();
    }
    intro();
  }

  /* ---------------- boot ---------------- */
  var el = document.getElementById("game");
  if (el && GAMES[el.getAttribute("data-game")]) run(el, el.getAttribute("data-game"));
  document.querySelectorAll("[data-best]").forEach(function (s) { var r = rec(s.getAttribute("data-best")); s.textContent = r.played ? "Your level: " + r.best : "Start at level 1"; });
  var tot = document.querySelector("[data-total-xp]");
  if (tot) { var all = load(), xp = 0; Object.keys(all).forEach(function (k) { xp += all[k].xp || 0; }); if (xp) { tot.textContent = xp + " pts"; tot.parentNode.hidden = false; } }

  /* test hook for the build checks */
  window.NX_GAMES = { gen: { "dilution-dash": dilution, "weigh-it-right": weigh, "strand-sprint": strand }, canBalance: canBalance, solve: solve, rotorFor: rotorFor, qty: qty };
})();
