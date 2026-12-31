(() => {
  let appData = window.HNY_normalizeData(null);
  let bucketStorageKey = "hny_2027_viewer_bucket_default";
  let viewerBucketState = {};

  let isPlaying = false;
  let isAmbientMode = false;
  let synth = null;
  let synthTimer = null;
  let ambientStep = 0;

  const audioEl = document.getElementById("bg-audio");
  const progressEl = document.getElementById("audio-progress");

  const { resolveGift, sanitizeImageUrl, sanitizeAudioUrl } = window.HNY_DataLoader;

  function loadBucketState() {
    try {
      const raw = localStorage.getItem(bucketStorageKey);
      return raw ? (JSON.parse(raw) || {}) : {};
    } catch (e) {
      return {};
    }
  }

  function persistBucketState() {
    try {
      localStorage.setItem(bucketStorageKey, JSON.stringify(viewerBucketState));
    } catch (e) {}
  }

  let toastTimer = null;
  function showToast(msg) {
    const t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.style.opacity = "1";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.style.opacity = "0"), 2500);
  }

  function formatTime(sec) {
    if (!isFinite(sec) || sec < 0) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  }

  function renderAll() {
    document.title = `Selamat Tahun Baru 2027 — Untuk ${appData.recipient}`;
    document.getElementById("disp-opening-recipient").textContent = appData.recipient;
    document.getElementById("disp-viewer-header-recipient").textContent = appData.recipient;
    document.querySelectorAll(".js-recipient").forEach(el => (el.textContent = appData.recipient));
    document.getElementById("disp-opening-msg").textContent = appData.openingMsg;
    document.getElementById("disp-hero-quote").textContent = appData.heroQuote;
    document.getElementById("disp-hero-song").textContent = appData.songTitle;
    document.getElementById("disp-surprise-text").textContent = appData.surpriseText;
    document.getElementById("disp-letter-text").textContent = appData.letterText;

    const senderWrap = document.getElementById("disp-sender-wrap");
    const senderEl = document.getElementById("disp-sender");
    if (appData.sender && appData.sender.trim()) {
      senderEl.textContent = appData.sender.trim();
      senderWrap.classList.remove("hidden");
    } else {
      senderWrap.classList.add("hidden");
    }

    const validAudioUrl = sanitizeAudioUrl(appData.audioUrl);
    const srcLabel = document.getElementById("disp-player-source");
    if (validAudioUrl) {
      srcLabel.textContent = "Soundtrack Spesial 2027";
      if (audioEl.getAttribute("src") !== validAudioUrl) {
        audioEl.setAttribute("src", validAudioUrl);
      }
    } else {
      srcLabel.textContent = "Melodi Piano Malam 2027";
      audioEl.removeAttribute("src");
    }

    const gallery = document.getElementById("memories-gallery");
    gallery.innerHTML = "";
    const rots = ["-2deg", "2deg", "-1.5deg", "1.5deg"];
    appData.memories.forEach((m, i) => {
      const cleanUrl = sanitizeImageUrl(m.url);
      const card = document.createElement("div");
      card.className = "polaroid-card";
      card.style.transform = `rotate(${rots[i % rots.length]})`;
      card.addEventListener("click", () => openLightbox(cleanUrl, m.caption));

      const imgWrap = document.createElement("div");
      imgWrap.className = "w-full aspect-square overflow-hidden rounded-[2px] bg-slate-900";

      const img = document.createElement("img");
      img.src = cleanUrl;
      img.alt = m.caption || `Kenangan ${i + 1}`;
      img.className = "w-full h-full object-cover";
      img.loading = "lazy";
      img.addEventListener("error", () => { img.src = window.HNY_FALLBACK_IMAGE; });

      const cap = document.createElement("p");
      cap.className = "font-script text-xl text-amber-950 text-center mt-2 truncate";
      cap.textContent = m.caption || "Kenangan indah";

      imgWrap.appendChild(img);
      card.appendChild(imgWrap);
      card.appendChild(cap);
      gallery.appendChild(card);
    });

    const wishesEl = document.getElementById("disp-wishes-list");
    wishesEl.innerHTML = "";
    appData.wishes.forEach(w => {
      const row = document.createElement("div");
      row.className = "flex items-start gap-2.5 p-3 rounded-2xl bg-slate-900/55 border border-amber-400/18";

      const star = document.createElement("span");
      star.className = "text-amber-300 mt-0.5 text-sm";
      star.textContent = "✦";

      const p = document.createElement("p");
      p.className = "text-[13px] text-slate-100 leading-relaxed";
      p.textContent = w;

      row.appendChild(star);
      row.appendChild(p);
      wishesEl.appendChild(row);
    });

    const bucketEl = document.getElementById("disp-bucket-list");
    bucketEl.innerHTML = "";
    appData.bucketList.forEach(b => {
      const isChecked = Object.prototype.hasOwnProperty.call(viewerBucketState, b.text)
        ? Boolean(viewerBucketState[b.text])
        : Boolean(b.done);

      const label = document.createElement("label");
      label.className = "bucket-item flex items-center gap-3 p-3 rounded-2xl bg-slate-900/55 border border-amber-400/18 cursor-pointer";

      const input = document.createElement("input");
      input.type = "checkbox";
      input.className = "sr-only";
      input.checked = isChecked;

      const box = document.createElement("span");
      box.className = "custom-check w-5 h-5 rounded-md border border-amber-300/60 flex items-center justify-center shrink-0 transition-all";
      box.innerHTML = `<svg class="w-3.5 h-3.5 text-[#161004] opacity-0 scale-75 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>`;

      const textSpan = document.createElement("span");
      textSpan.className = "bucket-text text-[13px] text-amber-50 transition-all";
      textSpan.textContent = b.text;

      input.addEventListener("change", e => {
        viewerBucketState[b.text] = e.target.checked;
        persistBucketState();
      });

      label.appendChild(input);
      label.appendChild(box);
      label.appendChild(textSpan);
      bucketEl.appendChild(label);
    });

    const remEl = document.getElementById("disp-reminders-list");
    remEl.innerHTML = "";
    appData.reminders.forEach(r => {
      const card = document.createElement("div");
      card.className = "p-3.5 rounded-2xl bg-slate-900/55 border border-amber-300/20 flex items-start gap-2.5";

      const q = document.createElement("span");
      q.className = "text-amber-300 text-lg leading-none mt-0.5";
      q.textContent = "“";

      const p = document.createElement("p");
      p.className = "font-serif-lux text-[17px] text-amber-50 leading-relaxed";
      p.textContent = r;

      card.appendChild(q);
      card.appendChild(p);
      remEl.appendChild(card);
    });
  }

  function goToScene(num) {
    document.querySelectorAll(".scene").forEach(s => s.classList.remove("active"));
    const target = document.getElementById(`scene-${num}`);
    if (target) target.classList.add("active");
    document.querySelectorAll(".dock-btn").forEach(b => b.classList.remove("active"));
    const dock = document.getElementById(`dock-${num}`);
    if (dock) dock.classList.add("active");
  }

  function openCard(name) {
    document.getElementById("hub-view").classList.add("hidden");
    document.getElementById("card-detail-wrap").classList.remove("hidden");
    document.querySelectorAll(".content-panel").forEach(p => p.classList.add("hidden"));
    const panel = document.getElementById(`sec-${name}`);
    if (panel) panel.classList.remove("hidden");
    if (name === "surprise") triggerCelebration();
  }

  function backToHub() {
    document.getElementById("card-detail-wrap").classList.add("hidden");
    document.getElementById("hub-view").classList.remove("hidden");
  }

  function hasRealAudioSource() {
    return Boolean(sanitizeAudioUrl(appData.audioUrl));
  }

  function syncMusicUI() {
    const vinyl = document.getElementById("hero-vinyl");
    const playIcon = document.getElementById("hero-play-icon");
    const pauseIcon = document.getElementById("hero-pause-icon");
    const pill = document.getElementById("viewer-music-pill");
    const pillLabel = document.getElementById("viewer-music-label");
    const curEl = document.getElementById("audio-current-time");
    const durEl = document.getElementById("audio-duration");

    if (isPlaying) {
      vinyl.classList.remove("vinyl-paused");
      playIcon.classList.add("hidden");
      pauseIcon.classList.remove("hidden");
      pill.classList.add("is-playing");
      pillLabel.textContent = "Aktif";
    } else {
      vinyl.classList.add("vinyl-paused");
      playIcon.classList.remove("hidden");
      pauseIcon.classList.add("hidden");
      pill.classList.remove("is-playing");
      pillLabel.textContent = "Musik";
    }

    if (isAmbientMode || !hasRealAudioSource()) {
      progressEl.disabled = true;
      progressEl.value = isPlaying ? 100 : 0;
      curEl.textContent = isPlaying ? "Ambient" : "0:00";
      durEl.textContent = "∞";
    } else {
      progressEl.disabled = false;
      if (!audioEl.duration) {
        curEl.textContent = formatTime(audioEl.currentTime || 0);
        durEl.textContent = "0:00";
      }
    }
  }

  function stopAmbientPiano() {
    if (synthTimer) {
      clearInterval(synthTimer);
      synthTimer = null;
    }
    isAmbientMode = false;
  }

  async function startAmbientPiano(reset = false) {
    try {
      await Tone.start();
      if (!synth) {
        synth = new Tone.PolySynth(Tone.Synth, {
          oscillator: { type: "sine" },
          envelope: { attack: 0.6, decay: 1.0, sustain: 0.5, release: 2.8 },
          volume: -15
        }).toDestination();
      }
      const chords = [
        ["C4", "G4", "B4", "E5"],
        ["A3", "E4", "G4", "C5"],
        ["F3", "C4", "E4", "A4"],
        ["G3", "D4", "F#4", "B4"]
      ];
      stopAmbientPiano();
      if (reset) ambientStep = 0;
      isAmbientMode = true;
      synth.triggerAttackRelease(chords[ambientStep], "2n");
      synthTimer = setInterval(() => {
        ambientStep = (ambientStep + 1) % chords.length;
        synth.triggerAttackRelease(chords[ambientStep], "2n");
      }, 3200);
    } catch (e) {}
  }

  async function toggleMusic() {
    if (!isPlaying) {
      if (hasRealAudioSource()) {
        stopAmbientPiano();
        try {
          await audioEl.play();
          isAmbientMode = false;
        } catch (e) {
          await startAmbientPiano();
        }
      } else {
        await startAmbientPiano();
      }
      isPlaying = true;
    } else {
      audioEl.pause();
      stopAmbientPiano();
      isPlaying = false;
    }
    syncMusicUI();
  }

  async function restartAudio() {
    if (hasRealAudioSource() && !isAmbientMode) {
      audioEl.currentTime = 0;
      try {
        await audioEl.play();
        isPlaying = true;
      } catch (e) {
        await startAmbientPiano(true);
        isPlaying = true;
      }
    } else {
      audioEl.pause();
      await startAmbientPiano(true);
      isPlaying = true;
    }
    syncMusicUI();
    showToast("Lagu diulang dari awal 🎵");
  }

  function openLightbox(url, caption) {
    const img = document.getElementById("lightbox-img");
    img.src = sanitizeImageUrl(url);
    img.onerror = () => { img.src = window.HNY_FALLBACK_IMAGE; };
    document.getElementById("lightbox-caption").textContent = caption || "";
    const lb = document.getElementById("lightbox");
    lb.classList.remove("hidden");
    lb.classList.add("flex");
  }

  function closeLightbox() {
    const lb = document.getElementById("lightbox");
    lb.classList.add("hidden");
    lb.classList.remove("flex");
  }

  const celCanvas = document.getElementById("celebration-canvas");
  const celCtx = celCanvas.getContext("2d");
  let confettiParticles = [];
  let fireworkSparks = [];
  let celAnimRunning = false;

  function resizeCelCanvas() {
    celCanvas.width = window.innerWidth;
    celCanvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resizeCelCanvas);
  resizeCelCanvas();

  function spawnFireworkBurst(cx, cy) {
    const colors = ["#fff5d6", "#f5d77f", "#d4af37", "#60a5fa", "#93c5fd"];
    const count = 42;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.15;
      const speed = 2.2 + Math.random() * 4.5;
      fireworkSparks.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        decay: 0.016 + Math.random() * 0.014,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: 2 + Math.random() * 2.5
      });
    }
  }

  function triggerCelebration() {
    const w = celCanvas.width;
    const h = celCanvas.height;
    const colors = ["#f5d77f", "#d4af37", "#fff5d6", "#1e3a8a", "#3b82f6", "#fbbf24"];

    for (let i = 0; i < 85; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.45;
      const speed = 6 + Math.random() * 9;
      confettiParticles.push({
        x: w * 0.5 + (Math.random() - 0.5) * 90,
        y: h * 0.42,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1,
        decay: 0.006 + Math.random() * 0.006
      });
    }

    spawnFireworkBurst(w * 0.35, h * 0.28);
    setTimeout(() => spawnFireworkBurst(w * 0.65, h * 0.24), 260);
    setTimeout(() => spawnFireworkBurst(w * 0.5, h * 0.18), 520);

    if (!celAnimRunning) {
      celAnimRunning = true;
      animateCelebration();
    }
  }

  function animateCelebration() {
    celCtx.clearRect(0, 0, celCanvas.width, celCanvas.height);

    for (let i = confettiParticles.length - 1; i >= 0; i--) {
      const p = confettiParticles[i];
      p.vy += 0.22;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vRot;
      p.life -= p.decay;

      celCtx.save();
      celCtx.translate(p.x, p.y);
      celCtx.rotate(p.rot);
      celCtx.globalAlpha = Math.max(0, p.life);
      celCtx.fillStyle = p.color;
      celCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      celCtx.restore();

      if (p.life <= 0 || p.y > celCanvas.height + 20) confettiParticles.splice(i, 1);
    }

    for (let i = fireworkSparks.length - 1; i >= 0; i--) {
      const sp = fireworkSparks[i];
      sp.vy += 0.05;
      sp.vx *= 0.97;
      sp.vy *= 0.97;
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.alpha -= sp.decay;

      celCtx.save();
      celCtx.globalAlpha = Math.max(0, sp.alpha);
      celCtx.fillStyle = sp.color;
      celCtx.shadowColor = sp.color;
      celCtx.shadowBlur = 10;
      celCtx.beginPath();
      celCtx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
      celCtx.fill();
      celCtx.restore();

      if (sp.alpha <= 0) fireworkSparks.splice(i, 1);
    }

    if (confettiParticles.length > 0 || fireworkSparks.length > 0) {
      requestAnimationFrame(animateCelebration);
    } else {
      celAnimRunning = false;
      celCtx.clearRect(0, 0, celCanvas.width, celCanvas.height);
    }
  }

  function initRealisticSky() {
    const canvas = document.getElementById("sky-canvas");
    const ctx = canvas.getContext("2d");
    let w = 0, h = 0;
    let stars = [];
    let shootingStars = [];
    let mouseX = 0, mouseY = 0, targetMX = 0, targetMY = 0;

    const starColors = [
      [205, 224, 255],
      [255, 250, 240],
      [255, 232, 180],
      [235, 242, 255]
    ];

    function resize() {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
      const count = Math.min(340, Math.floor((w * h) / 4200));
      stars = [];
      for (let i = 0; i < count; i++) {
        const depth = Math.random();
        const col = starColors[Math.floor(Math.random() * starColors.length)];
        stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: depth * 1.45 + 0.35,
          depth,
          col,
          alpha: Math.random() * 0.65 + 0.25,
          twinkleSpeed: Math.random() * 0.018 + 0.005,
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    function spawnShootingStar() {
      const fromLeft = Math.random() > 0.35;
      const startX = fromLeft ? Math.random() * w * 0.75 : w * (0.35 + Math.random() * 0.65);
      const startY = Math.random() * h * 0.32;
      const angle = fromLeft ? (0.45 + Math.random() * 0.35) : (Math.PI - (0.45 + Math.random() * 0.35));
      const speed = 10 + Math.random() * 9;
      shootingStars.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        len: 110 + Math.random() * 95,
        life: 1,
        decay: 0.014 + Math.random() * 0.012
      });
    }

    window.addEventListener("mousemove", e => {
      targetMX = (e.clientX / w - 0.5) * 18;
      targetMY = (e.clientY / h - 0.5) * 18;
    });
    window.addEventListener("resize", resize);
    resize();

    setTimeout(spawnShootingStar, 1400);
    setInterval(() => {
      if (Math.random() > 0.25) spawnShootingStar();
    }, 3600);

    function draw() {
      mouseX += (targetMX - mouseX) * 0.04;
      mouseY += (targetMY - mouseY) * 0.04;

      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, "#020612");
      bgGrad.addColorStop(0.55, "#071326");
      bgGrad.addColorStop(1, "#0d1f3c");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      const neb1 = ctx.createRadialGradient(w * 0.22, h * 0.28, 10, w * 0.22, h * 0.28, Math.max(w, h) * 0.45);
      neb1.addColorStop(0, "rgba(28, 62, 118, 0.20)");
      neb1.addColorStop(1, "rgba(2, 6, 18, 0)");
      ctx.fillStyle = neb1;
      ctx.fillRect(0, 0, w, h);

      const neb2 = ctx.createRadialGradient(w * 0.78, h * 0.65, 10, w * 0.78, h * 0.65, Math.max(w, h) * 0.4);
      neb2.addColorStop(0, "rgba(170, 128, 36, 0.09)");
      neb2.addColorStop(1, "rgba(2, 6, 18, 0)");
      ctx.fillStyle = neb2;
      ctx.fillRect(0, 0, w, h);

      const now = performance.now() * 0.001;
      for (const s of stars) {
        const twinkle = 0.55 + 0.45 * Math.sin(now * (s.twinkleSpeed * 100) + s.phase);
        const alpha = Math.max(0.12, s.alpha * twinkle);
        const px = s.x - mouseX * s.depth;
        const py = s.y - mouseY * s.depth;

        ctx.beginPath();
        ctx.arc(px, py, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${s.col[0]}, ${s.col[1]}, ${s.col[2]}, ${alpha})`;
        ctx.fill();

        if (s.r > 1.35 && twinkle > 0.85) {
          ctx.beginPath();
          ctx.arc(px, py, s.r * 2.8, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${s.col[0]}, ${s.col[1]}, ${s.col[2]}, ${alpha * 0.14})`;
          ctx.fill();
        }
      }

      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const st = shootingStars[i];
        const tailX = st.x - (st.vx / Math.hypot(st.vx, st.vy)) * st.len;
        const tailY = st.y - (st.vy / Math.hypot(st.vx, st.vy)) * st.len;
        const grad = ctx.createLinearGradient(st.x, st.y, tailX, tailY);
        grad.addColorStop(0, `rgba(255, 252, 235, ${st.life})`);
        grad.addColorStop(0.28, `rgba(245, 215, 127, ${st.life * 0.75})`);
        grad.addColorStop(1, "rgba(212, 175, 55, 0)");

        ctx.beginPath();
        ctx.moveTo(st.x, st.y);
        ctx.lineTo(tailX, tailY);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.2 * st.life + 0.5;
        ctx.lineCap = "round";
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(st.x, st.y, 2.2 * st.life + 0.4, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 252, 240, ${st.life})`;
        ctx.fill();

        st.x += st.vx;
        st.y += st.vy;
        st.life -= st.decay;
        if (st.life <= 0) shootingStars.splice(i, 1);
      }

      requestAnimationFrame(draw);
    }
    draw();
  }

  function bindEvents() {
    document.querySelectorAll("[data-go-scene]").forEach(btn => {
      btn.addEventListener("click", () => {
        goToScene(Number(btn.getAttribute("data-go-scene")));
        if (btn.getAttribute("data-reset-hub") === "true") backToHub();
      });
    });

    const giftBox = document.getElementById("gift-box-trigger");
    giftBox.addEventListener("click", () => goToScene(2));
    giftBox.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        goToScene(2);
      }
    });

    document.querySelectorAll("[data-open-card]").forEach(btn => {
      btn.addEventListener("click", () => openCard(btn.getAttribute("data-open-card")));
    });

    document.getElementById("btn-back-hub").addEventListener("click", backToHub);
    document.getElementById("btn-replay-celebration").addEventListener("click", triggerCelebration);
    document.getElementById("viewer-music-pill").addEventListener("click", toggleMusic);
    document.getElementById("btn-toggle-audio").addEventListener("click", toggleMusic);
    document.getElementById("btn-restart-audio").addEventListener("click", restartAudio);

    document.getElementById("lightbox").addEventListener("click", closeLightbox);
    document.getElementById("lightbox-card").addEventListener("click", e => e.stopPropagation());
    document.getElementById("btn-close-lightbox").addEventListener("click", closeLightbox);

    audioEl.addEventListener("loadedmetadata", () => {
      if (isFinite(audioEl.duration)) {
        document.getElementById("audio-duration").textContent = formatTime(audioEl.duration);
        progressEl.disabled = false;
      }
    });

    audioEl.addEventListener("timeupdate", () => {
      if (!isAmbientMode && isFinite(audioEl.duration) && audioEl.duration > 0) {
        progressEl.value = (audioEl.currentTime / audioEl.duration) * 100;
        document.getElementById("audio-current-time").textContent = formatTime(audioEl.currentTime);
        document.getElementById("audio-duration").textContent = formatTime(audioEl.duration);
      }
    });

    progressEl.addEventListener("input", () => {
      if (!isAmbientMode && isFinite(audioEl.duration) && audioEl.duration > 0) {
        audioEl.currentTime = (progressEl.value / 100) * audioEl.duration;
      }
    });
  }

  function hideLoader() {
    const loader = document.getElementById("loading-overlay");
    document.body.classList.remove("is-loading");
    if (loader) {
      loader.style.opacity = "0";
      setTimeout(() => loader.remove(), 520);
    }
  }

  function showErrorOverlay(title, desc) {
    hideLoader();
    document.getElementById("error-title").textContent = title;
    document.getElementById("error-desc").textContent = desc;
    const ov = document.getElementById("error-overlay");
    ov.classList.remove("hidden");
    ov.classList.add("flex");
  }

  async function init() {
    bindEvents();
    initRealisticSky();

    const result = await resolveGift();
    if (!result.ok) {
      showErrorOverlay(result.title, result.desc);
      return;
    }

    appData = result.data;
    bucketStorageKey = `hny_2027_bucket_${result.storageId}`;
    viewerBucketState = loadBucketState();

    renderAll();
    syncMusicUI();
    hideLoader();
  }

  window.addEventListener("DOMContentLoaded", init);
})();
