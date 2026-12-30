'use strict';
const C = window.CalcCore;
const $ = (s, el) => (el || document).querySelector(s);
const money = n => isFinite(n) ? n.toLocaleString('en-US', { style: 'currency', currency: 'USD' }) : '—';
const num2 = n => isFinite(n) ? n.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '—';
const num4 = n => isFinite(n) ? n.toLocaleString('en-US', { maximumFractionDigits: 4 }) : '—';
const pct = n => isFinite(n) ? num2(n) + '%' : '—';

/* field: {id,label,type:'number'|'select'|'date',def,step,min,max,slider:[min,max,step],options:[[val,label]],hint} */
const CALCS = [
 { id:'mortgage', cat:'Money', emoji:'🏠', name:'Mortgage Calculator', desc:'Monthly payment with tax & insurance',
   fields:[
     {id:'price',label:'Home price ($)',def:400000,slider:[50000,1500000,5000]},
     {id:'down',label:'Down payment ($)',def:80000,slider:[0,500000,1000]},
     {id:'rate',label:'Interest rate (% / year)',def:6.5,step:0.125,slider:[0,15,0.125]},
     {id:'years',label:'Loan term (years)',def:30,slider:[5,40,1]},
     {id:'tax',label:'Property tax ($ / year)',def:4000},
     {id:'ins',label:'Home insurance ($ / year)',def:1800}],
   compute:v=>{const r=C.mortgage(v.price,v.rate,v.years,v.down,v.tax,v.ins);return{main:['Monthly payment',money(r.monthly)],rows:[
     ['Principal & interest',money(r.principalInterest)],['Property tax / mo',money(r.tax)],['Insurance / mo',money(r.insurance)],
     ['Loan amount',money(r.loan)],['Total interest',money(r.totalInterest)],['Total of payments',money(r.totalPaid)]]};} },
 { id:'loan-payoff', cat:'Money', emoji:'💳', name:'Loan Payoff Calculator', desc:'See what extra payments save you',
   fields:[
     {id:'bal',label:'Loan balance ($)',def:20000,slider:[100,200000,100]},
     {id:'rate',label:'Interest rate (% / year)',def:8,step:0.1,slider:[0,30,0.1]},
     {id:'pay',label:'Monthly payment ($)',def:400,slider:[25,5000,25]},
     {id:'extra',label:'Extra per month ($)',def:100,slider:[0,2000,10]}],
   compute:v=>{const a=C.loanPayoff(v.bal,v.rate,v.pay,0),b=C.loanPayoff(v.bal,v.rate,v.pay,v.extra);
     if(b.never)return{main:['Payment too small','—'],rows:[['Note','Payment does not cover monthly interest. Raise the payment.']]};
     const yrs=m=>Math.floor(m/12)+' yr '+(m%12)+' mo';
     return{main:['Debt-free in',yrs(b.months)],rows:[['Without extra',a.never?'never':yrs(a.months)],
       ['Time saved',a.never?'—':yrs(Math.max(0,a.months-b.months))],['Total interest (with extra)',money(b.totalInterest)],
       ['Interest saved',a.never?'—':money(a.totalInterest-b.totalInterest)]]};} },
 { id:'compound', cat:'Money', emoji:'📈', name:'Compound Interest', desc:'Investment growth with monthly deposits',
   fields:[
     {id:'p',label:'Starting amount ($)',def:10000,slider:[0,500000,500]},
     {id:'m',label:'Monthly deposit ($)',def:300,slider:[0,5000,25]},
     {id:'rate',label:'Annual return (%)',def:7,step:0.25,slider:[0,20,0.25]},
     {id:'years',label:'Years',def:20,slider:[1,50,1]},
     {id:'freq',label:'Compounds',type:'select',def:'12',options:[['1','Yearly'],['4','Quarterly'],['12','Monthly'],['365','Daily']]}],
   compute:v=>{const r=C.compound(v.p,v.rate,v.years,v.m,+v.freq);return{main:['Future value',money(r.futureValue)],rows:[
     ['You put in',money(r.contributed)],['Interest earned',money(r.interest)]]};} },
 { id:'retirement', cat:'Money', emoji:'🌅', name:'Retirement Savings', desc:'Project your nest egg + 4% rule income',
   fields:[
     {id:'age',label:'Current age',def:35,slider:[18,80,1]},
     {id:'ret',label:'Retirement age',def:65,slider:[40,90,1]},
     {id:'saved',label:'Saved so far ($)',def:25000,slider:[0,1000000,1000]},
     {id:'m',label:'Monthly savings ($)',def:500,slider:[0,10000,50]},
     {id:'rate',label:'Annual return (%)',def:7,step:0.25,slider:[0,15,0.25]}],
   compute:v=>{const r=C.retirement(v.age,v.ret,v.saved,v.m,v.rate);return{main:['At retirement',money(r.futureValue)],rows:[
     ['Years to grow',r.years],['You put in',money(r.contributed)],['Growth',money(r.growth)],
     ['Est. monthly income (4% rule)',money(r.monthlyIncome4pct)]]};} },
 { id:'tip', cat:'Money', emoji:'🍽️', name:'Tip & Bill Split', desc:'Tip amount and per-person share',
   fields:[
     {id:'bill',label:'Bill amount ($)',def:86.40,step:0.01,slider:[1,500,1]},
     {id:'tip',label:'Tip (%)',def:18,slider:[0,40,1]},
     {id:'people',label:'People splitting',def:3,slider:[1,20,1]}],
   compute:v=>{const r=C.tipSplit(v.bill,v.tip,v.people);return{main:['Per person',money(r.perPerson)],rows:[
     ['Tip',money(r.tip)],['Total with tip',money(r.total)],['Tip per person',money(r.tipPerPerson)]]};} },
 { id:'sales-tax', cat:'Money', emoji:'🧾', name:'Sales Tax', desc:'Tax amount and total price',
   fields:[{id:'price',label:'Price ($)',def:199.99,step:0.01},{id:'rate',label:'Tax rate (%)',def:8.25,step:0.05,slider:[0,15,0.05]}],
   compute:v=>{const r=C.salesTax(v.price,v.rate);return{main:['Total',money(r.total)],rows:[['Tax',money(r.tax)]]};} },
 { id:'paycheck', cat:'Money', emoji:'💵', name:'Paycheck / Salary', desc:'Hourly wage to yearly, monthly, biweekly',
   fields:[
     {id:'hr',label:'Hourly wage ($)',def:25,step:0.25,slider:[5,150,0.25]},
     {id:'hrs',label:'Hours per week',def:40,slider:[1,80,1]},
     {id:'wks',label:'Weeks per year',def:52,slider:[1,52,1]},
     {id:'tax',label:'Estimated tax & deductions (%)',def:20,slider:[0,50,1]}],
   compute:v=>{const r=C.paycheck(v.hr,v.hrs,v.wks,v.tax);return{main:['Gross per year',money(r.grossYear)],rows:[
     ['Gross / month',money(r.grossMonth)],['Gross / biweekly paycheck',money(r.grossBiweekly)],
     ['Take-home / year (est.)',money(r.netYear)],['Take-home / month',money(r.netMonth)],
     ['Take-home / biweekly',money(r.netBiweekly)],['Tax & deductions / year',money(r.taxYear)]]};} },
 { id:'fuel', cat:'Money', emoji:'⛽', name:'Fuel Cost / MPG', desc:'Trip fuel cost and cost per mile',
   fields:[
     {id:'dist',label:'Distance (miles)',def:320,slider:[1,3000,5]},
     {id:'mpg',label:'Vehicle MPG',def:28,step:0.5,slider:[5,80,0.5]},
     {id:'price',label:'Gas price ($ / gallon)',def:4.59,step:0.01}],
   compute:v=>{const r=C.fuel(v.dist,v.mpg,v.price);return{main:['Fuel cost',money(r.cost)],rows:[
     ['Gallons used',num2(r.gallons)],['Cost per mile',money(r.costPerMile)]]};} },
 { id:'electricity', cat:'Trade & Home', emoji:'🔌', name:'Electricity Cost', desc:'What an appliance costs to run',
   fields:[
     {id:'w',label:'Watts',def:1500,slider:[1,10000,10]},
     {id:'h',label:'Hours per day',def:4,step:0.25,slider:[0.25,24,0.25]},
     {id:'rate',label:'Rate ($ / kWh)',def:0.30,step:0.01},
     {id:'days',label:'Days',def:30,slider:[1,365,1]}],
   compute:v=>{const r=C.electricityCost(v.w,v.h,v.rate,v.days);return{main:['Cost',money(r.cost)],rows:[
     ['Energy used',num2(r.kwh)+' kWh'],['Cost per day',money(r.cost/Math.max(1,v.days))]]};} },
 { id:'ohm', cat:'Trade & Home', emoji:'⚡', name:"Ohm's Law", desc:'Volts, amps, ohms, watts — fill any two',
   fields:[
     {id:'v',label:'Volts (V)',def:120,hint:'leave 0 if unknown'},
     {id:'a',label:'Amps (A)',def:0},{id:'r',label:'Ohms (Ω)',def:12},{id:'w',label:'Watts (W)',def:0}],
   compute:v=>{const r=C.ohm(v.v,v.a,v.r,v.w);return{main:['Watts',num2(r.watts)+' W'],rows:[
     ['Volts',num2(r.volts)+' V'],['Amps',num2(r.amps)+' A'],['Ohms',num2(r.ohms)+' Ω'],['Watts',num2(r.watts)+' W']],
     note:'Fill in any two values, leave the other two at 0.'};} },
 { id:'hvac', cat:'Trade & Home', emoji:'❄️', name:'HVAC BTU / Tonnage', desc:'Rough AC sizing by square footage',
   fields:[
     {id:'sqft',label:'Square feet',def:1800,slider:[100,6000,50]},
     {id:'ceil',label:'Ceiling height (ft)',def:8,step:0.5,slider:[7,16,0.5]},
     {id:'ins',label:'Insulation',type:'select',def:'average',options:[['poor','Poor'],['average','Average'],['good','Good']]},
     {id:'sun',label:'Sun exposure',type:'select',def:'average',options:[['shaded','Shaded'],['average','Average'],['sunny','Very sunny']]}],
   compute:v=>{const r=C.hvacBtu(v.sqft,v.ceil,v.ins,v.sun);return{main:['Approx. size',num2(r.tons)+' tons'],rows:[
     ['BTU / hour',Math.round(r.btu).toLocaleString()],['Tons',num2(r.tons)]],
     note:'Rule of thumb only (~20 BTU/sq ft adjusted). Real sizing needs a Manual J load calculation.'};} },
 { id:'percentage', cat:'Math', emoji:'％', name:'Percentage Calculator', desc:'Percent of, percent change, discount',
   fields:[
     {id:'pctv',label:'Percent (%)',def:15,step:0.1},
     {id:'val',label:'Of value',def:240,step:0.01},
     {id:'from',label:'Change: from',def:80,step:0.01},
     {id:'to',label:'Change: to',def:100,step:0.01},
     {id:'price',label:'Discount: price ($)',def:129.99,step:0.01}],
   compute:v=>{const d=C.discount(v.price,v.pctv);return{main:[v.pctv+'% of '+v.val,num2(C.percentOf(v.pctv,v.val))],rows:[
     ['Percent change',pct(C.percentChange(v.from,v.to))],
     ['Discount: you save',money(d.save)],['Discount: final price',money(d.finalPrice)]]};} },
 { id:'fraction', cat:'Math', emoji:'½', name:'Fraction Calculator', desc:'Add, subtract, multiply, divide fractions',
   fields:[
     {id:'a',label:'First numerator',def:3},{id:'b',label:'First denominator',def:4},
     {id:'op',label:'Operation',type:'select',def:'+',options:[['+','+ add'],['-','− subtract'],['*','× multiply'],['/','÷ divide']]},
     {id:'c',label:'Second numerator',def:2},{id:'d',label:'Second denominator',def:5}],
   compute:v=>{const r=C.fraction(v.a,v.b,v.op,v.c,v.d);return{main:['Result',r.numerator+' / '+r.denominator],rows:[
     ['Decimal',num4(r.decimal)],['Percent',pct(r.decimal*100)]]};} },
 { id:'scientific', cat:'Math', emoji:'🔬', name:'Scientific Calculator', desc:'Powers, roots, trig, logs',
   custom:'scientific' },
 { id:'gpa', cat:'Math', emoji:'🎓', name:'GPA Calculator', desc:'Grade point average by credits',
   custom:'gpa' },
 { id:'number-format', cat:'Math', emoji:'🔢', name:'Number Formatter', desc:'Commas, currency, words, rounding',
   fields:[{id:'n',label:'Number',def:1234567.891,step:0.001}],
   compute:v=>{const n=+v.n||0;return{main:['Formatted',n.toLocaleString('en-US',{maximumFractionDigits:2})],rows:[
     ['Currency (USD)',money(n)],['Rounded (0 dp)',Math.round(n).toLocaleString()],
     ['Scientific',n.toExponential(4)],['In words',numberToWords(Math.round(Math.abs(n)))+(n<0?' (negative)':'')]]};} },
 { id:'bmi', cat:'Health & Date', emoji:'⚖️', name:'BMI Calculator', desc:'Body mass index, imperial or metric',
   fields:[
     {id:'sys',label:'Units',type:'select',def:'imperial',options:[['imperial','Imperial (lb / inches)'],['metric','Metric (kg / cm)']]},
     {id:'w',label:'Weight',def:180,step:0.1,slider:[50,500,1]},
     {id:'h',label:'Height (in or cm)',def:70,step:0.1,slider:[36,96,0.5]}],
   compute:v=>{const r=C.bmi(v.w,v.h,v.sys==='imperial');return{main:['BMI',num2(r.bmi)],rows:[
     ['Category',r.category],['Healthy range','18.5 – 24.9']],
     note:'BMI is a screening tool, not a diagnosis.'};} },
 { id:'date-diff', cat:'Health & Date', emoji:'📅', name:'Date Difference & Age', desc:'Days between dates, exact age',
   fields:[
     {id:'a',label:'Start / birth date',type:'date',def:'1990-06-15'},
     {id:'b',label:'End date',type:'date',def:new Date().toISOString().slice(0,10)}],
   compute:v=>{const r=C.dateDiff(v.a,v.b);return{main:['Days',Math.abs(r.days).toLocaleString()],rows:[
     ['Exact span',r.years+' yr '+r.months+' mo '+r.remDays+' d'],['Weeks',r.weeks.toLocaleString()],
     ['Hours',(Math.abs(r.days)*24).toLocaleString()]]};} },
 { id:'time-duration', cat:'Health & Date', emoji:'⏱️', name:'Time Duration', desc:'Hours between two times (shift length)',
   fields:[
     {id:'h1',label:'Start hour (0–23)',def:9,slider:[0,23,1]},{id:'m1',label:'Start minute',def:0,slider:[0,59,1]},
     {id:'h2',label:'End hour (0–23)',def:17,slider:[0,23,1]},{id:'m2',label:'End minute',def:30,slider:[0,59,1]}],
   compute:v=>{const r=C.timeDuration(v.h1,v.m1,v.h2,v.m2);return{main:['Duration',r.hours+'h '+r.remMinutes+'m'],rows:[
     ['Total minutes',r.minutes],['Decimal hours (for payroll)',num2(r.decimalHours)]]};} },
 { id:'unit-converter', cat:'Converters', emoji:'🔄', name:'Unit Converter', desc:'Length, weight, volume, temperature, area, speed',
   custom:'converter' },
];

