'use strict';
/* Leoport CALC-150 device shell: playlist + LCD screen + keypad over the CALCS registry. */
const t = s => window.I18N ? I18N.t(s) : s;
const parseNum = v => { if(typeof v==='number') return v; let x=String(v).trim().replace(/\s/g,''); if(x.includes(',')&&x.includes('.')) x = x.lastIndexOf(',')>x.lastIndexOf('.') ? x.replace(/\./g,'').replace(',','.') : x.replace(/,/g,''); else if(x.includes(',')) x=x.replace(',','.'); return parseFloat(x); };
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = {
  get favs(){ try{return JSON.parse(localStorage.getItem('calcFavs')||'[]')}catch(e){return[]} },
  set favs(v){ localStorage.setItem('calcFavs', JSON.stringify(v)); },
  get skin(){ return localStorage.getItem('calcSkin') || 'classic'; },
  set skin(v){ localStorage.setItem('calcSkin', v); },
  get sound(){ return localStorage.getItem('calcSound') !== 'off'; },
  set sound(v){ localStorage.setItem('calcSound', v ? 'on' : 'off'); }
};

/* ---------- click sounds ---------- */
let audioCtx = null;
function click(freq){
  if(!store.sound) return;
  try{
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = 'square'; o.frequency.value = freq || 1400;
    g.gain.setValueAtTime(0.04, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.05);
    o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + 0.06);
  }catch(e){}
}
function applySkin(){
  document.body.dataset.skin = store.skin;
  document.querySelectorAll('.skin-dot').forEach(d =>
    d.setAttribute('aria-pressed', String(d.dataset.skin === store.skin)));
}
document.querySelectorAll('.skin-dot').forEach(d =>
  d.addEventListener('click', () => { store.skin = d.dataset.skin; applySkin(); click(900); }));
const soundBtn = $('#soundBtn');
function applySound(){ soundBtn.textContent = store.sound ? '🔊' : '🔇';
  soundBtn.setAttribute('aria-pressed', String(store.sound)); }
soundBtn.addEventListener('click', () => { store.sound = !store.sound; applySound(); click(1200); });
applySkin(); applySound();

/* ---------- playlist ---------- */
const cats = ['All', 'Favorites', ...new Set(CALCS.map(c => c.cat))];
let activeCat = 'All', query = '', currentId = null;
function drawChips(){
  $('#playlistCount').textContent = CALCS.length + ' ' + t('calculators');
  $('#catChips').innerHTML = cats.map(c =>
    `<button class="chip" data-cat="${esc(c)}" aria-pressed="${c===activeCat}">${esc(t(c))}</button>`).join('');
  document.querySelectorAll('#catChips .chip').forEach(ch => ch.addEventListener('click', () => {
    activeCat = ch.dataset.cat; click(1000);
    document.querySelectorAll('#catChips .chip').forEach(x => x.setAttribute('aria-pressed', String(x === ch)));
    drawPlaylist();
  }));
}
$('#search').addEventListener('input', e => { query = e.target.value.trim().toLowerCase(); drawPlaylist(); });

