'use strict';
const assert = require('assert');
const C = require('./calc-core.js');
const near = (a, b, tol, name) => assert.ok(Math.abs(a - b) <= tol, `${name}: got ${a}, want ${b}`);

// Mortgage: $320k loan, 6.5%, 30yr -> P&I $2,022.62
near(C.mortgage(400000, 6.5, 30, 80000, 0, 0).principalInterest, 2022.62, 0.05, 'mortgage P&I');
// Compound: $10k at 7% monthly 20yr, no adds -> $40,387.39
near(C.compound(10000, 7, 20, 0, 12).futureValue, 40387.39, 1, 'compound');
// Compound with $300/mo: contributions 10000+72000=82000
assert.strictEqual(C.compound(10000, 7, 20, 300, 12).contributed, 82000);
// BMI: 180 lb, 70 in -> 25.82
near(C.bmi(180, 70, true).bmi, 25.82, 0.02, 'bmi imperial');
near(C.bmi(70, 175, false).bmi, 22.86, 0.02, 'bmi metric');
// Ohm: 120V across 12Ω -> 10A, 1200W
const o = C.ohm(120, 0, 12, 0); near(o.amps, 10, 1e-9, 'ohm amps'); near(o.watts, 1200, 1e-9, 'ohm watts');
near(C.ohm(0, 2, 0, 100).volts, 50, 1e-9, 'ohm volts from I,P');
// Conversions
near(C.convert(1, 'length', 'mi', 'km'), 1.609344, 1e-9, 'mi->km');
near(C.convert(100, 'temperature', 'C', 'F'), 212, 1e-9, 'C->F');
near(C.convert(32, 'temperature', 'F', 'C'), 0, 1e-9, 'F->C');
near(C.convert(1, 'weight', 'lb', 'kg'), 0.45359237, 1e-9, 'lb->kg');
near(C.convert(1, 'volume', 'gal', 'L'), 3.785411784, 1e-9, 'gal->L');
// Tip split: $100, 20%, 4 people -> $30 each
near(C.tipSplit(100, 20, 4).perPerson, 30, 1e-9, 'tip split');
// Percent
near(C.percentOf(15, 240), 36, 1e-9, 'percent of');
near(C.percentChange(80, 100), 25, 1e-9, 'percent change');
near(C.discount(100, 25).finalPrice, 75, 1e-9, 'discount');
// Sales tax
near(C.salesTax(100, 8.25).total, 108.25, 1e-9, 'sales tax');
// Fuel: 300mi @30mpg $4.50 -> 10gal $45
near(C.fuel(300, 30, 4.5).cost, 45, 1e-9, 'fuel');
// Paycheck: $25/hr 40h 52wk -> $52,000
near(C.paycheck(25, 40, 52, 20).grossYear, 52000, 1e-9, 'paycheck gross');
near(C.paycheck(25, 40, 52, 20).netYear, 41600, 1e-9, 'paycheck net');
// Fraction 3/4 + 2/5 = 23/20
const f = C.fraction(3, 4, '+', 2, 5); assert.strictEqual(f.numerator, 23); assert.strictEqual(f.denominator, 20);
// GPA: 3cr A + 3cr B = 3.5
near(C.gpa([{ credits: 3, points: 4 }, { credits: 3, points: 3 }]).gpa, 3.5, 1e-9, 'gpa');
// HVAC: 1800 sqft average -> 36000 BTU = 3 tons
near(C.hvacBtu(1800, 8, 'average', 'average').tons, 3, 1e-9, 'hvac tons');
// Electricity: 1000W 1h/day 30d @ $0.30 -> 30kWh $9
near(C.electricityCost(1000, 1, 0.30, 30).cost, 9, 1e-9, 'electricity');
// Loan payoff: extra payment shortens term and cuts interest
const a = C.loanPayoff(20000, 8, 400, 0), b = C.loanPayoff(20000, 8, 400, 100);
assert.ok(b.months < a.months && b.totalInterest < a.totalInterest, 'payoff extra helps');
assert.ok(C.loanPayoff(20000, 24, 100, 0).never, 'payoff never flag');
// Date diff: 2024 is leap year
assert.strictEqual(C.dateDiff('2024-01-01', '2025-01-01').days, 366);
// Time duration overnight
assert.strictEqual(C.timeDuration(22, 0, 6, 0).minutes, 480);

console.log('All calculator formula tests passed.');
