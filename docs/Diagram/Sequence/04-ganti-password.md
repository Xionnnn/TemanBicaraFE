# Sequence Diagram — Ganti Password

Activity Diagram acuan: [Activity Diagram - Ganti Password.png](<../Activity/Activity Diagram - Ganti Password.png>)

**Dasar implementasi yang dianalisis:**
- `src/app/forgot-password.tsx`
- `src/app/reset-password.tsx`
- `src/auth/api.ts`
- `TemanBicaraAPI/TemanBicaraAPI/Commons/Authentication/PasswordRecovery.cs`

Diagram berikut memetakan aksi pengguna ke komponen FE, penyimpanan Hot SQLite, Cold API/PostgreSQL, dan layanan lokal terkait yang benar-benar digunakan.

```mermaid
sequenceDiagram
  actor U as Guru/Siswa
  participant F as Forgot Password screen
  participant R as Reset Password screen
  participant API as Cold API
  participant DB as PostgreSQL
  U->>F: Tekan Lupa Password
  F-->>U: Tampilkan form email
  U->>F: Isi email dan Kirim Kode
  F->>API: POST /auth/forgot-password
  API->>DB: Cari akun, buat challenge 10 menit
  API-->>F: Recovery ticket + cooldown / error
  alt Email/kode request gagal
    F-->>U: Tampilkan error atau countdown resend
  else OTP dikirim
    F-->>U: Buka modal OTP
    U->>F: Masukkan 6 angka dan konfirmasi
    F->>API: POST /auth/verify-password-reset
    API->>DB: Validasi hash OTP, expiry, attempts
    alt OTP tidak valid/kedaluwarsa
      API-->>F: Error
      F-->>U: Tampilkan error, tetap di modal
    else OTP valid
      API-->>F: Reset token 10 menit
      F->>R: Navigasi /reset-password
      U->>R: Isi password baru + konfirmasi
      alt Validasi form gagal/izin kedaluwarsa
        R-->>U: Tampilkan error atau kembali ke Forgot Password
      else Valid
        R->>API: POST /auth/reset-password
        API->>DB: Verifikasi token dan update password hash
        DB-->>API: Commit
        API-->>R: 204
        R-->>U: Modal password berhasil, kembali ke Login
      end
    end
  end
```

**Catatan:** Jalur `alt` menunjukkan validasi, error, atau pembatalan yang tersedia pada implementasi saat ini. Jika sebuah diagram Activity mengasumsikan penyimpanan atau endpoint yang berbeda, diagram ini mengikuti perilaku kode aktual dan menandai batasnya di catatan.
