/**
 * 제빵 레시피 데이터 파일 (읽기 전용 사이트용)
 * - 제미나이 대화창에 레시피 사진, 유튜브 주소, 웹 링크를 전달하면 이 배열에 새 레시피가 추가됩니다.
 * - isFlour: true 로 지정된 재료들의 합계가 '총 가루량(g)' 기준 환산의 기준점이 됩니다.
 */
window.RECIPES_DATA = [
  {
    id: "tangzhong-milk-loaf",
    title: "탕종 우유 식빵",
    category: "식빵·모닝빵",
    subtitle: "탕종으로 수분감을 가둬 다음 날까지 결대로 촉촉하게 찢어지는 기본 산형 식빵",
    yieldText: "옥수수 식빵틀 1개 분량 (총 가루량 300g)",
    addedAt: "2026-11-29",
    isSample: true,
    source: {
      type: "sample",
      label: "기본 샘플 레시피",
      url: ""
    },
    specs: {
      doughTemp: "25~26℃",
      firstFerment: "27~28℃ · 50~60분 (부피 2.5배)",
      benchTime: "실온 15~20분",
      secondFerment: "32~35℃ · 45~55분 (틀 아래 1cm)",
      preheatOven: "190℃ 예열",
      bakeOven: "175~180℃ · 28~32분"
    },
    ingredientGroups: [
      {
        groupName: "탕종 (사전 호화 반죽)",
        items: [
          { name: "강력분", amount: 20, unit: "g", isFlour: true, note: "총 가루량의 약 6.7%" },
          { name: "물", amount: 100, unit: "g", isFlour: false, note: "약불에서 65℃ 호화 후 냉각" }
        ]
      },
      {
        groupName: "본반죽",
        items: [
          { name: "강력분", amount: 280, unit: "g", isFlour: true },
          { name: "설탕", amount: 24, unit: "g", isFlour: false },
          { name: "소금", amount: 6, unit: "g", isFlour: false },
          { name: "인스턴트 드라이이스트", amount: 5, unit: "g", isFlour: false },
          { name: "우유", amount: 135, unit: "g", isFlour: false, note: "계절에 따라 온도 조절" },
          { name: "꿀 (또는 물엿)", amount: 10, unit: "g", isFlour: false, note: "보습력 보강" },
          { name: "무염버터", amount: 24, unit: "g", isFlour: false, note: "실온 연화" }
        ]
      }
    ],
    steps: [
      {
        stage: "탕종 제조 및 식히기",
        detail: "냄비에 분량의 강력분과 물을 풀어 거품기로 잘 섞은 뒤, 약불에서 계속 저으며 65℃ 전후(바닥에 저은 자국이 남는 농도)까지 호화시킵니다. 윗면에 랩을 밀착해 실온 이하로 완전히 식혀 준비합니다."
      },
      {
        stage: "본반죽 믹싱",
        detail: "무염버터를 제외한 본반죽 재료와 식혀둔 탕종 전량을 믹싱볼에 넣고 한 덩어리로 뭉칩니다. 클린업 단계에서 실온 버터를 투입하고 얇고 투명한 글루텐 막(90% 이상)이 형성될 때까지 치대어 25~26℃로 반죽을 마무리합니다."
      },
      {
        stage: "1차 발효",
        detail: "매끈하게 둥글리기한 반죽을 볼에 담고 27~28℃, 습도 75% 환경에서 50~60분간 부피가 약 2.5배가 될 때까지 발효합니다. 손가락에 덧가루를 묻혀 찔렀을 때 구멍이 서서히 아주 살짝 오므라들면 완료입니다."
      },
      {
        stage: "분할 및 벤치타임",
        detail: "반죽의 가스를 가볍게 빼고 3등분(개당 약 200g) 또는 2등분하여 매끈하게 둥글립니다. 반죽 표면이 마르지 않게 덮고 실온에서 15~20분간 중간 발효(벤치타임)를 진행합니다."
      },
      {
        stage: "삼절접기 성형 및 패닝",
        detail: "밀대로 반죽을 타원형으로 밀어 기포를 정리한 뒤 양옆을 3겹으로 접고 위에서 아래로 촘촘하되 너무 조이지 않게 돌돌 말아 이음매를 꼬집어 닫습니다. 같은 방향으로 식빵틀에 나란히 패닝합니다."
      },
      {
        stage: "2차 발효 및 굽기",
        detail: "32~35℃, 습도 80%에서 반죽 가장 높은 부분이 식빵틀 테두리 아래 1cm 지점에 올라올 때까지 45~55분간 발효합니다. 190℃로 예열한 오븐에 넣고 175~180℃로 낮춰 28~32분 구운 뒤, 틀째 바닥에 한 번 내리쳐 수증기를 빼고 식힘망으로 옮깁니다."
      }
    ],
    tips: [
      "탕종은 최소 1시간 이상 충분히 식혀서 넣어야 본반죽 온도가 과하게 올라가지 않습니다. 전날 미리 만들어 냉장 보관 후 실온에 30분 꺼내두면 더 편합니다.",
      "윗면 색이 구움 초반 15분 만에 진하게 나면 알루미늄 호일을 가볍게 덮어 윗면 탄화를 막아주세요."
    ]
  },
  {
    id: "crispy-shio-pan",
    title: "소금빵 (시오빵)",
    category: "조리·간식빵",
    subtitle: "버터가 녹아 구워진 바삭한 바닥면과 쫄깃한 속결이 조화로운 대표 데일리 빵",
    yieldText: "6개 분량 (개당 약 70g 분할 · 총 가루량 250g)",
    addedAt: "2026-11-29",
    isSample: true,
    source: {
      type: "sample",
      label: "기본 샘플 레시피",
      url: ""
    },
    specs: {
      doughTemp: "24~25℃",
      firstFerment: "27℃ · 50~60분 (약 2배)",
      benchTime: "실온 15~20분 (원뿔 모양 성형 후)",
      secondFerment: "28~29℃ · 40~50분 (30℃ 초과 금지)",
      preheatOven: "230℃ 예열",
      bakeOven: "205~210℃ · 13~15분 (초반 스팀 권장)"
    },
    ingredientGroups: [
      {
        groupName: "본반죽",
        items: [
          { name: "강력분", amount: 200, unit: "g", isFlour: true },
          { name: "박력분 (또는 중력분)", amount: 50, unit: "g", isFlour: true, note: "크러스트의 가벼운 바삭함 부여" },
          { name: "설탕", amount: 15, unit: "g", isFlour: false },
          { name: "소금", amount: 5, unit: "g", isFlour: false },
          { name: "인스턴트 드라이이스트", amount: 4, unit: "g", isFlour: false },
          { name: "미지근한 물", amount: 110, unit: "g", isFlour: false },
          { name: "우유", amount: 55, unit: "g", isFlour: false },
          { name: "무염버터 (반죽용)", amount: 15, unit: "g", isFlour: false, note: "실온 연화" }
        ]
      },
      {
        groupName: "충전 및 토핑",
        items: [
          { name: "가염버터 (충전 스틱)", amount: 60, unit: "g", isFlour: false, note: "10g씩 6조각 · 사용 직전까지 냉장" },
          { name: "펄솔트 또는 말돈 소금", amount: 3, unit: "g", isFlour: false, note: "개당 약 0.5g 윗면 토핑" }
        ]
      }
    ],
    steps: [
      {
        stage: "반죽 및 1차 발효",
        detail: "반죽용 무염버터를 제외한 본반죽 재료를 섞어 글루텐을 잡은 뒤 버터를 넣고 매끈하게 믹싱합니다(글루텐 80~85%, 완성 온도 24~25℃). 볼에 담아 27℃에서 50~60분간 2배 부피로 1차 발효합니다."
      },
      {
        stage: "분할 및 올챙이(원뿔) 예비 성형",
        detail: "반죽을 6등분(개당 약 74g)하여 둥글린 뒤 손바닥 한쪽 날로 굴려 길이 10cm 정도의 물방울(원뿔) 모양으로 예비 성형합니다. 덮개를 덮어 실온에서 15~20분간 벤치타임을 줍니다."
      },
      {
        stage: "밀어펴기 및 가염버터 감싸기",
        detail: "넓은 머리를 위쪽으로 두고 길이 28~30cm의 긴 이등변삼각형으로 얇게 밀어 폅니다. 가장 넓은 윗부분에 차가운 가염버터(10g)를 올리고 버터가 옆으로 빠지지 않게 양끝을 살짝 감싸며 아래로 또르르 말아 내려 이음매를 바닥에 둡니다."
      },
      {
        stage: "저온 2차 발효",
        detail: "충전된 가염버터가 녹지 않도록 반드시 28~29℃ 이하에서 40~50분간 2차 발효합니다. 반죽 결이 도톰하게 부풀고 팬을 흔들었을 때 말랑하게 흔들리면 적정 발효입니다."
      },
      {
        stage: "분무 및 고온 굽기",
        detail: "굽기 직전 반죽 표면에 분무기로 물을 골고루 뿌리고 중앙에 소금을 소량 올립니다. 230℃로 충분히 예열된 오븐에 넣고 205~210℃에서 13~15분간 바닥면이 흘러나온 버터에 튀겨지듯 노릇해질 때까지 굽습니다."
      }
    ],
    tips: [
      "2차 발효 온도가 30℃를 넘으면 굽기도 전에 버터가 밖으로 새어 나와 속 동굴이 생기지 않고 바닥만 기름져집니다.",
      "오븐에서 꺼낸 직후 팬에 고인 버터 기름에서 바로 식힘망으로 옮겨야 바닥의 바삭한 식감이 눅눅해지지 않습니다."
    ]
  }
];
