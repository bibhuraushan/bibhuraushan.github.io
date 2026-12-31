/* Citation metrics: reads data/metrics.json (written by tools/update_metrics.py).
   Shows total citations, h-index, i10-index and citations per year. */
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
  function draw(box, years) {
    const W = Math.max(box.clientWidth, 280), H = 200, top = 18, base = H - 24;
    const max = Math.max(...years.map((d) => d.total));
    const slot = W / years.length, bar = Math.min(44, slot * 0.6);

    box.innerHTML = "";
    const label = "Citations per year: " + years.map((d) => `${d.year}, ${d.total}`).join("; ");
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": label }, box);
    years.forEach((d, i) => {
      const mid = slot * (i + 0.5), h = (d.total / max) * (base - top);
      const g = el("g", { class: "cite-year" }, svg);
      // Full-height hover area, so short bars are easy to hit.
      el("rect", { x: slot * i, y: 0, width: slot, height: H, fill: "transparent" }, g);
      el("rect", { class: "cite-bar", x: mid - bar / 2, y: base - h, width: bar, height: h }, g);
      el("text", { class: "marker-label", x: mid, y: base - h - 5, "text-anchor": "middle" }, g).textContent = d.total;
      el("text", { class: "axis-label", x: mid, y: H - 6, "text-anchor": "middle" }, g).textContent = d.year;
    });
    el("line", { class: "zero-line", x1: 0, x2: W, y1: base, y2: base }, svg);
  }

  async function mount(card) {
    const { metrics } = await Site.json("data/metrics.json");
    // ADS splits citations by refereed status of both papers; the four groups add up to the total.
    const groups = Object.entries(metrics.histograms.citations).filter(([name]) => !name.endsWith("normalized")).map(([, counts]) => counts);
    const years = Object.keys(groups[0]).map((year) => ({ year, total: groups.reduce((sum, g) => sum + g[year], 0) }));
    card.querySelector("[data-total-citations]").textContent = metrics["citation stats"]["total number of citations"];
    card.querySelector("[data-h-index]").textContent = metrics.indicators.h;
    card.querySelector("[data-i10-index]").textContent = metrics.indicators.i10;

    const box = card.querySelector("[data-citation-chart]");
    draw(box, years);
    let w = box.clientWidth;
    new ResizeObserver(() => { if (Math.abs(box.clientWidth - w) > 20) { w = box.clientWidth; draw(box, years); } }).observe(box);
  }

  document.addEventListener("DOMContentLoaded", () => {
    const card = document.querySelector("[data-metrics]");
    if (card) mount(card).catch(() => card.remove());
  });
})();
