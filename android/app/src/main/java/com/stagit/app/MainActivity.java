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
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Set the theme before calling super.onCreate() to avoid flash of wrong theme
        setTheme(R.style.AppTheme_NoActionBar);
        
        super.onCreate(savedInstanceState);
        
        // Set the status bar color and text color
        Window window = getWindow();
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        window.setStatusBarColor(Color.TRANSPARENT);
        
        // Set status bar text and icons to white
        WindowInsetsControllerCompat insetsController = WindowCompat.getInsetsController(window, window.getDecorView());
        // Set light status bar content (dark text) for better visibility
        insetsController.setAppearanceLightStatusBars(false); // Changed to false for light content
        // Set status bar text and icons to white
        window.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
        window.setStatusBarColor(Color.TRANSPARENT);
        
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
