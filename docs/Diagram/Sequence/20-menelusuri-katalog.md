# Sequence Diagram — Menelusuri Katalog Gambar

Activity Diagram acuan: [Activity Diagram - Menelusuri Katalog Gambar.png](<../Activity/Activity Diagram - Menelusuri Katalog Gambar.png>)

**Dasar implementasi yang dianalisis:**
- `src/app/pecs.tsx`
- `src/components/pecs/PecsCommunicationScreen.tsx`
- `src/catalog/useCatalog.ts`
- `src/catalog/catalogStore.ts`

Diagram berikut memetakan aksi pengguna ke komponen FE, penyimpanan Hot SQLite, Cold API/PostgreSQL, dan layanan lokal terkait yang benar-benar digunakan.

```mermaid
sequenceDiagram
  actor U as Pengguna
  participant UI as PecsCommunicationScreen
  participant C as useCatalog/catalogStore
  participant DB as Hot SQLite
  U->>UI: Buka Katalog Gambar
  UI->>C: useFocusEffect loadAccountCatalog
  C->>DB: Inisialisasi starter catalog jika diperlukan, SELECT dictionaries/assets
  alt Katalog kosong
    DB-->>C: Catalog dengan kamus kosong
    C-->>UI: ready + empty state
    UI-->>U: Tampilkan katalog kosong
  else Ada data
    DB-->>C: Catalog per dictionary
    C-->>UI: ready + tab kategori
    UI-->>U: Tampilkan kartu dan kategori
    loop Navigasi
      U->>UI: Pindah kamus atau tekan panah atas/bawah
      UI->>C: Pilih dictionary/page
      C-->>UI: Filter assetByDictionary dan render halaman
    end
  end
  Note over UI,DB: Jalur baca katalog tidak membutuhkan HTTP dan tetap dapat dipakai offline.
```

**Catatan:** Jalur `alt` menunjukkan validasi, error, atau pembatalan yang tersedia pada implementasi saat ini. Jika sebuah diagram Activity mengasumsikan penyimpanan atau endpoint yang berbeda, diagram ini mengikuti perilaku kode aktual dan menandai batasnya di catatan.
