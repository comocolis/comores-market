# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# Garder les interfaces Javascript pour que le pont continue de fonctionner
-keepattributes JavascriptInterface
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Conserver les numéros de ligne pour les rapports de crash
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile