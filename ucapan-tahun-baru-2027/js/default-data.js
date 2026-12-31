window.HNY_FALLBACK_IMAGE = "https://placehold.co/400x400/071326/f5d77f?text=Foto+2026";

window.HNY_DEFAULT_DATA = {
  recipient: "Kamu",
  sender: "",
  openingMsg: "Di bawah langit malam yang tenang ini, ada sesuatu yang sudah aku siapkan khusus untuk menyambut tahun baru bersamamu.",
  heroQuote: '"Semoga setiap bintang yang jatuh malam ini membawa doa-doa baikmu menuju kenyataan di tahun yang baru."',
  songTitle: "Midnight Nocturne",
  audioUrl: "",
  surpriseText:
    "Selamat datang di tahun 2027! 🎉\n\nTerima kasih sudah bertahan, bertumbuh, dan terus melangkah sejauh ini. Satu bab telah selesai dengan segala cerita baik maupun pelajarannya—dan kini halaman baru menanti untuk kamu tulis dengan lebih tenang dan bahagia.\n\nSemoga tahun ini dipenuhi tawa yang tulus, langkah yang dimudahkan, dan mimpi-mimpi yang satu per satu menjadi nyata!",
  letterText:
    "Hai kamu,\n\nSebelum malam ini berganti menjadi lembaran baru, aku hanya ingin menyampaikan terima kasih. Terima kasih sudah menjadi dirimu sendiri—dengan segala kebaikan, ketulusan, dan kekuatan yang mungkin tidak selalu kamu sadari.\n\nJika di tahun 2026 ada hari-hari yang terasa berat, semoga di tahun 2027 semesta membalasnya dengan ketenangan yang berlipat ganda. Jaga kesehatanmu dan tetaplah percaya bahwa hal-hal indah sedang dalam perjalanan menujumu.",
  wishes: [
    "Semoga kesehatan, ketenangan batin, dan kebahagiaan selalu menyertai setiap langkahmu.",
    "Semoga segala urusan, rencana, dan doa yang sedang kamu perjuangkan diberi jalan keluar terbaik.",
    "Semoga kamu selalu dikelilingi oleh orang-orang yang tulus dan membawa energi positif."
  ],
  bucketList: [
    { text: "Mengunjungi tempat baru yang sudah lama ingin didatangi", done: false },
    { text: "Lebih konsisten merawat kesehatan fisik & mental", done: false },
    { text: "Belajar satu keahlian baru yang menyenangkan", done: false },
    { text: "Menyisihkan waktu lebih banyak untuk orang tersayang", done: false }
  ],
  reminders: [
    "Kamu tidak harus selalu sempurna untuk layak dicintai dan dihargai.",
    "Istirahat bukan berarti menyerah—itu cara kamu menyiapkan tenaga untuk melangkah lebih jauh.",
    "Hal-hal terbaik sering kali datang saat kamu tetap bersyukur dengan hari ini."
  ],
  memories: [
    { url: "https://placehold.co/400x400/0d1f3c/f5d77f?text=Momen+1", caption: "Awal cerita indah" },
    { url: "https://placehold.co/400x400/071326/fdf8eb?text=Momen+2", caption: "Tawa bersama" },
    { url: "https://placehold.co/400x400/102548/f5d77f?text=Momen+3", caption: "Hari favorit" },
    { url: "https://placehold.co/400x400/040b18/d4af37?text=Momen+4", caption: "Petualangan kecil" }
  ]
};

window.HNY_normalizeData = function normalizeData(raw) {
  const base = JSON.parse(JSON.stringify(window.HNY_DEFAULT_DATA));
  const fallbackImg = window.HNY_FALLBACK_IMAGE;
  if (!raw || typeof raw !== "object") return base;
  return {
    recipient: typeof raw.recipient === "string" && raw.recipient.trim() ? raw.recipient.trim() : base.recipient,
    sender: typeof raw.sender === "string" ? raw.sender.trim() : "",
    openingMsg: typeof raw.openingMsg === "string" ? raw.openingMsg : base.openingMsg,
    heroQuote: typeof raw.heroQuote === "string" ? raw.heroQuote : base.heroQuote,
    songTitle: typeof raw.songTitle === "string" && raw.songTitle.trim() ? raw.songTitle.trim() : base.songTitle,
    audioUrl: typeof raw.audioUrl === "string" ? raw.audioUrl.trim() : "",
    surpriseText: typeof raw.surpriseText === "string" ? raw.surpriseText : base.surpriseText,
    letterText: typeof raw.letterText === "string" ? raw.letterText : base.letterText,
    wishes: Array.isArray(raw.wishes) ? raw.wishes.map(String).filter(s => s.trim()) : base.wishes,
    bucketList: Array.isArray(raw.bucketList)
      ? raw.bucketList
          .map(item =>
            typeof item === "string"
              ? { text: item.trim(), done: false }
              : { text: String((item && item.text) || "").trim(), done: Boolean(item && item.done) }
          )
          .filter(item => item.text)
      : base.bucketList,
    reminders: Array.isArray(raw.reminders) ? raw.reminders.map(String).filter(s => s.trim()) : base.reminders,
    memories: Array.isArray(raw.memories) && raw.memories.length > 0
      ? raw.memories.map(m => ({
          url: String((m && m.url) || fallbackImg),
          caption: String((m && m.caption) || "")
        }))
      : base.memories
  };
};
