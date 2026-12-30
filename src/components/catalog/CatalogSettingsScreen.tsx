import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth } from '../../auth/AuthProvider';
import { changeAccountAsset, deleteAccountDictionary, saveAccountDictionary, saveAccountWord } from '../../catalog/catalogData';
import { pickLibraryImage } from '../../catalog/imagePicker';
import { useCatalog } from '../../catalog/useCatalog';
import { catalogBackground, readableTextColor } from '../../catalog/color';
import type { AssetChange, CatalogAsset, CatalogDictionary, DictionarySave, WordRequest } from '../../catalog/types';
import { Action } from '../AuthForm';
import { HomeIcon } from '../pecs/PecsIcons';
import { CatalogAssetGrid } from './CatalogAssetGrid';
import { CreateDictionaryModal } from './CreateDictionaryModal';
import { EditDictionaryModal } from './EditDictionaryModal';
import { EditAssetModal } from './EditAssetModal';
import { CreateWordModal, type SavedWord } from './CreateWordModal';
import { DictionaryTabBar } from './DictionaryTabBar';

export function CatalogSettingsScreen({ accountId }: { accountId: string }) {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const isTablet = width >= 600;
  const isLandscape = width > height;
  const { controller } = useAuth();
  const { state, retry, refresh } = useCatalog(accountId);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creatingDictionary, setCreatingDictionary] = useState(false);
  const [editingDictionary, setEditingDictionary] = useState<CatalogDictionary | null>(null);
  const [editingAsset, setEditingAsset] = useState<CatalogAsset | null>(null);
  const [creating, setCreating] = useState(false);
  const [gridRevision, setGridRevision] = useState(0);
  const [notice, setNotice] = useState('');
  const openCreateWord = useCallback(() => setCreating(true), []);

  const goHome = () => (router.canGoBack() ? router.back() : router.replace('/home'));

  const catalog = state.status === 'ready' ? state.catalog : null;
  const selected = catalog?.dictionaries.find((dictionary) => dictionary.id === selectedId)
    ?? catalog?.dictionaries[0] ?? null;
  const backgroundColor = catalogBackground(selected?.color);
  const textColor = readableTextColor(backgroundColor);
  const statusStyle = [styles.status, { color: textColor }];

  // Rejects with AccountChangedError if this account is no longer the active one.
  const saveWord = async (request: WordRequest): Promise<SavedWord> => {
    const { label } = await controller.withAccount(accountId, (storage) => saveAccountWord(storage, request));
    let refreshed = true;
    try {
      await refresh();
    } catch {
      refreshed = false;
    }
    // Remounts the grid at the top, where the new card is.
    setGridRevision((value) => value + 1);
    return { label, refreshed };
  };
  async function reloadSaved() {
    try { await refresh(); setNotice(''); }
    catch { setNotice('Perubahan sudah tersimpan. Buka ulang katalog untuk memperbarui tampilan.'); }
  }
  async function saveDictionary(request: DictionarySave, create: boolean) {
    await controller.withAccount(accountId, storage => saveAccountDictionary(storage, request, create));
    await reloadSaved();
    setSelectedId(request.dictionaryId);
  }
  async function deleteDictionary(id: string) {
    await controller.withAccount(accountId, storage => deleteAccountDictionary(storage, id));
    await reloadSaved();
  }
  async function saveAsset(request: AssetChange) {
    await controller.withAccount(accountId, storage => changeAccountAsset(storage, request));
    await reloadSaved();
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <View style={[styles.header, isTablet && styles.headerTablet, isLandscape && styles.headerLandscape]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Kembali ke Beranda"
          onPress={goHome}
          style={({ pressed }) => [styles.homeButton, isTablet && styles.homeButtonTablet,
            isLandscape && styles.homeButtonLandscape, pressed && styles.pressed]}
        >
          <HomeIcon size={isLandscape ? 32 : isTablet ? 38 : 34} color="#111827" />
        </Pressable>
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={[styles.title, isTablet && styles.titleTablet]}>Pengaturan Katalog</Text>
          <Text style={styles.subtitle}>Ubah gambar dan kumpulan kamus gambar</Text>
        </View>
        <View style={[styles.headerSpacer, isTablet && styles.headerSpacerTablet,
          isLandscape && styles.headerSpacerLandscape]} />
      </View>

      <View style={[styles.body, { backgroundColor }]}>
        {!!notice && <Text accessibilityRole="alert" style={statusStyle}>{notice}</Text>}
        {state.status === 'loading' && (
          <View style={styles.center}>
            <ActivityIndicator color={textColor} />
            <Text style={statusStyle}>Memuat katalog…</Text>
          </View>
        )}

        {state.status === 'error' && (
          <View style={[styles.center, styles.errorBox]}>
            <Text accessibilityRole="alert" style={statusStyle}>
              {state.legacySchema
                ? 'Data katalog di perangkat ini memakai format lama, jadi belum bisa dibuka.'
                : 'Katalog belum dapat dimuat.'}
            </Text>
            <Action title="Coba lagi" onPress={retry} />
          </View>
        )}

        {catalog && (
          <>
            <DictionaryTabBar
              dictionaries={catalog.dictionaries}
              selectedId={selected?.id ?? null}
              onSelect={(dictionary) => setSelectedId(dictionary.id)}
              onCreate={() => setCreatingDictionary(true)}
              onEdit={setEditingDictionary}
            />
            {selected ? (
              <CatalogAssetGrid
                key={`${selected.id}:${gridRevision}`}
                assets={catalog.assetsByDictionary[selected.id] ?? []}
                onCreate={selected.isProtected ? undefined : openCreateWord}
                onEdit={setEditingAsset}
                backgroundColor={backgroundColor}
              />
            ) : (
              <View style={styles.center}>
                <Text style={statusStyle}>Belum ada kamus. Buat kamus untuk mulai.</Text>
              </View>
            )}
          </>
        )}
      </View>

      {creating && catalog && selected && (
        <CreateWordModal
          catalog={catalog}
          dictionary={selected}
          pickImage={pickLibraryImage}
          onSave={saveWord}
          onClose={() => setCreating(false)}
        />
      )}
      {creatingDictionary && catalog && (
        <CreateDictionaryModal pickImage={pickLibraryImage} onSave={request => saveDictionary(request, true)}
          onClose={() => setCreatingDictionary(false)} />
      )}
      {editingDictionary && catalog && <EditDictionaryModal key={editingDictionary.id}
        dictionary={editingDictionary} dictionaries={catalog.dictionaries} pickImage={pickLibraryImage}
        onSave={request => saveDictionary(request, false)} onDelete={() => deleteDictionary(editingDictionary.id)}
        onClose={() => setEditingDictionary(null)} />}
      {editingAsset && catalog && <EditAssetModal key={editingAsset.id} asset={editingAsset}
        pickImage={pickLibraryImage} onSave={saveAsset} onClose={() => setEditingAsset(null)} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  header: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 12,
  },
  headerTablet: { paddingHorizontal: 24, paddingVertical: 14 },
  headerLandscape: { paddingVertical: 6 },
  heading: { flex: 1, minWidth: 0, gap: 4 },
  headerSpacer: { width: 68 },
  headerSpacerTablet: { width: 76 },
  headerSpacerLandscape: { width: 64 },
  homeButton: {
    width: 68,
    height: 64,
    borderRadius: 12,
    backgroundColor: '#E5E7EB',
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  homeButtonTablet: { width: 76, height: 68, borderRadius: 14 },
  homeButtonLandscape: { width: 64, height: 56 },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
    textAlign: 'center',
  },
  titleTablet: { fontSize: 24 },
  subtitle: {
    fontSize: 15,
    color: '#4B5563',
    textAlign: 'center',
  },
  body: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
  },
  errorBox: {
    alignItems: 'stretch',
  },
  status: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.75,
  },
});
