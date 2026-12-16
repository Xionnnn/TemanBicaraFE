# Sequence Diagram — Register

Activity Diagram acuan: [Activity Diagram - Register.png](<../Activity/Activity Diagram - Register.png>)

**Dasar implementasi yang dianalisis:**
- `src/app/register.tsx`
- `src/auth/api.ts`
- `src/auth/session.ts`
- `TemanBicaraAPI/TemanBicaraAPI/RequestHandlers/Auth/RegisterHandler.cs`

Diagram berikut memetakan aksi pengguna ke komponen FE, penyimpanan Hot SQLite, Cold API/PostgreSQL, dan layanan lokal terkait yang benar-benar digunakan.

```mermaid
sequenceDiagram
  actor U as Pengguna
  participant UI as Register screen
  participant FE as AuthProvider/SessionController
  participant API as Cold API
  participant DB as PostgreSQL
  participant S as SecureStore + Hot SQLite
  U->>UI: Tekan Daftar
  UI-->>U: Tampilkan form akun dan role
  U->>UI: Isi username, email, password, konfirmasi, role
  alt Data tidak valid
    UI-->>U: Tampilkan error dan tetap di form
  else Data valid
    UI->>FE: authApi.register(data)
    FE->>API: POST /auth/register
    API->>DB: Validasi unik dan insert user
    DB-->>API: User tersimpan atau konflik
    API-->>FE: 201 credential + account / error
    alt Berhasil
      FE->>S: Buka DB akun dan persist active session
      FE-->>UI: Tampilkan modal pendaftaran berhasil
      U->>UI: Tekan konfirmasi
      UI-->>U: Arahkan ke Home sesuai role
    else Gagal
      FE-->>UI: ApiError
      UI-->>U: Tampilkan teks error
    end
  end
  Note over U,DB: Registrasi saat ini tidak menunggu verifikasi email.
```

**Catatan:** Jalur `alt` menunjukkan validasi, error, atau pembatalan yang tersedia pada implementasi saat ini. Jika sebuah diagram Activity mengasumsikan penyimpanan atau endpoint yang berbeda, diagram ini mengikuti perilaku kode aktual dan menandai batasnya di catatan.
