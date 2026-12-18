# Sequence Diagram — Ganti Password

Activity Diagram acuan: [Activity Diagram - Ganti Password.png](<../Activity/Activity Diagram - Ganti Password.png>)

**Dasar implementasi yang dianalisis:**
- `src/app/forgot-password.tsx`
- `src/app/reset-password.tsx`
- `src/auth/api.ts`
- `TemanBicaraAPI/TemanBicaraAPI/Commons/Authentication/PasswordRecovery.cs`
- `TemanBicaraAPI/TemanBicaraAPI/Commons/Services/VerificationEmail.cs`

```mermaid
sequenceDiagram
  actor U as Pengguna
  participant F as Lupa Password
  participant R as Ganti Password
  participant API as Cold API
  participant DB as PostgreSQL
  participant M as Layanan email

  U->>F: Buka Lupa Password dan masukkan email
  loop Kirim kode atau kirim ulang setelah cooldown
    U->>F: Tekan Kirim Kode atau Kirim Ulang Kode
    alt Format email tidak valid
      F-->>U: Tampilkan pesan validasi
    else Format valid
      F->>API: POST /auth/forgot-password
      API->>DB: Cari akun dan challenge pemulihan
      alt Email tidak terdaftar
        API-->>F: HTTP 404 email_not_found
        F-->>U: Tampilkan pesan kesalahan
      else Cooldown masih berlaku
        API-->>F: HTTP 429 dengan waktu tunggu
        F-->>U: Tampilkan sisa waktu tunggu
      else Permintaan dapat diproses
        API->>DB: Simpan hash OTP baru dengan masa berlaku 10 menit
        DB-->>API: Commit challenge
        API->>M: Kirim OTP ke email akun
        alt Email terkirim
          M-->>API: Pengiriman diterima
          API-->>F: HTTP 202 dengan recovery ticket dan cooldown 60 detik
          F-->>U: Buka modal OTP
        else Pengiriman gagal
          M-->>API: Kesalahan pengiriman
          API-->>F: HTTP 503 dengan challenge dan cooldown
          F-->>U: Tampilkan kesalahan dan opsi kirim ulang setelah cooldown
        end
      end
    end
  end
  opt Challenge tersedia
    alt Tutup modal OTP
      U->>F: Tekan Batal atau Back
      F-->>U: Tutup modal dan kosongkan isian kode
    else Verifikasi OTP
      U->>F: Masukkan kode enam angka dan konfirmasi
      break Kode tidak terdiri dari enam angka
        F-->>U: Tampilkan pesan validasi
      end
      F->>API: POST /auth/verify-password-reset
      API->>DB: Baca challenge dan simpan hasil verifikasi
      alt OTP tidak valid atau kedaluwarsa
        API-->>F: Kesalahan verifikasi
        F-->>U: Tampilkan pesan pada modal
      else OTP valid
        API-->>F: Reset token berlaku 10 menit
        F->>R: Simpan izin reset di memori lalu buka Ganti Password
        U->>R: Isi password baru dan konfirmasi
        alt Izin kedaluwarsa di perangkat
          R-->>U: Tampilkan pesan dan kembali ke Lupa Password setelah dua detik
        else Password baru atau konfirmasi tidak valid
          R-->>U: Tampilkan pesan validasi
        else Formulir valid
          R->>API: POST /auth/reset-password
          API->>DB: Baca challenge dan periksa izin reset
          alt Izin sudah tidak berlaku
            API-->>R: Kesalahan reset_expired
            R-->>U: Tampilkan pesan dan kembali ke Lupa Password setelah dua detik
          else Izin valid
            API->>API: Hash password baru
            API->>DB: Ubah password, naikkan auth_version dan hapus challenge
            DB-->>API: Commit
            API-->>R: HTTP 204
            R-->>U: Tampilkan modal Password Berhasil Diganti
            U->>R: Tekan Kembali ke Masuk
            R-->>U: Buka halaman Masuk
          end
        end
      end
    end
  end
```

FE memeriksa format enam angka sebelum mengirim verifikasi. Pengguna juga bisa kembali ke Masuk dari Lupa Password atau Ganti Password. Kesalahan jaringan atau server ditampilkan pada langkah yang sedang dijalankan.