function visibleCalcs(){
  const favs = store.favs;
  return CALCS.filter(c => {
    if(activeCat === 'Favorites' && !favs.includes(c.id)) return false;
    if(activeCat !== 'All' && activeCat !== 'Favorites' && c.cat !== activeCat) return false;
    const hay = (c.name + ' ' + c.desc + ' ' + c.cat + ' ' + t(c.name) + ' ' + t(c.desc) + ' ' + t(c.cat)).toLowerCase();
    return query.split(/\s+/).every(w => hay.includes(w));
  });
}
function drawPlaylist(){
  const favs = store.favs, list = visibleCalcs();
  if(!list.length){ $('#playlistScroll').innerHTML = `<p class="empty">${esc(t('No calculators match. Try another search.'))}</p>`; return; }
  const byCat = {}; list.forEach(c => { (byCat[c.cat] = byCat[c.cat] || []).push(c); });
  $('#playlistScroll').innerHTML = Object.keys(byCat).map(k => `
    <h2 class="cat-title">${esc(t(k))} <span>(${byCat[k].length})</span></h2>
    ${byCat[k].map(c => `<a class="track${c.id===currentId?' active':''}" href="#/calc/${c.id}" data-track="${c.id}">
      <span class="track-emoji" aria-hidden="true">${c.emoji}</span>
      <span class="track-text"><span class="track-name">${esc(t(c.name))}</span>
      <span class="track-desc">${esc(t(c.desc))}</span></span>
      ${c.id===currentId ? '<span class="now" aria-label="' + esc(t('Now playing')) + '">▶</span>' : ''}
      <button class="fav-btn ${favs.includes(c.id)?'on':''}" data-fav="${c.id}" type="button"
        aria-label="${esc(t('Favorite'))} ${esc(t(c.name))}" aria-pressed="${favs.includes(c.id)}">${favs.includes(c.id)?'★':'☆'}</button>
    </a>`).join('')}`).join('');
  document.querySelectorAll('[data-fav]').forEach(b => b.addEventListener('click', e => {
    e.preventDefault(); e.stopPropagation(); toggleFav(b.dataset.fav);
  }));
  document.querySelectorAll('[data-track]').forEach(a =>
    a.addEventListener('click', () => { click(1100); closePlaylistMobile(); }));
  const act = document.querySelector('.track.active');
  if(act) act.scrollIntoView({ block: 'nearest' });
}
function toggleFav(id){
  const f = store.favs;
  store.favs = f.includes(id) ? f.filter(x => x !== id) : [...f, id];
  click(1600); drawPlaylist(); syncFavBtn();
}
function syncFavBtn(){
  const on = store.favs.includes(currentId);
  $('#favBtn').textContent = on ? '★' : '☆';
  $('#favBtn').setAttribute('aria-pressed', String(on));
}

/* ---------- playlist drawer (phone) ---------- */
const playlist = $('#playlist');
function closePlaylistMobile(){ playlist.classList.remove('open'); }
$('#playlistToggle').addEventListener('click', () => { playlist.classList.toggle('open'); click(1000); });
$('#listBtn').addEventListener('click', () => {
  if(window.innerWidth <= 820) playlist.classList.toggle('open');
  else $('#search').focus();
  click(1000);
});

