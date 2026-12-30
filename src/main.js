import '@fontsource/amiri-quran/400.css';
import '@fontsource/noto-naskh-arabic/400.css';
import '@fontsource/noto-naskh-arabic/700.css';
import '@fontsource/figtree/400.css';
import '@fontsource/figtree/600.css';
import '@fontsource/figtree/700.css';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Geolocation } from '@capacitor/geolocation';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Share } from '@capacitor/share';
import { App } from '@capacitor/app';
import { Preferences } from '@capacitor/preferences';
import { KeepAwake } from '@capacitor-community/keep-awake';
import { META } from './meta.js';
import { L, PAR, RECITERS, CITIES } from './i18n.js';
import { METH, dayTimes as calc, qibla } from './prayer.js';
import { norm } from './text.js';
import { DK } from './adhkar.js';
import { WALL } from './wallpapers.js';

const NATIVE = Capacitor.isNativePlatform();
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const load = (k, d) => { try { const v = localStorage.getItem('nour.' + k); return v ? JSON.parse(v) : d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem('nour.' + k, JSON.stringify(v)); } catch {} };
const vib = async (s = 'light') => { try { await Haptics.impact({ style: s === 'heavy' ? ImpactStyle.Heavy : ImpactStyle.Light }); } catch {} };

const S = Object.assign({ lang: 'fr', city: 0, lat: 33.5731, lon: -7.5898, place: 'Casablanca', meth: 'MA', asr: 1, hl: 'auto', adj: [0, 0, 0, 0, 0, 0], tr: 'fr', fs: 26,
  rec: 'Husary_128kbps', wall: 'nuit', riw: 'hafs', alm: { mode: [0, 0, 0, 0, 0], min: [10, 10, 10, 10, 10], snd: 'alarm_bips', snz: 5 }, voice: '', notif: [true, false, true, true, true, true] }, load('set', {}));
if (S.rec === 'Alafasy_128kbps') S.rec = 'Husary_128kbps';
// La méthode Maroc inclut maintenant +5 min (Dhohr, Maghrib) : on retire ce qui avait été ajouté à la main, une seule fois
if (!S.maFix) { if (S.meth === 'MA') S.adj = S.adj.map((v, i) => (i === 2 || i === 4) && v >= 3 ? v - 5 : v); S.maFix = 1; save('set', S); }
const t = (k, o) => { let s = L[S.lang][k]; if (o) for (const x in o) s = s.replace('{' + x + '}', o[x]); return s; };
const loc = () => S.lang === 'ar' ? 'ar' : S.lang;
const num = n => new Intl.NumberFormat(loc()).format(n);
const hm = d => new Intl.DateTimeFormat(S.lang === 'ar' ? 'ar-MA' : S.lang, { hour: '2-digit', minute: '2-digit', hour12: false }).format(d);
const dayTimes = d => calc(S, d);

/* ---------- hijri / ramadan ---------- */
const hf = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' });
const hp = d => { const p = Object.fromEntries(hf.formatToParts(d).map(x => [x.type, x.value])); return { y: parseInt(p.year), m: +p.month, d: +p.day }; };
function ramadan() { const now = new Date(), c = hp(now); if (c.m === 9) return { now: true, day: c.d };
  let x = new Date(now); x.setHours(12, 0, 0, 0);
  for (let i = 0; i < 400; i++) { const h = hp(x); if (h.m === 9 && h.d === 1) { const st = new Date(x); st.setHours(0, 0, 0, 0); return { start: st, y: h.y }; } x = new Date(x.getTime() + 864e5); } }

/* ---------- state ---------- */
let MEM = load('mem', {}), REV = load('rev', {}), LAST = load('last', null), TAS = load('tas', { d: '', n: 0 }), ADHANS = [], OKREC = null;
const memCount = () => Object.values(MEM).reduce((a, v) => a + v.length, 0);
let QAR = null, QHAFS = null; const QTR = {};
const getJ = f => fetch(f).then(r => { if (!r.ok) throw 0; return r.json(); });
const nV = s => (QAR && QAR[s - 1]) ? QAR[s - 1].length : META[s - 1][4];
const WARSH = () => S.riw === 'warsh' && QAR && QAR.warsh;
async function quran() { if (!QAR) { if (S.riw === 'warsh') { try { QAR = await getJ('./data/warsh.json'); QAR.warsh = true; } catch { QAR = null; } } if (!QAR) QAR = await getJ('./data/ar.json'); } if (S.tr !== 'none' && !QTR[S.tr]) QTR[S.tr] = await getJ('./data/' + S.tr + '.json'); }

/* ---------- tabs ---------- */
const IC = { home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>', prayer: '<path d="M12 3c-3 3-5 5-5 9h10c0-4-2-6-5-9zM5 21v-9M19 21v-9M7 12v9h10v-9M10 21v-4a2 2 0 0 1 4 0v4"/>', quran: '<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14"/>', hifz: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>', adhkar: '<circle cx="12" cy="5" r="2"/><circle cx="6" cy="9" r="2"/><circle cx="18" cy="9" r="2"/><circle cx="7" cy="16" r="2"/><circle cx="17" cy="16" r="2"/><circle cx="12" cy="20" r="2"/>', live: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M10 9.5v5l4.5-2.5z"/>' };
const VIEWS = Object.keys(IC);
let VIEW = 'home';
function route() {
  const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home';
  if (VIEW === 'prayer' && v !== 'prayer') stopCompass();
  VIEW = v;
  document.querySelectorAll('section[data-v]').forEach(s => s.classList.toggle('on', s.dataset.v === v));
  document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.v === v));
  if (v === 'quran') renderList();
  if (v === 'prayer') { renderPrayer(); startCompass(); }
  if (v === 'hifz') { renderProg(); if (!REC.s) setRec(LAST ? LAST.s : 1, 1); $('#tjLegend').hidden = !S.tj; if (S.tj) tjLegend(); }
  if (v === 'adhkar') renderDhikr();
  if (v === 'live') renderLive();
  scrollTo(0, 0);
}

function applyLang() {
  const l = S.lang; document.documentElement.lang = l; document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
  $('#sub').textContent = t('sub');
  $('#tabs').innerHTML = VIEWS.map(v => `<a href="#${v}" data-v="${v}"><svg viewBox="0 0 24 24">${IC[v]}</svg>${esc(t(v))}</a>`).join('');
  document.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
  $('#back').textContent = t('back'); $('#memAll').textContent = t('memAll'); $('#toRec').textContent = t('toRec'); $('#playS').textContent = t('play');
  $('#sq').placeholder = t('search');
  $('#dSeg').innerHTML = t('seg').map((s, i) => `<button data-i="${i}" class="${i === DSEG ? 'on' : ''}">${esc(s)}</button>`).join('');
  fillRecSel(); renderPrayer(); tick(); renderHome(); route();
}

