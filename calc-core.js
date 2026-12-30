/* Calculators Hub — core formulas. Works in browser (window.CalcCore) and Node (module.exports) for unit tests. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CalcCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var num = function (v) { var n = parseFloat(v); return isFinite(n) ? n : 0; };

  function mortgage(principal, annualRatePct, years, downPayment, taxYear, insuranceYear) {
    var loan = Math.max(0, num(principal) - num(downPayment));
    var r = num(annualRatePct) / 100 / 12, n = Math.round(num(years) * 12);
    var pi = r > 0 ? loan * r / (1 - Math.pow(1 + r, -n)) : (n > 0 ? loan / n : 0);
    var tax = num(taxYear) / 12, ins = num(insuranceYear) / 12;
    return { loan: loan, principalInterest: pi, tax: tax, insurance: ins,
      monthly: pi + tax + ins, totalInterest: pi * n - loan, totalPaid: pi * n + num(downPayment), payments: n };
  }
  function loanPayoff(balance, annualRatePct, monthlyPayment, extra) {
    var bal = num(balance), r = num(annualRatePct) / 100 / 12, pay = num(monthlyPayment) + num(extra);
    if (bal <= 0 || pay <= 0) return { months: 0, totalInterest: 0, totalPaid: 0, never: false };
    if (r > 0 && pay <= bal * r) return { months: Infinity, totalInterest: Infinity, totalPaid: Infinity, never: true };
    var months = 0, interest = 0;
    while (bal > 0.005 && months < 1200) { var i = bal * r; interest += i; bal = bal + i - Math.min(pay, bal + i); months++; }
    return { months: months, totalInterest: interest, totalPaid: num(balance) + interest, never: false };
  }
  function compound(principal, annualRatePct, years, monthlyAdd, compoundsPerYear) {
    var P = num(principal), r = num(annualRatePct) / 100, t = num(years), m = num(monthlyAdd), k = num(compoundsPerYear) || 12;
    var fvPrincipal = P * Math.pow(1 + r / k, k * t);
    var rm = Math.pow(1 + r / k, k / 12) - 1, months = Math.round(t * 12);
    var fvAdds = rm > 0 ? m * ((Math.pow(1 + rm, months) - 1) / rm) : m * months;
    var contributed = P + m * months;
    return { futureValue: fvPrincipal + fvAdds, contributed: contributed, interest: fvPrincipal + fvAdds - contributed };
  }
  function retirement(currentAge, retireAge, currentSavings, monthlyAdd, annualReturnPct) {
    var years = Math.max(0, num(retireAge) - num(currentAge));
    var c = compound(currentSavings, annualReturnPct, years, monthlyAdd, 12);
    return { years: years, futureValue: c.futureValue, contributed: c.contributed, growth: c.interest,
      monthlyIncome4pct: c.futureValue * 0.04 / 12 };
  }
  function tipSplit(bill, tipPct, people) {
    var b = num(bill), tip = b * num(tipPct) / 100, total = b + tip, p = Math.max(1, Math.round(num(people)) || 1);
    return { tip: tip, total: total, perPerson: total / p, tipPerPerson: tip / p };
  }
  function percentOf(pct, value) { return num(pct) / 100 * num(value); }
  function percentChange(from, to) { return num(from) === 0 ? NaN : (num(to) - num(from)) / Math.abs(num(from)) * 100; }
  function discount(price, pctOff) { var save = num(price) * num(pctOff) / 100; return { save: save, finalPrice: num(price) - save }; }
  function salesTax(price, ratePct) { var tax = num(price) * num(ratePct) / 100; return { tax: tax, total: num(price) + tax }; }
  function bmi(weight, height, imperial) {
    var kg = imperial ? num(weight) * 0.45359237 : num(weight);
    var m = imperial ? num(height) * 0.0254 : num(height) / 100;
    var v = m > 0 ? kg / (m * m) : 0;
    var cat = v < 18.5 ? 'Underweight' : v < 25 ? 'Healthy weight' : v < 30 ? 'Overweight' : 'Obesity';
    return { bmi: v, category: cat };
  }
  var UNITS = {
    length: { base: 'm', units: { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344 } },
    weight: { base: 'kg', units: { g: 0.001, kg: 1, lb: 0.45359237, oz: 0.028349523125, ton: 907.18474, tonne: 1000 } },
    volume: { base: 'L', units: { ml: 0.001, L: 1, gal: 3.785411784, qt: 0.946352946, cup: 0.2365882365, floz: 0.0295735295625 } },
    area: { base: 'm2', units: { m2: 1, ft2: 0.09290304, acre: 4046.8564224, ha: 10000 } },
    speed: { base: 'mps', units: { mps: 1, kmh: 0.2777777778, mph: 0.44704, knot: 0.5144444444 } }
  };
  function convert(value, category, from, to) {
    if (category === 'temperature') {
      var c = from === 'F' ? (num(value) - 32) * 5 / 9 : from === 'K' ? num(value) - 273.15 : num(value);
      return to === 'F' ? c * 9 / 5 + 32 : to === 'K' ? c + 273.15 : c;
    }
    var g = UNITS[category]; if (!g) return NaN;
    return num(value) * g.units[from] / g.units[to];
  }
  function dateDiff(a, b) {
    var d1 = new Date(a + 'T00:00:00'), d2 = new Date(b + 'T00:00:00');
    var days = Math.round((d2 - d1) / 86400000);
    var years = d2.getFullYear() - d1.getFullYear(), months = d2.getMonth() - d1.getMonth(), dd = d2.getDate() - d1.getDate();
    if (dd < 0) { months--; dd += new Date(d2.getFullYear(), d2.getMonth(), 0).getDate(); }
    if (months < 0) { years--; months += 12; }
    return { days: days, weeks: Math.floor(Math.abs(days) / 7), years: years, months: months, remDays: dd };
  }
  function fuel(distance, mpg, pricePerGal) {
    var gal = num(mpg) > 0 ? num(distance) / num(mpg) : 0;
    return { gallons: gal, cost: gal * num(pricePerGal), costPerMile: num(distance) > 0 ? gal * num(pricePerGal) / num(distance) : 0 };
  }
  function paycheck(hourly, hoursPerWeek, weeksPerYear, taxPct) {
    var grossYear = num(hourly) * num(hoursPerWeek) * num(weeksPerYear);
    var net = grossYear * (1 - num(taxPct) / 100);
    return { grossYear: grossYear, grossMonth: grossYear / 12, grossBiweekly: grossYear / 26,
      netYear: net, netMonth: net / 12, netBiweekly: net / 26, taxYear: grossYear - net };
  }
  function ohm(volts, amps, ohms, watts) {
    var V = num(volts), I = num(amps), R = num(ohms), P = num(watts);
    if (V && I) { R = V / I; P = V * I; }
    else if (V && R) { I = V / R; P = V * I; }
    else if (I && R) { V = I * R; P = V * I; }
    else if (V && P) { I = P / V; R = V / I; }
    else if (I && P) { V = P / I; R = V / I; }
    else if (R && P) { I = Math.sqrt(P / R); V = I * R; }
    return { volts: V, amps: I, ohms: R, watts: P };
  }
  function hvacBtu(sqft, ceilingFt, insulation, sun) {
    // Rough rule-of-thumb sizing only.
    var base = num(sqft) * 20;
    var ceilFactor = num(ceilingFt) > 8 ? 1 + (num(ceilingFt) - 8) * 0.05 : 1;
    var insFactor = { poor: 1.2, average: 1, good: 0.85 }[insulation] || 1;
    var sunFactor = { shaded: 0.9, average: 1, sunny: 1.1 }[sun] || 1;
    var btu = base * ceilFactor * insFactor * sunFactor;
    return { btu: btu, tons: btu / 12000 };
  }
  function fraction(a, b, op, c, d) {
    a = num(a); b = num(b); c = num(c); d = num(d);
    var n, dn;
    if (op === '+') { n = a * d + c * b; dn = b * d; }
    else if (op === '-') { n = a * d - c * b; dn = b * d; }
    else if (op === '*') { n = a * c; dn = b * d; }
    else { n = a * d; dn = b * c; }
    function gcd(x, y) { x = Math.abs(x); y = Math.abs(y); while (y) { var t = x % y; x = y; y = t; } return x || 1; }
    var g = gcd(Math.round(n), Math.round(dn));
    var rn = n / g, rd = dn / g;
    if (rd < 0) { rd = -rd; rn = -rn; }
    return { numerator: rn, denominator: rd, decimal: dn !== 0 ? n / dn : NaN };
  }
  function gpa(courses) { // [{credits, points}]
    var cr = 0, pts = 0;
    courses.forEach(function (c) { cr += num(c.credits); pts += num(c.credits) * num(c.points); });
    return { gpa: cr > 0 ? pts / cr : 0, credits: cr };
  }
  function electricityCost(watts, hoursPerDay, ratePerKwh, days) {
    var kwh = num(watts) / 1000 * num(hoursPerDay) * num(days);
    return { kwh: kwh, cost: kwh * num(ratePerKwh) };
  }
  function timeDuration(h1, m1, h2, m2) {
    var start = num(h1) * 60 + num(m1), end = num(h2) * 60 + num(m2);
    var diff = end - start; if (diff < 0) diff += 1440;
    return { minutes: diff, hours: Math.floor(diff / 60), remMinutes: diff % 60, decimalHours: diff / 60 };
  }

  function pmt(principal, annualRatePct, months){var r=num(annualRatePct)/100/12,n=num(months);
    return r>0?num(principal)*r/(1-Math.pow(1+r,-n)):(n>0?num(principal)/n:0);}
  function stats(list){var a=list.filter(isFinite).slice().sort(function(x,y){return x-y;});
    if(!a.length)return{count:0};
    var sum=a.reduce(function(s,x){return s+x;},0),mean=sum/a.length;
    var med=a.length%2?a[(a.length-1)/2]:(a[a.length/2-1]+a[a.length/2])/2;
    var mode=a[0],best=0,run=1;
    for(var i=1;i<a.length;i++){run=a[i]===a[i-1]?run+1:1;if(run>best){best=run;mode=a[i];}}
    var variance=a.reduce(function(s,x){return s+(x-mean)*(x-mean);},0)/a.length;
    return{count:a.length,sum:sum,mean:mean,median:med,mode:mode,min:a[0],max:a[a.length-1],
      range:a[a.length-1]-a[0],stdDev:Math.sqrt(variance),variance:variance};}
  function quadratic(a,b,c){a=num(a);b=num(b);c=num(c);var d=b*b-4*a*c;
    if(a===0)return{discriminant:d,roots:b!==0?[-c/b]:[]};
    if(d<0)return{discriminant:d,roots:[],realPart:-b/(2*a),imagPart:Math.sqrt(-d)/(2*Math.abs(a))};
    return{discriminant:d,roots:[(-b+Math.sqrt(d))/(2*a),(-b-Math.sqrt(d))/(2*a)]};}
  function gcd2(a,b){a=Math.abs(Math.round(num(a)));b=Math.abs(Math.round(num(b)));
    while(b){var t=a%b;a=b;b=t;}return a;}
  function isPrime(n){n=Math.round(num(n));if(n<2)return false;
    for(var i=2;i*i<=n;i++)if(n%i===0)return false;return true;}
  function factorial(n){n=Math.round(num(n));if(n<0)return NaN;var r=1;for(var i=2;i<=n;i++)r*=i;return r;}
  function bmr(sex,weightKg,heightCm,age){var base=10*num(weightKg)+6.25*num(heightCm)-5*num(age);
    return sex==='female'?base-161:base+5;}
  function roman(n){n=Math.round(num(n));if(n<1||n>3999)return'';
    var table=[[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']],out='';
    table.forEach(function(p){while(n>=p[0]){out+=p[1];n-=p[0];}});return out;}
  return { pmt:pmt, stats:stats, quadratic:quadratic, gcd:gcd2, isPrime:isPrime, factorial:factorial, bmr:bmr, roman:roman, mortgage: mortgage, loanPayoff: loanPayoff, compound: compound, retirement: retirement,
    tipSplit: tipSplit, percentOf: percentOf, percentChange: percentChange, discount: discount,
    salesTax: salesTax, bmi: bmi, convert: convert, dateDiff: dateDiff, fuel: fuel, paycheck: paycheck,
    ohm: ohm, hvacBtu: hvacBtu, fraction: fraction, gpa: gpa, electricityCost: electricityCost,
    timeDuration: timeDuration, UNITS: UNITS };
});
