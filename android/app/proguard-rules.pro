# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# Keep application classes and entry points
-keep public class com.stagit.app.** { *; }
-keep class com.getcapacitor.** { *; }

# OkHttp Rules
-dontwarn javax.annotation.**
-keepnames class okhttp3.internal.publicsuffix.PublicSuffixDatabase
-dontwarn org.codehaus.mojo.animal_sniffer.*
-dontwarn okhttp3.internal.platform.**
-dontwarn org.conscrypt.**
-dontwarn org.bouncycastle.**
-dontwarn org.openjsse.**
-keep class okhttp3.** { *; }
-keep interface okhttp3.** { *; }
-dontwarn okhttp3.**

# JSON Rules
-keep class org.json.** { *; }
-keepclassmembers class org.json.** { *; }

# Additional SSL Rules
-dontwarn org.bouncycastle.jsse.BCSSLParameters
-dontwarn org.bouncycastle.jsse.BCSSLSocket
-dontwarn org.bouncycastle.jsse.provider.BouncyCastleJsseProvider
-dontwarn org.conscrypt.Conscrypt$Version
-dontwarn org.conscrypt.Conscrypt
-dontwarn org.conscrypt.ConscryptHostnameVerifier
-dontwarn org.openjsse.javax.net.ssl.SSLParameters
-dontwarn org.openjsse.javax.net.ssl.SSLSocket
-dontwarn org.openjsse.net.ssl.OpenJSSE

# Keep Capacitor and WebView classes
-keep public class org.apache.cordova.** { *; }
-keep public class org.apache.cordova.engine.** { *; }
-keep public class org.xwalk.core.** { *; }

# Keep JavaScript interfaces
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Keep native methods
-keepclasseswithmembernames class * {
    native <methods>;
}

# Keep View bindings and click listeners
-keepclassmembers class * extends android.view.View {
   void set*(***);
   *** get*();
}

# Keep Parcelables and Serializable
-keepclassmembers class * implements android.os.Parcelable {
  public static final android.os.Parcelable$Creator CREATOR;
}
-keepclassmembers class * implements java.io.Serializable {
    static final long serialVersionUID;
    private void writeObject(java.io.ObjectOutputStream);
    private void readObject(java.io.ObjectInputStream);
    java.lang.Object writeReplace();
    java.lang.Object readResolve();
}

# Keep R (resources) and data binding
-keep class **.R$* { *; }
-keep class **.databinding.** { *; }

# Remove logging
-assumenosideeffects class android.util.Log {
    public static int v(...);
    public static int d(...);
    public static int i(...);
    public static int w(...);
    public static int e(...);
}

# Optimize
-optimizations !code/simplification/arithmetic,!code/simplification/cast,!field/*,!class/merging/*
-optimizationpasses 5
-allowaccessmodification
-mergeinterfacesaggressively

# Preserve JavaScript interface methods
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Keep WebView and JavaScript interface
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Keep Capacitor bridge and plugins
-keep class * extends com.getcapacitor.Plugin { *; }
-keep class * extends com.getcapacitor.PluginCall { *; }
-keep class * extends com.getcapacitor.JSObject { *; }
-keep class * extends com.getcapacitor.BridgeActivity { *; }
-keep class * extends com.getcapacitor.BridgeFragment { *; }
-keep class * extends com.getcapacitor.BridgeWebViewClient { *; }
-keep class * extends com.getcapacitor.BridgeWebChromeClient { *; }
-keep class * extends com.getcapacitor.Bridge { *; }

# Keep Capacitor annotations
-keepattributes *Annotation*
-keepattributes SourceFile,LineNumberTable
-keep class com.getcapacitor.annotation.* { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin class *
-keepclassmembers class * {
    @com.getcapacitor.annotation.* *;
}

# Remove debug logs in release
-assumenosideeffects class android.util.Log {
    public static *** d(...);
    public static *** v(...);
    public static *** i(...);
}

# Keep the application class
-keep public class com.stagit.app.MainActivity
-keep public class com.stagit.app.MainApplication

# Keep the Capacitor bridge
-keep public class com.getcapacitor.Bridge
-keep public class com.getcapacitor.BridgeActivity
-keep public class com.getcapacitor.BridgeWebViewClient
-keep public class com.getcapacitor.BridgeWebChromeClient
-keep public class com.getcapacitor.Plugin
-keep public class com.getcapacitor.PluginCall
-keep public class com.getcapacitor.JSObject
-keep public class com.getcapacitor.annotation.CapacitorPlugin

# Keep JavaScript interfaces
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Keep native methods
-keepclasseswithmembernames class * {
    native <methods>;
}

# Keep custom views, view getters and setters
-keepclassmembers class * extends android.view.View {
   void set*(***);
   void set*(int, ***);
   *** get*();
}
-keepclassmembers class * extends android.view.View$OnClickListener {
   void onClick(android.view.View);
}

# Keep enums
-keepclassmembers enum * {
    public static **[] values();
    public static ** valueOf(java.lang.String);
}

# Keep the special static methods that are required in all enumeration classes.
-keepclassmembers class * implements java.io.Serializable {
    static final long serialVersionUID;
    static final java.io.ObjectStreamField[] serialPersistentFields;
    private void writeObject(java.io.ObjectOutputStream);
    private void readObject(java.io.ObjectInputStream);
    java.lang.Object writeReplace();
    java.lang.Object readResolve();
}

# Keep Parcelable classes and their creators
-keep class * implements android.os.Parcelable {
  public static final android.os.Parcelable$Creator *;
}

# Keep R (resources) and data binding
-keep class **.R$* { *; }
-keep class **.databinding.** { *; }

# Keep annotations
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod
-keepattributes RuntimeVisibleAnnotations,AnnotationDefault
-keepattributes *JavascriptInterface*

# Remove logging
-assumenosideeffects class android.util.Log {
    public static int v(...);
    public static int d(...);
    public static int i(...);
    public static int w(...);
    public static int e(...);
}

# Optimize
-optimizations !code/simplification/arithmetic,!code/simplification/cast,!field/*,!class/merging/*
-optimizationpasses 5
-allowaccessmodification
-mergeinterfacesaggressively
