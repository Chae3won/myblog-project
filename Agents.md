# 에이전트 가이드라인 (Agents.md)

이 문서는 `myblog` 프로젝트에서 작업을 수행하는 AI 에이전트를 위한 지침입니다.

## 1. 디자인 원칙 (shadcn/ui 활용)
- UI 디자인 및 구현 시 **shadcn/ui**를 최우선적으로 활용합니다.
- 새로운 UI 요소가 필요할 경우, 직접 스타일을 작성하기보다 shadcn/ui의 컴포넌트를 먼저 찾아 사용합니다.
- 프로젝트의 일관된 디자인 시스템(New York 스타일, Neutral 컬러)을 유지합니다.

## 2. 컴포넌트 추가 및 관리
- shadcn/ui 컴포넌트를 프로젝트에 추가할 때는 반드시 **터미널 명령어**를 사용합니다.
- **명령어 예시**: `npx shadcn@latest add [component-name]`
- 컴포넌트는 `src/components/ui` 폴더에 자동으로 생성되며, 이를 `@/components/ui/[component]` 경로로 참조합니다.
- 직접 만든 커스텀 컴포넌트는 `src/components` 내에 위치시킵니다.

## 3. 경로 별칭 (Path Aliases)
- 컴포넌트: `@/components`
- UI 컴포넌트: `@/components/ui`
- 유틸리티 함수: `@/lib/utils`
- 라이브러리: `@/lib`
- 훅: `@/hooks`

## 4. 기술 스택 참고
- Framework: React 19 (Vite)
- Styling: Tailwind CSS 4
- Icons: Lucide React
- Components: Radix UI 기반 shadcn/ui
