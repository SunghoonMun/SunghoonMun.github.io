(() => {
  const $ = (id) => document.getElementById(id);
  const LS = { key: "nd_key", ch: "nd_channels_v2", vid: "nd_videos_v2", ko: "nd_ko" };
  const BLOCK = window.BLOCK_RE, NATURE = window.NATURE_RE;
  // channels.js가 깨지거나 예전 파일이면 화면에 알려줘요
  if (!window.CHANNELS || !window.CATEGORIES || !BLOCK || !NATURE) {
    $("status").textContent = "channels.js 파일이 제대로 올라가지 않았어요. 새 channels.js를 다시 올려주세요.";
    return;
  }
  const TTL = 6 * 3600 * 1000; // 6시간마다 새 영상 확인
  const PAGE = 24;
  const MIN_SEC = 300; // 5분 미만(쇼츠 등) 제외
  const HANGUL = /[가-힣]/;

  let KEY = safeGet(LS.key) || "";
  let videos = [];
  let channels = [];
  let cat = "all";
  let koOnly = safeGet(LS.ko) === "1";
  let shown = PAGE;

  function safeGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
  function safeSet(k, v) { try { localStorage.setItem(k, v); } catch {} }
  function safeDel(k) { try { localStorage.removeItem(k); } catch {} }
  function readJSON(k) { try { return JSON.parse(safeGet(k)); } catch { return null; } }

  async function api(path, params) {
    const u = new URL("https://www.googleapis.com/youtube/v3/" + path);
    for (const [k, v] of Object.entries({ ...params, key: KEY })) u.searchParams.set(k, v);
    const r = await fetch(u);
    const j = await r.json();
    if (!r.ok) {
      const msg = j.error?.message || r.status;
      const e = new Error(msg);
      e.quota = /quota/i.test(msg);
      throw e;
    }
    return j;
  }

  // ---- 채널 연결 (처음 한 번만 검색하고 저장) ----
  async function resolveChannel(c) {
    let items;
    if (c.id) items = (await api("channels", { part: "snippet,contentDetails", id: c.id })).items;
    else if (c.handle) items = (await api("channels", { part: "snippet,contentDetails", forHandle: c.handle })).items;
    else {
      const s = await api("search", { part: "snippet", type: "channel", q: c.query || c.name, maxResults: 1 });
      const id = s.items?.[0]?.id?.channelId;
      if (!id) throw new Error("채널을 못 찾았어요: " + c.name);
      items = (await api("channels", { part: "snippet,contentDetails", id })).items;
    }
    const it = items?.[0];
    if (!it) throw new Error("채널을 못 찾았어요: " + c.name);
    return { key: c.query || c.name || c.id || c.handle, name: c.name, ko: !!c.ko, realTitle: it.snippet.title, id: it.id, uploads: it.contentDetails.relatedPlaylists.uploads };
  }

  async function ensureChannels() {
    const saved = readJSON(LS.ch) || [];
    const store = [], out = [];
    for (const c of window.CHANNELS) {
      const key = c.query || c.name || c.id || c.handle;
      let hit = saved.find((s) => s.key === key);
      if (!hit) {
        try { hit = await resolveChannel(c); }
        catch (e) { if (e.quota || /API key|keyInvalid|forbidden/i.test(e.message)) throw e; console.warn(e.message); continue; }
      }
      hit.name = c.name; hit.ko = !!c.ko; hit.strict = c.strict !== false;
      // 연결된 채널 이름이 예상과 다르면(엉뚱한 채널) 쓰지 않아요
      hit.bad = !!(c.expect && !c.expect.test(hit.realTitle));
      store.push(hit);
      if (!hit.bad) out.push(hit);
    }
    safeSet(LS.ch, JSON.stringify(store));
    return out;
  }

  // ---- 영상 불러오기 ----
  function parseDur(iso) {
    const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso || "");
    if (!m) return 0;
    return (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0);
  }
  function fmtDur(s) {
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    const p = (n) => String(n).padStart(2, "0");
    return h ? `${h}:${p(m)}:${p(x)}` : `${m}:${p(x)}`;
  }

  async function fetchVideos(chs) {
    const lists = await Promise.allSettled(
      chs.map((c) => api("playlistItems", { part: "contentDetails", playlistId: c.uploads, maxResults: 40 }).then((r) => ({ c, ids: r.items.map((i) => i.contentDetails.videoId) })))
    );
    const byId = new Map();
    for (const l of lists) if (l.status === "fulfilled") for (const id of l.value.ids) byId.set(id, l.value.c);
    if (!byId.size && lists.some((l) => l.status === "rejected")) throw lists.find((l) => l.status === "rejected").reason;
    const ids = [...byId.keys()];
    const out = [];
    for (let i = 0; i < ids.length; i += 50) {
      const r = await api("videos", { part: "snippet,contentDetails,status", id: ids.slice(i, i + 50).join(",") });
      for (const v of r.items) {
        const c = byId.get(v.id);
        const sec = parseDur(v.contentDetails.duration);
        if (!v.status.embeddable || v.status.privacyStatus !== "public") continue;
        if (v.snippet.liveBroadcastContent !== "none" || sec < MIN_SEC) continue;
        const tags = (v.snippet.tags || []).join(" ");
        const head = v.snippet.title + " " + tags;
        // 1) 아이들에게 맞지 않는 단어가 있으면 무조건 제외
        if (BLOCK.test(head + " " + (v.snippet.description || "").slice(0, 300))) continue;
        // 2) 여러 장르를 올리는 채널은 자연/동물 관련 단어가 제목·태그에 있을 때만 통과
        if (c.strict && !NATURE.test(head)) continue;
        const lang = (v.snippet.defaultAudioLanguage || v.snippet.defaultLanguage || "").toLowerCase();
        const text = v.snippet.title + " " + (v.snippet.description || "").slice(0, 300);
        out.push({
          id: v.id, title: v.snippet.title, channel: c.name, sec,
          pub: v.snippet.publishedAt,
          thumb: (v.snippet.thumbnails.medium || v.snippet.thumbnails.default).url,
          ko: c.ko || lang.startsWith("ko") || HANGUL.test(v.snippet.title),
          text,
        });
      }
    }
    return out;
  }

  function sortVideos(arr) {
    return arr.sort((a, b) => (b.ko - a.ko) || (b.pub > a.pub ? 1 : -1));
  }

  async function load(force) {
    const cached = readJSON(LS.vid);
    if (!force && cached && Date.now() - cached.t < TTL && cached.v?.length) {
      videos = cached.v; channels = readJSON(LS.ch) || []; render(); return;
    }
    if (!KEY) { showSetup(); return; }
    setStatus("영상 목록을 불러오는 중… 🌱");
    try {
      channels = await ensureChannels();
      videos = sortVideos(await fetchVideos(channels));
      safeSet(LS.vid, JSON.stringify({ t: Date.now(), v: videos }));
      render();
    } catch (e) {
      if (cached?.v?.length) { videos = cached.v; render(); setStatus("새로 불러오지 못해서 저장된 목록을 보여줘요.\n(" + e.message + ")", true); return; }
      setStatus(e.quota ? "오늘 사용량을 다 썼어요. 내일 다시 열어보세요." : "불러오기 실패: " + e.message + "\n설정(⚙️)에서 API 키를 확인해 주세요.");
    }
  }

  // ---- 화면 ----
  function setStatus(t, keepGrid) {
    $("status").textContent = t || "";
    $("status").style.whiteSpace = "pre-line";
    if (!keepGrid) { $("grid").innerHTML = ""; $("more").hidden = true; }
  }

  function showSetup() {
    $("grid").innerHTML = ""; $("more").hidden = true;
    const s = $("status"); s.textContent = "";
    s.innerHTML = `<div class="setup"><b>처음 한 번만 설정해요 (부모님이 해주세요)</b><ol>
      <li>컴퓨터나 폰에서 <b>console.cloud.google.com</b> 접속 → 새 프로젝트</li>
      <li>"YouTube Data API v3"를 사용 설정</li>
      <li>사용자 인증 정보 → <b>API 키</b> 만들기 (무료)</li>
      <li>오른쪽 위 ⚙️ 설정에 키를 붙여넣고 저장</li></ol></div>`;
  }

  function tabs() {
    $("tabs").innerHTML = "";
    for (const c of window.CATEGORIES) {
      const b = document.createElement("button");
      b.textContent = c.icon + " " + c.label;
      if (c.id === cat) b.className = "on";
      b.onclick = () => { cat = c.id; shown = PAGE; render(); };
      $("tabs").append(b);
    }
  }

  function render() {
    tabs();
    $("koOnly").setAttribute("aria-pressed", koOnly);
    const def = window.CATEGORIES.find((c) => c.id === cat);
    let list = videos.filter((v) => (!koOnly || v.ko) && (!def.re || def.re.test(v.text)));
    $("grid").innerHTML = "";
    if (!list.length) { setStatus(videos.length ? "이 주제의 영상이 아직 없어요." : "영상이 없어요."); return; }
    setStatus("");
    const frag = document.createDocumentFragment();
    for (const v of list.slice(0, shown)) {
      const d = document.createElement("div");
      d.className = "card";
      d.innerHTML = `<div class="thumb"><img loading="lazy" alt=""><span class="dur"></span>${v.ko ? '<span class="ko">한국어</span>' : ""}</div><div class="meta"><b></b><small></small></div>`;
      d.querySelector("img").src = v.thumb;
      d.querySelector(".dur").textContent = fmtDur(v.sec);
      d.querySelector("b").textContent = v.title;
      d.querySelector("small").textContent = v.channel;
      d.onclick = () => play(v);
      frag.append(d);
    }
    $("grid").append(frag);
    $("more").hidden = list.length <= shown;
  }

  function play(v) {
    $("ytframe").src = `https://www.youtube-nocookie.com/embed/${v.id}?rel=0&modestbranding=1&playsinline=1&autoplay=1`;
    $("playerTitle").textContent = v.title;
    $("player").hidden = false;
  }
  function stop() { $("ytframe").src = "about:blank"; $("player").hidden = true; }

  // ---- 설정 (간단한 덧셈 문제로 아이가 못 열게) ----
  function openSettings() {
    const a = 3 + Math.floor(Math.random() * 7), b = 4 + Math.floor(Math.random() * 6);
    if (String(prompt(`부모님 확인: ${a} + ${b} = ?`)).trim() !== String(a + b)) return;
    $("keyInput").value = KEY;
    const ul = $("chList"); ul.innerHTML = "";
    const chs = readJSON(LS.ch) || [];
    if (!chs.length) ul.innerHTML = "<li>아직 연결된 채널이 없어요.</li>";
    for (const c of chs) { const li = document.createElement("li"); li.textContent = `${c.name} → ${c.realTitle}${c.bad ? "  ❌ 이름이 달라서 제외됨" : ""}`; ul.append(li); }
    $("settings").hidden = false;
  }

  $("settingsBtn").onclick = openSettings;
  $("closeSettings").onclick = () => ($("settings").hidden = true);
  $("saveKey").onclick = () => {
    KEY = $("keyInput").value.trim(); safeSet(LS.key, KEY);
    $("settings").hidden = true; load(true);
  };
  $("clearCache").onclick = () => { safeDel(LS.vid); safeDel(LS.ch); $("settings").hidden = true; load(true); };
  $("refresh").onclick = () => load(true);
  $("closePlayer").onclick = stop;
  $("more").onclick = () => { shown += PAGE; render(); };
  $("koOnly").onclick = () => { koOnly = !koOnly; safeSet(LS.ko, koOnly ? "1" : "0"); shown = PAGE; render(); };

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  tabs();
  load(false);
})();
