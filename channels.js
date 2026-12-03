// 보여줄 채널 목록입니다. 채널을 추가/삭제하려면 이 파일만 고치면 돼요.
2
// - name: 화면에 표시할 이름
3
// - query: 채널을 찾을 검색어 (처음 한 번만 검색해서 저장해요)
4
// - handle / id: (선택) 정확히 아는 경우 적어두세요. 검색보다 정확해요.
5
// - ko: 한국어 채널이면 true (목록에서 먼저 보여줘요)
6
// - expect: 연결된 채널 이름이 이 패턴과 맞지 않으면 그 채널은 쓰지 않아요. (엉뚱한 채널 방지)
7
// - strict: true면 제목에 자연/동물 관련 단어가 있는 영상만 보여줘요.
8
// 설정(⚙️) 화면에서 실제로 어떤 채널이 연결됐는지 확인할 수 있어요.
9
window.CHANNELS = [
10
  { name: "SBS 동물농장", query: "SBS 동물농장 애니멀봐", expect: /SBS|동물농장|애니멀/i, ko: true, strict: true },
11
  { name: "내셔널지오그래픽 코리아", query: "National Geographic Korea", expect: /National Geographic|내셔널/i, ko: true, strict: true },
12
  { name: "EBS 사이언스", query: "EBS 컬렉션 사이언스", expect: /EBS/i, ko: true, strict: true },
13
  { name: "BBC Earth", id: "UCwmZiChSryoWQCZMIQezgTg", expect: /BBC Earth/i, ko: false, strict: true },
14
  { name: "Nat Geo WILD", query: "Nat Geo WILD", expect: /Nat Geo|National Geographic/i, ko: false, strict: true },
15
  { name: "National Geographic Kids", query: "National Geographic Kids", expect: /National Geographic Kids/i, ko: false, strict: true },
16
  { name: "Animal Planet", query: "Animal Planet", expect: /Animal Planet/i, ko: false, strict: true },
17
  { name: "PBS Nature", query: "PBS Nature", expect: /PBS|Nature/i, ko: false, strict: true },
18
];
19

20
// 이 단어가 제목/태그/설명에 있으면 어떤 채널이든 무조건 숨겨요. (아이들에게 맞지 않는 내용)
21
window.BLOCK_RE = new RegExp(
22
  [
23
    "불륜|외도|이혼|혼외|가족관계등록|막장|시댁|남편|(?:^|[^가-힣])아내|(?:^|[^가-힣])부부싸움|연애|결혼|사건|살인사건|살인마|살인범|범죄|폭행|학대|성폭|성범죄|변태|야동|19금|섹스|마약|도박|자살|자해|극단적 선택|우울증|왕따|학교폭력|가정폭력|음주|담배|테러|괴담|사기꾼|재판|소송",
24
    "porn|nude|sexual|murder|suicide|\\brape\\b|casino|gambling|erotic|\\bsex\\b|\\bdrugs?\\b|cheating|\\baffair\\b|divorce",
25
  ].join("|"),
26
  "i"
27
);
28

29
// strict 채널은 제목/태그에 이 단어가 하나라도 있어야 보여줘요. (동물/식물/공룡/자연 주제)
30
window.NATURE_RE = new RegExp(
31
  [
32
    "대자연|자연의|자연사|자연 다큐|생태|야생|동물|식물|곤충|바다|해양|숲|산림|정글|초원|사막|극지|남극|북극|화산|공룡|화석|선사시대|우주|행성|은하|태양계|별자리|혜성|블랙홀|달 탐사",
33
    "고래|상어|돌고래|펭귄|사자|호랑이|표범|치타|코끼리|기린|하마|코뿔소|악어|도마뱀|거북|개구리|조류|철새|텃새|독수리|올빼미|부엉이|늑대|여우|원숭이|침팬지|고릴라|오랑우탄|판다|캥거루|코알라|문어|오징어|해파리|산호|물고기|나비|꿀벌|말벌|벌집|개미|거미|꽃|나무|씨앗|버섯|빙하|폭포|새끼|강아지|고양이|반려동물|애니멀|동물농장",
34
    "nature|wildlife|\\bwild\\b|animal|planet earth|ocean|\\bsea\\b|marine|reef|forest|jungle|rainforest|savanna|safari|desert|arctic|antarctic|polar|glacier|volcano|dinosaur|fossil|prehistoric|\\bspace\\b|planets?\\b|universe|galaxy|solar system|black hole|\\bcomets?\\b|\\bmoon\\b|\\bstars?\\b",
35
    "whale|shark|dolphin|penguin|\\blions?\\b|tigers?|leopard|cheetah|elephant|giraffe|hippo|rhino|crocodile|alligator|snake|lizard|turtle|tortoise|\\bfrogs?\\b|\\bbirds?\\b|eagle|\\bowls?\\b|\\bbears?\\b|wolf|wolves|\\bfox|monkey|\\bape|chimp|gorilla|orangutan|panda|kangaroo|koala|octopus|squid|jellyfish|coral|\\bfish|insect|butterfl|\\bbees?\\b|\\bants?\\b|spider|beetle|flower|\\bplants?\\b|\\btrees?\\b|mushroom|river|waterfall|creature|species|predator|\\bprey\\b|\\bcubs?\\b|\\bpups?\\b|\\bpets?\\b|\\bdogs?\\b|\\bcats?\\b|puppy|kitten",
36
  ].join("|"),
37
  "i"
38
);
39

