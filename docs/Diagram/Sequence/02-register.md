# Sequence Diagram — Register

Activity Diagram acuan: [Activity Diagram - Register.png](<../Activity/Activity Diagram - Register.png>)

**Dasar implementasi yang dianalisis:**
- `src/app/register.tsx`
- `src/auth/api.ts`
- `src/auth/session.ts`
- `TemanBicaraAPI/TemanBicaraAPI/RequestHandlers/Auth/RegisterHandler.cs`

```mermaid
sequenceDiagram
  actor U as Pengguna
  participant UI as Halaman Daftar
  participant API as Cold API
  participant DB as PostgreSQL
  participant SC as SessionController
  participant H as Hot SQLite
  participant SS as SecureStore

  U->>UI: Isi role, username, email, password dan konfirmasi
  U->>UI: Tekan Daftar
  alt Formulir tidak valid
    UI-->>U: Tampilkan pesan validasi
  else Formulir valid
    UI->>API: POST /auth/register
    API->>DB: Cari ID role
    DB-->>API: ID role
    API->>API: Hash password
    API->>DB: Simpan akun
    alt Username atau email sudah dipakai
      DB-->>API: Benturan data unik
      API-->>UI: HTTP 409 account_exists
      UI-->>U: Tampilkan pesan kesalahan
    else Akun dibuat
      DB-->>API: Akun tersimpan
      API->>API: Terbitkan credential
      API-->>UI: HTTP 201 dengan credential dan account
      UI-->>U: Tampilkan modal pendaftaran berhasil
      U->>UI: Konfirmasi hasil
      UI->>SC: signIn dengan sesi dari respons registrasi
      SC->>H: Buka database akun jika diperlukan
      SC->>SS: Simpan sesi aktif
      alt Sesi lokal siap
        SC-->>UI: Publikasikan signedIn
        UI-->>U: Buka Beranda sesuai role
      else Sesi lokal gagal dibuka
        SC-->>UI: Laporkan kegagalan penyimpanan
        UI-->>U: Akun sudah dibuat. Tampilkan pesan untuk mencoba lagi
      end
    else Registrasi gagal karena sebab lain
      API-->>UI: Kesalahan API atau koneksi
      UI-->>U: Tampilkan pesan kesalahan
    end
  end
```

Registrasi normal langsung membuat akun tanpa OTP. Konfirmasi mengaktifkan sesi pada perangkat dan meminta percobaan sinkronisasi. Jika antrean pencabutan credential lama ada, SessionController memprosesnya sebelum mengaktifkan sesi tersebut.
