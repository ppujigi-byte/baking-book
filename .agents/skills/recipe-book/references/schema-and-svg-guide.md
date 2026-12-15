# `recipes.js` 데이터 스키마 & SVG 도해 제작 가이드

## 1. `recipes.js` 레시피 객체 표준 스키마

```javascript
{
  id: "creator-recipe-slug-af",          // 고유 영문 슬러그 (URL 해시 #recipe=<id>에 사용)
  title: "레시피 제목 (스팀쿡 플러스 15L)",
  category: "저당·구움과자",              // 예: "하드·바게트", "무반죽·식사빵", "무오븐·건강빵", "저당·구움과자", "슈·구움디저트", "식단·요리"
  subtitle: "핵심 특징과 식감을 요약한 한 줄 설명",
  yieldText: "기준 분량 안내 (예: 6개 분량 · 총 가루량 180g 기준)",
  addedAt: "YYYY-MM-DD",

  // 선택 라벨 커스터마이징 (생략 시 기본 베이킹 라벨 적용)
  flourInputLabel: "총 가루량 기준 환산",  // 요리일 경우 "닭가슴살 무게 기준 환산" 등
  baseBadgeLabel: "기준",                // 카드 하단 알약 배지 접두어 (예: "아몬드가루", "닭가슴살")
  totalWeightLabel: "반죽 총량",          // 요리일 경우 "총 재료 중량"
  processTitle: "단계별 제조 공정",       // 요리일 경우 "단계별 조리 공정"
  logsTitle: "베이킹 실습 노트",          // 요리일 경우 "조리 실습 노트"

  // 썸네일 & 출처 (유튜브 레시피는 youtubeId만 넣으면 커버와 링크 자동 생성)
  youtubeId: "11자리유튜브ID",            // 자체 레시피면 생략하고 coverImage 지정
  coverImage: "./images/<slug>/cover.svg", // youtubeId가 없을 때 지정
  source: {
    type: "youtube",                     // "youtube" | "web" | "custom"
    label: "채널명 원본 영상 (스팀쿡 플러스 15L 맞춤 보정)"
    // 외부 웹 글일 때만 url 필드 추가
  },

  // 상단 핵심 요약 카드 (6개 권장, 온도/굽기 핵심 항목에 highlight: true)
  specItems: [
    { label: "기기 모드 · 위치", value: "수동 [에어프라이] (스팀 OFF) · 제일 아랫단", highlight: false },
    { label: "스팀쿡 본 굽기", value: "160℃ · 12분", highlight: true }
  ],

  // 재료 배합표 그룹
  ingredientGroups: [
    {
      groupName: "본반죽 (6개 분량)",
      items: [
        { name: "강력분", amount: 400, unit: "g", isFlour: true, note: "선택 메모" },
        { name: "물", amount: 310, unit: "g", isFlour: false },
        { name: "설탕", amount: 24, unit: "g", isFlour: false },
        { name: "↳ 대체당: 가루형 알룰로스 (설탕 대체 시)", amount: 30, unit: "g", isFlour: false, excludeFromTotal: true, note: "굽기 온도 10~15℃ 하향" },
        { name: "덧가루 (선택)", amount: null, unit: "약간", isFlour: false, excludeFromTotal: true }
      ]
    }
  ],

  // 단계별 공정 (본문 내 재료 및 대체당 수치는 반드시 {{재료명|수치|단위}} 토큰 사용)
  steps: [
    {
      stage: "단계 제목",
      detail: "볼에 {{강력분|400|g}}, {{설탕|24|g}}(대체당 시 {{가루형 알룰로스|30|g}}), {{물|310|g}}을 넣고 섞어 {{|6|등분}}합니다.",
      image: "./images/<slug>/step-1.svg",
      imageCaption: "도해 하단 한 줄 요약 캡션",
      videoClip: {                       // 유튜브 원본이 있을 때만 포함
        videoId: "11자리유튜브ID",
        startSec: 25,
        label: "00:25 반죽 혼합 장면"
      }
    }
  ],

  tipsTitle: "스팀쿡 플러스 15L 맞춤 주의사항 & 보관 팁",
  tips: [
    "**소제목 강조**: 설명 본문 텍스트..."
  ],

  // 실습 노트 (기록이 있을 때만 포함, 최신 회차가 맨 앞)
  bakingLogs: []
}
```

## 2. 단계별 SVG 도해 (`step-N.svg`) 표준 레이아웃

- **크기**: `viewBox="0 0 640 260"`
- **배경**: `<rect width="640" height="260" rx="18" fill="#FAF6F0"/>`
- **2단 분할 카드형**:
  - 왼쪽 카드: `x="20" y="20" width="292" height="220" rx="14" fill="#FFFFFF" stroke="#E6DDD0" stroke-width="1.5"`
  - 중앙 화살표: `M320 130h20` (`stroke="#B85D19" stroke-width="3"`)
  - 오른쪽 카드: `x="348" y="20" width="272" height="220" rx="14" fill="#FFFFFF" stroke="#E6DDD0" stroke-width="1.5"`
- **3단 분할 카드형** (굽기 → 식힘 → 보관 등 3연속 동작):
  - 1칸 `x="18" width="192"`, 2칸 `x="224" width="192"`, 3칸 `x="430" width="192"` (`y="20" height="220" rx="14"`)
- **폰트**: `font-family="Pretendard, -apple-system, sans-serif"` (특수기호 `&`는 반드시 `&amp;`로 이스케이프)

## 3. 자체 레시피 대표 커버 (`cover.svg`) 표준 레이아웃

- **크기**: `viewBox="0 0 640 360"`
- 좌측에 카테고리 알약 태그, 큰 제목(30~31px bold), 부제/핵심 배합, 하단 핵심 스펙 배지 2개 배치
- 우측(`cx="486"`)에 완성 요리·빵 일러스트 배치
