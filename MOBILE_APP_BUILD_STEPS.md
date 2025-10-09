# Quick Mobile App Build Steps

Your Stag-it website is now ready to be converted into a mobile app. Follow these steps to build Android and iOS apps.

## Important: Two Approaches

Since your app uses server-side features (API routes, Prisma database), you have two options:

### Option 1: Native Wrapper (Recommended - Easiest)
The mobile app loads your live Vercel website with native features (camera, geolocation, etc.) enabled.

### Option 2: Full Static Export
Requires significant refactoring to remove all server-side code.

**This guide uses Option 1** - the native wrapper approach.

---

## Prerequisites

### For Android:
1. Install **Android Studio**: https://developer.android.com/studio
2. Install **JDK 17**: https://adoptium.net/

### For iOS (Mac only):
1. Install **Xcode** from Mac App Store
2. Run: `sudo gem install cocoapods`
3. Run: `xcode-select --install`

---

## Step 1: Configure Your Domain

Open `capacitor.config.ts` and replace `'https://your-domain.vercel.app'` with your actual Vercel URL:

```typescript
server: {
  url: 'https://your-actual-vercel-url.vercel.app', // YOUR DOMAIN HERE
  cleartext: false,
}
```

---

## Step 2: Initialize Capacitor

Run this command once:

```bash
npx cap init
```

When prompted, enter:
- **App name**: `Stag-it`
- **App ID**: `com.stagit.app` (or your custom bundle ID like `com.yourcompany.stagit`)
- **Web directory**: Press Enter (uses default `.next`)

---

## Step 3: Add Android Platform

```bash
npm run cap:add:android
```

This creates an `android/` folder with your Android project.

### Configure Android Permissions

1. Open `android/app/src/main/AndroidManifest.xml`
2. Add these permissions inside the `<manifest>` tag (before `<application>`):

```xml
<!-- Internet -->
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

<!-- Camera -->
<uses-permission android:name="android.permission.CAMERA" />
<uses-feature android:name="android.hardware.camera" android:required="false" />

<!-- Location -->
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />

<!-- Storage -->
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="32" />
<uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />

<!-- Notifications -->
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

<!-- Vibration -->
<uses-permission android:name="android.permission.VIBRATE" />
```

---

## Step 4: Add iOS Platform (Mac only)

```bash
npm run cap:add:ios
```

This creates an `ios/` folder with your iOS project.

### Configure iOS Permissions

1. Open `ios/App/App/Info.plist`
2. Add these permission descriptions (before the final `</dict>`):

```xml
<key>NSCameraUsageDescription</key>
<string>We need camera access to take photos for your profile and events.</string>

<key>NSPhotoLibraryUsageDescription</key>
<string>We need photo library access to select images.</string>

<key>NSPhotoLibraryAddUsageDescription</key>
<string>We need permission to save photos.</string>

<key>NSLocationWhenInUseUsageDescription</key>
<string>We need your location to show nearby events and clubs.</string>

<key>NSLocationAlwaysAndWhenInUseUsageDescription</key>
<string>We use your location for location-based features.</string>
```

---

## Step 5: Add App Icons (Optional but Recommended)

1. Create these images:
   - `resources/icon.png` (1024x1024px) - Your app icon
   - `resources/splash.png` (2732x2732px) - Splash screen

2. Generate platform-specific icons:
```bash
npm install -g @capacitor/assets
npx capacitor-assets generate
```

---

## Step 6: Build Android App

### Open Android Studio:
```bash
npm run cap:open:android
```

### In Android Studio:

1. Wait for Gradle sync to finish (bottom status bar)
2. Connect your Android device via USB (enable USB debugging) OR start an emulator
3. Click the green "Run" button (▶) at the top
4. Select your device
5. App will install and launch

### Build APK for Distribution:

1. In Android Studio: **Build > Generate Signed Bundle / APK**
2. Select **APK** (for direct install) or **AAB** (for Play Store)
3. Create a keystore when prompted (save the passwords!)
4. APK will be in `android/app/build/outputs/apk/release/`

