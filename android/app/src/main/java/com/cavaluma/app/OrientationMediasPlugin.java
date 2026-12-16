package com.cavaluma.app;

import android.content.pm.ActivityInfo;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "OrientationMedias")
public class OrientationMediasPlugin extends Plugin {
    @PluginMethod
    public void autoriserRotation(PluginCall call) {
        definirOrientation(call, ActivityInfo.SCREEN_ORIENTATION_USER);
    }

    @PluginMethod
    public void verrouillerPortrait(PluginCall call) {
        definirOrientation(call, ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
    }

    private void definirOrientation(PluginCall call, int orientation) {
        getActivity().runOnUiThread(() -> {
            try {
                getActivity().setRequestedOrientation(orientation);
                call.resolve();
            } catch (RuntimeException error) {
                call.reject("Impossible de modifier l'orientation", error);
            }
        });
    }
}
