import { useEffect, useRef, useState } from 'react';
import { CatalogError } from './catalogStore';

export function useLocalSave() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const working = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  async function run(work: () => Promise<void>, complete: () => void) {
    if (working.current) return;
    working.current = true; setBusy(true); setError('');
    try { await work(); if (mounted.current) complete(); }
    catch (failure) {
      if (mounted.current) setError(failure instanceof CatalogError && failure.code === 'duplicate_word'
        ? 'Kata ini sudah digunakan oleh gambar lain pada salah satu kamus.'
        : failure instanceof CatalogError && failure.code === 'protected_dictionary'
          ? 'Kamus asset default dilindungi. Kelola kata melalui kamus kategori atau kamus buatan Anda.'
        : failure instanceof CatalogError && failure.code === 'missing_image'
          ? 'Pilih gambar terlebih dahulu.' : 'Perubahan belum dapat disimpan. Coba lagi.');
    } finally { working.current = false; if (mounted.current) setBusy(false); }
  }
  return { busy, error, setError, run, isWorking: () => working.current };
}
