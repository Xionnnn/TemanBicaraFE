# Sequence Diagram — Modifikasi Kamus

Activity Diagram acuan: [Activity Diagram - Modifikasi kamus.png](<../Activity/Activity Diagram - Modifikasi kamus.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/catalog/EditDictionaryModal.tsx`
- `src/catalog/catalogData.ts`
- `src/catalog/catalogStore.ts`

Diagram berikut memetakan aksi pengguna ke komponen FE, penyimpanan Hot SQLite, Cold API/PostgreSQL, dan layanan lokal terkait yang benar-benar digunakan.

```mermaid
sequenceDiagram
  actor U as Pengguna
  participant UI as EditDictionaryModal
  participant FS as ImagePicker + custom-images
  participant DB as Hot SQLite
  U->>UI: Pilih kamus dan buka editor
  UI->>DB: Baca dictionary, cover, warna, dan urutan dari catalog
  DB-->>UI: Draft metadata
  alt Ubah nama/warna/cover
    U->>UI: Edit field atau pilih gambar
    UI->>FS: Simpan draft cover sementara
  else Ubah urutan
    UI->>DB: Baca daftar kamus dan display_order
    DB-->>UI: Pilihan urutan
  else Hapus kamus
    U->>UI: Tekan Hapus dan konfirmasi
    UI->>DB: deleteDictionary(dictionaryId)
    DB->>DB: Hapus membership kamus, asset tetap tersedia
    DB-->>UI: Hasil penghapusan
  end
  opt Simpan perubahan metadata/order
    UI->>DB: saveDictionary(create=false) dalam transaction
    DB->>DB: Validasi dan update dictionary/order
    DB-->>UI: Berhasil atau CatalogError
  end
  UI-->>U: Tampilkan hasil, error, atau batal tanpa commit
```

**Catatan:** Jalur `alt` menunjukkan validasi, error, atau pembatalan yang tersedia pada implementasi saat ini. Jika sebuah diagram Activity mengasumsikan penyimpanan atau endpoint yang berbeda, diagram ini mengikuti perilaku kode aktual dan menandai batasnya di catatan.
