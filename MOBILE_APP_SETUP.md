# Stag-it Mobile App Setup Guide

This guide walks you through converting your Next.js website into native Android and iOS mobile apps using Capacitor.

## Prerequisites

### For Android Development
- **Node.js** (v18 or higher)
- **Android Studio** (latest version)
  - Download from: https://developer.android.com/studio
  - During installation, make sure to install:
    - Android SDK
    - Android SDK Platform
    - Android Virtual Device (AVD)
- **Java Development Kit (JDK) 17**
  - Download from: https://adoptium.net/

### For iOS Development (Mac only)
- **Xcode** (latest version from Mac App Store)
- **CocoaPods**: Install with `sudo gem install cocoapods`
- **Xcode Command Line Tools**: Run `xcode-select --install`

---

## Step 1: Install Dependencies

All Capacitor dependencies are already installed in `package.json`. If you need to reinstall:

```bash
npm install
```

---

## Step 2: Build Your Next.js App for Mobile

The Next.js config has been updated to output a static export suitable for Capacitor:

```bash
npm run build
```

This creates an `out/` directory with your static files.

---

## Step 3: Initialize Capacitor (One-time setup)

Run the Capacitor initialization (only needed once):

```bash
npm run cap:init
```

When prompted:
- **App name**: Stag-it
- **App ID**: com.stagit.app (or your custom bundle ID)
- **Web asset directory**: out

---

## Step 4: Add Android Platform

Add the Android platform to your project:

```bash
npm run cap:add:android
```

This creates an `android/` directory with a complete Android Studio project.

### Android Configuration

1. **Update Android Permissions** (if not already done)

Edit `android/app/src/main/AndroidManifest.xml` and add these permissions:

```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <!-- Permissions for all features -->
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <!-- Camera permissions -->
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-feature android:name="android.hardware.camera" android:required="false" />

    <!-- Geolocation permissions -->
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-feature android:name="android.hardware.location.gps" android:required="false" />

    <!-- File access permissions -->
    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE"
                     android:maxSdkVersion="32" />

    <!-- Photo library -->
    <uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />

    <!-- Notifications -->
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

    <!-- Vibration for haptics -->
    <uses-permission android:name="android.permission.VIBRATE" />

    <application>
        <!-- Your app content -->
    </application>
</manifest>
```

2. **Configure App Icons and Splash Screen**

Place your app icons in `resources/`:
- `resources/icon.png` (1024x1024px)
- `resources/splash.png` (2732x2732px)
- `resources/android/icon-foreground.png` (432x432px)
- `resources/android/icon-background.png` (432x432px)

Then generate icons:
```bash
npx capacitor-assets generate
```

---

## Step 5: Add iOS Platform (Mac only)

Add the iOS platform:

```bash
npm run cap:add:ios
```

This creates an `ios/` directory with a complete Xcode project.

### iOS Configuration

1. **Update iOS Permissions**

Edit `ios/App/App/Info.plist` and add these permission descriptions:

```xml
<key>NSCameraUsageDescription</key>
<string>We need access to your camera to take photos for your profile and events.</string>

<key>NSPhotoLibraryUsageDescription</key>
<string>We need access to your photo library to select images.</string>

<key>NSPhotoLibraryAddUsageDescription</key>
<string>We need permission to save photos to your library.</string>

<key>NSLocationWhenInUseUsageDescription</key>
<string>We need your location to show nearby events and clubs.</string>

<key>NSLocationAlwaysAndWhenInUseUsageDescription</key>
<string>We need your location to provide location-based features.</string>

<key>NSMicrophoneUsageDescription</key>
<string>We need access to your microphone for video features.</string>
```

2. **Configure App Icons** (use same resources as Android)

---

## Step 6: Sync and Build

After making changes to your web code, sync them to native platforms:

```bash
npm run build:mobile
```

This command:
1. Generates Prisma client
2. Builds Next.js app
3. Syncs files to Android and iOS

---

## Step 7: Open and Build Native Projects

### For Android:

```bash
npm run cap:open:android
```

This opens Android Studio. Then:
1. Wait for Gradle sync to complete
2. Select your device (physical device or emulator)
3. Click the green "Run" button (▶) or press Shift+F10
4. For production APK/AAB:
   - Go to **Build > Generate Signed Bundle / APK**
   - Follow the wizard to create a keystore and sign your app

### For iOS (Mac only):

```bash
npm run cap:open:ios
```

This opens Xcode. Then:
1. Select your development team in the "Signing & Capabilities" tab
2. Select your device (physical device or simulator)
3. Click the "Play" button (▶) or press Cmd+R
4. For App Store release:
   - Go to **Product > Archive**
   - Follow the wizard to distribute to App Store or TestFlight

---

## Step 8: Testing Native Features

The app includes integrated Capacitor plugins for:

### Camera
```typescript
import { CapacitorCamera } from '@/lib/capacitor-plugins';

const photoUrl = await CapacitorCamera.takePicture();
```

