/* Stride — goal-adaptive fitness tracker. No frameworks, no build step. */

const STORE_KEY = "stride-state-v1";

/* ---------------- state ---------------- */

let state = load();

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) { /* corrupted state falls through to fresh */ }
  return { profile: null, logs: {}, chat: [] };
}

function save() {
  localStorage.setItem(STORE_KEY, JSON.stringify(state));
}

/* ---------------- dates ---------------- */

const DAY_MS = 86400000;

function keyFor(d) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, "0"),
    dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}
const todayKey = () => keyFor(new Date());

function emptyDay() {
  return { calories: [], steps: 0, water: 0, sleep: null, workouts: [] };
}

function day(key = todayKey()) {
  if (!state.logs[key]) state.logs[key] = emptyDay();
  const d = state.logs[key];
  // backfill fields for logs saved by older versions
  if (!Array.isArray(d.calories)) d.calories = [];
  if (!Array.isArray(d.workouts)) d.workouts = [];
  return d;
}

function lastNDays(n) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * DAY_MS);
    out.push({ date: d, key: keyFor(d), log: state.logs[keyFor(d)] || emptyDay() });
  }
  return out;
}

/* Monday-anchored current week */
function thisWeekDays() {
  const now = new Date();
  const dow = (now.getDay() + 6) % 7; // Mon=0
  const out = [];
  for (let i = dow; i >= 0; i--) {
    const d = new Date(Date.now() - i * DAY_MS);
    out.push(state.logs[keyFor(d)] || emptyDay());
  }
  return out;
}

const kcalToday = (log) => log.calories.reduce((s, e) => s + e.kcal, 0);
const gymThisWeek = () => thisWeekDays().filter((l) => l.workouts.length > 0).length;

const fmt = (n) => Number(n).toLocaleString("en-US");

/* ---------------- focus personalities ---------------- */

const FOCUS = {
  lose: {
    label: "Lose weight",
    heading: (name) => `Keep the deficit,\n${name}.`,
    sub: (g) => `Your plan centers on food and movement: ${fmt(g.calories)} kcal a day, ${fmt(g.steps)} steps, with water, sleep and gym backing it up.`,
    order: ["calories", "steps", "gym", "water", "sleep"],
    priority: "calories",
    tips: [
      "A 10-minute walk after meals blunts the hunger that leads to snacking.",
      "Log food *before* you eat it — the pause is half the battle.",
      "Protein at breakfast keeps the afternoon calorie creep away.",
    ],
    suggestions: ["How many calories do I have left?", "Am I on track today?", "How many steps to go?", "I drank a glass of water"],
  },
  muscle: {
    label: "Build muscle",
    heading: (name) => `Show up and lift,\n${name}.`,
    sub: (g) => `Training drives your plan: ${g.gymPerWeek} gym sessions a week, fueled by ${fmt(g.calories)} kcal a day and ${g.sleep}h of sleep to recover.`,
    order: ["gym", "calories", "sleep", "water", "steps"],
    priority: "gym",
    tips: [
      "Muscle is built in the gym and assembled in bed — guard your sleep goal.",
      "Hitting your calorie goal matters as much as hitting the weights.",
      "Two glasses of water before training beats chugging after.",
    ],
    suggestions: ["How many gym sessions this week?", "Did I sleep enough?", "How many calories do I have left?", "I did a 45 min strength workout"],
  },
  sleep: {
    label: "Sleep better",
    heading: (name) => `Earn tonight's rest,\n${name}.`,
    sub: (g) => `Everything here points at ${g.sleep} hours of sleep — daytime movement, hydration and training are your levers.`,
    order: ["sleep", "water", "steps", "calories", "gym"],
    priority: "sleep",
    tips: [
      "Front-load water: hydrating early means fewer 3am wake-ups.",
      "Morning steps anchor your body clock better than evening ones.",
      "A hard gym day usually buys you deeper sleep — schedule it early.",
    ],
    suggestions: ["What's my sleep average?", "I slept 7.5 hours", "How much water is left?", "Am I on track today?"],
  },
  balance: {
    label: "Stay balanced",
    heading: (name) => `Steady as she goes,\n${name}.`,
    sub: (g) => `No single obsession — just ${fmt(g.steps)} steps, ${g.water} glasses, ${fmt(g.calories)} kcal, ${g.sleep}h sleep and ${g.gymPerWeek} sessions, kept in rhythm.`,
    order: ["steps", "water", "calories", "sleep", "gym"],
    priority: null,
    tips: [
      "Consistency beats intensity — a 70% day logged is worth more than a perfect day imagined.",
      "Check the coach at lunch: small course-corrections beat evening heroics.",
      "One habit at 100% pulls the others along. Pick today's.",
    ],
    suggestions: ["Am I on track today?", "What are my goals?", "Give me a tip", "I walked 4000 steps"],
  },
};

