#!/usr/bin/env node
/* Leoport Calculators SEO generator.
   Builds one static landing page per calculator in EN + ES from the live
   registry (app.js + calcs-extra.js) and i18n.js dictionary, plus hub
   listing pages, sitemap.xml (with hreflang) and robots.txt.
   Run: node seo-build.js   (also wired as Vercel buildCommand)
   Generated output: calc/, es/, calculators/, sitemap.xml, robots.txt, seo.css
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = __dirname;
const SITE = 'https://leoport-calculators.vercel.app';
const TODAY = new Date().toISOString().slice(0, 10);

/* ---------- load registry + i18n in a sandbox ---------- */
function loadRegistry() {
  const s = { console };
  s.window = s; s.self = s; s.globalThis = s;
  s.document = { querySelector: () => null, querySelectorAll: () => [], addEventListener: () => {}, body: { dataset: {} } };
  s.localStorage = { getItem: () => null, setItem: () => {} };
  s.navigator = { language: 'en' };
  s.location = { hash: '', search: '' };
  vm.createContext(s);
  const run = f => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), s, { filename: f });
  run('calc-core.js');
  run('i18n.js');
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8') + '\n;globalThis.__CALCS = CALCS;', s, { filename: 'app.js' });
  run('calcs-extra.js');
  return { calcs: s.__CALCS, i18n: s.I18N };
}
const { calcs, i18n } = loadRegistry();
if (!calcs || calcs.length < 100) throw new Error('Registry load failed: ' + (calcs && calcs.length));

const esc = v => String(v == null ? '' : v)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const stripEmoji = v => String(v).replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').trim();

function tr(lang, str) {
  if (lang === 'en' || str == null) return str;
  i18n.setLang('es');
  return i18n.t(String(str));
}

/* Worked example from the calculator's own default inputs + compute(). */
function example(c, lang) {
  if (!c.compute || !c.fields || !c.fields.length) return null;
  const v = {};
  c.fields.forEach(f => { v[f.id] = f.def; });
  i18n.setLang(lang);
  try {
    const r = c.compute(v);
    if (!r || !r.main) return null;
    const rows = (r.rows || []).filter(row => row && row[1] != null && String(row[1]).trim() !== '');
    return {
      inputs: c.fields.map(f => [tr(lang, f.label), displayVal(f, lang)]),
      main: [tr(lang, r.main[0]), String(r.main[1])],
      rows: rows.slice(0, 6).map(row => [tr(lang, row[0]), String(row[1])]),
    };
  } catch (e) { return null; }
}
function displayVal(f, lang) {
  if (f.type === 'select' && f.options) {
    const o = f.options.find(o => String(o[0]) === String(f.def));
    if (o) return tr(lang, o[1]);
  }
  const n = Number(f.def);
  if (isFinite(n) && String(f.def).trim() !== '') {
    return n.toLocaleString(lang === 'es' ? 'es-MX' : 'en-US', { maximumFractionDigits: 4 });
  }
  return String(f.def == null ? '' : f.def);
}

