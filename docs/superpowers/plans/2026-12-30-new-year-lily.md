# New Year Lily Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A phone-first ASCII New Year page: blooming lily of the valley, insects, meme cats, countdown, then fireworks, message and sound.

**Architecture:** Each scene part is its own ES module that paints shapes onto a small off-screen picture, which is shown as letters on one canvas. Timing, bloom and insect behaviour are pure logic with tests.

**Tech Stack:** HTML, CSS, JavaScript ES modules, Web Audio. Tests with `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-30-new-year-lily-design.md`

## Global Constraints

- No libraries, no build step, relative paths only.
- Target 00:00 on 1 January 2027, visitor's local time. Format `HH : MM : SS`, hours past 24.
- On-screen text is only: countdown digits, code strip, `♪`, `Happy New Year Twin!` (block capitals `HAPPY` / `NEW` / `YEAR` / `TWIN!`), `- julesssssssswrld`. Tab title `2027`.
- 60 fps target, 30 minimum. No full-screen flashes.
- At least 100 letters across a phone screen.
- Reduce motion: no sway; fewer, slower insects and fireworks.
- UI work uses `ui-ux-pro-max:ui-ux-pro-max` during implementation and review.
- No commits or pushes unless the user asks.

## Review Focus

- Phone sleeps or tab is hidden across midnight: shows fireworks on return, no burst of queued sound or particles.
- Screen rotates or browser bars resize: scene is laid out again, insects and fireworks stay on screen.
- Short or landscape screen: countdown, flower, message and code strip all fit.
- Visitor never taps: page works silently, no errors.
- Source fetch for the code strip fails: page still runs.

## Files

| File | Responsibility |
|---|---|
| `index.html`, `style.css` | Page, canvas, sound button, hidden text alternative |
| `js/screen.js` | Layout and turning the picture into letters |
| `js/time.js` | Countdown and midnight logic |
| `js/flower.js` | Bloom timing, stem, leaves, bells |
| `js/insects.js` | Bee and butterfly behaviour and art |
| `js/fireworks.js` | Rockets and particles |
| `js/cats.js`, `js/cat-data.js` | Cats: stored cut-outs, spawning and fading |
| `js/audio.js` | Music box and firework sounds |
| `js/trace.js` | Code strip |
| `js/main.js` | Loop, layer order, wiring |
| `tests/*.test.js`, `package.json` | Logic tests |

---

### Task 1: Screen, time and countdown

**Files:** `index.html`, `style.css`, `package.json`, `js/screen.js`, `js/time.js`, `js/main.js`; tests `tests/time.test.js`, `tests/screen.test.js`

**Interfaces (produces):**
- `targetTime(search: string, now: number): number` (`?test` gives `now + 10000`)
- `formatCountdown(ms: number): string`
- `asciiGrid(width, height)`, `glyphFor(level, x, y)`, `viewFor(width, height)`
- `Screen(canvas)`: `resize()`, `view`, `begin()` (returns the picture to paint on), `render()`, `label(text, x, y, size, color, align)`

- [ ] Write tests for the countdown text, the target time, a grid of at least 100 by 110 letters, heavier letters for brighter pixels, and a layout where the message ends above the flower. Run `node --test`; expect failure.
- [ ] Implement. `node --test` passes.

### Task 2: Flower

**Files:** `js/flower.js`; test `tests/flower.test.js`

**Interfaces (produces):**
- `bloomState(seconds): {stem: number, leaf: number, bells: number[]}` (0..1 growth; bell stage 0 none, 1 tiny, 2 bud, 3 half, 4 open)
- `Flower`: `layout(view)`, `update(seconds, sway)`, `drawBack(ctx)`, `drawBells(ctx)`, `bells(): {x,y,open}[]`, `perches(): {x,y}[]`

- [ ] Tests: at 0 nothing has grown; at 8 stem and leaf are 1, the six base bells are open and the two tip bells are buds; stages never decrease as time rises; a base bell opens before the next one up.
- [ ] Implement. Tests pass.

### Task 3: Bees and butterflies

**Files:** `js/insects.js`; test `tests/insects.test.js`

**Interfaces:** consumes `flower.bells()`, `flower.perches()`; produces `Insects`: `reset(view, reduced)`, `update(dt, flower, rng)`, `scatter()`, `draw(ctx, unit)`.

- [ ] Tests with a seeded rng: a bee only clings to open bells, clings 1 to 3 s, visits 2 to 4 then leaves, pollen rises with visits; a butterfly only targets perches, never a bell; `scatter()` sends every insect away and they return; no bells open means no clinging.
- [ ] Implement. Tests pass.

### Task 4: Midnight

**Files:** `js/fireworks.js`, `js/main.js`; test `tests/fireworks.test.js`

**Interfaces:** `Fireworks`: `update(dt, launchPoints, rng)` returning events `{type:'launch'|'burst'}[]`, `draw(ctx, unit)`, `count`.

- [ ] Tests: rockets start at a launch point and burst above it; particle count never exceeds 450; particles die; one `update` with `dt = 60` neither throws nor queues a flood.
- [ ] Wire midnight: countdown gone, insects scatter once, message, signature, 2x bloom speed on a late visit. Tests pass.

### Task 5: Sound

**Files:** `js/audio.js`, `js/main.js`, `index.html`; test `tests/audio.test.js`

**Interfaces:** `TUNE: [midiNote, beats][]`, `Sound`: `unlock()`, `toggle()`, `on`, `tick(isNewYear)`, `launch()`, `burst()`.

- [ ] Tests: `TUNE` starts `[60,1],[65,1.5]` and has a whole number of 4-beat bars; calling `tick`, `launch`, `burst` before `unlock` does nothing.
- [ ] Implement with Web Audio. First tap anywhere unlocks; button toggles. Tests pass.

### Task 6: Code strip

**Files:** `js/trace.js`, all scene modules; test `tests/trace.test.js`

**Interfaces:** `parseTags(file, source): Map<tag,{file,line,text}>`; `Trace`: `hit(tag, event)`, `tick(now)`, `lines(): string[]`, `load(files)`.

A source line ending `//> tag` is shown when `hit('tag')` runs.

- [ ] Tests: `parseTags` returns the right file, line number and text without the marker; `lines()` never exceeds 5; newest last; at most one new line per 150 ms; events shown before routine steps; unknown tag ignored. Every tag used with `hit` exists in the sources and every marker sits on the line that runs.
- [ ] Implement and tag the scene modules. Tests pass.

### Task 7: Check in the browser

- [ ] Serve locally; at 375x812 check bloom, insects, countdown, `?test` midnight, sound button, code strip, console errors and frame rate.
- [ ] Check landscape, resize and reduce motion.
- [ ] Review against `ui-ux-pro-max` accessibility and animation guidance.
- [ ] Remove temporary files (server config, screenshots).

### Task 8: Photo cats

**Files:** `js/cats.js`, `js/cat-data.js`, `js/main.js`, `js/screen.js`; test `tests/cats.test.js`

**Interfaces:** `Cats`: `load()`, `layout(view, keepOut, reduced)`, `update(dt, rng)`, `alpha(cat)`, `draw(ctx)`.

- [ ] Tests: random places and sizes stay on screen and clear of the countdown and message, mostly near the top; at most 2 cats at half opacity, never doubled; all three appear.
- [ ] Draw each stored cut-out behind the flower. Tests pass.
