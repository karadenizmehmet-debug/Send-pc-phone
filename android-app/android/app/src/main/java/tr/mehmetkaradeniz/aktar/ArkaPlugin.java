package tr.mehmetkaradeniz.aktar;

import android.Manifest;
import android.graphics.Color;
import android.os.Build;
import android.view.Window;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

// Aktarım sürerken ekran kapansa da çalışmayı sürdüren servisin köprüsü (Mehmet Karadeniz, 2026-2027)
@CapacitorPlugin(name = "Arka", permissions = @Permission(alias = "bildirim", strings = {Manifest.permission.POST_NOTIFICATIONS}))
public class ArkaPlugin extends Plugin {

    @PluginMethod
    public void goster(PluginCall call) {
        try {
            AktarimServisi.goster(getContext(), call.getString("baslik", "Aktar"), call.getString("metin", ""), call.getInt("yuzde", -1));
            call.resolve();
        } catch (RuntimeException e) {
            call.reject(String.valueOf(e.getMessage()));   // Android servisi başlatmaya izin vermedi: aktarım uygulama açıkken sürer
        }
    }

    @PluginMethod
    public void bitir(PluginCall call) {
        AktarimServisi.bitir();
        call.resolve();
    }

    // Android 13+: ilerleme bildiriminin görünmesi için izin gerekir. Verilmezse servis yine çalışır.
    @PluginMethod
    public void izin(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("bildirim") != PermissionState.GRANTED)
            requestPermissionForAlias("bildirim", call, "izinSonuc");
        else call.resolve();
    }

    @PermissionCallback
    private void izinSonuc(PluginCall call) {
        call.resolve();
    }

    // Durum ve gezinme çubuğu sayfanın gece/gündüz rengini alır
    @PluginMethod
    public void cubuk(PluginCall call) {
        final boolean koyu = Boolean.TRUE.equals(call.getBoolean("koyu", false));
        final int renk;
        try {
            renk = Color.parseColor(call.getString("renk", "#000000"));
        } catch (IllegalArgumentException e) {
            call.reject("renk");
            return;
        }
        getActivity().runOnUiThread(() -> {
            Window w = getActivity().getWindow();
            WindowInsetsControllerCompat k = WindowCompat.getInsetsController(w, w.getDecorView());
            // Koyu simge desteklemeyen eski Android'de açık renkli çubukta simgeler görünmez olurdu
            if (koyu || Build.VERSION.SDK_INT >= 23) w.setStatusBarColor(renk);
            if (koyu || Build.VERSION.SDK_INT >= 26) w.setNavigationBarColor(renk);
            k.setAppearanceLightStatusBars(!koyu);
            k.setAppearanceLightNavigationBars(!koyu);
            call.resolve();
        });
    }

    @Override
    protected void handleOnDestroy() {
        AktarimServisi.bitir();
        super.handleOnDestroy();
    }
}