/* ---------- copy templates ---------- */
const CAT_METHOD = {
  'Money': {
    en: 'Money calculators use standard amortization and compound-growth math: interest accrues on the remaining balance each period, payments are applied first to interest and then to principal, and growth compounds at the frequency you choose. Results are estimates based on the rate and term you enter — real loans and accounts add fees, taxes, and rate changes.',
    es: 'Las calculadoras de dinero usan matemáticas estándar de amortización y crecimiento compuesto: el interés se acumula sobre el saldo restante en cada período, los pagos se aplican primero al interés y luego al capital, y el crecimiento se compone con la frecuencia que elija. Los resultados son estimaciones según la tasa y el plazo que ingrese; los préstamos y cuentas reales agregan cargos, impuestos y cambios de tasa.' },
  'Math': {
    en: 'Math calculators apply the standard formulas taught in algebra, geometry, trigonometry, and statistics, computed at full precision and rounded only for display. Check the worked example below to see exactly which values go in and what comes out.',
    es: 'Las calculadoras de matemáticas aplican las fórmulas estándar de álgebra, geometría, trigonometría y estadística, calculadas con precisión completa y redondeadas solo para mostrarse. Revise el ejemplo resuelto para ver exactamente qué valores entran y qué resultado sale.' },
  'Trade & Home': {
    en: 'Trade and home calculators use the rules of thumb and code-style formulas working technicians use for quick estimates — area and volume geometry, Ohm\'s law and voltage-drop math, BTU-per-square-foot sizing, and material coverage rates. They are planning estimates: verify against local code, manufacturer specs, and a proper load calculation before buying material or starting work.',
    es: 'Las calculadoras de oficios y hogar usan las reglas prácticas y fórmulas que los técnicos usan para estimaciones rápidas: geometría de áreas y volúmenes, ley de Ohm y caída de voltaje, tamaño en BTU por pie cuadrado y tasas de cobertura de materiales. Son estimaciones de planificación: verifique contra el código local, las especificaciones del fabricante y un cálculo de carga adecuado antes de comprar material o empezar el trabajo.' },
  'Health & Date': {
    en: 'Health and date calculators use widely published formulas and calendar arithmetic — for example BMI from height and weight, BMR equations, and day-count math between dates. They are educational estimates, not medical advice; talk to a clinician about your own numbers.',
    es: 'Las calculadoras de salud y fechas usan fórmulas publicadas ampliamente y aritmética de calendario; por ejemplo, el IMC a partir de estatura y peso, ecuaciones de metabolismo basal y conteo de días entre fechas. Son estimaciones educativas, no asesoría médica; hable con un profesional de salud sobre sus propios números.' },
  'Converters': {
    en: 'Converters multiply by the exact defined conversion factor between units (for example 1 inch = 2.54 cm exactly) and round only for display, so converting back and forth does not drift.',
    es: 'Los convertidores multiplican por el factor de conversión exacto definido entre unidades (por ejemplo, 1 pulgada = 2.54 cm exactamente) y redondean solo para mostrar, de modo que convertir de ida y vuelta no acumula error.' },
  'School & Other': {
    en: 'School calculators follow the common conventions used by teachers and students — grade-point scales, study-time planning blocks, and reading/typing speed arithmetic — so you can plan homework and study sessions with realistic numbers.',
    es: 'Las calculadoras escolares siguen las convenciones comunes de maestros y estudiantes: escalas de promedio, bloques de planificación de estudio y aritmética de velocidad de lectura y escritura, para planear tareas y sesiones de estudio con números realistas.' },
  'Auto': {
    en: 'Auto calculators use standard drivetrain and tire geometry — gear ratios, tire circumference, horsepower/torque relations, and charging-time arithmetic. Treat results as planning estimates and confirm fitment and ratings with the vehicle and part manufacturers.',
    es: 'Las calculadoras de autos usan geometría estándar de transmisión y llantas: relaciones de engranaje, circunferencia de llanta, relaciones de potencia y torque, y aritmética de tiempo de carga. Trate los resultados como estimaciones de planificación y confirme compatibilidad y capacidades con los fabricantes del vehículo y de la pieza.' },
  'Cooking': {
    en: 'Cooking calculators scale recipes by ratio, convert oven temperatures between Fahrenheit and Celsius, and work out hydration and brew ratios by weight — the same math bakers and baristas use, so flavor and texture stay consistent at any batch size.',
    es: 'Las calculadoras de cocina escalan recetas por proporción, convierten temperaturas de horno entre Fahrenheit y Celsius, y calculan hidratación y proporciones de café por peso: las mismas matemáticas que usan panaderos y baristas, para que el sabor y la textura se mantengan en cualquier tamaño de lote.' },
  'Fun': {
    en: 'Fun calculators are for entertainment — playful formulas and random draws, clearly labeled. Enjoy the result, share it, and do not make life decisions on it.',
    es: 'Las calculadoras divertidas son para entretenimiento: fórmulas juguetonas y sorteos aleatorios, claramente etiquetados. Disfrute el resultado, compártalo y no tome decisiones de vida con base en él.' },
};
const DISCLAIMER_CATS = new Set(['Money', 'Health & Date', 'Trade & Home', 'Auto']);

