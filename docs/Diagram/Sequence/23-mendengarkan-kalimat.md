# Sequence Diagram — Mendengarkan Kalimat melalui Text-to-Speech

Activity Diagram acuan: [Activity Diagram - Mendengarkan kalimat.png](<../Activity/Activity Diagram - Mendengarkan kalimat.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/pecs/PecsCommunicationScreen.tsx`
- `src/speech/useSentenceSpeech.ts`
- `src/speech/PlaybackController.ts`
- `src/activity/ActivityRecorder.ts`

Diagram berikut memetakan aksi pengguna ke komponen FE, penyimpanan Hot SQLite, Cold API/PostgreSQL, dan layanan lokal terkait yang benar-benar digunakan.

```mermaid
sequenceDiagram
  actor U as Siswa
  participant UI as PecsCommunicationScreen
  participant P as PlaybackController
  participant TTS as expo-speech
  participant R as ActivityRecorder
  participant DB as Hot SQLite
  U->>UI: Tekan tombol suara
  alt Strip kosong
    UI-->>U: Tidak memutar dan tidak membuat event
  else Suara Indonesia belum siap
    UI->>P: refresh() daftar voice
    P-->>UI: Tampilkan petunjuk pasang voice/retry
  else Strip berisi
    UI->>P: play(joined labels, onAccepted)
    P->>P: Ambil voice Indonesia, cegah duplicate press
    P-->>UI: onAccepted(snapshot ordered labels/items)
    UI->>R: complete(snapshot) sebelum memanggil engine.speak
    R->>DB: Transaction INSERT message_completed jika signature baru
    DB-->>R: Commit atau nonblocking failure
    R->>UI: Tampilkan error aktivitas bila write gagal
    P->>TTS: Speech.speak(text, callbacks)
    TTS-->>UI: Status starting/speaking/stopped/error
  end
  opt Clear, blur, background, logout
    UI->>P: cancel/stop
    P->>TTS: stop()
  end
  Note over P,DB: Replay dengan signature yang sama hanya memutar audio.<br/>Setelah rangkaian dikosongkan, kalimat yang sama dapat dicatat lagi.
```

**Catatan:** Jalur `alt` menunjukkan validasi, error, atau pembatalan yang tersedia pada implementasi saat ini. Jika sebuah diagram Activity mengasumsikan penyimpanan atau endpoint yang berbeda, diagram ini mengikuti perilaku kode aktual dan menandai batasnya di catatan.
