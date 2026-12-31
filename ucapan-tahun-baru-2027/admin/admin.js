(() => {
  const ADMIN_CONFIG = {
    pin: "2027", // <-- Ubah PIN rahasia kamu di sini
    sessionKey: "hny_2027_studio_session_v1",
    attemptsKey: "hny_2027_studio_attempts_v1",
    lockUntilKey: "hny_2027_studio_lock_v1",
    giftsStorageKey: "hny_2027_multi_gifts_v1",
    settingsStorageKey: "hny_2027_studio_settings_v1",
    maxAttempts: 5,
    lockoutMs: 30000
  };

  let isAuthenticated = sessionStorage.getItem(ADMIN_CONFIG.sessionKey) === "true";
  let gifts = [];
  let settings = { baseUrl: "" };
  let activeGiftId = null;
  let draftMemories = [];
  let isDirty = false;
  let previewPayload = null;
  let toastTimer = null;

  function createSampleGifts() {
    return [
      {
        id: "g_contoh_dinda",
        slug: "contoh-dinda",
        label: "Contoh: Dinda (Teman)",
        updatedAt: Date.now() - 3600000,
        data: {
          recipient: "Dinda",
          sender: "Sahabatmu",
          openingMsg: "Terima kasih sudah jadi teman cerita terbaik sepanjang 2026. Ada kejutan kecil khusus buat kamu di sini.",
          heroQuote: '"Semoga tahun 2027 membawa lebih banyak tawa, perjalanan seru, dan ketenangan buat setiap langkahmu, Dinda."',
          songTitle: "Midnight Nocturne",
          audioUrl: "",
          surpriseText: "Happy New Year 2027, Dinda! 🎉\n\nTerima kasih selalu ada saat suka maupun duka di 2026. Semoga semua target dan impian yang kamu tulis tahun lalu mulai terwujud satu per satu di tahun ini!",
          letterText: "Hai Dinda,\n\nTahun 2026 mungkin penuh naik-turun, tapi kamu berhasil melewatinya dengan luar biasa. Jangan lupa tetap jaga kesehatan dan luangkan waktu buat dirimu sendiri.\n\nKalau kapan-kapan butuh teman ngopi atau cerita, pintu selalu terbuka!",
          wishes: [
            "Semoga kesehatan dan rezeki yang lancar selalu mengiringimu sepanjang 2027.",
            "Semoga semua rencana studi, karier, dan perjalananmu diberi kemudahan.",
            "Semoga kamu selalu dikelilingi orang-orang yang tulus menyayangimu."
          ],
          bucketList: [
            { text: "Ngopi santai sambil lihat sunset bareng", done: false },
            { text: "Road trip minimal sekali di tahun 2027", done: false },
            { text: "Nonton konser atau festival bareng", done: false }
          ],
          reminders: [
            "Kamu sudah melangkah jauh, jangan terlalu keras sama diri sendiri.",
            "Setiap hari baik layak dirayakan meski sederhana."
          ],
          memories: [
            { url: "https://placehold.co/400x400/0d1f3c/f5d77f?text=Dinda+1", caption: "Ngopi sore" },
            { url: "https://placehold.co/400x400/071326/fdf8eb?text=Dinda+2", caption: "Tawa tanpa henti" }
          ]
        }
      },
      {
        id: "g_contoh_budi",
        slug: "contoh-budi",
        label: "Contoh: Budi (Rekan Tim)",
        updatedAt: Date.now() - 1800000,
        data: {
          recipient: "Budi",
          sender: "Rekan Tim",
          openingMsg: "Satu tahun penuh kerja keras telah selesai. Saatnya merayakan awal baru dengan energi yang lebih segar!",
          heroQuote: '"Tahun baru, tantangan baru, kemenangan baru. Tetap solid dan sehat selalu di 2027, Budi!"',
          songTitle: "Starlight Horizon",
          audioUrl: "",
          surpriseText: "Selamat Tahun Baru 2027, Budi! 🎆\n\nApresiasi setinggi-tingginya buat kerja keras dan dedikasimu selama 2026. Semoga 2027 jadi tahun penuh terobosan, karier makin mantap, dan waktu santai makin cukup!",
          letterText: "Halo Budi,\n\nTerima kasih sudah jadi partner diskusi dan eksekusi yang bisa diandalkan sepanjang tahun kemarin. Semoga semua proyek besar yang kita rencanakan di 2027 berjalan mulus.",
          wishes: [
            "Semoga karier dan bisnis di tahun 2027 makin melesat.",
            "Semoga kesehatan fisik selalu prima biar bisa ngejar semua target.",
            "Semoga keluarga di rumah selalu diberkahi kebahagiaan."
          ],
          bucketList: [
            { text: "Makan bareng tim awal tahun", done: false },
            { text: "Selesaikan proyek besar sebelum pertengahan 2027", done: false },
            { text: "Rutin olahraga minimal 3x seminggu", done: false }
          ],
          reminders: [
            "Kualitas istirahat sama pentingnya dengan kualitas kerja.",
            "Konsistensi kecil setiap hari mengalahkan semangat sesaat."
          ],
          memories: [
            { url: "https://placehold.co/400x400/102548/f5d77f?text=Budi+1", caption: "Deadline terselesaikan" },
            { url: "https://placehold.co/400x400/040b18/d4af37?text=Budi+2", caption: "Makan bareng tim" }
          ]
        }
      }
    ];
  }

  function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.style.opacity = "1";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.style.opacity = "0"), 2800);
  }

  function sanitizeSlug(raw) {
    return String(raw || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9_-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48);
  }

  function randomCode(len = 4) {
    const chars = "abcdefghijkmnpqrstuvwxyz23456789";
    let out = "";
    const arr = new Uint8Array(len);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(arr);
      for (let i = 0; i < len; i++) out += chars[arr[i] % chars.length];
    } else {
      for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  }

  function ensureUniqueSlug(desired, excludeId = null) {
    const base = sanitizeSlug(desired) || `ucapan-${randomCode(4)}`;
    let candidate = base;
    let counter = 2;
    while (gifts.some(g => g.id !== excludeId && g.slug.toLowerCase() === candidate.toLowerCase())) {
      candidate = `${base}-${counter}`;
      counter++;
    }
    return candidate;
  }

  function getViewerBaseUrl() {
    if (settings.baseUrl && settings.baseUrl.trim()) {
      return settings.baseUrl.trim().replace(/\/+$/, "");
    }
    const loc = window.location.href.split("#")[0].split("?")[0];
    return loc.replace(/\/admin(\/index\.html)?\/?$/i, "").replace(/\/+$/, "");
  }

  function getDeployUrl(slug) {
    return `${getViewerBaseUrl()}/?to=${encodeURIComponent(slug)}`;
  }

  function getActiveGift() {
    return gifts.find(g => g.id === activeGiftId) || null;
  }

  function loadStorage() {
    try {
      const sRaw = localStorage.getItem(ADMIN_CONFIG.settingsStorageKey);
      if (sRaw) settings = { baseUrl: "", ...JSON.parse(sRaw) };
    } catch (e) {}

    try {
      const gRaw = localStorage.getItem(ADMIN_CONFIG.giftsStorageKey);
      if (gRaw) {
        const parsed = JSON.parse(gRaw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          gifts = parsed.map(item => ({
            id: item.id || `g_${randomCode(6)}`,
            slug: sanitizeSlug(item.slug || item.data?.recipient || "ucapan") || `ucapan-${randomCode(4)}`,
            label: item.label || item.data?.recipient || "Ucapan Baru",
            updatedAt: item.updatedAt || Date.now(),
            data: window.HNY_normalizeData(item.data)
          }));
          return;
        }
      }
    } catch (e) {}
    gifts = createSampleGifts();
    saveStorage();
  }

  function saveStorage() {
    try {
      localStorage.setItem(ADMIN_CONFIG.giftsStorageKey, JSON.stringify(gifts));
      localStorage.setItem(ADMIN_CONFIG.settingsStorageKey, JSON.stringify(settings));
      return true;
    } catch (e) {
      showToast("Penyimpanan browser penuh! Hapus beberapa foto atau backup JSON.");
      return false;
    }
  }

  function setDirty(flag) {
    isDirty = flag;
    const badge = document.getElementById("dirty-badge");
    if (badge) badge.classList.toggle("hidden", !flag);
  }

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (e) {}
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  // LOGIN
  function getLockRemainingMs() {
    const lockUntil = Number(localStorage.getItem(ADMIN_CONFIG.lockUntilKey) || 0);
    return Math.max(0, lockUntil - Date.now());
  }

  function updateGitHubSyncUI() {
    const ready = Boolean(window.HNY_GitHubSync && window.HNY_GitHubSync.isReady());
    const pill = document.getElementById("btn-gh-status-pill");
    const dot = document.getElementById("gh-status-dot");
    const text = document.getElementById("gh-status-text");
    const pubAllBtn = document.getElementById("btn-publish-all");
    const hintEl = document.getElementById("hint-publish-mode");

    if (pill && dot && text) {
      if (ready) {
        const cfg = window.HNY_GitHubSync.getConfig();
        pill.className = "px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/50 text-emerald-200 text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer transition-all";
        dot.className = "w-2 h-2 rounded-full bg-emerald-400 animate-pulse";
        text.textContent = `Auto-Publish: ${cfg.repo}`;
      } else {
        pill.className = "px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-300/35 text-amber-200 text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer transition-all";
        dot.className = "w-2 h-2 rounded-full bg-amber-400";
        text.textContent = "Setup Auto-Publish";
      }
    }
    if (pubAllBtn) {
      pubAllBtn.classList.toggle("hidden", !ready);
    }
    if (hintEl) {
      const slugNow = sanitizeSlug(document.getElementById("inp-slug")?.value || "") || "slug";
      if (ready) {
        hintEl.innerHTML = `Auto-Publish GitHub aktif: saat upload foto &amp; klik <b>Simpan Perubahan</b>, file <code id="hint-json-filename" class="text-emerald-300">data/gifts/${slugNow}.json</code> &amp; foto otomatis terkirim ke web tanpa deploy manual!`;
      } else {
        hintEl.innerHTML = `Simpan file <code id="hint-json-filename" class="text-amber-200">data/gifts/${slugNow}.json</code> ke folder deploy, atau klik <span class="text-emerald-300 font-semibold">Setup Auto-Publish</span> di kanan atas agar foto &amp; link otomatis tayang tanpa deploy manual.`;
      }
    }
  }

  function showApp() {
    document.getElementById("login-screen").classList.add("hidden");
    document.getElementById("app-shell").classList.remove("hidden");
    loadStorage();
    activeGiftId = gifts[0] ? gifts[0].id : null;
    renderGiftsList();
    loadActiveGiftIntoForm();
    updateGitHubSyncUI();
  }

  function handleLoginSubmit(e) {
    e.preventDefault();
    const err = document.getElementById("login-error");
    const card = document.getElementById("login-card");
    const input = document.getElementById("pin-input");

    const rem = getLockRemainingMs();
    if (rem > 0) {
      err.textContent = `Terkunci sementara. Coba lagi ${Math.ceil(rem / 1000)} detik.`;
      return;
    }

    if (input.value === ADMIN_CONFIG.pin) {
      localStorage.removeItem(ADMIN_CONFIG.attemptsKey);
      localStorage.removeItem(ADMIN_CONFIG.lockUntilKey);
      sessionStorage.setItem(ADMIN_CONFIG.sessionKey, "true");
      isAuthenticated = true;
      showApp();
      showToast("Selamat datang di Admin Studio ✨");
    } else {
      const attempts = Number(localStorage.getItem(ADMIN_CONFIG.attemptsKey) || 0) + 1;
      card.classList.remove("shake-error");
      void card.offsetWidth;
      card.classList.add("shake-error");
      input.value = "";
      if (attempts >= ADMIN_CONFIG.maxAttempts) {
        localStorage.setItem(ADMIN_CONFIG.lockUntilKey, String(Date.now() + ADMIN_CONFIG.lockoutMs));
        localStorage.setItem(ADMIN_CONFIG.attemptsKey, "0");
        err.textContent = "Salah PIN 5x. Dikunci 30 detik.";
      } else {
        localStorage.setItem(ADMIN_CONFIG.attemptsKey, String(attempts));
        err.textContent = `PIN salah (${attempts}/${ADMIN_CONFIG.maxAttempts}).`;
      }
    }
  }

  function logout() {
    sessionStorage.removeItem(ADMIN_CONFIG.sessionKey);
    isAuthenticated = false;
    document.getElementById("app-shell").classList.add("hidden");
    document.getElementById("login-screen").classList.remove("hidden");
    document.getElementById("pin-input").value = "";
    document.getElementById("login-error").textContent = "";
  }

  // SIDEBAR
  function renderGiftsList() {
    const query = (document.getElementById("inp-search-gifts").value || "").toLowerCase().trim();
    const listEl = document.getElementById("gifts-list");
    listEl.innerHTML = "";

    const filtered = gifts.filter(g => {
      if (!query) return true;
      return (
        (g.label || "").toLowerCase().includes(query) ||
        (g.slug || "").toLowerCase().includes(query) ||
        (g.data?.recipient || "").toLowerCase().includes(query)
      );
    });

    document.getElementById("gifts-count-label").textContent = `${gifts.length} penerima tersimpan`;

    filtered.forEach(g => {
      const card = document.createElement("div");
      card.className = `gift-item-card rounded-2xl p-3 cursor-pointer ${g.id === activeGiftId ? "active" : ""}`;
      card.addEventListener("click", () => {
        if (g.id === activeGiftId) return;
        if (isDirty && !confirm("Perubahan di link ini belum disimpan. Pindah tanpa menyimpan?")) return;
        activeGiftId = g.id;
        renderGiftsList();
        loadActiveGiftIntoForm();
      });

      const title = document.createElement("p");
      title.className = "text-xs font-semibold text-amber-100 truncate";
      title.textContent = g.label || g.data.recipient;

      const slugRow = document.createElement("p");
      slugRow.className = "text-[10px] font-mono text-emerald-300/90 truncate mt-0.5";
      slugRow.textContent = `?to=${g.slug}`;

      const metaRow = document.createElement("div");
      metaRow.className = "flex items-center justify-between text-[10px] text-slate-400 mt-1.5";
      const rec = document.createElement("span");
      rec.textContent = `Untuk: ${g.data.recipient}`;
      const photos = document.createElement("span");
      photos.textContent = `${g.data.memories.length} foto`;
      metaRow.appendChild(rec);
      metaRow.appendChild(photos);

      card.appendChild(title);
      card.appendChild(slugRow);
      card.appendChild(metaRow);
      listEl.appendChild(card);
    });
  }

  // EDITOR
  function loadActiveGiftIntoForm() {
    const gift = getActiveGift();
    const emptyEl = document.getElementById("editor-empty");
    const wrapEl = document.getElementById("editor-wrap");

    if (!gift) {
      emptyEl.classList.remove("hidden");
      wrapEl.classList.add("hidden");
      return;
    }

    emptyEl.classList.add("hidden");
    wrapEl.classList.remove("hidden");

    document.getElementById("active-gift-heading").textContent = gift.label || `Untuk ${gift.data.recipient}`;
    document.getElementById("inp-label").value = gift.label || "";
    document.getElementById("inp-slug").value = gift.slug;
    document.getElementById("inp-recipient").value = gift.data.recipient;
    document.getElementById("inp-sender").value = gift.data.sender || "";
    document.getElementById("inp-opening-msg").value = gift.data.openingMsg;
    document.getElementById("inp-hero-quote").value = gift.data.heroQuote;
    document.getElementById("inp-song-title").value = gift.data.songTitle;
    document.getElementById("inp-audio-url").value = gift.data.audioUrl || "";
    document.getElementById("inp-surprise").value = gift.data.surpriseText;
    document.getElementById("inp-letter").value = gift.data.letterText;
    document.getElementById("inp-wishes").value = gift.data.wishes.join("\n");
    document.getElementById("inp-bucket").value = gift.data.bucketList.map(b => b.text).join("\n");
    document.getElementById("inp-reminders").value = gift.data.reminders.join("\n");

    draftMemories = JSON.parse(JSON.stringify(gift.data.memories));
    renderPhotoEditor();
    updateUrlPreviewFields();
    setDirty(false);
  }

  function collectFormDraft() {
    const rawSlug = sanitizeSlug(document.getElementById("inp-slug").value);
    const recipient = document.getElementById("inp-recipient").value.trim() || "Kamu";
    const oldGift = getActiveGift();
    const oldBucket = oldGift ? oldGift.data.bucketList : [];

    return {
      label: document.getElementById("inp-label").value.trim() || `Untuk ${recipient}`,
      slug: rawSlug,
      data: window.HNY_normalizeData({
        recipient,
        sender: document.getElementById("inp-sender").value.trim(),
        openingMsg: document.getElementById("inp-opening-msg").value,
        heroQuote: document.getElementById("inp-hero-quote").value,
        songTitle: document.getElementById("inp-song-title").value.trim() || "Midnight Nocturne",
        audioUrl: document.getElementById("inp-audio-url").value.trim(),
        surpriseText: document.getElementById("inp-surprise").value,
        letterText: document.getElementById("inp-letter").value,
        wishes: document.getElementById("inp-wishes").value.split("\n").map(s => s.trim()).filter(Boolean),
        bucketList: document.getElementById("inp-bucket").value
          .split("\n").map(s => s.trim()).filter(Boolean)
          .map(txt => {
            const match = oldBucket.find(b => b.text === txt);
            return { text: txt, done: match ? match.done : false };
          }),
        reminders: document.getElementById("inp-reminders").value.split("\n").map(s => s.trim()).filter(Boolean),
        memories: draftMemories.length > 0 ? draftMemories : JSON.parse(JSON.stringify(window.HNY_DEFAULT_DATA.memories))
      })
    };
  }

  function updateUrlPreviewFields() {
    const raw = sanitizeSlug(document.getElementById("inp-slug").value);
    const warn = document.getElementById("slug-warning");
    const dup = gifts.some(g => g.id !== activeGiftId && g.slug.toLowerCase() === raw.toLowerCase());

    if (!raw) {
      warn.textContent = "Slug tidak boleh kosong (huruf kecil, angka, tanda - atau _).";
      warn.classList.remove("hidden");
    } else if (dup) {
      warn.textContent = `Slug "${raw}" sudah dipakai penerima lain! Gunakan nama berbeda.`;
      warn.classList.remove("hidden");
    } else {
      warn.classList.add("hidden");
    }

    const displaySlug = raw || "slug";
    document.getElementById("out-deploy-url").value = getDeployUrl(displaySlug);
    document.getElementById("hint-json-filename").textContent = `data/gifts/${displaySlug}.json`;
  }

  function saveActiveGift() {
    const gift = getActiveGift();
    if (!gift) return false;
    const draft = collectFormDraft();
    if (!draft.slug) {
      showToast("Slug link tidak boleh kosong!");
      return false;
    }
    const dup = gifts.some(g => g.id !== gift.id && g.slug.toLowerCase() === draft.slug.toLowerCase());
    if (dup) {
      showToast(`Slug "${draft.slug}" sudah dipakai! Klik tombol Acak.`);
      return false;
    }

    gift.label = draft.label;
    gift.slug = draft.slug;
    gift.data = draft.data;
    gift.updatedAt = Date.now();

    if (saveStorage()) {
      setDirty(false);
      document.getElementById("active-gift-heading").textContent = gift.label;
      document.getElementById("inp-slug").value = gift.slug;
      renderGiftsList();
      updateUrlPreviewFields();

      if (window.HNY_GitHubSync && window.HNY_GitHubSync.isReady()) {
        showToast("Menyimpan & mem-publish otomatis ke web...");
        const targetGiftId = gift.id;
        const targetSlug = gift.slug;
        window.HNY_GitHubSync.publishGiftJson(targetSlug, gift.data, msg => showToast(msg))
          .then(res => {
            if (res && res.updatedData) {
              const found = gifts.find(g => g.id === targetGiftId);
              if (found) {
                found.data = res.updatedData;
                saveStorage();
                if (activeGiftId === targetGiftId && !isDirty) {
                  draftMemories = JSON.parse(JSON.stringify(found.data.memories));
                  renderPhotoEditor();
                }
              }
            }
            const imgInfo = res && res.uploadedImages > 0 ? ` (+${res.uploadedImages} foto)` : "";
            showToast(`Link ?to=${targetSlug} otomatis tayang di web${imgInfo}! 🚀`);
          })
          .catch(err => {
            showToast("Tersimpan lokal, gagal publish GitHub: " + (err.message || err));
          });
      } else {
        showToast(`Tersimpan lokal! Link unik: ?to=${gift.slug} ✨`);
      }
      return true;
    }
    return false;
  }

  function createNewGift() {
    if (isDirty && !confirm("Perubahan di link saat ini belum disimpan. Tetap buat link baru?")) return;
    const code = randomCode(4);
    const id = `g_${Date.now()}_${code}`;
    const slug = ensureUniqueSlug(`teman-${code}`);
    gifts.unshift({
      id,
      slug,
      label: `Penerima Baru (${code})`,
      updatedAt: Date.now(),
      data: window.HNY_normalizeData(null)
    });
    activeGiftId = id;
    saveStorage();
    renderGiftsList();
    loadActiveGiftIntoForm();
    showToast("Link baru dibuat! Silakan isi nama & pesan.");
  }

  function duplicateActiveGift() {
    const gift = getActiveGift();
    if (!gift) return;
    const code = randomCode(4);
    const copy = {
      id: `g_${Date.now()}_${code}`,
      slug: ensureUniqueSlug(`${gift.slug}-${code}`),
      label: `${gift.label} (Salinan)`,
      updatedAt: Date.now(),
      data: JSON.parse(JSON.stringify(gift.data))
    };
    gifts.unshift(copy);
    activeGiftId = copy.id;
    saveStorage();
    renderGiftsList();
    loadActiveGiftIntoForm();
    showToast("Ucapan berhasil diduplikat dengan link berbeda!");
  }

  function deleteActiveGift() {
    const gift = getActiveGift();
    if (!gift) return;
    if (!confirm(`Hapus link "${gift.label}" (?to=${gift.slug})?`)) return;
    const deletedSlug = gift.slug;
    gifts = gifts.filter(g => g.id !== gift.id);
    activeGiftId = gifts[0] ? gifts[0].id : null;
    saveStorage();
    renderGiftsList();
    loadActiveGiftIntoForm();
    if (window.HNY_GitHubSync && window.HNY_GitHubSync.isReady()) {
      showToast(`Link dihapus. Menghapus ${deletedSlug}.json dari GitHub...`);
      window.HNY_GitHubSync.deleteGiftJson(deletedSlug)
        .then(() => showToast(`Link ?to=${deletedSlug} dihapus dari web ✓`))
        .catch(() => showToast("Link dihapus dari daftar lokal"));
    } else {
      showToast("Link dihapus");
    }
  }

  // FOTO
  function compressImageToDataUrl(file, maxSize = 900, quality = 0.80) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = ev => {
        const img = new Image();
        img.onerror = () => resolve(ev.target.result);
        img.onload = () => {
          let { width, height } = img;
          if (width > maxSize || height > maxSize) {
            if (width > height) {
              height = Math.round((height * maxSize) / width);
              width = maxSize;
            } else {
              width = Math.round((width * maxSize) / height);
              height = maxSize;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          canvas.getContext("2d").drawImage(img, 0, 0, width, height);
          try {
            resolve(canvas.toDataURL("image/jpeg", quality));
          } catch (e) {
            resolve(ev.target.result);
          }
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function renderPhotoEditor() {
    const container = document.getElementById("edit-photos-container");
    container.innerHTML = "";
    draftMemories.forEach((m, idx) => {
      const box = document.createElement("div");
      box.className = "p-3 rounded-2xl bg-slate-950/75 border border-slate-700/70 space-y-2 text-xs";

      const top = document.createElement("div");
      top.className = "flex items-center justify-between gap-2";

      const lbl = document.createElement("span");
      lbl.className = "text-amber-200 font-semibold";
      lbl.textContent = `Foto ${idx + 1}`;

      const btns = document.createElement("div");
      btns.className = "flex items-center gap-1.5";

      const upLbl = document.createElement("label");
      upLbl.className = "px-2.5 py-1 rounded-full bg-amber-400/20 hover:bg-amber-400/30 text-amber-200 text-[10px] cursor-pointer";
      upLbl.textContent = "Upload";
      const fileInp = document.createElement("input");
      fileInp.type = "file";
      fileInp.accept = "image/*";
      fileInp.className = "hidden";
      upLbl.appendChild(fileInp);
      btns.appendChild(upLbl);

      if (draftMemories.length > 1) {
        const del = document.createElement("button");
        del.type = "button";
        del.className = "px-2 py-1 rounded-full bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-[10px] cursor-pointer";
        del.textContent = "Hapus";
        del.addEventListener("click", () => {
          draftMemories.splice(idx, 1);
          setDirty(true);
          renderPhotoEditor();
        });
        btns.appendChild(del);
      }

      top.appendChild(lbl);
      top.appendChild(btns);

      const previewRow = document.createElement("div");
      previewRow.className = "flex items-center gap-2.5";

      const thumb = document.createElement("img");
      thumb.src = m.url || window.HNY_FALLBACK_IMAGE;
      thumb.alt = m.caption || `Foto ${idx + 1}`;
      thumb.className = "w-14 h-14 rounded-xl object-cover bg-slate-900 border border-slate-700 shrink-0";
      thumb.addEventListener("error", () => { thumb.src = window.HNY_FALLBACK_IMAGE; });

      const inputsCol = document.createElement("div");
      inputsCol.className = "flex-1 min-w-0 space-y-1.5";

      const urlInp = document.createElement("input");
      urlInp.type = "text";
      urlInp.value = m.url || "";
      urlInp.placeholder = "URL foto atau upload dari perangkat";
      urlInp.className = "field-input text-[11px]";

      const capInp = document.createElement("input");
      capInp.type = "text";
      capInp.value = m.caption || "";
      capInp.placeholder = "Keterangan foto";
      capInp.className = "field-input text-[11px]";

      const uploadNote = document.createElement("p");
      uploadNote.className = "text-[10px] text-slate-400 truncate";
      if ((m.url || "").includes("raw.githubusercontent.com") || (m.url || "").startsWith("./assets/images/uploads/")) {
        uploadNote.className = "text-[10px] text-emerald-300 truncate";
        uploadNote.textContent = "✓ Foto sudah ter-upload ke web";
      } else if ((m.url || "").startsWith("data:image/")) {
        uploadNote.textContent = "Foto lokal (akan otomatis ter-upload saat Simpan jika Auto-Publish aktif)";
      }

      urlInp.addEventListener("input", () => {
        draftMemories[idx].url = urlInp.value;
        thumb.src = urlInp.value || window.HNY_FALLBACK_IMAGE;
        setDirty(true);
      });
      capInp.addEventListener("input", () => {
        draftMemories[idx].caption = capInp.value;
        setDirty(true);
      });
      fileInp.addEventListener("change", async e => {
        const file = e.target.files[0];
        if (!file) return;
        try {
          const compressed = await compressImageToDataUrl(file);
          thumb.src = compressed;
          let finalUrl = compressed;

          if (window.HNY_GitHubSync && window.HNY_GitHubSync.isReady()) {
            uploadNote.className = "text-[10px] text-amber-300 truncate";
            uploadNote.textContent = "⏳ Mengupload foto ke web...";
            showToast(`Mengupload Foto ${idx + 1} ke GitHub...`);
            const slugNow = sanitizeSlug(document.getElementById("inp-slug").value) || "ucapan";
            finalUrl = await window.HNY_GitHubSync.uploadImageDataUrl(compressed, slugNow, idx);
            uploadNote.className = "text-[10px] text-emerald-300 truncate";
            uploadNote.textContent = "✓ Foto otomatis ter-upload ke web!";
            showToast(`Foto ${idx + 1} otomatis ter-upload! Klik Simpan Perubahan. ✨`);
          } else {
            uploadNote.className = "text-[10px] text-slate-400 truncate";
            uploadNote.textContent = "Terkompres lokal (aktifkan Auto-Publish di ⚙ untuk upload otomatis)";
            showToast(`Foto ${idx + 1} dikompres! Klik Simpan Perubahan.`);
          }

          urlInp.value = finalUrl;
          draftMemories[idx].url = finalUrl;
          setDirty(true);
        } catch (err) {
          uploadNote.className = "text-[10px] text-rose-300 truncate";
          uploadNote.textContent = "Gagal upload: " + (err.message || err);
          showToast("Gagal upload foto: " + (err.message || err));
        } finally {
          e.target.value = "";
        }
      });

      inputsCol.appendChild(urlInp);
      inputsCol.appendChild(capInp);
      previewRow.appendChild(thumb);
      previewRow.appendChild(inputsCol);

      box.appendChild(top);
      box.appendChild(previewRow);
      if (uploadNote.textContent) box.appendChild(uploadNote);
      else box.appendChild(uploadNote);
      container.appendChild(box);
    });
  }

  // LINK INSTAN (#gz= / #data=)
  function bytesToBase64Url(bytes) {
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  async function buildInstantUrl(dataObj) {
    const jsonStr = JSON.stringify(dataObj);
    const base = getViewerBaseUrl();
    if (typeof CompressionStream === "function") {
      try {
        const cs = new CompressionStream("gzip");
        const writer = cs.writable.getWriter();
        writer.write(new TextEncoder().encode(jsonStr));
        writer.close();
        const buf = await new Response(cs.readable).arrayBuffer();
        const b64 = bytesToBase64Url(new Uint8Array(buf));
        return { url: `${base}/#gz=${b64}`, length: b64.length };
      } catch (e) {}
    }
    const rawBytes = new TextEncoder().encode(jsonStr);
    const b64 = bytesToBase64Url(rawBytes);
    return { url: `${base}/#data=${b64}`, length: b64.length };
  }

  async function handleCopyInstantUrl() {
    const draft = collectFormDraft();
    const { url, length } = await buildInstantUrl(draft.data);
    const hasBase64 = draft.data.memories.some(m => (m.url || "").startsWith("data:image/"));
    if (hasBase64 && length > 8000) {
      alert(
        "Link Instan ini terlalu panjang karena berisi foto upload langsung dari perangkat.\n\nSolusi terbaik untuk foto upload:\n1. Klik 'Download JSON' dan taruh di data/gifts/" +
          (draft.slug || "slug") +
          ".json lalu deploy, atau\n2. Klik 'Download HTML' untuk kirim 1 file mandiri!"
      );
      return;
    }
    const ok = await copyText(url);
    showToast(ok ? "Link Instan (#gz) berhasil disalin! ⚡" : "Gagal menyalin link");
  }

  async function handleCopyWaMessage() {
    const draft = collectFormDraft();
    if (!draft.slug) {
      showToast("Isi kode link unik (slug) dulu!");
      return;
    }
    const link = getDeployUrl(draft.slug);
    const msg =
      `Hai ${draft.data.recipient}! ✨\n` +
      `Aku sudah siapkan hadiah kecil khusus buat kamu untuk menyambut Tahun Baru 2027.\n\n` +
      `Buka link ini ya:\n${link}\n\n` +
      `Semoga suka! 🎆`;
    const ok = await copyText(msg);
    showToast(ok ? "Pesan WhatsApp + link unik disalin! 💬" : "Gagal menyalin pesan");
  }

  function handleDownloadSingleJson() {
    const draft = collectFormDraft();
    if (!draft.slug) {
      showToast("Slug link tidak boleh kosong!");
      return;
    }
    const blob = new Blob([JSON.stringify(draft.data, null, 2)], { type: "application/json;charset=utf-8" });
    downloadBlob(blob, `${draft.slug}.json`);
    showToast(`${draft.slug}.json diunduh! Taruh di data/gifts/`);
  }

  // Pure-JS STORE ZIP Builder (tanpa library eksternal)
  const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let j = 0; j < 8; j++) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[i] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function buildZipBytes(files) {
    const encoder = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    files.forEach(file => {
      const nameBytes = encoder.encode(file.name);
      const dataBytes = encoder.encode(file.content);
      const crc = crc32(dataBytes);
      const size = dataBytes.length;

      const localHeader = new DataView(new ArrayBuffer(30 + nameBytes.length));
      localHeader.setUint32(0, 0x04034b50, true);
      localHeader.setUint16(4, 20, true);
      localHeader.setUint16(6, 0x0800, true);
      localHeader.setUint16(8, 0, true);
      localHeader.setUint16(10, 0, true);
      localHeader.setUint16(12, 0x5e21, true); // 2027-01-01
      localHeader.setUint32(14, crc, true);
      localHeader.setUint32(18, size, true);
      localHeader.setUint32(22, size, true);
      localHeader.setUint16(26, nameBytes.length, true);
      localHeader.setUint16(28, 0, true);
      new Uint8Array(localHeader.buffer, 30).set(nameBytes);

      localParts.push(new Uint8Array(localHeader.buffer), dataBytes);

      const centralHeader = new DataView(new ArrayBuffer(46 + nameBytes.length));
      centralHeader.setUint32(0, 0x02014b50, true);
      centralHeader.setUint16(4, 20, true);
      centralHeader.setUint16(6, 20, true);
      centralHeader.setUint16(8, 0x0800, true);
      centralHeader.setUint16(10, 0, true);
      centralHeader.setUint16(12, 0, true);
      centralHeader.setUint16(14, 0x5e21, true);
      centralHeader.setUint32(16, crc, true);
      centralHeader.setUint32(20, size, true);
      centralHeader.setUint32(24, size, true);
      centralHeader.setUint16(28, nameBytes.length, true);
      centralHeader.setUint16(30, 0, true);
      centralHeader.setUint16(32, 0, true);
      centralHeader.setUint16(34, 0, true);
      centralHeader.setUint16(36, 0, true);
      centralHeader.setUint32(38, 0, true);
      centralHeader.setUint32(42, offset, true);
      new Uint8Array(centralHeader.buffer, 46).set(nameBytes);

      centralParts.push(new Uint8Array(centralHeader.buffer));
      offset += localHeader.byteLength + size;
    });

    const centralSize = centralParts.reduce((sum, arr) => sum + arr.length, 0);
    const eocd = new DataView(new ArrayBuffer(22));
    eocd.setUint32(0, 0x06054b50, true);
    eocd.setUint16(4, 0, true);
    eocd.setUint16(6, 0, true);
    eocd.setUint16(8, files.length, true);
    eocd.setUint16(10, files.length, true);
    eocd.setUint32(12, centralSize, true);
    eocd.setUint32(16, offset, true);
    eocd.setUint16(20, 0, true);

    return [...localParts, ...centralParts, new Uint8Array(eocd.buffer)];
  }

  function handleExportAllZip() {
    if (isDirty) saveActiveGift();
    if (gifts.length === 0) {
      showToast("Belum ada link untuk di-export");
      return;
    }
    const files = gifts.map(g => ({
      name: `data/gifts/${g.slug}.json`,
      content: JSON.stringify(g.data, null, 2)
    }));
    const readmeLines = [
      "Cara Deploy Semua Link Sekaligus:",
      "1. Ekstrak ZIP ini ke dalam folder utama project ucapan-tahun-baru-2027/",
      "2. Semua file JSON akan otomatis masuk ke folder data/gifts/",
      "3. Deploy ulang ke Netlify / Vercel / GitHub Pages",
      "",
      "Daftar Link Unik Kamu:"
    ];
    gifts.forEach(g => {
      readmeLines.push(`- ${g.label} => ${getDeployUrl(g.slug)}`);
    });
    files.push({ name: "DAFTAR-LINK-KAMU.txt", content: readmeLines.join("\n") });

    const blob = new Blob(buildZipBytes(files), { type: "application/zip" });
    downloadBlob(blob, "data-gifts-2027.zip");
    showToast(`ZIP berisi ${gifts.length} link siap deploy berhasil diunduh! 🎉`);
  }

  async function handleDownloadStandaloneHtml() {
    if (window.location.protocol === "file:") {
      alert("Fitur bundle HTML mandiri memerlukan server lokal (Live Server) atau website yang sudah di-deploy agar browser diizinkan membaca file CSS/JS.\n\nSebagai alternatif offline, gunakan tombol 'Download JSON'.");
      return;
    }
    const draft = collectFormDraft();
    try {
      const [html, css, defJs, loaderJs, coreJs] = await Promise.all([
        fetch("../index.html", { cache: "no-cache" }).then(r => r.text()),
        fetch("../css/styles.css", { cache: "no-cache" }).then(r => r.text()),
        fetch("../js/default-data.js", { cache: "no-cache" }).then(r => r.text()),
        fetch("../js/data-loader.js", { cache: "no-cache" }).then(r => r.text()),
        fetch("../js/core.js", { cache: "no-cache" }).then(r => r.text())
      ]);

      const safeJson = JSON.stringify(draft.data)
        .replace(/</g, "\\u003c")
        .replace(/>/g, "\\u003e")
        .replace(/&/g, "\\u0026")
        .replace(/\u2028/g, "\\u2028")
        .replace(/\u2029/g, "\\u2029");

      const safeTitle = draft.data.recipient.replace(/[<>&]/g, "");
      const out = html
        .replace(
          /<title>[\s\S]*?<\/title>/i,
          () => `<title>Selamat Tahun Baru 2027 — Untuk ${safeTitle}</title>`
        )
        .replace(
          /<script id="app-config">[\s\S]*?<\/script>/i,
          () => `<script id="app-config">\n    window.__FORCE_VIEWER_ONLY__ = true;\n    window.__EMBEDDED_DATA__ = ${safeJson};\n  </script>`
        )
        .replace(
          '<link rel="stylesheet" href="./css/styles.css" />',
          () => `<style>\n${css}\n</style>`
        )
        .replace(
          '<script src="./js/cloud-config.js"></script>',
          () => ""
        )
        .replace(
          '<script src="./js/default-data.js"></script>',
          () => `<script>\n${defJs}\n</script>`
        )
        .replace(
          '<script src="./js/data-loader.js"></script>',
          () => `<script>\n${loaderJs}\n</script>`
        )
        .replace(
          '<script src="./js/core.js"></script>',
          () => `<script>\n${coreJs}\n</script>`
        );

      const blob = new Blob([out], { type: "text/html;charset=utf-8" });
      downloadBlob(blob, `untuk-${draft.slug || "kamu"}.html`);
      showToast("File HTML mandiri siap dikirim! 📄");
    } catch (e) {
      showToast("Gagal membuat file HTML mandiri");
    }
  }

  // PREVIEW LIVE IFRAME
  function openPreview() {
    const draft = collectFormDraft();
    previewPayload = draft;
    document.getElementById("preview-title").textContent = `Preview: ${draft.data.recipient} (?to=${draft.slug || "slug"})`;
    const modal = document.getElementById("preview-modal");
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    document.getElementById("preview-iframe").src = `../index.html?preview=1&t=${Date.now()}`;
  }

  function closePreview() {
    const modal = document.getElementById("preview-modal");
    modal.classList.add("hidden");
    modal.classList.remove("flex");
    document.getElementById("preview-iframe").src = "about:blank";
  }

  window.addEventListener("message", event => {
    if (window.location.protocol !== "file:" && event.origin !== window.location.origin) return;
    if (event.data && event.data.type === "HNY_PREVIEW_READY" && previewPayload) {
      const iframe = document.getElementById("preview-iframe");
      if (iframe && iframe.contentWindow) {
        iframe.contentWindow.postMessage(
          { type: "HNY_PREVIEW_DATA", payload: previewPayload.data, slug: previewPayload.slug },
          window.location.protocol === "file:" ? "*" : window.location.origin
        );
      }
    }
  });

  // BACKUP & IMPORT JSON
  function handleBackupAll() {
    if (isDirty) saveActiveGift();
    const payload = { version: 1, exportedAt: new Date().toISOString(), settings, gifts };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    downloadBlob(blob, "backup-semua-link-2027.json");
    showToast("Backup semua link diunduh!");
  }

  function handleImportJson(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (parsed && Array.isArray(parsed.gifts)) {
          gifts = parsed.gifts.map(item => ({
            id: item.id || `g_${Date.now()}_${randomCode(4)}`,
            slug: sanitizeSlug(item.slug || item.data?.recipient || "ucapan") || `ucapan-${randomCode(4)}`,
            label: item.label || item.data?.recipient || "Ucapan",
            updatedAt: item.updatedAt || Date.now(),
            data: window.HNY_normalizeData(item.data)
          }));
          if (parsed.settings && typeof parsed.settings.baseUrl === "string") {
            settings.baseUrl = parsed.settings.baseUrl;
          }
          activeGiftId = gifts[0] ? gifts[0].id : null;
          saveStorage();
          renderGiftsList();
          loadActiveGiftIntoForm();
          showToast(`${gifts.length} link berhasil di-import!`);
        } else if (parsed && typeof parsed.recipient === "string") {
          const baseSlug = sanitizeSlug(file.name.replace(/\.json$/i, "") || parsed.recipient);
          const slug = ensureUniqueSlug(baseSlug);
          const newGift = {
            id: `g_${Date.now()}_${randomCode(4)}`,
            slug,
            label: `Import: ${parsed.recipient}`,
            updatedAt: Date.now(),
            data: window.HNY_normalizeData(parsed)
          };
          gifts.unshift(newGift);
          activeGiftId = newGift.id;
          saveStorage();
          renderGiftsList();
          loadActiveGiftIntoForm();
          showToast(`File ${file.name} berhasil ditambahkan sebagai ?to=${slug}`);
        } else {
          showToast("Format JSON tidak dikenali");
        }
      } catch (e) {
        showToast("File JSON tidak valid");
      }
      event.target.value = "";
    };
    reader.readAsText(file);
  }

  function bindEvents() {
    document.getElementById("login-form").addEventListener("submit", handleLoginSubmit);
    document.getElementById("btn-toggle-pin").addEventListener("click", () => {
      const inp = document.getElementById("pin-input");
      inp.type = inp.type === "password" ? "text" : "password";
    });
    document.getElementById("btn-logout").addEventListener("click", logout);

    document.getElementById("btn-new-gift").addEventListener("click", createNewGift);
    document.getElementById("btn-empty-new").addEventListener("click", createNewGift);
    document.getElementById("btn-duplicate-gift").addEventListener("click", duplicateActiveGift);
    document.getElementById("btn-delete-gift").addEventListener("click", deleteActiveGift);
    document.getElementById("btn-save-gift").addEventListener("click", saveActiveGift);
    document.getElementById("btn-save-gift-bottom").addEventListener("click", saveActiveGift);

    document.getElementById("inp-search-gifts").addEventListener("input", renderGiftsList);

    document.getElementById("btn-random-slug").addEventListener("click", () => {
      const rec = sanitizeSlug(document.getElementById("inp-recipient").value || "ucapan").slice(0, 20) || "ucapan";
      document.getElementById("inp-slug").value = ensureUniqueSlug(`${rec}-${randomCode(4)}`, activeGiftId);
      setDirty(true);
      updateUrlPreviewFields();
    });

    document.getElementById("btn-copy-deploy-url").addEventListener("click", async () => {
      const url = document.getElementById("out-deploy-url").value;
      const ok = await copyText(url);
      showToast(ok ? "Link unik disalin! 🔗" : "Gagal menyalin link");
    });

    document.getElementById("btn-download-json").addEventListener("click", handleDownloadSingleJson);
    document.getElementById("btn-copy-instant-url").addEventListener("click", handleCopyInstantUrl);
    document.getElementById("btn-copy-wa").addEventListener("click", handleCopyWaMessage);
    document.getElementById("btn-download-standalone").addEventListener("click", handleDownloadStandaloneHtml);
    document.getElementById("btn-export-zip").addEventListener("click", handleExportAllZip);

    document.getElementById("btn-add-photo").addEventListener("click", () => {
      draftMemories.push({
        url: `https://placehold.co/400x400/0d1f3c/f5d77f?text=Momen+${draftMemories.length + 1}`,
        caption: "Momen baru 2026"
      });
      setDirty(true);
      renderPhotoEditor();
    });

    document.getElementById("btn-preview-gift").addEventListener("click", openPreview);
    document.getElementById("btn-close-preview").addEventListener("click", closePreview);
    document.getElementById("preview-modal").addEventListener("click", e => {
      if (e.target.id === "preview-modal") closePreview();
    });

    const openSettingsModal = () => {
      document.getElementById("inp-base-url").value = settings.baseUrl || "";
      if (window.HNY_GitHubSync) {
        const gh = window.HNY_GitHubSync.getConfig();
        document.getElementById("chk-gh-enabled").checked = gh.enabled;
        document.getElementById("inp-gh-owner").value = gh.owner;
        document.getElementById("inp-gh-repo").value = gh.repo;
        document.getElementById("inp-gh-branch").value = gh.branch || "main";
        document.getElementById("chk-gh-public").checked = gh.isPublic;
        document.getElementById("inp-gh-token").value = gh.token;
        document.getElementById("gh-test-result").textContent = "";
      }
      const m = document.getElementById("settings-modal");
      m.classList.remove("hidden");
      m.classList.add("flex");
    };
    const closeSettings = () => {
      const m = document.getElementById("settings-modal");
      m.classList.add("hidden");
      m.classList.remove("flex");
    };

    document.getElementById("btn-open-settings").addEventListener("click", openSettingsModal);
    document.getElementById("btn-gh-status-pill").addEventListener("click", openSettingsModal);
    document.getElementById("btn-close-settings").addEventListener("click", closeSettings);
    document.getElementById("settings-modal").addEventListener("click", e => {
      if (e.target.id === "settings-modal") closeSettings();
    });

    document.getElementById("btn-toggle-gh-token").addEventListener("click", () => {
      const inp = document.getElementById("inp-gh-token");
      const btn = document.getElementById("btn-toggle-gh-token");
      const isPass = inp.type === "password";
      inp.type = isPass ? "text" : "password";
      btn.textContent = isPass ? "Tutup" : "Lihat";
    });

    document.getElementById("btn-test-gh").addEventListener("click", async () => {
      const out = document.getElementById("gh-test-result");
      out.className = "text-[10px] text-amber-300 leading-tight";
      out.textContent = "Menghubungi GitHub...";
      const res = await window.HNY_GitHubSync.testConnection({
        owner: document.getElementById("inp-gh-owner").value,
        repo: document.getElementById("inp-gh-repo").value,
        branch: document.getElementById("inp-gh-branch").value || "main",
        token: document.getElementById("inp-gh-token").value
      });
      if (res.ok) {
        out.className = "text-[10px] text-emerald-300 leading-tight";
        out.textContent = res.message;
        document.getElementById("chk-gh-public").checked = !res.isPrivate;
        if (res.defaultBranch && !document.getElementById("inp-gh-branch").value.trim()) {
          document.getElementById("inp-gh-branch").value = res.defaultBranch;
        }
      } else {
        out.className = "text-[10px] text-rose-300 leading-tight";
        out.textContent = res.message;
      }
    });

    document.getElementById("btn-save-settings").addEventListener("click", async () => {
      settings.baseUrl = document.getElementById("inp-base-url").value.trim().replace(/\/+$/, "");
      saveStorage();

      if (window.HNY_GitHubSync) {
        window.HNY_GitHubSync.saveConfig({
          enabled: document.getElementById("chk-gh-enabled").checked,
          owner: document.getElementById("inp-gh-owner").value,
          repo: document.getElementById("inp-gh-repo").value,
          branch: document.getElementById("inp-gh-branch").value || "main",
          isPublic: document.getElementById("chk-gh-public").checked,
          token: document.getElementById("inp-gh-token").value
        });
      }

      updateUrlPreviewFields();
      updateGitHubSyncUI();
      closeSettings();

      if (window.HNY_GitHubSync && window.HNY_GitHubSync.isReady()) {
        showToast("Pengaturan tersimpan! Menyinkronkan js/cloud-config.js...");
        try {
          await window.HNY_GitHubSync.syncCloudConfig();
          showToast("Auto-Publish GitHub aktif & siap dipakai! 🚀");
        } catch (err) {
          showToast("Pengaturan lokal tersimpan, gagal sync config: " + (err.message || err));
        }
      } else {
        showToast("Pengaturan berhasil disimpan!");
      }
    });

    document.getElementById("btn-publish-all").addEventListener("click", async () => {
      if (!window.HNY_GitHubSync || !window.HNY_GitHubSync.isReady()) {
        openSettingsModal();
        return;
      }
      if (isDirty) {
        const draft = collectFormDraft();
        const g = getActiveGift();
        if (g && draft.slug) {
          g.label = draft.label;
          g.slug = draft.slug;
          g.data = draft.data;
          g.updatedAt = Date.now();
          saveStorage();
          setDirty(false);
        }
      }
      if (gifts.length === 0) {
        showToast("Belum ada link untuk di-publish.");
        return;
      }
      const btn = document.getElementById("btn-publish-all");
      btn.disabled = true;
      let success = 0;
      try {
        for (let i = 0; i < gifts.length; i++) {
          const g = gifts[i];
          showToast(`Publishing (${i + 1}/${gifts.length}): ${g.slug}...`);
          const res = await window.HNY_GitHubSync.publishGiftJson(g.slug, g.data);
          if (res && res.updatedData) {
            g.data = res.updatedData;
          }
          success++;
        }
        saveStorage();
        loadActiveGiftIntoForm();
        showToast(`${success} link & foto berhasil di-publish otomatis ke web! 🚀`);
      } catch (err) {
        showToast(`Berhasil ${success}/${gifts.length}. Error: ${err.message || err}`);
      } finally {
        btn.disabled = false;
      }
    });
    document.getElementById("btn-backup-all").addEventListener("click", handleBackupAll);
    document.getElementById("inp-import-json").addEventListener("change", handleImportJson);
    document.getElementById("btn-reset-samples").addEventListener("click", () => {
      if (!confirm("Kembalikan daftar ke data contoh Dinda & Budi? Semua link lain akan hilang jika belum di-backup.")) return;
      gifts = createSampleGifts();
      activeGiftId = gifts[0].id;
      saveStorage();
      renderGiftsList();
      loadActiveGiftIntoForm();
      closeSettings();
      showToast("Data contoh dimuat ulang");
    });

    const watchIds = [
      "inp-label", "inp-slug", "inp-recipient", "inp-sender",
      "inp-opening-msg", "inp-hero-quote", "inp-song-title", "inp-audio-url",
      "inp-surprise", "inp-letter", "inp-wishes", "inp-bucket", "inp-reminders"
    ];
    watchIds.forEach(id => {
      document.getElementById(id).addEventListener("input", () => {
        setDirty(true);
        if (id === "inp-slug") updateUrlPreviewFields();
      });
    });

    window.addEventListener("keydown", e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s" && isAuthenticated) {
        e.preventDefault();
        saveActiveGift();
      }
    });
  }

  window.addEventListener("DOMContentLoaded", () => {
    bindEvents();
    if (isAuthenticated) {
      showApp();
    } else {
      document.getElementById("pin-input").focus();
    }
  });
})();
