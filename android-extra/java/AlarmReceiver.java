package app.nour.coran;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import androidx.core.app.NotificationCompat;
import org.json.JSONObject;

/** Déclenche le réveil : notification plein écran qui sonne en boucle jusqu'à l'arrêt. */
public class AlarmReceiver extends BroadcastReceiver {
    static final String FIRE = "app.nour.coran.REVEIL", STOP = "app.nour.coran.REVEIL_STOP", SNOOZE = "app.nour.coran.REVEIL_SNOOZE";
    static final int NOTIF = 7100;

    @Override
    public void onReceive(Context ctx, Intent intent) {
        String a = intent.getAction() == null ? "" : intent.getAction();
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (STOP.equals(a)) { nm.cancel(NOTIF); AlarmScheduler.schedule(ctx); return; }
        if (SNOOZE.equals(a)) { snooze(ctx); nm.cancel(NOTIF); return; }
        if (Intent.ACTION_BOOT_COMPLETED.equals(a)) { AlarmScheduler.schedule(ctx); return; }
        if (!FIRE.equals(a)) return;

        JSONObject d = AlarmScheduler.data(ctx), cur = AlarmScheduler.current(ctx);
        String sound = d == null ? "alarm_bips" : d.optString("sound", "alarm_bips");
        String title = cur != null ? cur.optString("title", "Nour") : d != null ? d.optString("snoozeTitle", "Nour") : "Nour";
        String body = cur != null ? cur.optString("body", "") : "";
        String stopTxt = d == null ? "Arrêter" : d.optString("stop", "Arrêter"), snoozeTxt = d == null ? "Répéter" : d.optString("snooze", "Répéter");

        Intent full = new Intent(ctx, AlarmActivity.class).putExtra("title", title).putExtra("body", body).putExtra("stop", stopTxt).putExtra("snooze", snoozeTxt)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_USER_ACTION);
        PendingIntent fullPi = PendingIntent.getActivity(ctx, 7101, full, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent stopPi = PendingIntent.getBroadcast(ctx, 7102, new Intent(ctx, AlarmReceiver.class).setAction(STOP), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent snoozePi = PendingIntent.getBroadcast(ctx, 7103, new Intent(ctx, AlarmReceiver.class).setAction(SNOOZE), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);

        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, AlarmScheduler.channel(ctx, sound))
                .setSmallIcon(ctx.getResources().getIdentifier("ic_stat_nour", "drawable", ctx.getPackageName()))
                .setContentTitle(title).setContentText(body)
                .setPriority(NotificationCompat.PRIORITY_MAX).setCategory(NotificationCompat.CATEGORY_ALARM)
                .setFullScreenIntent(fullPi, true).setContentIntent(fullPi).setOngoing(true).setAutoCancel(false)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .addAction(0, stopTxt, stopPi).addAction(0, snoozeTxt, snoozePi)
                .setTimeoutAfter(10 * 60000L);
        Notification n = b.build();
        n.flags |= Notification.FLAG_INSISTENT;      // le son se répète jusqu'à l'arrêt
        try { nm.notify(NOTIF, n); } catch (SecurityException ignored) {}
        AlarmScheduler.schedule(ctx);                 // prépare déjà le réveil suivant
    }

    static void snooze(Context ctx) {
        JSONObject d = AlarmScheduler.data(ctx);
        int min = d == null ? 5 : d.optInt("snoozeMin", 5);
        JSONObject cur = AlarmScheduler.current(ctx);
        ctx.getSharedPreferences(AlarmScheduler.PREFS, Context.MODE_PRIVATE).edit()
                .putLong("nour_snooze_at", System.currentTimeMillis() + min * 60000L).apply();
        AlarmScheduler.schedule(ctx);
    }
}
