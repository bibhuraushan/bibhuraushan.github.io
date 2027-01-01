/* Papers and citations per year, side by side.
   Citations, h-index and i10-index come from data/metrics.json (tools/update_metrics.py),
   refereed papers from data/publications.json (tools/update_publications.py). */
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const el = (name, attrs = {}, parent) => {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    parent?.appendChild(n);
    return n;
  };

  // Every bar carries its value, so the chart needs no y axis.
  // A year with a "first" count gets a stacked bar: first author below, co-author above.
  function draw(box, years, name) {
    const W = Math.max(box.clientWidth, 280), H = 200, top = 18, base = H - 24;
    const max = Math.max(...years.map((d) => d.total));
    const slot = W / years.length, bar = Math.min(44, slot * 0.6);

    box.innerHTML = "";
    const label = `${name} per year: ` + years.map((d) => `${d.year}, ${d.total}` + (d.first ? ` (${d.first} first author)` : "")).join("; ");
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": label }, box);
    years.forEach((d, i) => {
      const mid = slot * (i + 0.5), h = (d.total / max) * (base - top);
      const first = ((d.first || 0) / max) * (base - top);
      const gap = first && first < h ? 2 : 0;
      const g = el("g", { class: "year" }, svg);
      // Full-height hover area, so short bars are easy to hit.
      el("rect", { x: slot * i, y: 0, width: slot, height: H, fill: "transparent" }, g);
      el("rect", { class: "bar", x: mid - bar / 2, y: base - h, width: bar, height: h - first - gap }, g);
      if (first) el("rect", { class: "bar-first", x: mid - bar / 2, y: base - first, width: bar, height: first }, g);
      el("text", { class: "marker-label", x: mid, y: base - h - 5, "text-anchor": "middle" }, g).textContent = d.total;
      el("text", { class: "axis-label", x: mid, y: H - 6, "text-anchor": "middle" }, g).textContent = d.year;
    });
    el("line", { class: "zero-line", x1: 0, x2: W, y1: base, y2: base }, svg);
  }

  // Redraws when the width changes, including when the hidden tab is first opened.
  function chart(box, years, name) {
    draw(box, years, name);
    let w = box.clientWidth;
    new ResizeObserver(() => { if (Math.abs(box.clientWidth - w) > 20) { w = box.clientWidth; draw(box, years, name); } }).observe(box);
  }

  async function mount(row) {
    const [{ metrics }, { items }] = await Promise.all([Site.json("data/metrics.json"), Site.json("data/publications.json")]);
    const papers = items.filter((p) => p.category === "refereed");
    // ADS splits citations by refereed status of both papers; the four groups add up to the total.
    const groups = Object.entries(metrics.histograms.citations).filter(([name]) => !name.endsWith("normalized")).map(([, counts]) => counts);
    // Both charts show the same years.
    const years = [...new Set([...Object.keys(groups[0]), ...papers.map((p) => String(p.year))])].sort();
    const firstAuthor = papers.filter((p) => p.first_author);
    const countIn = (list, year) => list.filter((p) => String(p.year) === year).length;

    row.querySelector("[data-total-papers]").textContent = papers.length;
    row.querySelector("[data-first-papers]").textContent = firstAuthor.length;
    row.querySelector("[data-coauthor-papers]").textContent = papers.length - firstAuthor.length;
    row.querySelector("[data-total-citations]").textContent = metrics["citation stats"]["total number of citations"];
    row.querySelector("[data-h-index]").textContent = metrics.indicators.h;
    row.querySelector("[data-i10-index]").textContent = metrics.indicators.i10;

    chart(row.querySelector("[data-paper-chart]"), years.map((year) => ({ year, total: countIn(papers, year), first: countIn(firstAuthor, year) })), "Refereed papers");
    chart(row.querySelector("[data-citation-chart]"), years.map((year) => ({ year, total: groups.reduce((sum, g) => sum + (g[year] || 0), 0) })), "Citations");
  }

  document.addEventListener("DOMContentLoaded", () => {
    const row = document.querySelector("[data-metrics]");
    if (row) mount(row).catch(() => row.remove());
  });
})();
