# 경영관리 플랫폼 (로그인 웹앱)

주소: https://cgn210-alt.github.io/cgn-platform/ (저장소를 만든 뒤부터 열림)

- 경영관리실이 함께 쓰는 업무 플랫폼입니다. 게시판별 권한, 승인, 팀원 업무일지, 경영관리실 조직현황이 있습니다.
- 이 저장소에는 화면 코드만 있습니다. 자료, 명단, 마스터 계정은 Firebase에만 있습니다.
- `index.html`은 드라이브 `claude/회사/경영관리플랫폼_웹앱/도구`가 만듭니다. 직접 고치지 않습니다. 기획서도 그 폴더에 있습니다.

## 처음 한 번 설정

1. Firebase 콘솔에서 새 프로젝트 만들기(예: cgn-platform)
2. Authentication > 로그인 방법 > Google 사용 설정
3. Authentication > 설정 > 승인된 도메인에 `cgn210-alt.github.io` 추가
4. Realtime Database 만들기(싱가포르, 잠금 모드)
5. 데이터 탭에서 `platform` 아래 `master`를 만들고 값으로 마스터의 회사 이메일을 소문자로 넣기
6. 규칙 탭에 `database.rules.json` 내용을 붙여 넣고 게시
7. 프로젝트 설정 > 내 앱 > 웹 앱 추가에서 나온 값을 `firebase-config.js`에 넣기
8. GitHub에 저장소 `cgn-platform`(Public)을 만들고 `사이트-올리기.bat` 실행, Settings > Pages에서 main / (root) 저장
9. 마스터로 로그인해 관리 > 자료에서 드라이브의 `플랫폼자료.json` 올리기
10. 관리 > 구성원 권한에서 구성원 등록

## 파일

| 파일 | 하는 일 |
|---|---|
| schema.js | 기본 게시판, 칸, 팀, 업무 종류, 권한 단계 |
| core.js | 공통 도구, 저장, 전용 화면을 움직이는 실행기 |
| board.js | 목록, 한 건 수정, 승인 요청과 승인함 |
| team.js | 경영관리실 조직현황과 의견 |
| admin.js | 구성원 권한, 직책, 팀, 게시판, 자료 관리 |
| app.js | 로그인하고 권한에 맞게 화면 엮기 |

## Firebase 저장 위치 (`platform/`)

| 위치 | 내용 |
|---|---|
| master, meta, teams, users | 마스터, 버전과 직책, 팀, 구성원 권한 |
| boards | 게시판과 칸의 정의 |
| items, private | 공유 항목, 마스터만 보는 항목 |
| views | 자동으로 만드는 보기 자료 |
| requests, log, gone | 승인 요청, 바뀐 기록, 지운 항목 표시 |
| worklog | 사람마다의 업무일지 |
| review, open | 달마다의 의견, 팀원에게 공개한 현황 |

새 게시판, 칸, 팀을 만들어도 규칙을 다시 게시하지 않습니다.
