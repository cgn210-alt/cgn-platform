// 시설현황: 건물·공간(place), 시설 점검·계약(facility), 차량·렌탈·기타(asset). 세 게시판이 칸과 화면을 함께 쓴다
// 주소, 계약, 금액은 공개되는 이 파일에 적지 않고 Firebase의 항목으로만 둔다
(function (P) {
  var h = P.h, DONE = ['완료', '종료'], WARN = ['확인 필요', '보류'], NEAR = 90;
  var LEAD = {place: 'CGN이 쓰고 관리하는 건물과 공간입니다. 이름을 누르면 자세한 내용과 출처를 봅니다.', facility: '건물의 점검, 유지보수 계약, 공과금과 공사 이력입니다.', asset: '차량, 렌탈 기기, 보험과 용역 계약입니다.'};
  Object.keys(LEAD).forEach(page);

  function today() { var d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); }
  function left(r) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(r.end || ''); return m && DONE.indexOf(r.state) < 0 ? Math.round((Date.UTC(+m[1], m[2] - 1, +m[3]) - today()) / 864e5) : null; }
  function day(d) { return String(d || '').split('-').map(function (x, i) { return i ? String(Number(x)) : x; }).join('.'); }
  function span(r) { return r.from || r.end ? (r.from === r.end || !r.end ? day(r.from) : day(r.from) + ' ~ ' + day(r.end)) : ''; }
  function dday(r) { var n = left(r); return n === null || n > NEAR ? null : h('em.f-due' + (n < 0 ? '.is-over' : ''), null, n < 0 ? '만료일 지남' : n === 0 ? '오늘 만료' : n + '일 남음'); }
  function badge(r) { return r.state && r.state !== '사용 중' ? h('em.f-state' + (WARN.indexOf(r.state) >= 0 ? '.is-warn' : ''), null, r.state) : null; }
  // 층별 칸은 한 줄에 '층 | 면적 | 쓰임'으로 적는다
  function floors(r) {
    var l = String(r.floors || '').split('\n').filter(function (x) { return x.trim(); }).map(function (x) { return x.split('|').map(function (c) { return c.trim(); }); }); if (!l.length) return null;
    return h('table.f-floors', null, h('caption', null, '층별 면적과 쓰임'), h('thead', null, h('tr', null, ['층', '면적', '쓰임'].map(function (t) { return h('th', {scope: 'col'}, t); }))), h('tbody', null, l.map(function (c) { return h('tr', null, h('th', {scope: 'row'}, c[0]), h('td.f-num', null, c[1] || ''), h('td', null, c.slice(2).join(' | '))); })));
  }

  function page(id) {
    var st = {q: '', kind: ''}, head = null, out = null, q = null;
    P.pages[id] = {make: make, refresh: refresh, show: detail};
    function rows() { return P.list(id).sort(function (a, b) { return (a.order || 999) - (b.order || 999) || String(b.from || '').localeCompare(String(a.from || '')) || String(a.title).localeCompare(String(b.title), 'ko'); }); }
    function kinds(l) { var o = (((P.boards[id].fields || {}).kind || {}).opts || []).slice(); l.forEach(function (r) { if (o.indexOf(r.kind || '') < 0) o.push(r.kind || ''); }); return o.filter(function (k) { return l.some(function (r) { return (r.kind || '') === k; }); }); }

    function make() {
      head = h('div'); out = h('div'); q = h('input.w-in', {type: 'search', placeholder: '이름, 업체, 담당, 위치로 찾기', 'aria-label': P.boards[id].name + ' 찾기', oninput: function () { st.q = this.value; fill(); }}); refresh();
      return [h('div.f-page', null, h('h2', null, P.boards[id].name), h('p.f-lead', null, LEAD[id]), head, h('div.f-find', null, q), out), P.can(id, 'propose') ? P.board.panel(id, false) : ''];
    }
    function refresh() {
      if (!out) return; soon(); fill();
      var d = P.$('modal'), k = d && d.open && String(d._id || ''); if (k && k.indexOf(id + '-') === 0) detail(k.slice(id.length + 1));
    }
    // 만료일이 90일 안이거나 지난 것을 먼저 보여 준다
    function soon() {
      var l = rows().filter(function (r) { var n = left(r); return n !== null && n <= NEAR; }).sort(function (a, b) { return left(a) - left(b); });
      head.replaceChildren(l.length ? h('section.mp-panel.f-soon', {'aria-label': '기한이 다가온 것'}, h('h3', null, '기한이 다가온 것 ' + l.length + '건'), h('ul', null, l.map(function (r) { return h('li', null, h('button', {type: 'button', 'aria-haspopup': 'dialog', onclick: function () { detail(r.id); }}, h('b', null, r.title), h('span', null, day(r.end)), dday(r))); }))) : '');
    }
    function fill() {
      var all = rows(), w = st.q.trim().toLowerCase(), ks = kinds(all); if (st.kind && ks.indexOf(st.kind) < 0) st.kind = '';
      var l = all.filter(function (r) { return (!st.kind || r.kind === st.kind) && (!w || ['title', 'kind', 'state', 'place', 'use', 'hold', 'size', 'floors', 'vendor', 'owner', 'cycle', 'cost', 'note'].map(function (k) { return r[k] || ''; }).join(' ').toLowerCase().indexOf(w) >= 0); });
      var chip = function (k, t, n) { return h('button.g-chip', {type: 'button', 'aria-pressed': String(st.kind === k), onclick: function () { st.kind = k; fill(); }}, t + ' ' + n); };
      out.replaceChildren(h('div', null, ks.length > 1 && h('div.g-count', {role: 'group', 'aria-label': '구분 고르기'}, chip('', '전체', all.length), ks.filter(Boolean).map(function (k) { return chip(k, k, all.filter(function (r) { return r.kind === k; }).length); })),
        l.length ? kinds(l).map(function (k) { var x = l.filter(function (r) { return (r.kind || '') === k; }); return h('section.f-group', null, h('h3', null, k || '구분 없음', h('span', null, x.length + '건')), h('ul.f-cards', null, x.map(card))); }) : h('p', null, all.length ? '찾는 항목이 없습니다.' : '아직 적은 항목이 없습니다.')));
    }
    function lines(r, full) {
      var f = [['위치', r.place], ['소유·계약', r.hold], ['규모', r.size], ['쓰임', full ? r.use : ''], ['기간', id === 'facility' && r.kind === '공사·수선' ? '' : span(r)], ['날짜', id === 'facility' && r.kind === '공사·수선' ? span(r) : ''], ['주기', r.cycle], ['업체·상대', r.vendor], ['비용', r.cost], ['담당', r.owner]];
      if (full) f.push(['확인할 점', r.note], ['출처', r.src], ['자료 기준일', day(r.asof)]);
      return h('dl.g-dl', null, f.map(function (x) { return x[1] ? [h('dt', null, x[0]), h('dd', null, x[1])] : null; }));
    }
    function card(r) {
      return h('li.mp-panel' + (r.floors ? '.is-wide' : ''), null, h('div.f-top', null, h('h4', null, h('button', {type: 'button', 'aria-haspopup': 'dialog', onclick: function () { detail(r.id); }}, r.title)), badge(r), dday(r), r._own && h('em.f-state', null, '마스터만')),
        r.use && h('p.f-use', null, r.use), lines(r), floors(r), r.note && h('p.f-note', null, h('b', null, '확인할 점 '), r.note));
    }
    function detail(k) {
      var r = rows().filter(function (x) { return x.id === k; })[0]; if (!r) { P.say('그 사이 없어진 항목입니다.', true); return; }
      P.board.modal(r.title, [h('div.f-top', null, badge(r), dday(r)), lines(r, true), floors(r),
        h('div.g-foot', null, h('button.w-btn', {type: 'button', onclick: function () { P.$('modal').close(); }}, '닫기'), P.can(id, 'propose') && h('button.w-btn.on', {type: 'button', onclick: function () { P.board.open(id, k, null, function () { if (rows().some(function (x) { return x.id === k; })) detail(k); }); }}, '고치기'))], {wide: !!r.floors, id: id + '-' + k, sub: r.kind});
    }
  }
})(window.P);
