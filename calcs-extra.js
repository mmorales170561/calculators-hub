'use strict';
/* Extra calculator definitions — loaded after app.js (CALCS, C, money, num2, num4, pct exist). */
const xDiv=(a,b)=>b?a/b:0;
const xGcd=(a,b)=>{a=Math.abs(Math.round(a));b=Math.abs(Math.round(b));while(b){const t=a%b;a=b;b=t;}return a||1;};
const xClamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
const xDate=s=>{const d=new Date(String(s)+'T12:00:00');return isNaN(d)?new Date():d;};
const xFmtD=d=>d.toLocaleDateString((window.I18N&&I18N.lang==='es')?'es-MX':'en-US',{weekday:'short',year:'numeric',month:'short',day:'numeric'});
const xAddD=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+Math.round(n));return x;};
const xErf=x=>{const s=x<0?-1:1;x=Math.abs(x);const t=1/(1+0.3275911*x);const y=1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-0.284496736)*t+0.254829592)*t*Math.exp(-x*x);return s*y;};
const xNormCdf=z=>0.5*(1+xErf(z/Math.SQRT2));
const xPmt=(p,annualPct,months)=>{const r=annualPct/100/12;return r>0?p*r/(1-Math.pow(1+r,-months)):(months>0?p/months:0);};
const xFvSeries=(p,monthly,annualPct,years)=>{const r=annualPct/100/12,n=Math.round(years*12);const fvP=p*Math.pow(1+r,n);const fvM=r>0?monthly*((Math.pow(1+r,n)-1)/r):monthly*n;return fvP+fvM;};
const xFin='Estimate only — not financial advice. Verify rates, taxes and fees before deciding.';
const xMed='Estimate only — not medical advice. Talk to a qualified professional for personal guidance.';
CALCS.push(
/* ---------- Money ---------- */
{id:'401k-calculator',cat:'Money',emoji:'🏦',name:'401(k) Calculator',desc:'Balance at retirement with employer match',fields:[
 {id:'bal',label:'Current balance ($)',def:50000,slider:[0,1000000,1000]},{id:'salary',label:'Annual salary ($)',def:80000,slider:[0,500000,1000]},
 {id:'contrib',label:'Your contribution (% of salary)',def:10,step:0.5,slider:[0,50,0.5]},{id:'match',label:'Employer match (% of salary)',def:4,step:0.5,slider:[0,20,0.5]},
 {id:'ret',label:'Annual return (%)',def:7,step:0.25,slider:[0,15,0.25]},{id:'years',label:'Years until retirement',def:30,slider:[1,50,1]}],
 compute:v=>{const yr=v.salary*(v.contrib+v.match)/100;const fv=xFvSeries(v.bal,yr/12,v.ret,v.years);const put=v.bal+yr*v.years;
  return{main:['Balance at retirement',money(fv)],rows:[['You + employer put in / year',money(yr)],['Employer match / year',money(v.salary*v.match/100)],['Total contributions',money(put)],['Investment growth',money(fv-put)]],note:xFin};}},
{id:'ira-calculator',cat:'Money',emoji:'🌱',name:'IRA Calculator',desc:'Traditional / Roth IRA growth projection',fields:[
 {id:'bal',label:'Current balance ($)',def:20000,slider:[0,500000,500]},{id:'annual',label:'Annual contribution ($)',def:7000,slider:[0,20000,100]},
 {id:'ret',label:'Annual return (%)',def:7,step:0.25,slider:[0,15,0.25]},{id:'years',label:'Years',def:30,slider:[1,50,1]},
 {id:'tax',label:'Tax rate at withdrawal (%)',def:22,slider:[0,40,1]}],
 compute:v=>{const fv=xFvSeries(v.bal,v.annual/12,v.ret,v.years);const put=v.bal+v.annual*v.years;
  return{main:['Future value',money(fv)],rows:[['Total contributions',money(put)],['Growth',money(fv-put)],['After tax if Traditional (est.)',money(fv*(1-v.tax/100))],['After tax if Roth (qualified)',money(fv)]],note:xFin+' Contribution limits and eligibility rules apply.'};}},
{id:'cd-calculator',cat:'Money',emoji:'💿',name:'CD Calculator',desc:'Certificate of deposit maturity value',fields:[
 {id:'p',label:'Deposit ($)',def:10000,slider:[100,500000,100]},{id:'apy',label:'APY (%)',def:4.5,step:0.05,slider:[0,15,0.05]},
 {id:'months',label:'Term (months)',def:12,slider:[1,120,1]}],
 compute:v=>{const fv=v.p*Math.pow(1+v.apy/100,v.months/12);
  return{main:['Value at maturity',money(fv)],rows:[['Interest earned',money(fv-v.p)],['Effective monthly gain (avg)',money(xDiv(fv-v.p,v.months))]],note:xFin+' Early-withdrawal penalties may apply.'};}},
{id:'bond-yield',cat:'Money',emoji:'📜',name:'Bond Yield Calculator',desc:'Current yield and yield to maturity (approx)',fields:[
 {id:'face',label:'Face value ($)',def:1000,slider:[100,100000,100]},{id:'price',label:'Price paid ($)',def:950,slider:[10,100000,10]},
 {id:'coupon',label:'Coupon rate (% / year)',def:5,step:0.1,slider:[0,20,0.1]},{id:'years',label:'Years to maturity',def:10,slider:[1,40,1]}],
 compute:v=>{const annual=v.face*v.coupon/100;const cur=xDiv(annual,v.price)*100;
  const ytm=xDiv(annual+xDiv(v.face-v.price,v.years),(v.face+v.price)/2)*100;
  return{main:['Yield to maturity (approx)',pct(ytm)],rows:[['Annual coupon income',money(annual)],['Current yield',pct(cur)],['Gain/loss at maturity',money(v.face-v.price)]],note:xFin};}},
{id:'amortization-summary',cat:'Money',emoji:'🗓️',name:'Amortization Summary',desc:'Loan balance after k payments',fields:[
 {id:'p',label:'Loan amount ($)',def:250000,slider:[1000,2000000,1000]},{id:'rate',label:'Interest rate (% / year)',def:6.5,step:0.125,slider:[0,20,0.125]},
 {id:'years',label:'Term (years)',def:30,slider:[1,40,1]},{id:'paid',label:'Payments already made',def:60,slider:[0,480,1]}],
 compute:v=>{const n=Math.round(v.years*12),k=xClamp(Math.round(v.paid),0,n),r=v.rate/100/12,pay=xPmt(v.p,v.rate,n);
  const bal=r>0?v.p*Math.pow(1+r,k)-pay*(Math.pow(1+r,k)-1)/r:Math.max(0,v.p-pay*k);
  const interestPaid=pay*k-(v.p-bal);
  return{main:['Balance remaining',money(Math.max(0,bal))],rows:[['Monthly payment',money(pay)],['Principal paid so far',money(v.p-Math.max(0,bal))],['Interest paid so far',money(interestPaid)],['Payments left',String(n-k)],['Total interest over full term',money(pay*n-v.p)]],note:xFin};}},
{id:'debt-snowball',cat:'Money',emoji:'⛄',name:'Debt Snowball (2 Debts)',desc:'Pay smallest first, roll payment into next',fields:[
 {id:'b1',label:'Debt 1 balance ($)',def:1500,slider:[0,100000,50]},{id:'r1',label:'Debt 1 APR (%)',def:22,step:0.5,slider:[0,40,0.5]},{id:'m1',label:'Debt 1 minimum ($/mo)',def:45,slider:[0,2000,5]},
 {id:'b2',label:'Debt 2 balance ($)',def:6000,slider:[0,200000,50]},{id:'r2',label:'Debt 2 APR (%)',def:12,step:0.5,slider:[0,40,0.5]},{id:'m2',label:'Debt 2 minimum ($/mo)',def:130,slider:[0,3000,5]},
 {id:'extra',label:'Extra per month ($)',def:200,slider:[0,5000,10]}],
 compute:v=>{let a=v.b1,b=v.b2,months=0,interest=0,firstDone=0;const budget=v.m1+v.m2+v.extra;
  const smallFirst=v.b1<=v.b2;
  while((a>0.005||b>0.005)&&months<1200){months++;const ia=a*v.r1/1200,ib=b*v.r2/1200;interest+=ia+ib;a+=ia;b+=ib;
   let payA=Math.min(a,v.m1),payB=Math.min(b,v.m2);let left=budget-payA-payB;
   if(smallFirst){const x=Math.min(Math.max(0,a-payA),left);payA+=x;left-=x;payB+=Math.min(Math.max(0,b-payB),left);}
   else{const x=Math.min(Math.max(0,b-payB),left);payB+=x;left-=x;payA+=Math.min(Math.max(0,a-payA),left);}
   a-=payA;b-=payB;if(!firstDone&&((smallFirst&&a<=0.005)||(!smallFirst&&b<=0.005)))firstDone=months;
   if(payA+payB<=ia+ib&&a>0&&b>0){months=1200;break;}}
  const stuck=months>=1200&&(a>0.005||b>0.005);
  return{main:['Debt-free in',stuck?'over 100 years — raise payments':Math.floor(months/12)+' yr '+(months%12)+' mo'],
   rows:[['Attack first',(smallFirst?'Debt 1':'Debt 2')+' (smaller balance)'],['First debt gone in',firstDone?firstDone+' months':'—'],['Total monthly budget',money(budget)],['Total interest paid',money(interest)]],note:xFin};}},
{id:'net-worth',cat:'Money',emoji:'⚖️',name:'Net Worth Calculator',desc:'Assets minus debts',fields:[
 {id:'cash',label:'Cash & bank accounts ($)',def:15000},{id:'invest',label:'Investments & retirement ($)',def:60000},
 {id:'home',label:'Home / property value ($)',def:350000},{id:'other',label:'Other assets ($)',def:20000},
 {id:'mort',label:'Mortgage owed ($)',def:280000},{id:'debts',label:'Other debts ($)',def:12000}],
 compute:v=>{const assets=v.cash+v.invest+v.home+v.other,debts=v.mort+v.debts,nw=assets-debts;
  return{main:['Net worth',money(nw)],rows:[['Total assets',money(assets)],['Total debts',money(debts)],['Debt-to-asset ratio',pct(xDiv(debts,assets)*100)],['Liquid net worth (cash+invest−other debts)',money(v.cash+v.invest-v.debts)]],note:xFin};}},
{id:'commission-calculator',cat:'Money',emoji:'🤝',name:'Commission Calculator',desc:'Sales commission with optional tiers',fields:[
 {id:'sales',label:'Sales amount ($)',def:50000,slider:[0,1000000,500]},{id:'rate',label:'Commission rate (%)',def:8,step:0.5,slider:[0,50,0.5]},
 {id:'base',label:'Base pay for period ($)',def:2000,slider:[0,50000,100]}],
 compute:v=>{const c=v.sales*v.rate/100;return{main:['Commission',money(c)],rows:[['Total pay (base + commission)',money(c+v.base)],['Commission per $1,000 sold',money(v.rate*10)]],note:xFin};}},
{id:'depreciation-straight-line',cat:'Money',emoji:'📉',name:'Depreciation (Straight Line)',desc:'Annual depreciation and book value',fields:[
 {id:'cost',label:'Asset cost ($)',def:30000},{id:'salvage',label:'Salvage value ($)',def:3000},
 {id:'life',label:'Useful life (years)',def:7,slider:[1,50,1]},{id:'age',label:'Years in service so far',def:3,slider:[0,50,1]}],
 compute:v=>{const annual=xDiv(v.cost-v.salvage,v.life);const book=Math.max(v.salvage,v.cost-annual*Math.min(v.age,v.life));
  return{main:['Depreciation per year',money(annual)],rows:[['Book value now',money(book)],['Accumulated depreciation',money(v.cost-book)],['Depreciation per month',money(annual/12)]],note:xFin+' Tax rules vary by asset class.'};}},
{id:'salary-to-hourly',cat:'Money',emoji:'⏰',name:'Salary to Hourly',desc:'Convert annual salary to an hourly rate',fields:[
 {id:'salary',label:'Annual salary ($)',def:75000,slider:[10000,500000,1000]},{id:'hrs',label:'Hours per week',def:40,slider:[1,80,1]},
 {id:'wks',label:'Paid weeks per year',def:52,slider:[1,52,1]}],
 compute:v=>{const totalHrs=v.hrs*v.wks;const hr=xDiv(v.salary,totalHrs);
  return{main:['Hourly rate',money(hr)],rows:[['Per week',money(xDiv(v.salary,v.wks))],['Per day (8 hr day)',money(hr*8)],['Per month',money(v.salary/12)],['Paid hours per year',num2(totalHrs)]],note:xFin};}},
{id:'budget-50-30-20',cat:'Money',emoji:'🥧',name:'Budget 50/30/20',desc:'Needs / wants / savings split of take-home pay',fields:[
 {id:'income',label:'Monthly take-home pay ($)',def:5200,slider:[500,30000,100]}],
 compute:v=>({main:['Savings & debt payoff (20%)',money(v.income*0.2)],rows:[['Needs — rent, bills, groceries (50%)',money(v.income*0.5)],['Wants — fun, dining out (30%)',money(v.income*0.3)],['Per year saved at 20%',money(v.income*0.2*12)]],note:xFin})},
{id:'emergency-fund',cat:'Money',emoji:'🛟',name:'Emergency Fund',desc:'How much to set aside, and how long it takes',fields:[
 {id:'exp',label:'Monthly essential expenses ($)',def:3500,slider:[500,20000,50]},{id:'months',label:'Months of cover',def:6,slider:[1,24,1]},
 {id:'saved',label:'Already saved ($)',def:4000,slider:[0,100000,100]},{id:'save',label:'Saving per month ($)',def:400,slider:[0,5000,25]}],
 compute:v=>{const target=v.exp*v.months,left=Math.max(0,target-v.saved);
  return{main:['Target fund',money(target)],rows:[['Still to save',money(left)],['Months to reach target',v.save>0?num2(left/v.save):'—'],['Cover you have now',num2(xDiv(v.saved,v.exp))+' months']],note:xFin};}},
{id:'student-loan',cat:'Money',emoji:'🎓',name:'Student Loan Calculator',desc:'Standard repayment payment and total cost',fields:[
 {id:'bal',label:'Loan balance ($)',def:35000,slider:[1000,300000,500]},{id:'rate',label:'Interest rate (% / year)',def:5.5,step:0.1,slider:[0,15,0.1]},
 {id:'years',label:'Repayment term (years)',def:10,slider:[1,30,1]}],
 compute:v=>{const n=Math.round(v.years*12),pay=xPmt(v.bal,v.rate,n);
  return{main:['Monthly payment',money(pay)],rows:[['Total paid',money(pay*n)],['Total interest',money(pay*n-v.bal)],['Interest as % of balance',pct(xDiv(pay*n-v.bal,v.bal)*100)]],note:xFin+' Income-driven plans differ.'};}},
{id:'lease-vs-buy-car',cat:'Money',emoji:'🚗',name:'Lease vs Buy a Car',desc:'Compare total cost over the same years',fields:[
 {id:'price',label:'Car price ($)',def:35000,slider:[5000,150000,500]},{id:'down',label:'Down payment if buying ($)',def:5000,slider:[0,50000,500]},
 {id:'rate',label:'Loan rate (% / year)',def:7,step:0.25,slider:[0,20,0.25]},{id:'years',label:'Years you keep it',def:5,slider:[1,15,1]},
 {id:'lease',label:'Lease payment ($/mo)',def:420,slider:[50,3000,10]},{id:'leaseDown',label:'Due at lease signing ($)',def:3000,slider:[0,20000,100]},
 {id:'resale',label:'Car value after those years ($)',def:16000,slider:[0,100000,500]}],
 compute:v=>{const n=Math.round(v.years*12),pay=xPmt(Math.max(0,v.price-v.down),v.rate,n);
  const buyCost=v.down+pay*n-v.resale,leaseCost=v.leaseDown+v.lease*n;
  return{main:['Cheaper over '+v.years+' years',buyCost<=leaseCost?'Buying':'Leasing'],
   rows:[['Net cost of buying (after resale)',money(buyCost)],['Total cost of leasing',money(leaseCost)],['Difference',money(Math.abs(buyCost-leaseCost))],['Loan payment if buying',money(pay)+'/mo']],note:xFin+' Excludes insurance, maintenance, mileage fees.'};}},
{id:'crypto-profit',cat:'Money',emoji:'🪙',name:'Crypto Profit Calculator',desc:'Profit/loss including fees',fields:[
 {id:'buy',label:'Buy price per coin ($)',def:60000,step:0.01},{id:'sell',label:'Sell price per coin ($)',def:75000,step:0.01},
 {id:'qty',label:'Quantity (coins)',def:0.25,step:0.0001},{id:'fee',label:'Total fees ($)',def:25,step:0.01}],
 compute:v=>{const cost=v.buy*v.qty,proceeds=v.sell*v.qty-v.fee,profit=proceeds-cost;
  return{main:['Profit / loss',money(profit)],rows:[['Total invested',money(cost)],['You receive after fees',money(proceeds)],['Return',pct(xDiv(profit,cost)*100)],['Break-even sell price',money(xDiv(cost+v.fee,v.qty))]],note:xFin+' Crypto is volatile; taxes may apply.'};}},
{id:'stock-average-cost',cat:'Money',emoji:'🧮',name:'Stock Average Cost',desc:'Average cost after buying more shares',fields:[
 {id:'s1',label:'Shares owned',def:100,slider:[0,100000,1]},{id:'p1',label:'Average price paid ($)',def:42,step:0.01},
 {id:'s2',label:'New shares buying',def:50,slider:[0,100000,1]},{id:'p2',label:'New price ($)',def:35,step:0.01}],
 compute:v=>{const total=v.s1+v.s2,cost=v.s1*v.p1+v.s2*v.p2,avg=xDiv(cost,total);
  return{main:['New average cost',money(avg)],rows:[['Total shares',num2(total)],['Total invested',money(cost)],['Change vs old average',pct(xDiv(avg-v.p1,v.p1)*100)]],note:xFin};}},
{id:'dividend-yield',cat:'Money',emoji:'💸',name:'Dividend Yield',desc:'Yield and annual dividend income',fields:[
 {id:'price',label:'Share price ($)',def:120,step:0.01},{id:'div',label:'Annual dividend per share ($)',def:3.6,step:0.01},
 {id:'shares',label:'Shares owned',def:200,slider:[0,100000,1]}],
 compute:v=>{const y=xDiv(v.div,v.price)*100;
  return{main:['Dividend yield',pct(y)],rows:[['Annual dividend income',money(v.div*v.shares)],['Quarterly income (if paid quarterly)',money(v.div*v.shares/4)],['Position value',money(v.price*v.shares)]],note:xFin+' Dividends are not guaranteed.'};}},
{id:'interest-only-loan',cat:'Money',emoji:'🏗️',name:'Interest-Only Loan',desc:'Payment during the interest-only period',fields:[
 {id:'p',label:'Loan amount ($)',def:300000,slider:[10000,2000000,1000]},{id:'rate',label:'Interest rate (% / year)',def:6,step:0.125,slider:[0,20,0.125]},
 {id:'ioYears',label:'Interest-only years',def:5,slider:[1,15,1]},{id:'totalYears',label:'Total loan term (years)',def:30,slider:[5,40,1]}],
 compute:v=>{const io=v.p*v.rate/1200;const remain=Math.max(1,Math.round((v.totalYears-v.ioYears)*12));const after=xPmt(v.p,v.rate,remain);
  return{main:['Interest-only payment',money(io)+'/mo'],rows:[['Payment after IO period',money(after)+'/mo'],['Interest paid during IO period',money(io*v.ioYears*12)],['Balance still owed at end of IO',money(v.p)]],note:xFin};}},
/* ---------- Math ---------- */
{id:'matrix-2x2',cat:'Math',emoji:'🔲',name:'Matrix 2×2 Calculator',desc:'Determinant, inverse and transpose',fields:[
 {id:'a',label:'a (top-left)',def:4,step:0.5},{id:'b',label:'b (top-right)',def:7,step:0.5},
 {id:'c',label:'c (bottom-left)',def:2,step:0.5},{id:'d',label:'d (bottom-right)',def:6,step:0.5}],
 compute:v=>{const det=v.a*v.d-v.b*v.c;const inv=det!==0?`[${num4(v.d/det)}, ${num4(-v.b/det)}; ${num4(-v.c/det)}, ${num4(v.a/det)}]`:'none (determinant is 0)';
  return{main:['Determinant',num4(det)],rows:[['Inverse',inv],['Transpose',`[${num4(v.a)}, ${num4(v.c)}; ${num4(v.b)}, ${num4(v.d)}]`],['Trace (a+d)',num4(v.a+v.d)]]};}},
{id:'z-score',cat:'Math',emoji:'📊',name:'Z-Score Calculator',desc:'Standard score and percentile',fields:[
 {id:'x',label:'Value (x)',def:85,step:0.1},{id:'mean',label:'Mean (μ)',def:70,step:0.1},{id:'sd',label:'Standard deviation (σ)',def:10,step:0.1}],
 compute:v=>{const z=xDiv(v.x-v.mean,v.sd);return{main:['Z-score',num4(z)],rows:[['Percentile (below x)',pct(xNormCdf(z)*100)],['Above x',pct((1-xNormCdf(z))*100)],['Distance from mean',num2(Math.abs(v.x-v.mean))+' ('+num2(Math.abs(z))+' σ)']]};}},
{id:'normal-probability',cat:'Math',emoji:'🔔',name:'Normal Probability',desc:'P(a < X < b) for a normal distribution',fields:[
 {id:'a',label:'Lower bound (a)',def:60,step:0.1},{id:'b',label:'Upper bound (b)',def:90,step:0.1},
 {id:'mean',label:'Mean (μ)',def:75,step:0.1},{id:'sd',label:'Standard deviation (σ)',def:10,step:0.1}],
 compute:v=>{const sd=Math.abs(v.sd)||1;const p=xNormCdf((v.b-v.mean)/sd)-xNormCdf((v.a-v.mean)/sd);
  return{main:['P(a < X < b)',pct(Math.abs(p)*100)],rows:[['P(X < a)',pct(xNormCdf((v.a-v.mean)/sd)*100)],['P(X > b)',pct((1-xNormCdf((v.b-v.mean)/sd))*100)]]};}},
{id:'trig-right-triangle',cat:'Math',emoji:'📐',name:'Right Triangle Trig Solver',desc:'Given two sides, find angles and hypotenuse',fields:[
 {id:'a',label:'Side a — opposite angle A',def:3,step:0.1,slider:[0.1,100,0.1]},{id:'b',label:'Side b — adjacent to angle A',def:4,step:0.1,slider:[0.1,100,0.1]}],
 compute:v=>{const hyp=Math.hypot(v.a,v.b),A=Math.atan2(v.a,v.b)*180/Math.PI;
  return{main:['Hypotenuse',num4(hyp)],rows:[['Angle A',num2(A)+'°'],['Angle B',num2(90-A)+'°'],['sin A',num4(xDiv(v.a,hyp))],['cos A',num4(xDiv(v.b,hyp))],['tan A',num4(xDiv(v.a,v.b))],['Area',num4(v.a*v.b/2)]]};}},
{id:'unit-circle',cat:'Math',emoji:'⭕',name:'Unit Circle Calculator',desc:'sin, cos, tan for any angle',fields:[
 {id:'deg',label:'Angle (degrees)',def:30,step:1,slider:[-720,720,1]}],
 compute:v=>{const rad=v.deg*Math.PI/180,s=Math.sin(rad),c=Math.cos(rad);
  return{main:['Point on unit circle','('+num4(c)+', '+num4(s)+')'],rows:[['sin',num4(s)],['cos',num4(c)],['tan',Math.abs(c)<1e-10?'undefined':num4(s/c)],['Radians',num4(rad)+' rad'],['Quadrant',s>0&&c>0?'I':s>0&&c<0?'II':s<0&&c<0?'III':s<0&&c>0?'IV':'on an axis']]};}},
{id:'fraction-simplify',cat:'Math',emoji:'➗',name:'Fraction Simplifier',desc:'Reduce a fraction to lowest terms',fields:[
 {id:'n',label:'Numerator',def:24,step:1},{id:'d',label:'Denominator',def:36,step:1}],
 compute:v=>{const n=Math.round(v.n),d=Math.round(v.d);if(d===0)return{main:['Undefined','denominator is 0'],rows:[]};
  const g=xGcd(n,d);let sn=n/g,sd=d/g;if(sd<0){sn=-sn;sd=-sd;}
  return{main:['Simplified',sn+'/'+sd],rows:[['Decimal',num4(n/d)],['Percent',pct(n/d*100)],['Divided both by',String(g)]]};}},
{id:'mixed-number-converter',cat:'Math',emoji:'🍰',name:'Mixed Number Converter',desc:'Improper fraction ↔ mixed number',fields:[
 {id:'n',label:'Numerator',def:17,step:1},{id:'d',label:'Denominator',def:5,step:1}],
 compute:v=>{const n=Math.round(v.n),d=Math.round(v.d);if(d===0)return{main:['Undefined','denominator is 0'],rows:[]};
  const sign=(n<0)!==(d<0)?-1:1,an=Math.abs(n),ad=Math.abs(d),whole=Math.floor(an/ad),rem=an%ad,g=xGcd(rem,ad);
  const mixed=(sign<0?'-':'')+whole+(rem?' '+(rem/g)+'/'+(ad/g):'');
  return{main:['Mixed number',mixed],rows:[['Decimal',num4(n/d)],['Whole part',String(sign*whole)],['Remainder',String(rem)+' / '+String(ad)]]};}},
{id:'percent-error',cat:'Math',emoji:'🎯',name:'Percent Error',desc:'Measured vs accepted value',fields:[
 {id:'exp',label:'Measured / experimental value',def:9.7,step:0.01},{id:'act',label:'Accepted / true value',def:9.8,step:0.01}],
 compute:v=>{const err=Math.abs(v.exp-v.act);return{main:['Percent error',pct(xDiv(err,Math.abs(v.act))*100)],rows:[['Absolute error',num4(err)],['Signed difference',num4(v.exp-v.act)]]};}},
{id:'significant-figures',cat:'Math',emoji:'🔢',name:'Significant Figures Counter',desc:'Count sig figs in a typed number',fields:[
 {id:'t',label:'Number as written',type:'text',def:'0.004050'}],
 compute:v=>{const s=String(v.t).trim();const mant=s.split(/[eE]/)[0];const digits=mant.replace(/[^0-9.]/g,'');
  let count=0;const hasDot=digits.includes('.');
  if(/[1-9]/.test(digits)){if(hasDot){const trimmed=digits.replace(/^0+\.?0*/,'');count=trimmed.replace('.','').length;}
   else{count=digits.replace(/^0+/,'').replace(/0+$/,'').length;}}
  const val=parseFloat(s);
  return{main:['Significant figures',String(count)],rows:[['Value',isFinite(val)?String(val):'not a number'],['Has decimal point',hasDot?'yes':'no']],note:'Trailing zeros count only when a decimal point is shown.'};}},
{id:'scientific-notation',cat:'Math',emoji:'🔬',name:'Scientific Notation Converter',desc:'Number ↔ a × 10ⁿ form',fields:[
 {id:'n',label:'Number',def:45000,step:0.001}],
 compute:v=>{if(v.n===0)return{main:['Scientific notation','0 × 10^0'],rows:[['Exponent','0']]};
  const exp=Math.floor(Math.log10(Math.abs(v.n))),coef=v.n/Math.pow(10,exp);
  return{main:['Scientific notation',num4(coef)+' × 10^'+exp],rows:[['Coefficient',num4(coef)],['Exponent',String(exp)],['Engineering notation (×10^'+(Math.floor(exp/3)*3)+')',num4(v.n/Math.pow(10,Math.floor(exp/3)*3))+' × 10^'+(Math.floor(exp/3)*3)]]};}},
{id:'prime-factorization',cat:'Math',emoji:'🧱',name:'Prime Factorization',desc:'Break a whole number into primes',fields:[
 {id:'n',label:'Whole number',def:360,step:1,slider:[2,100000,1]}],
 compute:v=>{let n=Math.abs(Math.round(v.n));const orig=n;const factors=[];
  for(let p=2;p*p<=n;p+=p===2?1:2){while(n%p===0){factors.push(p);n/=p;}}
  if(n>1)factors.push(n);
  const counts={};factors.forEach(f=>counts[f]=(counts[f]||0)+1);
  const pretty=Object.keys(counts).map(f=>counts[f]>1?f+'^'+counts[f]:f).join(' × ')||'1';
  return{main:['Factorization',orig+' = '+pretty],rows:[['Prime factors',factors.join(', ')||'—'],['Number of prime factors',String(factors.length)],['Is prime?',factors.length===1&&factors[0]===orig?'yes':'no']]};}},
{id:'fibonacci-calculator',cat:'Math',emoji:'🐚',name:'Fibonacci Calculator',desc:'The nth Fibonacci number',fields:[
 {id:'n',label:'n (0 to 90)',def:20,step:1,slider:[0,90,1]}],
 compute:v=>{const n=xClamp(Math.round(v.n),0,90);let a=0n,b=1n;for(let i=0;i<n;i++){const t=a+b;a=b;b=t;}
  const ratio=n>1?Number(b)/Number(a):0;
  return{main:['F('+n+')',a.toString()],rows:[['F('+(n+1)+')',b.toString()],['Ratio F(n+1)/F(n)',n>1?num4(ratio):'—'],['Golden ratio φ','1.6180']]};}},
{id:'modular-arithmetic',cat:'Math',emoji:'🕐',name:'Modular Arithmetic',desc:'a mod m, and (a^b) mod m',fields:[
 {id:'a',label:'a',def:17,step:1},{id:'b',label:'Exponent b',def:5,step:1},{id:'m',label:'Modulus m',def:13,step:1}],
 compute:v=>{const a=Math.round(v.a),b=Math.max(0,Math.round(v.b)),m=Math.round(v.m);
  if(m===0)return{main:['Undefined','modulus is 0'],rows:[]};
  const mod=((a%m)+Math.abs(m))%Math.abs(m);let pow=1%Math.abs(m),base=mod,exp=b;
  while(exp>0){if(exp&1)pow=(pow*base)%Math.abs(m);base=(base*base)%Math.abs(m);exp>>=1;}
  return{main:[a+' mod '+m,String(mod)],rows:[['('+a+'^'+b+') mod '+m,String(pow)],['a ÷ m quotient',String(Math.floor(a/m))]]};}},
{id:'linear-equation-solver',cat:'Math',emoji:'✏️',name:'Linear Equation Solver',desc:'Solve ax + b = cx + d',fields:[
 {id:'a',label:'a',def:3,step:0.5},{id:'b',label:'b',def:5,step:0.5},{id:'c',label:'c',def:1,step:0.5},{id:'d',label:'d',def:11,step:0.5}],
 compute:v=>{if(v.a===v.c)return{main:['Solution',v.b===v.d?'infinitely many (same line)':'none (parallel lines)'],rows:[]};
  const x=(v.d-v.b)/(v.a-v.c);return{main:['x =',num4(x)],rows:[['Check: left side',num4(v.a*x+v.b)],['Check: right side',num4(v.c*x+v.d)]]};}},
{id:'distance-between-points',cat:'Math',emoji:'📍',name:'Distance Between Points',desc:'Distance between (x₁,y₁) and (x₂,y₂)',fields:[
 {id:'x1',label:'x₁',def:1,step:0.5},{id:'y1',label:'y₁',def:2,step:0.5},{id:'x2',label:'x₂',def:7,step:0.5},{id:'y2',label:'y₂',def:10,step:0.5}],
 compute:v=>{const dx=v.x2-v.x1,dy=v.y2-v.y1,dist=Math.hypot(dx,dy);
  return{main:['Distance',num4(dist)],rows:[['Δx',num4(dx)],['Δy',num4(dy)],['Slope',dx===0?'undefined (vertical)':num4(dy/dx)]]};}},
{id:'midpoint-calculator',cat:'Math',emoji:'🎯',name:'Midpoint Calculator',desc:'Midpoint of two points',fields:[
 {id:'x1',label:'x₁',def:1,step:0.5},{id:'y1',label:'y₁',def:2,step:0.5},{id:'x2',label:'x₂',def:7,step:0.5},{id:'y2',label:'y₂',def:10,step:0.5}],
 compute:v=>({main:['Midpoint','('+num4((v.x1+v.x2)/2)+', '+num4((v.y1+v.y2)/2)+')'],
  rows:[['Distance between points',num4(Math.hypot(v.x2-v.x1,v.y2-v.y1))]]})},
{id:'circle-calculator',cat:'Math',emoji:'⭕',name:'Circle Calculator',desc:'Area, circumference, diameter from radius',fields:[
 {id:'r',label:'Radius',def:5,step:0.1,slider:[0.1,100,0.1]}],
 compute:v=>{const r=Math.abs(v.r);return{main:['Area',num4(Math.PI*r*r)],rows:[['Circumference',num4(2*Math.PI*r)],['Diameter',num4(2*r)],['Area if that input were diameter',num4(Math.PI*(r/2)*(r/2))]]};}},
{id:'surface-area-suite',cat:'Math',emoji:'📦',name:'Surface Area Suite',desc:'Box, cylinder, sphere and cone surface area',fields:[
 {id:'shape',label:'Shape',type:'select',def:'box',options:[['box','Rectangular box'],['cylinder','Cylinder'],['sphere','Sphere'],['cone','Cone']]},
 {id:'a',label:'Length / radius',def:4,step:0.1},{id:'b',label:'Width / height',def:3,step:0.1},{id:'c',label:'Height (box only)',def:2,step:0.1}],
 compute:v=>{let sa=0,vol=0,label='';
  if(v.shape==='box'){sa=2*(v.a*v.b+v.b*v.c+v.a*v.c);vol=v.a*v.b*v.c;label='Box '+num2(v.a)+'×'+num2(v.b)+'×'+num2(v.c);}
  else if(v.shape==='cylinder'){sa=2*Math.PI*v.a*(v.a+v.b);vol=Math.PI*v.a*v.a*v.b;label='Cylinder r='+num2(v.a)+', h='+num2(v.b);}
  else if(v.shape==='sphere'){sa=4*Math.PI*v.a*v.a;vol=4/3*Math.PI*v.a*v.a*v.a;label='Sphere r='+num2(v.a);}
  else{const slant=Math.hypot(v.a,v.b);sa=Math.PI*v.a*(v.a+slant);vol=Math.PI*v.a*v.a*v.b/3;label='Cone r='+num2(v.a)+', h='+num2(v.b);}
  return{main:['Surface area',num4(sa)],rows:[['Shape',label],['Volume',num4(vol)]]};}},
{id:'dice-probability',cat:'Math',emoji:'🎲',name:'Dice Probability',desc:'Chance of rolling at least a target sum',fields:[
 {id:'dice',label:'Number of dice (d6)',def:2,step:1,slider:[1,6,1]},{id:'target',label:'Target sum (at least)',def:9,step:1,slider:[1,36,1]}],
 compute:v=>{const n=xClamp(Math.round(v.dice),1,6);let dist=[1];
  for(let i=0;i<n;i++){const next=new Array(dist.length+6).fill(0);dist.forEach((c,s)=>{for(let f=1;f<=6;f++)next[s+f]+=c;});dist=next;}
  const total=Math.pow(6,n);let fav=0,exact=0;dist.forEach((c,s)=>{if(s>=v.target)fav+=c;if(s===Math.round(v.target))exact=c;});
  return{main:['P(sum ≥ '+Math.round(v.target)+')',pct(fav/total*100)],rows:[['Favorable outcomes',fav+' of '+total],['P(sum exactly '+Math.round(v.target)+')',pct(exact/total*100)],['Average sum',num2(n*3.5)]]};}},
{id:'coin-flip-probability',cat:'Math',emoji:'🪙',name:'Coin Flip Probability',desc:'Chance of exactly k heads in n flips',fields:[
 {id:'n',label:'Number of flips',def:10,step:1,slider:[1,100,1]},{id:'k',label:'Heads wanted (exactly)',def:7,step:1,slider:[0,100,1]}],
 compute:v=>{const n=xClamp(Math.round(v.n),1,100),k=xClamp(Math.round(v.k),0,n);
  let logC=0;for(let i=1;i<=k;i++)logC+=Math.log(n-k+i)-Math.log(i);
  const p=Math.exp(logC-n*Math.log(2));
  let atLeast=0;for(let j=k;j<=n;j++){let lc=0;for(let i=1;i<=j;i++)lc+=Math.log(n-j+i)-Math.log(i);atLeast+=Math.exp(lc-n*Math.log(2));}
  return{main:['P(exactly '+k+' heads)',pct(p*100)],rows:[['P('+k+' or more heads)',pct(Math.min(1,atLeast)*100)],['Expected heads',num2(n/2)]]};}},
/* ---------- Health & Date ---------- */
{id:'macro-calculator',cat:'Health & Date',emoji:'🍗',name:'Macro Calculator',desc:'Protein / carbs / fat grams from daily calories',fields:[
 {id:'cal',label:'Daily calories (kcal)',def:2200,slider:[1000,5000,50]},
 {id:'goal',label:'Split',type:'select',def:'balanced',options:[['balanced','Balanced 30/40/30'],['lowcarb','Low carb 40/20/40'],['highcarb','High carb 25/55/20'],['keto','Keto 20/5/75']]}],
 compute:v=>{const splits={balanced:[30,40,30],lowcarb:[40,20,40],highcarb:[25,55,20],keto:[20,5,75]};const s=splits[v.goal]||splits.balanced;
  return{main:['Protein',num2(v.cal*s[0]/100/4)+' g / day'],rows:[['Carbohydrates',num2(v.cal*s[1]/100/4)+' g / day'],['Fat',num2(v.cal*s[2]/100/9)+' g / day'],['Split (P/C/F)',s.join(' / ')+'%']],note:xMed};}},
{id:'pregnancy-due-date',cat:'Health & Date',emoji:'🤰',name:'Pregnancy Due Date Estimate',desc:'Due date from last menstrual period (Naegele)',fields:[
 {id:'lmp',label:'First day of last period',type:'date',def:'2026-01-01'},{id:'cycle',label:'Cycle length (days)',def:28,slider:[21,40,1]}],
 compute:v=>{const lmp=xDate(v.lmp);const due=xAddD(lmp,280+(v.cycle-28));const today=new Date();
  const daysIn=Math.floor((today-lmp)/86400000);const weeks=Math.floor(daysIn/7);
  return{main:['Estimated due date',xFmtD(due)],rows:[['Conception estimate',xFmtD(xAddD(lmp,v.cycle-14))],['Weeks along today',daysIn>=0?weeks+' weeks '+(daysIn%7)+' days':'—'],['Trimester today',daysIn<0?'—':weeks<14?'First':weeks<28?'Second':'Third']],note:xMed+' Only about 1 in 20 babies arrive on the due date.'};}},
{id:'ovulation-estimate',cat:'Health & Date',emoji:'🌸',name:'Ovulation Estimate',desc:'Fertile window from last period',fields:[
 {id:'lmp',label:'First day of last period',type:'date',def:'2026-01-01'},{id:'cycle',label:'Cycle length (days)',def:28,slider:[21,40,1]}],
 compute:v=>{const lmp=xDate(v.lmp);const ov=xAddD(lmp,v.cycle-14);
  return{main:['Estimated ovulation',xFmtD(ov)],rows:[['Fertile window',xFmtD(xAddD(ov,-5))+' → '+xFmtD(xAddD(ov,1))],['Next period expected',xFmtD(xAddD(lmp,v.cycle))]],note:xMed+' Calendar estimates are unreliable for contraception.'};}},
{id:'bac-estimate',cat:'Health & Date',emoji:'🍺',name:'BAC Estimate (Widmark)',desc:'Rough blood alcohol estimate',fields:[
 {id:'drinks',label:'Standard drinks (14 g alcohol each)',def:3,step:0.5,slider:[0,20,0.5]},
 {id:'weight',label:'Body weight (lb)',def:180,slider:[80,400,5]},
 {id:'sex',label:'Sex (body water factor)',type:'select',def:'m',options:[['m','Male (0.68)'],['f','Female (0.55)']]},
 {id:'hours',label:'Hours since first drink',def:2,step:0.5,slider:[0,24,0.5]}],
 compute:v=>{const r=v.sex==='f'?0.55:0.68;const grams=v.drinks*14;const kg=v.weight*0.453592;
  const bac=Math.max(0,grams/(kg*r*10)-0.015*v.hours);
  const hrsToZero=bac>0?bac/0.015:0;
  return{main:['Estimated BAC',num4(bac)+'%'],rows:[['Legal limit (most US states)','0.08%'],['Hours to reach ~0.00',num2(hrsToZero)],['Status',bac>=0.08?'At/over typical legal limit':bac>0?'Below 0.08 — still impaired':'No alcohol estimated']],
   note:'Rough estimate only — NEVER use this to decide whether to drive. Food, medication and individual differences change BAC a lot. If you drank, do not drive.'};}},
{id:'sleep-cycle',cat:'Health & Date',emoji:'😴',name:'Sleep Cycle Calculator',desc:'Wake times at the end of 90-minute cycles',fields:[
 {id:'bed',label:'Bedtime (24h, e.g. 22:30)',type:'text',def:'22:30'},{id:'fall',label:'Minutes to fall asleep',def:15,slider:[0,60,5]}],
 compute:v=>{const m=String(v.bed).match(/(\d{1,2}):(\d{2})/);let mins=m?(+m[1])*60+(+m[2]):22*60+30;
  const fmt=t=>{t=((t%1440)+1440)%1440;let h=Math.floor(t/60);const mm=t%60;const ap=h>=12?'PM':'AM';h=h%12||12;return h+':'+String(mm).padStart(2,'0')+' '+ap;};
  const start=mins+v.fall;const rows=[4,5,6].map(c=>['Wake after '+c+' cycles ('+(c*1.5)+' hr sleep)',fmt(start+c*90)]);
  return{main:['Wake after 5 cycles (7.5 hr)',fmt(start+450)],rows:rows,note:'90-minute cycles are an average; individual cycles vary.'};}},
{id:'one-rep-max',cat:'Health & Date',emoji:'🏋️',name:'One-Rep Max Calculator',desc:'Estimated 1RM from a set (Epley / Brzycki)',fields:[
 {id:'w',label:'Weight lifted (lb)',def:185,slider:[10,1000,5]},{id:'reps',label:'Reps completed',def:5,slider:[1,20,1]}],
 compute:v=>{const epley=v.w*(1+v.reps/30);const brzycki=v.reps<37?v.w*36/(37-v.reps):epley;
  return{main:['Estimated 1RM',num2((epley+brzycki)/2)+' lb'],rows:[['Epley formula',num2(epley)+' lb'],['Brzycki formula',num2(brzycki)+' lb'],['85% of 1RM (5-rep training)',num2(epley*0.85)+' lb'],['70% of 1RM',num2(epley*0.7)+' lb']],note:xMed+' Estimates get less accurate above ~10 reps.'};}},
{id:'calories-burned',cat:'Health & Date',emoji:'🔥',name:'Calories Burned by Activity',desc:'MET-based calorie burn estimate',fields:[
 {id:'act',label:'Activity',type:'select',def:'run',options:[['walk','Walking 3 mph'],['run','Running 6 mph'],['bike','Cycling 12 mph'],['swim','Swimming laps'],['weights','Weight lifting'],['hvac','HVAC / manual labor']]},
 {id:'weight',label:'Body weight (lb)',def:180,slider:[80,400,5]},{id:'mins',label:'Minutes',def:30,slider:[5,240,5]}],
 compute:v=>{const mets={walk:3.5,run:9.8,bike:8,swim:8.3,weights:5,hvac:6};const met=mets[v.act]||5;
  const kcal=met*(v.weight*0.453592)*(v.mins/60);
  return{main:['Calories burned',num2(kcal)+' kcal'],rows:[['Per hour',num2(kcal*60/Math.max(1,v.mins))+' kcal'],['MET value used',String(met)]],note:xMed};}},
{id:'steps-to-miles',cat:'Health & Date',emoji:'👟',name:'Steps to Miles',desc:'Convert steps to distance and calories',fields:[
 {id:'steps',label:'Steps',def:10000,slider:[100,50000,100]},{id:'height',label:'Height (inches)',def:70,slider:[48,84,1]},
 {id:'weight',label:'Weight (lb)',def:180,slider:[80,400,5]}],
 compute:v=>{const strideIn=v.height*0.413;const miles=v.steps*strideIn/63360;
  return{main:['Distance',num2(miles)+' miles'],rows:[['Kilometers',num2(miles*1.60934)+' km'],['Stride length (est.)',num2(strideIn)+' in'],['Calories (rough)',num2(miles*v.weight*0.53)+' kcal']],note:xMed};}},
{id:'caffeine-half-life',cat:'Health & Date',emoji:'☕',name:'Caffeine Half-Life',desc:'How much caffeine is left after t hours',fields:[
 {id:'mg',label:'Caffeine consumed (mg)',def:200,slider:[10,1000,10]},{id:'hours',label:'Hours since',def:5,step:0.5,slider:[0,24,0.5]},
 {id:'half',label:'Half-life (hours)',def:5,step:0.5,slider:[2,12,0.5]}],
 compute:v=>{const left=v.mg*Math.pow(0.5,v.hours/v.half);
  const to50=v.mg>50?v.half*Math.log2(v.mg/50):0;
  return{main:['Caffeine remaining',num2(left)+' mg'],rows:[['Percent remaining',pct(xDiv(left,v.mg)*100)],['Hours until under 50 mg',num2(Math.max(0,to50))]],note:xMed+' Half-life varies (pregnancy, medication, genetics).'};}},
{id:'blood-pressure-category',cat:'Health & Date',emoji:'🩺',name:'Blood Pressure Category',desc:'ACC/AHA category for a reading',fields:[
 {id:'sys',label:'Systolic (top number)',def:118,slider:[70,220,1]},{id:'dia',label:'Diastolic (bottom number)',def:76,slider:[40,140,1]}],
 compute:v=>{let cat,note;
  if(v.sys>180||v.dia>120){cat='Hypertensive crisis';note='Seek medical care right away, especially with symptoms.';}
  else if(v.sys>=140||v.dia>=90){cat='Hypertension stage 2';note='See a clinician promptly.';}
  else if(v.sys>=130||v.dia>=80){cat='Hypertension stage 1';note='Discuss lifestyle and follow-up with a clinician.';}
  else if(v.sys>=120){cat='Elevated';note='Lifestyle changes can help keep it from rising.';}
  else{cat='Normal';note='In the normal range.';}
  return{main:['Category',cat],rows:[['Reading',Math.round(v.sys)+'/'+Math.round(v.dia)+' mmHg'],['Pulse pressure',num2(v.sys-v.dia)+' mmHg']],note:xMed+' '+note+' One reading is not a diagnosis.'};}},
{id:'a1c-to-glucose',cat:'Health & Date',emoji:'🩸',name:'A1C to Average Glucose',desc:'Estimated average glucose from A1C',fields:[
 {id:'a1c',label:'A1C (%)',def:6.5,step:0.1,slider:[4,15,0.1]}],
 compute:v=>{const eag=28.7*v.a1c-46.7;
  return{main:['Estimated average glucose',num2(eag)+' mg/dL'],rows:[['In mmol/L',num2(eag/18.01559)+' mmol/L'],['Category',v.a1c<5.7?'Normal range':v.a1c<6.5?'Prediabetes range':'Diabetes range']],note:xMed};}},
{id:'age-on-planets',cat:'Health & Date',emoji:'🪐',name:'Age on Other Planets',desc:'Your age in years on each planet',fields:[
 {id:'age',label:'Your age (Earth years)',def:30,step:0.5,slider:[1,110,0.5]}],
 compute:v=>{const periods={Mercury:0.241,Venus:0.615,Mars:1.881,Jupiter:11.86,Saturn:29.45,Uranus:84.02,Neptune:164.8};
  const rows=Object.keys(periods).map(p=>[p,num2(v.age/periods[p])+' years']);
  return{main:['Age on Mars',num2(v.age/1.881)+' years'],rows:rows};}},
/* ---------- Trade & Home ---------- */
{id:'tile-calculator',cat:'Trade & Home',emoji:'🧱',name:'Tile Calculator',desc:'Tiles and boxes needed with waste',fields:[
 {id:'len',label:'Room length (ft)',def:10,step:0.5},{id:'wid',label:'Room width (ft)',def:8,step:0.5},
 {id:'tile',label:'Tile size (inches, square)',def:12,step:1,slider:[2,48,1]},{id:'perBox',label:'Tiles per box',def:10,slider:[1,50,1]},
 {id:'waste',label:'Waste allowance (%)',def:10,slider:[0,30,1]}],
 compute:v=>{const area=v.len*v.wid,tileSqFt=(v.tile/12)*(v.tile/12);
  const tiles=Math.ceil(xDiv(area*(1+v.waste/100),tileSqFt));
  return{main:['Tiles needed',String(tiles)],rows:[['Floor area',num2(area)+' sq ft'],['Boxes to buy',String(Math.ceil(xDiv(tiles,v.perBox)))],['Area covered with waste',num2(area*(1+v.waste/100))+' sq ft']]};}},
{id:'drywall-sheets',cat:'Trade & Home',emoji:'🧱',name:'Drywall Sheet Calculator',desc:'4×8 sheets for walls (and ceiling)',fields:[
 {id:'len',label:'Room length (ft)',def:12,step:0.5},{id:'wid',label:'Room width (ft)',def:10,step:0.5},
 {id:'ht',label:'Wall height (ft)',def:8,step:0.5},{id:'ceiling',label:'Include ceiling?',type:'select',def:'yes',options:[['yes','Yes'],['no','No']]},
 {id:'waste',label:'Waste allowance (%)',def:10,slider:[0,30,1]}],
 compute:v=>{const walls=2*(v.len+v.wid)*v.ht;const ceil=v.ceiling==='yes'?v.len*v.wid:0;const total=(walls+ceil)*(1+v.waste/100);
  return{main:['4×8 sheets needed',String(Math.ceil(total/32))],rows:[['Wall area',num2(walls)+' sq ft'],['Ceiling area',num2(ceil)+' sq ft'],['Total with waste',num2(total)+' sq ft']],note:'Does not subtract doors/windows — that builds in extra margin.'};}},
{id:'insulation-rolls',cat:'Trade & Home',emoji:'🧣',name:'Insulation Calculator',desc:'Rolls/batts needed for an area',fields:[
 {id:'area',label:'Area to insulate (sq ft)',def:1000,slider:[50,10000,50]},{id:'coverage',label:'Coverage per roll/bag (sq ft)',def:40,step:1},
 {id:'waste',label:'Waste allowance (%)',def:5,slider:[0,30,1]}],
 compute:v=>{const need=v.area*(1+v.waste/100);
  return{main:['Rolls / bags needed',String(Math.ceil(xDiv(need,v.coverage)))],rows:[['Area with waste',num2(need)+' sq ft']],note:'Check the R-value and coverage printed on the package for your joist spacing.'};}},
{id:'stair-calculator',cat:'Trade & Home',emoji:'🪜',name:'Stair Calculator',desc:'Risers, treads and stringer length',fields:[
 {id:'rise',label:'Total rise — floor to floor (inches)',def:108,step:0.5},{id:'run',label:'Tread depth (inches)',def:10,step:0.25},
 {id:'target',label:'Target riser height (inches)',def:7.5,step:0.25}],
 compute:v=>{const risers=Math.max(1,Math.round(v.rise/Math.max(1,v.target)));const actualRise=v.rise/risers;
  const treads=risers-1,totalRun=treads*v.run,stringer=Math.hypot(v.rise,totalRun);
  return{main:['Risers needed',String(risers)],rows:[['Actual riser height',num2(actualRise)+' in'],['Treads',String(treads)],['Total run',num2(totalRun)+' in ('+num2(totalRun/12)+' ft)'],['Stringer length (approx)',num2(stringer/12)+' ft'],['Stair angle',num2(Math.atan2(actualRise,v.run)*180/Math.PI)+'°']],
   note:'Typical code: riser ≤ 7.75 in, tread ≥ 10 in — verify local code.'};}},
{id:'rafter-length',cat:'Trade & Home',emoji:'🏠',name:'Rafter Length Calculator',desc:'Common rafter length from span and pitch',fields:[
 {id:'span',label:'Building span (ft)',def:24,step:0.5},{id:'pitch',label:'Roof pitch (rise per 12)',def:6,step:0.5,slider:[1,18,0.5]},
 {id:'overhang',label:'Eave overhang, horizontal (ft)',def:1,step:0.25}],
 compute:v=>{const run=v.span/2;const factor=Math.hypot(12,v.pitch)/12;
  const rafter=run*factor,total=(run+v.overhang)*factor,rise=run*v.pitch/12;
  return{main:['Rafter length (with overhang)',num2(total)+' ft'],rows:[['Rafter to wall plate',num2(rafter)+' ft'],['Ridge height above plate',num2(rise)+' ft'],['Roof angle',num2(Math.atan(v.pitch/12)*180/Math.PI)+'°']]};}},
{id:'pipe-volume-flow',cat:'Trade & Home',emoji:'🚰',name:'Pipe Volume & Flow',desc:'Gallons in a pipe and flow at a velocity',fields:[
 {id:'dia',label:'Inside diameter (inches)',def:0.75,step:0.05},{id:'len',label:'Pipe length (ft)',def:50,step:1},
 {id:'vel',label:'Water velocity (ft/sec)',def:5,step:0.5}],
 compute:v=>{const areaSqIn=Math.PI*Math.pow(v.dia/2,2);const volCuIn=areaSqIn*v.len*12;const gal=volCuIn/231;
  const gpm=areaSqIn/144*v.vel*448.831;
  return{main:['Water in pipe',num2(gal)+' gallons'],rows:[['Flow at that velocity',num2(gpm)+' gpm'],['Cross-section area',num4(areaSqIn)+' sq in'],['Time to flush pipe volume',num2(xDiv(gal,gpm))+' min']]};}},
{id:'capacitor-series-parallel',cat:'Trade & Home',emoji:'🔋',name:'Capacitor Series / Parallel',desc:'Combined capacitance of two capacitors',fields:[
 {id:'c1',label:'Capacitor 1 (µF)',def:10,step:0.1},{id:'c2',label:'Capacitor 2 (µF)',def:22,step:0.1}],
 compute:v=>{const par=v.c1+v.c2,ser=xDiv(v.c1*v.c2,v.c1+v.c2);
  return{main:['In parallel',num4(par)+' µF'],rows:[['In series',num4(ser)+' µF']],note:'Series raises voltage rating; parallel adds capacitance. Discharge capacitors safely before handling.'};}},
{id:'resistor-series-parallel',cat:'Trade & Home',emoji:'〰️',name:'Resistor Series / Parallel',desc:'Combined resistance of two resistors',fields:[
 {id:'r1',label:'Resistor 1 (Ω)',def:100,step:1},{id:'r2',label:'Resistor 2 (Ω)',def:220,step:1}],
 compute:v=>{const ser=v.r1+v.r2,par=xDiv(v.r1*v.r2,v.r1+v.r2);
  return{main:['In parallel',num4(par)+' Ω'],rows:[['In series',num4(ser)+' Ω']]};}},
{id:'led-resistor',cat:'Trade & Home',emoji:'💡',name:'LED Resistor Calculator',desc:'Series resistor for an LED',fields:[
 {id:'vs',label:'Supply voltage (V)',def:12,step:0.1},{id:'vf',label:'LED forward voltage (V)',def:3.2,step:0.1},
 {id:'ma',label:'LED current (mA)',def:20,step:1}],
 compute:v=>{const drop=Math.max(0,v.vs-v.vf),amps=v.ma/1000;const r=xDiv(drop,amps);const watts=drop*amps;
  return{main:['Resistor needed',num2(r)+' Ω'],rows:[['Voltage across resistor',num2(drop)+' V'],['Resistor power',num4(watts)+' W'],['Use at least (2× margin)',num2(watts*2)+' W rated']],note:'Pick the next standard resistor value at or above the calculated ohms.'};}},
{id:'battery-life',cat:'Trade & Home',emoji:'🔋',name:'Battery Life Calculator',desc:'Runtime from capacity and load',fields:[
 {id:'mah',label:'Battery capacity (mAh)',def:10000,slider:[100,100000,100]},{id:'volts',label:'Battery voltage (V)',def:3.7,step:0.1},
 {id:'loadMa',label:'Load current (mA)',def:500,slider:[1,10000,10]},{id:'eff',label:'Efficiency (%)',def:85,slider:[50,100,1]}],
 compute:v=>{const hours=xDiv(v.mah,v.loadMa)*v.eff/100;const wh=v.mah/1000*v.volts;
  return{main:['Estimated runtime',num2(hours)+' hours'],rows:[['Battery energy',num2(wh)+' Wh'],['Usable energy',num2(wh*v.eff/100)+' Wh'],['Runtime in days',num2(hours/24)]]};}},
{id:'solar-panel-estimate',cat:'Trade & Home',emoji:'☀️',name:'Solar Panel Estimate',desc:'Panels needed for monthly usage',fields:[
 {id:'kwh',label:'Monthly usage (kWh)',def:900,slider:[100,5000,50]},{id:'sun',label:'Peak sun hours per day',def:5.5,step:0.1,slider:[2,9,0.1]},
 {id:'watts',label:'Panel wattage (W)',def:400,slider:[100,700,10]},{id:'offset',label:'Usage to offset (%)',def:100,slider:[10,150,5]}],
 compute:v=>{const daily=v.kwh/30*v.offset/100;const kwNeeded=xDiv(daily,v.sun)/0.8;
  const panels=Math.ceil(kwNeeded*1000/Math.max(1,v.watts));
  return{main:['Panels needed',String(panels)],rows:[['System size',num2(panels*v.watts/1000)+' kW DC'],['Est. production / month',num2(panels*v.watts/1000*v.sun*30*0.8)+' kWh']],note:'Rough estimate with 80% system derate — shading, roof angle and utility rules matter.'};}},
{id:'generator-size',cat:'Trade & Home',emoji:'⚡',name:'Generator Size Calculator',desc:'Running + starting watts for your loads',fields:[
 {id:'run',label:'Total running watts',def:3500,slider:[100,30000,100]},{id:'start',label:'Largest motor starting watts (extra)',def:1500,slider:[0,15000,100]},
 {id:'margin',label:'Safety margin (%)',def:20,slider:[0,50,5]}],
 compute:v=>{const peak=(v.run+v.start)*(1+v.margin/100);
  return{main:['Generator size needed',num2(peak)+' W'],rows:[['In kW',num2(peak/1000)+' kW'],['Running load',num2(v.run)+' W'],['Amps at 240 V',num2(peak/240)+' A'],['Amps at 120 V',num2(peak/120)+' A']],
   note:'Never backfeed a panel without a transfer switch/interlock. Follow manufacturer and code requirements.'};}},
{id:'mulch-calculator',cat:'Trade & Home',emoji:'🌿',name:'Mulch Calculator',desc:'Cubic yards and bags of mulch',fields:[
 {id:'len',label:'Bed length (ft)',def:20,step:0.5},{id:'wid',label:'Bed width (ft)',def:4,step:0.5},
 {id:'depth',label:'Depth (inches)',def:3,step:0.5,slider:[1,8,0.5]}],
 compute:v=>{const cuFt=v.len*v.wid*v.depth/12;const cuYd=cuFt/27;
  return{main:['Mulch needed',num2(cuYd)+' cubic yards'],rows:[['Cubic feet',num2(cuFt)],['2 cu ft bags',String(Math.ceil(cuFt/2))],['Area covered',num2(v.len*v.wid)+' sq ft']]};}},
{id:'gravel-calculator',cat:'Trade & Home',emoji:'🪨',name:'Gravel Calculator',desc:'Cubic yards and tons of gravel',fields:[
 {id:'len',label:'Length (ft)',def:20,step:0.5},{id:'wid',label:'Width (ft)',def:10,step:0.5},
 {id:'depth',label:'Depth (inches)',def:4,step:0.5,slider:[1,24,0.5]}],
 compute:v=>{const cuFt=v.len*v.wid*v.depth/12,cuYd=cuFt/27,tons=cuYd*1.4;
  return{main:['Gravel needed',num2(cuYd)+' cubic yards'],rows:[['Weight (approx)',num2(tons)+' tons'],['Cubic feet',num2(cuFt)]],note:'Uses ~1.4 tons per cubic yard; actual density varies by stone.'};}},
{id:'fence-calculator',cat:'Trade & Home',emoji:'🚧',name:'Fence Calculator',desc:'Posts and pickets for a fence run',fields:[
 {id:'len',label:'Fence length (ft)',def:60,step:1},{id:'spacing',label:'Post spacing (ft)',def:8,step:0.5,slider:[4,12,0.5]},
 {id:'picket',label:'Picket width (inches)',def:5.5,step:0.25},{id:'gap',label:'Gap between pickets (inches)',def:0.25,step:0.25}],
 compute:v=>{const sections=Math.ceil(xDiv(v.len,v.spacing));const posts=sections+1;
  const pickets=Math.ceil(v.len*12/Math.max(0.1,v.picket+v.gap));
  return{main:['Posts needed',String(posts)],rows:[['Sections',String(sections)],['Pickets (approx)',String(pickets)],['Rails (2 per section)',String(sections*2)]],note:'Add gate posts/hardware separately; call 811 before digging.'};}},
{id:'deck-boards',cat:'Trade & Home',emoji:'🪵',name:'Deck Board Calculator',desc:'Boards needed for a deck surface',fields:[
 {id:'len',label:'Deck length (ft)',def:16,step:0.5},{id:'wid',label:'Deck width (ft)',def:12,step:0.5},
 {id:'board',label:'Board width (inches)',def:5.5,step:0.25},{id:'gap',label:'Gap (inches)',def:0.25,step:0.125},
 {id:'waste',label:'Waste allowance (%)',def:10,slider:[0,30,1]}],
 compute:v=>{const rows=Math.ceil(v.wid*12/Math.max(0.1,v.board+v.gap));
  const linearFt=rows*v.len*(1+v.waste/100);
  return{main:['Linear feet of decking',num2(linearFt)+' ft'],rows:[['Rows of boards',String(rows)],['16 ft boards',String(Math.ceil(linearFt/16))],['Deck area',num2(v.len*v.wid)+' sq ft']]};}},
{id:'wallpaper-rolls',cat:'Trade & Home',emoji:'🖼️',name:'Wallpaper Roll Calculator',desc:'Rolls needed for a room',fields:[
 {id:'len',label:'Room length (ft)',def:12,step:0.5},{id:'wid',label:'Room width (ft)',def:10,step:0.5},
 {id:'ht',label:'Wall height (ft)',def:8,step:0.5},{id:'roll',label:'Usable coverage per roll (sq ft)',def:56,step:1}],
 compute:v=>{const wall=2*(v.len+v.wid)*v.ht;const rolls=Math.ceil(xDiv(wall*1.1,v.roll));
  return{main:['Rolls needed',String(rolls)],rows:[['Wall area',num2(wall)+' sq ft'],['With 10% waste/pattern match',num2(wall*1.1)+' sq ft']],note:'Pattern repeat can increase waste — check the roll label.'};}},
{id:'water-heater-size',cat:'Trade & Home',emoji:'🚿',name:'Water Heater Size (Rough)',desc:'Tank size by household demand',fields:[
 {id:'people',label:'People in home',def:4,slider:[1,12,1]},{id:'baths',label:'Bathrooms',def:2,slider:[1,6,1]},
 {id:'type',label:'Heater type',type:'select',def:'gas',options:[['gas','Gas tank'],['electric','Electric tank'],['tankless','Tankless (GPM)']]}],
 compute:v=>{const peak=v.people*12+v.baths*8;
  if(v.type==='tankless'){const gpm=v.baths*2.5+2;
   return{main:['Tankless size',num2(gpm)+' GPM'],rows:[['Peak-hour demand (est.)',num2(peak)+' gallons']],note:'Rough sizing only — check fixture flow rates, incoming water temperature and gas line capacity.'};}
  const fhr=peak;const tank=v.type==='gas'?Math.ceil(fhr*0.7/10)*10:Math.ceil(fhr*0.9/10)*10;
  return{main:['Suggested tank size',tank+' gallons'],rows:[['First-hour rating needed',num2(fhr)+' gallons'],['Peak-hour demand (est.)',num2(peak)+' gallons']],
   note:'Rough sizing only — verify against manufacturer first-hour ratings and local code.'};}},
{id:'ampacity-rough',cat:'Trade & Home',emoji:'🔌',name:'Wire Ampacity (Rough Check)',desc:'Common copper wire ampacities at 75°C',fields:[
 {id:'gauge',label:'Copper wire gauge (AWG)',type:'select',def:'12',options:[['14','14 AWG'],['12','12 AWG'],['10','10 AWG'],['8','8 AWG'],['6','6 AWG'],['4','4 AWG'],['2','2 AWG'],['1/0','1/0 AWG']]},
 {id:'load',label:'Load current (amps)',def:16,step:0.5},{id:'continuous',label:'Continuous load (3+ hours)?',type:'select',def:'yes',options:[['yes','Yes — apply 125%'],['no','No']]}],
 compute:v=>{const table={'14':20,'12':25,'10':35,'8':50,'6':65,'4':85,'2':115,'1/0':150};
  const breaker={'14':15,'12':20,'10':30,'8':40,'6':60,'4':80,'2':100,'1/0':125};
  const amp=table[v.gauge]||0,br=breaker[v.gauge]||0;
  const required=v.continuous==='yes'?v.load*1.25:v.load;
  return{main:['Max breaker (typical)',br+' A'],rows:[['Conductor ampacity 75°C',amp+' A'],['Required capacity for load',num2(required)+' A'],['Verdict',required<=br?'Within typical limits':'Exceeds typical breaker size — upsize wire/breaker per code']],
   note:'Rough reference only (NEC 310.16 copper, 75°C; small-conductor limits applied). Temperature, conduit fill, distance and local code change this — verify before installing.'};}},
/* ---------- Auto ---------- */
{id:'tire-size-comparison',cat:'Auto',emoji:'🛞',name:'Tire Size Comparison',desc:'Diameter and speedometer change between sizes',fields:[
 {id:'w1',label:'Old tire width (mm)',def:225,step:5},{id:'a1',label:'Old aspect ratio (%)',def:65,step:5},{id:'r1',label:'Old rim (inches)',def:17,step:1},
 {id:'w2',label:'New tire width (mm)',def:245,step:5},{id:'a2',label:'New aspect ratio (%)',def:65,step:5},{id:'r2',label:'New rim (inches)',def:17,step:1}],
 compute:v=>{const d1=v.r1+2*v.w1*v.a1/100/25.4,d2=v.r2+2*v.w2*v.a2/100/25.4;
  const ratio=xDiv(d2,d1);
  return{main:['Diameter change',pct((ratio-1)*100)],rows:[['Old diameter',num2(d1)+' in'],['New diameter',num2(d2)+' in'],['Speedo reads 60 → actual',num2(60*ratio)+' mph'],['Revolutions per mile (new)',num2(63360/(Math.PI*d2))]]};}},
{id:'gear-ratio-calculator',cat:'Auto',emoji:'⚙️',name:'Gear Ratio / RPM Calculator',desc:'Engine RPM at speed from gearing and tire size',fields:[
 {id:'mph',label:'Speed (mph)',def:65,slider:[5,150,1]},{id:'tire',label:'Tire diameter (inches)',def:28,step:0.5},
 {id:'gear',label:'Transmission gear ratio',def:0.7,step:0.01},{id:'axle',label:'Axle (final drive) ratio',def:3.73,step:0.01}],
 compute:v=>{const rpm=xDiv(v.mph*v.gear*v.axle*336,v.tire);
  return{main:['Engine RPM',num2(rpm)+' rpm'],rows:[['Overall ratio',num4(v.gear*v.axle)+':1'],['Wheel RPM',num2(xDiv(v.mph*336,v.tire))]],note:'336 is the standard constant for mph / inches / rpm.'};}},
{id:'horsepower-estimate',cat:'Auto',emoji:'🐎',name:'Horsepower Estimate',desc:'From torque & RPM, or ET & weight',fields:[
 {id:'mode',label:'Method',type:'select',def:'torque',options:[['torque','Torque + RPM'],['et','Quarter-mile ET + weight']]},
 {id:'torque',label:'Torque (lb-ft)',def:300,step:5},{id:'rpm',label:'RPM at that torque',def:4500,step:100},
 {id:'weight',label:'Vehicle weight with driver (lb)',def:3500,step:50},{id:'et',label:'Quarter-mile ET (sec)',def:13.5,step:0.1}],
 compute:v=>{if(v.mode==='et'){const hp=v.weight/Math.pow(Math.max(1,v.et)/5.825,3);
   return{main:['Estimated horsepower',num2(hp)+' hp'],rows:[['Power-to-weight',num2(xDiv(v.weight,hp))+' lb/hp']],note:'Empirical drag-racing estimate; traction and gearing affect ET.'};}
  const hp=v.torque*v.rpm/5252;
  return{main:['Horsepower',num2(hp)+' hp'],rows:[['Kilowatts',num2(hp*0.7457)+' kW']]};}},
{id:'quarter-mile-estimate',cat:'Auto',emoji:'🏁',name:'Quarter-Mile Estimate',desc:'ET and trap speed from weight and power',fields:[
 {id:'weight',label:'Vehicle weight with driver (lb)',def:3500,step:50},{id:'hp',label:'Horsepower',def:300,step:5}],
 compute:v=>{const ratio=xDiv(v.weight,Math.max(1,v.hp));const et=5.825*Math.cbrt(ratio);const mph=234/Math.cbrt(ratio);
  return{main:['Estimated ET',num2(et)+' sec'],rows:[['Trap speed',num2(mph)+' mph'],['Power-to-weight',num2(ratio)+' lb/hp']],note:'Empirical estimate — traction, gearing and altitude change results. Track use only.'};}},
{id:'speedometer-error',cat:'Auto',emoji:'🧭',name:'Speedometer Error',desc:'Actual speed after a tire-size change',fields:[
 {id:'oldD',label:'Original tire diameter (in)',def:28,step:0.1},{id:'newD',label:'New tire diameter (in)',def:30,step:0.1},
 {id:'indicated',label:'Speedometer reading (mph)',def:65,step:1}],
 compute:v=>{const actual=v.indicated*xDiv(v.newD,v.oldD);
  return{main:['Actual speed',num2(actual)+' mph'],rows:[['Error',num2(actual-v.indicated)+' mph ('+pct((xDiv(v.newD,v.oldD)-1)*100)+')'],['Odometer over 100 indicated miles',num2(100*xDiv(v.newD,v.oldD))+' actual miles']]};}},
{id:'car-lease-payment',cat:'Auto',emoji:'🔑',name:'Car Lease Payment',desc:'Monthly lease payment from money factor',fields:[
 {id:'msrp',label:'MSRP / capitalized cost ($)',def:38000,slider:[10000,150000,500]},{id:'down',label:'Down payment / cap reduction ($)',def:3000,slider:[0,30000,100]},
 {id:'residual',label:'Residual value (% of MSRP)',def:58,slider:[30,80,1]},{id:'mf',label:'Money factor',def:0.0018,step:0.0001},
 {id:'months',label:'Lease term (months)',def:36,slider:[12,60,1]}],
 compute:v=>{const cap=v.msrp-v.down,res=v.msrp*v.residual/100;
  const dep=xDiv(cap-res,v.months),fin=(cap+res)*v.mf,pay=dep+fin;
  return{main:['Monthly payment (pre-tax)',money(pay)],rows:[['Depreciation portion',money(dep)],['Finance charge portion',money(fin)],['Equivalent APR',pct(v.mf*2400)],['Residual value',money(res)],['Total of payments + down',money(pay*v.months+v.down)]],note:xFin+' Excludes tax, acquisition and disposition fees.'};}},
{id:'car-depreciation',cat:'Auto',emoji:'📉',name:'Car Depreciation',desc:'Estimated value after years of ownership',fields:[
 {id:'price',label:'Purchase price ($)',def:35000,slider:[5000,200000,500]},{id:'years',label:'Years owned',def:5,slider:[0,20,1]},
 {id:'rate',label:'Annual depreciation (%)',def:15,step:1,slider:[1,40,1]}],
 compute:v=>{const val=v.price*Math.pow(1-v.rate/100,v.years);
  return{main:['Estimated value',money(val)],rows:[['Value lost',money(v.price-val)],['Lost per year (avg)',money(xDiv(v.price-val,v.years))],['Percent retained',pct(xDiv(val,v.price)*100)]],note:'Actual resale depends on mileage, condition and market.'};}},
{id:'ev-charging-cost',cat:'Auto',emoji:'🔌',name:'EV Charging Cost & Time',desc:'Cost and time to charge',fields:[
 {id:'kwh',label:'Battery size (kWh)',def:75,step:1},{id:'from',label:'Start charge (%)',def:20,slider:[0,100,1]},
 {id:'to',label:'Target charge (%)',def:80,slider:[0,100,1]},{id:'price',label:'Electricity price ($/kWh)',def:0.32,step:0.01},
 {id:'kw',label:'Charger power (kW)',def:11,step:0.5}],
 compute:v=>{const energy=Math.max(0,(v.to-v.from)/100*v.kwh);const drawn=energy/0.9;
  return{main:['Charging cost',money(drawn*v.price)],rows:[['Energy added to battery',num2(energy)+' kWh'],['Energy drawn (90% efficiency)',num2(drawn)+' kWh'],['Charge time (approx)',num2(xDiv(drawn,Math.max(0.1,v.kw)))+' hours'],['Cost per mile (3.5 mi/kWh)',money(xDiv(v.price/0.9,3.5))]]};}},
{id:'towing-payload',cat:'Auto',emoji:'🛻',name:'Towing & Payload Check',desc:'Remaining payload and tongue-weight check',fields:[
 {id:'payload',label:'Truck payload rating (lb)',def:1600,step:50},{id:'people',label:'People + cargo in truck (lb)',def:500,step:25},
 {id:'trailer',label:'Loaded trailer weight (lb)',def:6000,step:100},{id:'towRating',label:'Max tow rating (lb)',def:9000,step:100}],
 compute:v=>{const tongue=v.trailer*0.12;const used=v.people+tongue;const left=v.payload-used;
  return{main:['Payload remaining',num2(left)+' lb'],rows:[['Tongue weight at 12%',num2(tongue)+' lb'],['Payload used',num2(used)+' lb'],['Trailer vs tow rating',pct(xDiv(v.trailer,v.towRating)*100)+' of rating'],['Verdict',left>=0&&v.trailer<=v.towRating?'Within both ratings (check GCWR too)':'Over a rating — lighten the load']],
   note:'Also check GCWR, axle ratings and hitch rating in the owner manual. Tongue weight is typically 10–15% for conventional trailers.'};}},
/* ---------- Cooking ---------- */
{id:'recipe-scaler',cat:'Cooking',emoji:'🥄',name:'Recipe Scaler',desc:'Scale ingredient amounts by servings',fields:[
 {id:'from',label:'Original servings',def:4,slider:[1,50,1]},{id:'to',label:'New servings',def:6,slider:[1,100,1]},
 {id:'amounts',label:'Amounts (comma separated, same unit)',type:'textarea',def:'2, 0.5, 1.25, 3'}],
 compute:v=>{const factor=xDiv(v.to,v.from);
  const nums=String(v.amounts).split(/[,\n]/).map(s=>parseFloat(s)).filter(n=>isFinite(n));
  const scaled=nums.map(n=>num2(n*factor));
  return{main:['Scale factor','× '+num4(factor)],rows:[['Scaled amounts',scaled.join(', ')||'enter amounts above'],['Original amounts',nums.join(', ')||'—']],
   note:'Seasonings and leavening do not always scale linearly — adjust to taste.'};}},
{id:'oven-temperature-converter',cat:'Cooking',emoji:'🌡️',name:'Oven Temperature Converter',desc:'°F, °C and gas mark',fields:[
 {id:'f',label:'Temperature (°F)',def:350,step:5,slider:[200,550,5]}],
 compute:v=>{const c=(v.f-32)*5/9;const gm=Math.round((v.f-250)/25*2)/2;
  return{main:['Celsius',num2(c)+' °C'],rows:[['Gas mark',v.f<250?'below 1/2':num2(gm)],['Fan oven (approx)',num2(c-20)+' °C'],['Common setting',v.f>=425?'Roasting / pizza':v.f>=375?'Baking / roasting':v.f>=325?'Cakes / cookies':'Slow cooking']]};}},
{id:'baking-pan-converter',cat:'Cooking',emoji:'🍰',name:'Baking Pan Converter',desc:'Scale batter between pan sizes by area',fields:[
 {id:'fromArea',label:'Original pan area (sq in) — 9×13 = 117',def:117,step:1},{id:'toArea',label:'New pan area (sq in) — 8×8 = 64',def:64,step:1},
 {id:'temp',label:'Original bake temp (°F)',def:350,step:5}],
 compute:v=>{const factor=xDiv(v.toArea,v.fromArea);
  return{main:['Batter scale factor','× '+num4(factor)],rows:[['Multiply every ingredient by',num4(factor)],['Suggested temp',factor<0.8?num2(v.temp-25)+' °F (smaller pan, check earlier)':factor>1.25?num2(v.temp+25)+' °F (larger pan, check later)':num2(v.temp)+' °F (keep, watch time)']],
   note:'Keep batter depth similar; start checking doneness early.'};}},
{id:'coffee-ratio',cat:'Cooking',emoji:'☕',name:'Coffee Ratio Calculator',desc:'Coffee and water for a brew ratio',fields:[
 {id:'water',label:'Water (grams / ml)',def:500,slider:[100,2000,10]},{id:'ratio',label:'Ratio 1 : x',def:16,step:0.5,slider:[10,20,0.5]}],
 compute:v=>{const coffee=xDiv(v.water,v.ratio);
  return{main:['Coffee needed',num2(coffee)+' g'],rows:[['In tablespoons (approx)',num2(coffee/7)+' tbsp'],['Water in cups',num2(v.water/236.6)+' cups'],['Strength',v.ratio<=14?'Strong':v.ratio<=17?'Balanced':'Mild']]};}},
{id:'pizza-dough-hydration',cat:'Cooking',emoji:'🍕',name:'Pizza Dough Hydration',desc:'Flour, water, salt and yeast by hydration %',fields:[
 {id:'flour',label:'Flour (grams)',def:500,slider:[100,3000,10]},{id:'hyd',label:'Hydration (%)',def:65,slider:[50,90,1]},
 {id:'salt',label:'Salt (% of flour)',def:2.5,step:0.1},{id:'yeast',label:'Instant yeast (% of flour)',def:0.5,step:0.1}],
 compute:v=>{const water=v.flour*v.hyd/100,salt=v.flour*v.salt/100,yeast=v.flour*v.yeast/100;
  return{main:['Water',num2(water)+' g'],rows:[['Salt',num2(salt)+' g'],['Instant yeast',num2(yeast)+' g'],['Total dough weight',num2(v.flour+water+salt+yeast)+' g'],['Dough balls at 250 g',num2((v.flour+water+salt+yeast)/250)]]};}},
{id:'meat-cooking-time',cat:'Cooking',emoji:'🥩',name:'Meat Cooking Time (Rough)',desc:'Roast time by weight and target doneness',fields:[
 {id:'meat',label:'Meat',type:'select',def:'beef',options:[['beef','Beef roast'],['pork','Pork roast'],['chicken','Whole chicken'],['turkey','Whole turkey']]},
 {id:'lb',label:'Weight (lb)',def:4,step:0.5,slider:[1,30,0.5]},{id:'temp',label:'Oven temp (°F)',def:350,step:25,slider:[275,450,25]}],
 compute:v=>{const perLb={beef:20,pork:25,chicken:20,turkey:15};const mins=perLb[v.meat]*v.lb*(350/Math.max(200,v.temp));
  const safe={beef:'145 °F + 3 min rest',pork:'145 °F + 3 min rest',chicken:'165 °F',turkey:'165 °F'};
  return{main:['Estimated cook time',num2(mins)+' minutes'],rows:[['In hours',num2(mins/60)+' hr'],['Minutes per pound used',String(perLb[v.meat])],['Safe internal temperature (USDA)',safe[v.meat]]],
   note:'Time is a rough guide only — ALWAYS verify with a food thermometer in the thickest part.'};}},
/* ---------- Fun ---------- */
{id:'love-calculator',cat:'Fun',emoji:'❤️',name:'Love Calculator',desc:'Two names, one very scientific percentage',fields:[
 {id:'a',label:'First name',type:'text',def:'Alex'},{id:'b',label:'Second name',type:'text',def:'Jordan'}],
 compute:v=>{const s=(String(v.a)+'+'+String(v.b)).toLowerCase();let h=0;
  for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;
  const score=40+(h%61);
  return{main:['Compatibility',score+'%'],rows:[['Verdict',score>=90?'Soulmates (allegedly)':score>=75?'Great match':score>=60?'Promising':score>=50?'It could work':'Opposites attract?']],
   note:'For fun only — a hash of two names, not relationship advice.'};}},
{id:'cat-years',cat:'Fun',emoji:'🐱',name:'Cat Years Calculator',desc:'Cat age in human years',fields:[
 {id:'age',label:'Cat age (years)',def:5,step:0.5,slider:[0,25,0.5]}],
 compute:v=>{const a=Math.max(0,v.age);let human;
  if(a<=1)human=a*15;else if(a<=2)human=15+(a-1)*9;else human=24+(a-2)*4;
  return{main:['Human-equivalent age',num2(human)+' years'],rows:[['Life stage',a<1?'Kitten':a<7?'Young adult':a<11?'Mature':a<15?'Senior':'Geriatric']]};}},
{id:'birthday-weekday',cat:'Fun',emoji:'🎂',name:'Birthday Weekday Finder',desc:'What day of the week you were born',fields:[
 {id:'d',label:'Birth date',type:'date',def:'1990-06-15'}],
 compute:v=>{const d=xDate(v.d);const days=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const today=new Date();let age=today.getFullYear()-d.getFullYear();
  const beforeBirthday=today.getMonth()<d.getMonth()||(today.getMonth()===d.getMonth()&&today.getDate()<d.getDate());
  if(beforeBirthday)age--;
  const next=new Date(today.getFullYear(),d.getMonth(),d.getDate());if(next<new Date(today.getFullYear(),today.getMonth(),today.getDate()))next.setFullYear(today.getFullYear()+1);
  return{main:['Born on a',days[d.getDay()]],rows:[['Age today',String(Math.max(0,age))],['Next birthday',xFmtD(next)],['Days lived',num2(Math.floor((today-d)/86400000))]]};}},
{id:'life-in-weeks',cat:'Fun',emoji:'📅',name:'Life in Weeks',desc:'Weeks lived and weeks to a target age',fields:[
 {id:'age',label:'Current age (years)',def:35,step:0.5,slider:[0,110,0.5]},{id:'target',label:'Target lifespan (years)',def:85,slider:[50,120,1]}],
 compute:v=>{const lived=Math.round(v.age*52.1775),total=Math.round(v.target*52.1775);
  return{main:['Weeks lived',num2(lived)],rows:[['Weeks to age '+v.target,num2(Math.max(0,total-lived))],['Percent of the way there',pct(xDiv(lived,total)*100)],['Days lived (approx)',num2(Math.round(v.age*365.25))]]};}},
{id:'coin-flip',cat:'Fun',emoji:'🪙',name:'Coin Flip',desc:'Flip a coin N times',fields:[
 {id:'n',label:'Number of flips',def:10,step:1,slider:[1,100,1]}],
 compute:v=>{const n=xClamp(Math.round(v.n),1,100);let heads=0;const seq=[];
  for(let i=0;i<n;i++){const h=Math.random()<0.5;if(h)heads++;seq.push(h?'H':'T');}
  return{main:['Result',heads+' heads, '+(n-heads)+' tails'],rows:[['Sequence',seq.join(' ')],['Heads percent',pct(heads/n*100)]],note:'Change any input to flip again.'};}},
{id:'dice-roller',cat:'Fun',emoji:'🎲',name:'Dice Roller',desc:'Roll any number of any-sided dice',fields:[
 {id:'count',label:'Number of dice',def:2,step:1,slider:[1,20,1]},{id:'sides',label:'Sides per die',def:6,step:1,slider:[2,100,1]},
 {id:'mod',label:'Modifier (+/-)',def:0,step:1}],
 compute:v=>{const n=xClamp(Math.round(v.count),1,20),s=xClamp(Math.round(v.sides),2,100);
  const rolls=[];for(let i=0;i<n;i++)rolls.push(1+Math.floor(Math.random()*s));
  const sum=rolls.reduce((a,b)=>a+b,0);
  return{main:['Total',String(sum+v.mod)],rows:[['Rolls',rolls.join(', ')],['Modifier',String(v.mod)],['Average roll',num2(sum/n)]],note:'Change any input to roll again.'};}},
{id:'tip-roulette',cat:'Fun',emoji:'🎡',name:'Tip Roulette',desc:'Let fate pick the tip percentage',fields:[
 {id:'bill',label:'Bill amount ($)',def:64,step:0.01},{id:'min',label:'Minimum tip (%)',def:10,slider:[0,30,1]},{id:'max',label:'Maximum tip (%)',def:30,slider:[5,60,1]}],
 compute:v=>{const lo=Math.min(v.min,v.max),hi=Math.max(v.min,v.max);
  const tipPct=Math.round(lo+Math.random()*(hi-lo));const tip=v.bill*tipPct/100;
  return{main:['Fate says tip',tipPct+'% = '+money(tip)],rows:[['Total with tip',money(v.bill+tip)]],note:'Change any input to spin again.'};}},
{id:'name-numerology',cat:'Fun',emoji:'🔮',name:'Name Numerology',desc:'Pythagorean life-path style number from a name',fields:[
 {id:'name',label:'Full name',type:'text',def:'Alex Morgan'}],
 compute:v=>{const letters=String(v.name).toUpperCase().replace(/[^A-Z]/g,'');
  let sum=0;for(const ch of letters)sum+=(ch.charCodeAt(0)-65)%9+1;
  let root=sum;while(root>9&&root!==11&&root!==22){root=String(root).split('').reduce((a,c)=>a+ +c,0);}
  const meanings={1:'Leader',2:'Peacemaker',3:'Creator',4:'Builder',5:'Explorer',6:'Caretaker',7:'Thinker',8:'Achiever',9:'Humanitarian',11:'Intuitive (master number)',22:'Master builder'};
  return{main:['Name number',String(root)],rows:[['Meaning',meanings[root]||'—'],['Letter sum before reducing',String(sum)],['Letters counted',String(letters.length)]],note:'For entertainment only.'};}},
{id:'zodiac-sign',cat:'Fun',emoji:'♌',name:'Zodiac Sign Finder',desc:'Sun sign from a birth date',fields:[
 {id:'d',label:'Birth date',type:'date',def:'1990-08-10'}],
 compute:v=>{const d=xDate(v.d);const md=(d.getMonth()+1)*100+d.getDate();
  const signs=[[120,'Capricorn ♑'],[219,'Aquarius ♒'],[320,'Pisces ♓'],[420,'Aries ♈'],[521,'Taurus ♉'],[621,'Gemini ♊'],[723,'Cancer ♋'],[823,'Leo ♌'],[923,'Virgo ♍'],[1023,'Libra ♎'],[1122,'Scorpio ♏'],[1222,'Sagittarius ♐'],[1232,'Capricorn ♑']];
  let sign='Capricorn ♑';for(const s of signs){if(md<s[0]){sign=s[1];break;}}
  return{main:['Zodiac sign',sign],rows:[['Birth date',xFmtD(d)]],note:'Tropical zodiac dates; cusp dates vary by year. For fun.'};}},
{id:'days-until-weekend',cat:'Fun',emoji:'🏖️',name:'Days Until Weekend',desc:'Countdown to Saturday',fields:[
 {id:'d',label:'From date',type:'date',def:'2026-12-30'}],
 compute:v=>{const d=xDate(v.d);const day=d.getDay();
  const toSat=(6-day+7)%7;const sat=xAddD(d,toSat);
  return{main:['Days until Saturday',day===6||day===0?'It IS the weekend 🎉':String(toSat)],rows:[['That date is a',['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][day]],['Next Saturday',xFmtD(sat)]]};}},
/* ---------- Converters ---------- */
{id:'shoe-size-converter',cat:'Converters',emoji:'👟',name:'Shoe Size Converter',desc:'US / UK / EU / cm shoe sizes',fields:[
 {id:'us',label:'US size',def:10,step:0.5,slider:[4,16,0.5]},
 {id:'who',label:'Sizing',type:'select',def:'men',options:[['men','Men'],['women','Women']]}],
 compute:v=>{const men=v.who==='men';const uk=men?v.us-0.5:v.us-2;const eu=men?v.us+33.5:v.us+31.5;
  const cm=men?24.5+(v.us-7)*0.85:22.5+(v.us-6)*0.85;
  return{main:['EU size',num2(eu)],rows:[['UK size',num2(uk)],['Foot length (approx)',num2(cm)+' cm'],['US size',num2(v.us)+' ('+(men?'men':'women')+')']],
   note:'Approximate — brands vary; foot length in cm is the most reliable.'};}},
{id:'clothing-size-rough',cat:'Converters',emoji:'👕',name:'Clothing Size (Rough)',desc:'US / UK / EU dress sizes',fields:[
 {id:'us',label:'US dress size',def:8,step:1,slider:[0,24,1]}],
 compute:v=>({main:['EU size',String(v.us+32)],rows:[['UK size',String(v.us+4)],['US size',String(v.us)],['Rough letter',v.us<=2?'XS':v.us<=6?'S':v.us<=10?'M':v.us<=14?'L':v.us<=18?'XL':'XXL']],
  note:'Very rough — sizing varies widely by brand.'})},
{id:'fuel-economy-converter',cat:'Converters',emoji:'⛽',name:'Fuel Economy Converter',desc:'MPG ↔ L/100km ↔ km/L',fields:[
 {id:'mpg',label:'Miles per gallon (US)',def:30,step:0.5,slider:[5,80,0.5]}],
 compute:v=>{const l100=xDiv(235.215,v.mpg);
  return{main:['Liters per 100 km',num2(l100)+' L/100km'],rows:[['Kilometers per liter',num2(xDiv(100,l100))+' km/L'],['MPG (imperial gallons)',num2(v.mpg*1.20095)],['Gallons per 100 miles',num2(xDiv(100,v.mpg))]]};}},
{id:'angle-converter',cat:'Converters',emoji:'📐',name:'Angle Converter',desc:'Degrees, radians, gradians, turns',fields:[
 {id:'deg',label:'Degrees',def:180,step:1,slider:[-720,720,1]}],
 compute:v=>({main:['Radians',num4(v.deg*Math.PI/180)+' rad'],rows:[['Gradians',num4(v.deg*200/180)+' gon'],['Turns / revolutions',num4(v.deg/360)],['Arcminutes',num2(v.deg*60)+'′'],['Slope grade',Math.abs(Math.cos(v.deg*Math.PI/180))<1e-9?'vertical':pct(Math.tan(v.deg*Math.PI/180)*100)]]})},
{id:'torque-converter',cat:'Converters',emoji:'🔩',name:'Torque Converter',desc:'lb-ft, Nm, kg·m and in-lb',fields:[
 {id:'lbft',label:'Torque (lb-ft)',def:100,step:1}],
 compute:v=>({main:['Newton-meters',num2(v.lbft*1.35582)+' Nm'],rows:[['Inch-pounds',num2(v.lbft*12)+' in-lb'],['Kilogram-meters',num2(v.lbft*0.138255)+' kg·m'],['Foot-pounds',num2(v.lbft)+' lb-ft']]})},
/* ---------- School & Other ---------- */
{id:'reading-speed-test',cat:'School & Other',emoji:'📖',name:'Reading Speed Estimator',desc:'Time to finish a book at your pace',fields:[
 {id:'pages',label:'Pages in book',def:320,slider:[10,2000,10]},{id:'wpp',label:'Words per page',def:300,slider:[100,600,10]},
 {id:'wpm',label:'Your reading speed (words/min)',def:250,slider:[50,1000,10]},{id:'perDay',label:'Minutes reading per day',def:30,slider:[5,240,5]}],
 compute:v=>{const words=v.pages*v.wpp,mins=xDiv(words,v.wpm);
  return{main:['Days to finish',num2(xDiv(mins,v.perDay))],rows:[['Total words',num2(words)],['Total reading time',num2(mins/60)+' hours'],['Pages per day',num2(xDiv(v.pages,xDiv(mins,v.perDay)))]]};}},
{id:'flashcard-study-planner',cat:'School & Other',emoji:'🗂️',name:'Study Session Planner',desc:'Pomodoro-style plan for a study goal',fields:[
 {id:'hours',label:'Hours available',def:3,step:0.5,slider:[0.5,12,0.5]},{id:'focus',label:'Focus block (minutes)',def:25,slider:[10,90,5]},
 {id:'brk',label:'Break (minutes)',def:5,slider:[1,30,1]}],
 compute:v=>{const total=v.hours*60,cycle=v.focus+v.brk;const sessions=Math.floor(total/cycle);
  const focusMins=sessions*v.focus;
  return{main:['Focus sessions',String(sessions)],rows:[['Total focused time',num2(focusMins/60)+' hours'],['Total break time',num2(sessions*v.brk)+' minutes'],['Leftover minutes',num2(total-sessions*cycle)]]};}},
{id:'typing-speed-estimator',cat:'School & Other',emoji:'⌨️',name:'Typing Time Estimator',desc:'Time to type a document at your WPM',fields:[
 {id:'words',label:'Words to type',def:1500,slider:[100,20000,100]},{id:'wpm',label:'Typing speed (WPM)',def:45,slider:[10,150,1]}],
 compute:v=>{const mins=xDiv(v.words,v.wpm);
  return{main:['Typing time',num2(mins)+' minutes'],rows:[['In hours',num2(mins/60)],['Characters (approx, 5/word)',num2(v.words*5)],['Pages (500 words/page)',num2(v.words/500)]]};}}
);
