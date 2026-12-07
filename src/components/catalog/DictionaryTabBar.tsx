import { Pressable, StyleSheet, Text, useWindowDimensions } from 'react-native';
import { Plus } from 'lucide-react-native';
import type { CatalogDictionary } from '../../catalog/types';
import { CategoryBar } from '../pecs/CategoryBar';
import { PencilButton } from './CatalogControls';

type Props = {
  dictionaries: CatalogDictionary[];
  selectedId: string | null;
  onSelect: (dictionary: CatalogDictionary) => void;
  onCreate: () => void;
  onEdit: (dictionary: CatalogDictionary) => void;
};

export function DictionaryTabBar({ dictionaries, selectedId, onSelect, onCreate, onEdit }: Props) {
  const { width, height, fontScale } = useWindowDimensions();
  const isTablet = width >= 600;
  const isLandscape = width > height;
  const iconSize = isLandscape ? 40 : isTablet ? 54 : 46;
  const createWidth = Math.max(isTablet ? 96 : 80,
    Math.ceil(52 * fontScale) + (isTablet ? 24 : 16));
  return <CategoryBar categories={dictionaries} selectedCategoryId={selectedId ?? ''}
    onSelectCategory={(id) => {
      const dictionary = dictionaries.find((item) => item.id === id);
      if (dictionary) onSelect(dictionary);
    }}
    leadingItem={<Pressable accessibilityRole="button" accessibilityLabel="Buat kamus baru" onPress={onCreate}
      style={({ pressed }) => [styles.create, isTablet && styles.createTablet,
        { width: createWidth }, pressed && styles.pressed]}>
      <Plus size={iconSize} color="#111827" strokeWidth={2.5} accessible={false} />
      <Text numberOfLines={2} style={[styles.label, isTablet && styles.labelTablet]}>Buat kamus</Text>
    </Pressable>}
    renderCategoryAccessory={(category) => <PencilButton label={`Ubah kamus ${category.name}`} onPress={() => {
      const dictionary = dictionaries.find((item) => item.id === category.id);
      if (dictionary) onEdit(dictionary);
    }} />} />;
}

const styles = StyleSheet.create({
  create: { width: 80, minHeight: 72, marginLeft: 8, paddingVertical: 4, paddingHorizontal: 8, borderRadius: 8,
    backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  createTablet: { width: 96, marginLeft: 12, paddingHorizontal: 12, paddingVertical: 6 },
  label: { fontSize: 13, fontWeight: '600', color: '#111827', textAlign: 'center', marginTop: 4 },
  labelTablet: { fontSize: 14 },
  pressed: { opacity: 0.75 },
});