/* ---------- screen: calculator rendering ---------- */
let lastText = '', lastFocusedField = null;
function fieldHtml(f){
  const id = 'f_' + f.id;
  if(f.type === 'select') return `<div class="field"><label for="${id}">${esc(t(f.label))}</label>
    <select id="${id}" data-field="${f.id}">${f.options.map(o =>
      `<option value="${esc(o[0])}"${String(o[0])===String(f.def)?' selected':''}>${esc(t(o[1]))}</option>`).join('')}</select></div>`;
  if(f.type === 'date') return `<div class="field"><label for="${id}">${esc(t(f.label))}</label>
    <input id="${id}" data-field="${f.id}" type="date" value="${esc(f.def)}"></div>`;
  if(f.type === 'textarea') return `<div class="field"><label for="${id}">${esc(t(f.label))}</label>
    <textarea id="${id}" data-field="${f.id}" rows="3">${esc(f.def)}</textarea></div>`;
  if(f.type === 'text') return `<div class="field"><label for="${id}">${esc(t(f.label))}</label>
    <input id="${id}" data-field="${f.id}" type="text" value="${esc(f.def)}" autocomplete="off"></div>`;
  return `<div class="field"><label for="${id}">${esc(t(f.label))}${f.hint?` <span class="hint">(${esc(t(f.hint))})</span>`:''}</label>
    <input id="${id}" data-field="${f.id}" type="text" inputmode="decimal" data-num="1" value="${f.def}" step="${f.step||'any'}">
    ${f.slider?`<input type="range" data-slider="${f.id}" min="${f.slider[0]}" max="${f.slider[1]}" step="${f.slider[2]}" value="${f.def}" aria-label="${esc(t(f.label))} ${esc(t('slider'))}">`:''}
  </div>`;
}
function showResult(res){
  res = { main:[t(res.main[0]), t(String(res.main[1]))],
    rows:(res.rows||[]).map(r => [t(r[0]), t(String(r[1]))]),
    note: res.note ? t(res.note) : res.note };
  lastText = res.main[0] + ': ' + res.main[1] + '\n' + (res.rows||[]).map(r => r[0] + ': ' + r[1]).join('\n');
  $('#results').innerHTML = `<div class="result-main"><div class="label">${esc(res.main[0])}</div>
    <div class="value">${esc(res.main[1])}</div></div>
    ${res.rows && res.rows.length ? `<div class="rows">${res.rows.map(r =>
      `<div class="row"><span class="k">${esc(r[0])}</span><span class="v">${esc(r[1])}</span></div>`).join('')}</div>` : ''}
    ${res.note ? `<p class="note">${esc(res.note)}</p>` : ''}`;
}
function renderCalc(calc){
  currentId = calc.id;
  document.title = t(calc.name) + ' — Leoport Calculators';
  $('#screenHead').innerHTML = `<span class="screen-title">${calc.emoji} ${esc(t(calc.name))}</span>
    <small>${esc(t(calc.cat))} · ${CALCS.indexOf(calc)+1}/${CALCS.length}</small>`;
  $('#app').innerHTML = `
    <p class="screen-desc">${esc(t(calc.desc))}</p>
    <form id="calcForm">${calc.custom ? '' : calc.fields.map(fieldHtml).join('')}
      ${calc.custom ? '' : '<div class="btn-row"><button class="btn btn-ghost" type="button" id="resetBtn">' + esc(t('Reset')) + '</button></div>'}
    </form>
    <div id="customInputs"></div>
    <section aria-label="${esc(t('Results'))}" aria-live="polite"><div id="results"></div></section>`;
  $('#app').scrollTop = 0;
  lastFocusedField = null;
  document.querySelectorAll('#app input, #app textarea').forEach(el =>
    el.addEventListener('focus', () => { lastFocusedField = el; }));
  syncFavBtn(); drawPlaylist();
  if(calc.custom === 'scientific') return mountScientific(showResult);
  if(calc.custom === 'gpa') return mountGpa(showResult);
  if(calc.custom === 'converter') return mountConverter(showResult);
  if(calc.custom === 'resistor') return mountResistor(showResult);
  const values = () => { const v = {}; calc.fields.forEach(f => {
    const el = document.querySelector(`[data-field="${f.id}"]`);
    v[f.id] = ['select','date','textarea','text'].includes(f.type) ? el.value : parseNum(el.value) || 0; }); return v; };
  const update = () => { try{ showResult(calc.compute(values())); }
    catch(e){ showResult({main:['Result','—'], rows:[['Note','Check your inputs.']]}); } };
  calc.fields.forEach(f => {
    const el = document.querySelector(`[data-field="${f.id}"]`);
    el.addEventListener('input', () => { const s = document.querySelector(`[data-slider="${f.id}"]`);
      if(s && isFinite(parseNum(el.value))) s.value = parseNum(el.value); update(); });
    const s = document.querySelector(`[data-slider="${f.id}"]`);
    if(s) s.addEventListener('input', () => { el.value = s.value; update(); });
  });
  $('#resetBtn').addEventListener('click', () => { calc.fields.forEach(f => {
    const el = document.querySelector(`[data-field="${f.id}"]`); el.value = f.def;
    const s = document.querySelector(`[data-slider="${f.id}"]`); if(s) s.value = f.def; }); click(800); update(); });
  update();
}

