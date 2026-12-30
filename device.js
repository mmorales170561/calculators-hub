'use strict';
/* Leoport CALC-150 device shell: playlist + LCD screen + keypad over the CALCS registry. */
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
$('#playlistCount').textContent = CALCS.length + ' calculators';
$('#catChips').innerHTML = cats.map(c =>
  `<button class="chip" data-cat="${esc(c)}" aria-pressed="${c==='All'}">${esc(c)}</button>`).join('');
document.querySelectorAll('#catChips .chip').forEach(ch => ch.addEventListener('click', () => {
  activeCat = ch.dataset.cat; click(1000);
  document.querySelectorAll('#catChips .chip').forEach(x => x.setAttribute('aria-pressed', String(x === ch)));
  drawPlaylist();
}));
$('#search').addEventListener('input', e => { query = e.target.value.trim().toLowerCase(); drawPlaylist(); });

function visibleCalcs(){
  const favs = store.favs;
  return CALCS.filter(c => {
    if(activeCat === 'Favorites' && !favs.includes(c.id)) return false;
    if(activeCat !== 'All' && activeCat !== 'Favorites' && c.cat !== activeCat) return false;
    const hay = (c.name + ' ' + c.desc + ' ' + c.cat).toLowerCase();
    return query.split(/\s+/).every(w => hay.includes(w));
  });
}
function drawPlaylist(){
  const favs = store.favs, list = visibleCalcs();
  if(!list.length){ $('#playlistScroll').innerHTML = '<p class="empty">No calculators match. Try another search.</p>'; return; }
  const byCat = {}; list.forEach(c => { (byCat[c.cat] = byCat[c.cat] || []).push(c); });
  $('#playlistScroll').innerHTML = Object.keys(byCat).map(k => `
    <h2 class="cat-title">${esc(k)} <span>(${byCat[k].length})</span></h2>
    ${byCat[k].map(c => `<a class="track${c.id===currentId?' active':''}" href="#/calc/${c.id}" data-track="${c.id}">
      <span class="track-emoji" aria-hidden="true">${c.emoji}</span>
      <span class="track-text"><span class="track-name">${esc(c.name)}</span>
      <span class="track-desc">${esc(c.desc)}</span></span>
      ${c.id===currentId ? '<span class="now" aria-label="Now playing">▶</span>' : ''}
      <button class="fav-btn ${favs.includes(c.id)?'on':''}" data-fav="${c.id}" type="button"
        aria-label="Favorite ${esc(c.name)}" aria-pressed="${favs.includes(c.id)}">${favs.includes(c.id)?'★':'☆'}</button>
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
  if(f.type === 'select') return `<div class="field"><label for="${id}">${esc(f.label)}</label>
    <select id="${id}" data-field="${f.id}">${f.options.map(o =>
      `<option value="${esc(o[0])}"${String(o[0])===String(f.def)?' selected':''}>${esc(o[1])}</option>`).join('')}</select></div>`;
  if(f.type === 'date') return `<div class="field"><label for="${id}">${esc(f.label)}</label>
    <input id="${id}" data-field="${f.id}" type="date" value="${esc(f.def)}"></div>`;
  if(f.type === 'textarea') return `<div class="field"><label for="${id}">${esc(f.label)}</label>
    <textarea id="${id}" data-field="${f.id}" rows="3">${esc(f.def)}</textarea></div>`;
  if(f.type === 'text') return `<div class="field"><label for="${id}">${esc(f.label)}</label>
    <input id="${id}" data-field="${f.id}" type="text" value="${esc(f.def)}" autocomplete="off"></div>`;
  return `<div class="field"><label for="${id}">${esc(f.label)}${f.hint?` <span class="hint">(${esc(f.hint)})</span>`:''}</label>
    <input id="${id}" data-field="${f.id}" type="number" inputmode="decimal" value="${f.def}" step="${f.step||'any'}">
    ${f.slider?`<input type="range" data-slider="${f.id}" min="${f.slider[0]}" max="${f.slider[1]}" step="${f.slider[2]}" value="${f.def}" aria-label="${esc(f.label)} slider">`:''}
  </div>`;
}
function showResult(res){
  lastText = res.main[0] + ': ' + res.main[1] + '\n' + (res.rows||[]).map(r => r[0] + ': ' + r[1]).join('\n');
  $('#results').innerHTML = `<div class="result-main"><div class="label">${esc(res.main[0])}</div>
    <div class="value">${esc(res.main[1])}</div></div>
    ${res.rows && res.rows.length ? `<div class="rows">${res.rows.map(r =>
      `<div class="row"><span class="k">${esc(r[0])}</span><span class="v">${esc(r[1])}</span></div>`).join('')}</div>` : ''}
    ${res.note ? `<p class="note">${esc(res.note)}</p>` : ''}`;
}
function renderCalc(calc){
  currentId = calc.id;
  document.title = calc.name + ' — Leoport Calculators';
  $('#screenHead').innerHTML = `<span class="screen-title">${calc.emoji} ${esc(calc.name)}</span>
    <small>${esc(calc.cat)} · ${CALCS.indexOf(calc)+1}/${CALCS.length}</small>`;
  $('#app').innerHTML = `
    <p class="screen-desc">${esc(calc.desc)}</p>
    <form id="calcForm">${calc.custom ? '' : calc.fields.map(fieldHtml).join('')}
      ${calc.custom ? '' : '<div class="btn-row"><button class="btn btn-ghost" type="button" id="resetBtn">Reset</button></div>'}
    </form>
    <div id="customInputs"></div>
    <section aria-label="Results" aria-live="polite"><div id="results"></div></section>`;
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
    v[f.id] = ['select','date','textarea','text'].includes(f.type) ? el.value : parseFloat(el.value) || 0; }); return v; };
  const update = () => { try{ showResult(calc.compute(values())); }
    catch(e){ showResult({main:['Result','—'], rows:[['Note','Check your inputs.']]}); } };
  calc.fields.forEach(f => {
    const el = document.querySelector(`[data-field="${f.id}"]`);
    el.addEventListener('input', () => { const s = document.querySelector(`[data-slider="${f.id}"]`);
      if(s && isFinite(parseFloat(el.value))) s.value = el.value; update(); });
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
$('#keypad').innerHTML = KEYS.map(([k, cls]) =>
  `<button type="button" class="key ${cls}" data-key="${k}" aria-label="Key ${k}">${k}</button>`).join('');
function keyTarget(){
  if(lastFocusedField && document.contains(lastFocusedField)) return lastFocusedField;
  return document.querySelector('#app input[type="number"], #app input[type="text"], #sciDisp');
}
document.querySelectorAll('.key').forEach(b => b.addEventListener('click', () => {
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
    const cur = parseFloat(el.value) || 0;
    if(k === '%') el.value = cur / 100;
    else { el.dataset.pendingOp = k; el.dataset.pendingVal = cur; el.value = ''; el.placeholder = cur + ' ' + k; return; }
  }
  else {
    if(el.dataset.pendingOp){
      const a = parseFloat(el.dataset.pendingVal) || 0, op = el.dataset.pendingOp;
      delete el.dataset.pendingOp; delete el.dataset.pendingVal; el.placeholder = '';
      el.value = k; el.dataset.chainA = a; el.dataset.chainOp = op;
    } else {
      el.value = (el.value === '0' && k !== '.') ? k : String(el.value) + k;
    }
    if(el.dataset.chainOp && el.value.length > 0){
      /* keep typing second operand; apply on = via blur below */
    }
  }
  el.dispatchEvent(new Event('input', {bubbles:true}));
}));
/* apply chained keypad operation when = pressed with pending chain */
document.querySelector('[data-key="="]').addEventListener('click', () => {
  const el = keyTarget();
  if(el && el.dataset.chainOp){
    const a = parseFloat(el.dataset.chainA) || 0, b = parseFloat(el.value) || 0, op = el.dataset.chainOp;
    const r = op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : b !== 0 ? a / b : NaN;
    delete el.dataset.chainA; delete el.dataset.chainOp;
    el.value = isFinite(r) ? Math.round(r * 1e10) / 1e10 : '';
    el.dispatchEvent(new Event('input', {bubbles:true}));
  }
});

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
window.addEventListener('hashchange', route);
route();
