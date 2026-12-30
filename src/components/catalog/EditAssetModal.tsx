import { useState } from 'react';
import { Text } from 'react-native';
import { randomUUID } from 'expo-crypto';
import type { AssetChange, CatalogAsset, PickedImage } from '../../catalog/types';
import { useLocalSave } from '../../catalog/useLocalSave';
import { resolveAssetImage } from '../../catalog/images';
import { AppDialog, DialogActions, DialogButton } from '../AppDialog';
import { Field, Message } from '../AuthForm';
import { CatalogImageField, editorStyles, useImageDraft } from './CatalogEditorFields';

export function EditAssetModal({ asset, pickImage, onSave, onClose }:
  { asset: CatalogAsset; pickImage: () => Promise<PickedImage | null>;
    onSave: (request: AssetChange) => Promise<void>; onClose: () => void }) {
  const [name, setName] = useState(asset.name);
  const [imageId] = useState(randomUUID);
  const [stage, setStage] = useState<'edit' | 'delete' | 'reset' | 'saved'>('edit');
  const image = useImageDraft(pickImage);
  const save = useLocalSave();
  const builtin = asset.sourceType === 'builtin';
  const busy = image.busy || save.busy;
  const close = () => { if (!save.isWorking()) onClose(); };
  function persist(action: AssetChange['action']) {
    if (busy) return;
    if (action === 'update' && !name.trim()) { save.setError('Isi nama gambar terlebih dahulu.'); return; }
    void save.run(() => onSave({ assetId: asset.id, action, label: name.trim(), image: image.picked, imageId }), () => setStage('saved'));
  }
  if (stage === 'saved') return <AppDialog title="Perubahan Berhasil" description="Perubahan gambar sudah disimpan ke katalog." onClose={close}>
    <DialogButton label="Konfirmasi hasil perubahan gambar" onPress={close} style={editorStyles.lightButton}>
      <Text style={editorStyles.darkText}>OK</Text>
    </DialogButton>
  </AppDialog>;
  if (stage === 'reset' || stage === 'delete') return <AppDialog title={stage === 'reset' ? 'Reset Gambar?' : 'Hapus Gambar?'}
    description={stage === 'reset' ? 'Kembalikan nama dan gambar ke versi bawaan?'
      : `Hapus ${asset.name} dari seluruh kamus? Riwayat yang sudah tercatat tetap disimpan.`} onClose={close}>
    <Message>{save.error}</Message>
    <DialogActions destructive onCancel={close} onConfirm={() => persist(stage)} busy={save.busy}
      confirmLabel={stage === 'reset' ? 'Konfirmasi reset gambar' : 'Konfirmasi hapus gambar'} />
  </AppDialog>;
  return <AppDialog title="Modifikasi Gambar" description="Mengubah gambar atau kata penjelas" onClose={close}>
    <CatalogImageField source={image.picked ? { uri: image.picked.uri } : resolveAssetImage(asset)} busy={busy}
      onPress={() => { void image.choose(); }} onError={image.imageFailed} />
    <Field label="Nama Gambar (Kata)" value={name} editable={!busy} onChangeText={setName} returnKeyType="done" />
    <Message>{save.error || image.error}</Message>
    <DialogActions onCancel={close} onConfirm={() => persist('update')} busy={save.busy} disabled={image.busy}
      confirmLabel="Simpan perubahan gambar" />
    <DialogButton label={builtin ? 'Reset Gambar' : 'Hapus Gambar'} disabled={busy}
      onPress={() => setStage(builtin ? 'reset' : 'delete')} style={editorStyles.darkButton}>
      <Text style={editorStyles.whiteText}>{builtin ? 'Reset Gambar' : 'Hapus Gambar'}</Text>
    </DialogButton>
  </AppDialog>;
}