/* ---------- transport ---------- */
function stepCalc(dir){
  const i = CALCS.findIndex(c => c.id === currentId);
  const next = CALCS[(i + dir + CALCS.length) % CALCS.length];
  click(dir > 0 ? 1300 : 700);
  location.hash = '#/calc/' + next.id;
}
$('#prevBtn').addEventListener('click', () => stepCalc(-1));
$('#nextBtn').addEventListener('click', () => stepCalc(1));
$('#favBtn').addEventListener('click', () => { if(currentId) toggleFav(currentId); });
$('#copyBtn').addEventListener('click', async e => {
  try{ await navigator.clipboard.writeText(lastText); e.target.textContent = '✓'; }
  catch(err){ e.target.textContent = '✕'; }
  click(1500); setTimeout(() => e.target.textContent = '⧉', 1400);
});

/* ---------- physical keypad ---------- */
const KEYS = [
  ['C','op'],['⌫','op'],['%','op'],['÷','op'],
  ['7',''],['8',''],['9',''],['×','op'],
  ['4',''],['5',''],['6',''],['−','op'],
  ['1',''],['2',''],['3',''],['+','op'],
  ['0','wide'],['.',''],['=','eq']
];
function drawKeypad(){
  $('#keypad').innerHTML = KEYS.map(([k, cls]) =>
    `<button type="button" class="key ${cls}" data-key="${k}" aria-label="${esc(t('Key'))} ${k}">${k === '.' && window.I18N && I18N.lang === 'es' ? ',' : k}</button>`).join('');
  bindKeys(); bindEquals();
}
function keyTarget(){
  if(lastFocusedField && document.contains(lastFocusedField)) return lastFocusedField;
  return document.querySelector('#app input[data-num], #app input[type="text"], #sciDisp');
}
function bindKeys(){ document.querySelectorAll('.key').forEach(b => b.addEventListener('click', () => {
  const k = b.dataset.key; click(k === '=' ? 1800 : 1200);
  const sci = $('#sciDisp');
  if(sci && currentId === 'scientific'){
    if(k === 'C') sci.value = '';
    else if(k === '⌫') sci.value = sci.value.slice(0, -1);
    else if(k === '=') sci.dispatchEvent(new KeyboardEvent('keydown', {key:'Enter', bubbles:true}));
    else sci.value += k;
    sci.focus(); return;
  }
  const el = keyTarget(); if(!el) return;
  el.focus();
  if(k === 'C'){ el.value = ''; }
  else if(k === '⌫'){ el.value = String(el.value).slice(0, -1); }
  else if(k === '='){ /* result is live; flash the screen */ $('#screen').classList.add('flash');
    setTimeout(() => $('#screen').classList.remove('flash'), 180); return; }
  else if(['÷','×','−','+','%'].includes(k)){
    const cur = parseNum(el.value) || 0;
    if(k === '%') el.value = cur / 100;
    else { el.dataset.pendingOp = k; el.dataset.pendingVal = cur; el.value = ''; el.placeholder = cur + ' ' + k; return; }
  }
  else {
    if(el.dataset.pendingOp){
      const a = parseNum(el.dataset.pendingVal) || 0, op = el.dataset.pendingOp;
      delete el.dataset.pendingOp; delete el.dataset.pendingVal; el.placeholder = '';
      el.value = k; el.dataset.chainA = a; el.dataset.chainOp = op;
    } else {
      const kk = k === '.' && window.I18N && I18N.lang === 'es' ? ',' : k;
      el.value = (el.value === '0' && k !== '.') ? kk : String(el.value) + kk;
    }
    if(el.dataset.chainOp && el.value.length > 0){
      /* keep typing second operand; apply on = via blur below */
    }
  }
  el.dispatchEvent(new Event('input', {bubbles:true}));
})); }
/* apply chained keypad operation when = pressed with pending chain */
function bindEquals(){ document.querySelector('[data-key="="]').addEventListener('click', () => {
  const el = keyTarget();
  if(el && el.dataset.chainOp){
    const a = parseNum(el.dataset.chainA) || 0, b = parseNum(el.value) || 0, op = el.dataset.chainOp;
    const r = op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : b !== 0 ? a / b : NaN;
    delete el.dataset.chainA; delete el.dataset.chainOp;
    el.value = isFinite(r) ? Math.round(r * 1e10) / 1e10 : '';
    el.dispatchEvent(new Event('input', {bubbles:true}));
  }
}); }

