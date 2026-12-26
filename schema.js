// 플랫폼의 구조 정의. 마스터가 로그인할 때 Firebase에 없는 것만 들어가며, 그 뒤에는 관리 화면에서 바꾼 값이 기준이 됩니다.
// 게시판, 항목(칸), 팀, 업무 종류는 모두 자료이므로 늘리거나 바꿔도 코드와 Firebase 규칙을 고치지 않습니다.
window.P = {
  SCHEMA: 2, ROOT: 'platform', DOMAIN: '@cgnmail.net',

  LEVELS: {none: '안 보임', view: '보기', propose: '승인 후 수정', edit: '바로 수정'},

  // 칸의 종류. 새 종류는 여기에 한 줄을 더하고 board.js의 input()에 입력 방법을 적습니다
  TYPES: {text: '짧은 글', long: '긴 글', select: '고르기', team: '팀', date: '날짜', number: '숫자', check: '표시', link: '링크'},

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
    year: {name: '연간 누적', kind: 'view', order: 6, base: 'none'},
    budget: {name: '2027 예산', kind: 'view', order: 7, base: 'none'},
    budgetpost: {name: '예산 게시글', kind: 'items', order: 8, base: 'none', host: 'budget', title: 'title', fields: {
      title: {label: '제목', type: 'text', order: 1, need: true}, date: {label: '날짜', type: 'date', order: 2, need: true}, body: {label: '내용', type: 'long', order: 3}}},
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
    plan: {name: '기본 기획', kind: 'view', order: 11, base: 'view'}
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
