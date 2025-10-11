package com.stagit.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import androidx.annotation.NonNull;

import org.json.JSONException;
import org.json.JSONObject;
import java.io.IOException;

import okhttp3.Call;
import okhttp3.Callback;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;

public class UpdateManager {
    private static final String UPDATE_URL = "https://stag-it.in/api/version";
    private final Activity activity;
    private final OkHttpClient client;

    public UpdateManager(Activity activity) {
        this.activity = activity;
        this.client = new OkHttpClient();
    }

    public void checkForUpdates() {
        String currentVersion = getCurrentVersion();
        
        Request request = new Request.Builder()
            .url(UPDATE_URL)
            .addHeader("x-app-version", currentVersion)
            .build();

        client.newCall(request).enqueue(new Callback() {
            @Override
            public void onFailure(@NonNull Call call, @NonNull IOException e) {
                e.printStackTrace();
            }

            @Override
            public void onResponse(@NonNull Call call, @NonNull Response response) throws IOException {
                String responseData = response.body().string();
                android.util.Log.d("UpdateManager", "Response code: " + response.code());
                android.util.Log.d("UpdateManager", "Response body: " + responseData);

                try {
                    JSONObject json = new JSONObject(responseData);
                    
                    // If response code is 426, force update is required
                    if (response.code() == 426 || json.optBoolean("isUpdateRequired", false)) {
                        String updateMessage = json.optString("updateMessage", "A required update is available. Please update to continue.");
                        String updateUrl = json.optString("updateUrl", "https://play.google.com/store/apps/details?id=com.stagit.app");
                        
                        activity.runOnUiThread(() -> {
                            showForceUpdateDialog(updateMessage, updateUrl);
                        });
                        return;
                    }

                    // For successful responses, check for optional updates
                    if (response.isSuccessful()) {
                        boolean hasUpdate = json.optBoolean("hasUpdate", false);
                        if (hasUpdate) {
                            String updateMessage = json.optString("updateMessage", "A new version is available.");
                            String updateUrl = json.optString("updateUrl", "https://play.google.com/store/apps/details?id=com.stagit.app");
                            
                            activity.runOnUiThread(() -> {
                                showOptionalUpdateDialog(updateMessage, updateUrl);
                            });
                        }
                    }
                } catch (JSONException e) {
                    e.printStackTrace();
                }
            }
        });
    }

    private void showForceUpdateDialog(String message, String updateUrl) {
        new AlertDialog.Builder(activity)
            .setTitle("Update Required")
            .setMessage(message)
            .setCancelable(false)
            .setPositiveButton("Update Now", (dialog, which) -> {
                openPlayStore(updateUrl);
                activity.finish();
            })
            .show();
    }

    private void showOptionalUpdateDialog(String message, String updateUrl) {
        new AlertDialog.Builder(activity)
            .setTitle("Update Available")
            .setMessage(message)
            .setPositiveButton("Update", (dialog, which) -> openPlayStore(updateUrl))
            .setNegativeButton("Later", (dialog, which) -> dialog.dismiss())
            .show();
    }

    private void openPlayStore(String updateUrl) {
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(updateUrl));
        activity.startActivity(intent);
    }

    private String getCurrentVersion() {
        try {
            PackageInfo pInfo = activity.getPackageManager().getPackageInfo(activity.getPackageName(), 0);
            String version = pInfo.versionName;
            android.util.Log.d("UpdateManager", "Current app version: " + version);
            return version;
        } catch (PackageManager.NameNotFoundException e) {
            android.util.Log.e("UpdateManager", "Error getting app version", e);
            return "1.0.0";
        }
    }
}