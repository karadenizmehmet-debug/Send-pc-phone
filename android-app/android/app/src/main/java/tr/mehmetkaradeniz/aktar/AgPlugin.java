package tr.mehmetkaradeniz.aktar;

import android.content.Context;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.util.Collections;

// Yerel ağ yardımcıları (Mehmet Karadeniz, 2026-2027).
// Wi-Fi'de internet yoksa Android trafiği mobil veriye yollar; PC'ye ulaşmak için uygulamayı Wi-Fi'ye bağlarız.
@CapacitorPlugin(name = "Ag")
public class AgPlugin extends Plugin {

    private ConnectivityManager cm() {
        return (ConnectivityManager) getContext().getSystemService(Context.CONNECTIVITY_SERVICE);
    }

    // Cihazın özel IPv4 adresleri (Wi-Fi, hotspot): taranacak ağları bulmak için
    @PluginMethod
    public void adresler(PluginCall call) {
        JSArray liste = new JSArray();
        try {
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ni.isUp() || ni.isLoopback()) continue;
                for (InterfaceAddress ia : ni.getInterfaceAddresses()) {
                    InetAddress a = ia.getAddress();
                    if (!(a instanceof Inet4Address) || !a.isSiteLocalAddress()) continue;
                    JSObject o = new JSObject();
                    o.put("ip", a.getHostAddress());
                    o.put("onek", ia.getNetworkPrefixLength());
                    o.put("ad", ni.getName());
                    liste.put(o);
                }
            }
        } catch (Exception e) { /* boş liste */ }
        JSObject r = new JSObject();
        r.put("liste", liste);
        call.resolve(r);
    }

    private ConnectivityManager.NetworkCallback izleyici = null;

    // Uygulamanın yeni bağlantılarını Wi-Fi ağına yönlendir. Wi-Fi giderse bağ kendiliğinden çözülür
    // (yoksa uygulama kaybolan ağa bağlı kalır ve internetten de bağlanamaz).
    @PluginMethod
    public void wifiyeBagla(PluginCall call) {
        boolean ok = false, wifi = false;
        try {
            for (Network n : cm().getAllNetworks()) {
                NetworkCapabilities nc = cm().getNetworkCapabilities(n);
                if (nc != null && nc.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) {
                    wifi = true;
                    ok = cm().bindProcessToNetwork(n);
                    if (ok) izle(n);
                    break;
                }
            }
            if (!wifi) cm().bindProcessToNetwork(null);
        } catch (Exception e) { ok = false; }
        JSObject r = new JSObject();
        r.put("ok", ok);
        r.put("wifi", wifi);
        call.resolve(r);
    }

    private void izle(final Network bagli) {
        birak();
        izleyici = new ConnectivityManager.NetworkCallback() {
            @Override
            public void onLost(Network n) {
                if (n.equals(bagli)) {
                    try { cm().bindProcessToNetwork(null); } catch (Exception e) { /* yok say */ }
                    JSObject o = new JSObject();
                    notifyListeners("wifiGitti", o);
                }
            }
        };
        try {
            cm().registerNetworkCallback(new android.net.NetworkRequest.Builder()
                .addTransportType(NetworkCapabilities.TRANSPORT_WIFI).build(), izleyici);
        } catch (Exception e) { izleyici = null; }
    }

    private void birak() {
        if (izleyici != null) {
            try { cm().unregisterNetworkCallback(izleyici); } catch (Exception e) { /* yok say */ }
            izleyici = null;
        }
    }

    // Varsayılan ağa geri dön (internet bağlantısı için)
    @PluginMethod
    public void coz(PluginCall call) {
        birak();
        try { cm().bindProcessToNetwork(null); } catch (Exception e) { /* yok say */ }
        call.resolve();
    }
}
