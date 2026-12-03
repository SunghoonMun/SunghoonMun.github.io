(() => {
2
  const $ = (id) => document.getElementById(id);
3
  const LS = { key: "nd_key", ch: "nd_channels_v2", vid: "nd_videos_v3", srch: "nd_search_v1", ko: "nd_ko" };
4
  const BLOCK = window.BLOCK_RE, NATURE = window.NATURE_RE, CLICK = window.CLICKBAIT_RE;
5
  // channels.js가 깨지거나 예전 파일이면 화면에 알려줘요
6
  if (!window.CHANNELS || !window.CATEGORIES || !window.SEARCH_TOPICS || !BLOCK || !NATURE || !CLICK) {
7
    $("status").textContent = "channels.js 파일이 제대로 올라가지 않았어요. 새 channels.js를 다시 올려주세요.";
8
    return;
9
  }
10
  const TTL = 6 * 3600 * 1000;        // 채널 새 영상은 6시간마다 확인
11
  const SEARCH_TTL = 24 * 3600 * 1000; // 검색은 하루에 한 번 (사용량이 커요)
12
  const PAGE = 24;
13
  const MIN_SEC = 300; // 5분 미만(쇼츠 등) 제외
14
  const HANGUL = /[가-힣]/;
15

16
  let KEY = safeGet(LS.key) || "";
17
  let videos = [];
18
  let cat = "all";
19
  let koOnly = safeGet(LS.ko) === "1";
20
  let shown = PAGE;
21

22
  function safeGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
23
  function safeSet(k, v) { try { localStorage.setItem(k, v); } catch {} }
24
  function safeDel(k) { try { localStorage.removeItem(k); } catch {} }
25
  function readJSON(k) { try { return JSON.parse(safeGet(k)); } catch { return null; } }
26

27
  async function api(path, params) {
28
    const u = new URL("https://www.googleapis.com/youtube/v3/" + path);
29
    for (const [k, v] of Object.entries({ ...params, key: KEY })) u.searchParams.set(k, v);
30
    const r = await fetch(u);
31
    const j = await r.json();
32
    if (!r.ok) {
33
      const msg = j.error?.message || r.status;
34
      const e = new Error(msg);
35
      e.quota = /quota/i.test(msg);
36
      throw e;
37
    }
38
    return j;
39
  }
40

41
  // ---- 채널 연결 (처음 한 번만 검색하고 저장) ----
42
  async function resolveChannel(c) {
43
    let items;
44
    if (c.id) items = (await api("channels", { part: "snippet,contentDetails", id: c.id })).items;
45
    else if (c.handle) items = (await api("channels", { part: "snippet,contentDetails", forHandle: c.handle })).items;
46
    else {
47
      const s = await api("search", { part: "snippet", type: "channel", q: c.query || c.name, maxResults: 1 });
48
      const id = s.items?.[0]?.id?.channelId;
49
      if (!id) throw new Error("채널을 못 찾았어요: " + c.name);
50
      items = (await api("channels", { part: "snippet,contentDetails", id })).items;
51
    }
52
    const it = items?.[0];
53
    if (!it) throw new Error("채널을 못 찾았어요: " + c.name);
54
    return { key: c.query || c.name || c.id || c.handle, name: c.name, ko: !!c.ko, realTitle: it.snippet.title, id: it.id, uploads: it.contentDetails.relatedPlaylists.uploads };
55
  }
56

57
  async function ensureChannels() {
58
    const saved = readJSON(LS.ch) || [];
59
    const store = [], out = [];
60
    for (const c of window.CHANNELS) {
61
      const key = c.query || c.name || c.id || c.handle;
62
      let hit = saved.find((s) => s.key === key);
63
      if (!hit) {
64
        try { hit = await resolveChannel(c); }
65
        catch (e) { if (e.quota || /API key|keyInvalid|forbidden/i.test(e.message)) throw e; console.warn(e.message); continue; }
66
      }
67
      hit.name = c.name; hit.ko = !!c.ko; hit.strict = c.strict !== false;
68
      // 연결된 채널 이름이 예상과 다르면(엉뚱한 채널) 쓰지 않아요
69
      hit.bad = !!(c.expect && !c.expect.test(hit.realTitle));
70
      store.push(hit);
71
      if (!hit.bad) out.push(hit);
72
    }
73
    safeSet(LS.ch, JSON.stringify(store));
74
    return out;
75
  }
76

77
  // ---- 영상 정보 가져오기 + 걸러내기 (채널 영상, 검색 영상 공통) ----
78
  function parseDur(iso) {
79
    const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso || "");
80
    if (!m) return 0;
81
    return (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0);
82
  }
83
  function fmtDur(s) {
84
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
85
    const p = (n) => String(n).padStart(2, "0");
86
    return h ? `${h}:${p(m)}:${p(x)}` : `${m}:${p(x)}`;
87
  }
88

89
  // metaOf(id) → { name, ko, strict, trusted, topic }
90
  async function details(ids, metaOf) {
91
    const out = [];
92
    for (let i = 0; i < ids.length; i += 50) {
93
      const r = await api("videos", { part: "snippet,contentDetails,status", id: ids.slice(i, i + 50).join(",") });
94
      for (const v of r.items) {
95
        const m = metaOf(v.id);
96
        const sec = parseDur(v.contentDetails.duration);
97
        if (!v.status.embeddable || v.status.privacyStatus !== "public") continue;
98
        if (v.snippet.liveBroadcastContent !== "none" || sec < MIN_SEC) continue;
99
        const tags = (v.snippet.tags || []).join(" ");
100
        const head = v.snippet.title + " " + tags;
101
        // 1) 아이들에게 맞지 않는 단어가 있으면 무조건 제외
102
        if (BLOCK.test(head + " " + (v.snippet.description || "").slice(0, 300))) continue;
103
        // 2) 자연/동물/우주 관련 단어가 제목·태그에 있어야 통과
104
        if (m.strict && !NATURE.test(head)) continue;
105
        // 3) 모르는 채널의 영상은 자극적인 제목도 제외
106
        if (!m.trusted && CLICK.test(v.snippet.title)) continue;
107
        const lang = (v.snippet.defaultAudioLanguage || v.snippet.defaultLanguage || "").toLowerCase();
108
        out.push({
109
          id: v.id, title: v.snippet.title, channel: m.name || v.snippet.channelTitle, sec,
110
          pub: v.snippet.publishedAt,
111
          thumb: (v.snippet.thumbnails.medium || v.snippet.thumbnails.default).url,
112
          ko: !!m.ko || lang.startsWith("ko") || HANGUL.test(v.snippet.title),
113
          trusted: !!m.trusted, topic: m.topic || "",
114
          text: v.snippet.title + " " + (v.snippet.description || "").slice(0, 300),
115
        });
116
      }
117
    }
118
    return out;
119
  }
120

121
  async function fetchChannelVideos(chs) {
122
    const lists = await Promise.allSettled(
123
      chs.map((c) => api("playlistItems", { part: "contentDetails", playlistId: c.uploads, maxResults: 40 }).then((r) => ({ c, ids: r.items.map((i) => i.contentDetails.videoId) })))
124
    );
125
    const byId = new Map();
126
    for (const l of lists) if (l.status === "fulfilled") for (const id of l.value.ids) byId.set(id, l.value.c);
127
    if (!byId.size && lists.some((l) => l.status === "rejected")) throw lists.find((l) => l.status === "rejected").reason;
128
    return details([...byId.keys()], (id) => {
129
      const c = byId.get(id);
130
      return { name: c.name, ko: c.ko, strict: c.strict, trusted: true };
131
    });
132
  }
133

134
  // ---- 자동 검색: 동물/식물/공룡/우주/지역 이름으로 앱이 알아서 검색 ----
135
  async function searchVideos() {
136
    const cached = readJSON(LS.srch);
137
    if (cached?.v && Date.now() - cached.t < SEARCH_TTL) return cached.v;
138
    const jobs = [];
139
    for (const t of window.SEARCH_TOPICS) for (const q of t.q) jobs.push({ topic: t.id, q });
140
    const found = new Map(); // 영상 id → 주제
141
    let quotaHit = false, failed = 0;
142
    for (let i = 0; i < jobs.length && !quotaHit; i += 6) {
143
      const rs = await Promise.allSettled(
144
        jobs.slice(i, i + 6).map((j) =>
145
          api("search", {
146
            part: "snippet", type: "video", q: j.q, maxResults: 10,
147
            videoEmbeddable: "true", safeSearch: "strict", relevanceLanguage: "ko", regionCode: "KR",
148
          }).then((r) => ({ j, ids: r.items.map((it) => it.id.videoId).filter(Boolean) }))
149
        )
150
      );
151
      for (const r of rs) {
152
        if (r.status === "fulfilled") { for (const id of r.value.ids) if (!found.has(id)) found.set(id, r.value.j.topic); }
153
        else if (r.reason?.quota) quotaHit = true;
154
        else failed++;
155
      }
156
    }
157
    if (!found.size) throw new Error("검색 결과를 못 가져왔어요");
158
    const list = await details([...found.keys()], (id) => ({ strict: true, trusted: false, topic: found.get(id) }));
159
    // 사용량 초과나 많은 실패가 있었으면 저장하지 않아서 다음에 다시 시도해요
160
    if (!quotaHit && failed < jobs.length / 3) safeSet(LS.srch, JSON.stringify({ t: Date.now(), v: list }));
161
    return list;
162
  }
163

164
  function mergeSort(a, b) {
165
    const map = new Map();
166
    for (const v of a) map.set(v.id, v);           // 믿을 만한 채널 영상이 우선
167
    for (const v of b) if (!map.has(v.id)) map.set(v.id, v);
168
    return [...map.values()].sort((x, y) => (y.ko - x.ko) || (y.trusted - x.trusted) || (y.pub > x.pub ? 1 : -1));
169
  }
170

171
  async function load(force) {
172
    const cached = readJSON(LS.vid);
173
    if (!force && cached && Date.now() - cached.t < TTL && cached.v?.length) {
174
      videos = cached.v; render(); return;
175
    }
176
    if (!KEY) { showSetup(); return; }
177
    setStatus("영상 목록을 불러오는 중… 🌱\n처음에는 1~2분 걸릴 수 있어요.");
178
    try {
179
      const channels = await ensureChannels();
180
      let a = [], b = [], err = null;
181
      try { a = await fetchChannelVideos(channels); } catch (e) { err = e; }
182
      try { b = await searchVideos(); } catch (e) { err = err || e; }
183
      if (!a.length && !b.length) throw err || new Error("보여줄 영상이 없어요");
184
      videos = mergeSort(a, b);
185
      safeSet(LS.vid, JSON.stringify({ t: Date.now(), v: videos }));
186
      render();
187
    } catch (e) {
188
      if (cached?.v?.length) { videos = cached.v; render(); setStatus("새로 불러오지 못해서 저장된 목록을 보여줘요.\n(" + e.message + ")", true); return; }
189
      setStatus(e.quota ? "오늘 사용량을 다 썼어요. 내일 다시 열어보세요." : "불러오기 실패: " + e.message + "\n설정(⚙️)에서 API 키를 확인해 주세요.");
190
    }
191
  }
192

193
  // ---- 화면 ----
194
  function setStatus(t, keepGrid) {
195
    $("status").textContent = t || "";
196
    $("status").style.whiteSpace = "pre-line";
197
    if (!keepGrid) { $("grid").innerHTML = ""; $("more").hidden = true; }
198
  }
199

200
  function showSetup() {
201
    $("grid").innerHTML = ""; $("more").hidden = true;
202
    const s = $("status"); s.textContent = "";
203
    s.innerHTML = `<div class="setup"><b>처음 한 번만 설정해요 (부모님이 해주세요)</b><ol>
204
      <li>컴퓨터나 폰에서 <b>console.cloud.google.com</b> 접속 → 새 프로젝트</li>
205
      <li>"YouTube Data API v3"를 사용 설정</li>
206
      <li>사용자 인증 정보 → <b>API 키</b> 만들기 (무료)</li>
207
      <li>오른쪽 위 ⚙️ 설정에 키를 붙여넣고 저장</li></ol></div>`;
208
  }
209

210
  function tabs() {
211
    $("tabs").innerHTML = "";
212
    for (const c of window.CATEGORIES) {
213
      const b = document.createElement("button");
214
      b.textContent = c.icon + " " + c.label;
215
      if (c.id === cat) b.className = "on";
216
      b.onclick = () => { cat = c.id; shown = PAGE; render(); };
217
      $("tabs").append(b);
218
    }
219
  }
220

221
  function render() {
222
    tabs();
223
    $("koOnly").setAttribute("aria-pressed", koOnly);
224
    const def = window.CATEGORIES.find((c) => c.id === cat);
225
    // 검색으로 찾은 영상은 검색한 주제로, 채널 영상은 제목 키워드로 탭을 나눠요
226
    const inTab = (v) => def.id === "all" || (v.topic ? v.topic === def.id : !!def.re && def.re.test(v.text));
227
    const list = videos.filter((v) => (!koOnly || v.ko) && inTab(v));
228
    $("grid").innerHTML = "";
229
    if (!list.length) { setStatus(videos.length ? "이 주제의 영상이 아직 없어요." : "영상이 없어요."); return; }
230
    setStatus("");
231
    const frag = document.createDocumentFragment();
232
    for (const v of list.slice(0, shown)) {
233
      const d = document.createElement("div");
234
      d.className = "card";
235
      d.innerHTML = `<div class="thumb"><img loading="lazy" alt=""><span class="dur"></span>${v.ko ? '<span class="ko">한국어</span>' : ""}</div><div class="meta"><b></b><small></small></div>`;
236
      d.querySelector("img").src = v.thumb;
237
      d.querySelector(".dur").textContent = fmtDur(v.sec);
238
      d.querySelector("b").textContent = v.title;
239
      d.querySelector("small").textContent = v.channel;
240
      d.onclick = () => play(v);
241
      frag.append(d);
242
    }
243
    $("grid").append(frag);
244
    $("more").hidden = list.length <= shown;
245
  }
246

247
  function play(v) {
248
    $("ytframe").src = `https://www.youtube-nocookie.com/embed/${v.id}?rel=0&modestbranding=1&playsinline=1&autoplay=1`;
249
    $("playerTitle").textContent = v.title;
250
    $("player").hidden = false;
251
  }
252
  function stop() { $("ytframe").src = "about:blank"; $("player").hidden = true; }
253

254
  // ---- 설정 (간단한 덧셈 문제로 아이가 못 열게) ----
255
  function openSettings() {
256
    const a = 3 + Math.floor(Math.random() * 7), b = 4 + Math.floor(Math.random() * 6);
257
    if (String(prompt(`부모님 확인: ${a} + ${b} = ?`)).trim() !== String(a + b)) return;
258
    $("keyInput").value = KEY;
259
    const ul = $("chList"); ul.innerHTML = "";
260
    const chs = readJSON(LS.ch) || [];
261
    if (!chs.length) ul.innerHTML = "<li>아직 연결된 채널이 없어요.</li>";
262
    for (const c of chs) { const li = document.createElement("li"); li.textContent = `${c.name} → ${c.realTitle}${c.bad ? "  ❌ 이름이 달라서 제외됨" : ""}`; ul.append(li); }
263
    $("settings").hidden = false;
264
  }
265

266
  $("settingsBtn").onclick = openSettings;
267
  $("closeSettings").onclick = () => ($("settings").hidden = true);
268
  $("saveKey").onclick = () => {
269
    KEY = $("keyInput").value.trim(); safeSet(LS.key, KEY);
270
    $("settings").hidden = true; load(true);
271
  };
272
  // 캐시 지우기는 검색 결과(하루 1회)는 남겨요. 사용량을 아끼기 위해서예요.
273
  $("clearCache").onclick = () => { safeDel(LS.vid); safeDel(LS.ch); $("settings").hidden = true; load(true); };
274
  $("refresh").onclick = () => load(true);
275
  $("closePlayer").onclick = stop;
276
  $("more").onclick = () => { shown += PAGE; render(); };
277
  $("koOnly").onclick = () => { koOnly = !koOnly; safeSet(LS.ko, koOnly ? "1" : "0"); shown = PAGE; render(); };
278

279
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
280
  tabs();
281
  load(false);
282
})();
283
