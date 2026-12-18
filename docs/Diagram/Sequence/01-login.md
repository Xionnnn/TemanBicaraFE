# Sequence Diagram — Login

Activity Diagram acuan: [Activity Diagram - Login.png](<../Activity/Activity Diagram - Login.png>)

**Dasar implementasi yang dianalisis:**
- `src/app/index.tsx`
- `src/auth/api.ts`
- `src/auth/session.ts`
- `TemanBicaraAPI.MobileAPI/Controllers/Auth/AuthController.cs`
- `TemanBicaraAPI/TemanBicaraAPI/RequestHandlers/Auth/LoginHandler.cs`

```mermaid
sequenceDiagram
  actor U as Pengguna
  participant UI as Halaman Masuk
  participant SC as SessionController
  participant SS as SecureStore
  participant H as Hot SQLite
  participant API as Cold API
  participant DB as PostgreSQL

  U->>UI: Buka halaman Masuk
  UI-->>U: Tampilkan formulir jika belum ada sesi aktif
  U->>UI: Isi username dan password lalu tekan Masuk
  alt Isian kosong
    UI-->>U: Tampilkan pesan validasi
  else Isian lengkap dan koneksi tersedia
    UI->>SC: signIn dengan permintaan login
    opt Ada pencabutan credential lama yang tertunda
      SC->>API: Selesaikan antrean POST /auth/logout
    end
    alt Antrean pencabutan gagal diproses
      SC-->>UI: Gagal masuk
      UI-->>U: Tampilkan pesan kesalahan
    else Login dapat diproses
      SC->>API: POST /auth/login
      API->>DB: Cari akun berdasarkan username
      DB-->>API: Data akun, role, versi autentikasi dan hash password
      API->>API: Verifikasi password
      alt Username atau password salah
        API-->>SC: HTTP 401 invalid_login
        SC-->>UI: Teruskan kesalahan
        UI-->>U: Tampilkan pesan kesalahan
      else Password valid
        API->>API: Terbitkan credential
        API-->>SC: HTTP 200 dengan credential dan account
        SC->>H: Buka database akun jika diperlukan
        SC->>SS: Simpan sesi aktif
        alt Sesi lokal siap
          SC-->>UI: Publikasikan signedIn
          UI-->>U: Buka Beranda sesuai role
        else Penyimpanan lokal gagal
          SC-->>UI: Gagal membuka sesi
          UI-->>U: Tampilkan pesan kesalahan
        end
      end
    end
  end
```

Sesi yang sudah tersimpan dipulihkan saat aplikasi dibuka dan dapat membuka Beranda ketika offline. Login baru memerlukan koneksi. Setelah login eksplisit berhasil, FE meminta percobaan sinkronisasi untuk akun aktif.