/* ---------------- tracker definitions ---------------- */

const TRACKERS = {
  calories: {
    title: "Calories", unit: "kcal",
    value: () => kcalToday(day()),
    goal: (g) => g.calories,
    remaining: (v, goal) => v >= goal ? "Daily budget reached" : `${fmt(goal - v)} kcal left in your budget`,
    week: () => lastNDays(7).map((d) => kcalToday(d.log)),
  },
  steps: {
    title: "Steps", unit: "steps",
    value: () => day().steps,
    goal: (g) => g.steps,
    remaining: (v, goal) => v >= goal ? "Step goal hit — nice." : `${fmt(goal - v)} steps to go`,
    week: () => lastNDays(7).map((d) => d.log.steps),
  },
  water: {
    title: "Water", unit: "glasses",
    value: () => day().water,
    goal: (g) => g.water,
    remaining: (v, goal) => v >= goal ? "Fully hydrated today" : `${goal - v} more glass${goal - v === 1 ? "" : "es"}`,
    week: () => lastNDays(7).map((d) => d.log.water),
  },
  sleep: {
    title: "Sleep", unit: "hours",
    value: () => day().sleep ?? 0,
    goal: (g) => g.sleep,
    remaining: (v, goal) => day().sleep == null ? "Not logged yet — how was last night?" :
      v >= goal ? "Well rested" : `${(goal - v).toFixed(1)}h short of your goal`,
    week: () => lastNDays(7).map((d) => d.log.sleep ?? 0),
  },
  gym: {
    title: "Gym", unit: "sessions/wk",
    value: () => gymThisWeek(),
    goal: (g) => g.gymPerWeek,
    remaining: (v, goal) => v >= goal ? "Weekly target done" : `${goal - v} session${goal - v === 1 ? "" : "s"} left this week`,
    week: () => lastNDays(7).map((d) => d.log.workouts.reduce((s, w) => s + w.minutes, 0)),
    weekUnit: "min", weekCaption: "Minutes trained · last 7 days", noGoalLine: true,
  },
};

/* ---------------- sample data ---------------- */

function seedSampleWeek(goals) {
  const jitter = (base, spread) => Math.max(0, Math.round(base + (Math.random() - 0.5) * spread));
  const types = ["Strength", "Cardio", "HIIT", "Yoga / mobility"];
  for (let i = 6; i >= 1; i--) {
    const key = keyFor(new Date(Date.now() - i * DAY_MS));
    const meals = [
      { name: "Breakfast", kcal: jitter(goals.calories * 0.25, 120) },
      { name: "Lunch", kcal: jitter(goals.calories * 0.33, 160) },
      { name: "Dinner", kcal: jitter(goals.calories * 0.34, 200) },
    ];
    state.logs[key] = {
      calories: meals,
      steps: jitter(goals.steps, goals.steps * 0.55),
      water: Math.min(goals.water + 2, jitter(goals.water, 5)),
      sleep: Math.round(jitter(goals.sleep * 10, 22)) / 10,
      workouts: i % 2 === 0 ? [{ type: types[i % types.length], minutes: jitter(48, 30) }] : [],
      sample: true,
    };
  }
}

/* ---------------- rendering ---------------- */

const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function renderAll() {
  const p = state.profile, f = FOCUS[p.focus];
  $("#today-label").textContent = new Date().toLocaleDateString("en-US",
    { weekday: "long", month: "long", day: "numeric" });

  // hero copy
  $("#hero-eyebrow").textContent = `Your plan · ${f.label}`;
  $("#hero-heading").innerHTML = esc(f.heading(p.name)).replace("\n", "<br>");
  $("#hero-sub").textContent = f.sub(p.goals);
  $("#hero-note").innerHTML = `<strong>Coach's note:</strong> ${esc(pickTip())}`;

  renderRings();
  renderTrackers();
  renderSuggestions();
  renderChat();
}

