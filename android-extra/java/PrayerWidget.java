package app.nour.coran;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.SystemClock;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** Petit widget : prochaine prière, son heure et un compte à rebours. */
public class PrayerWidget extends AppWidgetProvider {
    protected int layout() { return R.layout.widget_small; }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        for (int id : ids) mgr.updateAppWidget(id, build(ctx));
        scheduleNext(ctx);
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        super.onReceive(ctx, intent);
        String a = intent.getAction();
        if (Intent.ACTION_TIME_CHANGED.equals(a) || Intent.ACTION_TIMEZONE_CHANGED.equals(a) || Intent.ACTION_DATE_CHANGED.equals(a)) refreshAll(ctx);
    }

    /** Met à jour tous les widgets Nour (appelé aussi par l'application). */
    public static void refreshAll(Context ctx) {
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        Class<?>[] cls = { PrayerWidget.class, PrayerWidgetLarge.class };
        for (Class<?> c : cls) {
            int[] ids = m.getAppWidgetIds(new ComponentName(ctx, c));
            if (ids.length == 0) continue;
            Intent i = new Intent(ctx, c).setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE).putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
            ctx.sendBroadcast(i);
        }
    }

    protected static JSONObject data(Context ctx) {
        try {
            SharedPreferences p = ctx.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
            String s = p.getString("nour_widget", null);
            return s == null ? null : new JSONObject(s);
        } catch (Exception e) { return null; }
    }

    /** Index (dans items) de la prochaine prière (hors chourouq), ou -1. */
    protected static int nextIndex(JSONArray items, long now) throws Exception {
        for (int k = 0; k < items.length(); k++) {
            JSONObject o = items.getJSONObject(k);
            if (o.getInt("i") != 1 && o.getLong("t") > now) return k;
        }
        return -1;
    }

    protected static String hm(long t) { return new SimpleDateFormat("HH:mm", Locale.ROOT).format(new Date(t)); }

    protected RemoteViews build(Context ctx) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), layout());
        Intent open = new Intent(ctx, MainActivity.class);
        v.setOnClickPendingIntent(R.id.w_root, PendingIntent.getActivity(ctx, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        JSONObject d = data(ctx);
        try {
            if (d == null) throw new Exception("vide");
            JSONArray items = d.getJSONArray("items"), names = d.getJSONArray("names");
            long now = System.currentTimeMillis();
            int k = nextIndex(items, now);
            if (k < 0) throw new Exception("périmé");
            JSONObject n = items.getJSONObject(k);
            v.setTextViewText(R.id.w_label, d.optString("label", "Prochaine prière") + " · " + d.optString("place", ""));
            v.setTextViewText(R.id.w_name, names.getString(n.getInt("i")));
            v.setTextViewText(R.id.w_time, hm(n.getLong("t")));
            v.setChronometer(R.id.w_count, SystemClock.elapsedRealtime() + (n.getLong("t") - now), null, true);
            if (android.os.Build.VERSION.SDK_INT >= 24) v.setChronometerCountDown(R.id.w_count, true);
            fillExtra(v, d, items, k);
        } catch (Exception e) {
            v.setTextViewText(R.id.w_label, "Nour");
            v.setTextViewText(R.id.w_name, "Ouvrez l'application");
            v.setTextViewText(R.id.w_time, "");
        }
        return v;
    }

    protected void fillExtra(RemoteViews v, JSONObject d, JSONArray items, int k) throws Exception {}

    /** Réveille les widgets juste après la prochaine prière pour passer à la suivante. */
    protected static void scheduleNext(Context ctx) {
        try {
            JSONObject d = data(ctx); if (d == null) return;
            JSONArray items = d.getJSONArray("items");
            int k = nextIndex(items, System.currentTimeMillis()); if (k < 0) return;
            long at = items.getJSONObject(k).getLong("t") + 1000;
            Intent i = new Intent(ctx, WidgetTick.class);
            PendingIntent pi = PendingIntent.getBroadcast(ctx, 4242, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            if (am != null) am.setAndAllowWhileIdle(AlarmManager.RTC, at, pi);
        } catch (Exception ignored) {}
    }
}
