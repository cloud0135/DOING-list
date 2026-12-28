# DOING-list

Todo에 GitHub 공개 저장소를 연결해 진행 중인 개발 작업을 관리하는 웹 애플리케이션입니다.

## 현재 상태

- React, TypeScript, Vite 기반 프로젝트 구성이 완료되었습니다.
- Todo 생성·수정·삭제·완료와 비회원 `localStorage` 저장이 구현되어 있습니다.
- Supabase Todo 데이터 계층, GitHub OAuth 세션, 로그아웃, 로그인 후 로컬 Todo 이전 코드가 구현되어 있습니다.
- 실제 로그인 사용 전 Supabase 마이그레이션 적용과 GitHub Provider 설정이 필요합니다.
- GitHub 공개 저장소를 조회해 Todo에 연결할 수 있습니다.
- 연결한 공개 저장소의 Markdown을 분석해 체크리스트를 제안합니다.
- 설치 가능한 PWA와 오프라인 앱 셸이 구성되어 있습니다.
- PWA 설치 안내, 모바일 마감 알림, 알림 클릭 시 Todo 이동을 지원합니다.
- PC에서는 미니 모드(`/mini`)를 작은 별도 창으로 열 수 있습니다.
- 상단 설정에서 라이트·다크·시스템 테마와 디데이 알림 시작 시점(마감일 며칠 전), 반복 간격(며칠마다), 시·분을 직접 입력할 수 있습니다.

## 프로젝트 소개

DOING-list는 Todo 관리와 작업 진행 단계 확인을 중심으로 합니다.
개발자는 각 작업에 관련된 GitHub 저장소를 연결해 작업 맥락을 함께 관리할 수 있습니다.

1차 MVP에서는 GitHub로 로그인한 사용자의 공개 저장소를 조회하고, 원하는 저장소를 Todo에 연결하는 기능까지 구현합니다.
비공개 저장소 조회는 이후 도전 기능으로 확장합니다.

## 1차 MVP 범위

### Todo 기능

- Todo 생성, 수정, 삭제
- Todo 완료 처리
- 마감일 설정
- 마감일순(기본)과 이름순 정렬
- 기본 정렬에서는 오늘 이후 마감인 Todo, 마감일 없는 Todo, 기한이 지난 Todo 순으로 표시
- 오늘 메모를 사용자와 날짜별로 현재 브라우저에 저장하고 달력에서 이전 기록 열람
- 앱이 열려 있는 동안 브라우저 알림으로 마감 일정을 안내하며, 설정과 발송 기록은 현재 기기에 저장

### GitHub 기능

- GitHub 로그인
- 로그인한 사용자의 공개 레포 조회
- 레포 이름 검색
- Todo마다 GitHub 레포 하나 연결
- 연결한 레포의 GitHub 페이지 열기
- 연결된 레포 해제
- 연결된 레포 조회 및 분석
- GitHub 기여도 달력에서 최근 1년 활동 확인

## 현재 제외하는 기능

다음 기능은 1차 MVP 이후 확장합니다.

- 비공개 레포 조회
- Google 로그인
- Todo 공유
- 반복 일정
- 리스트 보기와 카드 보기 전환
- 오프라인 동기화

## 향후 확장 계획

### 비공개 레포 지원

비공개 레포 지원 시 GitHub App과 서버를 추가합니다.

- 사용자가 접근을 허용한 레포만 조회
- 레포 접근 권한 관리
- GitHub API 호출을 서버에서 처리
- 권한 해제와 접근 오류 처리

현재 공개 레포 기능과 이후 비공개 레포 기능을 분리할 수 있도록 GitHub API와 레포 선택 UI를 별도 모듈로 구성합니다.

### 추가 로그인 방식

Google 로그인을 추가할 수 있습니다. 다만 Google로 로그인한 사용자가 GitHub 레포 기능을 사용하려면 별도의 GitHub 계정 연결 과정이 필요합니다.

## 기술 스택

### 현재 구성

- React 19
- TypeScript 6
- Vite 8
- Vite PWA + Workbox
- React Router
- Tailwind CSS

### 인증, 데이터 및 분석

- Supabase Auth
- Supabase Database
- GitHub OAuth
- GitHub REST API 및 GraphQL API
- Node.js 분석 서버 및 Gemini API

### 배포 구성

- Google Cloud Platform
- Google Cloud Run
- Cloud Run 한 서비스에서 `dist` 정적 파일과 Node API를 함께 제공합니다.
- Gemini 키는 Cloud Run 런타임 Secret Manager로 주입합니다.

## 현재 폴더 구조

