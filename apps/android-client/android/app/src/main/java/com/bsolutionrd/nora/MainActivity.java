package com.bsolutionrd.nora;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private boolean loaded;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        String target = getIntent().getStringExtra(ServerConnection.EXTRA_URL);
        if (loaded || target == null || bridge == null || bridge.getWebView() == null) return;
        loaded = true;
        bridge.getWebView().post(() -> bridge.getWebView().loadUrl(target));
    }
}