/* ===== expanded registry (60+ total) ===== */
const parseList = s => String(s).split(/[\s,;]+/).map(Number).filter(isFinite);
CALCS.push(
 /* --- Finance --- */
 {id:'refinance',cat:'Money',emoji:'🔁',name:'Refinance Calculator',desc:'New payment and break-even point',
  fields:[{id:'bal',label:'Current balance ($)',def:320000},{id:'oldRate',label:'Current rate (%)',def:7.5,step:.125},
   {id:'oldYears',label:'Years left',def:25},{id:'newRate',label:'New rate (%)',def:6,step:.125},
   {id:'newYears',label:'New term (years)',def:30},{id:'costs',label:'Closing costs ($)',def:6000}],
  compute:v=>{const o=C.pmt(v.bal,v.oldRate,v.oldYears*12),n=C.pmt(v.bal,v.newRate,v.newYears*12),save=o-n;
   return{main:['New payment',money(n)],rows:[['Current payment',money(o)],['Monthly savings',money(save)],
   ['Break-even',save>0?num2(v.costs/save)+' months':'never (no savings)']]};}},
 {id:'auto-loan',cat:'Money',emoji:'🚗',name:'Auto Loan Calculator',desc:'Car payment with trade-in and tax',
  fields:[{id:'price',label:'Car price ($)',def:35000,slider:[1000,120000,500]},{id:'down',label:'Down payment ($)',def:5000},
   {id:'trade',label:'Trade-in value ($)',def:3000},{id:'rate',label:'APR (%)',def:7,step:.1,slider:[0,25,.1]},
   {id:'months',label:'Term (months)',def:60,slider:[12,96,12]},{id:'tax',label:'Sales tax (%)',def:8,step:.25}],
  compute:v=>{const taxed=v.price*(1+v.tax/100),loan=Math.max(0,taxed-v.down-v.trade),p=C.pmt(loan,v.rate,v.months);
   return{main:['Monthly payment',money(p)],rows:[['Amount financed',money(loan)],['Total interest',money(p*v.months-loan)],
   ['Total cost',money(p*v.months+v.down+v.trade)]]};}},
 {id:'credit-card',cat:'Money',emoji:'💳',name:'Credit Card Payoff',desc:'Months and interest to clear a card',
  fields:[{id:'bal',label:'Balance ($)',def:5000,slider:[100,50000,100]},{id:'apr',label:'APR (%)',def:24,step:.5,slider:[0,40,.5]},
   {id:'pay',label:'Monthly payment ($)',def:200,slider:[25,2000,25]}],
  compute:v=>{const r=C.loanPayoff(v.bal,v.apr,v.pay,0);
   if(r.never)return{main:['Payment too small','—'],rows:[['Note','Payment does not cover monthly interest.']]};
   return{main:['Debt-free in',r.months+' months'],rows:[['Total interest',money(r.totalInterest)],['Total paid',money(r.totalPaid)]]};}},
 {id:'simple-interest',cat:'Money',emoji:'🧮',name:'Simple Interest',desc:'Interest without compounding',
  fields:[{id:'p',label:'Principal ($)',def:10000},{id:'rate',label:'Rate (% / year)',def:5,step:.1},{id:'years',label:'Years',def:3,step:.5}],
  compute:v=>{const i=v.p*v.rate/100*v.years;return{main:['Total',money(v.p+i)],rows:[['Interest',money(i)]]};}},
 {id:'roi',cat:'Money',emoji:'📊',name:'ROI Calculator',desc:'Return on investment, annualized',
  fields:[{id:'init',label:'Initial investment ($)',def:10000},{id:'final',label:'Final value ($)',def:14500},{id:'years',label:'Years held',def:3,step:.5}],
  compute:v=>{const gain=v.final-v.init,roi=v.init?gain/v.init*100:0,
   ann=v.years>0&&v.init>0?(Math.pow(v.final/v.init,1/v.years)-1)*100:0;
   return{main:['ROI',pct(roi)],rows:[['Gain / loss',money(gain)],['Annualized return',pct(ann)]]};}},
 {id:'npv',cat:'Money',emoji:'🏦',name:'NPV Calculator',desc:'Net present value of yearly cash flows',
  fields:[{id:'rate',label:'Discount rate (%)',def:8,step:.5},
   {id:'flows',label:'Cash flows (year 0 first, comma separated)',type:'textarea',def:'-10000, 3000, 3500, 4000, 4500'}],
  compute:v=>{const f=parseList(v.flows),r=v.rate/100;
   const npv=f.reduce((s,x,i)=>s+x/Math.pow(1+r,i),0);
   return{main:['NPV',money(npv)],rows:[['Verdict',npv>0?'Positive — creates value':'Negative — destroys value'],
   ['Undiscounted total',money(f.reduce((a,b)=>a+b,0))]]};}},
 {id:'inflation',cat:'Money',emoji:'🎈',name:'Inflation Calculator',desc:'What money will be worth later',
  fields:[{id:'amt',label:'Amount today ($)',def:1000},{id:'rate',label:'Inflation (% / year)',def:3,step:.1},{id:'years',label:'Years',def:10}],
  compute:v=>{const future=v.amt*Math.pow(1+v.rate/100,v.years);
   return{main:['Needed in '+v.years+' yr',money(future)],rows:[
   ['Purchasing power of '+money(v.amt)+' then',money(v.amt/Math.pow(1+v.rate/100,v.years))]]};}},
 {id:'overtime',cat:'Money',emoji:'🕐',name:'Overtime Pay',desc:'Time-and-a-half and double-time pay',
  fields:[{id:'hr',label:'Hourly rate ($)',def:25,step:.25},{id:'reg',label:'Regular hours',def:40},
   {id:'ot',label:'Overtime hours (1.5×)',def:8},{id:'dt',label:'Double-time hours (2×)',def:0}],
  compute:v=>{const reg=v.hr*v.reg,ot=v.hr*1.5*v.ot,dt=v.hr*2*v.dt;
   return{main:['Gross pay',money(reg+ot+dt)],rows:[['Regular',money(reg)],['Overtime',money(ot)],['Double time',money(dt)]]};}},
 {id:'markup-margin',cat:'Money',emoji:'🏷️',name:'Markup & Margin',desc:'Price from cost, margin from price',
  fields:[{id:'cost',label:'Cost ($)',def:60,step:.01},{id:'markup',label:'Markup (%)',def:50,step:1}],
  compute:v=>{const price=v.cost*(1+v.markup/100),margin=price?(price-v.cost)/price*100:0;
   return{main:['Selling price',money(price)],rows:[['Profit',money(price-v.cost)],['Gross margin',pct(margin)]]};}},
 {id:'break-even',cat:'Money',emoji:'⚖️',name:'Break-Even Calculator',desc:'Units needed to cover fixed costs',
  fields:[{id:'fixed',label:'Fixed costs ($)',def:10000},{id:'price',label:'Price per unit ($)',def:50,step:.01},
   {id:'varc',label:'Variable cost per unit ($)',def:30,step:.01}],
  compute:v=>{const cm=v.price-v.varc,units=cm>0?v.fixed/cm:Infinity;
   return{main:['Break-even units',isFinite(units)?Math.ceil(units).toLocaleString():'never'],rows:[
   ['Contribution per unit',money(cm)],['Break-even revenue',isFinite(units)?money(units*v.price):'—']]};}},
 {id:'rent-vs-buy',cat:'Money',emoji:'🏡',name:'Rent vs Buy (rough)',desc:'5-year cost comparison estimate',
  fields:[{id:'rent',label:'Monthly rent ($)',def:2000},{id:'price',label:'Home price ($)',def:400000},
   {id:'down',label:'Down payment ($)',def:80000},{id:'rate',label:'Mortgage rate (%)',def:6.5,step:.125},
   {id:'years',label:'Years staying',def:5},{id:'apprec',label:'Home appreciation (% / yr)',def:3,step:.5}],
  compute:v=>{const m=C.mortgage(v.price,v.rate,30,v.down,v.price*0.01,1800);
   const rentTotal=v.rent*12*v.years;
   const bal=(v.price-v.down)*Math.pow(1+v.rate/100/12,12*v.years)-m.principalInterest*((Math.pow(1+v.rate/100/12,12*v.years)-1)/(v.rate/100/12));
   const homeValue=v.price*Math.pow(1+v.apprec/100,v.years),equity=homeValue-bal;
   const buyCost=m.monthly*12*v.years+v.down-equity;
   return{main:[buyCost<rentTotal?'Buying wins (rough)':'Renting wins (rough)',money(Math.abs(rentTotal-buyCost))+' difference'],
   rows:[['Rent total',money(rentTotal)],['Buy net cost',money(buyCost)],['Home value then',money(homeValue)],['Equity then',money(equity)]],
   note:'Very rough: ignores maintenance, selling costs, tax effects, and rent increases.'};}},
 {id:'savings-goal',cat:'Money',emoji:'🎯',name:'Savings Goal',desc:'Monthly savings to hit a target',
  fields:[{id:'goal',label:'Goal amount ($)',def:50000},{id:'have',label:'Saved already ($)',def:5000},
   {id:'years',label:'Years to goal',def:5,step:.5},{id:'rate',label:'Annual return (%)',def:5,step:.25}],
  compute:v=>{const months=Math.max(1,Math.round(v.years*12)),r=v.rate/100/12;
   const fvHave=v.have*Math.pow(1+r,months),need=Math.max(0,v.goal-fvHave);
   const monthly=r>0?need*r/(Math.pow(1+r,months)-1):need/months;
   return{main:['Save per month',money(monthly)],rows:[['Current savings grow to',money(fvHave)],['Still needed',money(need)]]};}},
 /* --- Math --- */
 {id:'ratio',cat:'Math',emoji:'➗',name:'Ratio Calculator',desc:'Simplify and scale ratios',
  fields:[{id:'a',label:'A',def:12},{id:'b',label:'B',def:18},{id:'scale',label:'Scale A to',def:100}],
  compute:v=>{const g=C.gcd(v.a,v.b)||1;
   return{main:['Simplified',(v.a/g)+' : '+(v.b/g)],rows:[['Decimal A/B',num4(v.b?v.a/v.b:NaN)],
   ['Scaled',num2(v.scale)+' : '+num2(v.a?v.scale*v.b/v.a:NaN)]]};}},
 {id:'average',cat:'Math',emoji:'📐',name:'Average / Median / Mode',desc:'Stats for a list of numbers',
  fields:[{id:'list',label:'Numbers (comma or space separated)',type:'textarea',def:'12, 15, 15, 20, 22, 30'}],
  compute:v=>{const s=C.stats(parseList(v.list));if(!s.count)return{main:['Average','—'],rows:[['Note','Enter some numbers.']]};
   return{main:['Average',num2(s.mean)],rows:[['Median',num2(s.median)],['Mode',num2(s.mode)],['Count',s.count],
   ['Sum',num2(s.sum)],['Min / Max',num2(s.min)+' / '+num2(s.max)],['Range',num2(s.range)]]};}},
 {id:'stddev',cat:'Math',emoji:'📉',name:'Standard Deviation',desc:'Spread of a data set',
  fields:[{id:'list',label:'Numbers',type:'textarea',def:'10, 12, 23, 23, 16, 23, 21, 16'}],
  compute:v=>{const a=parseList(v.list),s=C.stats(a);if(!s.count)return{main:['Std dev','—'],rows:[]};
   const sample=a.length>1?Math.sqrt(s.variance*a.length/(a.length-1)):0;
   return{main:['Std deviation (population)',num4(s.stdDev)],rows:[['Sample std dev',num4(sample)],
   ['Variance',num4(s.variance)],['Mean',num2(s.mean)],['Count',s.count]]};}},
 {id:'quadratic',cat:'Math',emoji:'✖️',name:'Quadratic Formula',desc:'Solve ax² + bx + c = 0',
  fields:[{id:'a',label:'a',def:1},{id:'b',label:'b',def:-3},{id:'c',label:'c',def:2}],
  compute:v=>{const r=C.quadratic(v.a,v.b,v.c);
   if(!r.roots.length)return{main:['Roots','complex'],rows:[['Discriminant',num2(r.discriminant)],
     ['Roots',num2(r.realPart)+' ± '+num2(r.imagPart)+'i']]};
   return{main:['x =',r.roots.map(x=>num4(x)).join('  or  ')],rows:[['Discriminant',num2(r.discriminant)]]};}},
 {id:'triangle',cat:'Math',emoji:'🔺',name:'Pythagoras / Triangle',desc:'Hypotenuse, area, angles',
  fields:[{id:'a',label:'Side a',def:3,step:.1},{id:'b',label:'Side b',def:4,step:.1}],
  compute:v=>{const hyp=Math.hypot(v.a,v.b);
   return{main:['Hypotenuse',num4(hyp)],rows:[['Area',num4(v.a*v.b/2)],['Perimeter',num4(v.a+v.b+hyp)],
   ['Angle opposite a',num2(Math.atan2(v.a,v.b)*180/Math.PI)+'°'],
   ['Angle opposite b',num2(Math.atan2(v.b,v.a)*180/Math.PI)+'°']]};}},
 {id:'area',cat:'Math',emoji:'🟦',name:'Area Calculator',desc:'Rectangle, circle, triangle, trapezoid',
  fields:[{id:'shape',label:'Shape',type:'select',def:'rectangle',options:[['rectangle','Rectangle'],['circle','Circle (radius)'],['triangle','Triangle (base × height)'],['trapezoid','Trapezoid']]},
   {id:'x',label:'Length / radius / base',def:10,step:.1},{id:'y',label:'Width / height',def:6,step:.1},{id:'z',label:'Trapezoid top (if used)',def:4,step:.1}],
  compute:v=>{let a,per='';
   if(v.shape==='circle'){a=Math.PI*v.x*v.x;per=num2(2*Math.PI*v.x);}
   else if(v.shape==='triangle'){a=v.x*v.y/2;}
   else if(v.shape==='trapezoid'){a=(v.x+v.z)/2*v.y;}
   else{a=v.x*v.y;per=num2(2*(v.x+v.y));}
   return{main:['Area',num4(a)],rows:per?[['Perimeter / circumference',per]]:[]};}},
 {id:'volume',cat:'Math',emoji:'🧊',name:'Volume Calculator',desc:'Box, cylinder, sphere, cone',
  fields:[{id:'shape',label:'Shape',type:'select',def:'box',options:[['box','Box'],['cylinder','Cylinder'],['sphere','Sphere'],['cone','Cone']]},
   {id:'x',label:'Length / radius',def:4,step:.1},{id:'y',label:'Width / height',def:3,step:.1},{id:'z',label:'Height (box)',def:2,step:.1}],
  compute:v=>{let vol;
   if(v.shape==='cylinder')vol=Math.PI*v.x*v.x*v.y;
   else if(v.shape==='sphere')vol=4/3*Math.PI*Math.pow(v.x,3);
   else if(v.shape==='cone')vol=Math.PI*v.x*v.x*v.y/3;
   else vol=v.x*v.y*v.z;
   return{main:['Volume',num4(vol)],rows:[['In gallons (if cubic ft)',num2(vol*7.48052)],['In liters (if cubic ft)',num2(vol*28.3168)]]};}},
 {id:'slope',cat:'Math',emoji:'📈',name:'Slope Calculator',desc:'Slope and line through two points',
  fields:[{id:'x1',label:'x₁',def:1},{id:'y1',label:'y₁',def:2},{id:'x2',label:'x₂',def:5},{id:'y2',label:'y₂',def:10}],
  compute:v=>{const dx=v.x2-v.x1,m=dx?(v.y2-v.y1)/dx:Infinity,b=v.y1-m*v.x1;
   return{main:['Slope',isFinite(m)?num4(m):'undefined (vertical)'],rows:[
   ['Equation',isFinite(m)?'y = '+num2(m)+'x + '+num2(b):'x = '+v.x1],
   ['Distance between points',num4(Math.hypot(dx,v.y2-v.y1))],
   ['Angle',num2(Math.atan2(v.y2-v.y1,dx)*180/Math.PI)+'°']]};}},
 {id:'logarithm',cat:'Math',emoji:'🪵',name:'Logarithm Calculator',desc:'log base b of x, natural log',
  fields:[{id:'x',label:'x',def:1000,step:.1},{id:'base',label:'Base',def:10,step:.1}],
  compute:v=>{const val=v.x>0&&v.base>0&&v.base!==1?Math.log(v.x)/Math.log(v.base):NaN;
   return{main:['log',num6(val)],rows:[['Natural log ln(x)',num6(Math.log(v.x))],['log₂(x)',num6(Math.log2(v.x))],
   ['Check: base^result',num4(Math.pow(v.base,val))]]};}},
 {id:'combinatorics',cat:'Math',emoji:'🎲',name:'Permutation & Combination',desc:'nPr, nCr, factorial',
  fields:[{id:'n',label:'n (total items)',def:10},{id:'r',label:'r (choose)',def:3}],
  compute:v=>{const n=Math.round(v.n),r=Math.round(v.r);
   const perm=C.factorial(n)/C.factorial(n-r),comb=perm/C.factorial(r);
   return{main:['Combinations nCr',isFinite(comb)?Math.round(comb).toLocaleString():'—'],rows:[
   ['Permutations nPr',isFinite(perm)?Math.round(perm).toLocaleString():'—'],
   ['n!',isFinite(C.factorial(n))?C.factorial(n).toLocaleString():'overflow']]};}},
 {id:'random',cat:'Math',emoji:'🎰',name:'Random Number',desc:'Random integers in a range — tap Reset to re-roll',
  fields:[{id:'min',label:'Minimum',def:1},{id:'max',label:'Maximum',def:100},{id:'count',label:'How many',def:5,slider:[1,50,1]}],
  compute:v=>{const lo=Math.ceil(Math.min(v.min,v.max)),hi=Math.floor(Math.max(v.min,v.max));
   const out=Array.from({length:Math.min(50,Math.max(1,Math.round(v.count)))},
     ()=>lo+Math.floor(Math.random()*(hi-lo+1)));
   return{main:['Random',out.join(', ')],rows:[['Range',lo+' – '+hi]],note:'Change any input or tap Reset to generate new numbers.'};}},
 {id:'gcd-lcm',cat:'Math',emoji:'🔗',name:'GCD & LCM',desc:'Greatest common divisor, least common multiple',
  fields:[{id:'a',label:'First number',def:48},{id:'b',label:'Second number',def:36}],
  compute:v=>{const g=C.gcd(v.a,v.b);return{main:['GCD',g],rows:[['LCM',g?Math.abs(v.a*v.b)/g:'—']]};}},
 {id:'prime',cat:'Math',emoji:'🔍',name:'Prime Number Check',desc:'Is it prime? Factors listed',
  fields:[{id:'n',label:'Number',def:97}],
  compute:v=>{const n=Math.round(v.n),prime=C.isPrime(n),factors=[];
   for(let i=2;i<=Math.sqrt(Math.abs(n));i++)if(n%i===0)factors.push(i+' × '+(n/i));
   return{main:[n,prime?'Prime ✓':'Not prime'],rows:factors.length?[['Factor pairs',factors.join(', ')]]:[['Note','No divisors found.']]};}},
 {id:'exponent',cat:'Math',emoji:'🚀',name:'Exponent & Root',desc:'Powers and nth roots',
  fields:[{id:'base',label:'Base',def:2,step:.1},{id:'exp',label:'Exponent',def:10,step:.1},{id:'root',label:'Root degree',def:2}],
  compute:v=>{return{main:[v.base+'^'+v.exp,num4(Math.pow(v.base,v.exp))],rows:[
   [v.root+'th root of '+v.base,num4(Math.pow(v.base,1/v.root))],['Square',num4(v.base*v.base)],['Cube',num4(Math.pow(v.base,3))]]};}},
 /* --- Health --- */
 {id:'bmr-tdee',cat:'Health & Date',emoji:'🔥',name:'BMR & TDEE / Calories',desc:'Daily calorie needs by activity',
  fields:[{id:'sex',label:'Sex',type:'select',def:'male',options:[['male','Male'],['female','Female']]},
   {id:'lb',label:'Weight (lb)',def:180},{id:'inch',label:'Height (inches)',def:70},{id:'age',label:'Age',def:35},
   {id:'act',label:'Activity',type:'select',def:'1.55',options:[['1.2','Sedentary'],['1.375','Light (1–3 d/wk)'],['1.55','Moderate (3–5 d/wk)'],['1.725','Active (6–7 d/wk)'],['1.9','Athlete']]}],
  compute:v=>{const bmr=C.bmr(v.sex,v.lb*0.45359237,v.inch*2.54,v.age),tdee=bmr*parseFloat(v.act);
   return{main:['TDEE (calories/day)',Math.round(tdee).toLocaleString()],rows:[['BMR',Math.round(bmr).toLocaleString()+' cal'],
   ['Lose 1 lb/week',Math.round(tdee-500).toLocaleString()+' cal'],['Gain 1 lb/week',Math.round(tdee+500).toLocaleString()+' cal']],
   note:'Mifflin–St Jeor estimate. Not medical advice.'};}},
 {id:'body-fat',cat:'Health & Date',emoji:'📏',name:'Body Fat Estimate',desc:'U.S. Navy tape method',
  fields:[{id:'sex',label:'Sex',type:'select',def:'male',options:[['male','Male'],['female','Female']]},
   {id:'inch',label:'Height (inches)',def:70},{id:'waist',label:'Waist (inches)',def:36},
   {id:'neck',label:'Neck (inches)',def:16},{id:'hip',label:'Hip (inches, female)',def:40}],
  compute:v=>{let bf;
   if(v.sex==='male')bf=86.010*Math.log10(v.waist-v.neck)-70.041*Math.log10(v.inch)+36.76;
   else bf=163.205*Math.log10(v.waist+v.hip-v.neck)-97.684*Math.log10(v.inch)-78.387;
   return{main:['Body fat',pct(bf)],rows:[['Method','U.S. Navy circumference']],note:'Estimate only — tape placement changes results.'};}},
 {id:'ideal-weight',cat:'Health & Date',emoji:'🎯',name:'Ideal Weight',desc:'Healthy weight range for your height',
  fields:[{id:'inch',label:'Height (inches)',def:70,slider:[48,84,0.5]}],
  compute:v=>{const m=v.inch*0.0254,lo=18.5*m*m/0.45359237,hi=24.9*m*m/0.45359237;
   return{main:['Healthy range',Math.round(lo)+' – '+Math.round(hi)+' lb'],rows:[
   ['In kg',num2(lo*0.45359237)+' – '+num2(hi*0.45359237)+' kg']],note:'Based on BMI 18.5–24.9.'};}},
 {id:'water',cat:'Health & Date',emoji:'💧',name:'Water Intake',desc:'Daily water guideline by weight',
  fields:[{id:'lb',label:'Weight (lb)',def:180,slider:[80,400,5]},{id:'act',label:'Exercise (minutes/day)',def:30,slider:[0,180,5]}],
  compute:v=>{const oz=v.lb*0.5+v.act/30*12;
   return{main:['Water per day',num2(oz)+' fl oz'],rows:[['Cups',num2(oz/8)],['Liters',num2(oz*0.0295735)]],
   note:'Common guideline (~½ oz per lb + exercise). Thirst and medical needs govern.'};}},
 {id:'heart-rate',cat:'Health & Date',emoji:'❤️',name:'Heart Rate Zones',desc:'Max HR and training zones by age',
  fields:[{id:'age',label:'Age',def:35,slider:[10,90,1]},{id:'rest',label:'Resting HR (bpm)',def:65,slider:[40,100,1]}],
  compute:v=>{const max=220-v.age,hrr=max-v.rest;
   const zone=(a,b)=>Math.round(v.rest+hrr*a)+'–'+Math.round(v.rest+hrr*b)+' bpm';
   return{main:['Max heart rate',max+' bpm'],rows:[['Zone 1 (50–60%)',zone(.5,.6)],['Zone 2 (60–70%)',zone(.6,.7)],
   ['Zone 3 (70–80%)',zone(.7,.8)],['Zone 4 (80–90%)',zone(.8,.9)],['Zone 5 (90–100%)',zone(.9,1)]],
   note:'Karvonen method. Estimate only.'};}},
 {id:'pace',cat:'Health & Date',emoji:'🏃',name:'Running Pace',desc:'Pace, speed, and finish-time splits',
  fields:[{id:'dist',label:'Distance (miles)',def:3.1,step:.1},{id:'h',label:'Hours',def:0},{id:'m',label:'Minutes',def:28},{id:'s',label:'Seconds',def:0}],
  compute:v=>{const total=v.h*3600+v.m*60+v.s,pace=v.dist?total/v.dist:0;
   const fmt=sec=>Math.floor(sec/60)+':'+String(Math.round(sec%60)).padStart(2,'0');
   return{main:['Pace',fmt(pace)+' / mile'],rows:[['Speed',num2(total?v.dist/(total/3600):0)+' mph'],
   ['Pace per km',fmt(pace/1.609344)+' / km'],['5K at this pace',fmt(pace*3.10686)],['Marathon at this pace',
   Math.floor(pace*26.2188/3600)+':'+String(Math.floor(pace*26.2188%3600/60)).padStart(2,'0')+':'+String(Math.round(pace*26.2188%60)).padStart(2,'0')]]};}},
 /* --- Converters (extra) --- */
 {id:'pressure',cat:'Converters',emoji:'🎛️',name:'Pressure Converter',desc:'psi, bar, kPa, atm, inHg',
  fields:[{id:'val',label:'Value',def:32,step:.1},
   {id:'from',label:'From',type:'select',def:'psi',options:[['psi','psi'],['bar','bar'],['kPa','kPa'],['atm','atm'],['inHg','inHg'],['mmHg','mmHg']]}],
  compute:v=>convRows(v.val,{psi:1,bar:14.5038,kPa:0.145038,atm:14.6959,inHg:0.491154,mmHg:0.0193368},v.from)},
 {id:'energy',cat:'Converters',emoji:'🔋',name:'Energy Converter',desc:'BTU, kWh, joules, calories, therms',
  fields:[{id:'val',label:'Value',def:12000,step:.1},
   {id:'from',label:'From',type:'select',def:'BTU',options:[['BTU','BTU'],['kWh','kWh'],['J','joules'],['kcal','kcal'],['therm','therms'],['hp-hr','hp·hr']]}],
  compute:v=>convRows(v.val,{BTU:1,kWh:3412.14,J:0.000947817,kcal:3.96567,therm:99976.1,'hp-hr':2544.43},v.from)},
 {id:'data-storage',cat:'Converters',emoji:'💾',name:'Data Storage Converter',desc:'Bytes, KB, MB, GB, TB, bits',
  fields:[{id:'val',label:'Value',def:1,step:.1},
   {id:'from',label:'From',type:'select',def:'GB',options:[['bit','bits'],['B','bytes'],['KB','KB'],['MB','MB'],['GB','GB'],['TB','TB']]}],
  compute:v=>convRows(v.val,{bit:1,B:8,KB:8000,MB:8e6,GB:8e9,TB:8e12},v.from)},
 {id:'cooking',cat:'Converters',emoji:'🥄',name:'Cooking Converter',desc:'Cups, tbsp, tsp, ml, fl oz, grams of water',
  fields:[{id:'val',label:'Value',def:1,step:.25},
   {id:'from',label:'From',type:'select',def:'cup',options:[['cup','cups'],['tbsp','tablespoons'],['tsp','teaspoons'],['ml','ml'],['floz','fl oz'],['L','liters']]}],
  compute:v=>convRows(v.val,{cup:236.588,tbsp:14.7868,tsp:4.92892,ml:1,floz:29.5735,L:1000},v.from)},
 {id:'temperature',cat:'Converters',emoji:'🌡️',name:'Temperature Converter',desc:'Fahrenheit, Celsius, Kelvin',
  fields:[{id:'val',label:'Temperature',def:72,step:.1,slider:[-40,300,1]},
   {id:'from',label:'From',type:'select',def:'F',options:[['F','°F'],['C','°C'],['K','K']]}],
  compute:v=>{const c=C.convert(v.val,'temperature',v.from,'C');
   return{main:[num2(v.val)+'°'+v.from,num2(C.convert(v.val,'temperature',v.from,v.from==='F'?'C':'F'))+'°'+(v.from==='F'?'C':'F')],
   rows:[['Celsius',num2(c)+'°C'],['Fahrenheit',num2(C.convert(v.val,'temperature',v.from,'F'))+'°F'],
   ['Kelvin',num2(C.convert(v.val,'temperature',v.from,'K'))+' K']]};}},
 {id:'length',cat:'Converters',emoji:'📏',name:'Length Converter',desc:'Feet/inches to meters and more',
  fields:[{id:'val',label:'Value',def:6,step:.1},
   {id:'from',label:'From',type:'select',def:'ft',options:[['in','inches'],['ft','feet'],['yd','yards'],['mi','miles'],['cm','cm'],['m','meters'],['km','km']]}],
  compute:v=>({main:[num4(v.val)+' '+v.from,num4(C.convert(v.val,'length',v.from,v.from==='ft'?'m':'ft'))+' '+(v.from==='ft'?'m':'ft')],
   rows:['in','ft','yd','mi','cm','m','km'].filter(u=>u!==v.from).map(u=>[u,num4(C.convert(v.val,'length',v.from,u))])})},
 {id:'weight-conv',cat:'Converters',emoji:'🏋️',name:'Weight Converter',desc:'Pounds, kilos, ounces, tons',
  fields:[{id:'val',label:'Value',def:180,step:.1},
   {id:'from',label:'From',type:'select',def:'lb',options:[['lb','lb'],['kg','kg'],['oz','oz'],['g','g'],['ton','US tons'],['tonne','tonnes']]}],
  compute:v=>({main:[num4(v.val)+' '+v.from,num4(C.convert(v.val,'weight',v.from,v.from==='lb'?'kg':'lb'))+' '+(v.from==='lb'?'kg':'lb')],
   rows:['lb','kg','oz','g','ton','tonne'].filter(u=>u!==v.from).map(u=>[u,num4(C.convert(v.val,'weight',v.from,u))])})},
 /* --- Date/time --- */
 {id:'add-days',cat:'Health & Date',emoji:'🗓️',name:'Add / Subtract Days',desc:'Date plus or minus days',
  fields:[{id:'start',label:'Start date',type:'date',def:new Date().toISOString().slice(0,10)},
   {id:'days',label:'Days to add (negative to subtract)',def:90}],
  compute:v=>{const d=new Date(v.start+'T00:00:00');d.setDate(d.getDate()+Math.round(v.days));
   return{main:['Result date',d.toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'})],
   rows:[['ISO date',d.toISOString().slice(0,10)]]};}},
 {id:'countdown',cat:'Health & Date',emoji:'⏳',name:'Countdown',desc:'Time until a future date',
  fields:[{id:'target',label:'Target date',type:'date',def:new Date(Date.now()+90*86400000).toISOString().slice(0,10)}],
  compute:v=>{const now=new Date(),t=new Date(v.target+'T00:00:00'),ms=t-now,days=Math.ceil(ms/86400000);
   return{main:['Days to go',days.toLocaleString()],rows:[['Weeks',num2(days/7)],['Months (approx)',num2(days/30.44)]]};}},
 {id:'business-days',cat:'Health & Date',emoji:'💼',name:'Business Days',desc:'Weekdays between two dates',
  fields:[{id:'a',label:'Start date',type:'date',def:new Date().toISOString().slice(0,10)},
   {id:'b',label:'End date',type:'date',def:new Date(Date.now()+30*86400000).toISOString().slice(0,10)}],
  compute:v=>{let d=new Date(v.a+'T00:00:00');const end=new Date(v.b+'T00:00:00');let biz=0,total=0;
   const step=end>=d?1:-1;
   while(step>0?d<=end:d>=end){total++;const day=d.getDay();if(day>0&&day<6)biz++;d.setDate(d.getDate()+step);if(total>10000)break;}
   return{main:['Business days',biz.toLocaleString()],rows:[['Total days (inclusive)',total.toLocaleString()],
   ['Weekend days',(total-biz).toLocaleString()]],note:'Does not subtract holidays.'};}},
 {id:'timezone',cat:'Health & Date',emoji:'🌐',name:'Time Zone Converter',desc:'Convert an hour between US zones + UTC',
  fields:[{id:'hour',label:'Hour (0–23)',def:12,slider:[0,23,1]},
   {id:'from',label:'From zone',type:'select',def:'-8',options:[['-8','Pacific (UTC−8)'],['-7','Mountain (UTC−7)'],['-6','Central (UTC−6)'],['-5','Eastern (UTC−5)'],['0','UTC'],['1','London (UTC+1)']]}],
  compute:v=>{const utc=((v.hour-parseFloat(v.from))%24+24)%24;
   const fmt=h=>{const hh=((h%24)+24)%24;return (hh%12||12)+':00 '+(hh<12?'AM':'PM');};
   const zones=[['Pacific',-8],['Mountain',-7],['Central',-6],['Eastern',-5],['UTC',0],['London',1]];
   return{main:['UTC',fmt(utc)],rows:zones.map(z=>[z[0],fmt(utc+z[1])]),
   note:'Standard-time offsets; daylight saving shifts US zones by 1 hour in summer.'};}},
 /* --- Auto/home/trade --- */
 {id:'trip-cost',cat:'Trade & Home',emoji:'🛣️',name:'Road Trip Cost',desc:'Fuel + tolls + food + lodging',
  fields:[{id:'dist',label:'Distance (miles)',def:800},{id:'mpg',label:'MPG',def:28,step:.5},
   {id:'gas',label:'Gas ($/gal)',def:4.59,step:.01},{id:'tolls',label:'Tolls ($)',def:40},
   {id:'food',label:'Food ($/day)',def:60},{id:'hotel',label:'Lodging ($/night)',def:120},{id:'days',label:'Days',def:3}],
  compute:v=>{const fuel=C.fuel(v.dist,v.mpg,v.gas).cost,total=fuel+v.tolls+v.food*v.days+v.hotel*Math.max(0,v.days-1);
   return{main:['Trip total',money(total)],rows:[['Fuel',money(fuel)],['Tolls',money(v.tolls)],
   ['Food',money(v.food*v.days)],['Lodging',money(v.hotel*Math.max(0,v.days-1))]]};}},
 {id:'wire-gauge',cat:'Trade & Home',emoji:'🔌',name:'Wire Gauge (rough)',desc:'AWG by amps and run length',
  fields:[{id:'amps',label:'Load (amps)',def:20,slider:[1,200,1]},{id:'feet',label:'One-way run (feet)',def:50,slider:[5,500,5]},
   {id:'volts',label:'Volts',type:'select',def:'120',options:[['120','120 V'],['240','240 V']]}],
  compute:v=>{const table=[[14,15,2.525],[12,20,1.588],[10,30,0.999],[8,40,0.628],[6,55,0.395],[4,70,0.249],[2,95,0.156],[0,125,0.098]];
   const volts=parseFloat(v.volts);
   const pick=table.find(t=>{const drop=2*v.feet*t[2]/1000*v.amps;return t[1]>=v.amps&&drop<=volts*0.03;});
   if(!pick)return{main:['Wire','larger than 1/0 — consult NEC'],rows:[]};
   const drop=2*v.feet*pick[2]/1000*v.amps;
   return{main:['Suggested copper AWG',pick[0]===0?'1/0':String(pick[0])],rows:[
   ['Ampacity (60°C col.)',pick[1]+' A'],['Voltage drop',num2(drop)+' V ('+num2(drop/volts*100)+'%)']],
   note:'Rough guide only. NEC tables, insulation rating, conduit fill, and local code govern — verify before installing.'};}},
 {id:'voltage-drop',cat:'Trade & Home',emoji:'📉',name:'Voltage Drop',desc:'Drop over a wire run',
  fields:[{id:'amps',label:'Amps',def:20},{id:'feet',label:'One-way feet',def:100},
   {id:'awg',label:'Copper AWG',type:'select',def:'1.588',options:[['2.525','14 AWG'],['1.588','12 AWG'],['0.999','10 AWG'],['0.628','8 AWG'],['0.395','6 AWG'],['0.249','4 AWG'],['0.156','2 AWG']]},
   {id:'volts',label:'System volts',def:120}],
  compute:v=>{const drop=2*v.feet*parseFloat(v.awg)/1000*v.amps;
   return{main:['Voltage drop',num2(drop)+' V'],rows:[['Percent',pct(drop/v.volts*100)],
   ['Voltage at load',num2(v.volts-drop)+' V']],note:'Aim under 3% for branch circuits (NEC recommendation).'};}},
 {id:'paint',cat:'Trade & Home',emoji:'🎨',name:'Paint Coverage',desc:'Gallons needed for walls',
  fields:[{id:'sqft',label:'Wall area (sq ft)',def:800},{id:'coats',label:'Coats',def:2,slider:[1,4,1]},
   {id:'cover',label:'Coverage (sq ft / gallon)',def:350}],
  compute:v=>{const gal=v.sqft*v.coats/v.cover;
   return{main:['Paint needed',num2(gal)+' gallons'],rows:[['Buy (rounded up)',Math.ceil(gal)+' gallons'],
   ['Quarts',num2(gal*4)]]};}},
 {id:'concrete',cat:'Trade & Home',emoji:'🧱',name:'Concrete Volume',desc:'Cubic yards and 80-lb bags',
  fields:[{id:'len',label:'Length (ft)',def:20,step:.5},{id:'wid',label:'Width (ft)',def:10,step:.5},
   {id:'thick',label:'Thickness (inches)',def:4,step:.5}],
  compute:v=>{const cuft=v.len*v.wid*v.thick/12,cuyd=cuft/27;
   return{main:['Concrete',num2(cuyd)+' cubic yards'],rows:[['Cubic feet',num2(cuft)],
   ['80-lb bags (0.6 cu ft each)',Math.ceil(cuft/0.6)],['With 10% waste',num2(cuyd*1.1)+' cu yd']]};}},
 {id:'roofing',cat:'Trade & Home',emoji:'🏠',name:'Roofing Squares',desc:'Squares and shingle bundles',
  fields:[{id:'sqft',label:'Roof area (sq ft)',def:2000},{id:'waste',label:'Waste (%)',def:10,slider:[0,30,1]}],
  compute:v=>{const total=v.sqft*(1+v.waste/100),squares=total/100;
   return{main:['Roofing squares',num2(squares)],rows:[['Bundles (3 per square)',Math.ceil(squares*3)],
   ['Area with waste',Math.round(total).toLocaleString()+' sq ft']]};}},
 {id:'flooring',cat:'Trade & Home',emoji:'🪵',name:'Flooring Calculator',desc:'Boxes needed with waste allowance',
  fields:[{id:'len',label:'Room length (ft)',def:15,step:.5},{id:'wid',label:'Room width (ft)',def:12,step:.5},
   {id:'box',label:'Coverage per box (sq ft)',def:20,step:.5},{id:'waste',label:'Waste (%)',def:10,slider:[0,30,1]}],
  compute:v=>{const area=v.len*v.wid,total=area*(1+v.waste/100);
   return{main:['Boxes needed',Math.ceil(total/v.box)],rows:[['Room area',num2(area)+' sq ft'],
   ['With waste',num2(total)+' sq ft']]};}},
 {id:'lumber',cat:'Trade & Home',emoji:'🪚',name:'Board Feet',desc:'Lumber volume and cost',
  fields:[{id:'thick',label:'Thickness (in)',def:2,step:.25},{id:'wid',label:'Width (in)',def:6,step:.25},
   {id:'len',label:'Length (ft)',def:8,step:.5},{id:'qty',label:'Boards',def:10},{id:'price',label:'Price per board foot ($)',def:3.5,step:.25}],
  compute:v=>{const bf=v.thick*v.wid*v.len/12,total=bf*v.qty;
   return{main:['Total board feet',num2(total)],rows:[['Per board',num2(bf)+' bd ft'],['Cost',money(total*v.price)]]};}},
 {id:'resistor',cat:'Trade & Home',emoji:'🎚️',name:'Resistor Color Code',desc:'4-band resistor value',
  custom:'resistor'},
 {id:'square-footage',cat:'Trade & Home',emoji:'⬜',name:'Square Footage',desc:'Room / lot area and cost',
  fields:[{id:'len',label:'Length (ft)',def:20,step:.5},{id:'wid',label:'Width (ft)',def:15,step:.5},
   {id:'price',label:'Cost per sq ft ($)',def:5,step:.25}],
  compute:v=>{const a=v.len*v.wid;return{main:['Area',num2(a)+' sq ft'],rows:[
   ['Square yards',num2(a/9)],['Acres',num4(a/43560)],['Cost',money(a*v.price)]]};}},
 /* --- School / other --- */
 {id:'grade',cat:'School & Other',emoji:'📝',name:'Grade Percentage',desc:'Score to percent and letter grade',
  fields:[{id:'got',label:'Points earned',def:43},{id:'total',label:'Points possible',def:50}],
  compute:v=>{const p=v.total?v.got/v.total*100:0;
   const letter=p>=90?'A':p>=80?'B':p>=70?'C':p>=60?'D':'F';
   return{main:['Grade',pct(p)+' ('+letter+')'],rows:[['Points missed',num2(v.total-v.got)]]};}},
 {id:'reading-time',cat:'School & Other',emoji:'📖',name:'Reading Time',desc:'How long to read a text',
  fields:[{id:'words',label:'Words',def:5000},{id:'wpm',label:'Reading speed (wpm)',def:250,slider:[100,600,10]}],
  compute:v=>{const min=v.words/v.wpm;
   return{main:['Reading time',min<60?num2(min)+' minutes':num2(min/60)+' hours'],rows:[
   ['Speaking time (~150 wpm)',num2(v.words/150)+' minutes']]};}},
 {id:'word-count',cat:'School & Other',emoji:'🔤',name:'Word Counter',desc:'Words, characters, sentences',
  fields:[{id:'text',label:'Paste text',type:'textarea',def:'The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs!'}],
  compute:v=>{const t=String(v.text||'');
   const words=(t.match(/\S+/g)||[]).length,sent=(t.match(/[.!?]+/g)||[]).length;
   return{main:['Words',words.toLocaleString()],rows:[['Characters',t.length.toLocaleString()],
   ['Characters (no spaces)',t.replace(/\s/g,'').length.toLocaleString()],['Sentences',sent],
   ['Reading time',num2(words/250)+' min']]};}},
 {id:'password-strength',cat:'School & Other',emoji:'🔐',name:'Password Strength',desc:'Entropy estimate — stays on your device',
  fields:[{id:'pw',label:'Password to check (never sent anywhere)',type:'text',def:'correct horse battery staple'}],
  compute:v=>{const pw=String(v.pw||'');let pool=0;
   if(/[a-z]/.test(pw))pool+=26;if(/[A-Z]/.test(pw))pool+=26;if(/[0-9]/.test(pw))pool+=10;
   if(/[^A-Za-z0-9 ]/.test(pw))pool+=33;if(/ /.test(pw))pool+=1;
   const bits=pw.length&&pool?pw.length*Math.log2(pool):0;
   const label=bits<40?'Weak':bits<60?'Fair':bits<80?'Strong':'Excellent';
   return{main:['Strength',label],rows:[['Entropy',num2(bits)+' bits'],['Length',pw.length],
   ['Character pool',pool]],note:'Rough estimate only. Length beats complexity; use a password manager.'};}},
 {id:'roman',cat:'School & Other',emoji:'🏛️',name:'Roman Numerals',desc:'Number to Roman numerals (1–3999)',
  fields:[{id:'n',label:'Number',def:2026}],
  compute:v=>{const r=C.roman(v.n);
   return{main:['Roman',r||'out of range'],rows:[['Number',Math.round(v.n)]]};}},
 {id:'binary-hex',cat:'School & Other',emoji:'💻',name:'Binary / Hex Converter',desc:'Decimal, binary, hex, octal',
  fields:[{id:'n',label:'Decimal number',def:255}],
  compute:v=>{const n=Math.round(v.n);
   return{main:['Hex','0x'+n.toString(16).toUpperCase()],rows:[['Binary',n.toString(2)],
   ['Octal',n.toString(8)],['Decimal',n.toLocaleString()]]};}},
 {id:'age-dog',cat:'School & Other',emoji:'🐶',name:'Dog Years',desc:'Dog age in human years (modern estimate)',
  fields:[{id:'age',label:'Dog age (years)',def:5,step:.5,slider:[0.5,20,0.5]}],
  compute:v=>{const human=v.age>0?16*Math.log(v.age)+31:0;
   return{main:['Human-equivalent age',num2(human)+' years'],rows:[['Old 7× rule',num2(v.age*7)+' years']],
   note:'Modern estimate from UC San Diego epigenetic study (16·ln(age)+31), adult dogs.'};}},
);
function num6(n){return isFinite(n)?n.toLocaleString('en-US',{maximumFractionDigits:6}):'—';}
function convRows(val,factors,from){
  const base=val*factors[from];
  const units=Object.keys(factors);
  const other=units.find(u=>u!==from);
  return{main:[num4(val)+' '+from,num4(base/factors[other])+' '+other],
    rows:units.filter(u=>u!==from).map(u=>[u,num4(base/factors[u])])};
}

function numberToWords(n){
  if(n===0)return'zero';
  const ones=['','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
  const tens=['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
  const scales=['','thousand','million','billion','trillion'];
  function chunk(x){let s='';if(x>=100){s+=ones[Math.floor(x/100)]+' hundred ';x%=100;}
    if(x>=20){s+=tens[Math.floor(x/10)]+(x%10?'-'+ones[x%10]:'');}else if(x>0){s+=ones[x];}return s.trim();}
  let parts=[],i=0;
  while(n>0){const c=n%1000;if(c)parts.unshift(chunk(c)+(scales[i]?' '+scales[i]:''));n=Math.floor(n/1000);i++;}
  return parts.join(' ');
}

/* ---------- state ---------- */
const store={
  get favs(){try{return JSON.parse(localStorage.getItem('calcFavs')||'[]')}catch(e){return[]}},
  set favs(v){localStorage.setItem('calcFavs',JSON.stringify(v))},
  get theme(){return localStorage.getItem('calcTheme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')},
  set theme(v){localStorage.setItem('calcTheme',v)}
};
function applyTheme(){document.documentElement.dataset.theme=store.theme;$('#themeBtn').textContent=store.theme==='dark'?'☀️':'🌙';}
$('#themeBtn').addEventListener('click',()=>{store.theme=store.theme==='dark'?'light':'dark';applyTheme();});
applyTheme();

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cats=['All','Favorites',...new Set(CALCS.map(c=>c.cat))];

/* ---------- home ---------- */
function renderHome(){
  document.title='Calculators Hub — free interactive calculators';
  $('#app').innerHTML=`
   <section class="hero"><h1>Every calculator you need</h1>
   <p>${CALCS.length} free interactive calculators — money, math, trade &amp; home, health, converters. Live results as you type, on phone or computer.</p></section>
   <div class="searchwrap"><span class="mag" aria-hidden="true">🔍</span>
     <input id="search" type="search" placeholder="Search calculators… (mortgage, bmi, ohm)" aria-label="Search calculators" autocomplete="off"></div>
   <div class="chips" role="group" aria-label="Categories">
     ${cats.map((c,i)=>`<button class="chip" data-cat="${esc(c)}" aria-pressed="${i===0}">${esc(c)}</button>`).join('')}
   </div>
   <div id="results"></div>`;
  let cat='All', q='';
  const draw=()=>{
    const favs=store.favs;
    const list=CALCS.filter(c=>{
      if(cat==='Favorites'&&!favs.includes(c.id))return false;
      if(cat!=='All'&&cat!=='Favorites'&&c.cat!==cat)return false;
      const hay=(c.name+' '+c.desc+' '+c.cat).toLowerCase();
      return q.split(/\s+/).every(w=>hay.includes(w));
    });
    if(!list.length){$('#results').innerHTML='<p class="empty">No calculators match. Try another search.</p>';return;}
    const byCat={};list.forEach(c=>{(byCat[c.cat]=byCat[c.cat]||[]).push(c);});
    $('#results').innerHTML=Object.keys(byCat).map(k=>`
      <h2 class="cat-title">${esc(k)}</h2><div class="grid">
      ${byCat[k].map(c=>`<a class="card" href="#/calc/${c.id}">
        <button class="fav-btn ${favs.includes(c.id)?'on':''}" data-fav="${c.id}" type="button"
          aria-label="Favorite ${esc(c.name)}" aria-pressed="${favs.includes(c.id)}">${favs.includes(c.id)?'★':'☆'}</button>
        <span class="emoji" aria-hidden="true">${c.emoji}</span><h3>${esc(c.name)}</h3><p>${esc(c.desc)}</p></a>`).join('')}
      </div>`).join('');
    document.querySelectorAll('[data-fav]').forEach(b=>b.addEventListener('click',e=>{
      e.preventDefault();e.stopPropagation();
      const f=store.favs, id=b.dataset.fav;
      store.favs=f.includes(id)?f.filter(x=>x!==id):[...f,id]; draw();
    }));
  };
  $('#search').addEventListener('input',e=>{q=e.target.value.trim().toLowerCase();draw();});
  document.querySelectorAll('.chip').forEach(ch=>ch.addEventListener('click',()=>{
    cat=ch.dataset.cat;
    document.querySelectorAll('.chip').forEach(x=>x.setAttribute('aria-pressed',x===ch));
    draw();
  }));
  draw();
}

/* ---------- calculator page ---------- */
function fieldHtml(f){
  const id='f_'+f.id;
  if(f.type==='select')return`<div class="field"><label for="${id}">${esc(f.label)}</label>
    <select id="${id}" data-field="${f.id}">${f.options.map(o=>`<option value="${esc(o[0])}"${String(o[0])===String(f.def)?' selected':''}>${esc(o[1])}</option>`).join('')}</select></div>`;
  if(f.type==='date')return`<div class="field"><label for="${id}">${esc(f.label)}</label>
    <input id="${id}" data-field="${f.id}" type="date" value="${esc(f.def)}"></div>`;
  if(f.type==='textarea')return`<div class="field"><label for="${id}">${esc(f.label)}</label>
    <textarea id="${id}" data-field="${f.id}" rows="4" style="width:100%;padding:13px 14px;font-size:1rem;border:1.5px solid var(--border);border-radius:12px;background:var(--bg);color:var(--text)">${esc(f.def)}</textarea></div>`;
  if(f.type==='text')return`<div class="field"><label for="${id}">${esc(f.label)}</label>
    <input id="${id}" data-field="${f.id}" type="text" value="${esc(f.def)}" autocomplete="off"></div>`;
  return`<div class="field"><label for="${id}">${esc(f.label)}${f.hint?` <span class="hint">(${esc(f.hint)})</span>`:''}</label>
    <input id="${id}" data-field="${f.id}" type="number" inputmode="decimal" value="${f.def}" step="${f.step||'any'}">
    ${f.slider?`<input type="range" data-slider="${f.id}" min="${f.slider[0]}" max="${f.slider[1]}" step="${f.slider[2]}" value="${f.def}" aria-label="${esc(f.label)} slider">`:''}
  </div>`;
}
function renderCalc(calc){
  document.title=calc.name+' — Calculators Hub';
  $('#app').innerHTML=`
   <a class="back" href="#/">← All calculators</a>
   <div class="calc-head"><span class="emoji" aria-hidden="true">${calc.emoji}</span>
     <div><h1>${esc(calc.name)}</h1><p>${esc(calc.desc)}</p></div></div>
   <div class="calc-layout">
     <section class="panel" aria-label="Inputs"><form id="calcForm">${calc.custom?'':calc.fields.map(fieldHtml).join('')}
       <div class="btn-row"><button class="btn btn-ghost" type="button" id="resetBtn">Reset</button></div></form>
       <div id="customInputs"></div></section>
     <section class="panel" aria-label="Results" aria-live="polite"><div id="results"></div>
       <div class="btn-row"><button class="btn btn-primary" type="button" id="copyBtn">Copy result</button></div>
     </section>
   </div>`;
  let lastText='';
  const show=res=>{
    lastText=res.main[0]+': '+res.main[1]+'\n'+(res.rows||[]).map(r=>r[0]+': '+r[1]).join('\n');
    $('#results').innerHTML=`<div class="result-main"><div class="label">${esc(res.main[0])}</div>
      <div class="value">${esc(res.main[1])}</div></div>
      ${res.rows&&res.rows.length?`<div class="rows">${res.rows.map(r=>`<div class="row"><span class="k">${esc(r[0])}</span><span class="v">${esc(r[1])}</span></div>`).join('')}</div>`:''}
      ${res.note?`<p class="note">${esc(res.note)}</p>`:''}`;
  };
  $('#copyBtn').addEventListener('click',async e=>{
    try{await navigator.clipboard.writeText(lastText);e.target.textContent='Copied ✓';}
    catch(err){e.target.textContent='Copy failed';}
    setTimeout(()=>e.target.textContent='Copy result',1600);
  });
  if(calc.custom==='scientific')return mountScientific(show);
  if(calc.custom==='gpa')return mountGpa(show);
  if(calc.custom==='converter')return mountConverter(show);
  if(calc.custom==='resistor')return mountResistor(show);
  const values=()=>{const v={};calc.fields.forEach(f=>{
    const el=document.querySelector(`[data-field="${f.id}"]`);
    v[f.id]=['select','date','textarea','text'].includes(f.type)?el.value:parseFloat(el.value)||0;});return v;};
  const update=()=>show(calc.compute(values()));
  calc.fields.forEach(f=>{
    const el=document.querySelector(`[data-field="${f.id}"]`);
    el.addEventListener('input',()=>{const s=document.querySelector(`[data-slider="${f.id}"]`);
      if(s&&isFinite(parseFloat(el.value)))s.value=el.value;update();});
    const s=document.querySelector(`[data-slider="${f.id}"]`);
    if(s)s.addEventListener('input',()=>{el.value=s.value;update();});
  });
  $('#resetBtn').addEventListener('click',()=>{calc.fields.forEach(f=>{
    const el=document.querySelector(`[data-field="${f.id}"]`);el.value=f.def;
    const s=document.querySelector(`[data-slider="${f.id}"]`);if(s)s.value=f.def;});update();});
  update();
}

/* ---------- custom calculators ---------- */
function mountScientific(show){
  $('#customInputs').innerHTML=`
   <input class="sci-display" id="sciDisp" value="" aria-label="Expression" placeholder="0">
   <div class="sci-grid">${['C','(',')','⌫','÷','7','8','9','×','√','4','5','6','−','x²','1','2','3','+','xʸ',
     '0','.','π','e','=','sin','cos','tan','ln','log'].map(k=>
     `<button type="button" data-k="${k}" class="${'÷×−+='.includes(k)?'op':''}">${k}</button>`).join('')}</div>
   <p class="note">Trig uses degrees. You can also type an expression and press Enter.</p>`;
  const disp=$('#sciDisp');
  const evaluate=()=>{
    let expr=disp.value.replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-')
      .replace(/π/g,'PI').replace(/√\(/g,'sqrt(').replace(/x²/g,'^2').replace(/\^/g,'**');
    if(!/^[0-9+\-*/().,%\sA-Za-z]*$/.test(expr))throw new Error('bad chars');
    const fns={sin:x=>Math.sin(x*Math.PI/180),cos:x=>Math.cos(x*Math.PI/180),tan:x=>Math.tan(x*Math.PI/180),
      ln:Math.log,log:Math.log10,sqrt:Math.sqrt,PI:Math.PI,e:Math.E};
    const val=Function(...Object.keys(fns),'"use strict";return('+expr+')')(...Object.values(fns));
    if(typeof val!=='number'||!isFinite(val))throw new Error('not a number');
    return val;
  };
  const run=()=>{try{const v=evaluate();show({main:['Result',num4(v)],rows:[['Expression',disp.value]]});}
    catch(e){show({main:['Result','Error'],rows:[['Note','Check the expression.']]});}};
  document.querySelectorAll('.sci-grid button').forEach(b=>b.addEventListener('click',()=>{
    const k=b.dataset.k;
    if(k==='C')disp.value='';
    else if(k==='⌫')disp.value=disp.value.slice(0,-1);
    else if(k==='='){run();return;}
    else if(k==='x²')disp.value+='^2';
    else if(k==='xʸ')disp.value+='^';
    else if(k==='√')disp.value+='√(';
    else if(['sin','cos','tan','ln','log'].includes(k))disp.value+=k+'(';
    else disp.value+=k;
    disp.focus();
  }));
  disp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();run();}});
  show({main:['Result','0'],rows:[]});
}
function mountGpa(show){
  const grades=[['A',4],['A−',3.7],['B+',3.3],['B',3],['B−',2.7],['C+',2.3],['C',2],['C−',1.7],['D+',1.3],['D',1],['F',0]];
  let rows=[{credits:3,points:4},{credits:3,points:3},{credits:4,points:3.7},{credits:3,points:3.3}];
  const draw=()=>{
    $('#customInputs').innerHTML=rows.map((r,i)=>`<div class="field"><label>Course ${i+1}</label>
      <div style="display:flex;gap:8px">
      <input type="number" data-cr="${i}" value="${r.credits}" min="0" step="0.5" aria-label="Credits course ${i+1}" style="flex:1;padding:12px;border:1.5px solid var(--border);border-radius:12px;background:var(--bg);color:var(--text)">
      <select data-gr="${i}" aria-label="Grade course ${i+1}" style="flex:1;padding:12px;border:1.5px solid var(--border);border-radius:12px;background:var(--bg);color:var(--text)">
      ${grades.map(g=>`<option value="${g[1]}"${g[1]===r.points?' selected':''}>${g[0]} (${g[1]})</option>`).join('')}</select>
      <button type="button" class="btn btn-ghost" data-del="${i}" aria-label="Remove course ${i+1}">✕</button></div></div>`).join('')
      +'<div class="btn-row"><button type="button" class="btn btn-ghost" id="addCourse">+ Add course</button></div>';
    const upd=()=>{const r=C.gpa(rows);show({main:['GPA',num2(r.gpa)],rows:[['Total credits',r.credits],
      ['Standing',r.gpa>=3.5?"Dean's list range":r.gpa>=3?'Good standing':r.gpa>=2?'Satisfactory':'At risk']]});};
    document.querySelectorAll('[data-cr]').forEach(el=>el.addEventListener('input',()=>{rows[+el.dataset.cr].credits=parseFloat(el.value)||0;upd();}));
    document.querySelectorAll('[data-gr]').forEach(el=>el.addEventListener('change',()=>{rows[+el.dataset.gr].points=parseFloat(el.value);upd();}));
    document.querySelectorAll('[data-del]').forEach(el=>el.addEventListener('click',()=>{rows.splice(+el.dataset.del,1);draw();}));
    $('#addCourse').addEventListener('click',()=>{rows.push({credits:3,points:3});draw();});
    upd();
  };
  draw();
}
function mountConverter(show){
  const groups={length:['Length',['mm','cm','m','km','in','ft','yd','mi']],
    weight:['Weight',['g','kg','lb','oz','ton','tonne']],
    volume:['Volume',['ml','L','gal','qt','cup','floz']],
    area:['Area',['m2','ft2','acre','ha']],
    speed:['Speed',['mps','kmh','mph','knot']],
    temperature:['Temperature',['C','F','K']]};
  const labels={m2:'m²',ft2:'ft²',mps:'m/s',kmh:'km/h',mph:'mph',floz:'fl oz',C:'°C',F:'°F',K:'K'};
  let cat='length';
  const draw=()=>{
    const units=groups[cat][1];
    $('#customInputs').innerHTML=`
     <div class="field"><label for="cvCat">Category</label><select id="cvCat">
       ${Object.keys(groups).map(k=>`<option value="${k}"${k===cat?' selected':''}>${groups[k][0]}</option>`).join('')}</select></div>
     <div class="field"><label for="cvVal">Value</label><input id="cvVal" type="number" inputmode="decimal" value="1" step="any"></div>
     <div class="field"><label for="cvFrom">From</label><select id="cvFrom">
       ${units.map(u=>`<option value="${u}">${labels[u]||u}</option>`).join('')}</select></div>
     <div class="field"><label for="cvTo">To</label><select id="cvTo">
       ${units.map((u,i)=>`<option value="${u}"${i===1?' selected':''}>${labels[u]||u}</option>`).join('')}</select></div>
     <div class="btn-row"><button type="button" class="btn btn-ghost" id="cvSwap">⇄ Swap</button></div>`;
    const upd=()=>{const v=parseFloat($('#cvVal').value)||0,from=$('#cvFrom').value,to=$('#cvTo').value;
      const r=C.convert(v,cat,from,to);
      show({main:[num4(v)+' '+(labels[from]||from),num4(r)+' '+(labels[to]||to)],
        rows:units.filter(u=>u!==from).map(u=>[labels[u]||u,num4(C.convert(v,cat,from,u))])});};
    $('#cvCat').addEventListener('change',e=>{cat=e.target.value;draw();});
    ['cvVal','cvFrom','cvTo'].forEach(id=>$('#'+id).addEventListener('input',upd));
    $('#cvSwap').addEventListener('click',()=>{const f=$('#cvFrom').value;$('#cvFrom').value=$('#cvTo').value;$('#cvTo').value=f;upd();});
    upd();
  };
  draw();
}

function mountResistor(show){
  const colors=[['Black',0],['Brown',1],['Red',2],['Orange',3],['Yellow',4],['Green',5],['Blue',6],['Violet',7],['Gray',8],['White',9]];
  const mults=[['Black ×1',1],['Brown ×10',10],['Red ×100',100],['Orange ×1k',1000],['Yellow ×10k',10000],['Green ×100k',100000],['Blue ×1M',1000000],['Gold ×0.1',0.1],['Silver ×0.01',0.01]];
  const tols=[['Gold ±5%',5],['Silver ±10%',10],['Brown ±1%',1],['Red ±2%',2],['None ±20%',20]];
  const sel=(id,label,opts,def)=>`<div class="field"><label for="${id}">${label}</label><select id="${id}">${
    opts.map(o=>`<option value="${o[1]}"${o[1]===def?' selected':''}>${o[0]}</option>`).join('')}</select></div>`;
  $('#customInputs').innerHTML=sel('rB1','Band 1 (first digit)',colors,1)+sel('rB2','Band 2 (second digit)',colors,0)
    +sel('rMult','Band 3 (multiplier)',mults,100)+sel('rTol','Band 4 (tolerance)',tols,5);
  const fmt=ohms=>ohms>=1e6?num2(ohms/1e6)+' MΩ':ohms>=1000?num2(ohms/1000)+' kΩ':num2(ohms)+' Ω';
  const upd=()=>{const val=(+$('#rB1').value*10+ +$('#rB2').value)*parseFloat($('#rMult').value);
    const tol=parseFloat($('#rTol').value);
    show({main:['Resistance',fmt(val)],rows:[['Tolerance','±'+tol+'%'],
      ['Range',fmt(val*(1-tol/100))+' – '+fmt(val*(1+tol/100))]]});};
  ['rB1','rB2','rMult','rTol'].forEach(id=>$('#'+id).addEventListener('change',upd));
  upd();
}

/* ---------- router ---------- */
function route(){
  const m=location.hash.match(/^#\/calc\/([\w-]+)/);
  if(m){const calc=CALCS.find(c=>c.id===m[1]);if(calc){renderCalc(calc);window.scrollTo(0,0);return;}}
  renderHome();window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);
route();
