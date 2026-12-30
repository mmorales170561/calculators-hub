# Leoport Calculators — CALC-150

182 free interactive calculators in one fun handheld-device website — a chunky
retro calculator/MP3-player body with an LCD screen, tactile keypad, transport
buttons (prev/next/favorite/copy), button click sounds, and 4 skins
(classic silver, neon, retro orange, dark). Pick calculators from the scrolling
playlist (side panel on desktop, slide-up drawer on phone), grouped by category
with search and favorites.

Categories: Money (38), Math (39), Trade & Home (32), Health & Date (25),
Converters (13), School & Other (10), Fun (10), Auto (9), Cooking (6) —
mortgage, 401k, compound interest, matrix, trig, BMI, BAC estimate, Ohm's law,
HVAC BTU, tile/drywall/stairs, solar, tire size, recipe scaler, love calculator
and much more.

- Live: https://leoport-calculators.vercel.app/ (deep link any calculator with
  `#/calc/<id>`, e.g. `#/calc/mortgage`)
- Live results as you type, sliders, physical keypad types into the focused
  field, keyboard arrows skip calculators, copy-result button.
- Responsive for Windows, Mac, iPhone, and Android. No backend, no build step.
- `calc-core.js` core formulas (Node-testable), `app.js` registry (80),
  `calcs-extra.js` registry expansion (102), `device.js`/`device.css` device shell.

## Run locally

Open `index.html` in a browser, or serve the folder:

```sh
npx serve .
```

## Test formulas

```sh
node test.js
```

Estimates only — not financial, medical, or engineering advice.
