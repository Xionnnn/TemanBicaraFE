import manifest from '../../assets/pecs/catalog.json';
import type { StarterCatalog } from './catalogStore';

export const STARTER_CATALOG: StarterCatalog = {
  dictionaries: manifest.dictionaries,
  dummyCards: {},
  builtin: manifest,
};
