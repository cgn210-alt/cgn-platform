// 플랫폼의 구조 정의. 마스터가 로그인할 때 Firebase에 없는 것만 들어가며, 그 뒤에는 관리 화면에서 바꾼 값이 기준이 됩니다.
// 게시판, 항목(칸), 팀, 업무 종류는 모두 자료이므로 늘리거나 바꿔도 코드와 Firebase 규칙을 고치지 않습니다.
window.P = {
  SCHEMA: 2, ROOT: 'platform', DOMAIN: '@cgnmail.net',

  LEVELS: {none: '안 보임', view: '보기', propose: '승인 후 수정', edit: '바로 수정'},

  // 칸의 종류. 새 종류는 여기에 한 줄을 더하고 board.js의 input()에 입력 방법을 적습니다
  TYPES: {text: '짧은 글', long: '긴 글', select: '고르기', team: '팀', date: '날짜', number: '숫자', check: '표시', link: '링크', photo: '사진'},
  // 전용 화면만 쓰는 칸: shot 비율을 지키는 큰 이미지, ref 다른 게시판(from)의 항목 고르기

  // 전용 화면이 검색에서 쓰는 이름. 같은 이름의 새 게시판은 뒤에 '게시판'을 붙여 구분합니다
  NAMES: ['업무 카드', '업무일지', '일정', '업무분장', '예산', '연간 과제', '주간회의 보고서', '월별 요약', '로드맵', '스토리보드', '기본 기획'],

  // 업무일지의 업무 종류. 앞의 묶음 이름은 집계 기준이라 바꾸지 않습니다
  KINDS: {
    '업무': ['회의', '보고·결재', '기획·문서', '예산·재정', '인사·면담', '시설·운영', 'IT·시스템', '대외 협력', '이동·출장'],
    '기타 업무': ['교육·학습', '기타'], '사역': ['예배·기도', '사역·섬김'], '휴식': ['식사·휴식']
  },

  TEAMS: {
    hq: {name: '총괄', order: 1, desc: ''},
    hr: {name: '인사팀', order: 2, desc: ''}, it: {name: 'IT솔루션팀', order: 3, desc: ''}, ops: {name: '운영관리팀', order: 4, desc: ''}
  },

  // kind: items(한 건씩 추가·수정·승인) / view(정리된 자료를 통째로 올려 보기만 함)
  // lock: 전용 화면의 색과 집계가 쓰는 값이라 고르기 내용을 관리 화면에서 바꾸지 않는 칸
  // base: 새로 등록한 사람에게 주는 기본 권한 / host: 다른 게시판 안에 함께 나오는 게시판
  BOARDS: {
    board: {name: '업무판', kind: 'items', order: 1, base: 'propose', title: 'title', fields: {
      title: {label: '업무명', type: 'text', order: 1, need: true}, team: {label: '팀', type: 'team', order: 2, need: true},
      kind: {label: '종류', type: 'select', order: 3, need: true, opts: ['과제', '정기업무', '계약', '행사']},
      state: {label: '상태', type: 'select', order: 4, need: true, lock: true, opts: ['대기', '진행', '보류', '완료']},
      owner: {label: '담당자', type: 'text', order: 5}, due: {label: '기한', type: 'date', order: 6},
      source: {label: '출처', type: 'text', order: 7}, note: {label: '메모', type: 'long', order: 8}}},
    duty: {name: '업무분장', kind: 'items', order: 2, base: 'propose', title: 'area', fields: {
      area: {label: '주요업무', type: 'text', order: 1, need: true}, team: {label: '팀', type: 'team', order: 2, need: true},
      owner: {label: '담당자', type: 'text', order: 3}, tasks: {label: '세부업무(한 줄에 하나씩)', type: 'long', order: 4},
      source: {label: '출처', type: 'text', order: 5}, order: {label: '순서', type: 'number', order: 6}}},
    calendar: {name: '일정', kind: 'view', order: 3, base: 'view'},
    road: {name: '연간 로드맵', kind: 'view', order: 4, base: 'view'},
    meeting: {name: '주간회의 보고서', kind: 'view', order: 5, base: 'none'},
    weekly: {name: '주간업무보고', kind: 'view', order: 5.5, base: 'view', lazy: true},
    weeklydoc: {name: '주간업무보고 본문', kind: 'view', order: 5.6, base: 'none', host: 'weekly', lazy: true},
    year: {name: '연간 누적', kind: 'view', order: 6, base: 'none'},
    budget: {name: '2027 예산', kind: 'view', order: 7, base: 'none'},
    budgetpost: {name: '예산 게시글', kind: 'items', order: 8, base: 'none', host: 'budget', title: 'title', fields: {
      title: {label: '제목', type: 'text', order: 1, need: true}, date: {label: '날짜', type: 'date', order: 2, need: true}, body: {label: '내용', type: 'long', order: 3}}},
    // 수치는 Firebase가 아니라 자동 작업이 모은 파일에서 읽는다(tube.js). 인스타그램·페이스북만 사람이 적어 items/tube에 둔다. input은 '바로 수정' 권한을 줄 수 있다는 표시
    tube: {name: '동영상공유플랫폼', kind: 'view', order: 8.5, base: 'view', lazy: true, input: true},
    story: {name: '스토리보드', kind: 'items', order: 9, base: 'view', title: 'title', fields: {
      title: {label: '제목', type: 'text', order: 1, need: true}, date: {label: '날짜(2005, 2005-03, 2005-03-29)', type: 'text', order: 2, need: true, like: '^(19|20)[0-9]{2}(-(0[1-9]|1[0-2])(-(0[1-9]|[12][0-9]|3[01]))?)?$'},
      cat: {label: '분류', type: 'select', order: 3, need: true, lock: true, opts: ['개국·지사', '방송·플랫폼', '콘텐츠', '수상', '협약·협력', '후원·캠페인', '행사·교육', '조직·인사']},
      area: {label: '지역', type: 'select', order: 4, need: true, opts: ['본사', '미주', '일본', '중문', '태국', '인도네시아', '말레이시아', '아랍', '홍콩', '프랑스', '해외']},
      state: {label: '확인 상태', type: 'select', order: 5, need: true, lock: true, opts: ['공식 확인', '내부 자료', '외부 자료', '날짜 차이']},
      text: {label: '설명', type: 'long', order: 6}, src: {label: '출처', type: 'text', order: 7}, link: {label: '자료 주소', type: 'link', order: 8},
      note: {label: '확인할 점', type: 'text', order: 9}, star: {label: '주요 발자취', type: 'check', order: 10}, auto: {label: '자동 보강 날짜', type: 'text', order: 11, off: true}}},
    scene: {name: '시기별 발자취', kind: 'items', order: 10, base: 'view', host: 'story', title: 'title', fields: {
      title: {label: '제목', type: 'text', order: 1, need: true}, from: {label: '시작 연도', type: 'text', order: 2, need: true, like: '^(19|20)[0-9]{2}$'},
      to: {label: '끝 연도', type: 'text', order: 3, need: true, like: '^(19|20)[0-9]{2}$'}, text: {label: '소개', type: 'long', order: 4}}},
    award: {name: '수상이력', kind: 'items', order: 10.5, base: 'view', title: 'title', fields: {
      title: {label: '작품·대상', type: 'text', order: 1, need: true}, name: {label: '상 이름', type: 'text', order: 2, need: true}, part: {label: '부문', type: 'text', order: 3},
      grade: {label: '등급', type: 'select', order: 4, need: true, lock: true, opts: ['대상', '최우수상', '플래티넘', '금상', '1등', '우수상', '은상', '2등', '동상', '부문상', '특별상', '표창', '초청', '인증']},
      date: {label: '날짜(2025, 2025-03, 2025-03-29)', type: 'text', order: 5, like: '^(19|20)[0-9]{2}(-(0[1-9]|1[0-2])(-(0[1-9]|[12][0-9]|3[01]))?)?$'},
      org: {label: '수상기관', type: 'ref', from: 'awardorg', order: 6, need: true}, by: {label: '제작', type: 'select', order: 7, opts: ['CGN', 'CGN AMERICA']}, kind: {label: '갈래', type: 'text', order: 8},
      text: {label: '작품 소개', type: 'long', order: 9}, src: {label: '출처', type: 'text', order: 10}, link: {label: '자료 주소', type: 'link', order: 11}, note: {label: '확인할 점', type: 'text', order: 12}, star: {label: '대표 수상(최근 4건이 맨 위에 나옴)', type: 'check', order: 13}}},
    awardorg: {name: '수상기관', kind: 'items', order: 10.6, base: 'view', host: 'award', own: true, title: 'name', fields: {
      name: {label: '기관·시상식 이름', type: 'text', order: 1, need: true}, short: {label: '줄인 이름', type: 'text', order: 2}, eng: {label: '영문 이름', type: 'text', order: 3}, area: {label: '국내·해외', type: 'select', order: 4, need: true, lock: true, opts: ['국내', '해외']},
      place: {label: '나라·도시', type: 'text', order: 5}, since: {label: '시작', type: 'text', order: 6}, about: {label: '기관 소개', type: 'long', order: 7}, prize: {label: '상 소개', type: 'long', order: 8},
      link: {label: '링크', type: 'link', order: 9}, home: {label: '이 링크는 공식 누리집', type: 'check', order: 10}, note: {label: '확인할 점', type: 'text', order: 11}}},
    // own: 추가와 고치기를 전용 화면이 맡아 기본 목록을 붙이지 않는다. 이미지는 커서 화면을 열 때만 읽는다
    awardpic: {name: '상장·상패 이미지', kind: 'items', order: 10.7, base: 'view', host: 'award', own: true, lazy: true, title: 'title', fields: {
      title: {label: '이미지 설명', type: 'text', order: 1, need: true}, kind: {label: '종류', type: 'select', order: 2, need: true, opts: ['상장', '상패', '트로피', '인증서', '시상식 사진']}, img: {label: '이미지', type: 'shot', order: 3, need: true},
      src: {label: '출처', type: 'text', order: 4}, note: {label: '확인할 점', type: 'text', order: 5}, award: {label: '이어진 수상이력', type: 'text', order: 6, off: true}}},
    plan: {name: '기본 기획', kind: 'view', order: 11, base: 'view'},
    // 이름, 사진, 전화번호는 공개되는 이 파일에 적지 않고 Firebase의 항목으로만 둔다
    org: {name: '조직도', kind: 'items', order: 12, base: 'view', title: 'name', fields: {
      name: {label: '이름', type: 'text', order: 1, need: true}, area: {label: '국내·해외', type: 'select', order: 2, need: true, lock: true, opts: ['국내', '해외']},
      div: {label: '본부·지사', type: 'text', order: 3, need: true}, room: {label: '실·사무실', type: 'text', order: 4}, unit: {label: '팀', type: 'text', order: 5},
      role: {label: '직책', type: 'select', order: 6, need: true, lock: true, opts: ['대표', '본부장', '단장', '실장', '부실장', '팀장', '부팀장', '전문위원', '사원']},
      type: {label: '고용형태', type: 'select', order: 7, need: true, lock: true, opts: ['정규', '단기', '외주', '해외파견', '현지']},
      state: {label: '재직 상태', type: 'select', order: 8, need: true, lock: true, opts: ['재직', '휴직']}, dual: {label: '겸직(쉼표로 구분)', type: 'text', order: 9},
      joined: {label: '근속 기준일(입사일)', type: 'date', order: 9.5}, photo: {label: '사진', type: 'photo', order: 10}, note: {label: '메모', type: 'text', order: 11}, asof: {label: '기준일', type: 'text', order: 12}, order: {label: '순서', type: 'number', order: 13}}},
    // lazy: 자료가 커서 처음에 읽지 않고 화면을 열 때 읽는다
    church: {name: '온누리교회 조직도', kind: 'view', order: 12.5, base: 'view', lazy: true},
    orgunit: {name: '부서와 정원', kind: 'items', order: 13, base: 'view', host: 'org', title: 'name', fields: {
      name: {label: '부서·기구 이름', type: 'text', order: 1, need: true}, level: {label: '구분', type: 'select', order: 2, need: true, lock: true, opts: ['본부', '실', '팀', '이사회·위원회', '별도 조직']},
      div: {label: '속한 본부', type: 'text', order: 3}, room: {label: '속한 실', type: 'text', order: 4}, seat: {label: '정원', type: 'number', order: 5}, lead: {label: '맡은 사람', type: 'text', order: 6}, note: {label: '메모', type: 'text', order: 7}, order: {label: '순서', type: 'number', order: 8}}},
    phone: {name: '전화번호', kind: 'items', order: 14, base: 'view', title: 'name', fields: {
      name: {label: '이름', type: 'text', order: 1, need: true}, org: {label: '기관', type: 'select', order: 2, need: true, lock: true, opts: ['CGN', '온누리교회']},
      area: {label: '구분', type: 'text', order: 3}, dept: {label: '부서', type: 'text', order: 4}, role: {label: '직책·담당', type: 'text', order: 5}, ext: {label: '내선', type: 'text', order: 6}, direct: {label: '직통', type: 'text', order: 7},
      mobile: {label: '휴대전화', type: 'text', order: 8}, note: {label: '메모', type: 'text', order: 9}, asof: {label: '기준일', type: 'text', order: 10}, order: {label: '순서', type: 'number', order: 11}}}
  },

  // 전용 화면이 읽는 자료 이름 → 게시판의 항목을 그 모양으로 바꾸는 방법. 전용 화면이 없는 게시판은 board.js의 기본 화면을 씁니다
  RICH: {
    cards: {from: 'board', make: function (l) { return l; }},
    duties: {from: 'duty', make: function (l) { return l; }},
    budgetposts: {from: 'budgetpost', make: function (l) { return l; }},
    scenes: {from: 'scene', make: function (l) { return l.slice().sort(function (a, b) { return a.from < b.from ? -1 : a.from > b.from ? 1 : 0; }); }},
    history: {from: 'story', make: function (l) {
      var y = {}; l.forEach(function (r) { var k = String(r.date).slice(0, 4); (y[k] = y[k] || []).push(r); });
      return Object.keys(y).sort().map(function (k) { return {id: k, year: k, items: y[k]}; });
    }}
  }
};

