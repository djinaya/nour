import * as adhan from 'adhan';

// Paramètres des méthodes (source : AlAdhan / adhan-js). [nom, fajr°, isha° ou 'N' minutes, maghrib (° ou 'N' minutes), base adhan-js, minutes ajoutées par prière]
export const METH = {
  // Le calendrier des Habous ajoute 5 min de précaution au Dhohr et au Maghrib (vérifié sur 7 villes, décembre 2026)
  MA:  ['Maroc — Ministère des Habous', 19, 17, null, null, { dhuhr: 5, maghrib: 5 }],
  MWL: ['Ligue islamique mondiale (MWL)', 18, 17, null, 'MuslimWorldLeague'],
  UOIF:['France — UOIF', 12, 12],
  UQ:  ['La Mecque — Umm al-Qura', 18.5, '90', null, 'UmmAlQura'],
  EG:  ['Égypte — Autorité générale', 19.5, 17.5, null, 'Egyptian'],
  DZ:  ['Algérie', 18, 17],
  TN:  ['Tunisie', 18, 18],
  TR:  ['Turquie — Diyanet', 18, 17, null, 'Turkey'],
  ISNA:['Amérique du Nord — ISNA', 15, 15, null, 'NorthAmerica'],
  MC:  ['Moonsighting Committee', 18, 18, null, 'MoonsightingCommittee'],
  KR:  ['Karachi — Univ. des sciences islamiques', 18, 18, null, 'Karachi'],
  GULF:['Région du Golfe', 19.5, '90'],
  KW:  ['Koweït', 18, 17.5, null, 'Kuwait'],
  QA:  ['Qatar', 18, '90', null, 'Qatar'],
  DXB: ['Dubaï', 18.2, 18.2, null, 'Dubai'],
  JO:  ['Jordanie — Awqaf', 18, 18, '5'],
  SG:  ['Singapour — MUIS', 20, 18, null, 'Singapore'],
  MY:  ['Malaisie — JAKIM', 20, 18],
  ID:  ['Indonésie — Kemenag', 20, 18],
  RU:  ['Russie — Administration spirituelle', 16, 15],
  PT:  ['Portugal — Communauté islamique de Lisbonne', 18, '77', '3'],
  TEH: ['Téhéran — Institut de géophysique', 17.7, 14, 4.5, 'Tehran'],
  JAF: ['Chiite Ithna Ashari — Qom', 16, 14, 4],
  CUS: ['Personnalisée', 18, 17]
};

export function params(S) {
  const M = METH[S.meth] || METH.MA;
  let p;
  if (M[4] && S.meth !== 'CUS') p = adhan.CalculationMethod[M[4]]();
  else {
    p = adhan.CalculationMethod.Other();
    const f = S.meth === 'CUS' ? +S.cf || 18 : M[1], i = S.meth === 'CUS' ? +S.ci || 17 : M[2];
    p.fajrAngle = f;
    if (typeof i === 'string') { p.ishaInterval = +i; p.ishaAngle = 0; } else p.ishaAngle = i;
    if (typeof M[3] === 'number') p.maghribAngle = M[3];
    if (typeof M[3] === 'string') p.methodAdjustments = { ...p.methodAdjustments, maghrib: +M[3] };
    if (M[5]) p.methodAdjustments = { ...p.methodAdjustments, ...M[5] };
  }
  p.madhab = S.asr === 2 ? adhan.Madhab.Hanafi : adhan.Madhab.Shafi;
  const a = S.adj || [];
  p.adjustments = { fajr: a[0] || 0, sunrise: a[1] || 0, dhuhr: a[2] || 0, asr: a[3] || 0, maghrib: a[4] || 0, isha: a[5] || 0 };
  return p;
}

export function dayTimes(S, date) {
  const c = new adhan.Coordinates(S.lat, S.lon), p = params(S);
  p.highLatitudeRule = S.hl && S.hl !== 'auto' ? adhan.HighLatitudeRule[S.hl] : adhan.HighLatitudeRule.recommended(c);
  const t = new adhan.PrayerTimes(c, date, p);
  return [t.fajr, t.sunrise, t.dhuhr, t.asr, t.maghrib, t.isha];
}

export function qibla(lat, lon) {
  const b = adhan.Qibla(new adhan.Coordinates(lat, lon));
  const r = d => d * Math.PI / 180, k = [21.4225, 39.8262];
  const a = Math.sin(r(k[0] - lat) / 2) ** 2 + Math.cos(r(lat)) * Math.cos(r(k[0])) * Math.sin(r(k[1] - lon) / 2) ** 2;
  return { b, km: Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))) };
}
