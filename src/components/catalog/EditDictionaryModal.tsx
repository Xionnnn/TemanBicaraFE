import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ChevronDown, CircleAlert } from 'lucide-react-native';
import { randomUUID } from 'expo-crypto';
import type { CatalogDictionary, DictionarySave, PickedImage } from '../../catalog/types';
import { useLocalSave } from '../../catalog/useLocalSave';
import { resolveDictionaryImage } from '../../catalog/images';
import { AppDialog, DialogActions, DialogButton } from '../AppDialog';
import { Field, Message } from '../AuthForm';
import { CatalogColorField, CatalogDraftImage, CatalogImageField, editorStyles, useImageDraft } from './CatalogEditorFields';

export function EditDictionaryModal({ dictionary, dictionaries, pickImage, onSave, onDelete, onClose }:
  { dictionary: CatalogDictionary; dictionaries: CatalogDictionary[];
    pickImage: () => Promise<PickedImage | null>; onSave: (request: DictionarySave) => Promise<void>;
    onDelete: () => Promise<void>; onClose: () => void }) {
  const originalPosition = dictionaries.findIndex((item) => item.id === dictionary.id);
  const [name, setName] = useState(dictionary.name);
  const [color, setColor] = useState(dictionary.color);
  const [position, setPosition] = useState(originalPosition);
  const [orderOpen, setOrderOpen] = useState(false);
  const [stage, setStage] = useState<'edit' | 'order' | 'saved' | 'delete' | 'deleted'>('edit');
  const [error, setError] = useState('');
  const image = useImageDraft(pickImage);
  const save = useLocalSave();
  const [imageId] = useState(randomUUID);
  const busy = image.busy || save.busy;
  const close = () => { if (!save.isWorking()) onClose(); };
  const normalizedColor = /^#[0-9A-F]{6}$/i.test(color.trim()) ? color.trim().toUpperCase() : '#D9D9D9';
  const source = image.picked ? { uri: image.picked.uri } : resolveDictionaryImage(dictionary);
  const proposed = dictionaries.filter((item) => item.id !== dictionary.id);
  proposed.splice(position, 0, { ...dictionary, name: name.trim(), color: normalizedColor });
  const persist = () => { void save.run(() => onSave({ dictionaryId: dictionary.id, imageId,
    name: name.trim(), color: normalizedColor, position, image: image.picked }), () => setStage('saved')); };

  function saveChanges() {
    if (busy) return;
    if (!name.trim()) { setError('Isi nama kamus terlebih dahulu.'); return; }
    if (!/^#[0-9A-F]{6}$/i.test(color.trim())) {
      setError('Gunakan warna dengan format #RRGGBB, misalnya #D9D9D9.'); return;
    }
    setError('');
    setOrderOpen(false);
    if (position === originalPosition) persist(); else setStage('order');
  }

  if (stage === 'order') return (
    <AppDialog title="Urutan Kamus Berubah!" description="Periksa urutan berikut sebelum menyimpan."
      onClose={close} icon={<CircleAlert size={40} color="#111827" style={{ alignSelf: 'center' }} accessible={false} />}>
      <View>
        <View style={[styles.row, styles.header]}>
          <Text style={[styles.headerText, styles.rank]}>Urutan</Text>
          <Text style={[styles.headerText, styles.name]}>Nama Kamus</Text>
        </View>
        {proposed.map((item, index) => <View key={item.id} style={styles.row}>
          <Text style={[styles.cell, styles.rank]}>{index + 1}</Text>
          <Text style={[styles.cell, styles.name]}>{item.name}</Text>
        </View>)}
      </View>
      <Message>{save.error}</Message>
      <DialogActions onCancel={close} onConfirm={persist} busy={save.busy} confirmLabel="Konfirmasi urutan kamus" />
    </AppDialog>
  );

  if (stage === 'delete') return (
    <AppDialog title="Hapus Kamus?" description={`Hapus kamus ${dictionary.name}?`}
      onClose={close}>
      <Text style={editorStyles.note}>Gambar tersimpan tetap tersedia untuk ditambahkan ke kamus lain.</Text>
      <Message>{save.error}</Message>
      <DialogActions destructive onCancel={close} busy={save.busy}
        onConfirm={() => { void save.run(onDelete, () => setStage('deleted')); }} confirmLabel="Konfirmasi hapus kamus" />
    </AppDialog>
  );

  if (stage === 'saved' || stage === 'deleted') return (
    <AppDialog title={stage === 'deleted' ? 'Kamus Berhasil Dihapus' : 'Kamus Berhasil Diubah'}
      description="Perubahan sudah disimpan ke katalog." onClose={close}>
      {stage === 'saved' ? <>
        <View style={[editorStyles.preview, { backgroundColor: normalizedColor }]}>
          <CatalogDraftImage source={source} onError={image.imageFailed} />
        </View>
        <Text style={editorStyles.darkText}>{name.trim()}</Text>
        <Text style={editorStyles.note}>Warna {normalizedColor}, urutan {position + 1}</Text>
      </> : <Text style={editorStyles.note}>{dictionary.name} sudah dihapus dari daftar kamus.</Text>}
      <Message>{image.error}</Message>
      <DialogButton label="Konfirmasi hasil perubahan kamus" onPress={close} style={editorStyles.lightButton}>
        <Text style={editorStyles.darkText}>OK</Text>
      </DialogButton>
    </AppDialog>
  );

  return (
    <AppDialog title="Modifikasi Kamus" description="Mengubah nama, warna, serta urutan kamus" onClose={close}>
      <CatalogImageField source={source} busy={busy} onPress={() => { void image.choose(); }} onError={image.imageFailed} />
      <Field label="Nama Kamus" value={name} editable={!busy} onChangeText={(value) => { setName(value); setError(''); }} />
      <CatalogColorField value={color} onChange={(value) => { setColor(value); setError(''); }} disabled={busy} />
      <View style={{ gap: 8 }}>
        <Text style={styles.label}>Urutan Kamus</Text>
        <DialogButton label="Pilih urutan kamus" onPress={() => setOrderOpen(!orderOpen)} disabled={busy}
          state={{ expanded: orderOpen }} style={styles.orderToggle}>
          <Text style={[editorStyles.darkText, { flex: 1 }]}>{position + 1}</Text>
          <ChevronDown size={24} color="#111827" accessible={false} />
        </DialogButton>
        {orderOpen && <View accessibilityRole="radiogroup" accessibilityLabel="Urutan kamus">
          {dictionaries.map((item, index) => <DialogButton key={item.id} role="radio" label={`Urutan ${index + 1}`}
            state={{ checked: position === index }} disabled={busy} onPress={() => { setPosition(index); setOrderOpen(false); }}
            style={editorStyles.lightButton}>
            <Text style={editorStyles.darkText}>{index + 1}{position === index ? ' (dipilih)' : ''}</Text>
          </DialogButton>)}
        </View>}
      </View>
      <Message>{error || save.error || image.error}</Message>
      <DialogActions onCancel={close} onConfirm={saveChanges} busy={save.busy} disabled={image.busy} confirmLabel="Simpan perubahan kamus" />
      {dictionary.isProtected ? <Text style={editorStyles.note}>Kamus ini berisi seluruh aset bawaan dan tidak dapat dihapus.</Text>
        : <DialogButton label="Hapus Kamus" onPress={() => setStage('delete')} disabled={busy} style={editorStyles.darkButton}>
        <Text style={editorStyles.whiteText}>Hapus Kamus</Text>
      </DialogButton>}
    </AppDialog>
  );
}

const styles = StyleSheet.create({
  label: { color: '#374151', fontSize: 15, fontWeight: '600' },
  orderToggle: { flexDirection: 'row', padding: 12, borderColor: '#6B7280', minHeight: 50 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 8, minHeight: 40 },
  header: { backgroundColor: '#BFBFBF' },
  headerText: { color: '#111827', fontSize: 14, fontWeight: '700', textAlign: 'center' },
  rank: { width: '28%' },
  name: { flex: 1, paddingHorizontal: 6 },
  cell: { color: '#111827', fontSize: 15, textAlign: 'center' },
});