40
// 앱이 알아서 검색하는 단어 목록이에요. (하루에 한 번만 검색해서 저장해요)
41
// 검색 한 번이 사용량 100을 써요. 하루 한도가 10,000이라서 전체 검색은 40개 안팎으로 유지하세요.
42
window.SEARCH_TOPICS = [
43
  { id: "animal", q: ["사자 다큐멘터리", "호랑이 다큐멘터리", "코끼리 다큐멘터리", "기린 하마 코뿔소 아프리카 동물", "치타 표범 야생", "늑대 곰 야생동물", "판다 다큐멘터리", "고릴라 침팬지 원숭이", "캥거루 코알라 호주 동물", "악어 뱀 파충류 다큐", "펭귄 다큐멘터리", "독수리 올빼미 새 다큐"] },
44
  { id: "sea", q: ["고래 다큐멘터리", "상어 다큐멘터리", "돌고래 바다 다큐", "문어 해파리 심해", "산호초 바다 생물"] },
45
  { id: "dino", q: ["공룡 다큐멘터리", "티라노사우루스 공룡", "트리케라톱스 벨로시랍토르", "익룡 선사시대 생물", "공룡 화석 발굴"] },
46
  { id: "plant", q: ["식물 다큐멘터리", "숲 생태 다큐", "정글 열대우림 다큐", "식충식물 신기한 식물", "꽃 피는 과정 자연"] },
47
  { id: "insect", q: ["곤충 다큐멘터리", "개미 꿀벌 다큐", "나비 거미 곤충 세계"] },
48
  { id: "space", q: ["우주 다큐멘터리", "태양계 행성 다큐", "블랙홀 은하 우주"] },
49
  { id: "explore", q: ["아마존 정글 탐험 다큐", "아프리카 사바나 다큐", "남극 북극 극지 다큐", "갈라파고스 제도 생물", "히말라야 자연 다큐", "알래스카 야생 다큐", "호주 아웃백 야생", "사막 생존 동물 다큐"] },
50
];
51

52
// 검색으로 찾은 (믿을 만한 채널이 아닌) 영상에서 자극적인 제목을 걸러요.
53
window.CLICKBAIT_RE = /충격|경악|소름|ㄷㄷ|난리|역대급|레전드|미쳤|실화|논란|공포|무서운|shocking|terrifying|nightmare|you won't believe/i;
54

55
// 주제 탭: 제목/설명에 키워드가 있으면 해당 탭에 나와요.
56
window.CATEGORIES = [
57
  { id: "all", label: "전체", icon: "🌍" },
58
  { id: "animal", label: "동물", icon: "🦁", re: /동물|사자|호랑이|코끼리|곰|늑대|원숭이|고릴라|조류|animal|wildlife|lion|tiger|elephant|\bbears?\b|wolf|monkey|\bapes?\b|\bbirds?\b|predator|safari/i },
59
  { id: "plant", label: "식물", icon: "🌳", re: /식물|나무|숲|꽃|정글|plant|tree|forest|flower|jungle|garden|rainforest/i },
60
  { id: "dino", label: "공룡", icon: "🦖", re: /공룡|화석|선사|쥐라기|dinosaur|fossil|prehistoric|jurassic|t-?rex/i },
61
  { id: "sea", label: "바다", icon: "🐳", re: /바다|해양|고래|상어|물고기|산호|ocean|\bsea\b|whale|shark|\bfish|coral|dolphin|marine|reef/i },
62
  { id: "insect", label: "곤충", icon: "🐞", re: /곤충|벌레|개미|나비|꿀벌|거미|insect|\bbugs?\b|\bants?\b|butterfl|\bbees?\b|spider/i },
63
  { id: "space", label: "우주", icon: "🪐", re: /우주|행성|은하|태양계|별자리|혜성|블랙홀|space|planet|universe|galaxy|solar system|black hole|comet|\bmoon\b|\bstars?\b/i },
64
  { id: "explore", label: "탐험", icon: "🧭", re: /아마존|사바나|남극|북극|갈라파고스|히말라야|알래스카|아프리카|호주|사막|amazon|savanna|antarctic|arctic|galapagos|himalaya|alaska|africa|australia|desert/i },
65
];
66
