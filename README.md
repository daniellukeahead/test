# Stride — personal fitness tracker

A goal-adaptive fitness tracking app: gym sessions, calorie counting, steps,
water intake and sleep, plus an AI coach chatbox that answers questions about
your own numbers (and can log entries from plain English).

No frameworks, no build step — vanilla HTML/CSS/JS. All data lives in your
browser's `localStorage`; nothing is sent anywhere.

## Run it

Serve the folder with any static server and open it:

```bash
npx serve .          # or: python3 -m http.server 8000
```

Then visit the printed URL. (Opening `index.html` directly also works in most
browsers since everything is local.)

## What it does

- **Onboarding** — pick a name, a main focus (lose weight / build muscle /
  sleep better / stay balanced) and your five daily/weekly targets.
- **Adaptive dashboard** — the hero copy, coach's note, progress-ring order and
  tracker board all reshape around your focus; your priority habit gets a
  wide, flagged card at the top. Change focus or targets in **Settings** and
  the whole interface re-adapts instantly.
- **Five trackers** — calories (per-meal entries), steps (add or set total),
  water (one-tap glasses), sleep (hours) and gym (typed workouts with
  duration). Each card shows today vs. goal plus a 7-day chart with hover
  tooltips and a goal line.
- **AI coach** — a chatbox that reads your logs: ask "How many calories do I
  have left?", "Am I on track today?", "What's my sleep average?" — or tell it
  "I drank two glasses of water" / "I slept 7.5 hours" and it logs the entry.
- **Sample week** — the previous six days are pre-filled with sample data so
  charts have context; wipe everything with "Clear all data" in the footer.

## Files

| Path | Purpose |
|---|---|
| `index.html` | markup: onboarding, dashboard, coach, dialogs |
| `css/styles.css` | vanilla CSS — flat palette (cream `#F9F7F3`, charcoal `#2F3E46`, orange `#F4A261`; chart marks use `#C4681E` for contrast on cream) |
| `js/app.js` | state, adaptive rendering, SVG charts, coach intents |
