# NuvoraDesk 문서 사이트

NuvoraDesk의 사용자·관리자·개발자 문서입니다. [Docusaurus](https://docusaurus.io/)로 만들고, 문서는 `docs/` 폴더의 Markdown 파일로 관리합니다.

## 로컬에서 실행

```bash
npm install
npm start        # http://localhost:3200
```

## 빌드

```bash
npm run build    # build/ 폴더에 정적 파일 생성
npm run serve    # 빌드 결과 확인
```

깨진 문서 링크가 있으면 빌드가 실패합니다.

## 문서 추가·수정

- `docs/*.md`를 수정합니다. 새 문서를 추가하면 `sidebars.ts`에도 넣습니다.
- 안내 상자: `:::note[참고]`, `:::warning[주의]`, `:::tip[참고]`

## 배포 환경변수

| 이름 | 설명 |
|---|---|
| `DOCS_URL` | 문서 사이트 주소 (예: `https://nuvoradesk-docs.vercel.app`) |
| `APP_URL` | NuvoraDesk 앱 주소 (상단 "NuvoraDesk 앱" 링크) |
