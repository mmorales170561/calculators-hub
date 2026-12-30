# Calculators Hub

80 free interactive calculators in one static site — finance (mortgage, refinance,
auto loan, credit card payoff, compound interest, NPV, ROI, rent vs buy…), math
(scientific, fractions, statistics, quadratic, combinatorics…), health (BMI,
BMR/TDEE, body fat, pace…), converters (length, weight, temperature, pressure,
energy, data, cooking…), date/time, auto/home/trade (Ohm's law, HVAC BTU,
wire gauge, concrete, roofing, resistor color code…), and school/other (GPA,
word counter, password strength, Roman numerals, binary/hex…).

- Live results as you type, sliders, search + categories, favorites (localStorage),
  dark/light theme, copy-result button.
- Responsive for Windows, Mac, iPhone, and Android browsers. No backend, no build step.
- Formulas live in `calc-core.js` (shared by the browser app and Node tests).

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