---

## Step 7: Build iOS App (Mac only)

### Open Xcode:
```bash
npm run cap:open:ios
```

### In Xcode:

1. Select your project in the left sidebar
2. Click "Signing & Capabilities" tab
3. Select your **Team** (you need an Apple Developer account)
4. Connect your iPhone via USB OR select a simulator
5. Click the "Play" button (▶) at the top left
6. App will install and launch

### Build IPA for Distribution:

1. In Xcode: **Product > Archive**
2. Once archived, click **Distribute App**
3. Choose distribution method:
   - **TestFlight/App Store**: For public distribution
   - **Ad Hoc**: For specific devices
4. Follow the wizard

---

## Step 8: Updating Your App

When you update your website on Vercel, the mobile app automatically gets the updates since it loads the live site.

If you add new native features:

1. Update the code
2. Sync changes:
```bash
npm run cap:sync
```
3. Reopen in Android Studio/Xcode and rebuild

---

## Using Native Features in Your Code

All native features are ready to use. Here are examples:

### Take a Photo:
```typescript
import { CapacitorCamera } from '@/lib/capacitor-plugins';

const photoUrl = await CapacitorCamera.takePicture();
```

### Get Location:
```typescript
import { CapacitorGeolocation } from '@/lib/capacitor-plugins';

const position = await CapacitorGeolocation.getCurrentPosition();
console.log(position.coords.latitude, position.coords.longitude);
```

### Share Content:
```typescript
import { CapacitorShare } from '@/lib/capacitor-plugins';

await CapacitorShare.share('Check this out!', 'Event Details', 'https://stagit.app/events/123');
```

### Haptic Feedback:
```typescript
import { CapacitorHaptics } from '@/lib/capacitor-plugins';

await CapacitorHaptics.impact('medium');
```

### Check if Native:
```typescript
import { isNative, platform } from '@/lib/capacitor-plugins';

if (isNative) {
  console.log('Running on mobile:', platform); // 'ios' or 'android'
}
```

---

## Troubleshooting

### Android Build Errors:

**"SDK not found":**
- Open Android Studio
- Go to **Tools > SDK Manager**
- Install Android SDK 34 (or latest)

**"Gradle sync failed":**
- In Android Studio: **File > Invalidate Caches / Restart**

### iOS Build Errors:

**"No signing certificate":**
- You need an Apple Developer account ($99/year)
- Add your Apple ID in Xcode > Preferences > Accounts

**"Pod install failed":**
```bash
cd ios/App
pod install
```

### App Shows Blank Screen:

- Check that your Vercel domain in `capacitor.config.ts` is correct
- Ensure your website is live and accessible
- Check browser console in Android Studio/Xcode for errors

---

## Publishing Your App

### Google Play Store:
1. Create account: https://play.google.com/console ($25 one-time)
2. Create new app
3. Upload your signed AAB file
4. Fill in store listing
5. Submit for review

### Apple App Store:
1. Apple Developer account: https://developer.apple.com/programs/ ($99/year)
2. Create app in App Store Connect: https://appstoreconnect.apple.com
3. Archive and upload from Xcode
4. Fill in app information
5. Submit for review

---

## Quick Command Reference

```bash
# Open Android Studio
npm run cap:open:android

# Open Xcode
npm run cap:open:ios

# Sync changes after updates
npm run cap:sync

# Add platforms (one-time)
npm run cap:add:android
npm run cap:add:ios
```

---

## Next Steps

1. Update `capacitor.config.ts` with your Vercel domain
2. Run `npx cap init`
3. Add Android: `npm run cap:add:android`
4. Open Android Studio: `npm run cap:open:android`
5. Click Run and test on device/emulator
6. Repeat for iOS if you have a Mac

Your mobile app will load your live website with full native capabilities!

---

For detailed documentation, see: `MOBILE_APP_SETUP.md`
