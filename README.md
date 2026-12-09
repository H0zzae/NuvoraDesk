# NuvoraDesk

고객 문의 접수부터 해결까지 관리하는 고객지원 SaaS (Technical Writer 포트폴리오 프로젝트).
Next.js (TypeScript) + Supabase (Postgres, Auth, RLS).

## 실행
    npm install
    npm run dev      # http://localhost:3000

`.env.example`을 참고해 `.env.local`에 Supabase URL과 publishable key을 설정합니다.(공개용 키).

## 권한 부여
가입시에는 customer로 자동 가입됩니다.
관리자는 앱의 **사용자 권한** 화면(`/users`)에서 역할을 바꿀 수 있습니다. 첫 관리자만 Supabase SQL Editor에서 지정합니다.
    update public.profiles set role = 'admin' where id = '사용자 UUID';

## 데이터베이스 규칙 (DB에서 강제)
- 상태 순서: 접수 → 진행 중 → 해결 → 종료 (해결 → 진행 중 복귀 가능)
- 담당자 미배정 티켓은 진행 중으로 변경 불가
- 종료된 티켓은 변경·답변 불가
- 담당자 변경은 관리자만, 내부 메모는 상담원·관리자만 열람
- 담당자가 있는 티켓은 담당자(와 관리자)만 상태·우선순위 변경과 고객 답변 가능, 내부 메모는 모든 상담원 가능
