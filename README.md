# myblog - 블로그 프로젝트

React + Vite + TypeScript + Supabase로 만든 블로그 애플리케이션입니다.

## 기술 스택

- **Frontend**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS 4, shadcn/ui
- **Backend**: Supabase (인증, 데이터베이스)
- **Router**: React Router DOM

## 주요 기능

- ✅ 사용자 인증 (회원가입, 로그인, 로그아웃)
- ✅ 블로그 게시글 작성, 조회, 삭제
- ✅ 마이페이지 (내가 작성한 글 관리)
- ✅ 반응형 네비게이션 바

## 페이지 구조

- `/` - 메인 페이지 (전체 게시글 목록)
- `/post/:id` - 게시글 상세 페이지
- `/write` - 글쓰기 페이지
- `/login` - 로그인 페이지
- `/signup` - 회원가입 페이지
- `/mypage` - 마이페이지

## 시작하기

### 1. 의존성 설치

```bash
npm install
```

### 2. 환경 변수 설정

`.env` 파일이 이미 설정되어 있습니다. Supabase 프로젝트가 변경되었다면 아래 형식으로 업데이트하세요:

```
VITE_SUPABASE_URL=your-supabase-url
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### 3. 개발 서버 실행

```bash
npm run dev
```

## 데이터베이스 구조

### posts 테이블

| 컬럼명 | 타입 | 설명 |
|--------|------|------|
| id | UUID | 게시글 ID (Primary Key) |
| title | TEXT | 게시글 제목 |
| content | TEXT | 게시글 내용 |
| author_id | UUID | 작성자 ID (auth.users 참조) |
| created_at | TIMESTAMP | 작성 시간 |
| updated_at | TIMESTAMP | 수정 시간 |

### Row Level Security (RLS) 정책

- 모든 사용자가 게시글을 읽을 수 있습니다
- 인증된 사용자만 게시글을 작성할 수 있습니다
- 작성자만 자신의 게시글을 수정/삭제할 수 있습니다

## 프로젝트 구조

```
myblog/
├── src/
│   ├── components/
│   │   ├── ui/              # shadcn/ui 컴포넌트
│   │   └── Navbar.tsx       # 네비게이션 바
│   ├── contexts/
│   │   └── AuthContext.tsx  # 인증 컨텍스트
│   ├── lib/
│   │   ├── supabase.ts      # Supabase 클라이언트
│   │   └── utils.ts         # 유틸리티 함수
│   ├── pages/
│   │   ├── MainPage.tsx     # 메인 페이지
│   │   ├── PostDetailPage.tsx  # 게시글 상세
│   │   ├── WritePage.tsx    # 글쓰기
│   │   ├── LoginPage.tsx    # 로그인
│   │   ├── SignUpPage.tsx   # 회원가입
│   │   └── MyPage.tsx       # 마이페이지
│   ├── App.tsx              # 메인 앱 컴포넌트
│   └── main.tsx             # 엔트리 포인트
├── .env                     # 환경 변수
└── package.json
```

## 개발 가이드라인

프로젝트의 개발 가이드라인은 `Agents.md` 파일을 참고하세요.

- shadcn/ui를 최우선적으로 활용
- 일관된 디자인 시스템 유지
- 경로 별칭 사용 (`@/components`, `@/lib` 등)
