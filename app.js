(() => {
  "use strict";

  const KEY = "calendar.events.v1";
  const $ = (id) => document.getElementById(id);
  const els = { title: $("month-title"), grid: $("grid"), prev: $("prev"), next: $("next"), today: $("today"), dayTitle: $("day-title"),
    events: $("events"), none: $("none"), form: $("form"), text: $("title"), at: $("at"), error: $("error"), live: $("live"),
    weekdays: document.querySelector(".weekdays") };

  const pad = (n) => String(n).padStart(2, "0");
  const key = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`; // m is 0-based
  const fromKey = (k) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
  const keyOf = (date) => key(date.getFullYear(), date.getMonth(), date.getDate());
  const addDays = (k, n) => { const d = fromKey(k); d.setDate(d.getDate() + n); return keyOf(d); };
  const todayKey = () => keyOf(new Date());
  const time12 = (t) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${pad(m)} ${h < 12 ? "am" : "pm"}`; };

  /** { "YYYY-MM-DD": [{id, title, time}] } */
  let events = load();
  let selected = todayKey();
  let view = fromKey(selected); view.setDate(1); // first of the month being shown

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "{}");
      const clean = {};
      for (const [k, list] of Object.entries(raw)) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !Array.isArray(list)) continue;
        const ok = list.filter((e) => e && typeof e.title === "string").map((e) => ({ id: String(e.id), title: e.title.slice(0, 60), time: /^\d{2}:\d{2}$/.test(e.time) ? e.time : "" }));
        if (ok.length) clean[k] = ok;
      }
      return clean;
    } catch { return {}; }
  }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(events)); } catch { /* storage unavailable */ } };
  const sorted = (k) => [...(events[k] || [])].sort((a, b) => (a.time || "99:99").localeCompare(b.time || "99:99") || a.title.localeCompare(b.title));

  // Monday-first weekday header
  const names = [...Array(7)].map((_, i) => new Date(2024, 0, 1 + i)); // 1 Jan 2024 was a Monday
  els.weekdays.innerHTML = names.map((d) => `<span>${d.toLocaleDateString(undefined, { weekday: "short" })}</span>`).join("");

  function renderMonth(focus) {
    const y = view.getFullYear(), m = view.getMonth();
    els.title.textContent = view.toLocaleDateString(undefined, { month: "long", year: "numeric" });
    const lead = (view.getDay() + 6) % 7; // blanks before the 1st (Monday = 0)
    const start = new Date(y, m, 1 - lead);
    const today = todayKey();
    els.grid.textContent = "";
    for (let w = 0; w < 6; w++) {
      const row = document.createElement("div"); row.className = "week"; row.setAttribute("role", "row");
      for (let i = 0; i < 7; i++) {
        const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7 + i);
        const k = keyOf(d), n = (events[k] || []).length;
        const cell = document.createElement("button");
        cell.type = "button"; cell.setAttribute("role", "gridcell"); cell.dataset.date = k;
        cell.className = "cell" + (d.getMonth() !== m ? " other" : "") + (k === today ? " today" : "") + (k === selected ? " selected" : "");
        cell.tabIndex = k === selected ? 0 : -1;
        cell.setAttribute("aria-selected", String(k === selected));
        cell.setAttribute("aria-label", `${d.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}${k === today ? ", today" : ""}${n ? `, ${n} event${n > 1 ? "s" : ""}` : ""}`);
        const num = document.createElement("span"); num.className = "num"; num.textContent = d.getDate();
        cell.append(num);
        if (n) { const dots = document.createElement("span"); dots.className = "dots"; dots.setAttribute("aria-hidden", "true"); dots.textContent = "•".repeat(Math.min(n, 3)) + (n > 3 ? "+" : ""); cell.append(dots); }
        row.append(cell);
      }
      els.grid.append(row);
    }
    if (focus) els.grid.querySelector(`[data-date="${selected}"]`)?.focus();
  }

  function renderDay() {
    els.dayTitle.textContent = fromKey(selected).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const list = sorted(selected);
    els.none.hidden = list.length > 0;
    els.events.textContent = "";
    for (const e of list) {
      const li = document.createElement("li");
      const t = document.createElement("span"); t.className = "etime"; t.textContent = e.time ? time12(e.time) : "All day";
      const name = document.createElement("span"); name.className = "etitle"; name.textContent = e.title;
      const del = document.createElement("button"); del.type = "button"; del.className = "icon"; del.textContent = "✕";
      del.setAttribute("aria-label", `Delete ${e.title}`);
      del.addEventListener("click", () => {
        events[selected] = events[selected].filter((x) => x.id !== e.id);
        if (!events[selected].length) delete events[selected];
        save(); renderDay(); renderMonth(); els.live.textContent = "Event deleted";
      });
      li.append(t, name, del);
      els.events.append(li);
    }
  }

  function select(k, focus) {
    selected = k;
    const d = fromKey(k);
    if (d.getFullYear() !== view.getFullYear() || d.getMonth() !== view.getMonth()) view = new Date(d.getFullYear(), d.getMonth(), 1);
    renderMonth(focus); renderDay();
  }

  const goMonth = (delta) => {
    const d = fromKey(selected), last = new Date(view.getFullYear(), view.getMonth() + delta + 1, 0).getDate();
    const target = new Date(view.getFullYear(), view.getMonth() + delta, Math.min(d.getDate(), last));
    select(keyOf(target));
  };

  els.prev.addEventListener("click", () => goMonth(-1));
  els.next.addEventListener("click", () => goMonth(1));
  els.today.addEventListener("click", () => select(todayKey()));

  els.grid.addEventListener("click", (e) => { const c = e.target.closest("[data-date]"); if (c) select(c.dataset.date); });
  els.grid.addEventListener("keydown", (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (step) { e.preventDefault(); select(addDays(selected, step), true); }
    else if (e.key === "PageUp" || e.key === "PageDown") { e.preventDefault(); goMonth(e.key === "PageUp" ? -1 : 1); els.grid.querySelector(`[data-date="${selected}"]`)?.focus(); }
    else if (e.key === "Home" || e.key === "End") { e.preventDefault(); const d = fromKey(selected); select(addDays(selected, e.key === "Home" ? -((d.getDay() + 6) % 7) : 6 - ((d.getDay() + 6) % 7)), true); }
  });

  els.form.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = els.text.value.trim();
    if (!title) { els.error.textContent = "Give the event a name."; els.text.setAttribute("aria-invalid", "true"); els.text.focus(); return; }
    els.error.textContent = ""; els.text.removeAttribute("aria-invalid");
    (events[selected] ||= []).push({ id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()), title, time: els.at.value });
    save(); els.form.reset(); renderDay(); renderMonth(); els.live.textContent = `Added ${title}`; els.text.focus();
  });
  els.text.addEventListener("input", () => { els.error.textContent = ""; els.text.removeAttribute("aria-invalid"); });

  window.addEventListener("storage", (e) => { if (e.key === KEY) { events = load(); renderDay(); renderMonth(); } });
  // roll the "today" highlight over at midnight
  let lastToday = todayKey();
  setInterval(() => { if (todayKey() !== lastToday) { lastToday = todayKey(); renderMonth(); } }, 30000);

  select(selected);
})();