```text
DOING-list/
├─ docs/
├─ public/
├─ server/
├─ src/
│  ├─ components/
│  ├─ features/
│  ├─ lib/
│  ├─ pages/
│  ├─ App.tsx
│  ├─ index.css
│  └─ main.tsx
├─ supabase/
├─ index.html
├─ package.json
└─ vite.config.ts
```

## 주요 데이터 구조

Todo에는 GitHub 레포를 선택적으로 연결할 수 있도록 레포 정보 필드를 둡니다.

```text
todos
├─ id
├─ user_id
├─ title
├─ is_completed
├─ deadline
├─ created_at
├─ updated_at
├─ github_repository_id
├─ github_repository_name
├─ github_repository_owner
├─ github_repository_url
└─ github_default_branch

todo_checklist_items
├─ id
├─ todo_id
├─ title
├─ is_completed
├─ position
├─ created_at
└─ updated_at
```

`github_repository_id`는 비어 있을 수 있습니다. 따라서 모든 Todo가 레포를 가져야 하는 것은 아닙니다. 체크리스트 항목은 Todo 삭제 시 함께 삭제되며, 로그인 사용자는 RLS 정책에 따라 자신의 데이터에만 접근할 수 있습니다.

## 처음 시작하기

1. 프로젝트 의존성을 설치합니다.

```bash
npm ci
```

2. 개발 서버를 실행합니다.

```bash
npm run dev
```

3. 저장소 분석을 사용할 경우 아래 환경변수 설정을 마친 뒤 별도 터미널에서 API 서버를 실행합니다.

```bash
npm run dev:api
```

4. 터미널에 표시된 로컬 주소를 브라우저에서 엽니다.

### 변경 사항 확인

코드 검사:

```bash
npm run lint
```

배포용 빌드 확인:

```bash
npm run build
```

## 환경변수

비회원 Todo는 별도 설정 없이 사용할 수 있습니다. 로그인과 분석을 함께 사용하려면 루트에 `.env.example`을 복사해 `.env`를 만듭니다. 기존 `.env`가 있으면 누락된 항목만 추가합니다.

Vite는 개발 중 `.env.development.local`, 운영 빌드 시 `.env.production.local`에 지정한 값을 우선합니다. `npm run dev:api`는 `.env`를 읽습니다.

```env
VITE_SUPABASE_URL=your-supabase-url
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
VITE_REPOSITORY_ANALYSIS_ENDPOINT=/api/repositories/analyze
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-3.6-flash
```

`VITE_` 접두사가 붙은 값은 브라우저 번들에 포함됩니다. Gemini 키는 `GEMINI_API_KEY`로 서버에만 둡니다. 실제 환경변수 파일은 Git에 포함되지 않습니다.

## Gemini 레포 분석 연결

1. `VITE_REPOSITORY_ANALYSIS_ENDPOINT`를 `/api/repositories/analyze`로 설정합니다.
2. `.env`의 `GEMINI_API_KEY`에 Google AI Studio에서 발급한 키를 입력합니다.
3. `npm run dev`와 `npm run dev:api`를 각각 실행합니다.
4. Todo에서 공개 저장소를 연결하면 저장소 최상위 Markdown을 최대 6개, 본문 합계 최대 24KB까지 읽습니다.
5. 고정된 진행 보고서와 체크리스트 후보를 표시합니다.
6. 체크리스트 후보를 선택한 뒤 **선택 항목 추가** 또는 **선택 항목으로 교체**를 선택합니다.

저장소 연결만으로 분석이 자동 시작되지는 않습니다. 저장소 상세에서 **AI 분석 시작**을 눌러 수동으로 시작합니다. 체크리스트 완료 여부는 사용자가 직접 판단합니다.

분석 서버는 기본적으로 `http://localhost:8787`에서 실행되며, Vite 개발 서버가 `/api` 요청을 이 주소로 전달합니다. 배포 시에는 `server/index.mjs`를 Cloud Run에 함께 배포하고 `GEMINI_API_KEY`를 Secret Manager로 주입합니다.

## PWA 설치, 알림 및 PC 미니 모드

- Android/데스크톱 브라우저: 설정의 **설치** 버튼 또는 브라우저 메뉴의 앱 설치를 사용합니다.
- iOS: Safari의 공유 메뉴에서 **홈 화면에 추가**를 선택합니다.
- 마감 알림을 클릭하면 알림에 연결된 Todo 상세 화면으로 이동합니다.
- 상단의 **미니 모드**를 누르면 `/mini` 화면을 작은 팝업 창으로 엽니다.
- 앱 설치 후 PWA 바로가기 메뉴에서도 **미니 Todo**를 실행할 수 있습니다.
- 현재 알림은 앱이 열려 있는 동안 실행되는 로컬 알림입니다. 앱이 완전히 종료된 상태의 서버 Push는 별도 Web Push 서버와 VAPID 설정이 필요합니다.

