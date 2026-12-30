const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

const PROPERTY = 'android.window.PROPERTY_COMPAT_ALLOW_RESTRICTED_RESIZABILITY';

// Android 16 ignores the lock from src/orientation.ts on screens of 600 dp and up without this property.
// Android drops the property for apps that target API 37, so recheck it on Expo SDK upgrades.
module.exports = function withTabletOrientation(config) {
  return withAndroidManifest(config, (result) => {
    const activity = AndroidConfig.Manifest.getMainActivityOrThrow(result.modResults);
    const others = (activity.property ?? []).filter((item) => item.$['android:name'] !== PROPERTY);
    activity.property = [...others, { $: { 'android:name': PROPERTY, 'android:value': 'true' } }];
    return result;
  });
};
