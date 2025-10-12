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
    private static final String PREFS_NAME = "UpdateManagerPrefs";
    private static final String LAST_UPDATE_DISMISS_TIME = "lastUpdateDismissTime";
    private static final long UPDATE_DIALOG_INTERVAL = 48 * 60 * 60 * 1000; // 24 hours in milliseconds
    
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
                            
                            // Check if enough time has passed since last dismiss
                            android.content.SharedPreferences prefs = activity.getSharedPreferences(PREFS_NAME, android.content.Context.MODE_PRIVATE);
                            long lastDismissTime = prefs.getLong(LAST_UPDATE_DISMISS_TIME, 0);
                            long currentTime = System.currentTimeMillis();
                            
                            if (currentTime - lastDismissTime >= UPDATE_DIALOG_INTERVAL) {
                                activity.runOnUiThread(() -> {
                                    showOptionalUpdateDialog(updateMessage, updateUrl);
                                });
                            }
                        }
                    }
                } catch (JSONException e) {
                    e.printStackTrace();
                }
            }
        });
    }

    private void showForceUpdateDialog(String message, String updateUrl) {
        // Create custom view with dark background and rounded corners
        android.widget.LinearLayout layout = new android.widget.LinearLayout(activity);
        layout.setOrientation(android.widget.LinearLayout.VERTICAL);
        int padding = (int) (activity.getResources().getDisplayMetrics().density * 16);
        layout.setPadding(padding, padding, padding, padding);
        
        // Create drawable for rounded corners
        android.graphics.drawable.GradientDrawable background = new android.graphics.drawable.GradientDrawable();
        background.setColor(0xFF1C1C1E);
        background.setCornerRadius((int) (activity.getResources().getDisplayMetrics().density * 8));
        layout.setBackground(background);

        // Message
        android.widget.TextView messageView = new android.widget.TextView(activity);
        messageView.setText(message);
        messageView.setTextColor(0xFFFFFFFF);
        messageView.setTextSize(14);
        messageView.setGravity(android.view.Gravity.CENTER);
        android.widget.LinearLayout.LayoutParams messageParams = new android.widget.LinearLayout.LayoutParams(
            android.widget.LinearLayout.LayoutParams.MATCH_PARENT,
            android.widget.LinearLayout.LayoutParams.WRAP_CONTENT
        );
        messageParams.setMargins(0, 0, 0, padding);
        messageView.setLayoutParams(messageParams);
        layout.addView(messageView);

        // Message
        android.widget.TextView messageView = new android.widget.TextView(activity);
        messageView.setText(message);
        messageView.setTextColor(0xFFFFFFFF);
        messageView.setTextSize(13);
        messageView.setPadding(0, 0, 0, padding);
        android.widget.LinearLayout.LayoutParams messageParams = new android.widget.LinearLayout.LayoutParams(
            android.widget.LinearLayout.LayoutParams.MATCH_PARENT,
            android.widget.LinearLayout.LayoutParams.WRAP_CONTENT
        );
        messageView.setLayoutParams(messageParams);
        layout.addView(messageView);

        // Update button with rounded corners
        android.widget.Button updateButton = new android.widget.Button(activity);
        updateButton.setText("Update Now");
        updateButton.setTextColor(0xFFFFFFFF);
        updateButton.setAllCaps(false);
        
        // Create button background with rounded corners
        android.graphics.drawable.GradientDrawable buttonBackground = new android.graphics.drawable.GradientDrawable();
        buttonBackground.setColor(0xFFE91E63); // Pink color to match app theme
        buttonBackground.setCornerRadius((int) (activity.getResources().getDisplayMetrics().density * 4));
        updateButton.setBackground(buttonBackground);
        
        android.widget.LinearLayout.LayoutParams buttonParams = new android.widget.LinearLayout.LayoutParams(
            android.widget.LinearLayout.LayoutParams.MATCH_PARENT,
            android.widget.LinearLayout.LayoutParams.WRAP_CONTENT
        );
        updateButton.setLayoutParams(buttonParams);
        layout.addView(updateButton);

        AlertDialog.Builder builder = new AlertDialog.Builder(activity, android.R.style.Theme_DeviceDefault_Dialog_NoActionBar);
        builder.setView(layout);
        AlertDialog dialog = builder.create();
        dialog.setCancelable(false);

        // Button click listener
        updateButton.setOnClickListener(v -> {
            openPlayStore(updateUrl);
            activity.finish();
        });

        dialog.show();

            // Set dialog width
        android.view.Window window = dialog.getWindow();
        if (window != null) {
            android.view.WindowManager.LayoutParams params = new android.view.WindowManager.LayoutParams();
            params.copyFrom(window.getAttributes());
            params.width = (int) (activity.getResources().getDisplayMetrics().widthPixels * 0.85);
            params.height = android.view.WindowManager.LayoutParams.WRAP_CONTENT;
            window.setAttributes(params);
            window.setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(android.graphics.Color.TRANSPARENT));
            window.setDimAmount(0.5f); // Add dim effect to background
        }
    }

    private void showOptionalUpdateDialog(String message, String updateUrl) {
        // Create custom view with dark background and rounded corners
        android.widget.LinearLayout layout = new android.widget.LinearLayout(activity);
        layout.setOrientation(android.widget.LinearLayout.VERTICAL);
        int padding = (int) (activity.getResources().getDisplayMetrics().density * 16);
        layout.setPadding(padding, padding, padding, padding);
        
        // Create drawable for rounded corners
        android.graphics.drawable.GradientDrawable background = new android.graphics.drawable.GradientDrawable();
        background.setColor(0xFF1C1C1E);
        background.setCornerRadius((int) (activity.getResources().getDisplayMetrics().density * 8));
        layout.setBackground(background);

        // Message at the top (no title needed as it's in the message)
        android.widget.TextView messageView = new android.widget.TextView(activity);
        messageView.setText(message);
        messageView.setTextColor(0xFFFFFFFF);
        messageView.setTextSize(14);
        messageView.setGravity(android.view.Gravity.CENTER);
        android.widget.LinearLayout.LayoutParams messageParams = new android.widget.LinearLayout.LayoutParams(
            android.widget.LinearLayout.LayoutParams.MATCH_PARENT,
            android.widget.LinearLayout.LayoutParams.WRAP_CONTENT
        );
        messageParams.setMargins(0, 0, 0, padding);
        messageView.setLayoutParams(messageParams);
        layout.addView(messageView);

        // Message
        android.widget.TextView messageView = new android.widget.TextView(activity);
        messageView.setText(message);
        messageView.setTextColor(0xFFFFFFFF);
        messageView.setTextSize(14);
        messageView.setPadding(0, 0, 0, padding);
        layout.addView(messageView);

        // Button container
        android.widget.LinearLayout buttonContainer = new android.widget.LinearLayout(activity);
        buttonContainer.setOrientation(android.widget.LinearLayout.HORIZONTAL);
        buttonContainer.setLayoutParams(new android.widget.LinearLayout.LayoutParams(
            android.widget.LinearLayout.LayoutParams.MATCH_PARENT,
            android.widget.LinearLayout.LayoutParams.WRAP_CONTENT
        ));

        // Create button style for rounded corners
        android.graphics.drawable.GradientDrawable buttonBackground = new android.graphics.drawable.GradientDrawable();
        buttonBackground.setCornerRadius((int) (activity.getResources().getDisplayMetrics().density * 4));

        // Later button
        android.widget.Button laterButton = new android.widget.Button(activity);
        laterButton.setText("Later");
        laterButton.setTextColor(0xFFFFFFFF);
        laterButton.setAllCaps(false);
        buttonBackground.setColor(0xFF2C2C2E);
        laterButton.setBackground(buttonBackground.getConstantState().newDrawable());
        android.widget.LinearLayout.LayoutParams laterParams = new android.widget.LinearLayout.LayoutParams(
            android.widget.LinearLayout.LayoutParams.WRAP_CONTENT,
            android.widget.LinearLayout.LayoutParams.WRAP_CONTENT
        );
        laterParams.weight = 1;
        laterParams.setMarginEnd(padding / 2);
        laterButton.setLayoutParams(laterParams);
        buttonContainer.addView(laterButton);

        // Update button
        android.widget.Button updateButton = new android.widget.Button(activity);
        updateButton.setText("Update");
        updateButton.setTextColor(0xFFFFFFFF);
        updateButton.setAllCaps(false);
        buttonBackground.setColor(0xFFE91E63); // Pink color to match app theme
        updateButton.setBackground(buttonBackground.getConstantState().newDrawable());
        android.widget.LinearLayout.LayoutParams updateParams = new android.widget.LinearLayout.LayoutParams(
            android.widget.LinearLayout.LayoutParams.WRAP_CONTENT,
            android.widget.LinearLayout.LayoutParams.WRAP_CONTENT
        );
        updateParams.weight = 1;
        updateParams.setMarginStart(padding / 2);
        updateButton.setLayoutParams(updateParams);
        buttonContainer.addView(updateButton);

        layout.addView(buttonContainer);

        AlertDialog.Builder builder = new AlertDialog.Builder(activity, android.R.style.Theme_DeviceDefault_Dialog_NoActionBar);
        builder.setView(layout);
        AlertDialog dialog = builder.create();

        // Button click listeners
        laterButton.setOnClickListener(v -> {
            android.content.SharedPreferences prefs = activity.getSharedPreferences(PREFS_NAME, android.content.Context.MODE_PRIVATE);
            prefs.edit().putLong(LAST_UPDATE_DISMISS_TIME, System.currentTimeMillis()).apply();
            dialog.dismiss();
        });

        updateButton.setOnClickListener(v -> {
            openPlayStore(updateUrl);
            dialog.dismiss();
        });

        dialog.show();

        // Set dialog width and transparent background
        android.view.Window window = dialog.getWindow();
        if (window != null) {
            android.view.WindowManager.LayoutParams params = new android.view.WindowManager.LayoutParams();
            params.copyFrom(window.getAttributes());
            params.width = (int) (activity.getResources().getDisplayMetrics().widthPixels * 0.85);
            window.setAttributes(params);
            window.setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(android.graphics.Color.TRANSPARENT));
        }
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