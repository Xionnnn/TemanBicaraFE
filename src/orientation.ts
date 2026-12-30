import * as ScreenOrientation from 'expo-screen-orientation';
import { Dimensions, Platform } from 'react-native';

const TABLET_MIN_SIDE = 600;

// The shorter side does not change with rotation; width alone would take a sideways phone for a tablet.
export function isTabletScreen(width: number, height: number) {
  return Math.min(width, height) >= TABLET_MIN_SIDE;
}

// Phones stay in portrait; tablets follow the system rotation setting.
export async function lockDeviceOrientation() {
  if (Platform.OS !== 'android') return;
  try {
    const { width, height } = Dimensions.get('screen');
    await ScreenOrientation.lockAsync(isTabletScreen(width, height)
      ? ScreenOrientation.OrientationLock.DEFAULT
      : ScreenOrientation.OrientationLock.PORTRAIT_UP);
  } catch {
    // Every screen also works unlocked, so a failed lock must not block the app.
  }
}
