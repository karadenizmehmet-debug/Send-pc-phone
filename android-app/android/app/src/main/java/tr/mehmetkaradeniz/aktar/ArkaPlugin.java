package tr.mehmetkaradeniz.aktar;

import android.Manifest;
import android.os.Build;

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

    @Override
    protected void handleOnDestroy() {
        AktarimServisi.bitir();
        super.handleOnDestroy();
    }
}
