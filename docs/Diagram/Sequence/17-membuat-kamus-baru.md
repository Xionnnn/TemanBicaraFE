# Sequence Diagram — Membuat Kamus Baru

Activity Diagram acuan: [Activity Diagram - Membuat kamus baru.png](<../Activity/Activity Diagram - Membuat kamus baru.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/catalog/CreateDictionaryModal.tsx`
- `src/catalog/catalogData.ts`
- `src/catalog/catalogStore.ts`

Diagram berikut memetakan aksi pengguna ke komponen FE, penyimpanan Hot SQLite, Cold API/PostgreSQL, dan layanan lokal terkait yang benar-benar digunakan.

```mermaid
sequenceDiagram
  actor U as Pengguna
  participant UI as CatalogSettingsScreen/CreateDictionaryModal
  participant FS as ImagePicker + custom-images
  participant DB as Hot SQLite
  U->>UI: Pilih Buat Kamus
  UI-->>U: Tampilkan modal nama, cover, warna, urutan
  par Isi metadata
    U->>UI: Masukkan nama dan pilih warna
  and Pilih cover opsional
    U->>FS: Buka galeri
    FS-->>UI: PickedImage atau batal
  end
  alt Batal
    U->>UI: Tekan Batal
    UI-->>U: Tutup tanpa menyimpan
  else Konfirmasi
    UI->>DB: saveDictionary(create=true) dalam transaction
    DB->>DB: Validasi nama/warna, simpan cover, insert dictionary
    DB->>DB: Shift display_order kamus lain
    alt Valid
      DB-->>UI: Berhasil
      UI-->>U: Modal hasil kamus dibuat
    else Invalid
      DB-->>UI: CatalogError
      UI-->>U: Tampilkan pesan error, data tidak berubah
    end
  end
  Note over UI,DB: Kamus dan file gambar tersimpan di perangkat.
```

**Catatan:** Jalur `alt` menunjukkan validasi, error, atau pembatalan yang tersedia pada implementasi saat ini. Jika sebuah diagram Activity mengasumsikan penyimpanan atau endpoint yang berbeda, diagram ini mengikuti perilaku kode aktual dan menandai batasnya di catatan.
