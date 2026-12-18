package com.cavaluma.app;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(OrientationMediasPlugin.class);
        registerPlugin(FichierSauvegardePlugin.class);
        bridgeBuilder.addWebViewListener(new WebViewListener() {
            @Override
            public void onPageCommitVisible(WebView view, String url) {
                if (!url.startsWith(getBridge().getLocalUrl() + "/")) return;

                view.evaluateJavascript(
                    "(async () => {" +
                    "  if (!('serviceWorker' in navigator)) return;" +
                    "  const scope = new URL('/', location.href).href;" +
                    "  const script = new URL('/sw.js', location.href).href;" +
                    "  const registration = await navigator.serviceWorker.getRegistration(scope);" +
                    "  if (!registration || registration.scope !== scope ||" +
                    "      ![registration.active, registration.waiting, registration.installing]" +
                    "        .some(worker => worker && worker.scriptURL === script)) return;" +
                    "  const controlled = navigator.serviceWorker.controller?.scriptURL === script;" +
                    "  if (!await registration.unregister()) throw new Error('Désinscription impossible');" +
                    "  if (controlled) location.reload();" +
                    "})().catch(error => console.error('Impossible de désactiver le cache web Android', error));",
                    null
                );
            }
        });
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
