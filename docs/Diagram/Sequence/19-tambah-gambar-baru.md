# Sequence Diagram — Menambahkan Gambar dengan Makna Baru

Activity Diagram acuan: [Activity Diagram - Menambahkan gambar dengan makna baru.png](<../Activity/Activity Diagram - Menambahkan gambar dengan makna baru.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/catalog/CreateWordModal.tsx`
- `src/catalog/catalogData.ts`
- `src/catalog/catalogStore.ts`

Diagram berikut memetakan aksi pengguna ke komponen FE, penyimpanan Hot SQLite, Cold API/PostgreSQL, dan layanan lokal terkait yang benar-benar digunakan.

```mermaid
sequenceDiagram
  actor S as Siswa
  participant UI as CreateWordModal
  participant FS as ImagePicker + custom-images
  participant DB as Hot SQLite
  participant Sync as SyncCoordinator
  S->>UI: Pilih Tambah Kata
  UI-->>S: Tampilkan modal label + gambar
  alt Pilih kata tersimpan
    UI->>DB: Cari suggestions dari assets/memberships
    DB-->>UI: Asset tersimpan + preview image
    S->>UI: Pilih asset
    UI->>DB: addWordToDictionary(kind=existing) tambah membership
  else Buat kata baru
    S->>UI: Isi label dan pilih Gambar
    UI->>FS: Buka galeri dan copy file
    FS-->>UI: PickedImage
    S->>UI: Tekan Simpan
    UI->>DB: addWordToDictionary(kind=new) transaction
    DB->>DB: Validasi label/gambar/duplikat, insert asset + membership urutan pertama
    DB-->>UI: Berhasil
    UI->>Sync: notifyDatabaseAction(accountId)
  end
  alt Validasi gagal
    UI-->>S: Tampilkan error dan pertahankan draft
  else Berhasil
    UI-->>S: Modal kata tersimpan, lalu refresh katalog
  end
  Note over DB,Sync: Metadata aset kustom masuk outbox. Keanggotaan kamus tetap lokal.
```

**Catatan:** Jalur `alt` menunjukkan validasi, error, atau pembatalan yang tersedia pada implementasi saat ini. Jika sebuah diagram Activity mengasumsikan penyimpanan atau endpoint yang berbeda, diagram ini mengikuti perilaku kode aktual dan menandai batasnya di catatan.
