# Sequence Diagram — Login

Activity Diagram acuan: [Activity Diagram - Login.png](<../Activity/Activity Diagram - Login.png>)

**Dasar implementasi yang dianalisis:**
- `src/app/index.tsx`
- `src/auth/api.ts`
- `src/auth/session.ts`
- `TemanBicaraAPI.MobileAPI/Controllers/Auth/AuthController.cs`

Diagram berikut memetakan aksi pengguna ke komponen FE, penyimpanan Hot SQLite, Cold API/PostgreSQL, dan layanan lokal terkait yang benar-benar digunakan.

```mermaid
sequenceDiagram
  actor U as Pengguna
  participant UI as Login screen
  participant FE as AuthProvider/SessionController
  participant API as Cold API
  participant DB as PostgreSQL
  participant S as SecureStore + Hot SQLite
  U->>UI: Buka halaman login
  UI-->>U: Tampilkan form username/password
  U->>UI: Isi kredensial dan tekan Masuk
  alt Format kosong/tidak valid
    UI-->>U: Tampilkan validasi error
  else Kredensial dikirim
    UI->>FE: signIn(() => authApi.login())
    FE->>API: POST /auth/login
    API->>DB: Cari user, role, dan auth_version
    DB-->>API: Account + credential atau error
    API-->>FE: 200 LoginResponse / error
    alt Berhasil
      FE->>S: Buka DB UUID akun dan simpan sesi aktif
      FE-->>UI: phase=signedIn
      UI-->>U: Arahkan ke Home sesuai role
    else Gagal
      FE-->>UI: ApiError
      UI-->>U: Tampilkan teks error
    end
  end
```

**Catatan:** Jalur `alt` menunjukkan validasi, error, atau pembatalan yang tersedia pada implementasi saat ini. Jika sebuah diagram Activity mengasumsikan penyimpanan atau endpoint yang berbeda, diagram ini mengikuti perilaku kode aktual dan menandai batasnya di catatan.
