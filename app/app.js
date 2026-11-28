// Doorbuster — renders the deal finder from data.js and wires up search,
// filters, sorting, the watchlist and the store compare. State lives in the
// URL hash, so a filtered view is a link you can share or screenshot.
//
// "Best of the day" follows the same filters as the deal list: filter to TVs
// and the top three are TVs. The watchlist can be shared as a link too —
// #watch=1&watchseed=airpods-pro-3,sony-xm5 pre-fills the watchlist with
// those deals, so a shared watchlist opens with items in it.

import { DEALS, COMPARES, CATEGORIES, VERDICTS, CHECKED_DATE, discountOf, money } from "./data.js";

const $ = (id) => document.getElementById(id);
const listEl = $("deal-list");
const emptyEl = $("empty");
const resultLine = $("result-line");

const VERDICT_ORDER = { "new-low": 0, strong: 1, routine: 2, "was-cheaper": 3 };

// ---- watchlist (in-memory; localStorage when the browser allows it) ----
let watch = new Set();
try {
  watch = new Set(JSON.parse(localStorage.getItem("doorbuster-watch") || "[]"));
} catch (e) { /* private mode or blocked storage: keep it in memory */ }
function saveWatch() {
  try { localStorage.setItem("doorbuster-watch", JSON.stringify([...watch])); } catch (e) { /* ignore */ }
}

// ---- state ----
const state = { q: "", cat: "", store: "", min: 0, sort: "discount", newlow: false, watch: false };

function readHash() {
  const h = new URLSearchParams(location.hash.slice(1));
  state.q = h.get("q") || "";
  state.cat = h.get("cat") || "";
  state.store = h.get("store") || "";
  state.min = Number(h.get("min") || 0);
  state.sort = h.get("sort") || "discount";
  state.newlow = h.get("newlow") === "1";
  state.watch = h.get("watch") === "1";
  // A shared watchlist link pre-fills the watchlist with the named deals.
  const seed = h.get("watchseed") || "";
  if (seed) {
    for (const id of seed.split(",")) {
      const clean = id.trim();
      if (clean && DEALS.some((d) => d.id === clean)) watch.add(clean);
    }
    saveWatch();
  }
  return { expand: h.get("deal") || "", compare: h.get("view") === "compare" };
}

function writeHash() {
  const h = new URLSearchParams();
  if (state.q) h.set("q", state.q);
  if (state.cat) h.set("cat", state.cat);
  if (state.store) h.set("store", state.store);
  if (state.min) h.set("min", String(state.min));
  if (state.sort !== "discount") h.set("sort", state.sort);
  if (state.newlow) h.set("newlow", "1");
  if (state.watch) h.set("watch", "1");
  const s = h.toString();
  history.replaceState(null, "", s ? "#" + s : location.pathname + location.search);
}

