# Google Antigravity 이전 및 사용 가이드

이 폴더(`~/작업폴더/제빵`)에 Google Antigravity가 자동으로 인식하는 **프로젝트 규칙(`GEMINI.md`)**, **전용 에이전트 스킬 2종(`.agents/skills/`)**, **자동 검증·배포 스크립트**가 모두 세팅되어 있습니다. 별도의 파일 복사나 서버 이전 없이 Antigravity에서 이 폴더만 열면 기존과 100% 동일한 작업 환경이 바로 이어집니다.

## 1. 준비된 Antigravity 전용 구성 파일

```text
~/작업폴더/제빵/
├── GEMINI.md                                         # [상시 규칙] 프로젝트 구조, 스팀쿡 15L(AV15F10WV)·스피드팟 보정 원칙
├── ANTIGRAVITY_GUIDE.md                              # 현재 안내 문서
└── .agents/
    └── skills/
        ├── recipe-book/                              # [스킬 1] 새 레시피 등록·수정·삭제 & SVG 도해 생성 (/recipe-book)
        │   ├── SKILL.md
        │   ├── references/
        │   │   └── schema-and-svg-guide.md           # recipes.js 스키마 및 SVG 규격 레퍼런스
        │   └── scripts/
        │       └── validate_and_deploy.sh            # 문법·누락 이미지 자동 검증 및 GitHub Pages 원클릭 배포
        └── practice-log/                             # [스킬 2] 실습 사진 압축 및 회차별 후기 등록 (/practice-log)
            ├── SKILL.md
            └── scripts/
                └── optimize_photo.sh                 # macOS sips 기반 1280px JPEG 압축 스크립트
```

## 2. Antigravity에서 바로 시작하는 방법

1. **폴더 열기**
   - **Antigravity 데스크톱 앱 / IDE**: 실행 후 `File → Open Folder`(폴더 열기)에서 `~/작업폴더/제빵`을 선택합니다.
   - **Antigravity CLI (`agy`) 사용 시**: 터미널에서 `cd ~/작업폴더/제빵 && agy`를 실행합니다.
2. **스킬 자동 인식 확인 (선택)**
   - 왼쪽 사이드바의 **Customizations → Installed** 메뉴(또는 채팅창에 `/` 입력)를 열면 `GEMINI.md` 상시 규칙과 `/recipe-book`, `/practice-log` 스킬이 워크스페이스 전용(Workspace)으로 자동 로드된 것을 확인할 수 있습니다.
3. **최초 1회 GitHub 동기화**
   - Antigravity 에이전트 채팅창에 아래와 같이 한 마디만 입력하면 현재 폴더의 무결성 검증부터 GitHub 푸시까지 바로 처리됩니다.
   - `"현재 레시피 북 상태 검증하고 미반영 변경사항 GitHub에 배포해줘"`

## 3. 상황별 프롬프트 예시 (그대로 말하거나 `/스킬명` 호출)

Antigravity는 프롬프트 내용을 보고 스킬을 자동 실행하며, 직접 `/recipe-book` 또는 `/practice-log` 슬래시 명령어를 붙여 호출할 수도 있습니다.

- **유튜브 / 쇼츠 레시피 추가할 때**
  - `"유튜브 링크(youtu.be/...) 레시피 북에 추가하고 배포해줘. 댓글 주의사항도 반영해줘."`
- **사진 / 스크린샷 / 손글씨 메모 레시피 추가할 때**
  - (안티그래비티 채팅창에 이미지 파일을 바로 드래그 앤 드롭한 뒤) `"이 레시피 추가하고 생략된 공정도 스팀쿡 15L 기준으로 상세히 채워서 배포해줘."`
- **직접 만든 실습 사진 & 후기 올릴 때 (구글 드라이브 거칠 필요 없음!)**
  - Antigravity는 맥 로컬 파일을 직접 읽을 수 있으므로 구글 드라이브를 거칠 필요 없이 **맥 `Downloads` 폴더나 사진 앱에서 꺼낸 사진을 채팅창에 바로 첨부**하면 됩니다.
  - `"/practice-log 오늘 모닝 미니 바게트 1회차 구웠어. (사진 첨부) 잘된 점은 크러스트가 파삭하게 터진 거고, 개선할 점은 다음엔 2분 덜 구워야겠어. 등록하고 배포해줘."`
- **레시피 수정 / 삭제할 때**
  - `"제육 풀드치킨에서 알룰로스를 85g으로 수정해서 배포해줘."`
  - `"OO 레시피는 목록이랑 이미지 폴더까지 깔끔하게 삭제하고 배포해줘."`

## 4. Antigravity로 옮겼을 때 좋아지는 점

1. **Git 푸시 승인 먹통 해결**: Antigravity 에이전트는 내장 터미널을 통해 `validate_and_deploy.sh`와 `git push`를 직접 실행하므로 기존 제미나이 앱에서 발생하던 원격 `[허용]` 버튼 끊김이나 본문 접힘 버그가 발생하지 않습니다.
2. **실습 사진 드래그 앤 드롭 직결**: 구글 드라이브 `제빵사진` 폴더를 거치지 않고 맥미니에 있는 사진 파일을 바로 끌어다 놓으면 `optimize_photo.sh`가 용량을 약 200KB로 줄여 `images/logs/`에 넣고 배포합니다.
3. **깨진 이미지·문법 오류 사전 차단**: 배포 직전 `validate_and_deploy.sh`가 macOS 내장 JavaScript 엔진으로 `recipes.js` 전체 문법, ID 중복 여부, 모든 SVG·사진 경로의 실제 파일 존재 여부를 자동 검사합니다.