const L = {
  en: {
    brand: 'Leoport Calculators', tagline: '182 free calculators in one device — by Leoport Industries 🦁',
    home: 'All calculators', open: '▶ Open this calculator', openNote: 'Free, no sign-up. Works on phone, tablet, and computer.',
    what: 'What this calculator does', how: 'How to use it', example: 'Worked example',
    method: 'Formula & method', faq: 'Frequently asked questions', related: 'Related calculators',
    inputs: 'Inputs', result: 'Result', category: 'Category',
    stepOpen: name => `Open the ${name} in the Leoport device (button above).`,
    stepEnter: f => `Enter your ${f}.`,
    stepCustom: 'Use the on-screen controls for this calculator — results update live as you change values.',
    stepRead: main => `Read your result: ${main}. The detail rows under it break the number down.`,
    stepAdjust: 'Adjust any value and watch the result update instantly — try a few scenarios before you decide.',
    whatBody: (name, desc, cat, fields) =>
      `The ${name} gives you: ${desc.charAt(0).toLowerCase() + desc.slice(1)}. It is one of 182 free tools in the Leoport Calculators device, in the ${cat} category.` +
      (fields.length ? ` You enter ${fields.length} value${fields.length === 1 ? '' : 's'} — ${fields.join(', ')} — and the result updates live as you type, with a breakdown under the main number.` : ' It opens ready to use in the Leoport device, with live results as you work.'),
    faqFreeQ: name => `Is the ${name} free?`,
    faqFreeA: 'Yes. Every Leoport calculator is free with no sign-up, no account, and no download. It runs in your browser on phone, tablet, Mac, or Windows.',
    faqInputsQ: name => `What do I need to use the ${name}?`,
    faqInputsA: fields => fields.length
      ? `Just ${fields.join(', ')}. The calculator starts with example values filled in, so you can see how it works before entering your own numbers.`
      : 'Nothing to prepare — open it and start; example values are filled in so you can see how it works.',
    faqAccQ: 'How accurate is the result?',
    faqAccA: 'The math is exact for the inputs you enter; the result is only as good as those inputs. Treat it as a planning estimate and confirm important decisions with the relevant professional, lender, clinician, or code book.',
    faqLangQ: '¿Está disponible en español?',
    faqLangA: 'Sí. Use the EN | ES switch on the device, or open the Spanish version of this page — every calculator, label, and result is fully translated.',
    disclaimer: 'Estimates only — not financial, medical, or engineering advice.',
    footer: 'Leoport Industries — Human Excellence, Engineered. Body. Mind. Machine. Shield.',
    otherLang: 'Versión en español', titleSuffix: 'Free Online Calculator | Leoport',
    metaDesc: (name, desc) => `${name}: ${desc}. Free online calculator, no sign-up, English & Spanish. Part of 182 free Leoport calculators.`,
    hubTitle: 'All 182 Free Calculators | Leoport Calculators',
    hubDesc: 'Browse all 182 free Leoport calculators by category: money, math, trade & home, health & date, converters, school, auto, cooking, and fun. English & Spanish, no sign-up.',
    hubH1: 'All 182 free calculators',
    hubIntro: 'Every calculator below opens in the Leoport device — free, no sign-up, in English and Spanish. Pick a category or jump straight to the tool you need.',
  },
  es: {
    brand: 'Calculadoras Leoport', tagline: '182 calculadoras gratis en un dispositivo — de Leoport Industries 🦁',
    home: 'Todas las calculadoras', open: '▶ Abrir esta calculadora', openNote: 'Gratis, sin registro. Funciona en teléfono, tableta y computadora.',
    what: 'Qué hace esta calculadora', how: 'Cómo usarla', example: 'Ejemplo resuelto',
    method: 'Fórmula y método', faq: 'Preguntas frecuentes', related: 'Calculadoras relacionadas',
    inputs: 'Datos de entrada', result: 'Resultado', category: 'Categoría',
    stepOpen: name => `Abra la ${name} en el dispositivo Leoport (botón de arriba).`,
    stepEnter: f => `Ingrese su valor de ${f}.`,
    stepCustom: 'Use los controles en pantalla de esta calculadora; los resultados se actualizan en vivo al cambiar valores.',
    stepRead: main => `Lea su resultado: ${main}. Las filas de detalle debajo desglosan el número.`,
    stepAdjust: 'Ajuste cualquier valor y vea el resultado actualizarse al instante; pruebe varios escenarios antes de decidir.',
    whatBody: (name, desc, cat, fields) =>
      `La ${name} le da: ${desc.charAt(0).toLowerCase() + desc.slice(1)}. Es una de 182 herramientas gratis en el dispositivo de Calculadoras Leoport, en la categoría ${cat}.` +
      (fields.length ? ` Usted ingresa ${fields.length} valor${fields.length === 1 ? '' : 'es'} — ${fields.join(', ')} — y el resultado se actualiza en vivo mientras escribe, con un desglose bajo el número principal.` : ' Se abre lista para usar en el dispositivo Leoport, con resultados en vivo mientras trabaja.'),
    faqFreeQ: name => `¿La ${name} es gratis?`,
    faqFreeA: 'Sí. Todas las calculadoras Leoport son gratis, sin registro, sin cuenta y sin descargar nada. Funcionan en su navegador en teléfono, tableta, Mac o Windows.',
    faqInputsQ: name => `¿Qué necesito para usar la ${name}?`,
    faqInputsA: fields => fields.length
      ? `Solo ${fields.join(', ')}. La calculadora empieza con valores de ejemplo, para que vea cómo funciona antes de ingresar sus propios números.`
      : 'Nada que preparar: ábrala y empiece; trae valores de ejemplo para que vea cómo funciona.',
    faqAccQ: '¿Qué tan exacto es el resultado?',
    faqAccA: 'Las matemáticas son exactas para los datos que ingrese; el resultado depende de esos datos. Trátelo como una estimación de planificación y confirme decisiones importantes con el profesional, prestamista, médico o código correspondiente.',
    faqLangQ: 'Is it available in English?',
    faqLangA: 'Yes. Use the EN | ES switch on the device, or open the English version of this page — every calculator, label, and result is fully translated.',
    disclaimer: 'Solo estimaciones: no es asesoría financiera, médica ni de ingeniería.',
    footer: 'Leoport Industries — Excelencia Humana, Diseñada. Cuerpo. Mente. Máquina. Escudo.',
    otherLang: 'English version', titleSuffix: 'Calculadora gratis en línea | Leoport',
    metaDesc: (name, desc) => `${name}: ${desc}. Calculadora gratis en línea, sin registro, en español e inglés. Parte de 182 calculadoras gratis de Leoport.`,
    hubTitle: 'Las 182 calculadoras gratis | Calculadoras Leoport',
    hubDesc: 'Explore las 182 calculadoras gratis de Leoport por categoría: dinero, matemáticas, oficios y hogar, salud y fechas, convertidores, escuela, autos, cocina y diversión. En español e inglés, sin registro.',
    hubH1: 'Las 182 calculadoras gratis',
    hubIntro: 'Cada calculadora de abajo se abre en el dispositivo Leoport: gratis, sin registro, en español e inglés. Elija una categoría o vaya directo a la herramienta que necesita.',
  },
};

