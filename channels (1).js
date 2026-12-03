// 보여줄 채널 목록입니다. 채널을 추가/삭제하려면 이 파일만 고치면 돼요.
// - name: 화면에 표시할 이름
// - query: 채널을 찾을 검색어 (처음 한 번만 검색해서 저장해요)
// - handle / id: (선택) 정확히 아는 경우 적어두세요. 검색보다 정확해요.
// - ko: 한국어 채널이면 true (목록에서 먼저 보여줘요)
// - expect: 연결된 채널 이름이 이 패턴과 맞지 않으면 그 채널은 쓰지 않아요. (엉뚱한 채널 방지)
// - strict: true면 제목에 자연/동물 관련 단어가 있는 영상만 보여줘요. (여러 장르를 올리는 방송사 채널용)
// 설정(⚙️) 화면에서 실제로 어떤 채널이 연결됐는지 확인할 수 있어요.
window.CHANNELS = [
  { name: "EBS 다큐", handle: "@EBSDocumentary", expect: /EBS/i, ko: true, strict: true },
  { name: "EBS 사이언스", query: "EBS 컬렉션 사이언스", expect: /EBS/i, ko: true, strict: true },
  { name: "KBS 다큐", query: "KBS 다큐", expect: /KBS/i, ko: true, strict: true },
  { name: "MBC 다큐", query: "MBC 다큐", expect: /MBC/i, ko: true, strict: true },
  { name: "SBS 동물농장", query: "SBS 동물농장 애니멀봐", expect: /SBS|동물농장|애니멀/i, ko: true, strict: true },
  { name: "내셔널지오그래픽 코리아", query: "National Geographic Korea", expect: /National Geographic|내셔널/i, ko: true, strict: true },
  { name: "BBC Earth", id: "UCwmZiChSryoWQCZMIQezgTg", expect: /BBC Earth/i, ko: false, strict: false },
  { name: "Nat Geo WILD", query: "Nat Geo WILD", expect: /Nat Geo|National Geographic/i, ko: false, strict: true },
  { name: "Discovery", query: "Discovery", expect: /Discovery/i, ko: false, strict: true },
  { name: "Smithsonian Channel", query: "Smithsonian Channel", expect: /Smithsonian/i, ko: false, strict: true },
  { name: "PBS Nature", query: "PBS Nature", expect: /PBS|Nature/i, ko: false, strict: true },
];

// 이 단어가 제목/태그/설명에 있으면 어떤 채널이든 무조건 숨겨요. (아이들에게 맞지 않는 내용)
window.BLOCK_RE = new RegExp(
  [
    "불륜|외도|이혼|혼외|가족관계등록|막장|시댁|남편|연애|결혼|사건|살인사건|살인마|살인범|범죄|폭행|학대|성폭|성범죄|변태|야동|19금|섹스|마약|도박|자살|자해|극단적 선택|우울증|왕따|학교폭력|가정폭력|음주|담배|테러|괴담|사기꾼|재판|소송",
    "porn|nude|sexual|murder|suicide|\\brape\\b|casino|gambling|erotic|\\bsex\\b|\\bdrugs?\\b|cheating|\\baffair\\b|divorce",
  ].join("|"),
  "i"
);

// strict 채널은 제목/태그에 이 단어가 하나라도 있어야 보여줘요. (자연/동물/과학 주제)
window.NATURE_RE = new RegExp(
  [
    "대자연|자연의|자연사|자연 다큐|생태|야생|동물|식물|곤충|바다|해양|숲|산림|정글|초원|사막|극지|남극|북극|화산|지구|우주|행성|공룡|화석|선사시대",
    "고래|상어|돌고래|펭귄|사자|호랑이|표범|치타|코끼리|기린|하마|코뿔소|악어|도마뱀|거북|개구리|조류|철새|텃새|독수리|올빼미|부엉이|늑대|여우|원숭이|침팬지|고릴라|오랑우탄|판다|캥거루|코알라|문어|오징어|해파리|산호|물고기|나비|꿀벌|말벌|벌집|개미|거미|꽃|나무|씨앗|버섯|빙하|폭포|새끼|강아지|고양이|반려동물|애니멀|동물농장",
    "nature|wildlife|\\bwild\\b|animal|planet earth|ocean|\\bsea\\b|marine|reef|forest|jungle|rainforest|savanna|safari|desert|arctic|antarctic|polar|glacier|volcano|dinosaur|fossil|prehistoric",
    "whale|shark|dolphin|penguin|\\blions?\\b|tigers?|leopard|cheetah|elephant|giraffe|hippo|rhino|crocodile|alligator|snake|lizard|turtle|tortoise|\\bfrogs?\\b|\\bbirds?\\b|eagle|\\bowls?\\b|\\bbears?\\b|wolf|wolves|\\bfox|monkey|\\bape|chimp|gorilla|orangutan|panda|kangaroo|koala|octopus|squid|jellyfish|coral|\\bfish|insect|butterfl|\\bbees?\\b|\\bants?\\b|spider|beetle|flower|\\bplants?\\b|\\btrees?\\b|mushroom|river|waterfall|creature|species|predator|\\bprey\\b|\\bcubs?\\b|\\bpups?\\b|\\bspace\\b|planet|universe|galaxy|\\bearth\\b|\\bpets?\\b|\\bdogs?\\b|\\bcats?\\b|puppy|kitten",
  ].join("|"),
  "i"
);

// 주제 탭: 제목/설명에 키워드가 있으면 해당 탭에 나와요.
window.CATEGORIES = [
  { id: "all", label: "전체", icon: "🌍" },
  { id: "animal", label: "동물", icon: "🦁", re: /동물|사자|호랑이|코끼리|곰|늑대|원숭이|고릴라|새|조류|animal|wildlife|lion|tiger|elephant|bear|wolf|monkey|ape|bird|predator|safari/i },
  { id: "plant", label: "식물", icon: "🌳", re: /식물|나무|숲|꽃|정글|plant|tree|forest|flower|jungle|garden|rainforest/i },
  { id: "dino", label: "공룡", icon: "🦖", re: /공룡|화석|선사|쥐라기|dinosaur|fossil|prehistoric|jurassic|t-?rex/i },
  { id: "sea", label: "바다", icon: "🐳", re: /바다|해양|고래|상어|물고기|산호|ocean|sea|whale|shark|fish|coral|dolphin|marine|reef/i },
  { id: "insect", label: "곤충", icon: "🐞", re: /곤충|벌레|개미|나비|꿀벌|거미|insect|bug|ant|butterfly|bee|spider/i },
  { id: "space", label: "우주", icon: "🪐", re: /우주|행성|별|지구|화산|planet|space|universe|earth|volcano|solar/i },
];
