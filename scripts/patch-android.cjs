// Ajoute les permissions, le son des adhans et l'icône de notification au projet Android généré
const fs = require('fs'), path = require('path');
const res0 = 'android/app/src/main/res';
const man = 'android/app/src/main/AndroidManifest.xml';
let m = fs.readFileSync(man, 'utf8');
const perms = ['ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION', 'POST_NOTIFICATIONS', 'SCHEDULE_EXACT_ALARM', 'RECEIVE_BOOT_COMPLETED', 'WAKE_LOCK', 'VIBRATE', 'USE_FULL_SCREEN_INTENT'];
const add = perms.filter(p => !m.includes(`android.permission.${p}"`)).map(p => `    <uses-permission android:name="android.permission.${p}" />`).join('\n');
m = m.replace('</manifest>', `${add}\n    <uses-feature android:name="android.hardware.location.gps" android:required="false" />\n</manifest>`);
// widgets de l'écran d'accueil
const rcv = `
        <receiver android:name=".PrayerWidget" android:exported="true" android:label="Nour · Prochaine prière">
            <intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE" /><action android:name="android.intent.action.TIME_SET" /><action android:name="android.intent.action.TIMEZONE_CHANGED" /></intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/widget_small_info" />
        </receiver>
        <receiver android:name=".PrayerWidgetLarge" android:exported="true" android:label="Nour · Horaires du jour">
            <intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE" /><action android:name="android.intent.action.TIME_SET" /><action android:name="android.intent.action.TIMEZONE_CHANGED" /></intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/widget_large_info" />
        </receiver>
        <receiver android:name=".AlarmReceiver" android:exported="false" />
        <activity android:name=".AlarmActivity" android:exported="false" android:showWhenLocked="true" android:turnScreenOn="true" android:excludeFromRecents="true" android:launchMode="singleInstance" android:theme="@android:style/Theme.Material.NoActionBar.Fullscreen" />
        <receiver android:name=".WidgetTick" android:exported="true">
            <intent-filter><action android:name="android.intent.action.BOOT_COMPLETED" /></intent-filter>
        </receiver>
    </application>`;
if (!m.includes('.PrayerWidget"')) m = m.replace('</application>', rcv);
fs.writeFileSync(man, m);
// code Java et ressources des widgets
const jdir = 'android/app/src/main/java/app/nour/coran';
fs.mkdirSync(jdir, { recursive: true });
for (const f of fs.readdirSync('android-extra/java')) fs.copyFileSync(path.join('android-extra/java', f), path.join(jdir, f));
for (const d of fs.readdirSync('android-extra/res')) { fs.mkdirSync(path.join(res0, d), { recursive: true }); for (const f of fs.readdirSync(path.join('android-extra/res', d))) fs.copyFileSync(path.join('android-extra/res', d, f), path.join(res0, d, f)); }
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
