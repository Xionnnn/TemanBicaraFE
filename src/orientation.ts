import * as ScreenOrientation from 'expo-screen-orientation';
import { Dimensions, Platform } from 'react-native';

const TABLET_MIN_SIDE = 600;

// The shorter side does not change with rotation; width alone would take a sideways phone for a tablet.
export function deviceOrientation(width: number, height: number): 'portrait' | 'landscape' {
  return Math.min(width, height) >= TABLET_MIN_SIDE ? 'landscape' : 'portrait';
}

export async function lockDeviceOrientation() {
  if (Platform.OS !== 'android') return;
  try {
    const { width, height } = Dimensions.get('screen');
    await ScreenOrientation.lockAsync(deviceOrientation(width, height) === 'landscape'
      ? ScreenOrientation.OrientationLock.LANDSCAPE
      : ScreenOrientation.OrientationLock.PORTRAIT_UP);
  } catch {
    // Every screen also works unlocked, so a failed lock must not block the app.
  }
}