// ---- filtering + sorting ----
function filtered() {
  const q = state.q.trim().toLowerCase();
  let rows = DEALS.filter((d) => {
    if (state.cat && d.category !== state.cat) return false;
    if (state.store && d.store !== state.store) return false;
    if (discountOf(d) < state.min) return false;
    if (state.newlow && d.verdict !== "new-low") return false;
    if (state.watch && !watch.has(d.id)) return false;
    if (q) {
      const hay = (d.name + " " + d.store + " " + d.category).toLowerCase();
      if (!q.split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    return true;
  });
  const by = {
    discount: (a, b) => discountOf(b) - discountOf(a) || (b.was - b.sale) - (a.was - a.sale),
    saving: (a, b) => (b.was - b.sale) - (a.was - a.sale),
    "price-asc": (a, b) => a.sale - b.sale,
    "price-desc": (a, b) => b.sale - a.sale,
    verdict: (a, b) => VERDICT_ORDER[a.verdict] - VERDICT_ORDER[b.verdict] || discountOf(b) - discountOf(a),
  };
  return rows.sort(by[state.sort] || by.discount);
}

// Best of the day uses the SAME filters as the list (category, store, minimum
// discount, search, new-lows-only) — it never shows a deal the filter hides.
// The single new low leads, then the biggest discounts.
function topCandidates() {
  const q = state.q.trim().toLowerCase();
  return DEALS.filter((d) => {
    if (state.cat && d.category !== state.cat) return false;
    if (state.store && d.store !== state.store) return false;
    if (discountOf(d) < state.min) return false;
    if (state.newlow && d.verdict !== "new-low") return false;
    if (q) {
      const hay = (d.name + " " + d.store + " " + d.category).toLowerCase();
      if (!q.split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    return d.verdict === "new-low" || d.verdict === "strong";
  }).sort((a, b) => VERDICT_ORDER[a.verdict] - VERDICT_ORDER[b.verdict] || discountOf(b) - discountOf(a)).slice(0, 3);
}

// ---- rendering ----
function verdictBadge(d) {
  const v = VERDICTS[d.verdict];
  return `<span class="verdict ${d.verdict}" title="${v.hint}">${v.label}</span>`;
}

function dealRow(d) {
  const pct = discountOf(d);
  const saved = money(d.was - d.sale);
  const li = document.createElement("li");
  li.className = "deal";
  li.dataset.id = d.id;
  li.innerHTML = `
    <div class="deal-row">
      <div class="price-tag">
        <span class="sale">${money(d.sale)}</span>
        <span class="was">was ${money(d.was)}</span>
        <span class="pct">${pct}% off · save ${saved}</span>
      </div>
      <div class="deal-main">
        <h3>${d.name}</h3>
        <p class="deal-sub"><span class="store">${d.store}</span> · ${catLabel(d.category)}${d.ends ? " · ends " + d.ends : ""}</p>
        ${verdictBadge(d)}
      </div>
      <div class="deal-side">
        <button class="watch-btn" type="button" aria-pressed="${watch.has(d.id)}">${watch.has(d.id) ? "★ Watching" : "☆ Watch"}</button><br>
        <a class="store-link" href="${d.link}" target="_blank" rel="noopener">See it at ${d.store}</a>
      </div>
    </div>
    <div class="deal-detail">
      <p class="evidence"><strong>Why this verdict:</strong> ${d.evidence}</p>
      <p class="checked">Price checked ${CHECKED_DATE}. Source: ${d.source}. Discount worked out from ${money(d.sale)} against ${money(d.was)}.</p>
    </div>`;
  li.querySelector(".deal-row").addEventListener("click", (ev) => {
    if (ev.target.closest("a, button")) return;
    li.classList.toggle("open");
  });
  li.querySelector(".watch-btn").addEventListener("click", (ev) => {
    ev.stopPropagation();
    if (watch.has(d.id)) watch.delete(d.id); else watch.add(d.id);
    saveWatch();
    render();
  });
  return li;
}

function catLabel(id) {
  const c = CATEGORIES.find((x) => x.id === id);
  return c ? c.label : id;
}

function render() {
  const rows = filtered();
  listEl.replaceChildren(...rows.map(dealRow));
  emptyEl.hidden = rows.length > 0;
  const total = DEALS.length;
  resultLine.innerHTML = rows.length === total
    ? `Showing <b>all ${total} deals</b>, biggest discount first.`
    : `Showing <b>${rows.length} of ${total} deals</b>.`;
  // The count only shows once something is actually being watched.
  $("watch-count").textContent = watch.size ? ` (${watch.size})` : "";
  $("deals-heading").textContent = state.cat ? catLabel(state.cat) : "All deals";
  renderTop3();
}

function renderTicker() {
  const top = [...DEALS].sort((a, b) => discountOf(b) - discountOf(a)).slice(0, 3);
  $("ticker-items").innerHTML = top.map((d) =>
    `<span>${d.short || d.name} <b>${money(d.sale)}</b> (${discountOf(d)}% off, ${d.store})</span>`
  ).join("");
}

function renderTop3() {
  const top = topCandidates();
  const section = document.querySelector(".top3");
  // No top strip in the watchlist view — the watched list itself is the page.
  section.hidden = top.length === 0 || state.watch;
  if (top.length === 0) return;
  const scope = state.cat ? " — " + catLabel(state.cat)
    : state.q ? ` — “${state.q}”`
    : state.store ? " — " + state.store : "";
  $("top3-heading").textContent = "Best of the day" + scope;
  $("top3").innerHTML = top.map((d, i) => `
    <article class="top3-item">
      <span class="top3-rank">${i + 1}</span>
      ${verdictBadge(d)}
      <h3>${d.name}</h3>
      <p class="top3-price">${money(d.sale)}<span class="was">${money(d.was)}</span></p>
      <p class="top3-meta">${discountOf(d)}% off · ${d.store} · checked ${CHECKED_DATE}</p>
      <a class="top3-link" href="${d.link}" target="_blank" rel="noopener">See it at ${d.store}</a>
    </article>`).join("");
}

function renderCompare() {
  $("compare-list").innerHTML = COMPARES.map((c) => {
    const cheap = c.a.price <= c.b.price ? "a" : "b";
    const gap = money(Math.abs(c.a.price - c.b.price));
    const cell = (side) => `
      <div class="compare-price ${cheap === side ? "winner" : ""}">
        <span class="store-name">${c[side].store}</span>
        <span class="amount">${money(c[side].price)}</span>
        ${cheap === side ? `<span class="saves">Cheaper by ${gap}</span>` : `<span class="saves">&nbsp;</span>`}
      </div>`;
    return `
      <div class="compare-row">
        <div><h3>${c.name}</h3><p class="note">${c.note}</p></div>
        ${cell("a")}
        ${cell("b")}
      </div>`;
  }).join("");
}

// ---- controls ----
function buildControls() {
  const chips = $("cat-chips");
  const all = document.createElement("button");
  all.type = "button";
  all.className = "chip";
  all.textContent = "All categories";
  all.setAttribute("aria-pressed", String(!state.cat));
  all.addEventListener("click", () => { state.cat = ""; writeHash(); syncControls(); render(); });
  chips.appendChild(all);
  for (const c of CATEGORIES) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.textContent = c.label;
    b.dataset.cat = c.id;
    b.setAttribute("aria-pressed", String(state.cat === c.id));
    b.addEventListener("click", () => {
      state.cat = state.cat === c.id ? "" : c.id;
      writeHash(); syncControls(); render();
    });
    chips.appendChild(b);
  }
  const stores = [...new Set(DEALS.map((d) => d.store))].sort();
  for (const s of stores) {
    const o = document.createElement("option");
    o.value = s; o.textContent = s;
    $("store").appendChild(o);
  }
  $("q").addEventListener("input", (ev) => { state.q = ev.target.value; writeHash(); render(); });
  $("store").addEventListener("change", (ev) => { state.store = ev.target.value; writeHash(); render(); });
  $("mindisc").addEventListener("change", (ev) => { state.min = Number(ev.target.value); writeHash(); render(); });
  $("sort").addEventListener("change", (ev) => { state.sort = ev.target.value; writeHash(); render(); });
  $("only-newlow").addEventListener("change", (ev) => { state.newlow = ev.target.checked; writeHash(); render(); });
  $("only-watch").addEventListener("change", (ev) => { state.watch = ev.target.checked; writeHash(); render(); });
  window.addEventListener("hashchange", () => { readHash(); syncControls(); render(); });
}

function syncControls() {
  $("q").value = state.q;
  $("store").value = state.store;
  $("mindisc").value = String(state.min);
  $("sort").value = state.sort;
  $("only-newlow").checked = state.newlow;
  $("only-watch").checked = state.watch;
  for (const b of document.querySelectorAll("#cat-chips .chip")) {
    b.setAttribute("aria-pressed", String((b.dataset.cat || "") === state.cat));
  }
}

// ---- boot ----
const boot = readHash();
if (boot.compare) document.body.classList.add("compare-only");
$("deal-count").textContent = DEALS.length + " deals";
buildControls();
syncControls();
renderTicker();
render();
renderCompare();
if (boot.expand) {
  const li = listEl.querySelector(`[data-id="${boot.expand}"]`);
  if (li) li.classList.add("open");
}
// Note: a plain #compare fragment is scrolled to natively by the browser;
// no scripted scrolling here — scrollIntoView during load breaks headless
// screenshots in this environment.