function pickTip() {
  const f = FOCUS[state.profile.focus];
  const idx = new Date().getDate() % f.tips.length;
  return f.tips[idx].replace(/\*/g, "");
}

/* --- progress rings (hero right) --- */

function renderRings() {
  const g = state.profile.goals;
  const order = FOCUS[state.profile.focus].order;
  $("#rings").innerHTML = order.map((id) => {
    const t = TRACKERS[id];
    const v = t.value(), goal = t.goal(g);
    const pct = goal > 0 ? Math.min(1, v / goal) : 0;
    const C = 2 * Math.PI * 44;
    const shown = id === "sleep" ? (day().sleep == null ? "—" : v) : fmt(v);
    return `
    <div class="ring-card ${pct >= 1 ? "met" : ""}">
      <svg viewBox="0 0 110 110" width="110" height="110" role="img"
           aria-label="${t.title}: ${shown} of ${goal} ${t.unit}">
        <circle cx="55" cy="55" r="44" fill="none" stroke="var(--track)" stroke-width="9"/>
        <circle cx="55" cy="55" r="44" fill="none" stroke="var(--mark)" stroke-width="9"
          stroke-linecap="round" stroke-dasharray="${(pct * C).toFixed(1)} ${C.toFixed(1)}"
          transform="rotate(-90 55 55)"/>
        <text class="ring-num" x="55" y="54" text-anchor="middle">${shown}</text>
        <text class="ring-pct" x="55" y="70" text-anchor="middle">${Math.round(pct * 100)}% of ${goal}</text>
      </svg>
      <div class="ring-label">${t.title}</div>
      <div class="ring-sub">${t.unit}</div>
    </div>`;
  }).join("");
}

/* --- tracker cards --- */

function renderTrackers() {
  const p = state.profile, f = FOCUS[p.focus], g = p.goals;
  $("#trackers-sub").textContent = f.priority
    ? `Because your focus is “${f.label.toLowerCase()}”, ${TRACKERS[f.priority].title.toLowerCase()} leads the board.`
    : "All five habits, side by side — no favorites.";

  $("#trackers").innerHTML = f.order.map((id) => {
    const t = TRACKERS[id];
    const v = t.value(), goal = t.goal(g);
    const isPriority = id === f.priority;
    const met = id === "sleep" ? day().sleep != null && v >= goal : v >= goal;
    return `
    <article class="tracker-card ${isPriority ? "priority" : ""}" data-tracker="${id}">
      <div class="tracker-top">
        <span class="tracker-title">${t.title}${isPriority ? '<span class="priority-flag">Focus</span>' : ""}</span>
        <span class="tracker-goal">goal ${id === "gym" ? goal + "/wk" : fmt(goal) + " " + t.unit}</span>
      </div>
      <div class="tracker-value">${id === "sleep" && day().sleep == null ? "—" : fmt(v)}
        <small>${id === "gym" ? "sessions this week" : t.unit}</small></div>
      <div class="tracker-remaining ${met ? "done" : ""}">${t.remaining(v, goal)}</div>
      ${controlsFor(id)}
      <div class="tracker-chart">
        <div class="chart-caption">${t.weekCaption || t.title + " · last 7 days"}</div>
        ${weekBarsSVG(t.week(), t.noGoalLine ? null : goal, t.weekUnit || t.unit)}
      </div>
    </article>`;
  }).join("");

  wireTrackerControls();
  wireBarTooltips();
}

function controlsFor(id) {
  switch (id) {
    case "calories": {
      const items = day().calories.slice(-4).map((e) =>
        `<li><span>${esc(e.name)}</span><span>${fmt(e.kcal)} kcal</span></li>`).join("");
      return `
      ${items ? `<ul class="entry-list">${items}</ul>` : ""}
      <div class="tracker-controls">
        <input type="text" class="wide" data-role="cal-name" placeholder="What did you eat?" maxlength="40">
        <input type="number" data-role="cal-kcal" placeholder="kcal" min="1" max="4000">
        <button class="btn btn-outline btn-sm" data-action="add-cal">Add</button>
      </div>`;
    }
    case "steps":
      return `
      <div class="tracker-controls">
        <input type="number" data-role="steps-in" placeholder="steps" min="1" max="60000" step="100">
        <button class="btn btn-outline btn-sm" data-action="add-steps">Add</button>
        <button class="btn btn-ghost btn-sm" data-action="set-steps">Set total</button>
      </div>`;
    case "water":
      return `
      <div class="tracker-controls">
        <div class="stepper">
          <button data-action="water-minus" aria-label="Remove a glass">−</button>
          <span>${day().water}</span>
          <button data-action="water-plus" aria-label="Add a glass">+</button>
        </div>
        <span class="muted" style="font-size:0.85rem">tap + each glass</span>
      </div>`;
    case "sleep":
      return `
      <div class="tracker-controls">
        <input type="number" data-role="sleep-in" placeholder="hours" min="0" max="16" step="0.5"
               value="${day().sleep ?? ""}">
        <button class="btn btn-outline btn-sm" data-action="set-sleep">Log last night</button>
      </div>`;
    case "gym": {
      const items = day().workouts.map((w) =>
        `<li><span>${esc(w.type)}</span><span>${w.minutes} min</span></li>`).join("");
      return `
      ${items ? `<ul class="entry-list">${items}</ul>` : ""}
      <div class="tracker-controls">
        <button class="btn btn-outline btn-sm" data-action="open-workout">+ Log workout</button>
      </div>`;
    }
  }
}

