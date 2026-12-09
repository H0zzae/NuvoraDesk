---
sidebar_position: 6
title: API 기술 문서
description: Supabase REST API로 티켓을 생성·조회·변경하는 방법과 오류 응답을 설명합니다.
---

# API 기술 문서

기본 URL: `https://{project-ref}.supabase.co/rest/v1`

모든 요청에 다음 헤더가 필요합니다.

```http
apikey: {PUBLISHABLE_KEY}
Authorization: Bearer {USER_ACCESS_TOKEN}
Content-Type: application/json
```

## 티켓 생성 `POST /tickets`

```json
{ "subject": "CSV 파일 첨부가 실패합니다", "category": "파일 첨부", "priority": "high" }
```

헤더에 `Prefer: return=representation`을 추가하면 생성된 티켓이 응답으로 돌아옵니다. 응답 `201 Created`

```json
[{ "id": 1049, "status": "received", "assignee_id": null, "priority": "high" }]
```

상태는 항상 `received`로 시작하고, 요청에 담당자를 넣어도 무시됩니다.

## 티켓 조회 `GET /tickets?id=eq.1049`

고객은 본인 티켓만, 상담원과 관리자는 전체 티켓을 조회합니다. 권한이 없는 티켓은 오류 없이 빈 배열로 반환됩니다.

## 담당자 변경 `PATCH /tickets?id=eq.1049`

```json
{ "assignee_id": "사용자 UUID" }
```

관리자만 변경할 수 있습니다.

## 상태 변경 `PATCH /tickets?id=eq.1049`

```json
{ "status": "in_progress" }
```

## 오류 응답

| HTTP | 메시지 | 원인과 해결 방법 |
|---|---|---|
| 400 | `assign an agent before moving to in_progress` | 담당자가 없는 티켓입니다. 담당자를 먼저 지정하세요. |
| 400 | `invalid status transition` | 허용되지 않는 상태 변경입니다. 접수 → 진행 중 → 해결 → 종료 순서를 따르세요. |
| 400 | `closed tickets cannot be changed` | 종료된 티켓은 변경할 수 없습니다. 새 티켓을 생성하세요. |
| 401 | `JWT expired` | 액세스 토큰이 만료되었습니다. 다시 로그인하세요. |
| 403 | `only admins can change the assignee` | 관리자 계정으로 요청하세요. |
| 403 | `only the assignee can modify this ticket` | 다른 상담원이 담당하는 티켓입니다. 담당자나 관리자 계정으로 요청하세요. |
| 403 | `only the assignee can reply to the customer` | 다른 상담원이 담당하는 티켓에는 고객 답변(`kind: agent`)을 남길 수 없습니다. 내부 메모(`kind: note`)는 남길 수 있습니다. |
