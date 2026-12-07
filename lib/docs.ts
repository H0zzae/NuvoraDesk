// 문서 콘텐츠는 정적이며 직접 작성한 신뢰할 수 있는 HTML입니다.
export const DOCS: Record<string, { title: string; html: string }> = {
intro: { title: "제품 소개 및 기능 정의서", html: `
<p>NuvoraDesk는 고객 문의 접수부터 담당자 배정, 답변, 해결까지 한곳에서 관리하는 가상의 B2B 고객지원 SaaS입니다. Technical Writer 포트폴리오를 위해 기획했고, 이 문서 세트와 동작하는 앱이 함께 산출물입니다.</p>
<h3>사용자 권한</h3><div class="wrap"><table><tr><th>기능</th><th>고객</th><th>상담원</th><th>관리자</th></tr>
<tr><td>문의 등록·조회</td><td>본인 문의만</td><td>전체</td><td>전체</td></tr>
<tr><td>답변 작성</td><td>○</td><td>○</td><td>○</td></tr>
<tr><td>내부 메모</td><td>×</td><td>○</td><td>○</td></tr>
<tr><td>상태·우선순위 변경</td><td>×</td><td>○</td><td>○</td></tr>
<tr><td>담당자 지정·변경</td><td>×</td><td>×</td><td>○</td></tr>
<tr><td>통계 대시보드</td><td>×</td><td>본인 담당 티켓만</td><td>전체 + 상담원별 상세</td></tr></table></div>
<h3>티켓 상태 규칙</h3><p>접수 → 진행 중 → 해결 → 종료 순서로 진행합니다. 해결 상태에서는 진행 중으로 되돌릴 수 있고, 종료된 티켓은 변경할 수 없습니다. 이 규칙은 화면이 아니라 데이터베이스에서 강제하므로 API로 호출해도 똑같이 적용됩니다.</p>` },
ia: { title: "정보 구조도(IA)", html: `<div class="tree">NuvoraDesk
├─ 로그인 / 회원가입
├─ 문의 등록
│   └─ 제목 / 유형 / 긴급도 / 내용 / 파일 첨부
├─ 티켓 관리
│   ├─ 티켓 목록
│   └─ 티켓 상세
│       ├─ 상태 변경 ........ 상담원·관리자
│       ├─ 담당자 배정 ...... 관리자
│       ├─ 우선순위 설정 .... 상담원·관리자
│       └─ 답변 / 내부 메모
├─ 통계 대시보드
│   ├─ 내 통계 ............. 상담원 (본인 담당 티켓)
│   └─ 전체 통계 ........... 관리자
│       └─ 상담원별 상세 통계
└─ 문서</div><p class="hint" style="margin-top:8px">역할에 따라 메뉴가 달라집니다.</p>` },
user: { title: "사용자 매뉴얼", html: `
<h3>문의 등록하기</h3><ol><li>회원가입 후 로그인합니다.</li><li>상단 메뉴에서 <b>문의 등록</b>을 선택합니다.</li><li>제목, 문의 유형, 긴급도, 내용을 입력합니다.</li><li>필요하면 <b>파일 첨부</b>에서 스크린샷이나 문서를 고릅니다. JPG, PNG, GIF, WEBP, PDF 파일을 파일당 10MB, 최대 5개까지 첨부할 수 있습니다.</li><li><b>문의 제출</b>을 선택합니다. 티켓 번호가 만들어지고 상태는 <b>접수</b>가 됩니다.</li></ol>
<div class="callout"><b>참고</b> 제목과 내용은 필수 항목입니다. 비워 두면 제출되지 않고 입력창 아래에 안내 문구가 표시됩니다.</div>
<h3>티켓 찾기</h3><p><b>티켓 관리</b> 상단의 필터로 목록을 좁힐 수 있습니다.</p><ul><li><b>검색</b>: 제목에 들어간 단어나 티켓 번호(예: <code>#1049</code>)로 찾습니다. 여러 단어를 입력하면 모두 포함된 티켓만 보입니다.</li><li><b>상태·긴급도·문의 유형</b>: 원하는 값만 골라 봅니다. <b>미완료</b>는 접수와 진행 중 티켓을 함께 보여 줍니다.</li><li><b>담당자</b> (상담원·관리자): 내 담당, 미배정, 특정 상담원의 티켓만 봅니다.</li><li><b>등록일</b>: 시작일과 종료일을 골라 그 기간에 등록된 티켓만 봅니다. 두 날짜 모두 포함되며, 한쪽만 고르면 그 날짜 이후 또는 이전 전체가 대상입니다. <b>오늘</b>, <b>최근 7일</b>, <b>최근 30일</b> 버튼으로 바로 설정할 수도 있습니다.</li><li><b>정렬</b>: 최신 등록순, 오래된 등록순, 긴급도 높은순, 최근 변경순으로 정렬합니다.</li></ul><p><b>필터 초기화</b>를 선택하면 정렬을 제외한 모든 조건이 해제됩니다.</p>
<h3>티켓 상태 변경하기 (상담원)</h3><ol><li><b>티켓 관리</b>에서 티켓을 선택합니다.</li><li><b>상태 변경</b>에서 다음 단계를 선택합니다.</li><li><b>변경 저장</b>을 선택합니다.</li></ol>
<div class="callout"><b>주의</b> 담당자가 미배정인 티켓은 진행 중으로 바꿀 수 없습니다. 관리자에게 담당자 지정을 요청하세요.</div>` },
admin: { title: "관리자 매뉴얼", html: `
<h3>담당자 지정·변경</h3><ol><li>관리자 계정으로 로그인합니다.</li><li>티켓을 선택하고 <b>담당자</b> 목록에서 상담원을 고릅니다.</li><li><b>변경 저장</b>을 선택합니다.</li></ol>
<h3>상담원별 통계 보기</h3><ol><li>관리자 계정으로 <b>통계 대시보드</b>를 엽니다. 전체 지표와 상담원별 비교 표가 보입니다.</li><li>상단 <b>상담원</b> 목록에서 상담원을 고르거나, 비교 표의 <b>자세히</b> 또는 막대그래프의 상담원 이름을 선택합니다.</li><li>담당 티켓 수, 미완료 건수, 해결률, 평균 첫 응답·처리 시간, 상태·긴급도·유형별 분포, 미완료 티켓 목록을 확인합니다.</li></ol><p class="hint">상담원 계정으로 대시보드를 열면 본인이 담당한 티켓 기준의 통계만 보입니다.</p>
<h3>상담원·관리자 권한 부여</h3><p>회원가입한 사용자는 모두 고객으로 시작합니다. 권한 변경은 Supabase 대시보드의 SQL Editor에서 실행합니다.</p>
<pre>update public.profiles set role = 'agent' where id = '사용자 UUID';</pre>
<h3>자동 배정 규칙 (예시 기획)</h3><div class="wrap"><table><tr><th>조건</th><th>배정 방식</th></tr><tr><td>긴급도 = 긴급</td><td>근무 중인 상담원에게 우선 배정</td></tr><tr><td>유형 = API</td><td>API 담당 상담원 그룹</td></tr><tr><td>그 외</td><td>담당 티켓 수가 가장 적은 상담원</td></tr></table></div><p class="hint">현재 버전에서는 관리자가 직접 배정합니다.</p>` },
api: { title: "API 기술 문서", html: `
<p>기본 URL: <code>https://{project-ref}.supabase.co/rest/v1</code></p>
<p>모든 요청에 다음 헤더가 필요합니다.</p>
<pre>apikey: {PUBLISHABLE_KEY}
Authorization: Bearer {USER_ACCESS_TOKEN}
Content-Type: application/json</pre>
<h3>티켓 생성 <code>POST /tickets</code></h3>
<pre>{ "subject": "CSV 파일 첨부가 실패합니다", "category": "파일 첨부", "priority": "high" }</pre>
<p>헤더에 <code>Prefer: return=representation</code>을 추가하면 생성된 티켓이 응답으로 돌아옵니다. 응답 <code>201 Created</code></p>
<pre>[{ "id": 1049, "status": "received", "assignee_id": null, "priority": "high" }]</pre>
<p>상태는 항상 <code>received</code>로 시작하고, 요청에 담당자를 넣어도 무시됩니다.</p>
<h3>티켓 조회 <code>GET /tickets?id=eq.1049</code></h3>
<p>고객은 본인 티켓만, 상담원과 관리자는 전체 티켓을 조회합니다. 권한이 없는 티켓은 오류 없이 빈 배열로 반환됩니다.</p>
<h3>담당자 변경 <code>PATCH /tickets?id=eq.1049</code></h3>
<pre>{ "assignee_id": "사용자 UUID" }</pre>
<p>관리자만 변경할 수 있습니다.</p>
<h3>상태 변경 <code>PATCH /tickets?id=eq.1049</code></h3>
<pre>{ "status": "in_progress" }</pre>
<h3>오류 응답</h3><div class="wrap"><table><tr><th>HTTP</th><th>메시지</th><th>원인과 해결 방법</th></tr>
<tr><td>400</td><td>assign an agent before moving to in_progress</td><td>담당자가 없는 티켓입니다. 담당자를 먼저 지정하세요.</td></tr>
<tr><td>400</td><td>invalid status transition</td><td>허용되지 않는 상태 변경입니다. 접수 → 진행 중 → 해결 → 종료 순서를 따르세요.</td></tr>
<tr><td>400</td><td>closed tickets cannot be changed</td><td>종료된 티켓은 변경할 수 없습니다. 새 티켓을 생성하세요.</td></tr>
<tr><td>401</td><td>JWT expired</td><td>액세스 토큰이 만료되었습니다. 다시 로그인하세요.</td></tr>
<tr><td>403</td><td>only admins can change the assignee</td><td>관리자 계정으로 요청하세요.</td></tr></table></div>` },
faq: { title: "FAQ 및 문제 해결 가이드", html: [
["문의 등록이 실패해요","제목과 내용이 모두 입력되었는지 확인하세요. 로그인 세션이 만료되었다면 다시 로그인한 뒤 시도하세요."],
["담당자가 지정되지 않았어요","현재 버전에서는 관리자가 직접 담당자를 지정합니다. 관리자에게 요청하세요."],
["진행 중으로 바꿀 수 없어요","담당자가 미배정인 티켓은 진행 중으로 바꿀 수 없습니다. 담당자를 먼저 지정하세요."],
["종료된 티켓에 답변을 달 수 없어요","종료된 티켓은 변경할 수 없습니다. 새 문의를 등록하고 이전 티켓 번호를 내용에 적어 주세요."],
["파일이 첨부되지 않아요","JPG, PNG, GIF, WEBP, PDF 파일만 첨부할 수 있고, 파일 하나당 10MB, 한 번에 최대 5개까지 가능합니다. 그 외 형식은 이미지나 PDF로 변환해 첨부하세요. 내부 메모에 첨부한 파일은 고객에게 보이지 않습니다."],
["가입 확인 메일이 오지 않아요","스팸함을 확인하세요. 그래도 없으면 같은 이메일로 다시 가입을 시도하세요."]
].map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join("") },
};