// 시설현황 세 게시판은 같은 칸을 쓰고 구분만 다르다(facility.js). 비용과 계약이 들어 있어 기본 권한은 '안 보임'
(function (B) {
  var add = function (id, name, order, kinds) {
    var f = {title: {label: '이름', type: 'text', need: true}, kind: {label: '구분', type: 'select', need: true, opts: kinds}, state: {label: '상태', type: 'select', need: true, opts: ['사용 중', '진행', '예정', '확인 필요', '보류', '완료', '종료']},
      place: {label: '위치', type: 'text'}, use: {label: '용도·내용', type: 'long'}, hold: {label: '소유·계약 형태', type: 'text'}, size: {label: '규모(면적, 대수)', type: 'text'}, floors: {label: '층별(한 줄에 층 | 면적 | 용도)', type: 'long'},
      from: {label: '시작일(공사는 공사한 날)', type: 'date'}, end: {label: '만료일', type: 'date'}, cycle: {label: '점검·납부 주기', type: 'text'}, vendor: {label: '업체·상대', type: 'text'}, cost: {label: '비용', type: 'text'}, owner: {label: '담당', type: 'text'},
      note: {label: '확인할 점', type: 'long'}, src: {label: '출처', type: 'text'}, asof: {label: '자료 기준일', type: 'date'}, order: {label: '순서', type: 'number'}};
    if (id !== 'place') { delete f.hold; delete f.floors; }
    Object.keys(f).forEach(function (k, i) { f[k].order = i + 1; }); B[id] = {name: name, kind: 'items', order: order, base: 'none', title: 'title', fields: f};
  };
  add('place', '건물·공간', 10.81, ['CGN 건물', '교회 안 공간', '임차 공간', '보관 창고', '해외 사무실']);
  // 현장 사진은 건물·공간 화면 안에 나온다. 사진이 커서 그 화면을 열 때만 읽는다
  B.placepic = {name: '현장 사진', kind: 'items', order: 10.815, base: 'none', host: 'place', own: true, lazy: true, title: 'title', fields: {
    title: {label: '찍은 곳(예: 1층 비전홀)', type: 'text', order: 1, need: true}, place: {label: '건물·공간', type: 'ref', from: 'place', order: 2, need: true}, date: {label: '찍은 날', type: 'date', order: 3, need: true},
    note: {label: '설명', type: 'long', order: 4}, img: {label: '사진', type: 'shot', order: 5, need: true, max: 260000}}};
  add('facility', '시설 점검·계약', 10.82, ['소방·전기·안전보건', '보안·출입', '위생·환경', '전산·통신 설비', '공과금', '공사·수선']);
  // 용역 인원. 개인정보라 권한을 따로 주고, 바뀐 기록과 처리한 요청에는 이름만 남긴다(brief)
  B.crew = {name: '용역 인원', kind: 'items', order: 10.835, base: 'none', host: 'asset', own: true, brief: ['name', 'asset'], title: 'name', fields: {
    name: {label: '이름', type: 'text', order: 1, need: true}, asset: {label: '용역', type: 'ref', from: 'asset', order: 2, need: true}, job: {label: '맡은 일', type: 'select', order: 3, need: true, opts: ['안내', '미화']},
    state: {label: '상태', type: 'select', order: 4, need: true, opts: ['근무 중', '그만둠']}, photo: {label: '증명사진', type: 'photo', order: 5}, born: {label: '생년(예: 1965)', type: 'text', order: 6, like: '^(19|20)\\d\\d$'},
    joined: {label: '입사년월(예: 2024.03)', type: 'text', order: 7, like: '^20\\d\\d\\.(0?[1-9]|1[0-2])$'}, turn: {label: '근무교대일(예: 격일, 매주 월요일)', type: 'text', order: 8}, hours: {label: '근무 시간(예: 07:00~15:00)', type: 'text', order: 9}, note: {label: '메모', type: 'long', order: 10}}};
  add('asset', '차량·렌탈·기타', 10.83, ['법인차', '렌터카', '렌탈 기기', '보험', '용역']);
})(window.P.BOARDS);
// 이미 만들어진 게시판의 칸 이름 가운데 새 이름으로 바꿀 것. 관리 화면에서 직접 바꾼 이름은 그대로 둔다
window.P.OLDLABEL = ['쓰임·내용', '층별(한 줄에 층 | 면적 | 쓰임)'];
