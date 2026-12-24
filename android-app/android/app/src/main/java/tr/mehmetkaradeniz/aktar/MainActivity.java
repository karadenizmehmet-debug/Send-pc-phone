package tr.mehmetkaradeniz.aktar;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(ApkUpdaterPlugin.class);
        registerPlugin(AgPlugin.class);
        registerPlugin(PaylasPlugin.class);
        registerPlugin(ArkaPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
