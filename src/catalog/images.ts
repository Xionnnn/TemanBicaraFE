import type { ImageSourcePropType } from 'react-native';
import type { CatalogAsset, CatalogDictionary } from './types';
import { BUILTIN_IMAGES } from './builtinImages';

export const BUILTIN_IMAGE_DIRECTORY = 'assets/pecs';

// Custom images are copied into document/profiles/<account-uuid>/custom-images/.
// assets.path stores "custom-images/<file>", relative to the profile directory.

/** Returns undefined when no image file is available, so the card shows a placeholder. */
export function resolveAssetImage(asset: CatalogAsset): ImageSourcePropType | undefined {
  if (asset.imageUri) return { uri: asset.imageUri };
  if (asset.sourceType === 'builtin') return BUILTIN_IMAGES[asset.path];
  return asset.imageUri ? { uri: asset.imageUri } : undefined;
}

export function resolveDictionaryImage(dictionary: Pick<CatalogDictionary, 'imageUri' | 'imagePath'>): ImageSourcePropType | undefined {
  return dictionary.imageUri ? { uri: dictionary.imageUri } : dictionary.imagePath ? BUILTIN_IMAGES[dictionary.imagePath] : undefined;
}
