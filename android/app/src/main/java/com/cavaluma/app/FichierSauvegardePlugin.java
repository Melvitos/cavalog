package com.cavaluma.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.io.OutputStream;

@CapacitorPlugin(name = "FichierSauvegarde")
public class FichierSauvegardePlugin extends Plugin {
    private OutputStream sortie;

    @PluginMethod
    public void creer(PluginCall call) {
        String nom = call.getString("nom");
        if (nom == null || sortie != null) {
            call.reject("Création du fichier impossible");
            return;
        }
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("application/json");
        intent.putExtra(Intent.EXTRA_TITLE, nom);
        startActivityForResult(call, intent, "fichierChoisi");
    }

    @ActivityCallback
    private void fichierChoisi(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK) {
            JSObject reponse = new JSObject();
            reponse.put("annule", true);
            call.resolve(reponse);
            return;
        }
        Intent data = result.getData();
        Uri uri = data == null ? null : data.getData();
        if (uri == null) {
            call.reject("Fichier de destination indisponible");
            return;
        }
        try {
            sortie = getContext().getContentResolver().openOutputStream(uri, "wt");
            if (sortie == null) throw new IOException("Fichier inaccessible");
            JSObject reponse = new JSObject();
            reponse.put("annule", false);
            call.resolve(reponse);
        } catch (IOException | SecurityException error) {
            call.reject("Impossible d'ouvrir le fichier", error);
        }
    }

    @PluginMethod
    public void ecrire(PluginCall call) {
        String base64 = call.getString("base64");
        if (sortie == null || base64 == null) {
            call.reject("Fichier non ouvert");
            return;
        }
        try {
            sortie.write(Base64.decode(base64, Base64.DEFAULT));
            call.resolve();
        } catch (IOException | IllegalArgumentException error) {
            call.reject("Impossible d'écrire le fichier", error);
        }
    }

    @PluginMethod
    public void fermer(PluginCall call) {
        if (sortie == null) {
            call.reject("Fichier non ouvert");
            return;
        }
        try {
            sortie.close();
            sortie = null;
            call.resolve();
        } catch (IOException error) {
            sortie = null;
            call.reject("Impossible de fermer le fichier", error);
        }
    }
}
