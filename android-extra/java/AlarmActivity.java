package app.nour.coran;

import android.app.Activity;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.TextView;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** Écran plein du réveil, visible même téléphone verrouillé. */
public class AlarmActivity extends Activity {
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true); }
        else getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setContentView(R.layout.alarm_activity);
        Intent i = getIntent();
        ((TextView) findViewById(R.id.a_clock)).setText(new SimpleDateFormat("HH:mm", Locale.ROOT).format(new Date()));
        ((TextView) findViewById(R.id.a_title)).setText(i.getStringExtra("title"));
        ((TextView) findViewById(R.id.a_body)).setText(i.getStringExtra("body"));
        Button stop = findViewById(R.id.a_stop), snooze = findViewById(R.id.a_snooze);
        if (i.getStringExtra("stop") != null) stop.setText(i.getStringExtra("stop"));
        if (i.getStringExtra("snooze") != null) snooze.setText(i.getStringExtra("snooze"));
        stop.setOnClickListener(v -> { cancel(); AlarmScheduler.schedule(this); finish(); });
        snooze.setOnClickListener(v -> { AlarmReceiver.snooze(this); cancel(); finish(); });
    }

    private void cancel() {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        nm.cancel(AlarmReceiver.NOTIF);
    }
}
