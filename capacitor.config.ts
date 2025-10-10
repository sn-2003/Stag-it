import { CapacitorConfig } from '@capacitor/cli';
import { KeyboardResize, KeyboardStyle } from '@capacitor/keyboard';
import { StatusBarStyle } from '@capacitor/status-bar';

const config: CapacitorConfig = {
  appId: 'com.stagit.app',
  appName: 'Stag-it',
  webDir: 'public',
  server: {
    url: 'https://stag-it.in',
    cleartext: false,
    androidScheme: 'https',
    iosScheme: 'https',
    allowNavigation: ['*'],
    hostname: 'stag-it.in'
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: "#ffffff",
      androidSplashResourceName: "splash",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
      spinnerColor: "#999999",
      splashFullScreen: true,
      splashImmersive: true,
    },
    StatusBar: {
      style: StatusBarStyle.Light,
      backgroundColor: 'transparent',
      overlaysWebView: false
    },
    Keyboard: {
      resize: KeyboardResize.Body,
      style: KeyboardStyle.Dark,
      resizeOnFullScreen: true,
    }
  },
  android: {
    buildOptions: {
      keystorePath: undefined,
      keystorePassword: undefined,
      keystoreAlias: undefined,
      keystoreAliasPassword: undefined,
      releaseType: 'APK' as const
    },
    includePlugins: [
      '@capacitor/app',
      '@capacitor/haptics',
      '@capacitor/keyboard',
      '@capacitor/status-bar',
      '@capacitor/camera',
      '@capacitor/geolocation',
      '@capacitor/filesystem'
    ]
  }
};

// Add file exclusion patterns to the webpack configuration
const fs = require('fs');
const path = require('path');

// Path to the webpack config file
const webpackConfigPath = path.resolve(__dirname, 'webpack.config.js');

if (fs.existsSync(webpackConfigPath)) {
  const webpackConfig = require(webpackConfigPath);
  
  // Add file exclusion patterns to webpack config
  if (webpackConfig.module && webpackConfig.module.rules) {
    webpackConfig.module.rules.push({
      test: /\.(js|jsx|ts|tsx)$/,
      exclude: [
        /node_modules/,
        /\.next\//,
        /webpack\//,
        /cache\//,
        /test\//,
        /tests\//,
        /\.test\.(js|ts)x?$/,
        /\.spec\.(js|ts)x?$/,
        /__tests__\//,
        /cypress\//,
        /coverage\//,
        /public\/webpack\//,
        /public\/cache\//,
        /public\/_next\/static\//,
        /public\/static\//
      ],
      use: ['babel-loader']
    });
  }
  
  // Update the webpack config file
  fs.writeFileSync(
    webpackConfigPath,
    'module.exports = ' + JSON.stringify(webpackConfig, null, 2) + ';',
    'utf8'
  );
}

export default config;