function wireTrackerControls() {
  const root = $("#trackers");
  root.querySelectorAll("[data-action]").forEach((btn) => {
    btn.addEventListener("click", (ev) => {
      ev.preventDefault();
      const card = btn.closest(".tracker-card");
      const act = btn.dataset.action;
      if (act === "add-cal") {
        const name = card.querySelector('[data-role="cal-name"]').value.trim() || "Snack";
        const kcal = parseInt(card.querySelector('[data-role="cal-kcal"]').value, 10);
        if (kcal > 0) { day().calories.push({ name, kcal }); commit(); }
      } else if (act === "add-steps" || act === "set-steps") {
        const n = parseInt(card.querySelector('[data-role="steps-in"]').value, 10);
        if (n > 0) { day().steps = act === "add-steps" ? day().steps + n : n; commit(); }
      } else if (act === "water-plus") { day().water++; commit(); }
      else if (act === "water-minus") { day().water = Math.max(0, day().water - 1); commit(); }
      else if (act === "set-sleep") {
        const h = parseFloat(card.querySelector('[data-role="sleep-in"]').value);
        if (!Number.isNaN(h) && h >= 0) { day().sleep = h; commit(); }
      } else if (act === "open-workout") { $("#workout-dialog").showModal(); }
    });
  });
}

function commit() { save(); renderAll(); }

/* --- weekly bar chart (SVG string) --- */

function weekBarsSVG(values, goal, unit) {
  const W = 280, H = 110, padB = 16, padT = 14;
  const plotH = H - padB - padT;
  const max = Math.max(...values, goal || 0, 1);
  const slot = W / 7, barW = Math.min(20, slot * 0.5);
  const days = lastNDays(7);
  let out = `<svg viewBox="0 0 ${W} ${H}" data-unit="${esc(unit)}">`;

  let gy = null;
  if (goal) {
    gy = padT + plotH * (1 - Math.min(1, goal / max));
    out += `<line class="goal-line" x1="0" x2="${W - 30}" y1="${gy.toFixed(1)}" y2="${gy.toFixed(1)}"/>
            <text class="goal-tag" x="${W - 27}" y="${(gy + 3).toFixed(1)}">goal</text>`;
  }

  values.forEach((v, i) => {
    const x = slot * i + (slot - barW) / 2;
    const h = Math.max(v > 0 ? 3 : 0, plotH * (v / max));
    const y = padT + plotH - h;
    const dayLetter = days[i].date.toLocaleDateString("en-US", { weekday: "narrow" });
    const label = days[i].date.toLocaleDateString("en-US", { weekday: "short" });
    // rounded top only, anchored flat to the baseline
    const r = Math.min(4, h);
    const bar = h > 0
      ? `<path class="bar" d="M${x} ${y + h} v${-(h - r)} q0 ${-r} ${r} ${-r} h${barW - 2 * r} q${r} 0 ${r} ${r} v${h - r} z"/>`
      : "";
    if (i === 6 && v > 0 && (gy == null || Math.abs(y - gy) > 14)) {
      out += `<text class="axis-label" x="${x + barW / 2}" y="${y - 4}" text-anchor="middle" font-weight="700">${fmt(v)}</text>`;
    }
    out += `${bar}
      <rect class="bar-hit" x="${slot * i}" y="0" width="${slot}" height="${H - padB}"
            data-tip="${esc(label)} · ${fmt(v)} ${esc(unit)}"></rect>
      <text class="axis-label" x="${slot * i + slot / 2}" y="${H - 4}" text-anchor="middle">${dayLetter}</text>`;
  });
  return out + "</svg>";
}