/* ---------- home & prayer ---------- */
function nextPrayer() { const now = new Date(), a = dayTimes(now); for (const i of [0, 2, 3, 4, 5]) if (a[i] > now) return { i, at: a[i] }; return { i: 0, at: dayTimes(new Date(now.getTime() + 864e5))[0] }; }
let QB = 0;
function renderPrayer() {
  const now = new Date(), a = dayTimes(now), n = nextPrayer();
  $('#pCity').textContent = S.place; $('#pMeth').textContent = (METH[S.meth] || METH.MA)[0];
  $('#pDate').textContent = new Intl.DateTimeFormat(loc(), { weekday: 'long', day: 'numeric', month: 'long' }).format(now) + ' · ' + new Intl.DateTimeFormat(loc() + '-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(now);
  $('#pTimes').innerHTML = a.map((d, i) => `<div class="t ${i === n.i && n.at.getTime() === d.getTime() ? 'now' : ''}"><span>${S.notif[i] && i !== 1 ? '🔔 ' : ''}${esc(t('P')[i])}${S.lang !== 'ar' ? `<span class="ar">${PAR[i]}</span>` : ''}</span><b>${esc(hm(d))}</b></div>`).join('');
  const q = qibla(S.lat, S.lon); QB = q.b; $('#qDeg').textContent = q.b.toFixed(1) + '°'; $('#qInfo').textContent = t('qInfo', { d: num(q.km) });
  drawCompass(HEAD);
}
function drawCompass(h) {
  let tk = ''; for (let i = 0; i < 72; i++) { const r = i % 18 === 0 ? 14 : i % 2 ? 5 : 8, an = i * 5 * Math.PI / 180; tk += `<line x1="${100 + Math.sin(an) * 90}" y1="${100 - Math.cos(an) * 90}" x2="${100 + Math.sin(an) * (90 - r)}" y2="${100 - Math.cos(an) * (90 - r)}" stroke="#b9c7bf" stroke-width="${i % 18 ? 1 : 2}"/>`; }
  const rot = h == null ? 0 : -h, ok = h != null && Math.abs(((QB - h + 540) % 360) - 180) < 4;
  $('#qSvg').innerHTML = `<circle cx="100" cy="100" r="96" fill="rgba(0,0,0,.25)" stroke="${ok ? '#7fd6a6' : '#e5c37a'}" stroke-opacity=".7" stroke-width="${ok ? 3 : 1}"/><path d="M100 2l5 9h-10z" fill="#f4eee0"/><g class="dial" transform="rotate(${rot} 100 100)">${tk}<text x="100" y="40" text-anchor="middle" fill="#ff8f7a" font-size="16" font-weight="700">N</text><text x="166" y="106" text-anchor="middle" fill="#b9c7bf" font-size="13">E</text><text x="100" y="172" text-anchor="middle" fill="#b9c7bf" font-size="13">S</text><text x="34" y="106" text-anchor="middle" fill="#b9c7bf" font-size="13">W</text><g transform="rotate(${QB} 100 100)"><path d="M100 22l9 26h-18z" fill="${ok ? '#7fd6a6' : '#e5c37a'}"/><line x1="100" y1="48" x2="100" y2="132" stroke="${ok ? '#7fd6a6' : '#e5c37a'}" stroke-width="4" stroke-linecap="round"/><rect x="93" y="10" width="14" height="13" fill="#111" stroke="#e5c37a"/></g></g><circle cx="100" cy="100" r="6" fill="#e5c37a"/>`;
  $('#qState').textContent = h == null ? '' : ok ? t('qOk') : t('qTurn');
  $('#qState').className = ok ? 'ok-q' : 'mute';
  if (ok && !drawCompass.ok) vib('heavy'); drawCompass.ok = ok;
}
/* boussole automatique (capteur d'orientation absolu) */
let HEAD = null, compassOn = false, gotAbs = false;
function onOri(e) {
  let h = null;
  if (e.webkitCompassHeading != null) h = e.webkitCompassHeading;
  else if (e.absolute || e.type === 'deviceorientationabsolute') { if (e.alpha != null) h = (360 - e.alpha) % 360; if (e.type === 'deviceorientationabsolute') gotAbs = true; }
  else if (gotAbs) return;
  if (h == null) return;
  const so = (screen.orientation && screen.orientation.angle) || 0; h = (h + so) % 360;
  HEAD = HEAD == null ? h : HEAD + ((((h - HEAD) % 360) + 540) % 360 - 180) * 0.35; HEAD = (HEAD + 360) % 360;
  if (!onOri.raf) onOri.raf = requestAnimationFrame(() => { onOri.raf = 0; drawCompass(HEAD); });
}
function startCompass() {
  if (compassOn) return; compassOn = true; HEAD = null;
  addEventListener('deviceorientationabsolute', onOri); addEventListener('deviceorientation', onOri);
  setTimeout(() => { if (HEAD == null && compassOn) $('#qState').textContent = t('qNo', { b: QB.toFixed(0) }); else if (compassOn) $('#qInfo').textContent += ' · ' + t('qCal'); }, 2500);
}
function stopCompass() { compassOn = false; removeEventListener('deviceorientationabsolute', onOri); removeEventListener('deviceorientation', onOri); }

let curN = null;
function tick() {
  const n = nextPrayer(), ms = n.at - new Date();
  if (curN && curN !== n.at.getTime()) { renderPrayer(); scheduleAdhan(); } curN = n.at.getTime();
  const s = Math.max(0, Math.floor(ms / 1e3)), p = x => String(x).padStart(2, '0');
  $('#hNext').textContent = t('P')[n.i]; $('#hCount').textContent = `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`; $('#hAt').textContent = t('at') + ' ' + hm(n.at) + ' · ' + S.place;
  const r = ramadan(); if (!r) return;
  if (r.now) { $('#rTitle').textContent = t('ramNow', { d: num(r.day) }); $('#rCd').innerHTML = ''; $('#rNote').textContent = ''; return; }
  const rs = Math.max(0, Math.floor((r.start - new Date()) / 1e3)); $('#rTitle').textContent = t('ram', { y: r.y });
  $('#rCd').innerHTML = [[Math.floor(rs / 86400), 'd'], [Math.floor(rs / 3600) % 24, 'h'], [Math.floor(rs / 60) % 60, 'm'], [rs % 60, 's']].map(([v, k]) => `<div><b>${num(v)}</b><span>${esc(t(k))}</span></div>`).join('');
  $('#rNote').textContent = t('ramNote', { d: new Intl.DateTimeFormat(loc(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(r.start) });
}
function renderHome() { const c = memCount(), p = c / 6236 * 100; $('#hBar').style.width = p + '%'; $('#hPct').textContent = t('pct', { n: num(c), p: num(+p.toFixed(1)) });
  $('#lastR').textContent = LAST ? `${META[LAST.s - 1][1]} · ${t('ayah', { a: LAST.a, n: nV(LAST.s) })}` : t('lastNone'); }

/* ---------- GPS ---------- */
async function useGps() {
  try {
    if (NATIVE) { const p = await Geolocation.requestPermissions().catch(() => null); }
    const pos = NATIVE ? await Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 15000 })
      : await new Promise((res, rej) => navigator.geolocation.getCurrentPosition(res, rej, { timeout: 15000 }));
    S.lat = +pos.coords.latitude.toFixed(4); S.lon = +pos.coords.longitude.toFixed(4); S.city = -2;
    const near = CITIES.map(c => [c, Math.hypot(c[1] - S.lat, (c[2] - S.lon) * Math.cos(S.lat * Math.PI / 180))]).sort((a, b) => a[1] - b[1])[0];
    S.place = near[1] < 0.25 ? near[0][0] : `${S.lat.toFixed(2)}, ${S.lon.toFixed(2)}`;
    save('set', S); curN = null; renderPrayer(); tick(); scheduleAdhan(); return true;
  } catch (e) { alertMsg(t('gpsErr')); return false; }
}
function alertMsg(m) { const d = document.createElement('div'); d.className = 'card'; d.style.cssText = 'position:fixed;left:14px;right:14px;bottom:80px;z-index:9'; d.textContent = m; document.body.appendChild(d); setTimeout(() => d.remove(), 3500); }

/* ---------- Adhan : notifications programmées ---------- */
async function loadAdhans() { try { ADHANS = await getJ('./adhan/adhans.json'); } catch { ADHANS = []; } if (!S.voice && ADHANS[0]) S.voice = ADHANS[0].id; }
async function ensureChannel() {
  if (!NATIVE) return null;
  const a = ADHANS.find(x => x.id === S.voice), id = a ? 'adhan_' + a.id : 'adhan_default';
  try { await LocalNotifications.createChannel({ id, name: a ? 'Adhan — ' + a.name : 'Adhan', importance: 5, visibility: 1, vibration: true, ...(a ? { sound: a.raw } : {}) }); } catch (e) { console.warn(e); }
  return id;
}
async function checkPerm() {
  if (!NATIVE) return;
  try {
    const p = await LocalNotifications.checkPermissions();
    let ex = { exact_alarm: 'granted' }; try { ex = await LocalNotifications.checkExactNotificationSetting(); } catch {}
    const need = p.display !== 'granted' ? 'perm' : ex.exact_alarm !== 'granted' ? 'exact' : '';
    $('#permCard').hidden = !need; $('#permTxt').textContent = need === 'exact' ? t('exact') : t('permTxt'); $('#permCard').dataset.k = need;
  } catch {}
}
async function askPerm() {
  if ($('#permCard').dataset.k === 'exact') { try { await LocalNotifications.changeExactNotificationSetting(); } catch {} }
  else await LocalNotifications.requestPermissions().catch(() => null);
  await checkPerm(); scheduleAdhan();
}
/* données pour les widgets de l'écran d'accueil (lues par le code Android) */
async function updateWidget() {
  if (!NATIVE) return;
  try {
    const items = [];
    for (let d = 0; d < 4; d++) { const day = new Date(); day.setDate(day.getDate() + d); const key = day.toDateString();
      dayTimes(day).forEach((at, i) => items.push({ i, t: at.getTime(), d: key })); }
    await Preferences.set({ key: 'nour_widget', value: JSON.stringify({ names: t('P'), label: t('next'), place: S.place, items }) });
  } catch (e) { console.warn('widget', e); }
}
/* ---------- réveil / rappel avant la prière ---------- */
const PK = [0, 2, 3, 4, 5];   // index des 5 prières dans les horaires
const ALSND = ['alarm_bips', 'alarm_progressif', 'alarm_dingdong', 'alarm_pulsation'];
async function scheduleReveil() {
  if (!NATIVE) return;
  const A = S.alm, now = Date.now(), wake = [], notif = [];
  for (let d = 0; d < 7; d++) {
    const day = new Date(); day.setDate(day.getDate() + d); const a = dayTimes(day);
    PK.forEach((pi, k) => { const mode = +A.mode[k]; if (!mode) return; const at = a[pi].getTime() - (+A.min[k]) * 60000; if (at <= now + 5000) return;
      const title = t('almTitle', { p: t('P')[pi], m: A.min[k] }), body = `${t('P')[pi]} ${t('at')} ${hm(a[pi])} · ${S.place}`;
      if (mode === 2) wake.push({ t: at, title, body }); else notif.push({ id: 300 + d * 10 + k, title, body, schedule: { at: new Date(at), allowWhileIdle: true } }); });
  }
  try { await Preferences.set({ key: 'nour_alarms', value: JSON.stringify({ sound: A.snd, snoozeMin: +A.snz, stop: t('almStop'), snooze: t('almSnooze', { m: A.snz }), items: wake }) }); } catch {}
  try {
    const ch = 'rappel_' + A.snd;
    await LocalNotifications.createChannel({ id: ch, name: t('almNotif'), importance: 4, vibration: true, sound: A.snd + '.ogg' }).catch(() => {});
    if (notif.length) await LocalNotifications.schedule({ notifications: notif.map(n => ({ ...n, channelId: ch, smallIcon: 'ic_stat_nour' })) });
  } catch (e) { console.warn('rappel', e); }
}
async function scheduleAdhan() {
  updateWidget();
  if (!NATIVE) return;
  try {
    const perm = await LocalNotifications.checkPermissions(); if (perm.display !== 'granted') return;
    const pend = await LocalNotifications.getPending(); if (pend.notifications.length) await LocalNotifications.cancel({ notifications: pend.notifications.map(n => ({ id: n.id })) });
    const ch = await ensureChannel(), now = Date.now(), list = [];
    for (let d = 0; d < 7; d++) {
      const day = new Date(); day.setDate(day.getDate() + d); const a = dayTimes(day);
      a.forEach((at, i) => { if (i === 1 || !S.notif[i] || at.getTime() <= now + 5000) return;
        list.push({ id: d * 10 + i + 1, title: `${t('P')[i]} · ${hm(at)}`, body: `${PAR[i]} — ${S.place}`, schedule: { at, allowWhileIdle: true }, channelId: ch, smallIcon: 'ic_stat_nour' }); });
    }
    if (list.length) await LocalNotifications.schedule({ notifications: list });
    await scheduleReveil();
  } catch (e) { console.warn('schedule', e); }
}

/* ---------- Coran & lecteur audio ---------- */
const sName = i => S.lang === 'en' ? META[i][3] : S.lang === 'fr' ? META[i][2] : META[i][0];
function renderList() { const q = $('#sq').value.trim().toLowerCase();
  $('#sList').innerHTML = META.map((m, i) => [m, i]).filter(([m, i]) => !q || String(i + 1) === q || (m[1] + ' ' + m[2] + ' ' + m[3] + ' ' + m[0]).toLowerCase().includes(q)).map(([m, i]) => { const mc = (MEM[i + 1] || []).length;
    return `<div class="it" data-s="${i + 1}" tabindex="0"><div class="num"><span>${i + 1}</span></div><div class="grow"><b>${esc(m[1])}</b><div class="mute">${esc(S.lang === 'ar' ? '' : sName(i) + ' · ')}${num(m[4])} ${esc(t('verses'))} · ${esc(t(m[5] ? 'meccan' : 'medinan'))}</div>${mc ? `<div class="bar"><i style="width:${mc / m[4] * 100}%"></i></div>` : ''}</div><div class="sn">${esc(m[0])}</div></div>`; }).join(''); }
let RS = 1, io = null;
async function openSurah(s, a) {
  RS = s; $('#qList').hidden = true; $('#qRead').hidden = false; $('#ayahs').innerHTML = '<p class="mute">…</p>';
  if (location.hash !== '#quran') location.hash = 'quran';
  const m = META[s - 1]; $('#rName').textContent = m[0] + ' · ' + m[1]; $('#rInfo').textContent = `${s} · ${S.lang === 'ar' ? '' : sName(s - 1) + ' · '}${num(m[4])} ${t('verses')}`; $('#basm').hidden = s === 1 || s === 9;
  await quran(); if (S.tj) await tjLoad(); const tr = S.tr !== 'none' && QTR[S.tr][s - 1].length === QAR[s - 1].length ? QTR[S.tr][s - 1] : null, mem = new Set(MEM[s] || []);
  const vt = (v, a) => { if (!S.tj || !TJ || WARSH()) return esc(v); let i = 0; return v.split(' ').map(w => norm(w) ? wordHTML(s, a, i++, w) : esc(w)).join(' '); };
  $('#tjB').classList.toggle('on', !!S.tj);
  $('#ayahs').innerHTML = QAR[s - 1].map((v, i) => `<div class="ayah ${mem.has(i + 1) ? 'mem' : ''} ${LAST && LAST.s === s && LAST.a === i + 1 ? 'last' : ''}" id="a${i + 1}" data-pa="${i + 1}"><div class="qt">${vt(v, i + 1)}<button class="am" data-a="${i + 1}" aria-label="${i + 1}">${i + 1}</button></div>${tr ? `<div class="tr">${esc(tr[i])}</div>` : ''}</div>`).join('');
  updMemBtn(); document.documentElement.style.setProperty('--qs', S.fs + 'px');
  if (a && a > 1) $('#a' + a)?.scrollIntoView({ block: 'center' }); else scrollTo(0, 0);
  LAST = { s, a: a || 1 }; save('last', LAST); renderHome();
  if (io) io.disconnect(); io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) LAST = { s, a: +e.target.id.slice(1) }; save('last', LAST); }, { rootMargin: '-40% 0px -55% 0px' });
  document.querySelectorAll('.ayah').forEach(x => io.observe(x));
}
function updMemBtn() { const n = (MEM[RS] || []).length; $('#memAll').textContent = n === nV(RS) ? t('memNone') : t('memAll'); }
function toggleMem(s, a, on) { const set = new Set(MEM[s] || []); on === undefined ? (set.has(a) ? set.delete(a) : set.add(a)) : (on ? set.add(a) : set.delete(a)); MEM[s] = [...set].sort((x, y) => x - y); if (!MEM[s].length) delete MEM[s]; save('mem', MEM); renderHome(); }

