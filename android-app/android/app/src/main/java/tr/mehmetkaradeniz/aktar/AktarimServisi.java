package tr.mehmetkaradeniz.aktar;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;

// Ön plan servisi: aktarım sürerken Android'in uygulamayı durdurmasını, işlemciyi ve Wi-Fi'yi uyutmasını önler
// (Mehmet Karadeniz, 2026-2027).
public class AktarimServisi extends Service {

    private static final String KANAL = "aktarim";
    private static final int NO = 41;
    private static final long KILIT_SURESI = 6L * 3600 * 1000;   // unutulursa pili bitirmesin

    private static final Object KILIT = new Object();
    private static AktarimServisi calisan = null;
    private static boolean isteniyor = false;   // sayfa servisin açık kalmasını istiyor mu
    private static boolean basliyor = false;    // başlatma istendi, onStartCommand henüz gelmedi
    private static String baslik = "Aktar", metin = "";
    private static int yuzde = -1;

    private PowerManager.WakeLock islemci = null;
    private WifiManager.WifiLock wifi = null;

    static void goster(Context c, String yeniBaslik, String yeniMetin, int yeniYuzde) {
        synchronized (KILIT) {
            baslik = yeniBaslik;
            metin = yeniMetin;
            yuzde = yeniYuzde;
            isteniyor = true;
            if (calisan != null) {
                NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
                if (nm != null) nm.notify(NO, calisan.bildirim());
                return;
            }
            if (basliyor) return;
            basliyor = true;
            try {
                ContextCompat.startForegroundService(c, new Intent(c, AktarimServisi.class));
            } catch (RuntimeException e) {
                basliyor = false;
                isteniyor = false;
                throw e;
            }
        }
    }

    // Servis henüz başlıyorsa kapatmayı onStartCommand yapar: startForeground çağrılmadan durdurmak uygulamayı çökertir
    static void bitir() {
        synchronized (KILIT) {
            isteniyor = false;
            if (calisan != null) calisan.kapan();
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        synchronized (KILIT) {
            basliyor = false;
            try {
                ServiceCompat.startForeground(this, NO, bildirim(),
                    Build.VERSION.SDK_INT >= 29 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC : 0);
            } catch (RuntimeException e) {
                stopSelf();
                return START_NOT_STICKY;
            }
            calisan = this;
            if (isteniyor) uyanikTut();
            else kapan();
        }
        return START_NOT_STICKY;
    }

    private void uyanikTut() {
        if (islemci != null) return;
        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (pm != null) {
            islemci = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "aktar:aktarim");
            islemci.setReferenceCounted(false);
            islemci.acquire(KILIT_SURESI);
        }
        WifiManager wm = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
        if (wm != null) {
            wifi = wm.createWifiLock(WifiManager.WIFI_MODE_FULL_HIGH_PERF, "aktar:aktarim");
            wifi.setReferenceCounted(false);
            wifi.acquire();
        }
    }

    private void birak() {
        if (islemci != null && islemci.isHeld()) islemci.release();
        if (wifi != null && wifi.isHeld()) wifi.release();
        islemci = null;
        wifi = null;
    }

    private void kapan() {
        if (calisan == this) calisan = null;
        birak();
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
        stopSelf();
    }

    private Notification bildirim() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.createNotificationChannel(new NotificationChannel(KANAL, "Aktarım", NotificationManager.IMPORTANCE_LOW));
        }
        Intent ac = new Intent(this, MainActivity.class);
        ac.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent dokun = PendingIntent.getActivity(this, 0, ac, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        return new NotificationCompat.Builder(this, KANAL)
            .setSmallIcon(android.R.drawable.stat_sys_upload)
            .setContentTitle(baslik)
            .setContentText(metin)
            .setContentIntent(dokun)
            .setProgress(100, Math.max(0, yuzde), yuzde < 0)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .build();
    }

    @Override
    public void onDestroy() {
        synchronized (KILIT) {
            if (calisan == this) calisan = null;
            birak();
        }
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
