# Sequence Diagram — Logout

Activity Diagram acuan: [Activity Diagram - Logout.png](<../Activity/Activity Diagram - Logout.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/home/HomeView.tsx`
- `src/auth/session.ts`
- `src/auth/AuthProvider.tsx`
- `TemanBicaraAPI/TemanBicaraAPI/RequestHandlers/Auth/LogoutHandler.cs`

Diagram berikut memetakan aksi pengguna ke komponen FE, penyimpanan Hot SQLite, Cold API/PostgreSQL, dan layanan lokal terkait yang benar-benar digunakan.

```mermaid
sequenceDiagram
  actor U as Pengguna
  participant UI as Home + konfirmasi
  participant FE as SessionController
  participant S as SecureStore + Hot SQLite
  participant API as Cold API
  participant DB as PostgreSQL
  U->>UI: Tekan Keluar
  UI-->>U: Tampilkan modal konfirmasi
  alt Batal
    U->>UI: Tekan Batal/Back
    UI-->>U: Tutup modal, sesi tetap aktif
  else Konfirmasi
    U->>FE: logout()
    FE->>S: Clear active session, antrekan revocation
    FE->>S: Tutup activity/session work dan database akun
    FE-->>UI: phase=signedOut
    UI-->>U: Arahkan ke Login
    opt API tersedia
      FE->>API: POST /auth/logout dengan credential tertunda
      API->>DB: Naikkan users.auth_version
      DB-->>API: Commit
      API-->>FE: 204
      FE->>S: Hapus revocation tertunda
    end
  end
  Note over FE,S: Data Hot SQLite dan file lokal dipertahankan setelah logout.
```

**Catatan:** Jalur `alt` menunjukkan validasi, error, atau pembatalan yang tersedia pada implementasi saat ini. Jika sebuah diagram Activity mengasumsikan penyimpanan atau endpoint yang berbeda, diagram ini mengikuti perilaku kode aktual dan menandai batasnya di catatan.
