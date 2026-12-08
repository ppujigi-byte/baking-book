---
name: practice-log
description: 직접 빵이나 요리를 만든 뒤 실습 사진과 회차별 후기(잘된 점, 다음번 개선할 점, 평점 배지)를 레시피 하단 실습 노트(bakingLogs)에 등록하고 사진을 최적화해 배포합니다.
---

# Practice Log Recorder (`practice-log`)

사용자가 레시피를 직접 실습한 뒤 사진 파일(로컬 경로, `~/Downloads`, 드래그 앤 드롭 이미지 등)과 후기를 전달하면 이미지를 가볍게 압축해 `images/logs/`에 저장하고 `recipes.js`의 해당 레시피 `bakingLogs` 배열에 추가합니다.

## 실행 절차 (Workflow)

### 1단계: 대상 레시피 확인 및 사진 압축 저장
1. `recipes.js`에서 사용자가 언급한 레시피의 `id`와 기존 `bakingLogs` 배열 길이(다음 회차 번호 계산용, 예: 기존 0개면 `"1회차"`)를 확인합니다.
2. 전달받은 원본 이미지가 있으면 번들 스크립트로 가로 최대 1280px, JPEG 품질 80%(약 150~250KB)로 최적화하여 `images/logs/<레시피슬러그>-<YYYYMMDD>-<번호>.jpg`에 저장합니다.

```bash
bash .agents/skills/practice-log/scripts/optimize_photo.sh "<원본이미지경로>" "images/logs/<슬러그>-<YYYYMMDD>-1.jpg"
```

### 2단계: `recipes.js`의 `bakingLogs` 업데이트
대상 레시피 객체에 `bakingLogs` 배열이 없으면 새로 만들고, 있으면 **배열 맨 앞(index 0)**에 최신 회차 객체를 추가합니다.

```javascript
bakingLogs: [
  {
    date: "YYYY-MM-DD",
    round: "1회차",
    rating: "성공", // 예: "대성공", "성공", "만족", "보완 필요"
    photos: ["./images/logs/<파일명>.jpg"],
    goodPoints: "잘된 점 요약 (**강조어** 사용 가능)",
    improvements: "다음번 개선할 점 (온도·시간·발효·간 조절 메모)",
    note: "추가 자유 메모 (선택)"
  }
]
```

### 3단계: 캐시 버전 갱신 및 배포
1. `sw.js` 첫 줄의 `CACHE_NAME` 버전을 `+1` 올립니다.
2. 검증 및 배포 스크립트를 실행합니다.

```bash
bash .agents/skills/recipe-book/scripts/validate_and_deploy.sh "<레시피명> <N>회차 실습 노트 등록"
```
