# Programming Language Influence Graph

An interactive 3D visualization of how programming languages influenced one another,
built from Wikipedia's *influenced / influenced by* data. Languages spiral up a **time helix**
(height = year of appearance), colored by paradigm (split into wedges when there are several) and sized by influence.
A second set of colors shows how each language is typed: static, dynamic, both or gradual, or untyped.
One switch turns the height from year to influence: the same spheres slide up or down, and the ancestors
everyone builds on (ALGOL 60, ALGOL 58, Lisp) rise to the top.
Click a language to see what influenced it and what it influenced in a card beside the helix;
from there, *Show lineage* lays out up to three generations each way. Left idle,
the view slowly drifts down the timeline, lighting up one influential language at a time. Selections are shareable — picking a
language puts a `#lang=` link in the URL bar.

**Live:** <https://taka-hira.dev/pl-graph/>

![Time helix of programming language influence — languages as glowing colored spheres spiraling up a dark 3D chart, with year labels on the left](assets/screenshot.png)

## About

- 582 languages, 1,528 influence edges (English Wikipedia).
- Dependency-free and fully self-contained: vanilla JavaScript + Canvas 2D. No build step,
  no libraries, no external requests — fonts are bundled, so it also works offline.
- The helix layout is computed once at load from each node's year; the per-frame loop only
  projects and draws.
- Influence is PageRank run against the arrows: every language passes its score back to the ones
  that influenced it, so reaching many languages indirectly counts too.
- Run locally: clone and open `index.html` — no server, no build required.

## Controls

- Drag / one finger — rotate & tilt
- Two-finger scroll — pan
- Mouse wheel / pinch — zoom
- Click a node — highlight its influences and open its detail card (Esc or a click on empty space
  returns to the view as you left it)
- *Show lineage* in the card — choose 1–3 generations, point at a language to trace its route,
  click to move to it (Esc or *Back to graph* returns to the helix and the card)
- *Year* / *Influence* (above the legend) — what the height shows
- *Paradigm* / *Typing* (in front of the legend chips) — what the color shows
- *Settings* — upside down · rotate · scroll through time · center on click
- *How to use* — this list, in the page
- Search (top right) — jump to a language (arrow keys + Enter work too)
- Legend chips — show the languages of one color

## Data notes

- Built from the *influenced / influenced by* fields of language infoboxes on English
  Wikipedia (snapshot fetched 2026-12-25). The few fields an infobox hands over to
  Wikidata are filled in from there. When the infobox has no year, it comes from the article's
  "Programming languages created in …" category or from its text.
- `data.js` is a prebuilt artifact — the extraction pipeline is not included in this repository.
- Languages whose Wikipedia article has no language infobox (e.g. Bash) are not included.
- Influence edges are Wikipedia's self-reported data, rendered as-is (a few edges point
  backwards in time).
- Paradigms are grouped from the infobox by keyword, keeping every one that matches. Typing is read from
  the infobox the same way.
- Where the infobox states neither, they come from the article's text or categories, a comparison table,
  another language edition of Wikipedia, or Wikidata. A language that its article calls a dialect, subset or
  implementation of another one takes the values of that one. Where no source says anything, the language is
  gray: nothing is guessed.
- Languages with an unknown year sit on a separate "No year" ring past the newest one.

## Credits

- The presentation approach — a dependency-free, rotating Canvas 2D graph — was **inspired by
  Marble's learning-topic graph** ([withmarbleapp/os-taxonomy](https://github.com/withmarbleapp/os-taxonomy) /
  <https://withmarble.com/curriculum>), which renders an offline-precomputed force layout.
  This project is an **independent, clean-room implementation**: a different spatial form
  (a time helix computed at load), with its own projection, rendering, hit-testing, and
  interaction code. Marble's data is **not** used.
- Language data (`data.js`) adapted from **Wikipedia**, almost all of it the English edition, and licensed
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), not MIT — see
  [LICENSE-DATA.md](LICENSE-DATA.md).
- Fonts **Orbitron** and **Space Grotesk** (SIL Open Font License — full license texts in
  [fonts/](fonts/)), bundled as woff2.
- Code licensed under the **MIT License** (see [LICENSE](LICENSE)).
