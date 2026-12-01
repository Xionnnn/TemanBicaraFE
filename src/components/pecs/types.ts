import type { ImageSourcePropType } from 'react-native';

export type PecsCard = {
  id: string;
  name: string;
  category: string;
  color?: string;
  image?: ImageSourcePropType;
};

export type PecsCategory = {
  id: string;
  name: string;
  color: string;
  imageUri?: string;
};

export type SentenceItem = {
  instanceId: string;
  card: PecsCard;
};