const CSS = `*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#0b1e3a;color:#eaf2ff;line-height:1.6}
a{color:#57c8ff}header{background:#081630;border-bottom:3px solid #ffb020;padding:14px 20px}
.brand{font-weight:800;font-size:20px;color:#fff;text-decoration:none}.tag{color:#9fc3ee;font-size:14px}
main{max-width:820px;margin:0 auto;padding:24px 20px 48px}h1{font-size:32px;line-height:1.2;margin:10px 0}
h2{color:#ffb020;margin-top:34px}.crumb{font-size:14px;color:#9fc3ee}
.cta{display:inline-block;background:#ffb020;color:#081630;font-weight:800;padding:14px 26px;border-radius:12px;text-decoration:none;font-size:18px;margin:14px 0 4px}
.note{color:#9fc3ee;font-size:14px}table{border-collapse:collapse;width:100%;margin:12px 0;background:#10294f;border-radius:10px;overflow:hidden}
td,th{padding:9px 14px;text-align:left;border-bottom:1px solid #1d3d6e}td:last-child{text-align:right;font-weight:700}
tr.main td{background:#ffb020;color:#081630;font-size:18px}
.card{background:#10294f;border:1px solid #1d3d6e;border-radius:12px;padding:6px 20px;margin:14px 0}
.rel{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;padding:0;list-style:none}
.rel a{display:block;background:#10294f;border:1px solid #1d3d6e;border-radius:10px;padding:12px 14px;text-decoration:none;color:#eaf2ff}
.rel a:hover{border-color:#ffb020}.rel small{display:block;color:#9fc3ee}
footer{border-top:1px solid #1d3d6e;padding:20px;text-align:center;color:#9fc3ee;font-size:14px}
.cat{margin-top:30px}.hubgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px;padding:0;list-style:none}
.hubgrid a{display:block;background:#10294f;border:1px solid #1d3d6e;border-radius:10px;padding:12px 14px;text-decoration:none;color:#eaf2ff}
.hubgrid small{display:block;color:#9fc3ee}`;