const AUD = $('#aud'); const PL = { s: 0, a: 0, rep: 0, on: false, single: false };
const p3 = n => String(n).padStart(3, '0');
const ayahUrl = (s, a) => `https://everyayah.com/data/${S.rec}/${p3(s)}${p3(a)}.mp3`;
function playAyah(s, a, single) {
  Object.assign(PL, { s, a, rep: 0, on: true, single: !!single }); AUD.src = ayahUrl(s, a); AUD.play().catch(() => {});
  $('#player').hidden = false; $('#plT').textContent = `${META[s - 1][1]} · ${a}`; $('#plR').textContent = (RECITERS.find(r => r[0] === S.rec) || ['', S.rec])[1]; $('#plTog').textContent = '⏸';
  document.querySelectorAll('.ayah.play').forEach(x => x.classList.remove('play'));
  if (RS === s) { const el = $('#a' + a); if (el) { el.classList.add('play'); if (VIEW === 'quran' && !single) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
  KeepAwake.keepAwake().catch(() => {});
}
AUD.addEventListener('ended', () => {
  if (!PL.on) return;
  if (++PL.rep < +$('#plRep').value) { AUD.currentTime = 0; AUD.play().catch(() => {}); return; }
  if (PL.single) { PL.on = false; $('#plTog').textContent = '▶'; KeepAwake.allowSleep().catch(() => {}); if (PL.cb) { const c = PL.cb; PL.cb = null; c(); } return; }
  if (PL.a < nV(PL.s)) playAyah(PL.s, PL.a + 1); else { PL.on = false; $('#plTog').textContent = '▶'; KeepAwake.allowSleep().catch(() => {}); }
});
AUD.addEventListener('error', () => { if (PL.on) alertMsg('Audio : ' + (navigator.onLine ? 'erreur de chargement' : 'pas de connexion internet')); });

/* ---------- Récitation (hifz) en direct ---------- */
const REC = { s: 0, a0: 1, W: [], st: [], pos: 0, t0: 0 };
let TJ = null; const tjLoad = async () => { if (TJ === null) { try { TJ = await getJ('./data/tajweed.json'); } catch { TJ = false; } } return TJ; };
const TJR = { madda_normal: ['Madd naturel (2)', 'Natural madd (2)', 'مد طبيعي (2)'], madda_permissible: ['Madd permis (2-4-6)', 'Permissible madd (2-4-6)', 'مد جائز (2-4-6)'], madda_obligatory: ['Madd obligatoire (4-5)', 'Obligatory madd (4-5)', 'مد واجب (4-5)'], madda_necessary: ['Madd nécessaire (6)', 'Necessary madd (6)', 'مد لازم (6)'],
  ghunnah: ['Ghunna', 'Ghunnah', 'غنة'], ikhafa: ['Ikhfa', 'Ikhfa', 'إخفاء'], ikhafa_shafawi: ['Ikhfa chafawi', 'Ikhfa shafawi', 'إخفاء شفوي'], iqlab: ['Iqlab', 'Iqlab', 'إقلاب'], idgham_ghunnah: ['Idgham avec ghunna', 'Idgham with ghunnah', 'إدغام بغنة'], idgham_wo_ghunnah: ['Idgham sans ghunna', 'Idgham without ghunnah', 'إدغام بلا غنة'], idgham_shafawi: ['Idgham chafawi', 'Idgham shafawi', 'إدغام شفوي'], qalaqah: ['Qalqala', 'Qalqalah', 'قلقلة'], ham_wasl: ['Lettres non prononcées', 'Silent letters', 'حروف لا تُنطق'] };
const LI = () => ({ fr: 0, en: 1, ar: 2 }[S.lang]);
function tjLegend() { $('#tjLegend').innerHTML = `<h2 style="font-size:16px">${esc(t('tajwid'))}</h2><div class="legend">` + Object.entries(TJR).map(([k, v]) => `<div><i class="tj-${k}" style="background:currentColor"></i>${esc(v[LI()])}</div>`).join('') + `</div><div class="note">${esc(t('tjNote'))}</div>`; }
// mot (texte simple ou découpé en couleurs de tajwid)
function wordHTML(s, a, i, w) {
  const tw = S.tj && !WARSH() && TJ && TJ[s - 1] && TJ[s - 1][a - 1] && TJ[s - 1][a - 1][i];
  return tw ? tw.map(([c, x]) => c ? `<span class="tj-${esc(c)}">${esc(x)}</span>` : esc(x)).join('') : esc(w);
}
function fillRecSel() { $('#recS').innerHTML = META.map((m, i) => `<option value="${i + 1}">${i + 1}. ${esc(m[1])} — ${esc(m[0])}</option>`).join(''); if (REC.s) $('#recS').value = REC.s; }
async function setRec(s, a) {
  await quran(); if (S.tj) await tjLoad();
  s = Math.min(114, Math.max(1, s)); a = Math.min(nV(s), Math.max(1, a || 1));
  const W = []; for (let v = a; v <= nV(s); v++) QAR[s - 1][v - 1].split(/\s+/).filter(w => norm(w)).forEach((w, i) => W.push({ w, a: v, i }));
  Object.assign(REC, { s, a0: a, W, st: W.map(() => ''), pos: 0, t0: 0 });
  $('#recS').value = s; $('#recA').value = a; $('#recA').max = nV(s);
  $('#recText').innerHTML = W.map((x, k) => `<span class="w" id="rw${k}" data-rw="${k}">${wordHTML(s, x.a, x.i, x.w)}</span>${(k === W.length - 1 || W[k + 1].a !== x.a) ? ` <span class="am">${x.a}</span>` : ''}`).join(' ');
  $('#recText').scrollTop = 0; paintAll();
}
function cls(k) { const st = REC.st[k]; if (st) return st; if (k === REC.pos) return 'cur' + ($('#recHide').checked ? ' h' : ''); return $('#recHide').checked ? 'h' : 'pend'; }
function paint(k) { const el = document.getElementById('rw' + k); if (el) el.className = 'w ' + cls(k); }
function paintAll() { for (let k = 0; k < REC.W.length; k++) paint(k); stats(); }
function stats() {
  const ok = REC.st.filter(x => x === 'ok').length, bad = REC.st.filter(x => x === 'wrong' || x === 'skip').length;
  $('#recOk').textContent = '✓ ' + num(ok); $('#recBad').textContent = '✗ ' + num(bad);
  const w = REC.W[Math.min(REC.pos, REC.W.length - 1)]; if (w) $('#recPos').textContent = t('ayah', { a: w.a, n: nV(REC.s) });
}
function follow() { const el = document.getElementById('rw' + Math.min(REC.pos, REC.W.length - 1)), box = $('#recText'); if (!el) return;
  const top = el.offsetTop - box.offsetTop; if (top > box.scrollTop + box.clientHeight * .6 || top < box.scrollTop) box.scrollTop = Math.max(0, top - box.clientHeight * .3); }
// révélation mot par mot (auto-évaluation)
function reveal(upto) {
  if (!REC.t0) REC.t0 = Date.now();
  upto = Math.min(upto, REC.W.length);
  for (let k = REC.pos; k < upto; k++) { REC.st[k] = 'ok'; paint(k); }
  REC.pos = Math.max(REC.pos, upto); paint(REC.pos); stats(); follow();
  if (REC.pos >= REC.W.length) setTimeout(recap, 400);
}
function nextVerse() { const a = REC.W[REC.pos] && REC.W[REC.pos].a; if (a == null) return; let k = REC.pos; while (k < REC.W.length && REC.W[k].a === a) k++; reveal(k); }
function markWrong(k) { if (k == null || k < 0 || k >= REC.pos) return; REC.st[k] = REC.st[k] === 'wrong' ? 'ok' : 'wrong'; paint(k); stats(); if (REC.st[k] === 'wrong') vib('heavy'); }
function finish() { if (REC.pos) recap(); }
function recap() {
  const n = REC.pos, ok = REC.st.slice(0, n).filter(x => x === 'ok').length, wr = REC.st.filter(x => x === 'wrong').length, sk = 0, hi = 0;
  const tot = ok + wr + sk + hi, sc = tot ? Math.round(ok / tot * 100) : 0, dur = REC.t0 ? Math.round((Date.now() - REC.t0) / 1000) : 0;
  const a1 = REC.W[REC.a0 - REC.a0] ? REC.a0 : 1, aN = REC.W[Math.max(0, n - 1)] ? REC.W[Math.max(0, n - 1)].a : a1;
  $('#rcSur').textContent = `${META[REC.s - 1][1]} · ${a1}–${aN}`; $('#rcScore').textContent = sc + ' %';
  $('#rcGrade').textContent = t('grades')[sc >= 95 ? 0 : sc >= 85 ? 1 : sc >= 70 ? 2 : 3];
  $('#rcCd').innerHTML = [[ok, 'rcOk'], [wr, 'rcWrong'], [n, 'rcWords'], [`${Math.floor(dur / 60)}:${String(dur % 60).padStart(2, '0')}`, 'rcTime']].map(([v, k]) => `<div><b>${typeof v === 'number' ? num(v) : v}</b><span>${esc(t(k))}</span></div>`).join('');
  const errs = REC.W.map((x, k) => [x, k]).filter(([x, k]) => REC.st[k] === 'wrong');
  $('#rcList').innerHTML = errs.length ? errs.map(([x, k]) => `<div><span>${esc(t('ayahShort'))} ${x.a} · ${esc(t('rcWrong1'))}</span><span class="ar bad-q">${esc(x.w)}</span></div>`).join('') : `<p class="mute">${esc(t('rcNone'))}</p>`;
  // mémorisation : versets récités sans faute
  const byA = {}; REC.W.slice(0, n).forEach((x, k) => { byA[x.a] = (byA[x.a] ?? true) && REC.st[k] === 'ok'; });
  Object.entries(byA).forEach(([a, good]) => { if (good) toggleMem(REC.s, +a, true); });
  REV[REC.s] = Date.now(); save('rev', REV);
  const H = load('hist', []); H.unshift({ s: REC.s, a1, aN, sc, d: Date.now() }); save('hist', H.slice(0, 30));
  REC.firstErr = errs.length ? errs[0][0].a : null; $('#rcFix').hidden = !errs.length;
  renderProg(); if (!$('#recapD').open) $('#recapD').showModal(); vib('heavy');
}
function renderProg() { const c = memCount(); $('#pBar').style.width = (c / 6236 * 100) + '%'; $('#pPct').textContent = t('pct', { n: num(c), p: num(+(c / 6236 * 100).toFixed(1)) });
  const H = load('hist', []); $('#hist').innerHTML = H.length ? `<p class="mute" style="margin:0 0 4px">${esc(t('histT'))}</p>` + H.slice(0, 5).map(h => `<div class="sw"><span>${esc(META[h.s - 1][1])} ${h.a1}–${h.aN} <span class="mute">· ${new Intl.DateTimeFormat(loc(), { day: 'numeric', month: 'short' }).format(h.d)}</span></span><b class="${h.sc >= 85 ? 'ok-q' : h.sc < 70 ? 'bad-q' : ''}">${h.sc} %</b></div>`).join('') : '';
  const ks = Object.keys(MEM).map(Number).sort((a, b) => a - b), old = ks.filter(s => !REV[s] || Date.now() - REV[s] > 7 * 864e5);
  $('#revL').innerHTML = `<p class="mute">${esc(old.length ? t('rev') : t('revNone'))}</p>` + (old.length ? `<div class="chips" style="margin-bottom:10px">${old.map(s => `<button data-rs="${s}">${s}. ${esc(META[s - 1][1])}</button>`).join('')}</div>` : '');
  $('#progL').innerHTML = ks.map(s => { const m = META[s - 1], n = MEM[s].length; return `<div class="it" data-s="${s}"><div class="num"><span>${s}</span></div><div class="grow"><b>${esc(m[1])}</b> <span class="mute">${num(n)}/${num(m[4])}</span><div class="bar"><i style="width:${n / m[4] * 100}%"></i></div></div><div class="sn">${esc(m[0])}</div></div>`; }).join(''); }

/* ---------- Adhkar & tasbih ---------- */
let DSEG = new Date().getHours() < 14 ? 0 : 1, DC = load('dc', {});
async function renderDhikr() { const k = 'mep'[DSEG], day = new Date().toDateString(); if (DC.day !== day) DC = { day };
  document.querySelectorAll('#dSeg button').forEach((b, i) => b.classList.toggle('on', i === DSEG)); await quran();
  const QH = WARSH() ? (QHAFS = QHAFS || await getJ('./data/ar.json')) : QAR;
  $('#dList').innerHTML = DK.map((x, i) => [x, i]).filter(([x]) => x.w.includes(k)).map(([x, i]) => { const ar = x.q ? (x.q.length === 2 ? [QH[1][254]] : QH[x.q[0] - 1]).join(' ۝ ') : x.ar, c = DC[k + i] || 0;
    return `<div class="card"><div class="${x.q ? 'qt' : 'dk'}" style="${x.q ? 'font-size:22px' : ''}">${esc(ar)}</div>${S.lang !== 'ar' ? `<div class="tr">${esc(x[S.lang])}</div>` : ''}<div class="row" style="margin-top:10px;justify-content:flex-end"><button class="cnt ${c >= x.n ? 'done' : ''}" data-dk="${k + i}" data-n="${x.n}">${num(Math.min(c, x.n))} / ${num(x.n)}</button></div></div>`; }).join(''); }
const TOPT = ['سُبْحَانَ اللَّهِ', 'الْحَمْدُ لِلَّهِ', 'اللَّهُ أَكْبَرُ', 'لَا إِلَٰهَ إِلَّا اللَّهُ', 'أَسْتَغْفِرُ اللَّهَ', 'اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ']; let TI = 0, TC = 0;
function drawTas() { $('#tasChips').innerHTML = TOPT.map((x, i) => `<button class="${i === TI ? 'on' : ''}" data-ti="${i}" style="font-family:'Noto Naskh Arabic'">${x}</button>`).join(''); $('#tasB').textContent = num(TC);
  const d = new Date().toDateString(); if (TAS.d !== d) TAS = { d, n: 0 }; $('#tasInfo').textContent = t('tasInfo', { n: num(TAS.n) }); }

/* ---------- Direct (ouvre les chaînes officielles dans YouTube) ---------- */
const yt = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q) + '&sp=EgJAAQ%253D%253D';
const LIVE = [
  { url: yt('قناة القرآن الكريم بث مباشر مكة'), art: '<rect width="320" height="150" fill="#0f2c25"/><circle cx="262" cy="36" r="13" fill="#f2dfae"/><path d="M0 118h320v32H0z" fill="#e8e1cf" opacity=".25"/><g fill="#e8e1cf" opacity=".55"><rect x="22" y="60" width="8" height="58"/><rect x="290" y="60" width="8" height="58"/><path d="M18 60h16l-8-14zM286 60h16l-8-14z"/></g><rect x="128" y="52" width="64" height="66" fill="#0a0a0a"/><rect x="128" y="65" width="64" height="7" fill="#d4af37"/>' },
  { url: yt('قناة السنة النبوية بث مباشر المدينة'), art: '<rect width="320" height="150" fill="#10302c"/><path d="M0 120h320v30H0z" fill="#e8e1cf" opacity=".2"/><path d="M120 120V88h80v32z" fill="#e8e1cf" opacity=".5"/><path d="M134 88a26 26 0 0 1 52 0z" fill="#2f8f5b"/><rect x="158" y="52" width="4" height="12" fill="#d4af37"/><g fill="#e8e1cf" opacity=".6"><rect x="60" y="46" width="10" height="74"/><path d="M56 46h18l-9-20z"/><rect x="250" y="46" width="10" height="74"/><path d="M246 46h18l-9-20z"/></g>' },
  { url: yt('إذاعة القرآن الكريم السعودية بث مباشر'), art: '<rect width="320" height="150" fill="#1a1f3a"/><g fill="none" stroke="#e5c37a" stroke-width="3" opacity=".8"><path d="M140 75a20 20 0 0 1 40 0"/><path d="M125 75a35 35 0 0 1 70 0"/><path d="M110 75a50 50 0 0 1 100 0"/></g><rect x="152" y="75" width="16" height="50" rx="4" fill="#e5c37a"/>' }];
function renderLive() {
  $('#lvList').innerHTML = LIVE.map((l, i) => `<div class="card"><a class="live" href="${l.url}" target="_blank" rel="noopener"><svg viewBox="0 0 320 150" style="width:100%;border-radius:14px;display:block">${l.art}</svg>
    <div class="row" style="margin-top:10px"><div class="grow"><b>${esc(t('lv')[i])}</b><div class="mute">${esc(t('lvD')[i])}</div></div><span class="tag">▶ YouTube</span></div></a></div>`).join('')
    + `<div class="card"><a class="live" href="https://www.youtube.com/feed/you" target="_blank" rel="noopener"><div class="row"><div class="grow"><b>${esc(t('ytT'))}</b><div class="mute">${esc(t('ytD'))}</div></div><span class="tag">▶ YouTube</span></div></a></div>`;
}
/* ---------- Réglages ---------- */
function openSet() {
  $('#sLang').innerHTML = [['fr', 'Français'], ['ar', 'العربية'], ['en', 'English']].map(([k, n]) => `<button data-l="${k}" class="${S.lang === k ? 'on' : ''}">${n}</button>`).join('');
  $('#sWall').innerHTML = Object.entries(WALL).map(([k, w]) => `<button data-wall="${k}" class="${S.wall === k ? 'on' : ''}" aria-label="${esc(w.n[S.lang])}"><svg viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice">${w.svg().replace(/id="(w\d\w*)"/g, 'id="t$1"').replace(/url\(#(w\d\w*)\)/g, 'url(#t$1)')}</svg><span>${esc(w.n[S.lang])}</span></button>`).join('');
  $('#cityQ').value = ''; $('#cityR').innerHTML = ''; $('#cityCur').textContent = '📍 ' + S.place + ` (${S.lat.toFixed(3)}, ${S.lon.toFixed(3)})`; $('#cityQ').placeholder = t('citySearch');
  $('#sMeth').innerHTML = Object.entries(METH).map(([k, m]) => `<option value="${k}">${esc(m[0])}${k === 'CUS' ? '' : ` (${m[1]}° / ${typeof m[2] === 'string' ? m[2] + ' min' : m[2] + '°'})`}</option>`).join('');
  $('#sMeth').value = S.meth; $('#cus').hidden = S.meth !== 'CUS'; $('#sCf').value = S.cf || 18; $('#sCi').value = S.ci || 17; $('#sAsr').value = S.asr; $('#sHl').value = S.hl || 'auto'; $('#sTr').value = S.tr;
  $('#sAdj').innerHTML = t('P').map((p, i) => `<div style="width:30%"><label style="margin:2px 0">${esc(p)}</label><input type="number" data-adj="${i}" value="${S.adj[i] || 0}"></div>`).join('');
  $('#sNotif').innerHTML = t('P').map((p, i) => i === 1 ? '' : `<label class="sw"><span>${esc(p)} <span class="ar">${PAR[i]}</span></span><input type="checkbox" data-nt="${i}" ${S.notif[i] ? 'checked' : ''}></label>`).join('');
  $('#sAlm').innerHTML = PK.map((pi, k) => `<div class="sw"><span>${esc(t('P')[pi])} <span class="ar">${PAR[pi]}</span></span><span class="row" style="gap:6px;flex-wrap:nowrap"><select data-am="${k}" style="width:auto">${t('almModes').map((x, j) => `<option value="${j}" ${+S.alm.mode[k] === j ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select><select data-an="${k}" style="width:auto">${[5, 10, 15, 20, 30, 45, 60].map(x => `<option value="${x}" ${+S.alm.min[k] === x ? 'selected' : ''}>${x} min</option>`).join('')}</select></span></div>`).join('');
  $('#sAlmSnd').innerHTML = ALSND.map((x, j) => `<option value="${x}">${esc(t('almSnds')[j])}</option>`).join(''); $('#sAlmSnd').value = S.alm.snd; $('#sAlmSnz').value = S.alm.snz;
  $('#sVoice').innerHTML = ADHANS.length ? ADHANS.map(a => `<option value="${esc(a.id)}">${esc(a.name)}</option>`).join('') : `<option value="">${esc(t('noAdhan'))}</option>`; $('#sVoice').value = S.voice;
  $('#sRec').innerHTML = RECITERS.filter(r => (!OKREC || OKREC.includes(r[0])) && (S.riw === 'warsh') === r[0].startsWith('warsh')).map(r => `<option value="${r[0]}">${esc(r[1])}</option>`).join(''); $('#sRec').value = S.rec; $('#sRiw').value = S.riw || 'hafs';
  $('#setD').showModal();
}
function closeSet() {
  S.meth = $('#sMeth').value; S.cf = +$('#sCf').value || 18; S.ci = +$('#sCi').value || 17; S.asr = +$('#sAsr').value; S.hl = $('#sHl').value;
  S.adj = [...document.querySelectorAll('[data-adj]')].map(x => +x.value || 0);
  document.querySelectorAll('[data-nt]').forEach(x => S.notif[+x.dataset.nt] = x.checked);
  S.alm = { mode: PK.map((_, k) => +$(`[data-am="${k}"]`).value), min: PK.map((_, k) => +$(`[data-an="${k}"]`).value), snd: $('#sAlmSnd').value, snz: +$('#sAlmSnz').value };
  S.voice = $('#sVoice').value; S.rec = $('#sRec').value || S.rec;
  const riw = $('#sRiw').value; if (riw !== (S.riw || 'hafs')) { S.riw = riw; QAR = null; REC.s = 0; const r = RECITERS.find(x => (riw === 'warsh') === x[0].startsWith('warsh') && (!OKREC || OKREC.includes(x[0]))); if (r) S.rec = r[0]; if (!$('#qRead').hidden) setTimeout(() => openSurah(RS), 0); }
  const trc = $('#sTr').value !== S.tr; S.tr = $('#sTr').value;
  save('set', S); $('#adh').pause(); $('#setD').close(); curN = null; applyLang(); scheduleAdhan(); if (trc && !$('#qRead').hidden) openSurah(RS);
}

/* ---------- recherche de ville ---------- */
let CQ = 0, CR = [];
async function citySearch(q) {
  const id = ++CQ; q = q.trim(); if (q.length < 2) { $('#cityR').innerHTML = ''; return; }
  const n = q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  let res = CITIES.filter(c => c[0].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(n)).map(c => ({ name: c[0], sub: '', lat: c[1], lon: c[2] }));
  draw(res);
  try {
    const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=8&language=${S.lang}&name=${encodeURIComponent(q)}`); const j = await r.json();
    if (id !== CQ) return;
    res = res.concat((j.results || []).map(x => ({ name: x.name, sub: [x.admin1, x.country].filter(Boolean).join(', '), lat: x.latitude, lon: x.longitude })));
    draw(res);
  } catch { if (!res.length) $('#cityR').innerHTML = `<p class="mute">${esc(t('cityOff'))}</p>`; }
  function draw(list) { CR = list; $('#cityR').innerHTML = list.slice(0, 10).map((c, i) => `<div class="it" data-ci="${i}"><div class="grow"><b>${esc(c.name)}</b><div class="mute">${esc(c.sub)}</div></div></div>`).join(''); }
}
$('#cityQ').addEventListener('input', e => { clearTimeout(citySearch.t); citySearch.t = setTimeout(() => citySearch(e.target.value), 350); });
document.addEventListener('click', e => { const it = e.target.closest('[data-ci]'); if (!it) return; const c = CR[+it.dataset.ci]; if (!c) return;
  S.lat = +(+c.lat).toFixed(4); S.lon = +(+c.lon).toFixed(4); S.place = c.name; S.city = -3; save('set', S);
  $('#cityR').innerHTML = ''; $('#cityQ').value = ''; $('#cityCur').textContent = '✓ ' + c.name + (c.sub ? ' · ' + c.sub : ''); curN = null; renderPrayer(); tick(); scheduleAdhan(); });

/* ---------- partager l'application ---------- */
const APP_URL = 'https://github.com/djinaya/nour/releases/latest/download/Nour.apk';
async function shareApp() {
  const text = t('shMsg') + '\n' + APP_URL;
  try { if (NATIVE) { await Share.share({ title: 'Nour', text, dialogTitle: t('shBtn') }); return; } } catch (e) { if (String(e).includes('cancel')) return; }
  try { if (navigator.share) { await navigator.share({ title: 'Nour', text }); return; } } catch { return; }
  try { await navigator.clipboard.writeText(text); alertMsg(t('shCopied')); } catch { alertMsg(APP_URL); }
}

/* ---------- événements ---------- */
document.addEventListener('click', async e => {
  const rw = e.target.closest('[data-rw]'); if (rw) { const k = +rw.dataset.rw; if (k >= REC.pos) reveal(k + 1); else markWrong(k); return; }
  const pa = e.target.closest('.ayah[data-pa]'); if (pa && !e.target.closest('button')) { playAyah(RS, +pa.dataset.pa, true); return; }
  const b = e.target.closest('button,.it'); if (!b) return;
  if (b.matches('.it[data-s]')) { openSurah(+b.dataset.s); return; }
  if (b.dataset.a) { const a = +b.dataset.a; toggleMem(RS, a); $('#a' + a).classList.toggle('mem'); updMemBtn(); return; }
  if (b.dataset.wall) { S.wall = b.dataset.wall; save('set', S); setWall(S.wall); document.querySelectorAll('#sWall button').forEach(x => x.classList.toggle('on', x === b)); return; }
  if (b.dataset.l) { S.lang = b.dataset.l; document.querySelectorAll('#sLang button').forEach(x => x.classList.toggle('on', x === b)); return; }
  if (b.dataset.rs) { setRec(+b.dataset.rs, 1); scrollTo(0, 0); return; }
  if (b.dataset.dk) { const k = b.dataset.dk, n = +b.dataset.n; DC[k] = Math.min(n, (DC[k] || 0) + 1); save('dc', DC); b.textContent = num(DC[k]) + ' / ' + num(n); b.classList.toggle('done', DC[k] >= n); vib(DC[k] >= n ? 'heavy' : 'light'); return; }
  if (b.dataset.i !== undefined && b.closest('#dSeg')) { DSEG = +b.dataset.i; renderDhikr(); return; }
  if (b.dataset.ti !== undefined) { TI = +b.dataset.ti; TC = 0; drawTas(); return; }
  switch (b.id) {
    case 'setb': openSet(); break;
    case 'shareb': case 'shareb2': shareApp(); break; case 'sClose': closeSet(); break;
    case 'gps': case 'sGps': if (await useGps()) $('#cityCur').textContent = '📍 ' + S.place; break;
    case 'sTest': { const a = ADHANS.find(x => x.id === $('#sVoice').value); const A = $('#adh'); if (!A.paused) { A.pause(); b.textContent = t('test'); } else if (a) { A.src = './adhan/' + a.file; A.play().catch(() => {}); b.textContent = '⏹'; A.onended = () => b.textContent = t('test'); } break; }
    case 'permGo': askPerm(); break;
    case 'sAlmTest': { const A = $('#adh'); if (!A.paused) { A.pause(); b.textContent = t('test'); } else { A.src = './alarm/' + $('#sAlmSnd').value + '.ogg'; A.loop = false; A.play().catch(() => {}); b.textContent = '⏹'; A.onended = () => b.textContent = t('test'); } break; }
    case 'back': $('#qRead').hidden = true; $('#qList').hidden = false; renderList(); break;
    case 'fsp': S.fs = Math.min(44, S.fs + 2); save('set', S); document.documentElement.style.setProperty('--qs', S.fs + 'px'); break;
    case 'fsm': S.fs = Math.max(18, S.fs - 2); save('set', S); document.documentElement.style.setProperty('--qs', S.fs + 'px'); break;
    case 'memAll': { const all = (MEM[RS] || []).length === nV(RS); for (let a = 1; a <= nV(RS); a++) toggleMem(RS, a, !all); document.querySelectorAll('.ayah').forEach(x => x.classList.toggle('mem', !all)); updMemBtn(); break; }
    case 'playS': playAyah(RS, LAST && LAST.s === RS ? LAST.a : 1); break;
    case 'plTog': if (AUD.paused) { AUD.play().catch(() => {}); PL.on = true; b.textContent = '⏸'; } else { AUD.pause(); b.textContent = '▶'; } break;
    case 'plNext': if (PL.a < nV(PL.s)) playAyah(PL.s, PL.a + 1); break;
    case 'plPrev': if (PL.a > 1) playAyah(PL.s, PL.a - 1); break;
    case 'plX': AUD.pause(); PL.on = false; $('#player').hidden = true; document.querySelectorAll('.ayah.play').forEach(x => x.classList.remove('play')); KeepAwake.allowSleep().catch(() => {}); break;
    case 'tjB': S.tj = !S.tj; save('set', S); $('#recTj').checked = S.tj; openSurah(RS, LAST && LAST.s === RS ? LAST.a : 1); break;
    case 'toRec': location.hash = 'hifz'; setRec(RS, 1); break;
    case 'revW': reveal(REC.pos + 1); break;
    case 'revV': nextVerse(); break;
    case 'errB': markWrong(REC.pos - 1); break;
    case 'endB': finish(); break;
    case 'listen': { const w = REC.W[Math.min(REC.pos, REC.W.length - 1)]; if (w) playAyah(REC.s, w.a, true); break; }
    case 'rcClose': $('#recapD').close(); break;
    case 'rcRetry': $('#recapD').close(); setRec(REC.s, REC.a0); break;
    case 'rcFix': $('#recapD').close(); setRec(REC.s, REC.firstErr || REC.a0); break;
    case 'lastGo': openSurah(LAST ? LAST.s : 1, LAST ? LAST.a : 1); break;
    case 'tasB': { const g = +$('#tasGoal').value; TC++; TAS.n++; save('tas', TAS); vib(TC % g === 0 ? 'heavy' : 'light'); $('#tasB').textContent = num(TC); $('#tasInfo').textContent = t('tasInfo', { n: num(TAS.n) }); break; }
    case 'tasR': TC = 0; drawTas(); break;
  }
});
$('#sq').addEventListener('input', renderList);

$('#sMeth').addEventListener('change', e => $('#cus').hidden = e.target.value !== 'CUS');
$('#recS').addEventListener('change', e => setRec(+e.target.value, 1)); $('#recA').addEventListener('change', e => setRec(REC.s, +e.target.value));
$('#recHide').addEventListener('change', () => { S.hide = $('#recHide').checked; save('set', S); paintAll(); });
$('#recTj').addEventListener('change', async () => { S.tj = $('#recTj').checked; save('set', S); $('#tjLegend').hidden = !S.tj; if (S.tj) { await tjLoad(); tjLegend(); } if (REC.s) { const st = REC.st.slice(), p = REC.pos, t0 = REC.t0; await setRec(REC.s, REC.a0); REC.st = st; REC.pos = p; REC.t0 = t0; paintAll(); } });
addEventListener('hashchange', route);
/* touche retour d'Android : fermer, revenir, puis réduire l'app */
App.addListener('backButton', () => {
  const d = [...document.querySelectorAll('dialog[open]')]; if (d.length) { d[d.length - 1].close(); return; }
  if (VIEW === 'quran' && !$('#qRead').hidden) { $('#qRead').hidden = true; $('#qList').hidden = false; renderList(); return; }
  if (VIEW !== 'home') { location.hash = 'home'; return; }
  App.minimizeApp().catch(() => {});
}).catch(() => {});
document.addEventListener('visibilitychange', () => { if (!document.hidden) { curN = null; tick(); checkPerm(); } });

function setWall(k) { const w = WALL[k] || WALL.nuit; $('#sky').innerHTML = w.svg(); }
setWall(S.wall);

(async () => {
  try { OKREC = await getJ('./data/reciters_ok.json'); if (OKREC && !OKREC.includes(S.rec) && OKREC[0]) S.rec = OKREC[0]; } catch { OKREC = null; }
  await loadAdhans();
  $('#recHide').checked = !!S.hide; $('#recTj').checked = !!S.tj;
  applyLang(); drawTas(); setInterval(tick, 1000);
  if (NATIVE) {
    LocalNotifications.addListener('localNotificationReceived', () => {});
    const first = !load('init', false);
    if (first) { save('init', true); await LocalNotifications.requestPermissions().catch(() => null); await useGps(); }
    await checkPerm(); scheduleAdhan();
  }
})();
