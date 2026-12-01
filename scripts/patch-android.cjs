// Ajoute les permissions, le son des adhans et l'icône de notification au projet Android généré
const fs = require('fs'), path = require('path');
const man = 'android/app/src/main/AndroidManifest.xml';
let m = fs.readFileSync(man, 'utf8');
const perms = ['RECORD_AUDIO', 'MODIFY_AUDIO_SETTINGS', 'ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION', 'POST_NOTIFICATIONS', 'SCHEDULE_EXACT_ALARM', 'RECEIVE_BOOT_COMPLETED', 'WAKE_LOCK', 'VIBRATE'];
const add = perms.filter(p => !m.includes(`android.permission.${p}"`)).map(p => `    <uses-permission android:name="android.permission.${p}" />`).join('\n');
m = m.replace('</manifest>', `${add}\n    <uses-feature android:name="android.hardware.location.gps" android:required="false" />\n    <queries><intent><action android:name="android.speech.RecognitionService" /></intent></queries>\n</manifest>`);
if (!m.includes('usesCleartextTraffic')) m = m.replace('<application', '<application android:usesCleartextTraffic="true"');
fs.writeFileSync(man, m);
const res = 'android/app/src/main/res';
fs.mkdirSync(path.join(res, 'raw'), { recursive: true });
if (fs.existsSync('public/adhan')) for (const f of fs.readdirSync('public/adhan')) if (f.endsWith('.mp3')) fs.copyFileSync(path.join('public/adhan', f), path.join(res, 'raw', f));
fs.mkdirSync(path.join(res, 'drawable'), { recursive: true });
fs.writeFileSync(path.join(res, 'drawable', 'ic_stat_nour.xml'), `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24"><path android:fillColor="#FFFFFFFF" android:pathData="M12,2a10,10 0,1 0,7.07 17.07A8,8 0,1 1,12 2z"/></vector>`);
// pas de compression des modèles et sons (chargement plus rapide)
const g = 'android/app/build.gradle'; let b = fs.readFileSync(g, 'utf8');
if (!b.includes('noCompress')) b = b.replace(/android\s*\{/, `android {\n    androidResources { noCompress += ['mp3'] }`);
const rn = process.env.GITHUB_RUN_NUMBER || '1';
b = b.replace(/versionCode \d+/, 'versionCode ' + rn).replace(/versionName "[^"]*"/, 'versionName "1.0.' + rn + '"');
fs.writeFileSync(g, b);
console.log('Android patché');
