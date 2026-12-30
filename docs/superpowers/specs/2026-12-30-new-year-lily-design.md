# New Year lily of the valley: design

## Intent

A phone-first web page sent to friends as a New Year greeting. A lily of the valley blooms as a dense picture made of coloured letters while a countdown runs to 00:00 on 1 January 2027. At midnight, fireworks launch from the flower with the message. It must be ready on 31 December 2026.

## Goals

- One large lily of the valley that blooms gracefully, in full colour.
- Bees and butterflies that behave like real ones.
- Meme cats from photos, faded into the background.
- A large ASCII countdown behind the flower.
- Fireworks and the message at or after midnight.
- A strip at the bottom showing the last 5 lines of code that ran.
- 60 fps on a phone where possible, never under 30 on a mid-range one.
- Hosted on GitHub Pages.

## Not included

Falling background characters, tap effects other than turning sound on and off, settings, sharing buttons, and any on-screen text beyond what is listed under "Text on screen".

## Constraints

- Static files only: plain HTML, CSS and JavaScript modules. No libraries, no build step.
- Relative paths, so it works under a GitHub Pages project address.
- Portrait phone first. Landscape and desktop show the same scene centred.

## Approaches

| Approach | Trade-off | Decision |
|---|---|---|
| Drawn by code: stem and leaves as curves turned into characters, bells as small hand-made shapes with several bloom stages | Smooth growth and fits any screen; stem and leaves look less hand-crafted | Chosen |
| Hand-drawn frames played as a flipbook | One picture can look more artistic; blooming is steppy, scales badly, too slow to make in time | Rejected |

The scene is painted as shaded shapes onto a small off-screen picture, one pixel per letter, and every frame that picture is shown as letters on a canvas. Brightness picks the letter and the pixel gives its colour.

## Screen

Plain black background. Back to front: cats, countdown, flower, bees and butterflies, message (after midnight), fireworks. The signature and code strip are drawn on top as normal small text so they stay readable.

Letters are small enough that the scene reads as a picture, at least 100 across a phone screen. The countdown sits above the flower, which overlaps it at most slightly. The code strip is at the bottom, clear of the phone's home indicator.

## Flower

A single stem with two broad pointed leaves and 6 to 8 white bells hanging from one side of the arch, smallest buds at the tip.

Bloom order on load, about 8 seconds: shoot rises, leaves unfurl, stem arches, buds appear, bells open one by one from the base to the tip. Afterwards it sways gently.

## Bees and butterflies

Lily of the valley has pollen and no nectar.

- **Bees (1 to 3):** wander in with a slight zigzag, approach a bell from below, cling for 1 to 3 seconds while shaking, gain visible pollen on their legs, visit 2 to 4 bells, then leave.
- **Butterflies (1 to 2):** fly in an erratic, bobbing path, land on a leaf, slowly open and close their wings, then take off. They never feed at the bells.

Real ones do not fly at midnight. They stay anyway, for the dreamlike feel. At the first firework they scatter, then drift back.

## Meme cats

Three cats cut out from photos and stored as data in `js/cat-data.js`, turned into letters like the rest of the scene, so the site has no picture files. Each is drawn at half opacity, and fades in and out at a random place and size, mostly near the top where the flower does not hide it and now and then anywhere, including behind the flower (at most two at once, one with reduce motion). They avoid covering the countdown or the message. The stored cut-outs are public with the page.

## Sound

Both start when the new year does (at midnight, or on a later visit):

- **Music:** a soft music-box version of Auld Lang Syne, a traditional tune in the public domain, looping.
- **Fireworks:** a whoosh and a soft bang with crackle, timed to each visible firework.

Both are generated in the browser, so there are no audio files.

Phones do not let a page make sound until the visitor taps it. A small `♪` button sits in a top corner, and the first tap anywhere also turns sound on. Someone who taps during the countdown hears it at midnight without doing anything else. The button mutes and unmutes. Without a tap the page is silent. An iPhone's silent switch also silences it.

## Countdown

- Target: 00:00 on 1 January 2027 in the visitor's own time zone.
- Format: `HH : MM : SS`. Hours keep counting past 24, so no days field.
- Calculated from the device clock every frame, so it stays correct after the phone sleeps.

## Midnight

At zero, or on any later visit:

- The countdown disappears. A later visit blooms faster first, about 4 seconds.
- Fireworks rise from the bells, burst above in several colours, and repeat for as long as the page is open.
- The message appears in large capitals made of letters, stacked: `HAPPY` / `NEW` / `YEAR` / `TWIN!`
- The signature stays where it is, above the code strip.
- No full-screen flashes.

## Code strip

Five lines of the app's real source, each the step that just ran (frame drawing, a bell opening, a bee landing, a firework launching), with file name and line number. Newest at the bottom, older lines fading away towards the top, throttled to a readable 4 to 8 lines a second, long lines cut at the screen edge. It must not noticeably cost frame rate.

## Text on screen

- `Happy New Year Twin!`
- `- julesssssssswrld`, during the countdown and after it, just above the code strip.
- The countdown digits, the code strip and the `♪` button.

The browser tab title is `2027`.

## Accessibility

- A text alternative for the canvas, giving the time left or the message and signature to screen readers.
- With "reduce motion" on: no swaying, and fewer, slower insects and fireworks. The bloom and countdown remain.

## Testing

- `?test` in the address starts the countdown 10 seconds before midnight.
- Automated tests for the countdown and midnight logic.
- Visual check in a browser at phone size. Frame rate on a real phone needs a check after deploying.

## Publishing

GitHub Pages from the repository root. The page and repository contents are public. Commits and pushes happen only when asked.

## Left to the builder

File layout, colours, character choices, timings not given above, the shapes of bells and insects, and how the code strip finds its lines.
