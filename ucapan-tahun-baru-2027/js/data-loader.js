window.HNY_DataLoader = (() => {
  function base64UrlToBytes(b64) {
    let str = b64.replace(/-/g, "+").replace(/_/g, "/");
    while (str.length % 4) str += "=";
    const binary = atob(str);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  async function decompressGzipBase64Url(b64) {
    const bytes = base64UrlToBytes(b64);
    if (typeof DecompressionStream !== "function") {
      throw new Error("Browser ini belum mendukung dekompresi link #gz=");
    }
    const ds = new DecompressionStream("gzip");
    const writer = ds.writable.getWriter();
    writer.write(bytes);
    writer.close();
    const text = await new Response(ds.readable).text();
    return JSON.parse(text);
  }

  function decodePlainBase64Url(b64) {
    const bytes = base64UrlToBytes(b64);
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  function simpleHash(str) {
    let h = 5381;
    for (let i = 0; i < str.length; i++) {
      h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
    }
    return h.toString(36);
  }

  function isValidSlug(slug) {
    return /^[a-z0-9][a-z0-9_-]{0,63}$/i.test(slug);
  }

  function sanitizeImageUrl(url) {
    const fallback = window.HNY_FALLBACK_IMAGE;
    if (!url || typeof url !== "string") return fallback;
    const trimmed = url.trim();
    if (
      /^https?:\/\//i.test(trimmed) ||
      /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(trimmed) ||
      /^\.\.?\//.test(trimmed) ||
      trimmed.startsWith("/")
    ) {
      return trimmed;
    }
    return fallback;
  }

  function sanitizeAudioUrl(url) {
    if (!url || typeof url !== "string") return "";
    const trimmed = url.trim();
    if (
      /^https?:\/\//i.test(trimmed) ||
      /^blob:/i.test(trimmed) ||
      /^\.\.?\//.test(trimmed) ||
      trimmed.startsWith("/")
    ) {
      return trimmed;
    }
    return "";
  }

  function waitForPreviewPostMessage() {
    return new Promise(resolve => {
      const handler = event => {
        if (window.location.protocol !== "file:" && event.origin !== window.location.origin) return;
        const msg = event.data;
        if (!msg || msg.type !== "HNY_PREVIEW_DATA") return;
        window.removeEventListener("message", handler);
        resolve({
          data: window.HNY_normalizeData(msg.payload),
          storageId: "preview_" + (msg.slug || "draft"),
          source: "preview"
        });
      };
      window.addEventListener("message", handler);
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(
          { type: "HNY_PREVIEW_READY" },
          window.location.protocol === "file:" ? "*" : window.location.origin
        );
      }
      setTimeout(() => {
        window.removeEventListener("message", handler);
        resolve({
          data: window.HNY_normalizeData(null),
          storageId: "default",
          source: "default"
        });
      }, 4000);
    });
  }

  async function resolveGift() {
    if (window.__FORCE_VIEWER_ONLY__ && window.__EMBEDDED_DATA__) {
      const norm = window.HNY_normalizeData(window.__EMBEDDED_DATA__);
      return {
        ok: true,
        data: norm,
        storageId: "embedded_" + simpleHash(norm.recipient + "|" + norm.openingMsg),
        source: "embedded"
      };
    }

    const params = new URLSearchParams(window.location.search);
    const hash = window.location.hash || "";

    if (params.get("preview") === "1" && window.parent && window.parent !== window) {
      const preview = await waitForPreviewPostMessage();
      return { ok: true, ...preview };
    }

    if (hash.startsWith("#gz=")) {
      try {
        const parsed = await decompressGzipBase64Url(hash.slice(4).trim());
        const norm = window.HNY_normalizeData(parsed);
        return {
          ok: true,
          data: norm,
          storageId: "gz_" + simpleHash(hash.slice(4, 80) + norm.recipient),
          source: "hash-gz"
        };
      } catch (e) {
        return {
          ok: false,
          title: "Link Instan Tidak Dapat Dibuka",
          desc: "Tautan ini terlihat terpotong atau tidak didukung oleh browser lama. Coba minta pengirim mengirimkan ulang link lengkapnya."
        };
      }
    }

    if (hash.startsWith("#data=")) {
      try {
        const parsed = decodePlainBase64Url(hash.slice(6).trim());
        const norm = window.HNY_normalizeData(parsed);
        return {
          ok: true,
          data: norm,
          storageId: "hash_" + simpleHash(hash.slice(6, 80) + norm.recipient),
          source: "hash-data"
        };
      } catch (e) {
        return {
          ok: false,
          title: "Link Tidak Valid",
          desc: "Data pada tautan ini tidak lengkap atau rusak. Silakan salin ulang tautan utuhnya."
        };
      }
    }

    const slug = (params.get("to") || "").trim();
    if (slug) {
      if (!isValidSlug(slug)) {
        return {
          ok: false,
          title: "Alamat Link Tidak Valid",
          desc: "Format link penerima hanya boleh berisi huruf, angka, tanda hubung (-), atau garis bawah (_)."
        };
      }

      if (window.location.protocol === "file:") {
        return {
          ok: false,
          title: "Perlu Server Lokal / Deploy",
          desc: `Browser memblokir pembacaan file data/gifts/${slug}.json saat dibuka langsung lewat file://. Jalankan lewat Live Server / setelah deploy, atau gunakan Link Instan (#gz=) / Download HTML Mandiri.`
        };
      }

      function resolveGithubRepoInfo() {
        const cfg = window.HNY_CLOUD_CONFIG && window.HNY_CLOUD_CONFIG.github;
        if (cfg && cfg.owner && cfg.repo) {
          return {
            owner: String(cfg.owner).trim(),
            repo: String(cfg.repo).trim(),
            branch: String(cfg.branch || "main").trim()
          };
        }
        const host = (window.location.hostname || "").toLowerCase();
        if (host.endsWith(".github.io")) {
          const owner = host.replace(/\.github\.io$/, "");
          const parts = (window.location.pathname || "/").split("/").filter(Boolean);
          const repo = parts.length > 0 && !parts[0].includes(".") ? parts[0] : `${owner}.github.io`;
          return { owner, repo, branch: "main" };
        }
        return null;
      }

      try {
        const cacheBust = `t=${Date.now()}`;
        let res = await fetch(`./data/gifts/${encodeURIComponent(slug)}.json?${cacheBust}`, {
          cache: "no-store"
        });

        // Fallback instan ke GitHub Raw jika link baru saja di-publish dari Admin
        // dan hosting (Vercel/Netlify/GitHub Pages) belum selesai rebuild.
        if (!res.ok) {
          const gh = resolveGithubRepoInfo();
          if (gh && gh.owner && gh.repo) {
            const rawUrl = `https://raw.githubusercontent.com/${encodeURIComponent(gh.owner)}/${encodeURIComponent(gh.repo)}/${encodeURIComponent(gh.branch)}/data/gifts/${encodeURIComponent(slug)}.json?${cacheBust}`;
            try {
              const ghRes = await fetch(rawUrl, { cache: "no-store" });
              if (ghRes.ok) res = ghRes;
            } catch (ghErr) {}
          }
        }

        if (!res.ok) {
          return {
            ok: false,
            title: "Ucapan Belum Ditemukan",
            desc: `Link "${slug}" belum tersedia. Pastikan ucapan sudah disimpan & di-publish dari Admin (jika memakai repo Private, tunggu ±30 detik sampai auto-deploy selesai).`
          };
        }
        const parsed = await res.json();
        const norm = window.HNY_normalizeData(parsed);
        return {
          ok: true,
          data: norm,
          storageId: "slug_" + slug.toLowerCase(),
          source: "slug",
          slug
        };
      } catch (e) {
        return {
          ok: false,
          title: "Gagal Memuat Ucapan",
          desc: `Tidak dapat memuat data untuk "${slug}". Periksa koneksi internet atau pastikan format file JSON benar.`
        };
      }
    }

    return {
      ok: true,
      data: window.HNY_normalizeData(window.__EMBEDDED_DATA__ || null),
      storageId: "default",
      source: "default"
    };
  }

  return {
    resolveGift,
    sanitizeImageUrl,
    sanitizeAudioUrl
  };
})();