function wireBarTooltips() {
  const tip = $("#chart-tooltip");
  document.querySelectorAll(".bar-hit").forEach((hit) => {
    const bar = hit.previousElementSibling?.classList.contains("bar") ? hit.previousElementSibling : null;
    hit.addEventListener("mouseenter", () => {
      tip.textContent = hit.dataset.tip;
      tip.classList.remove("hidden");
      bar?.classList.add("hover");
    });
    hit.addEventListener("mousemove", (e) => {
      tip.style.left = e.clientX + "px";
      tip.style.top = e.clientY - 6 + "px";
    });
    hit.addEventListener("mouseleave", () => {
      tip.classList.add("hidden");
      bar?.classList.remove("hover");
    });
  });
}

/* ---------------- AI coach ---------------- */

const WORD_NUMS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };

function coachAnswer(raw) {
  const q = raw.toLowerCase().trim();
  const p = state.profile, g = p.goals, f = FOCUS[p.focus];
  const num = (re) => { const m = q.match(re); return m ? parseFloat(m[1].replace(/,/g, "")) : null; };

  /* --- logging intents: “tell it what you did” --- */
  if (/\b(drank|had|add(ed)?|log(ged)?)\b.*\b(water|glass)/.test(q) || /glass(es)? of water/.test(q)) {
    let n = num(/(\d+)\s*(glass|cup|water)/) ?? WORD_NUMS[(q.match(/\b(a|an|one|two|three|four|five|six|seven|eight|nine|ten)\b/) || [])[1]] ?? 1;
    day().water += n;
    const left = Math.max(0, g.water - day().water);
    return after(`Logged ${n} glass${n === 1 ? "" : "es"} 💧 — you're at **${day().water}/${g.water}**. ${left ? left + " to go." : "Hydration goal done!"}`);
  }
  if (/\b(ate|eat|had|log(ged)?|add(ed)?)\b/.test(q) && /(\d[\d,]*)\s*(k?cals?|calories?)/.test(q)) {
    const kcal = num(/(\d[\d,]*)\s*(?:k?cals?|calories?)/);
    const name = (q.match(/(?:for|of)\s+([a-z ]{2,30})$/) || [])[1]?.trim() || "Meal";
    day().calories.push({ name: name[0].toUpperCase() + name.slice(1), kcal });
    const total = kcalToday(day());
    return after(`Logged **${fmt(kcal)} kcal**. Today: ${fmt(total)}/${fmt(g.calories)} — ${total >= g.calories ? "budget reached, ease off if you can." : fmt(g.calories - total) + " kcal remaining."}`);
  }
  if (/(\d[\d,]*)\s*steps?/.test(q) && /\b(walk(ed)?|did|add|log(ged)?|hit|set)\b/.test(q)) {
    const n = num(/(\d[\d,]*)\s*steps?/);
    if (/\bset\b/.test(q)) day().steps = n; else day().steps += n;
    return after(`Steps updated: **${fmt(day().steps)}/${fmt(g.steps)}**. ${day().steps >= g.steps ? "Goal hit 👟" : fmt(g.steps - day().steps) + " to go."}`);
  }
  if (/slept|sleep(ed)?\s/.test(q) && /([\d.]+)\s*(h|hours?|hrs?)/.test(q) && !/average|avg|enough|\?/.test(q)) {
    const h = num(/([\d.]+)\s*(?:h|hours?|hrs?)/);
    day().sleep = h;
    return after(`Sleep logged: **${h}h** vs your ${g.sleep}h goal. ${h >= g.sleep ? "Well rested — use it." : "A bit short; maybe an earlier night tonight."}`);
  }
  if (/\b(did|finished|completed|log(ged)?)\b.*\b(workout|gym|strength|cardio|hiit|yoga|run|lift)/.test(q)) {
    const mins = num(/(\d+)\s*min/) ?? 45;
    const type = (q.match(/\b(strength|cardio|hiit|yoga|run|lift)\w*/) || ["Workout"])[0];
    day().workouts.push({ type: type[0].toUpperCase() + type.slice(1), minutes: mins });
    return after(`Workout logged: **${type}, ${mins} min** 💪 That's ${gymThisWeek()}/${g.gymPerWeek} sessions this week.`);
  }

  /* --- question intents --- */
  if (/\b(calories?|kcal|food|eat|ate|meals?)\b/.test(q)) {
    const v = kcalToday(day()), left = g.calories - v;
    return `You've logged **${fmt(v)} kcal** today against a ${fmt(g.calories)} goal — ${left > 0 ? `**${fmt(left)} kcal** still in the budget.` : "you're **" + fmt(-left) + " kcal over**; a walk would help."}` +
      (p.focus === "lose" ? "\nSince weight loss is your focus, staying under matters most on days like today." : "");
  }
  if (/\b(water|hydrated?|hydration|drink|drank|thirsty)\b/.test(q)) {
    const v = day().water, left = g.water - v;
    return left > 0 ? `You're at **${v}/${g.water} glasses** — ${left} more to go. Say “I drank a glass of water” and I'll log it.` :
      `**${v}/${g.water} glasses** — hydration goal done for today. 💧`;
  }
  if (/\b(steps?|walk(ed|ing)?)\b/.test(q)) {
    const v = day().steps, left = g.steps - v;
    return left > 0 ? `**${fmt(v)}** steps so far — **${fmt(left)}** short of your ${fmt(g.steps)} goal. That's roughly a ${Math.ceil(left / 100)}-minute brisk walk.` :
      `**${fmt(v)}** steps — goal cleared. 👟`;
  }
  if (/\b(sleep|slept|rested?|tired)\b/.test(q)) {
    const week = lastNDays(7).map((d) => d.log.sleep).filter((s) => s != null);
    const avg = week.length ? (week.reduce((a, b) => a + b, 0) / week.length).toFixed(1) : null;
    const last = day().sleep;
    return `${last != null ? `Last night: **${last}h**` : "No sleep logged for last night yet"} · goal ${g.sleep}h.` +
      (avg ? ` Your 7-day average is **${avg}h** — ${avg >= g.sleep ? "right on target." : "under target; " + (p.focus === "sleep" ? "this is your focus, so protect tonight." : "an earlier night would pay off.")}` : "");
  }
  if (/\b(gym|workouts?|train(ing|ed)?|sessions?|lift(ing|ed)?)\b/.test(q)) {
    const v = gymThisWeek(), left = g.gymPerWeek - v;
    const mins = thisWeekDays().reduce((s, l) => s + l.workouts.reduce((a, w) => a + w.minutes, 0), 0);
    return `**${v}/${g.gymPerWeek}** gym sessions this week (${mins} min total). ${left > 0 ? left + " to go — " + (p.focus === "muscle" ? "your focus lives here, book the next one now." : "plenty of week left.") : "Weekly target done. 🏋️"}`;
  }
  if (/on track|progress|how am i|today|summary|doing/.test(q)) {
    const parts = FOCUS[p.focus].order.map((id) => {
      const t = TRACKERS[id], v = t.value(), goal = t.goal(g);
      const pct = Math.min(100, Math.round((v / goal) * 100));
      return `${t.title}: ${pct}%`;
    });
    const hits = FOCUS[p.focus].order.filter((id) => TRACKERS[id].value() >= TRACKERS[id].goal(g)).length;
    return `Today at a glance — ${parts.join(" · ")}.\n${hits >= 3 ? "**" + hits + "/5 goals met** — strong day." : hits > 0 ? hits + "/5 met so far — the day isn't over." : "Nothing crossed off yet — pick the easiest one and start there."}`;
  }
  if (/goals?|targets?|plan/.test(q)) {
    return `Your plan (focus: **${f.label}**):\n• ${fmt(g.calories)} kcal/day\n• ${fmt(g.steps)} steps/day\n• ${g.water} glasses of water/day\n• ${g.sleep}h sleep/night\n• ${g.gymPerWeek} gym sessions/week\nYou can change any of these in Settings — the dashboard reshapes itself.`;
  }
  if (/tip|advice|motivat|help me|stuck/.test(q)) {
    return `Here's one for a “${f.label.toLowerCase()}” focus: ${pickTip()}`;
  }
  if (/^(hi|hey|hello|yo|good (morning|afternoon|evening))\b/.test(q)) {
    return `Hey ${p.name}! Ask me about any of your five trackers, or tell me what you did — “I drank two glasses of water”, “I ate 600 calories for lunch” — and I'll log it.`;
  }
  if (/thank/.test(q)) return `Anytime, ${p.name}. Keep striding. 🧡`;

  return `I track your gym, calories, steps, water and sleep. Try:\n• “How many calories do I have left?”\n• “Am I on track today?”\n• “I slept 7.5 hours” (I'll log it)\n• “What are my goals?”`;

  function after(msg) { save(); renderRings(); renderTrackers(); return msg; }
}