## GitHub 로그인 설정

1. GitHub OAuth App 생성
2. Supabase Authentication에서 GitHub Provider 활성화
3. GitHub OAuth App에 Supabase callback URL 등록
4. Supabase URL과 Client ID, Client Secret 설정
5. 로컬 및 배포 환경의 Redirect URL 등록

## 출시 전 확인 사항

- [Supabase 설정](supabase/README.md)의 마이그레이션과 GitHub Provider를 운영 프로젝트에 적용합니다.
- 공개 저장소 연결, 기여도 조회, Gemini 보고서와 체크리스트 선택 적용을 실제 API로 확인합니다.
- 모바일에서 PWA 설치와 오프라인 앱 실행을 점검합니다.
- 알림 권한을 허용한 뒤 알림 클릭이 올바른 Todo로 이동하는지 확인합니다.
- PC에서 미니 모드를 별도 작은 창으로 열고 체크리스트 변경이 저장되는지 확인합니다.
- Cloud Run 배포 후 운영 URL에서 로그인과 분석 API 연결을 다시 확인합니다.

## Google Cloud Run 배포

### 1. 준비할 값

로컬 `.env` 파일을 그대로 업로드하지 말고 값을 용도별로 나눠 설정합니다.

| 값 | 사용 위치 |
| --- | --- |
| `VITE_SUPABASE_URL` | 프론트엔드 빌드 인자 |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | 프론트엔드 빌드 인자 |
| `VITE_REPOSITORY_ANALYSIS_ENDPOINT` | `/api/repositories/analyze` 빌드 인자 |
| `GEMINI_MODEL` | Cloud Run 런타임 환경변수 |
| `GEMINI_API_KEY` | Secret Manager → Cloud Run Secret |

`VITE_` 값은 브라우저 번들에 포함되는 공개 설정이고, `GEMINI_API_KEY`는 서버 비밀값입니다.

### 2. API 활성화 및 Artifact Registry 생성

```bash
gcloud config set project PROJECT_ID
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com
gcloud artifacts repositories create doing-list --repository-format=docker --location=asia-northeast3
```

이미 저장소가 있으면 생성 명령은 건너뜁니다.

### 3. 이미지 빌드

현재 [Dockerfile](Dockerfile)은 Vite `VITE_*` 값을 빌드 시점에 받아야 합니다. Cloud Build에서 Docker build argument를 전달해 이미지를 만들고 Artifact Registry에 올립니다.

```bash
gcloud builds submit --config cloudbuild.yaml \
  --substitutions=_IMAGE=asia-northeast3-docker.pkg.dev/PROJECT_ID/doing-list/doing-list:latest,_VITE_SUPABASE_URL=SUPABASE_URL,_VITE_SUPABASE_PUBLISHABLE_KEY=SUPABASE_PUBLISHABLE_KEY,_VITE_REPOSITORY_ANALYSIS_ENDPOINT=/api/repositories/analyze
```

저장소 루트의 [cloudbuild.yaml](cloudbuild.yaml)이 Dockerfile의 세 `ARG`(`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_REPOSITORY_ANALYSIS_ENDPOINT`)에 값을 전달합니다. 명령의 `PROJECT_ID`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`만 실제 값으로 바꿉니다.

### 4. Gemini Secret 등록

Google Cloud Console에서 **Security → Secret Manager**로 이동해 `gemini-api-key` Secret을 생성하고 Gemini 키를 새 버전으로 저장합니다. Cloud Run 서비스 계정에는 `Secret Manager Secret Accessor` 권한이 필요합니다.

### 5. Cloud Run 배포

```bash
gcloud run deploy doing-list \
  --image asia-northeast3-docker.pkg.dev/PROJECT_ID/doing-list/doing-list:latest \
  --region asia-northeast3 \
  --port 8080 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_MODEL=gemini-3.6-flash \
  --set-secrets GEMINI_API_KEY=gemini-api-key:1 \
  --min 0 --max 3 --memory 512Mi --cpu 1 --timeout 300
```

배포가 끝나면 Cloud Run이 발급한 URL을 Supabase의 **Authentication → URL Configuration**에 등록합니다. Site URL에는 운영 루트 URL을, Redirect URLs에는 다음 주소를 추가합니다.

```text
https://SERVICE-URL.run.app
https://SERVICE-URL.run.app/login
```

마지막으로 운영 URL의 `/healthz`, `/mini`, `/login`과 AI 분석을 순서대로 확인합니다.

## 저장소

[GitHub - DOING-list](https://github.com/cloud0135/DOING-list)

1차 목표는 GitHub 로그인과 공개 저장소 연결 기능을 포함한 Todo MVP 완성입니다.
