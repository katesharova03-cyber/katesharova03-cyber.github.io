/* Maria's English Garden — разбор ошибок.
   Общие функции для сайта (короткая работа над ошибками) и для страницы прописей (print.html).
   По сохранённому неверному ответу (st.ex[id].given) находит, в каком именно пропуске была ошибка. */
const MZ = (() => {
  const norm = s => String(s).toLowerCase().replace(/[’‘`]/g, "'").replace(/can't/g, "can not").replace(/won't/g, "will not").replace(/n't/g, " not").replace(/'m\b/g, " am").replace(/'re\b/g, " are").replace(/'ve\b/g, " have").replace(/'ll\b/g, " will").replace(/'s\b/g, " is").replace(/[.!?,]+$/, "").replace(/\s+/g, " ").trim();
  function lev(a, b) { const d = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t } } return d[b.length] }
  const GAP = /\[\[(.+?)\|(.+?)\]\]/g;
  const gapsOf = s => [...String(s).matchAll(GAP)].map(m => ({ answers: m[1].split("/").map(x => x.trim()), hint: m[2] }));
  const splitGiven = g => (g == null ? [] : String(g).split(" / ").map(x => x.trim()));
  const isRight = (answers, v) => answers.some(a => norm(a) === norm(v));

  /* номера неверных пропусков cloze по последнему неверному ответу */
  function wrongGaps(e, given) {
    const gaps = gapsOf(e.s), g = splitGiven(given);
    if (!g.length || g.length !== gaps.length) return null; // не можем сопоставить
    const out = []; gaps.forEach((x, i) => { if (!isRight(x.answers, g[i])) out.push(i) }); return out;
  }

  /* делим текст cloze на предложения, помня номера пропусков в каждом */
  function sentences(s) {
    const out = []; let gi = 0;
    String(s).split("\n").forEach(line => {
      // режем по . ! ? с пробелом после, но не внутри [[...]]
      const parts = []; let buf = "", depth = 0;
      for (let i = 0; i < line.length; i++) {
        const c = line[i]; buf += c;
        if (c === "[" && line[i + 1] === "[") depth++;
        if (c === "]" && line[i + 1] === "]") depth = Math.max(0, depth - 1);
        if (!depth && /[.!?]/.test(c) && (line[i + 1] === " " || i === line.length - 1)) { parts.push(buf.trim()); buf = "" }
      }
      if (buf.trim()) parts.push(buf.trim());
      parts.forEach(p => { const n = (p.match(GAP) || []).length; out.push({ text: p, gaps: [...Array(n).keys()].map(k => gi + k) }); gi += n });
    });
    return out;
  }

  /* короткая версия cloze: только предложения с ошибками */
  function mini(e, given) {
    if (e.k !== "cloze") return e;
    const wg = wrongGaps(e, given); if (!wg || !wg.length) return e;
    const sents = sentences(e.s).filter(x => x.gaps.some(i => wg.includes(i)));
    const allGaps = gapsOf(e.s).length, kept = sents.reduce((a, x) => a.concat(x.gaps), []);
    if (kept.length === allGaps) return e;
    const m = Object.assign({}, e, { s: sents.map(x => x.text).join("\n"), gmap: kept, gtotal: allGaps, mini: true });
    delete m.ru; // русский текст целиком уже не совпадает — подсказки есть у каждого пропуска
    if (e.title) m.title = e.title + " · только ошибки";
    return m;
  }
  /* ответ короткой версии → в формат полной (для сохранения) */
  function fullGiven(e, given) {
    if (!e.gmap) return given;
    const all = gapsOf(SRC[e.id] ? SRC[e.id].s : e.s).map(x => x.answers[0]);
    e.gmap.forEach((gi, n) => { all[gi] = given[n] });
    return all;
  }
  const SRC = {};
  function remember(list) { (list || []).forEach(e => { SRC[e.id] = e }) }

  /* всё для прописей: из задания и неверного ответа → строки «было → правильно» */
  const fill = (q, arr) => { let i = 0; return String(q).replace(/___/g, () => { const a = arr[i++]; return a == null ? "___" : `<u>${a}</u>` }) };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const plain = h => String(h).replace(/<[^>]+>/g, "");
  function clozeLine(text, startGap, wrongSet, givenArr) {
    let gi = startGap; const wrong = [];
    const html = esc(text).replace(/\[\[(.+?)\|(.+?)\]\]/g, (m, a) => {
      const ans = a.split("/")[0].trim(), i = gi++;
      if (wrongSet.has(i)) { wrong.push([givenArr[i] || "", ans]); return `<u>${ans}</u>` }
      return ans;
    });
    return { html, wrong };
  }
  /* одна ошибка = одна строка для прописей */
  function entries(e, rec) {
    const given = rec && rec.given, out = [];
    const base = { id: e.id, t: e.t, why: e.why || "", bad: rec ? rec.bad : 0, fresh: rec ? rec.last === false : false };
    if (e.k === "choice" || e.k === "type") {
      const a = e.k === "type" ? e.a[0] : e.a;
      if (String(e.q).includes("___")) out.push(Object.assign({}, base, { html: fill(esc(e.q), [esc(a)]), pairs: [[given || "", a]] }));
      else if (/[a-z]/i.test(a)) out.push(Object.assign({}, base, { html: `<u>${esc(a)}</u>`, pairs: [[given || "", a]], note: e.q }));
    } else if (e.k === "drag") {
      const g = splitGiven(given), pairs = e.a.map((a, i) => [g[i] || "", a]).filter(p => !g.length || norm(p[0]) !== norm(p[1]));
      out.push(Object.assign({}, base, { html: fill(esc(e.q), e.a.map(esc)), pairs }));
    } else if (e.k === "order") {
      out.push(Object.assign({}, base, { html: `<u>${esc(e.a)}</u>`, pairs: [[given || "", e.a]] }));
    } else if (e.k === "fix") {
      const toks = String(e.s).split(" "), bi = toks.findIndex(t => t.replace(/[.,!?]/g, "") === e.bad);
      const html = toks.map((t, i) => i === bi ? `<u>${esc(t.replace(e.bad, e.good))}</u>` : esc(t)).join(" ");
      out.push(Object.assign({}, base, { html, pairs: [[e.bad, e.good]], note: "В предложении была ошибка" }));
    } else if (e.k === "cloze") {
      const wg = wrongGaps(e, given), g = splitGiven(given);
      if (!wg) { // не знаем, какой пропуск: даём всё предложение целиком
        const ss = sentences(e.s); const first = ss[0];
        if (first) { const L = clozeLine(first.text, 0, new Set(), g); out.push(Object.assign({}, base, { html: L.html, pairs: [] })) }
      } else {
        const set = new Set(wg);
        sentences(e.s).forEach(x => {
          if (!x.gaps.some(i => set.has(i))) return;
          const L = clozeLine(x.text, x.gaps[0], set, g);
          out.push(Object.assign({}, base, { html: L.html, pairs: L.wrong, ru: e.ru && sentences(e.s).length === 1 ? e.ru : "" }));
        });
      }
    }
    return out.filter(x => plain(x.html).trim());
  }
  /* опечатки: слово почти правильное (1–2 буквы) */
  let KNOWN = null;
  function known() {
    if (KNOWN) return KNOWN; KNOWN = new Set();
    const add = t => String(t || "").toLowerCase().replace(/\[\[|\]\]|\|/g, " ").split(/[^a-z']+/).forEach(w => w && KNOWN.add(w));
    Object.values(SRC).forEach(e => { add(e.q); add(e.s); add(e.a); add(e.o); add(e.bank); add(e.good); add(e.p) });
    if (typeof DICT !== "undefined") DICT.forEach(d => { add(d.w); (d.ex || []).forEach(add) });
    return KNOWN;
  }
  function spelling(pairs) {
    const res = [], K = known();
    pairs.forEach(([g, a]) => {
      const gw = norm(g).split(" "), aw = norm(a).split(" ");
      if (gw.length !== aw.length) return;
      gw.forEach((w, i) => { const r = aw[i]; if (w && r && w !== r && /^[a-z']+$/.test(w) && /^[a-z']+$/.test(r) && r.length >= 3) { const d = lev(w, r); if (d >= 1 && d <= 2 && d < r.length / 2 && !K.has(w) && !r.startsWith(w) && !w.startsWith(r)) res.push([w, r]) } });
    });
    return res;
  }
  return { norm, lev, gapsOf, wrongGaps, sentences, mini, fullGiven, remember, entries, spelling, esc, plain };
})();
