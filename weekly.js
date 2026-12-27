// 주간업무보고: 팀별 작성 현황과 취합본. 경영관리실 PC의 주간보고.py가 공유 드라이브를 보고 yt-data 가지의 weekly.json에 올린 것을 읽는다
// 저장소가 공개라 현황에는 팀 이름과 시각, 장 수만 있다. 파일은 드라이브 검색으로 열어, 폴더 권한이 있는 사람만 볼 수 있다
// 보고 본문은 Firebase(views/weeklydoc)에 있고 '주간업무보고 본문' 권한이 있는 사람만 읽는다. 같은 PC의 본문.py가 넣는다
(function (P) {
  var h = P.h, URL_ = 'https://raw.githubusercontent.com/cgn210-alt/cgn-platform/yt-data/weekly.json', FOLDER = '011_주간업무보고_매주(목)', PC = 'G:\\공유 드라이브\\경영관리실\\B+공통\\' + FOLDER;
  var TEAMS = [['hr', '01', '인사팀'], ['it', '02', 'IT솔루션팀'], ['ops', '03', '운영관리팀']], LAST = '11.경영관리실_주간업무보고_', box = null, got = 0;
  var doc = null, body = null, day = '', asked = false, failed = false;
  P.pages.weekly = {make: make, refresh: function () {}, open: function () { load(); read(); }, wake: read, rows: rows, show: show, waiting: function () { return !may() || doc ? '' : failed ? '주간업무보고 본문을 불러오지 못해 결과에서 빠져 있습니다.' : '주간업무보고 본문을 불러오는 중입니다.'; }};

  function find(name) { return 'https://drive.google.com/drive/search?q=' + encodeURIComponent('title:"' + name + '"') + '&authuser=' + encodeURIComponent(P.$('who').textContent); } // 구글 계정이 여러 개여도 로그인한 회사 계정으로 연다
  function link(name, text, on) { return h('a.w-btn' + (on ? '.on' : ''), {href: find(name), target: '_blank', rel: 'noopener noreferrer'}, text); }
  // 웹 드라이브에서 고치면 나눔고딕이 바뀌므로, 쓸 때는 PC 드라이브의 파일을 파워포인트로 열게 한다
  function copy(name) {
    var path = PC + (name ? '\\' + name + '.pptx' : '');
    return h('button.w-btn.on', {type: 'button', onclick: function () {
      var b = this; navigator.clipboard.writeText(path).then(function () { b.textContent = '복사했습니다'; setTimeout(function () { b.textContent = 'PC 파일 위치 복사'; }, 2500); }).catch(function () { window.prompt('이 위치를 복사해 주세요.', path); });
    }}, 'PC 파일 위치 복사');
  }
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function time(s) { var d = new Date(s * 1000); return (d.getMonth() + 1) + '.' + d.getDate() + ' ' + two(d.getHours()) + ':' + two(d.getMinutes()); }
  function report(c) { return '20' + c.slice(0, 2) + '.' + Number(c.slice(2, 4)) + '.' + Number(c.slice(4)); }
  function end(w) { var p = w.due.split('-'); return new Date(+p[0], p[1] - 1, +p[2], 14); }
  function dueText(w) { var d = end(w); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일(' + '일월화수목금토'[d.getDay()] + ') 오후 2시'; }

  function make() {
    box = h('div', {'aria-live': 'polite'}, h('p.g-small', null, '불러오는 중입니다.')); got = 0;
    return [h('h2', null, '주간업무보고'), h('p.mp-small', null, '팀별 파일을 PC의 구글 드라이브에서 파워포인트로 쓰고 저장하면, 세 팀이 모두 작성된 뒤 인사팀, IT솔루션팀, 운영관리팀 차례로 경영관리실 파일에 취합됩니다.'), h('p.k-tip', null, h('b', null, '작성은 PC의 구글 드라이브에서 해 주세요. '), '웹에서 고치면 나눔고딕이 다른 글꼴로 바뀔 수 있습니다. ‘PC 파일 위치 복사’를 누른 뒤 파일 탐색기 주소창에 붙여 넣고 Enter를 누르면 파워포인트로 열립니다. 드라이브 문자가 G가 아닌 PC에서는 맨 앞 글자만 바꿔 주세요.'), box, body = h('div')];
  }
  function load() {
    if (Date.now() - got < 6e4) return; got = Date.now();
    fetch(URL_ + '?t=' + Math.floor(got / 6e4)).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(draw).catch(function () {
      got = 0; box.replaceChildren(h('p.g-small', null, '현황을 불러오지 못했습니다. ', h('button.w-btn', {type: 'button', onclick: load}, '다시 불러오기')));
    });
  }
  /* 보고 본문 */
  function may() { return P.live.indexOf('weeklydoc') >= 0; }
  function read() {
    if (asked || !may()) return; asked = true; failed = false; paper();
    P.read('views/weeklydoc').then(function (s) { doc = s ? JSON.parse(s).weeks : []; if (!day && doc[0]) day = doc[0].d; paper(); P.run.touch(['extra'], ['results']); })
      .catch(function () { asked = false; failed = true; paper(); P.run.touch([], ['results']); });
  }
  function rows() {
    return (doc || []).flatMap(function (w) {
      var iso = '20' + w.d.slice(0, 2) + '-' + w.d.slice(2, 4) + '-' + w.d.slice(4);
      return w.items.map(function (x, i) { return {key: 'weekly/' + w.d + '-' + i, src: P.srcName('weekly'), board: 'weekly', view: 'weekly', ref: w.d + '-' + i, year: iso.slice(0, 4), dept: x[0], title: x[1], meta: x[0] + ' · ' + report(w.d) + ' 보고', body: x[2], days: [[iso, iso]], months: []}; });
    });
  }
  function show(ref) {
    day = ref.slice(0, 6); load(); paper(); var e = body.querySelector('[data-at="' + ref + '"]'); if (!e) return; e.classList.add('mp-hit');
    setTimeout(function () { e.scrollIntoView({block: 'center'}); }, 60);
  }
  function paper() {
    if (!may()) return; var at = (doc || []).map(function (w) { return w.d; }).indexOf(day), w = (doc || [])[at];
    if (!w) { body.replaceChildren(h('section.k-doc', null, h('h3', null, '보고 내용'), h('p.g-small', null, failed ? ['본문을 불러오지 못했습니다. ', h('button.w-btn', {type: 'button', onclick: read}, '다시 불러오기')] : doc ? '아직 올린 본문이 없습니다.' : '불러오는 중입니다.'))); return; }
    var go = function (d) { day = d; paper(); }, pick = h('select.w-in', {'aria-label': '보고일 고르기', onchange: function () { go(this.value); }}, doc.map(function (x) { return h('option', {value: x.d}, report(x.d)); })); pick.value = day;
    var teams = w.items.map(function (x) { return x[0]; }).filter(function (t, i, l) { return l.indexOf(t) === i; });
    body.replaceChildren(h('section.k-doc', {'aria-label': report(day) + ' 보고 내용'}, h('div.k-head', null, h('h3', null, '보고 내용'), h('div.k-pick', null, h('button.w-btn', {type: 'button', disabled: !doc[at + 1], onclick: function () { go(doc[at + 1].d); }}, '지난주'), pick, h('button.w-btn', {type: 'button', disabled: !at, onclick: function () { go(doc[at - 1].d); }}, '다음 주'))),
      h('div.k-papers.is-' + Math.min(teams.length, 3), null, teams.map(function (t) {
        return h('section.mp-panel', null, h('h4', null, t), w.items.map(function (x, i) { return x[0] === t && h('div.k-item', {'data-at': day + '-' + i}, h('h5', null, x[1]), x[2].length > 0 && h('ul', null, x[2].map(function (l) { return h('li' + (/^[-–]/.test(l) ? '.is-sub' : ''), null, l.replace(/^[-–]\s*/, '')); }))); }));
      })), h('p.g-small', null, '파워포인트의 글만 옮긴 것입니다. 그림과 표는 드라이브의 파일에서 봐 주세요.')));
  }
  function draw(v) {
    var w = v.weeks[0], past = v.weeks.slice(1), over = new Date() > end(w);
    box.replaceChildren(h('section.mp-panel.k-now', null,
      h('div.k-head', null, h('h3', null, report(w.d) + ' 보고'), h('p', null, '마감 ', h('b', null, dueText(w))), link(FOLDER, '드라이브 폴더')),
      h('ul.k-teams', null, TEAMS.map(function (t) {
        var at = w.teams[t[0]]; return h('li', null, h('h4', null, t[2]), h('em.f-state' + (at ? '.k-ok' : over ? '.k-late' : ''), null, at ? '작성됨' : over ? '마감 지남' : '작성 전'), h('p.g-small', null, at ? time(at) + ' 저장' : '빈 양식이 준비돼 있습니다.'), h('div.k-open', null, copy(t[1] + '.' + t[2] + '_' + w.d), link(t[1] + '.' + t[2] + '_' + w.d, '웹에서 보기')));
      })),
      h('div.k-sum', null, h('div', null, h('h4', null, '경영관리실 취합본'), h('p.g-small', null, w.done ? time(w.done.at) + ' 저장, ' + w.done.n + '장' : '세 팀이 모두 작성하면 만들어집니다.')), w.done && link(LAST + w.d, '취합본 열기', true))),
      past.length ? h('section.k-past', null, h('h3', null, '지난 보고'), h('div.mp-panel.k-scroll', {tabindex: '0', role: 'region', 'aria-label': '지난 보고'}, h('table.mp-table', null,
        h('thead', null, h('tr', null, ['보고일'].concat(TEAMS.map(function (t) { return t[2]; }), '취합본').map(function (t) { return h('th', {scope: 'col'}, t); }))),
        h('tbody', null, past.map(function (x) {
          return h('tr', null, h('th', {scope: 'row'}, report(x.d)), TEAMS.map(function (t) { var at = x.teams[t[0]]; return h('td', null, at ? h('a', {href: find(t[1] + '.' + t[2] + '_' + x.d), target: '_blank', rel: 'noopener noreferrer'}, time(at)) : '없음'); }), h('td', null, x.done ? h('a', {href: find(LAST + x.d), target: '_blank', rel: 'noopener noreferrer'}, x.done.n + '장') : '없음'));
        }))))) : '',
      h('p.g-small.k-note', null, '현황은 평일 9시부터 19시까지 10분마다 확인해 바뀐 때만 올립니다. 마지막으로 바뀐 때: ' + time(v.at)));
  }
})(window.P);