/* --- chat UI --- */

function renderChat() {
  const win = $("#chat-window");
  if (!state.chat.length) {
    state.chat.push({ who: "coach", text: `Hi ${state.profile.name} — I'm your coach. I can answer questions about your numbers or log things for you. What's on your mind?` });
    save();
  }
  win.innerHTML = state.chat.map((m) =>
    `<div class="msg ${m.who}">${esc(m.text).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")}</div>`).join("");
  win.scrollTop = win.scrollHeight;
}

function sendChat(text) {
  if (!text.trim()) return;
  state.chat.push({ who: "user", text: text.trim() });
  state.chat.push({ who: "coach", text: coachAnswer(text) });
  if (state.chat.length > 60) state.chat = state.chat.slice(-60);
  save();
  renderChat();
}

function renderSuggestions() {
  $("#coach-suggestions").innerHTML = FOCUS[state.profile.focus].suggestions
    .map((s) => `<button type="button">${esc(s)}</button>`).join("");
  $("#coach-suggestions").querySelectorAll("button").forEach((b) =>
    b.addEventListener("click", () => sendChat(b.textContent)));
}

/* ---------------- wiring ---------------- */

function showApp() {
  $("#onboarding").classList.add("hidden");
  $("#app").classList.remove("hidden");
  renderAll();
}

