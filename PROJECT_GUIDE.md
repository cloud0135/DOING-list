# DOING-list 기획 및 기능 안내

## 1. 프로젝트 한 줄 소개

DOING-list는 할 일을 관리하면서 각 Todo에 GitHub 저장소를 연결해 개발 작업의 맥락과 진행 상황을 함께 관리하는 웹 애플리케이션이다.

핵심은 Todo 관리다. GitHub와 Gemini는 Todo를 더 구체적인 작업 단위로 관리하기 위한 확장 기능으로 사용한다.

## 2. 기획 방향

### 일반 Todo에서 개발 작업 관리로 확장

Todo 생성·수정·삭제·완료 같은 기본 기능에 GitHub 공개 저장소 연결 기능을 더했다. 사용자는 각 Todo에 저장소 하나를 연결하고 저장소 정보와 하위 체크리스트를 함께 관리할 수 있다.

### GitHub 로그인 우선

로그인은 Supabase Auth와 GitHub OAuth를 사용한다. Google 로그인은 현재 범위에 포함하지 않는다.

### 공개 저장소부터 지원

현재는 로그인한 사용자의 공개 GitHub 저장소를 조회·검색·연결할 수 있다. 비공개 저장소는 접근 권한과 GitHub App 구성이 추가로 필요하므로 후속 기능으로 둔다.

### Gemini 저장소 분석

연결한 공개 저장소의 최상위 Markdown을 서버에서 읽고 Gemini로 분석해 Todo 체크리스트를 제안한다. API 키는 브라우저에 노출하지 않고 서버 환경변수로만 관리한다.

## 3. 현재 구현 범위

### Todo 기능

- Todo 생성·수정·삭제
- Todo 완료 상태 변경
- 마감일 설정
- 마감일순·이름순 정렬과 기한이 지난 Todo 하단 표시
- 사용자와 날짜별로 현재 브라우저에 저장하는 오늘 메모
- 하위 체크리스트 추가·수정·삭제·완료 처리
- 하위 체크리스트 순서 변경
- 체크리스트 진행률 표시
- 비로그인 사용자의 `localStorage` 저장
- 로그인 후 로컬 Todo를 계정 Todo로 이전

### GitHub 기능

- GitHub 로그인·로그아웃
- 로그인한 사용자의 공개 저장소 조회
- 저장소 이름 검색
- Todo마다 저장소 하나 연결
- 연결된 저장소 변경·해제
- GitHub 저장소 페이지 열기
- 연결된 저장소 상세 화면
- GitHub 기여도 달력

### Gemini 분석 기능

- 저장소 최상위 Markdown 최대 6개 분석
- Markdown 본문 합계 최대 24KB 사용
- 분석 진행 상태 표시
- 팀원별 파일 배정이 있으면 팀원 선택 후 실제 파일명 확인
- 파일 배정이 없으면 목표와 사용자 흐름을 바탕으로 단계별 체크리스트 제안
- 제안 항목을 기존 체크리스트에 추가하거나 기존 항목과 교체
- 분석 창 최소화·재시도·오류 상태 처리
- 레포 새로고침을 통한 파일 기반 체크리스트 자동 완료 (판정 기준은 [README](README.md) 참고)

## 4. 로그인 및 데이터 저장 방식

### 비로그인 상태

로그인하지 않은 사용자의 Todo는 브라우저 `localStorage`에 저장한다.

```text
Todo 작성 → localStorage 저장 → 같은 브라우저에서 계속 사용
```

### 로그인 상태

GitHub 로그인은 Supabase Auth를 사용하고 Todo 데이터는 Supabase Database에 저장한다.

```text
GitHub 로그인
  → Supabase 사용자 세션 확인
  → 계정 Todo 조회
```

### 비로그인 Todo 이전

로그인 시 기존 로컬 Todo를 서버 Todo에 병합한 뒤 이전이 완료된 로컬 데이터를 정리한다.

```text
로그인 완료
  → localStorage Todo 확인
  → 기존 서버 Todo와 비교
  → 덮어쓰지 않고 병합
  → Supabase 저장
  → localStorage 정리
```

