package app.nour.coran;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Reçoit l'alarme de la prochaine prière, et le redémarrage du téléphone. */
public class WidgetTick extends BroadcastReceiver {
    @Override public void onReceive(Context ctx, Intent intent) { PrayerWidget.refreshAll(ctx); if (Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) AlarmScheduler.schedule(ctx); }
}