$("#onboarding-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const goals = {
    calories: +$("#ob-calories").value || 2200,
    steps: +$("#ob-steps").value || 9000,
    water: +$("#ob-water").value || 8,
    sleep: +$("#ob-sleep").value || 8,
    gymPerWeek: +$("#ob-gym").value || 4,
  };
  state.profile = {
    name: $("#ob-name").value.trim() || "friend",
    focus: new FormData(e.target).get("focus") || "balance",
    goals,
  };
  seedSampleWeek(goals);
  save();
  showApp();
});

$("#btn-quick-water").addEventListener("click", () => { day().water++; commit(); });
$("#btn-log-workout").addEventListener("click", () => $("#workout-dialog").showModal());
$("#btn-ask-coach").addEventListener("click", () => {
  $("#coach").scrollIntoView({ behavior: "smooth" });
  $("#chat-input").focus({ preventScroll: true });
});

$("#workout-form").addEventListener("submit", () => {
  day().workouts.push({ type: $("#wk-type").value, minutes: +$("#wk-minutes").value || 30 });
  commit();
});
$("#workout-cancel").addEventListener("click", () => $("#workout-dialog").close());

$("#btn-settings").addEventListener("click", () => {
  const p = state.profile;
  $("#set-calories").value = p.goals.calories;
  $("#set-steps").value = p.goals.steps;
  $("#set-water").value = p.goals.water;
  $("#set-sleep").value = p.goals.sleep;
  $("#set-gym").value = p.goals.gymPerWeek;
  $(`#set-focus input[value="${p.focus}"]`).checked = true;
  $("#settings-dialog").showModal();
});
$("#settings-form").addEventListener("submit", () => {
  const p = state.profile;
  p.goals = {
    calories: +$("#set-calories").value || p.goals.calories,
    steps: +$("#set-steps").value || p.goals.steps,
    water: +$("#set-water").value || p.goals.water,
    sleep: +$("#set-sleep").value || p.goals.sleep,
    gymPerWeek: +$("#set-gym").value || p.goals.gymPerWeek,
  };
  p.focus = new FormData($("#settings-form")).get("focus") || p.focus;
  commit();
});
$("#settings-cancel").addEventListener("click", () => $("#settings-dialog").close());

$("#chat-form").addEventListener("submit", (e) => {
  e.preventDefault();
  sendChat($("#chat-input").value);
  $("#chat-input").value = "";
});

$("#btn-clear").addEventListener("click", () => {
  if (confirm("Clear all Stride data (goals, logs and chat) from this browser?")) {
    localStorage.removeItem(STORE_KEY);
    location.reload();
  }
});

/* ---------------- boot ---------------- */

if (state.profile) showApp();
else $("#onboarding").classList.remove("hidden");
