// 보여줄 채널 목록입니다. 채널을 추가/삭제하려면 이 파일만 고치면 돼요.
// - name: 화면에 표시할 이름
// - query: 채널을 찾을 검색어 (처음 한 번만 검색해서 저장해요)
// - handle: (선택) "@핸들"을 알면 적어두세요. 검색보다 정확해요.
// - id: (선택) 채널 ID(UC로 시작)를 알면 적어두세요. 가장 정확해요.
// - ko: 한국어 채널이면 true (목록에서 먼저 보여줘요)
// 설정 화면에서 실제로 어떤 채널이 연결됐는지 확인할 수 있어요.
window.CHANNELS = [
  { name: "EBS 다큐", query: "EBS 다큐", ko: true },
  { name: "KBS 다큐", query: "KBS 다큐", ko: true },
  { name: "MBC 다큐", query: "MBC 다큐", ko: true },
  { name: "SBS 다큐", query: "SBS 다큐", ko: true },
  { name: "내셔널지오그래픽 코리아", query: "National Geographic Korea", ko: true },
  { name: "BBC Earth", query: "BBC Earth", ko: false },
  { name: "Nat Geo WILD", query: "Nat Geo WILD", ko: false },
  { name: "Discovery", query: "Discovery", ko: false },
  { name: "Smithsonian Channel", query: "Smithsonian Channel", ko: false },
  { name: "PBS Nature", query: "PBS Nature", ko: false },
];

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
