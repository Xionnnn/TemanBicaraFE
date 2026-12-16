# Sequence Diagram — Bergabung ke Kelas

Activity Diagram acuan: [Activity Diagram - Bergabung ke kelas.png](<../Activity/Activity Diagram - Bergabung ke kelas.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/classes/JoinClassDialog.tsx`
- `src/classes/api.ts`
- `TemanBicaraAPI/TemanBicaraAPI/RequestHandlers/Classes/JoinClassHandler.cs`

Diagram berikut memetakan aksi pengguna ke komponen FE, penyimpanan Hot SQLite, Cold API/PostgreSQL, dan layanan lokal terkait yang benar-benar digunakan.

```mermaid
sequenceDiagram
  actor S as Siswa
  participant UI as JoinClassDialog
  participant FE as useClassMutation + credential
  participant API as Cold API
  participant DB as PostgreSQL
  S->>UI: Tekan Tambah Kelas
  UI-->>S: Tampilkan modal kode gabung
  alt Batal
    S->>UI: Tekan Batal
    UI-->>S: Tutup modal tanpa request
  else Konfirmasi
    S->>FE: classesApi.join(code)
    FE->>FE: Trim, uppercase, validasi format 8 karakter
    FE->>API: POST /me/classes/join { code }
    API->>DB: Validasi kode aktif, role, dan membership
    alt Kode invalid/expired/duplicate/rate-limited
      API-->>FE: 400/409/429 error
      FE-->>UI: Tampilkan error, modal tetap terbuka
    else Berhasil
      API->>DB: Insert class_rooms_students dengan joined_at
      DB-->>API: Commit
      API-->>FE: 200 ClassSummary
      FE-->>UI: Refresh daftar kelas
      UI-->>S: Modal hasil berhasil bergabung
      S->>UI: Konfirmasi
    end
  end
```

**Catatan:** Jalur `alt` menunjukkan validasi, error, atau pembatalan yang tersedia pada implementasi saat ini. Jika sebuah diagram Activity mengasumsikan penyimpanan atau endpoint yang berbeda, diagram ini mengikuti perilaku kode aktual dan menandai batasnya di catatan.