function head({ lang, title, desc, url, altUrl, jsonld }) {
  const other = lang === 'en' ? 'es' : 'en';
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="${lang}" href="${url}">
<link rel="alternate" hreflang="${other}" href="${altUrl}">
<link rel="alternate" hreflang="x-default" href="${lang === 'en' ? url : altUrl}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Leoport Calculators">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:locale" content="${lang === 'es' ? 'es_MX' : 'en_US'}">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🦁</text></svg>">
<link rel="stylesheet" href="/seo.css">
<script type="application/ld+json">${JSON.stringify(jsonld)}</script>
</head>`;
}

function page(c, lang, related) {
  const t = L[lang];
  const name = tr(lang, c.name), desc = tr(lang, c.desc), cat = tr(lang, c.cat);
  const fields = (c.fields || []).map(f => tr(lang, f.label));
  const url = lang === 'en' ? `${SITE}/calc/${c.id}/` : `${SITE}/es/calc/${c.id}/`;
  const altUrl = lang === 'en' ? `${SITE}/es/calc/${c.id}/` : `${SITE}/calc/${c.id}/`;
  const hubUrl = lang === 'en' ? '/calculators/' : '/es/calculadoras/';
  const deep = lang === 'es' ? `/?lang=es#/calc/${c.id}` : `/#/calc/${c.id}`;
  const ex = example(c, lang);
  const title = `${stripEmoji(name)} — ${t.titleSuffix}`;
  const metaDesc = t.metaDesc(stripEmoji(name), desc);
  const faqs = [
    [t.faqFreeQ(stripEmoji(name)), t.faqFreeA],
    [t.faqInputsQ(stripEmoji(name)), t.faqInputsA(fields.map(f => f.toLowerCase()))],
    [t.faqAccQ, t.faqAccA],
    [t.faqLangQ, t.faqLangA],
  ];
  const jsonld = [
    { '@context': 'https://schema.org', '@type': 'WebApplication', name: stripEmoji(name), description: desc,
      url, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any (web browser)',
      inLanguage: lang, isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@type': 'Organization', name: 'Leoport Industries', url: SITE } },
    { '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: t.brand, item: SITE + hubUrl },
      { '@type': 'ListItem', position: 2, name: cat, item: SITE + hubUrl },
      { '@type': 'ListItem', position: 3, name: stripEmoji(name), item: url } ] },
  ];
  const steps = [t.stepOpen(stripEmoji(name))];
  if (fields.length) fields.forEach(f => steps.push(t.stepEnter(f.toLowerCase())));
  else steps.push(t.stepCustom);
  steps.push(t.stepRead(ex ? String(ex.main[0]).toLowerCase() : t.result.toLowerCase()));
  steps.push(t.stepAdjust);

  const exHtml = ex ? `<h2>${t.example}</h2>
<p>${lang === 'es' ? 'Con los valores de ejemplo que trae la calculadora:' : 'Using the example values the calculator starts with:'}</p>
<table><tr><th>${t.inputs}</th><th></th></tr>
${ex.inputs.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('\n')}
<tr class="main"><td>${esc(ex.main[0])}</td><td>${esc(ex.main[1])}</td></tr>
${ex.rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('\n')}
</table>` : '';

  return `${head({ lang, title, desc: metaDesc, url, altUrl, jsonld })}
<body>
<header><a class="brand" href="/">🦁 ${t.brand}</a><div class="tag">${t.tagline}</div></header>
<main>
<nav class="crumb"><a href="${hubUrl}">${t.home}</a> › ${esc(cat)} › ${esc(stripEmoji(name))} · <a href="${altUrl}">${t.otherLang}</a></nav>
<h1>${esc(c.emoji || '🧮')} ${esc(stripEmoji(name))}</h1>
<p>${esc(desc)}.</p>
<a class="cta" href="${deep}">${t.open}</a>
<div class="note">${t.openNote}</div>
<h2>${t.what}</h2>
<p>${esc(t.whatBody(stripEmoji(name), desc, cat, fields.map(f => f.toLowerCase())))}</p>
<h2>${t.how}</h2>
<ol>${steps.map(s => `<li>${esc(s)}</li>`).join('\n')}</ol>
${exHtml}
<h2>${t.method}</h2>
<p>${esc((CAT_METHOD[c.cat] || CAT_METHOD.Math)[lang])}</p>
${DISCLAIMER_CATS.has(c.cat) ? `<p class="note">${t.disclaimer}</p>` : ''}
<h2>${t.faq}</h2>
${faqs.map(([q, a]) => `<div class="card"><h3>${esc(q)}</h3><p>${esc(a)}</p></div>`).join('\n')}
<h2>${t.related}</h2>
<ul class="rel">
${related.map(r => `<li><a href="${lang === 'en' ? `/calc/${r.id}/` : `/es/calc/${r.id}/`}">${esc(r.emoji || '🧮')} ${esc(stripEmoji(tr(lang, r.name)))}<small>${esc(tr(lang, r.desc))}</small></a></li>`).join('\n')}
</ul>
<p><a href="${hubUrl}">← ${t.home}</a></p>
</main>
<footer>${t.footer}<br><a href="/">${t.brand}</a> · <a href="${hubUrl}">${t.home}</a> · <a href="${altUrl}">${t.otherLang}</a></footer>
</body>
</html>
`;
}

