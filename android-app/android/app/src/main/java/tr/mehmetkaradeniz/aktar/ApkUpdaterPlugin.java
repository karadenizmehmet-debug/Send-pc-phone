package tr.mehmetkaradeniz.aktar;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

// Yeni APK'yı uygulama içinden indirir ve Android'in kurulum ekranını açar (Mehmet Karadeniz, 2026-2027)
@CapacitorPlugin(name = "ApkUpdater")
public class ApkUpdaterPlugin extends Plugin {

    @PluginMethod
    public void install(PluginCall call) {
        final String adres = call.getString("url");
        if (adres == null || !adres.startsWith("https://")) {
            call.reject("adres");
            return;
        }
        final Context ctx = getContext();
        if (Build.VERSION.SDK_INT >= 26 && !ctx.getPackageManager().canRequestPackageInstalls()) {
            Intent ayar = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + ctx.getPackageName()));
            ayar.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(ayar);
            call.reject("izin");
            return;
        }
        new Thread(() -> {
            try {
                File dosya = new File(ctx.getCacheDir(), "aktar-guncelleme.apk");
                HttpURLConnection bag = (HttpURLConnection) new URL(adres).openConnection();
                bag.setConnectTimeout(15000);
                bag.setReadTimeout(30000);
                int toplam = bag.getContentLength(), alinan = 0, son = -1;
                try (InputStream girdi = bag.getInputStream(); FileOutputStream cikti = new FileOutputStream(dosya)) {
                    byte[] tampon = new byte[64 * 1024];
                    int n;
                    while ((n = girdi.read(tampon)) > 0) {
                        cikti.write(tampon, 0, n);
                        alinan += n;
                        int yuzde = toplam > 0 ? (int) (alinan * 100L / toplam) : 0;
                        if (yuzde != son) {
                            son = yuzde;
                            JSObject o = new JSObject();
                            o.put("yuzde", yuzde);
                            notifyListeners("ilerleme", o);
                        }
                    }
                }
                Uri uri = FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".fileprovider", dosya);
                Intent kur = new Intent(Intent.ACTION_VIEW);
                kur.setDataAndType(uri, "application/vnd.android.package-archive");
                kur.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(kur);
                call.resolve();
            } catch (Exception e) {
                call.reject(String.valueOf(e.getMessage()));
            }
        }).start();
    }
}
