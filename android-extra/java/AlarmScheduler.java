package app.nour.coran;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;

/** Programme le prochain réveil avant la prière, à partir des horaires calculés par l'application. */
public class AlarmScheduler {
    static final String PREFS = "CapacitorStorage", KEY = "nour_alarms";
    static final int REQ = 7001;

    static JSONObject data(Context ctx) {
        try {
            String s = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, null);
            return s == null ? null : new JSONObject(s);
        } catch (Exception e) { return null; }
    }

    /** Prochain réveil à venir (ou un réveil reporté), puis programmation exacte. */
    public static void schedule(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        PendingIntent fire = PendingIntent.getBroadcast(ctx, REQ, new Intent(ctx, AlarmReceiver.class).setAction(AlarmReceiver.FIRE),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        am.cancel(fire);
        try {
            JSONObject d = data(ctx); if (d == null) return;
            long now = System.currentTimeMillis(), best = Long.MAX_VALUE;
            JSONArray items = d.getJSONArray("items");
            for (int k = 0; k < items.length(); k++) { long t = items.getJSONObject(k).getLong("t"); if (t > now && t < best) best = t; }
            long snooze = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getLong("nour_snooze_at", 0);
            if (snooze > now && snooze < best) best = snooze;
            if (best == Long.MAX_VALUE) return;
            Intent show = new Intent(ctx, MainActivity.class);
            PendingIntent showPi = PendingIntent.getActivity(ctx, REQ + 1, show, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            boolean exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
            if (exact) am.setAlarmClock(new AlarmManager.AlarmClockInfo(best, showPi), fire);
            else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, best, fire);
        } catch (Exception ignored) {}
    }

    /** Élément du réveil qui sonne maintenant (le plus proche de l'heure actuelle). */
    static JSONObject current(Context ctx) {
        try {
            JSONObject d = data(ctx); if (d == null) return null;
            JSONArray items = d.getJSONArray("items"); long now = System.currentTimeMillis(); JSONObject best = null; long diff = Long.MAX_VALUE;
            for (int k = 0; k < items.length(); k++) { JSONObject o = items.getJSONObject(k); long x = Math.abs(o.getLong("t") - now); if (x < diff) { diff = x; best = o; } }
            return diff < 30 * 60000L ? best : null;
        } catch (Exception e) { return null; }
    }

    /** Canal de notification du réveil : son doux choisi, en boucle, réglé comme une alarme. */
    static String channel(Context ctx, String sound) {
        String id = "nour_reveil_" + sound;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = ctx.getSystemService(NotificationManager.class);
            if (nm.getNotificationChannel(id) == null) {
                NotificationChannel ch = new NotificationChannel(id, "Réveil avant la prière", NotificationManager.IMPORTANCE_HIGH);
                int res = ctx.getResources().getIdentifier(sound, "raw", ctx.getPackageName());
                Uri uri = Uri.parse("android.resource://" + ctx.getPackageName() + "/" + res);
                ch.setSound(uri, new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
                ch.enableVibration(true);
                ch.setBypassDnd(true);
                ch.setLockscreenVisibility(android.app.Notification.VISIBILITY_PUBLIC);
                nm.createNotificationChannel(ch);
            }
        }
        return id;
    }
}
