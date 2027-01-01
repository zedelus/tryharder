// Nährwerttabelle aus einem Foto lesen. Läuft mit Tesseract komplett auf dem Gerät, das Foto wird nicht hochgeladen.
// Mehrere Lesedurchgänge sammeln Kandidaten. Übernommen werden Makros nur, wenn sie rechnerisch zu den kcal passen.
const LABEL = (() => {
  const KEYS = {
    f: /^\W*(?:ge?samtfett|fett|fat|lipides|grassi)(?![a-zäöü])/i,
    c: /kohlen.{0,2}[hb][yv]d|carbo[hb][yv]|^\W*glucides/i,
    p: /^\W*(?:eiw[ea]i|e[il]w[ea][il1]|prot[eéèäa][il1]n)/i
  };
  /* Freiwillige Werte. Jede Zeile liegt zwischen zwei Hauptzeilen */
  const EXTRA = { sat: /ges[äa]t?tigt|fetts[äa]u|saturate/i, sug: /zucker|sugar/i, fib: /ballast|^\W*fib(?:re|er)/i, salt: /^\W*sa[l1i][zt](?![a-zäöü])/i };
  const ENERGY = /^\W*(?:energ|br[ea]nnw)/i;
  const STOP = /davon|ges[äa]ttigt|fetts[äa]u|saturate|zucker|sugar|ballast|fibre|^\W*salz|^\W*salt/i;
  const toNum = s => +s.replace(',', '.');

  /* "5,3 g" wird oft als "5,39" gelesen, "14 g" als "14.9", und Kommas gehen verloren. Gewicht: wie glaubwürdig die Lesart ist */
  function variants(t, unit) {
    const two = !unit && t.match(/^(\d+[.,]\d)\d$/); if (two && toNum(t) >= 1) return new Map([[toNum(two[1]), 1], [toNum(t), .2]]);
    const o = new Map(), add = (v, w) => { const n = toNum(v); if (/^\d+([.,]\d+)?$/.test(v) && n <= 100 && !(o.get(n) >= w)) o.set(n, w); };
    const nine = t.match(/^(\d+(?:[.,]\d+)?)[.,]?9$/), full = nine && !(unit && toNum(t) <= 100);
    if (full) add(nine[1], 1);
    add(t, full ? .5 : 1);
    for (const v of full ? [nine[1], t] : [t]) if (/^\d{2,3}$/.test(v)) add(v.slice(0, -1) + ',' + v.slice(-1), .3);
    return o;
  }

  /* Wörter mit Position -> Kandidaten in s. Zeilen werden Wort für Wort nach rechts verfolgt, das hält auch gewölbte Packungen aus */
  function gather(words, s, keep) {
    const W = words.map(([t, x0, y0, x1, y1]) => ({ t, x0, x1, y: (y0 + y1) / 2, h: y1 - y0 })).filter(w => /[\wäöüß]/i.test(w.t) && w.h > 3);
    if (!W.length) return;
    const H = W.map(w => w.h).sort((a, b) => a - b)[W.length >> 1];
    /* Schräglage: die Neigung, bei der sich die Wörter am besten zu Zeilen stapeln */
    let m = 0, top1 = -1;
    for (let q = -.14; q <= .141; q += .005) { const b = {}; for (const w of W) { const i = Math.round((w.y - q * w.x0) / (H * .3)); b[i] = (b[i] || 0) + 1; } const v = Object.values(b).reduce((a, n) => a + n * n, 0) - Math.abs(q); if (v > top1) { top1 = v; m = q; } }
    for (const w of W) w.y -= m * (w.x0 + w.x1) / 2;
    if (keep) s.sheets.push({ H, m, W: W.map(w => ({ t: w.t, x: w.x0, x1: w.x1, y: w.y })) });
    const row = w => {
      const o = []; let y = w.y, x = w.x1, left = W.filter(v => v !== w && v.x0 > w.x0);
      for (;;) {
        const n = left.filter(v => v.x0 >= x - H && Math.abs(v.y - y) < H * .45 + Math.min(H * .3, (v.x0 - x) * .02)).sort((a, b) => a.x0 - b.x0)[0];
        if (!n) return o;
        o.push(n); y = n.h > H * .6 && n.h < H * 1.6 ? n.y : y; x = n.x1; left = left.filter(v => v !== n && v.x0 > n.x0);
      }
    };
    const nums = r => r.flatMap((w, i) => { const m = w.t.match(/^[^\d(]{0,2}(\d{1,3}(?:[.,]\d{1,2})?|\d{3,4})(.*)$/); return m && !/^\s*(?:%|m[gl9]|µ|k)/i.test(m[2]) && !/^(?:%|m[gl]$|µg|k[cjJ])/i.test(r[i + 1]?.t || '') ? [{ t: m[1], unit: /^\s*g/.test(m[2]) || /^g\b/.test(r[i + 1]?.t || ''), w }] : []; });

    /* Spalte "100 g": steht sie rechts von der Portion, zählt der zweite Wert */
    const hun = W.filter(w => /^\W*(?:100|1oo|10o)(?:\W*$|g|9$|m)/i.test(w.t)), col = hun.some(h => W.some(w => /^\W*(?:portion|serving)/i.test(w.t) && Math.abs(w.y - h.y) < H * 1.5 && w.x1 < h.x0) && !W.some(w => /^\W*(?:portion|serving)/i.test(w.t) && Math.abs(w.y - h.y) < H * 2.5 && w.x0 > h.x1)) ? 1 : 0;
    const all = W.map(w => w.t).join(' ');
    if (/100\s?m[l1i]/i.test(all)) s.ml++; if (/100\s?[g9]\b/i.test(all)) s.g++;
    const por = all.match(/(?:portion|serving)\D{0,12}?(\d{2,3})\s?(g|ml|[9)])/i); if (por && por[1] !== '100') s.portion.push(+por[1]);

    /* kcal nur, wenn kJ dazu passt (kJ = 4,184 * kcal). Die Angabe für 100 g steht vor der für die Portion */
    const big = W.flatMap(w => [...w.t.matchAll(/\d{1,2}[.,]\d{3}(?!\d)|\d{1,4}/g)].map(m => ({ n: +m[0].replace(/[.,]/g, ''), x: w.x0, y: w.y })));
    const near = W.filter(w => ENERGY.test(w.t) || /kca|k[jJ]\b/i.test(w.t));
    const pairs = [];
    for (const a of big) if (a.n >= 40 && a.n <= 3800 && near.some(w => Math.abs(w.y - a.y) < H * 2)) for (const b of big) {
      const near2 = Math.abs(a.y - b.y) < H * 2.6 && Math.abs(a.x - b.x) < H * 12;
      if (near2 && b.n >= 10 && b.n <= 900 && Math.abs(a.n / b.n - 4.184) < .06 + 2.5 / b.n) pairs.push({ k: b.n, x: a.x, y: a.y });
    }
    const y0 = Math.min(...pairs.map(p => p.y)); for (let i = pairs.length; i--;) if (pairs[i].y > y0 + H * 2.5) pairs.splice(i, 1);
    pairs.sort((a, b) => a.x - b.x);
    const k = pairs[Math.min(col, pairs.length - 1)]?.k;
    if (k) { s.k.set(k, (s.k.get(k) || 0) + 1); s.pair = true; }
    /* Nur kcal oder nur kJ lesbar: zählt allein nicht, aber wenn die Makros dazu passen */
    const one = (re, f) => { const a = W.flatMap((w, i) => { const g = w.t.match(re) || (words.length && /^\W*\d{2,4}$/.test(w.t) && W.some(v => re.test('1' + v.t) && v.x0 >= w.x1 - H && v.x0 < w.x1 + H * 1.5 && Math.abs(v.y - w.y) < H * .5) ? w.t.match(/(\d+)/) : null); return g && f(+g[1]) >= 10 && f(+g[1]) <= 900 ? [{ v: f(+g[1]), x: w.x0, y: w.y }] : []; }).sort((a, b) => a.y - b.y); if (!a.length) return; const l = a.filter(v => v.y < a[0].y + H * 1.5).sort((a, b) => a.x - b.x); const v = l[Math.min(col, l.length - 1)].v; s.k1.set(v, (s.k1.get(v) || 0) + .4); };
    one(/(\d+)\s?kca/i, n => n); one(/(\d+)\s?k[jJ]/, n => Math.round(n / 4.184));

    /* Vorgeschriebene Reihenfolge: Energie, Fett, Kohlenhydrate, Eiweiß, Salz. Nur Treffer, die darin liegen, zählen */
    const en = W.filter(w => ENERGY.test(w.t) || /kca[l1i]/i.test(w.t)).map(w => w.y), yE = k ? y0 : en.length ? Math.min(...en) : -1;
    const first = (key, from, to) => { const l = W.filter(w => KEYS[key].test(w.t) && w.y > from && w.y < to && !W.some(v => STOP.test(v.t) && v.x1 <= w.x0 + H && Math.abs(v.y - w.y) < H * .6)).sort((a, b) => a.y - b.y); return l.filter(w => w.y < l[0].y + H * 2.5); };
    const C = first('c', yE, 1e9), yC = C[0]?.y, F = first('f', yE - H * .5, yC ?? 1e9), yF = F[0]?.y;
    const salt = W.filter(w => /^\W*(?:salz|salt)/i.test(w.t) && w.y > (yC ?? yF ?? yE)).map(w => w.y), P = first('p', yC ?? yF ?? yE, salt.length ? Math.min(...salt) + H * .5 : 1e9);
    for (const [key, list] of [['f', F], ['c', C], ['p', P]]) for (const w of list) {
      let line = row(w), q = 1; const cut = line.findIndex(v => /mil[ck]h?|melk|wasser|water|lait|eau/i.test(v.t)); if (cut >= 0) line = line.slice(0, cut);
      const unit = line.some(v => /^\(.{1,2}\)?$|^@$/.test(v.t)); /* Einheit steht schon in der Zeile: "Fett (g) 30,9" */
      let r = nums(line);
      if (!r.length) { /* Wert steht bei mehrsprachigen Zeilen oft eine Zeile tiefer oder höher */
        const next = W.filter(v => v.y > w.y + H * .7 && v.y < w.y + H * 2.2 && v.x0 < w.x0 + H * 8 && !STOP.test(v.t) && !Object.values(KEYS).some(k => k.test(v.t))).sort((a, b) => a.x0 - b.x0)[0];
        if (next && !W.some(v => STOP.test(v.t) && Math.abs(v.y - next.y) < H * .6 && v.x0 < next.x0 + H * 12)) r = nums(row(next)); q = .6;
      }
      const n = r[Math.min(col, r.length - 1)]; if (!n || key === 'p' && /^100/.test(n.t)) continue;
      for (const [v, g] of variants(n.t, n.unit || unit)) s[key].set(v, (s[key].get(v) || 0) + g * q);
    }

    s.passes++;
    const yF1 = F[0]?.y, yP = P[0]?.y, ySalt = salt.length ? Math.min(...salt) : null, lim = { sat: [yF1, yC], sug: [yC, yP], fib: [yC, ySalt ?? (yP == null ? null : yP + H * 5)], salt: [yP ?? yC, yP == null ? null : yP + H * 9] };
    for (const key of X) {
      const [from, to] = lim[key]; if (from == null || to == null) continue;
      const seen = new Set(), here = new Map();
      for (const w of W) {
        if (!EXTRA[key].test(w.t) || w.y < from + H * .5 || w.y > to + (key === 'salt' ? 0 : -H * .4)) continue;
        const line = row(w), unit = line.some(v => /^\(.{1,2}\)?$|^@$/.test(v.t)), n = nums(line)[Math.min(col, nums(line).length - 1)]; if (!n || seen.has(n.w)) continue;
        seen.add(n.w);
        /* Salz unter 1 g hat zwei Nachkommastellen: "0,19" kann 0,1 g oder 0,19 heißen und bleibt deshalb unentschieden */
        const raw = n.w.t.match(/\d+[.,]\d{1,3}/)?.[0], open = n.unit || unit;
        const list = key === 'salt' && raw && toNum(raw) < 1 ? (/\d{3}$/.test(raw) ? [[toNum(!open && raw.endsWith('9') ? raw.slice(0, -1) : raw), 1]] : !open && raw.endsWith('9') ? [[toNum(raw), 1], [toNum(raw.slice(0, -1)), 1]] : [[toNum(raw), 1]]) : [...variants(key !== 'salt' && /^\d+[.,]\d9$/.test(n.t) ? n.t.slice(0, -1) : n.t, open)];
        for (const [v, g] of list) here.set(v, Math.max(here.get(v) || 0, g));
      }
      for (const [v, g] of here) s[key].set(v, (s[key].get(v) || 0) + g);
    }
  }

  const X = Object.keys(EXTRA);
  const fresh = () => ({ sheets: [], passes: 0, sat: new Map(), sug: new Map(), fib: new Map(), salt: new Map(), k: new Map(), k1: new Map(), p: new Map(), c: new Map(), f: new Map(), ml: 0, g: 0, portion: [] });
  const top = m => [...m].sort((a, b) => b[1] - a[1]);

  /* Beste Kombination, deren Energie zu den kcal passt. Ballaststoffe dürfen etwas fehlen. Sonst bleiben die Makros leer */
  function decide(s) {
    const r = { k: top(s.k)[0]?.[0] ?? null, p: null, c: null, f: null, ml: s.ml > s.g, portion: s.portion[0] || null, sure: false };
    const l = [], often = m => { const t = top(m); return t.filter(x => x[1] >= t[0][1] * .4); };
    for (const [k, wk] of [...often(s.k), ...top(s.k1).filter(([v]) => !s.k.has(v)).slice(0, 4)]) for (const [p, wp] of often(s.p)) for (const [c, wc] of often(s.c)) for (const [f, wf] of often(s.f)) {
      const e = 4 * p + 4 * c + 9 * f; if (p + c + f > 101 || e > k * 1.02 + 2 || e < k * .93 - 2) continue;
      l.push({ score: wk + wp + wc + wf - 2 * Math.abs(e - k) / k, weak: Math.min(wp, wc, wf), k, p, c, f });
    }
    l.sort((a, b) => b.score - a.score); const best = l[0];
    /* Gibt es eine fast gleich gute, aber andere Lesart, ist das Ergebnis nicht sicher */
    if (best && best.weak >= .5 && !l.some(x => x.score > best.score - .45 && ['p', 'c', 'f'].some(i => Math.abs(x[i] - best[i]) > Math.max(.3, best[i] * .03)))) Object.assign(r, { k: best.k, p: best.p, c: best.c, f: best.f, sure: true });
    for (const k of X) r[k] = null;
    if (r.sure) {
      const max = { sat: r.f + .05, sug: r.c + .05, fib: 100.5 - r.p - r.c - r.f, salt: Math.min(12, 100.5 - r.p - r.c - r.f) };
      for (const k of X) { const t = top(s[k]).filter(([v]) => v <= max[k]); if (t[0]?.[1] >= 1.25 && !(t[1]?.[1] > t[0][1] * .6)) r[k] = t[0][0]; }
    }
    /* Einzelne Werte nur, wenn ein anderer ganz fehlt. Widersprechen sie sich, bleibt alles leer */
    if (!r.sure) {
      const b = ['p', 'c', 'f'].map(i => top(s[i])).map(t => t[0]?.[1] >= 1 ? t : []), v = b.map(t => t[0]?.[0] ?? null);
      const clear = b.every(t => !t[1] || t[1][1] < t[0][1] * .7), e = 4 * v[0] + 4 * v[1] + 9 * v[2];
      if (v.includes(null) && clear && r.k != null && e <= r.k * 1.02 + 2) [r.p, r.c, r.f] = v;
    }
    return r;
  }

  /* Mehrere Sorten nebeneinander (Proteinpulver): jede kcal-Spalte einzeln lesen. Nur ab drei ähnlichen Spalten, sonst ist es 100 g und Portion */
  /* Eine Spalte auswerten. Die Durchgänge müssen sich bei den Ziffern einig sein. Fehlt das Komma überall, entscheidet die Energie, wohin es gehört */
  function strict({ raw, ks }) {
    const most = l => { const n = {}; for (const x of l) n[x] = (n[x] || 0) + 1; return Object.entries(n).sort((a, b) => b[1] - a[1])[0] || ['', 0]; };
    const r = { k: most(ks)[1] >= 2 ? +most(ks)[0] : null, p: null, c: null, f: null, ml: false, portion: null, sure: false }; for (const i of X) r[i] = null;
    if (r.k == null) return r;
    const pick = i => {
      const l = raw[i] || [], [d, n] = most(l.map(t => t.replace(/\D/g, ''))); if (n < 2 || n < l.length * .74) return [];
      const own = l.filter(t => t.replace(/\D/g, '') === d), dot = own.filter(t => /\D/.test(t)); if (dot.length) return [toNum(most(dot)[0])];
      return d.length > 1 ? [+d, +d / 10] : [+d];
    };
    const P = pick('p'), C = pick('c'), F = pick('f'), e = (p, c, f) => 4 * p + 4 * c + 9 * f, l = [];
    for (const p of P) for (const c of C) for (const f of F) if (e(p, c, f) > r.k * .96 - 2 && e(p, c, f) < r.k * 1.02 + 2) l.push([p, c, f]);
    if (l.length === 1) {
      [r.p, r.c, r.f] = l[0]; r.sure = true; const rest = 100.5 - r.p - r.c - r.f, max = { sat: r.f, sug: r.c, fib: rest, salt: Math.min(12, rest) };
      for (const i of X) { const v = pick(i).filter(v => v <= max[i]); if (v.length === 1) r[i] = v[0]; }
    } else if (!P.length || !C.length || !F.length) {
      const v = [P, C, F].map(l => l[0] ?? null); if (e(...v) < r.k * 1.02 + 2) [r.p, r.c, r.f] = v;
    }
    return r;
  }
  const kcals = sheets => sheets.map(({ W, H, m }) => {
      const l = W.flatMap(w => { const g = w.t.match(/^([^\dilI]{0,2})(\d[\dilI]{2})\D{0,2}k\D{0,2}[ac]/) || (/^\D{0,2}\d{3}$/.test(w.t) && W.some(v => /^k\D{0,2}[ac]/i.test(v.t) && Math.abs(v.y - w.y) < H * .5 && v.x > w.x && v.x - w.x < H * 3.5) ? w.t.match(/^(\D{0,2})(\d{3})/) : null); return g ? [{ k: +g[2].replace(/[ilI]/g, 1), x: w.x, x1: Math.max(w.x1, ...W.filter(v => /^k\D{0,2}[ac]/i.test(v.t) && Math.abs(v.y - w.y) < H * .5 && v.x > w.x && v.x - w.x < H * 3.5).map(v => v.x1)), y: w.y }] : []; });
      const best = l.map(a => l.filter(b => Math.abs(a.y - b.y) < H)).sort((a, b) => b.length - a.length)[0] || [];
      return { l: best, W, H, m };
    });
  /* Linker und rechter Rand jeder Spalte */
  function columns(sheets, min = 2) {
    const hits = kcals(sheets);
    if (sheets.some(({ W }) => W.some(w => /^\W*(?:portion|serving)/i.test(w.t)))) return [];
    const cols = [];
    for (const { l, H } of hits) if (l.length >= 3) for (const a of l) { const c = cols.find(c => Math.abs(c.x - a.x) < H * 1.3); if (c) { c.ks.push(a.k); c.xs.push(a.x); c.x1 = Math.max(c.x1, a.x1); c.x = c.xs.slice().sort((a, b) => a - b)[c.xs.length >> 1]; } else cols.push({ x: a.x, x1: a.x1, xs: [a.x], ks: [a.k] }); }
    const C = cols.filter(c => c.xs.length >= min).sort((a, b) => a.x - b.x), k = C.map(c => c.ks.slice().sort((a, b) => a - b)[c.ks.length >> 1]);
    return C.length >= 3 && Math.max(...k) < Math.min(...k) * 1.5 ? C : [];
  }
  function sorts(C, sheets) {
    for (const c of C) c.raw = {};
    for (const { l, W, H, m } of kcals(sheets)) {
      const yE = l.length ? l[0].y : Math.min(...W.filter(w => ENERGY.test(w.t)).map(w => w.y)), left = W.filter(w => w.x < C[0].x - H);
      const first = (re, y) => Math.min(...left.filter(w => re.test(w.t) && w.y > y).map(w => w.y)), yF = first(KEYS.f, yE - H * .5), yC = first(KEYS.c, yF + H), yP = first(KEYS.p, yC + H), yS = first(EXTRA.salt, yP + H * .5);
      for (const c of C) {
        const own = W.filter(w => /\d/.test(w.t) && w.x > c.x - H * 1.3 && w.x < c.x + H * 1.3);
        const a = l.find(a => Math.abs(a.x - c.x) < H * 1.3); if (a) c.ks.push(a.k);
        const put = (key, l) => { const w = l.sort((a, b) => Math.abs(a.x - c.x) - Math.abs(b.x - c.x))[0]; let t = w?.t.match(/\d+(?:[.,]\d+)?/)?.[0]; if (!t) return;
          /* Beginnt die Zahl links vom Spaltenrand, ist die erste Ziffer ein Rest der Trennlinie. Eine einzelne 1 ist meist eine halbe 11 */
          if (/^\d{2}/.test(t) && w.x + m * (w.y - yE) < (a ? a.x : c.x) - H * .22) t = t.slice(1);
          if (t === '1') return;
          (c.raw[key] ||= []).push(key === 'salt' ? t : t.replace(/([.,]\d)\d+$/, '$1')); };
        const on = y => own.filter(w => Math.abs(w.y - y) < H * .6), between = (a, b) => { const l = own.filter(w => w.y > a + H * .6 && w.y < b - H * .6); return l.length && Math.max(...l.map(w => w.y)) - Math.min(...l.map(w => w.y)) < H * .6 ? l : []; };
        if (isFinite(yF)) put('f', on(yF)); if (isFinite(yC)) { put('c', on(yC)); if (isFinite(yF)) put('sat', between(yF, yC)); }
        if (isFinite(yP)) { put('p', on(yP)); if (isFinite(yC)) put('sug', between(yC, yP)); } if (isFinite(yS)) put('salt', on(yS));
      }
    }
    const r = C.map(c => strict(c)).filter(x => x.k), k = r.map(x => x.k);
    return k.length >= 3 && Math.max(...k) < Math.min(...k) * 1.5 ? r : [];
  }

  /* Graustufen, Beleuchtung ausgleichen, helle Schrift auf dunklem Grund umkehren */
  function prep(src, size, wide = 1, sign = 0) {
    const q = Math.min(2, size / Math.max(src.width, src.height)), w = Math.round(src.width * q * wide), h = Math.round(src.height * q);
    const mk = (a, b) => { const c = document.createElement('canvas'); c.width = a; c.height = b; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; return [c, x]; };
    const [c, x] = mk(w, h), [s, y] = mk(Math.ceil(w / 40 / wide), Math.ceil(h / 40)), [b, z] = mk(w, h);
    x.drawImage(src, 0, 0, w, h); y.drawImage(c, 0, 0, s.width, s.height); z.drawImage(s, 0, 0, w, h);
    const A = x.getImageData(0, 0, w, h), a = A.data, B = z.getImageData(0, 0, w, h).data, d = new Float32Array(w * h); let v = 0, sk = 0;
    for (let i = 0, j = 0; i < d.length; i++, j += 4) { const t = d[i] = .3 * (a[j] - B[j]) + .59 * (a[j + 1] - B[j + 1]) + .11 * (a[j + 2] - B[j + 2]); v += t * t; sk += t * t * t; }
    c.sign = sign || (sk > 0 ? -1 : 1); const f = c.sign * 60 / (Math.sqrt(v / d.length) || 1);
    for (let i = 0, j = 0; i < d.length; i++, j += 4) a[j] = a[j + 1] = a[j + 2] = Math.max(0, Math.min(255, 190 + f * d[i]));
    x.putImageData(A, 0, 0); return c;
  }

  /* Bereich der Tabelle: um die erkannten Nährwertwörter herum, nach rechts bis zur Zahlenspalte */
  function area(l, c) {
    const t = l.filter(([t]) => ENERGY.test(t) || STOP.test(t) || Object.values(KEYS).some(k => k.test(t)) || /^kcal$|^k[jJ]$/.test(t)); if (t.length < 3) return null;
    const med = i => t.map(w => w[i]).sort((a, b) => a - b)[t.length >> 1], h = t.map(w => w[4] - w[2]).sort((a, b) => a - b)[t.length >> 1], n = t.filter(w => Math.abs(w[2] - med(2)) < h * 22 && Math.abs(w[1] - med(1)) < h * 40);
    const y0 = Math.min(...n.map(w => w[2])) - h * 3, y1 = Math.max(...n.map(w => w[4])) + h * 2, x0 = Math.min(...n.map(w => w[1])), m = Math.max(...n.map(w => w[3])), x1 = Math.max(m, ...l.filter(w => /\d/.test(w[0]) && w[2] > y0 && w[4] < y1 && w[1] < m + h * 30).map(w => w[3]));
    return { n: t.length, x0: Math.max(0, x0) / c.width, y0: Math.max(0, y0) / c.height, x1: Math.min(c.width, Math.max(x1, m + h * 12)) / c.width, y1: Math.min(c.height, y1) / c.height };
  }

  let lib;
  const load = dir => lib ??= new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = dir + 'tesseract.min.js'; s.onload = ok;
    s.onerror = () => { lib = null; s.remove(); no(new Error('Texterkennung nicht geladen')); };
    document.head.append(s);
  });
  const flat = d => (d.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines.flatMap(l => l.words.map(w => [w.text, w.bbox.x0, w.bbox.y0, w.bbox.x1, w.bbox.y1]))));

  async function read(src) {
    const dir = new URL('lib/tesseract/', document.baseURI).href; await load(dir);
    const w = await Tesseract.createWorker('deu', 1, { workerPath: dir + 'worker.min.js', corePath: dir + 'tesseract-core-simd-lstm.wasm.js', langPath: dir.slice(0, -1), workerBlobURL: false, cacheMethod: 'none' });
    try {
      const s = fresh(); let r, sign;
      const rd = async (c, psm) => { await w.setParameters({ tessedit_pageseg_mode: psm }); return flat((await w.recognize(c, {}, { text: false, blocks: true })).data); };
      const crop = (a, p) => { const pad = (a.x1 - a.x0) * p, x0 = Math.max(0, a.x0 - pad) * src.width, y0 = Math.max(0, a.y0 - pad) * src.height, x1 = Math.min(1, a.x1 + pad) * src.width, y1 = Math.min(1, a.y1 + pad) * src.height; const c = document.createElement('canvas'); c.width = x1 - x0; c.height = y1 - y0; c.getContext('2d').drawImage(src, x0, y0, c.width, c.height, 0, 0, c.width, c.height); return c; };
      let many = false;
      for (const size of [1500, 2400]) {
        s.sheets = [];
        const c = prep(src, size); sign = c.sign;
        for (const psm of ['4', '11']) {
          const l = await rd(c, psm); gather(l, s, true); s.area = area(l, c) || s.area; r = decide(s);
        }
        /* Immer beide Durchgänge einer Größe: die freiwilligen Werte brauchen eine zweite Bestätigung */
        many = columns(s.sheets).length > 0; if (many) break; if (r.sure) return r;
      }
      /* Tabelle füllt das Foto nicht aus: Ausschnitt vergrößern und noch einmal lesen */
      const zoom = async a => {
        const c = crop(a, .12); if (c.width * c.height > src.width * src.height * .6 || c.width < 80) return;
        for (const size of [1500, 2200]) { const d = prep(c, size); for (const psm of ['4', '11']) { gather(await rd(d, psm), s); r = decide(s); if (r.sure) return; } }
      };
      if (!many && s.area) { await zoom(s.area); if (r.sure) return r; }
      /* Mehrere Sorten, aber nicht einzeln lesbar: lieber nichts als die Werte einer anderen Sorte */
      const none = { ...r, k: null, p: null, c: null, f: null, sat: null, sug: null, fib: null, salt: null, sure: false };
      /* Extrem schmale Schrift, helle und dunkle Schrift gemischt: umgekehrt und in die Breite gezogen suchen. Weiter geht es nur, wenn mehrere Sorten zu sehen sind */
      const W = 2.2, sq = l => l.map(([t, x0, y0, x1, y1]) => [t, x0 / W, y0, x1 / W, y1]);
      let a;
      for (const g of many ? [sign, -sign] : [-sign]) {
        const c = prep(src, 1600, W, g), l = sq(await rd(c, '11')), t = fresh(); gather(l, t, true);
        if (columns(t.sheets, 1).length && (a = area(l, { width: c.width / W, height: c.height }))) { a.sign = g; break; }
      }
      if (!a) return many ? none : r;
      const z = crop(a, .03), t = fresh(), d = prep(z, 1200, W, a.sign);
      for (const psm of ['6', '11']) gather(sq(await rd(d, psm)), t, true);
      const C = columns(t.sheets, 1); /* Zufallstreffer fallen später weg, weil die kcal zweimal gelesen werden müssen */
      if (C.length) {
        /* Rechts abschneiden und die Trennlinien zwischen den Spalten übermalen, sonst werden sie als Ziffer mitgelesen */
        const g = d.height / z.height, e = document.createElement('canvas'), u = fresh(); e.width = Math.min(z.width, (C.at(-1).x1 + 8) / g); e.height = z.height; e.getContext('2d').drawImage(z, 0, 0);
        for (const [size, modes] of [[1200, ['6', '11']], [1700, ['6', '11']]]) {
          const n = prep(e, size, W, a.sign), m = n.height / e.height / g, x = n.getContext('2d'); x.fillStyle = 'rgb(190,190,190)';
          C.forEach((c, i) => { const from = i ? C[i - 1].x1 + 6 : c.x - 24, to = c.x - 5; if (to > from) x.fillRect(from * m * W, 0, (to - from) * m * W, n.height); });
          for (const psm of modes) gather(sq(await rd(n, psm)).map(([t, x0, y0, x1, y1]) => [t, x0 / m, y0 / m, x1 / m, y1 / m]), u, true);
        }
        const l = sorts(C, u.sheets); return l.length ? { ...none, ml: false, sorts: l } : none;
      }
      return many ? none : r;
    } finally { w.terminate(); }
  }
  return { gather, decide, fresh, read, columns, sorts };
})();