/* ---------- keyboard ---------- */
document.addEventListener('keydown', e => {
  if(e.target.matches('input, textarea, select')) return;
  if(e.key === 'ArrowRight') stepCalc(1);
  if(e.key === 'ArrowLeft') stepCalc(-1);
});

/* ---------- router ---------- */
function route(){
  const m = location.hash.match(/^#\/calc\/([\w-]+)/);
  const calc = m ? CALCS.find(c => c.id === m[1]) : null;
  renderCalc(calc || CALCS.find(c => c.id === 'scientific') || CALCS[0]);
}
function applyStaticText(){
  const es = window.I18N && I18N.lang === 'es';
  document.documentElement.lang = es ? 'es' : 'en';
  $('#playlistTitle').textContent = '🎧 ' + t('Calculator Playlist');
  $('#search').placeholder = t('Search calculators… (mortgage, bmi, ohm)');
  $('#search').setAttribute('aria-label', t('Search calculators'));
  $('#playlist').setAttribute('aria-label', t('Calculator list'));
  $('#listBtn').innerHTML = '☰ ' + esc(t('List'));
  $('#listBtn').setAttribute('aria-label', t('Open calculator list'));
  $('#prevBtn').setAttribute('aria-label', t('Previous calculator'));
  $('#nextBtn').setAttribute('aria-label', t('Next calculator'));
  $('#favBtn').setAttribute('aria-label', t('Favorite this calculator'));
  $('#copyBtn').setAttribute('aria-label', t('Copy result'));
  $('#playlistToggle').textContent = '🎧 ' + t('Calculators');
  $('#playlistToggle').setAttribute('aria-label', t('Toggle calculator list'));
  $('#keypad').setAttribute('aria-label', t('Keypad'));
  $('#footerNote').textContent = t('Estimates only — not financial, medical, or engineering advice. HVAC sizing is a rough rule of thumb; a Manual J load calculation governs real installs.');
  document.querySelector('meta[name="description"]').setAttribute('content', t('182 free interactive calculators in a fun handheld device: mortgage, compound interest, BMI, Ohm\'s law, HVAC BTU, scientific, GPA, tile, solar, love calculator and more. Works on phone, tablet and computer.'));
  document.querySelectorAll('.skin-dot').forEach(d => {
    const names = {classic:'Classic silver skin', neon:'Neon skin', retro:'Retro orange skin', dark:'Dark skin'};
    const titles = {classic:'Classic', neon:'Neon', retro:'Retro', dark:'Dark'};
    d.setAttribute('aria-label', t(names[d.dataset.skin])); d.title = t(titles[d.dataset.skin]);
  });
  $('#soundBtn').setAttribute('aria-label', t('Toggle button sounds'));
  document.querySelectorAll('#langBtn [data-lang]').forEach(sp =>
    sp.classList.toggle('on', sp.dataset.lang === (es ? 'es' : 'en')));
}
function setLanguage(lang){
  if(!window.I18N) return;
  const saved = {};
  document.querySelectorAll('[data-field]').forEach(el => saved[el.dataset.field] = el.value);
  I18N.setLang(lang);
  applyStaticText(); drawChips(); drawKeypad();
  const calc = CALCS.find(c => c.id === currentId) || CALCS[0];
  renderCalc(calc);
  let restored = false;
  document.querySelectorAll('[data-field]').forEach(el => {
    if(saved[el.dataset.field] !== undefined){ el.value = saved[el.dataset.field]; restored = true;
      el.dispatchEvent(new Event('input', {bubbles:true})); }
  });
  click(lang === 'es' ? 1500 : 900);
}
$('#langBtn').addEventListener('click', () =>
  setLanguage(window.I18N && I18N.lang === 'es' ? 'en' : 'es'));
window.addEventListener('hashchange', route);
applyStaticText(); drawChips(); drawKeypad();
route();
