package app.nour.coran;

import android.graphics.Color;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;

/** Grand widget : prochaine prière avec compte à rebours + les 5 horaires de la journée. */
public class PrayerWidgetLarge extends PrayerWidget {
    @Override protected int layout() { return R.layout.widget_large; }

    private static final int[] NAMES = { R.id.n0, R.id.n1, R.id.n2, R.id.n3, R.id.n4 };
    private static final int[] TIMES = { R.id.t0, R.id.t1, R.id.t2, R.id.t3, R.id.t4 };

    @Override
    protected void fillExtra(RemoteViews v, JSONObject d, JSONArray items, int k) throws Exception {
        JSONArray names = d.getJSONArray("names");
        String day = items.getJSONObject(k).getString("d");
        int row = 0;
        for (int j = 0; j < items.length() && row < 5; j++) {
            JSONObject o = items.getJSONObject(j);
            if (!o.getString("d").equals(day) || o.getInt("i") == 1) continue;
            boolean cur = j == k;
            int col = cur ? Color.parseColor("#E5C37A") : Color.parseColor("#F4EEE0");
            v.setTextViewText(NAMES[row], names.getString(o.getInt("i")));
            v.setTextViewText(TIMES[row], hm(o.getLong("t")));
            v.setTextColor(NAMES[row], col);
            v.setTextColor(TIMES[row], col);
            row++;
        }
    }
}
