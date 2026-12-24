package tr.mehmetkaradeniz.aktar;

import android.content.ContentResolver;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

// Android Paylaş menüsünden gelen dosya ve metinleri sayfaya iletir (Mehmet Karadeniz, 2026-2027).
// Paylaşan uygulamanın verdiği okuma izni geçicidir: dosya önce önbelleğe kopyalanır, sayfa okuyunca silinir.
@CapacitorPlugin(name = "Paylas")
public class PaylasPlugin extends Plugin {

    private static final String ISLENDI = "aktarIslendi";
    private static final long ARTIK_OMRU = 24L * 3600 * 1000;

    private File klasor() {
        return new File(getContext().getCacheDir(), "paylasim");
    }

    @Override
    public void load() {
        artiklariSil();
        isle(getActivity().getIntent());   // uygulama kapalıyken paylaşıldıysa
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        isle(intent);   // uygulama açıkken paylaşıldıysa
    }

    private void isle(Intent intent) {
        if (intent == null) return;
        final String eylem = intent.getAction();
        final boolean tek = Intent.ACTION_SEND.equals(eylem);
        if (!tek && !Intent.ACTION_SEND_MULTIPLE.equals(eylem)) return;
        // Son uygulamalar ekranından dönünce Android eski paylaşımı yeniden verir: ikinci kez gönderme
        if ((intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;

        final List<Uri> adresler = new ArrayList<>();
        String metin = null;
        try {
            if (intent.getBooleanExtra(ISLENDI, false)) return;
            intent.putExtra(ISLENDI, true);
            if (tek) {
                Uri u = intent.getParcelableExtra(Intent.EXTRA_STREAM);
                if (u != null) adresler.add(u);
            } else {
                ArrayList<Uri> l = intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
                if (l != null) for (Uri u : l) if (u != null) adresler.add(u);
            }
            CharSequence m = intent.getCharSequenceExtra(Intent.EXTRA_TEXT);
            if (adresler.isEmpty() && m != null && m.toString().trim().length() > 0) metin = m.toString().trim();
        } catch (RuntimeException e) {
            return;   // bozuk paylaşım verisi
        }
        if (adresler.isEmpty() && metin == null) return;

        final String sonMetin = metin;
        if (!adresler.isEmpty()) {
            JSObject b = new JSObject();
            b.put("durum", "basladi");
            bildir(b);
        }
        new Thread(() -> {
            JSArray liste = new JSArray();
            int hatali = 0;
            for (Uri u : adresler) {
                JSObject o = kopyala(u);
                if (o == null) hatali++;
                else liste.put(o);
            }
            JSObject r = new JSObject();
            r.put("dosyalar", liste);
            r.put("hatali", hatali);
            if (sonMetin != null) r.put("metin", sonMetin);
            bildir(r);
        }).start();
    }

    // Sayfa henüz açılmadıysa olay bekletilir. Eklenti iş parçacığında çalışır: dinleyici tam o anda eklenirse olay kaybolmasın
    private void bildir(JSObject o) {
        getBridge().execute(() -> notifyListeners("paylasim", o, true));
    }

    private JSObject kopyala(Uri u) {
        // Yalnızca başka uygulamaların content:// adresleri: file:// ya da kendi sağlayıcımızla uygulamanın özel dosyaları istenemesin
        String yetkili = u.getAuthority();
        if (!ContentResolver.SCHEME_CONTENT.equals(u.getScheme()) || yetkili == null) return null;
        if (yetkili.substring(yetkili.lastIndexOf('@') + 1).startsWith(getContext().getPackageName())) return null;
        File hedef = new File(klasor(), UUID.randomUUID().toString());
        try {
            ContentResolver cr = getContext().getContentResolver();
            if (!klasor().isDirectory() && !klasor().mkdirs()) return null;
            long boyut = 0;
            try (InputStream girdi = cr.openInputStream(u); OutputStream cikti = new FileOutputStream(hedef)) {
                if (girdi == null) throw new java.io.IOException("açılamadı");
                byte[] tampon = new byte[256 * 1024];
                int n;
                while ((n = girdi.read(tampon)) > 0) {
                    cikti.write(tampon, 0, n);
                    boyut += n;
                }
            }
            String tur = cr.getType(u);
            JSObject o = new JSObject();
            o.put("yol", hedef.getAbsolutePath());
            o.put("ad", ad(cr, u, tur));
            o.put("tur", tur == null ? "" : tur);
            o.put("boyut", boyut);
            return o;
        } catch (Exception e) {
            hedef.delete();   // yer kalmadı ya da kaynak okunamadı
            return null;
        }
    }

    private String ad(ContentResolver cr, Uri u, String tur) {
        String ad = null;
        try (Cursor c = cr.query(u, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst() && !c.isNull(0)) ad = c.getString(0);
        } catch (Exception e) { /* adı vermeyen sağlayıcı */ }
        if (ad == null || ad.trim().isEmpty()) {
            String uz = tur == null ? null : android.webkit.MimeTypeMap.getSingleton().getExtensionFromMimeType(tur);
            ad = "paylasim-" + System.currentTimeMillis() + (uz == null ? "" : "." + uz);
        }
        return ad.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_");
    }

    // Sayfa dosyayı okuduktan sonra kopyayı siler
    @PluginMethod
    public void sil(PluginCall call) {
        String yol = call.getString("yol");
        if (yol != null) new File(klasor(), new File(yol).getName()).delete();   // yalnızca paylaşım klasöründen
        call.resolve();
    }

    private void artiklariSil() {
        File[] l = klasor().listFiles();
        if (l == null) return;
        for (File f : l) if (System.currentTimeMillis() - f.lastModified() > ARTIK_OMRU) f.delete();
    }
}
