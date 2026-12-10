import type { ImageSourcePropType } from 'react-native';
import type { HistoryItem } from '../../activity/historyStore';

export type PecsCard = {
  activity?: HistoryItem;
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
  imagePath?: string;
};

export type SentenceItem = {
  instanceId: string;
  card: PecsCard;
};
