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
    private static final long UPDATE_DIALOG_INTERVAL = 48 * 60 * 60 * 1000; // 48 hours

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

                    // Force update
                    if (response.code() == 426 || json.optBoolean("isUpdateRequired", false)) {
                        String updateMessage = json.optString("updateMessage", "A required update is available. Please update to continue.");
                        String updateUrl = json.optString("updateUrl", "https://play.google.com/store/apps/details?id=com.stagit.app");

                        activity.runOnUiThread(() -> showForceUpdateDialog(updateMessage, updateUrl));
                        return;
                    }

                    // Optional update
                    if (response.isSuccessful()) {
                        boolean hasUpdate = json.optBoolean("hasUpdate", false);
                        if (hasUpdate) {
                            String updateMessage = json.optString("updateMessage", "A new version is available. Would you like to update?");
                            String updateUrl = json.optString("updateUrl", "https://play.google.com/store/apps/details?id=com.stagit.app");

                            android.content.SharedPreferences prefs = activity.getSharedPreferences(PREFS_NAME, android.content.Context.MODE_PRIVATE);
                            long lastDismissTime = prefs.getLong(LAST_UPDATE_DISMISS_TIME, 0);
                            long currentTime = System.currentTimeMillis();

                            if (currentTime - lastDismissTime >= UPDATE_DIALOG_INTERVAL) {
                                activity.runOnUiThread(() -> showOptionalUpdateDialog(updateMessage, updateUrl));
                            }
                        }
                    }
                } catch (JSONException e) {
                    e.printStackTrace();
                }
            }
        });
    }

    // ===================== FORCE UPDATE =====================
    private void showForceUpdateDialog(String message, String updateUrl) {
        UpdateDialogConfig config = new UpdateDialogConfig(
                "Update Required",
                message,
                "Update Now",
                null,
                true
        );

        DialogInstance instance = presentUpdateDialog(config);
        
        // Set up update button click
        instance.components.primaryButton.setOnClickListener(v -> {
            openPlayStore(updateUrl);
            activity.finish(); // Close app for force update
        });
    }

    // ===================== OPTIONAL UPDATE =====================
    private void showOptionalUpdateDialog(String message, String updateUrl) {
        UpdateDialogConfig config = new UpdateDialogConfig(
                "Update Available",
                message,
                "Update",
                "Later",
                false
        );

        DialogInstance instance = presentUpdateDialog(config);
        
        // Set up later button click
        if (instance.components.secondaryButton != null) {
            instance.components.secondaryButton.setOnClickListener(v -> {
                android.content.SharedPreferences prefs = activity.getSharedPreferences(PREFS_NAME, android.content.Context.MODE_PRIVATE);
                prefs.edit().putLong(LAST_UPDATE_DISMISS_TIME, System.currentTimeMillis()).apply();
                instance.dialog.dismiss();
            });
        }

        // Set up update button click
        instance.components.primaryButton.setOnClickListener(v -> {
            openPlayStore(updateUrl);
            instance.dialog.dismiss();
        });
    }

    private DialogInstance presentUpdateDialog(UpdateDialogConfig config) {
        DialogComponents components = buildDialogComponents(config);
        
        // Create dialog with no action bar theme
        android.app.Dialog dialog = new android.app.Dialog(activity, android.R.style.Theme_DeviceDefault_Dialog_NoActionBar);
        
        // Configure window before showing
        android.view.Window window = dialog.getWindow();
        if (window != null) {
            window.requestFeature(android.view.Window.FEATURE_NO_TITLE);
            window.setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(android.graphics.Color.TRANSPARENT));
            
            // Set precise dimensions and position
            android.view.WindowManager.LayoutParams params = window.getAttributes();
            params.width = (int) (activity.getResources().getDisplayMetrics().widthPixels * 0.85);
            params.gravity = android.view.Gravity.CENTER;
            window.setAttributes(params);
            
            // Add dim effect
            window.setDimAmount(0.5f);
        }
        
        dialog.setContentView(components.root);
        dialog.setCanceledOnTouchOutside(!config.force);
        dialog.setCancelable(!config.force);
        dialog.show();
        
        return new DialogInstance(dialog, components);
    }

    private DialogComponents buildDialogComponents(UpdateDialogConfig config) {
        // Create a container for the message and buttons
        android.widget.LinearLayout container = new android.widget.LinearLayout(activity);
        container.setOrientation(android.widget.LinearLayout.VERTICAL);
        container.setGravity(android.view.Gravity.CENTER);
        
        // Set size and background
        android.view.ViewGroup.LayoutParams containerParams = new android.view.ViewGroup.LayoutParams(
                dp(280),  // width for comfortable text and buttons
                android.view.WindowManager.LayoutParams.WRAP_CONTENT
        );
        container.setLayoutParams(containerParams);
        container.setBackgroundColor(0xFF1C1C1E);
        
        // Add space at top for the app logo
        android.view.View topSpace = new android.view.View(activity);
        topSpace.setLayoutParams(new android.widget.LinearLayout.LayoutParams(
                android.widget.LinearLayout.LayoutParams.MATCH_PARENT,
                dp(60)  // Space for logo
        ));
        container.addView(topSpace);
        
        // Add message TextView
        android.widget.TextView messageView = new android.widget.TextView(activity);
        messageView.setText(config.message);
        messageView.setTextColor(0xFFFFFFFF);
        messageView.setTextSize(13);
        messageView.setGravity(android.view.Gravity.CENTER);
        
        // Add padding to the text
        int padding = dp(20);
        messageView.setPadding(padding, 0, padding, padding);
        container.addView(messageView);

        // Add buttons container
        android.widget.LinearLayout buttonContainer = new android.widget.LinearLayout(activity);
        buttonContainer.setOrientation(android.widget.LinearLayout.HORIZONTAL);
        buttonContainer.setPadding(padding, 0, padding, padding);
        
        // Create buttons
        android.widget.Button primaryButton = new android.widget.Button(activity);
        primaryButton.setText(config.primaryButtonText);
        primaryButton.setTextColor(0xFFFFFFFF);
        primaryButton.setTextSize(14);
        primaryButton.setAllCaps(false);
        android.graphics.drawable.GradientDrawable primaryBg = new android.graphics.drawable.GradientDrawable();
        primaryBg.setColor(0xFFE91E63);
        primaryBg.setCornerRadius(dp(4));
        primaryButton.setBackground(primaryBg);
        
        android.widget.Button secondaryButton = null;
        if (config.secondaryButtonText != null) {
            secondaryButton = new android.widget.Button(activity);
            secondaryButton.setText(config.secondaryButtonText);
            secondaryButton.setTextColor(0xFFFFFFFF);
            secondaryButton.setTextSize(14);
            secondaryButton.setAllCaps(false);
            android.graphics.drawable.GradientDrawable secondaryBg = new android.graphics.drawable.GradientDrawable();
            secondaryBg.setColor(0xFF2C2C2E);
            secondaryBg.setCornerRadius(dp(4));
            secondaryButton.setBackground(secondaryBg);
            
            // Layout for secondary button
            android.widget.LinearLayout.LayoutParams secondaryParams = new android.widget.LinearLayout.LayoutParams(
                0,
                android.widget.LinearLayout.LayoutParams.WRAP_CONTENT,
                1.0f
            );
            secondaryParams.rightMargin = dp(8);
            secondaryButton.setLayoutParams(secondaryParams);
            buttonContainer.addView(secondaryButton);
        }

        // Layout for primary button
        android.widget.LinearLayout.LayoutParams primaryParams = new android.widget.LinearLayout.LayoutParams(
            0,
            android.widget.LinearLayout.LayoutParams.WRAP_CONTENT,
            1.0f
        );
        if (config.secondaryButtonText != null) {
            primaryParams.leftMargin = dp(8);
        }
        primaryButton.setLayoutParams(primaryParams);
        buttonContainer.addView(primaryButton);
        
        container.addView(buttonContainer);

        DialogComponents components = new DialogComponents();
        components.root = container;
        components.primaryButton = primaryButton;
        components.secondaryButton = secondaryButton;

        return components;
    }

    private android.widget.Button buildDialogButton(String text, int fillColor, int textColor, int strokeColor) {
        android.widget.Button button = new android.widget.Button(activity);
        button.setText(text);
        button.setAllCaps(false);
        button.setTextColor(textColor);
        button.setTextSize(android.util.TypedValue.COMPLEX_UNIT_SP, 15);
        button.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.LOLLIPOP) {
            button.setStateListAnimator(null);
        }
        button.setPadding(dp(12), 0, dp(12), 0);
        button.setMinHeight(dp(44));
        button.setMinimumHeight(dp(44));
        button.setBackground(buildRoundedDrawable(fillColor, strokeColor));
        button.setTextAlignment(android.view.View.TEXT_ALIGNMENT_CENTER);
        return button;
    }

    private android.graphics.drawable.GradientDrawable buildRoundedDrawable(int fillColor, int strokeColor) {
        android.graphics.drawable.GradientDrawable drawable = new android.graphics.drawable.GradientDrawable();
        drawable.setColor(fillColor);
        drawable.setCornerRadius(dp(14));
        if (strokeColor != 0) {
            drawable.setStroke(dp(1), strokeColor);
        }
        return drawable;
    }

    private void styleDialogWindow(android.app.Dialog dialog) {
        // This method is kept for compatibility but window styling is now handled in presentUpdateDialog
    }

    private int getAppIconRes() {
        int icon = activity.getApplicationInfo().icon;
        if (icon == 0) {
            icon = R.mipmap.ic_launcher;
        }
        return icon;
    }

    private int dp(int value) {
        float density = activity.getResources().getDisplayMetrics().density;
        return Math.round(value * density);
    }

    private static class UpdateDialogConfig {
        final String title;
        final String message;
        final String primaryButtonText;
        final String secondaryButtonText;
        final boolean force;

        UpdateDialogConfig(String title, String message, String primaryButtonText, String secondaryButtonText, boolean force) {
            this.title = title;
            this.message = message;
            this.primaryButtonText = primaryButtonText;
            this.secondaryButtonText = secondaryButtonText;
            this.force = force;
        }
    }

    private static class DialogComponents {
        android.view.View root;
        android.widget.Button primaryButton;

        @androidx.annotation.Nullable
        android.widget.Button secondaryButton;
    }   


    private static class DialogInstance {
        final android.app.Dialog dialog;
        final DialogComponents components;

        DialogInstance(android.app.Dialog dialog, DialogComponents components) {
            this.dialog = dialog;
            this.components = components;
        }
    }

    // ===================== HELPERS =====================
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