### Geolocation
```typescript
import { CapacitorGeolocation } from '@/lib/capacitor-plugins';

const position = await CapacitorGeolocation.getCurrentPosition();
console.log('Lat:', position.coords.latitude);
console.log('Lng:', position.coords.longitude);
```

### Share
```typescript
import { CapacitorShare } from '@/lib/capacitor-plugins';

await CapacitorShare.share('Check out this event!', 'Event Details', 'https://stagit.app/events/123');
```

### Haptic Feedback
```typescript
import { CapacitorHaptics } from '@/lib/capacitor-plugins';

await CapacitorHaptics.impact('medium');
```

### Check if Running Native
```typescript
import { isNative, platform } from '@/lib/capacitor-plugins';

if (isNative) {
  console.log('Running on:', platform); // 'ios' or 'android'
}
```

---

## Development Workflow

### Daily Development

1. **Make changes to your Next.js code**
2. **Test in browser** (optional): `npm run dev`
3. **Build and sync**: `npm run build:mobile`
4. **Open native IDE**: `npm run cap:open:android` or `npm run cap:open:ios`
5. **Run on device/emulator**

### Quick Sync (without rebuilding Next.js)

If you only changed web assets:

```bash
npm run cap:sync
```

---

## Connecting to Your Live Website

The app is configured to work with your Vercel deployment. Update `capacitor.config.ts`:

```typescript
server: {
  androidScheme: 'https',
  iosScheme: 'https',
  hostname: 'stagit.app',
  allowNavigation: [
    'https://your-domain.vercel.app',
    '*.your-domain.vercel.app'
  ]
}
```

### Live Reload (Development)

For development, you can point to your local server:

```typescript
server: {
  url: 'http://192.168.1.100:3000', // Your local IP
  cleartext: true
}
```

---

## Production Build Checklist

### Android APK/AAB

1. Update version in `android/app/build.gradle`:
   ```gradle
   versionCode 1
   versionName "1.0.0"
   ```

2. Create a keystore (one-time):
   ```bash
   keytool -genkey -v -keystore my-release-key.keystore -alias my-key-alias -keyalg RSA -keysize 2048 -validity 10000
   ```

3. In Android Studio: **Build > Generate Signed Bundle / APK**

4. Choose AAB (for Play Store) or APK (for direct distribution)

### iOS IPA

1. Update version in Xcode: Select project > General > Version

2. Archive: **Product > Archive**

3. Distribute: **Distribute App > App Store Connect** or **Ad Hoc**

---

## Troubleshooting

### Android Issues

**Gradle sync failed:**
- Check your internet connection
- Update Android Studio
- File > Invalidate Caches / Restart

**App crashes on launch:**
- Check `android/app/src/main/AndroidManifest.xml` for permission issues
- View logs in Android Studio: View > Tool Windows > Logcat

### iOS Issues

**Code signing error:**
- Select your development team in Xcode
- Ensure your Apple ID is added: Xcode > Preferences > Accounts

**Build failed:**
- Run `pod install` in the `ios/App` directory
- Clean build folder: Product > Clean Build Folder

### General Issues

**Static export errors:**
- Some Next.js features (API routes, middleware) don't work with static export
- Use your Vercel API endpoints instead
- Ensure all dynamic routes have `generateStaticParams`

**Plugins not working:**
- Ensure permissions are added to AndroidManifest.xml / Info.plist
- Check if user granted permissions at runtime
- View console logs for errors

---

## Publishing

### Google Play Store

1. Create a developer account: https://play.google.com/console
2. Create a new application
3. Upload your signed AAB file
4. Fill in store listing details
5. Submit for review

### Apple App Store

1. Enroll in Apple Developer Program: https://developer.apple.com/programs/
2. Create app in App Store Connect: https://appstoreconnect.apple.com
3. Archive and upload from Xcode
4. Fill in app information
5. Submit for review

---

## Useful Commands

```bash
# Build for mobile
npm run build:mobile

# Add platforms
npm run cap:add:android
npm run cap:add:ios

# Sync changes
npm run cap:sync

# Open in native IDE
npm run cap:open:android
npm run cap:open:ios

# Quick build and open
npm run cap:build:android
npm run cap:build:ios
```

---

## Additional Resources

- **Capacitor Docs**: https://capacitorjs.com/docs
- **Android Studio Guide**: https://developer.android.com/studio/intro
- **Xcode Guide**: https://developer.apple.com/xcode/
- **Google Play Console**: https://play.google.com/console
- **App Store Connect**: https://appstoreconnect.apple.com

---

## Need Help?

- Capacitor Community: https://ionic.io/community
- Stack Overflow: Tag your questions with `capacitor`
- GitHub Issues: https://github.com/ionic-team/capacitor

---

**Your mobile app is now ready! Follow the steps above to build and deploy native Android and iOS apps.**
