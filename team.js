// 경영관리실 조직현황: 팀원 업무일지를 달마다 모아 숫자로 보여 주고, 팀장과 마스터가 의견을 적는다. 개인 점수나 순위는 만들지 않는다
(function (P) {
  var h = P.h, T = P.team = {}, st = {team: '', month: '', who: '', turn: 0}, last = null;
  var COLOR = {'업무': '#f06400', '기타 업무': '#c99000', '사역': '#2a78d6', '휴식': '#c3c9d2'};
  function span(m) { var n = Math.round(m), a = Math.floor(n / 60), b = n % 60; return [a && a + '시간', (b || !a) && b + '분'].filter(Boolean).join(' '); }
  function sum(l, f) { return l.reduce(function (a, r) { return a + f(r); }, 0); }
  function min(l) { return sum(l, function (r) { return r.min; }); }
  function group(l, f) { var o = {}; l.forEach(function (r) { var k = f(r); o[k] = (o[k] || 0) + r.min; }); return Object.keys(o).map(function (k) { return [k, o[k]]; }).sort(function (a, b) { return b[1] - a[1]; }); }
  function shift(m, n) { var d = new Date(+m.slice(0, 4), +m.slice(5) - 1 + n, 1); return d.getFullYear() + '-' + P.two(d.getMonth() + 1); }
  function mine() { return P.sorted(P.teams).filter(function (t) { return P.master || (P.teams[t].leads || {})[P.key] === true; }); }
  T.any = function () { return mine().length > 0 || !!(P.me && P.me.team); };

  // 한 사람의 한 달 기록. 계산 방식은 업무일지 화면과 같은 것을 쓴다
  function load(key, a, b) {
    return P.ref('worklog/' + key + '/days').orderByKey().startAt(a + '-01').endAt(b + '-31').once('value').then(function (s) {
      var d = s.val() || {}; return P.run.apply('workitems', Object.keys(d).map(function (k) { return Object.assign({id: k}, d[k]); })).map(function (r) { r.person = key; return r; });
    });
  }
  function sums(l, people) {
    var w = l.filter(function (r) { return r.work; }), t = min(w), days = new Set(w.map(function (r) { return r.person + r.date; })).size, name = function (r) { return r.team || '관련 팀 없음'; };
    return {people: people, wrote: new Set(l.map(function (r) { return r.person; })).size, days: days, total: t, avg: days ? t / days : 0, load: t ? sum(w, function (r) { return r.min * r.load; }) / t : 0,
      hard: t ? min(w.filter(function (r) { return r.load >= 4; })) / t : 0, off: t ? sum(w, function (r) { return r.off; }) / t : 0, sudden: t ? min(w.filter(function (r) { return r.sudden; })) / t : 0,
      groups: group(w, function (r) { return r.group; }), kinds: group(w, function (r) { return r.kind; }), teams: group(w, name), tasks: group(w.filter(function (r) { return r.task; }), function (r) { return r.task; }), weeks: group(w, function (r) { return String(Math.ceil((+r.date.slice(8) + (new Date(r.date.slice(0, 8) + '01T00:00').getDay() + 6) % 7) / 7)); }).sort(function (a, b) { return a[0] - b[0]; })};
  }
  T.sums = sums;
  function pct(n) { return Math.round(n * 100) + '%'; }
  function tile(name, value, sub) { return h('div.mp-panel.g-tile', null, h('span.g-small', null, name), h('b', null, value), h('span.g-small', null, sub)); }
  function bars(title, list, note, label) {
    var top = Math.max.apply(null, list.map(function (x) { return x[1]; }).concat(1)), all = sum(list, function (x) { return x[1]; });
    return h('div.mp-panel', null, h('h3', null, title), note && h('p.g-small', null, note), list.length ? h('div.g-bars', null, list.slice(0, 15).map(function (x) {
      return h('div', {role: 'img', 'aria-label': (label ? label(x[0]) : x[0]) + ' ' + span(x[1])}, h('span', null, label ? label(x[0]) : x[0]), h('i', null, h('b', {style: 'width:' + x[1] / top * 100 + '%;background:' + (COLOR[x[0]] || '#f06400')})), h('span.g-small', null, span(x[1]) + ' · ' + pct(x[1] / all))); })) : h('p.g-small', null, '기록이 없습니다.'));
  }
  function report(s, was) {
    var d = was && was.total ? s.total - was.total : null;
    return [h('div.g-tiles', null, tile('팀 업무 시간', span(s.total), !was ? '한 달 합계' : d === null ? '지난달 기록 없음' : '지난달보다 ' + span(Math.abs(d)) + (d >= 0 ? ' 늘어남' : ' 줄어듦')), tile('한 사람 하루 평균', span(s.avg), '기록한 날 ' + s.days + '일'),
      tile('평균 노동강도', s.load.toFixed(1), '4 이상 ' + pct(s.hard)), tile('근무시간 밖', pct(s.off), '평일 9~18시 밖과 주말'), tile('갑자기 생긴 일', pct(s.sudden), '업무 시간 가운데'), tile('기록한 사람', s.wrote + '명', '팀원 ' + s.people + '명')),
      h('div.g-two', null, bars('업무 종류', s.kinds), bars('주별 업무 시간', s.weeks, '월요일에 시작하는 주로 나눕니다.', function (w) { return w + '주'; }), bars('관련 과제', s.tasks, '업무일지에서 업무판의 과제를 고른 기록만 셉니다.'), bars('관련 팀', s.teams))];
  }

  T.draw = function () {
    var box = P.$('teambox'); if (!box) return; var list = mine(); last = null;
    if (!st.month) { var n = new Date(); st.month = n.getFullYear() + '-' + P.two(n.getMonth() + 1); }
    if (!list.length) return opened(box);
    if (list.indexOf(st.team) < 0) { st.team = list.filter(function (t) { return Object.keys(P.teams[t].members || {}).length; })[0] || list[0]; st.who = ''; }
    var turn = ++st.turn, team = st.team, month = st.month, info = P.teams[team], people = Object.keys(info.members || {});
    var tools = h('div.g-tools', null, h('div.g-seg', {role: 'group', 'aria-label': '팀 고르기'}, list.map(function (t) { return h('button.w-btn' + (t === team ? '.on' : ''), {type: 'button', 'aria-pressed': String(t === team), onclick: function () { st.team = t; st.who = ''; T.draw(); }}, P.teamName(t)); })), monthBox());
    var out = h('div', null, h('p.g-small', null, '불러오는 중입니다.')); box.replaceChildren(h('h2', null, '경영관리실 조직현황'), h('p.g-small', null, '팀원의 업무일지를 달마다 모은 것입니다. 팀 단위로만 견주며 개인 점수와 순위는 만들지 않습니다.'), tools, people.length ? P.faces(info.members, function (k) { if (T.show) T.show(k); }) : '', out);
    if (!people.length) { out.replaceChildren(h('p', null, '이 팀에 등록한 팀원이 없습니다.' + (P.master ? ' 관리 메뉴에서 팀을 정해 주세요.' : ''))); if (P.master) compare(out, turn); return; }
    var prev = shift(month, -1);
    Promise.all([Promise.all(people.map(function (k) { return load(k, prev, month); })), P.read('review/' + team + '/' + month), P.read('open/' + team + '/' + month)]).then(function (r) {
      if (turn !== st.turn) return;
      var all = r[0].flat(), now = all.filter(function (x) { return x.date.slice(0, 7) === month; }), was = all.filter(function (x) { return x.date.slice(0, 7) === prev; }), s = sums(now, people.length);
      last = {rows: now, team: team, month: month}; out.replaceChildren.apply(out, report(s, sums(was, people.length)).concat([goals(team), opinion(team, month, r[1] || {}, r[2], s), records(now, people, info)]).filter(Boolean)); if (P.master) compare(out, turn);
    }).catch(function (e) { if (turn === st.turn) out.replaceChildren(h('p.g-err', null, '불러오지 못했습니다: ' + e.message)); });
  };
  function monthBox() {
    return h('div.g-seg', null, h('button.w-btn', {type: 'button', 'aria-label': '지난달', onclick: function () { st.month = shift(st.month, -1); T.draw(); }}, '‹'), h('input.w-in', {type: 'month', value: st.month, 'aria-label': '달 고르기', onchange: function () { if (/^\d{4}-\d\d$/.test(this.value)) { st.month = this.value; T.draw(); } }}), h('button.w-btn', {type: 'button', 'aria-label': '다음 달', onclick: function () { st.month = shift(st.month, 1); T.draw(); }}, '›'));
  }
  function goals(team) {
    if (!P.can('board', 'view')) return null;
    var l = P.list('board').filter(function (r) { return r.team === team; }), n = {}, today = new Date(), iso = today.getFullYear() + '-' + P.two(today.getMonth() + 1) + '-' + P.two(today.getDate()); l.forEach(function (r) { n[r.state] = (n[r.state] || 0) + 1; });
    var late = l.filter(function (r) { return r.due && r.due < iso && r.state !== '완료' && r.state !== '보류'; });
    return h('div.mp-panel.g-gap', null, h('h3', null, '업무판의 과제 진행(지금)'), h('p', null, l.length ? Object.keys(n).map(function (k) { return k + ' ' + n[k]; }).join(' · ') + ' · 기한 지남 ' + late.length : '이 팀의 과제가 없습니다.'), late.length > 0 && h('ul', null, late.map(function (r) { return h('li', null, r.title + ' (' + r.due + ')'); })));
  }
  function opinion(team, month, rev, open, s) {
    var role = P.master ? 'master' : 'lead', other = P.master ? 'lead' : 'master', name = {lead: '팀장 의견', master: '마스터 의견'}, mine = rev[role] || {}, t = h('textarea.w-in', {rows: 4, maxLength: 3000, value: mine.text || '', 'aria-label': name[role], placeholder: '이달의 성과, 업무량, 다음 달에 살필 점'});
    return h('div.mp-panel.g-gap', null, h('h3', null, '이달의 의견'), rev[other] && rev[other].text ? h('div.g-quote', null, h('span.g-small', null, name[other] + ' · ' + P.stamp(rev[other].at)), h('p', null, rev[other].text)) : h('p.g-small', null, '아직 적은 ' + name[other] + '이 없습니다.'),
      h('label.g-lab', null, name[role], t), h('div.g-tools', null, h('button.w-btn.on', {type: 'button', onclick: function () { P.done(P.ref('review/' + team + '/' + month + '/' + role).set({text: t.value.trim(), at: Date.now(), by: P.mail}), '의견을 저장했습니다.').then(function (ok) { if (ok) T.draw(); }); }}, '의견 저장'),
        h('button.w-btn', {type: 'button', onclick: function () { P.ask('팀원에게 공개할까요?', '팀 합계와 저장한 의견을 이 팀 팀원에게 공개합니다. 개인별 기록은 공개되지 않습니다.' + (s.wrote < 3 ? ' 다만 기록한 사람이 ' + s.wrote + '명이라 합계만으로도 누구의 기록인지 짐작할 수 있습니다.' : ''), '공개').then(function (yes) { if (yes) P.done(P.ref('open/' + team + '/' + month).set({sum: JSON.stringify(s), lead: (rev.lead || {}).text || '', master: (rev.master || {}).text || '', at: Date.now(), by: P.mail}), '팀원에게 공개했습니다.').then(function (ok) { if (ok) T.draw(); }); }); }}, open ? '새 내용으로 다시 공개' : '팀원에게 공개'),
        open && h('button.w-btn', {type: 'button', onclick: function () { P.done(P.ref('open/' + team + '/' + month).remove(), '공개를 거두었습니다.').then(function (ok) { if (ok) T.draw(); }); }}, '공개 거두기'), open && h('span.g-small', null, P.stamp(open.at) + ' 공개')));
  }
  function records(rows, people, info) {
    var body = h('div'), pick = h('select.w-in', {'aria-label': '팀원 고르기', onchange: function () { st.who = this.value; show(); }}, h('option', {value: ''}, '팀원 고르기'), people.slice().sort(function (a, b) { return info.members[a].localeCompare(info.members[b], 'ko'); }).map(function (k) { return h('option', {value: k}, info.members[k]); }));
    pick.value = people.indexOf(st.who) >= 0 ? st.who : '';
    function show() {
      var l = rows.filter(function (r) { return r.person === st.who; }), days = Array.from(new Set(l.map(function (r) { return r.date; }))).sort().reverse();
      body.replaceChildren.apply(body, !st.who ? [] : !l.length ? [h('p.g-small', null, '이달에 적은 기록이 없습니다.')] : days.map(function (d) { var x = l.filter(function (r) { return r.date === d; }); return h('div.g-day', null, h('h4', null, d + ' · ' + span(min(x.filter(function (r) { return r.work; })))), h('ul', null, x.map(function (r) { return h('li', null, r.s + '~' + r.e + ' ' + r.title, h('span.g-small', null, ' ' + [r.kind, r.team, r.task, '강도 ' + r.load, r.sudden && '갑자기 생긴 일', r.note].filter(Boolean).join(' · '))); }))); }));
    }
    show(); T.show = function (k) { st.who = pick.value = k; show(); pick.closest('.mp-panel').scrollIntoView({block: 'start'}); };
    return h('div.mp-panel.g-gap', null, h('div.g-head', null, h('h3', null, '세부 기록'), h('button.w-btn', {type: 'button', disabled: !rows.length, onclick: csv}, '표로 내려받기(CSV)')), h('p.g-small', null, '본인, 팀장, 마스터만 볼 수 있습니다. 업무를 돕고 나누는 데에만 써 주세요.'), pick, body);
  }
  function csv() {
    var cell = function (v) { v = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }, m = P.teams[last.team].members || {};
    var out = [['날짜', '팀', '이름', '시작', '마침', '분', '묶음', '종류', '제목', '관련 팀', '관련 과제', '노동강도', '갑자기 생긴 일', '근무시간 밖(분)', '메모']].concat(last.rows.map(function (r) { return [r.date, P.teamName(last.team), m[r.person], r.s, r.e, r.min, r.group, r.kind, r.title, r.team, r.task, r.load, r.sudden ? '예' : '', r.off, r.note]; }));
    P.save('업무일지_' + P.teamName(last.team) + '_' + last.month + '.csv', '\ufeff' + out.map(function (r) { return r.map(cell).join(','); }).join('\r\n'), 'text/csv');
  }
  function compare(out, turn) {
    var ids = P.sorted(P.teams).filter(function (t) { return Object.keys(P.teams[t].members || {}).length; }), month = st.month; if (ids.length < 2) return;
    Promise.all(ids.map(function (t) { var p = Object.keys(P.teams[t].members); return Promise.all(p.map(function (k) { return load(k, month, month); })).then(function (l) { return sums(l.flat(), p.length); }); })).then(function (r) {
      if (turn !== st.turn) return;
      out.append(h('div.mp-panel.g-gap', null, h('h3', null, '팀별로 한눈에'), h('div.scroll', null, h('table.g-table', null, h('thead', null, h('tr', null, ['팀', '기록한 사람', '업무 시간', '하루 평균', '평균 강도', '근무시간 밖', '갑자기 생긴 일', '가장 많은 종류'].map(function (x) { return h('th', {scope: 'col'}, x); }))),
        h('tbody', null, r.map(function (s, i) { return h('tr', null, h('th', {scope: 'row'}, P.teamName(ids[i])), [s.wrote + '/' + s.people, span(s.total), span(s.avg), s.load.toFixed(1), pct(s.off), pct(s.sudden), (s.kinds[0] || ['-'])[0]].map(function (x) { return h('td', null, x); })); })))), h('p.g-small', null, '팀마다 맡은 일이 달라 숫자가 크다고 더 잘한 것은 아닙니다.')));
    }).catch(function () {});
  }
  // 팀장이 아닌 팀원: 공개한 팀 합계와 의견만 본다
  function opened(box) {
    var turn = ++st.turn, team = P.me && P.me.team, out = h('div', null, h('p.g-small', null, '불러오는 중입니다.')); box.replaceChildren(h('h2', null, P.teamName(team) + ' 현황'), h('p.g-small', null, '팀장이나 마스터가 공개한 달의 팀 합계와 의견입니다.'), P.faces((P.teams[team] || {}).members || {}), h('div.g-tools', null, monthBox()), out);
    P.read('open/' + team + '/' + st.month).then(function (o) {
      if (turn !== st.turn) return; if (!o) { out.replaceChildren(h('p', null, '이달의 현황은 아직 공개되지 않았습니다.')); return; }
      out.replaceChildren.apply(out, report(JSON.parse(o.sum)).concat([h('div.mp-panel.g-gap', null, h('h3', null, '이달의 의견'), ['lead', 'master'].map(function (k) { return o[k] && h('div.g-quote', null, h('span.g-small', null, k === 'lead' ? '팀장 의견' : '마스터 의견'), h('p', null, o[k])); }), !o.lead && !o.master && h('p.g-small', null, '적은 의견이 없습니다.'))]));
    }).catch(function (e) { if (turn === st.turn) out.replaceChildren(h('p.g-err', null, '불러오지 못했습니다: ' + e.message)); });
  }
})(window.P);
