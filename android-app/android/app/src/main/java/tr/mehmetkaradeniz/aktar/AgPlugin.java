package tr.mehmetkaradeniz.aktar;

import android.content.Context;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.NetworkRequest;
import android.os.Handler;
import android.os.Looper;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.Socket;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

import org.json.JSONException;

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

    private static final int WIFI_BEKLEME = 4000;

    private ConnectivityManager.NetworkCallback izleyici = null;

    // Gerçek Wi-Fi ağları. VPN, altındaki Wi-Fi'nin özelliklerini de taşıdığı için "Wi-Fi" gibi görünür: elenir.
    private List<Network> wifiAglari() {
        List<Network> l = new ArrayList<>();
        for (Network n : cm().getAllNetworks()) {
            NetworkCapabilities nc = cm().getNetworkCapabilities(n);
            if (nc != null && nc.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) && !nc.hasTransport(NetworkCapabilities.TRANSPORT_VPN)) l.add(n);
        }
        return l;
    }

    private boolean vpnVar() {
        for (Network n : cm().getAllNetworks()) {
            NetworkCapabilities nc = cm().getNetworkCapabilities(n);
            if (nc != null && nc.hasTransport(NetworkCapabilities.TRANSPORT_VPN)) return true;
        }
        return false;
    }

    private boolean bagla(Network n) {
        try { return cm().bindProcessToNetwork(n); } catch (RuntimeException e) { return false; }
    }

    // Uygulamanın yeni bağlantılarını Wi-Fi ağına yönlendir. Wi-Fi giderse bağ kendiliğinden çözülür
    // (yoksa uygulama kaybolan ağa bağlı kalır ve internetten de bağlanamaz).
    // Doğrudan bağlanamazsa (ör. Wi-Fi'de internet yok, mobil veri öne geçmiş) ağ Android'den açıkça istenir.
    @PluginMethod
    public void wifiyeBagla(PluginCall call) {
        boolean vpn = false;
        List<Network> aglar = new ArrayList<>();
        try {
            vpn = vpnVar();
            aglar = wifiAglari();
        } catch (RuntimeException e) { /* ağ bilgisi okunamadı */ }
        if (aglar.isEmpty()) {
            bagla(null);
            yanit(call, false, false, vpn, "");
            return;
        }
        for (Network n : aglar) {
            if (!bagla(n)) continue;
            izle(n);
            yanit(call, true, true, vpn, "doğrudan");
            return;
        }
        iste(call, vpn);
    }

    private void yanit(PluginCall call, boolean ok, boolean wifi, boolean vpn, String yol) {
        JSObject r = new JSObject();
        r.put("ok", ok);
        r.put("wifi", wifi);
        r.put("vpn", vpn);
        r.put("yol", yol);
        call.resolve(r);
    }

    private void iste(final PluginCall call, final boolean vpn) {
        birak();
        bagla(null);
        final AtomicBoolean yanitlandi = new AtomicBoolean(false);
        final Network[] bagli = {null};
        final ConnectivityManager.NetworkCallback c = new ConnectivityManager.NetworkCallback() {
            @Override
            public void onAvailable(Network n) {
                if (yanitlandi.get() || !bagla(n)) return;
                if (!yanitlandi.compareAndSet(false, true)) { bagla(null); return; }
                bagli[0] = n;
                yanit(call, true, true, vpn, "istekle");
            }

            @Override
            public void onLost(Network n) {
                if (n.equals(bagli[0])) wifiGitti();
            }
        };
        izleyici = c;
        try {
            // Varsayılan istek VPN'i dışlar ve ağda internet olmasını şart koşmaz
            cm().requestNetwork(new NetworkRequest.Builder().addTransportType(NetworkCapabilities.TRANSPORT_WIFI).build(), c);
        } catch (RuntimeException e) {
            izleyici = null;
            if (yanitlandi.compareAndSet(false, true)) yanit(call, false, true, vpn, String.valueOf(e.getMessage()));
            return;
        }
        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            if (!yanitlandi.compareAndSet(false, true)) return;
            if (izleyici == c) birak();
            yanit(call, false, true, vpn, "zaman aşımı");
        }, WIFI_BEKLEME);
    }

    private void wifiGitti() {
        bagla(null);
        notifyListeners("wifiGitti", new JSObject());
    }

    private void izle(final Network bagli) {
        birak();
        izleyici = new ConnectivityManager.NetworkCallback() {
            @Override
            public void onLost(Network n) {
                if (n.equals(bagli)) wifiGitti();
            }
        };
        try {
            cm().registerNetworkCallback(new NetworkRequest.Builder()
                .addTransportType(NetworkCapabilities.TRANSPORT_WIFI).build(), izleyici);
        } catch (Exception e) { izleyici = null; }
    }

    private void birak() {
        if (izleyici != null) {
            try { cm().unregisterNetworkCallback(izleyici); } catch (Exception e) { /* yok say */ }
            izleyici = null;
        }
    }

    // PC'nin bildirdiği adreslerden Wi-Fi üzerinden ulaşılanı bul. Uygulamanın ağını değiştirmez: süren internet bağlantısı etkilenmez.
    @PluginMethod
    public void yokla(PluginCall call) {
        final List<String> adresler = new ArrayList<>();
        try {
            JSArray a = call.getArray("adresler", new JSArray());
            for (int i = 0; i < a.length() && i < 6; i++) adresler.add(a.getString(i));
        } catch (JSONException e) { /* eksik liste */ }
        new Thread(() -> {
            List<Network> aglar = new ArrayList<>();
            try { aglar = wifiAglari(); } catch (RuntimeException e) { /* ağ bilgisi okunamadı */ }
            String bulunan = "";
            for (String h : adresler) {
                for (Network n : aglar) if (bulunan.isEmpty() && aktarVar(n, h)) bulunan = h;
                if (aglar.isEmpty() && bulunan.isEmpty() && aktarVar(null, h)) bulunan = h;   // telefon hotspot açmış olabilir
                if (!bulunan.isEmpty()) break;
            }
            JSObject r = new JSObject();
            r.put("bulunan", bulunan);
            call.resolve(r);
        }).start();
    }

    private boolean aktarVar(Network n, String adres) {
        String[] p = adres.split(":");
        if (p.length != 2) return false;
        try (Socket s = n == null ? new Socket() : n.getSocketFactory().createSocket()) {
            s.connect(new InetSocketAddress(p[0], Integer.parseInt(p[1])), 1500);
            s.setSoTimeout(1500);
            s.getOutputStream().write(("GET /yerel.json HTTP/1.1\r\nHost: " + adres + "\r\nConnection: close\r\n\r\n").getBytes("US-ASCII"));
            StringBuilder b = new StringBuilder();
            byte[] t = new byte[1024];
            int k;
            while (b.length() < 4096 && (k = s.getInputStream().read(t)) > 0) {
                b.append(new String(t, 0, k, "ISO-8859-1"));
                if (b.indexOf("\"aktar\":1") >= 0) return true;
            }
        } catch (Exception e) { /* ulaşılamıyor */ }
        return false;
    }

    // Varsayılan ağa geri dön (internet bağlantısı için)
    @PluginMethod
    public void coz(PluginCall call) {
        birak();
        try { cm().bindProcessToNetwork(null); } catch (Exception e) { /* yok say */ }
        call.resolve();
    }
}