function hub(lang) {
  const t = L[lang];
  const url = lang === 'en' ? `${SITE}/calculators/` : `${SITE}/es/calculadoras/`;
  const altUrl = lang === 'en' ? `${SITE}/es/calculadoras/` : `${SITE}/calculators/`;
  const cats = [...new Set(calcs.map(c => c.cat))];
  const sections = cats.map(cat => {
    const items = calcs.filter(c => c.cat === cat);
    return `<h2 class="cat">${esc(tr(lang, cat))} (${items.length})</h2>
<ul class="hubgrid">
${items.map(c => `<li><a href="${lang === 'en' ? `/calc/${c.id}/` : `/es/calc/${c.id}/`}">${esc(c.emoji || '🧮')} ${esc(stripEmoji(tr(lang, c.name)))}<small>${esc(tr(lang, c.desc))}</small></a></li>`).join('\n')}
</ul>`;
  }).join('\n');
  const jsonld = [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: t.hubTitle,
    description: t.hubDesc, url, inLanguage: lang,
    publisher: { '@type': 'Organization', name: 'Leoport Industries', url: SITE } }];
  return `${head({ lang, title: t.hubTitle, desc: t.hubDesc, url, altUrl, jsonld })}
<body>
<header><a class="brand" href="/">🦁 ${t.brand}</a><div class="tag">${t.tagline}</div></header>
<main>
<nav class="crumb"><a href="/">${t.brand}</a> › ${t.home} · <a href="${altUrl}">${t.otherLang}</a></nav>
<h1>🧮 ${t.hubH1}</h1>
<p>${t.hubIntro}</p>
<a class="cta" href="${lang === 'es' ? '/?lang=es' : '/'}">${t.open}</a>
${sections}
</main>
<footer>${t.footer}<br><a href="/">${t.brand}</a> · <a href="${altUrl}">${t.otherLang}</a></footer>
</body>
</html>
`;
}

/* ---------- write everything ---------- */
function write(rel, content) {
  const p = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
}
write('seo.css', CSS);
let count = 0;
for (const c of calcs) {
  const sameCat = calcs.filter(x => x.cat === c.cat && x.id !== c.id);
  const idx = sameCat.findIndex(x => x.id > c.id);
  const related = [];
  for (let i = 0; i < Math.min(6, sameCat.length); i++) related.push(sameCat[(Math.max(0, idx) + i) % sameCat.length]);
  write(`calc/${c.id}/index.html`, page(c, 'en', related));
  write(`es/calc/${c.id}/index.html`, page(c, 'es', related));
  count += 2;
}
write('calculators/index.html', hub('en'));
write('es/calculadoras/index.html', hub('es'));
count += 2;

const urls = [
  { en: `${SITE}/`, es: `${SITE}/?lang=es`, pri: '1.0' },
  { en: `${SITE}/calculators/`, es: `${SITE}/es/calculadoras/`, pri: '0.9' },
  ...calcs.map(c => ({ en: `${SITE}/calc/${c.id}/`, es: `${SITE}/es/calc/${c.id}/`, pri: '0.8' })),
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.flatMap(u => [u.en, u.es].map(loc => `  <url>
    <loc>${loc}</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${u.pri}</priority>
    <xhtml:link rel="alternate" hreflang="en" href="${u.en}"/>
    <xhtml:link rel="alternate" hreflang="es" href="${u.es}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${u.en}"/>
  </url>`)).join('\n')}
</urlset>
`;
write('sitemap.xml', sitemap);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`SEO build: ${calcs.length} calculators, ${count} pages, sitemap ${urls.length * 2} URLs`);
