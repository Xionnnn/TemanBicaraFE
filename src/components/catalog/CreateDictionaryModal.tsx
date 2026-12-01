import { useState } from 'react';
import { Text } from 'react-native';
import { randomUUID } from 'expo-crypto';
import type { DictionarySave, PickedImage } from '../../catalog/types';
import { useLocalSave } from '../../catalog/useLocalSave';
import { AppDialog, DialogActions, DialogButton } from '../AppDialog';
import { Field, Message } from '../AuthForm';
import { CatalogColorField, CatalogImageField, editorStyles, useImageDraft } from './CatalogEditorFields';

export function CreateDictionaryModal({ pickImage, onSave, onClose }:
  { pickImage: () => Promise<PickedImage | null>; onSave: (request: DictionarySave) => Promise<void>; onClose: () => void }) {
  const [name, setName] = useState('');
  const [color, setColor] = useState('#D9D9D9');
  const [ids] = useState(() => ({ dictionaryId: randomUUID(), imageId: randomUUID() }));
  const [saved, setSaved] = useState(false);
  const image = useImageDraft(pickImage);
  const save = useLocalSave();
  const busy = save.busy || image.busy;
  const close = () => { if (!save.isWorking()) onClose(); };
  function submit() {
    if (busy) return;
    if (!name.trim()) { save.setError('Isi nama kamus terlebih dahulu.'); return; }
    if (!image.picked) { save.setError('Pilih gambar kamus terlebih dahulu.'); return; }
    if (!/^#[\da-f]{6}$/i.test(color.trim())) { save.setError('Gunakan warna dengan format #RRGGBB.'); return; }
    void save.run(() => onSave({ ...ids, name: name.trim(), color: color.trim().toUpperCase(),
      image: image.picked, position: 0 }), () => setSaved(true));
  }
  if (saved) return <AppDialog title="Kamus Berhasil Dibuat" description={`${name.trim()} tersimpan pada urutan pertama.`} onClose={close}>
    <DialogButton label="Konfirmasi kamus berhasil dibuat" onPress={close} style={editorStyles.lightButton}>
      <Text style={editorStyles.darkText}>OK</Text>
    </DialogButton>
  </AppDialog>;
  return <AppDialog title="Membuat Kamus Baru" description="Membuat kumpulan kata baru" onClose={close}>
    <CatalogImageField source={image.picked ? { uri: image.picked.uri } : undefined} busy={busy}
      onPress={() => { void image.choose(); }} onError={image.imageFailed} />
    <Field label="Nama Kamus" value={name} editable={!busy} onChangeText={setName} />
    <CatalogColorField value={color} onChange={setColor} disabled={busy} />
    <Message>{save.error || image.error}</Message>
    {save.busy && <Text accessibilityLiveRegion="polite" style={editorStyles.note}>Menyimpan kamus…</Text>}
    <DialogActions onCancel={close} onConfirm={submit} busy={save.busy}
      disabled={image.busy || !name.trim() || !image.picked || !/^#[\da-f]{6}$/i.test(color.trim())}
      confirmLabel="Simpan kamus baru" />
  </AppDialog>;
}
