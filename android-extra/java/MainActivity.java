package app.nour.coran;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onPause() {
        super.onPause();
        PrayerWidget.refreshAll(this);   // les horaires ont pu changer dans l'application
        AlarmScheduler.schedule(this);   // et les réveils avant la prière
    }
}
