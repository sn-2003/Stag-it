package com.stagit.app;

import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.WebView;
import android.widget.FrameLayout;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private UpdateManager updateManager;

    private void setupStatusBar() {
        if (getWindow() == null) return;
        
        getWindow().getDecorView().post(() -> {
            Window window = getWindow();
            if (window == null) return;
            
            // Clear any existing flags
            window.clearFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
            window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
            
            // Set status bar color to transparent
            window.setStatusBarColor(Color.TRANSPARENT);
            
            // Set light status bar content (false = light content, true = dark content)
            WindowInsetsControllerCompat insetsController = WindowCompat.getInsetsController(
                window, 
                window.getDecorView()
            );
            insetsController.setAppearanceLightStatusBars(false);
            
            // For Android 30 (API 30) and above
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                // Make sure content doesn't go under the status bar
                window.setDecorFitsSystemWindows(true);
                WindowCompat.setDecorFitsSystemWindows(window, true);
                insetsController.show(WindowInsetsCompat.Type.statusBars());
            } else {
                // For older versions
                window.getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_LAYOUT_STABLE |
                    View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                );
            }
        });
    }
    
    @Override
    public void onResume() {
        super.onResume();
        updateManager.checkForUpdates();
    }
    
    @Override
    public void onStart() {
        super.onStart();
        setupStatusBar();
    }
    
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Set the theme before calling super.onCreate() to avoid flash of wrong theme
        setTheme(R.style.AppTheme_NoActionBar);
        
        super.onCreate(savedInstanceState);
        
        updateManager = new UpdateManager(this);
        
        // Get the window
        Window window = getWindow();
        if (window == null) return;
        
        // Setup status bar
        setupStatusBar();
        
        // Disable edge-to-edge for this approach
        WindowCompat.setDecorFitsSystemWindows(window, true);
        
        // Get the WebView and adjust its layout
        WebView webView = getBridge().getWebView();
        if (webView != null) {
            webView.post(() -> {
                // Reset any existing padding first
                View rootView = webView.getRootView();
                if (rootView instanceof FrameLayout) {
                    FrameLayout rootLayout = (FrameLayout) rootView;
                    // Remove any existing padding
                    rootLayout.setPadding(0, 0, 0, 0);
                    
                    // The WebView will handle the safe area insets via CSS
                    // No need for additional padding here as it's already handled by the WebView
                }
                
                // Ensure the WebView itself has no padding
                webView.setPadding(0, 0, 0, 0);
            });
        }
    }
}
