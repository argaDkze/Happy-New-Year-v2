window.HNY_GitHubSync = (() => {
  const STORAGE_KEY = "hny_2027_github_sync_v1";
  let commitQueue = Promise.resolve();

  function enqueue(task) {
    const next = commitQueue.then(task, task);
    commitQueue = next.catch(() => {});
    return next;
  }

  function getConfig() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return {
        enabled: Boolean(saved.enabled),
        owner: String(saved.owner || "").trim(),
        repo: String(saved.repo || "").trim(),
        branch: String(saved.branch || "main").trim() || "main",
        token: String(saved.token || "").trim(),
        isPublic: saved.isPublic !== false
      };
    } catch (e) {
      return { enabled: false, owner: "", repo: "", branch: "main", token: "", isPublic: true };
    }
  }

  function saveConfig(cfg) {
    const normalized = {
      enabled: Boolean(cfg.enabled),
      owner: String(cfg.owner || "").trim(),
      repo: String(cfg.repo || "").trim(),
      branch: String(cfg.branch || "main").trim() || "main",
      token: String(cfg.token || "").trim(),
      isPublic: cfg.isPublic !== false
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    return normalized;
  }

  function isReady() {
    const c = getConfig();
    return Boolean(c.enabled && c.owner && c.repo && c.token);
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  function authHeaders(token, withJson = false) {
    const h = {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28"
    };
    if (withJson) h["Content-Type"] = "application/json";
    return h;
  }

  function encodeRepoPath(path) {
    return path.split("/").map(encodeURIComponent).join("/");
  }

  async function testConnection(overrideCfg = null) {
    const cfg = overrideCfg ? {
      owner: String(overrideCfg.owner || "").trim(),
      repo: String(overrideCfg.repo || "").trim(),
      branch: String(overrideCfg.branch || "main").trim() || "main",
      token: String(overrideCfg.token || "").trim()
    } : getConfig();

    if (!cfg.owner || !cfg.repo || !cfg.token) {
      return { ok: false, message: "Lengkapi Username GitHub, Nama Repo, dan Token dulu." };
    }

    try {
      const repoRes = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`,
        { headers: authHeaders(cfg.token), cache: "no-store" }
      );
      if (repoRes.status === 401) {
        return { ok: false, message: "Token tidak valid atau sudah kedaluwarsa (401)." };
      }
      if (repoRes.status === 404) {
        return { ok: false, message: "Repo tidak ditemukan atau token belum diberi akses ke repo ini (404)." };
      }
      if (!repoRes.ok) {
        const err = await repoRes.json().catch(() => ({}));
        return { ok: false, message: err.message || `Gagal terhubung (${repoRes.status})` };
      }
      const repoJson = await repoRes.json();
      const canPush = Boolean(repoJson.permissions && repoJson.permissions.push);
      const isPrivate = Boolean(repoJson.private);
      const defaultBranch = repoJson.default_branch || "main";

      if (!canPush) {
        return {
          ok: false,
          message: "Token hanya punya akses baca. Aktifkan Repository permissions → Contents: Read and write."
        };
      }

      return {
        ok: true,
        isPrivate,
        defaultBranch,
        message: `Terhubung ke ${repoJson.full_name} (${isPrivate ? "Private" : "Public"}, branch: ${defaultBranch}) ✓`
      };
    } catch (e) {
      return { ok: false, message: "Gagal menghubungi GitHub API. Periksa koneksi internet." };
    }
  }

  async function getFileSha(cfg, path) {
    const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${encodeRepoPath(path)}?ref=${encodeURIComponent(cfg.branch)}`;
    const res = await fetch(url, {
      headers: authHeaders(cfg.token),
      cache: "no-store"
    });
    if (res.status === 404) return null;
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Gagal cek file GitHub (${res.status})`);
    }
    const json = await res.json();
    return json.sha || null;
  }

  function putFile(path, base64Content, commitMessage) {
    return enqueue(async () => {
      const cfg = getConfig();
      if (!isReady()) throw new Error("Konfigurasi GitHub Auto-Publish belum aktif/lengkap.");

      const sha = await getFileSha(cfg, path);
      const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${encodeRepoPath(path)}`;
      const body = {
        message: commitMessage,
        content: base64Content,
        branch: cfg.branch
      };
      if (sha) body.sha = sha;

      const res = await fetch(url, {
        method: "PUT",
        headers: authHeaders(cfg.token, true),
        body: JSON.stringify(body)
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || `GitHub API Error (${res.status})`);
      }
      return res.json();
    });
  }

  function deleteFile(path, commitMessage) {
    return enqueue(async () => {
      const cfg = getConfig();
      if (!isReady()) return null;

      const sha = await getFileSha(cfg, path);
      if (!sha) return null;

      const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${encodeRepoPath(path)}`;
      const res = await fetch(url, {
        method: "DELETE",
        headers: authHeaders(cfg.token, true),
        body: JSON.stringify({
          message: commitMessage,
          sha,
          branch: cfg.branch
        })
      });

      if (!res.ok && res.status !== 404) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || `Gagal menghapus file GitHub (${res.status})`);
      }
      return true;
    });
  }

  async function uploadImageDataUrl(dataUrl, slug, index) {
    const cfg = getConfig();
    if (!isReady()) throw new Error("GitHub Auto-Publish belum aktif.");

    const match = /^data:image\/(png|jpe?g|webp|gif);base64,(.+)$/i.exec(dataUrl || "");
    if (!match) throw new Error("Format gambar tidak valid.");

    const rawExt = match[1].toLowerCase();
    const ext = rawExt === "jpeg" ? "jpg" : rawExt;
    const base64 = match[2];

    const safeSlug = String(slug || "foto").replace(/[^a-z0-9_-]/gi, "-").toLowerCase().slice(0, 32) || "foto";
    const stamp = Date.now().toString(36);
    const filename = `${safeSlug}-${stamp}-${index + 1}.${ext}`;
    const path = `assets/images/uploads/${filename}`;

    await putFile(path, base64, `Upload foto ${filename}`);

    if (cfg.isPublic) {
      return `https://raw.githubusercontent.com/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/${encodeURIComponent(cfg.branch)}/${path}`;
    }
    return `./${path}`;
  }

  async function publishGiftJson(slug, dataObj, onProgress = null) {
    const cloned = JSON.parse(JSON.stringify(dataObj));
    let uploadedImages = 0;

    if (Array.isArray(cloned.memories)) {
      for (let i = 0; i < cloned.memories.length; i++) {
        const url = cloned.memories[i] && cloned.memories[i].url;
        if (typeof url === "string" && url.startsWith("data:image/")) {
          if (typeof onProgress === "function") {
            onProgress(`Mengupload foto ${i + 1} ke GitHub...`);
          }
          cloned.memories[i].url = await uploadImageDataUrl(url, slug, i);
          uploadedImages++;
        }
      }
    }

    if (typeof onProgress === "function") {
      onProgress(`Mem-publish data/gifts/${slug}.json...`);
    }
    const path = `data/gifts/${slug}.json`;
    const jsonText = JSON.stringify(cloned, null, 2);
    await putFile(path, utf8ToBase64(jsonText), `Publish ucapan ${slug}`);
    return { path, updatedData: cloned, uploadedImages };
  }

  async function deleteGiftJson(slug) {
    return deleteFile(`data/gifts/${slug}.json`, `Hapus ucapan ${slug}`);
  }

  async function syncCloudConfig() {
    const cfg = getConfig();
    if (!isReady()) return false;
    const content = [
      "// Konfigurasi Auto-Load GitHub (otomatis disinkronkan oleh Admin Studio).",
      "// Hanya berisi info repo publik, TIDAK ada token rahasia di sini.",
      "window.HNY_CLOUD_CONFIG = {",
      "  github: {",
      `    owner: ${JSON.stringify(cfg.isPublic ? cfg.owner : "")},`,
      `    repo: ${JSON.stringify(cfg.isPublic ? cfg.repo : "")},`,
      `    branch: ${JSON.stringify(cfg.branch || "main")}`,
      "  }",
      "};",
      ""
    ].join("\n");
    await putFile("js/cloud-config.js", utf8ToBase64(content), "Update js/cloud-config.js untuk auto-load link");
    return true;
  }

  return {
    getConfig,
    saveConfig,
    isReady,
    testConnection,
    uploadImageDataUrl,
    publishGiftJson,
    deleteGiftJson,
    syncCloudConfig
  };
})();