## 5. GitHub 저장소 연결 흐름

```text
Todo에서 저장소 연결 선택
  → GitHub 로그인 여부 확인
  → 공개 저장소 목록 조회
  → 저장소 검색·선택
  → Todo에 저장소 정보 저장
  → Markdown 분석 시작
  → 체크리스트 제안 확인 및 적용
```

Todo에는 다음 저장소 정보를 저장한다.

- 저장소 ID
- 저장소 이름
- 소유자 이름
- 저장소 URL
- 기본 브랜치

저장소 연결은 선택 기능이며 모든 Todo가 저장소를 가져야 하는 것은 아니다.

## 6. Gemini 분석 방식

분석 요청은 React 앱에서 별도 Node 서버의 `/api/repositories/analyze`로 전달한다. 개발 환경에서는 Vite가 `/api` 요청을 `http://localhost:8787`로 프록시한다.

```text
연결된 공개 저장소 확인
  → GitHub API로 최상위 Markdown 조회
  → 서버에서 Gemini 분석 요청
  → 구조화된 체크리스트 제안 반환
  → 사용자가 추가 또는 교체 선택
```

Markdown에 팀원과 담당 파일이 명시되어 있으면 팀원별 제안을 표시하고, 선택한 팀원의 파일이 저장소에 실제로 존재하는지 확인한다. 명시적인 역할 분담이 없으면 문서의 목표·기능 요구사항·사용자 흐름·미완료 항목을 기준으로 단계별 작업을 제안한다.

분석 결과는 참고용이며 저장소 정보가 부족하거나 외부 요청에 실패하면 오류 또는 분석 불가 상태를 표시한다.

## 7. 기술 스택

### 프론트엔드

- React 19
- TypeScript 6
- Vite 8
- Tailwind CSS 4
- React Router
- React Context와 Reducer 기반 Todo 상태 관리

### 인증 및 데이터

- Supabase Auth
- Supabase Database
- GitHub OAuth
- GitHub REST API 및 GraphQL API

### 분석 및 배포

- Node.js 분석 API 서버
- Google Gemini API
- Google Cloud Run 배포 예정

## 8. 현재 상태

### 구현 완료

- React·TypeScript·Vite 프로젝트 구성
- 화면 라우팅과 공통 레이아웃
- Todo CRUD와 체크리스트 관리
- `localStorage` 저장
- Supabase Todo 스키마와 데이터 계층
- GitHub 인증 및 로컬 Todo 이전 코드
- 공개 저장소 조회·검색·연결
- Gemini Markdown 분석과 체크리스트 제안
- 빈 화면·로딩·오류·데이터 이전 상태 UI

### 실제 사용 전 설정 필요

- Supabase 원격 마이그레이션 적용
- Supabase에서 GitHub Provider 활성화
- GitHub OAuth App callback 및 Redirect URL 등록
- `GEMINI_API_KEY` 서버 환경변수 설정

### 남은 작업

- 기획에 있던 생성일순 정렬 지원 여부 검토
- 테스트와 오류 처리 보강
- 접근성 및 모바일 화면 점검
- GCP Cloud Run 배포
- 운영 환경 비밀 변수 설정
- 비공개 저장소 지원 검토

## 9. 실행 방법

의존성을 설치하고 프론트엔드와 분석 API 서버를 각각 실행한다.

```bash
npm ci
npm run dev
```

분석 기능을 사용할 경우 [환경변수 설정](README.md#환경변수)을 참고해 루트의 `.env`를 준비하고 별도 터미널에서 실행한다.

```bash
npm run dev:api
```

필요한 환경변수는 다음과 같다.

```env
VITE_SUPABASE_URL=your-supabase-url
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
VITE_REPOSITORY_ANALYSIS_ENDPOINT=/api/repositories/analyze
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-3.5-flash-lite
```

## 관련 문서

- [README](README.md)
- [사용자 흐름](USER_FLOW.md)
- [상세 사용자 흐름](docs/user-flow.md)
- [Todo 핵심 동작 규칙](docs/todo-domain-rules.md)
