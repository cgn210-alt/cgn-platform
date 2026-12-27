// 온누리교회 조직도: 교회에서 받은 문서의 표를 칸 모양 그대로 보여 준다. 자료가 커서 이 화면을 열거나 검색할 때만 읽는다
(function (P) {
  var h = P.h, st = {part: 0}, data = null, asked = false, failed = false, empty = false, bar = null, out = null, info = null, index = [];
  // 소속을 나타내는 칸의 머리글. 그 밖의 머리글(담당교역자, 팀장, 실행위원 등)은 맡은 일로 본다
  var LABEL = /^(구분\d?(\(.*\))?|사역팀|통합팀(\(.*\))?|본부명|세부구분|공동체|권역|본부사역팀|위원회|캠퍼스|대분류|소분류|산하시설|협력기관|기관명)$/;
  P.pages.church = {make: make, refresh: function () {}, open: load, rows: rows, show: show, waiting: function () { return data || (asked && empty) ? '' : failed ? '온누리교회 조직도를 불러오지 못해 결과에서 빠져 있습니다.' : '온누리교회 조직도를 불러오는 중입니다.'; }};
  function make() {
    bar = h('div'); out = h('div'); info = h('p.g-small', null, '자료를 불러오는 중입니다.');
    var box = h('div', null, info, bar, out);
    return [h('h2', null, P.boards.church.name), box];
  }
  function load() {
    if (asked) return; asked = true; failed = false;
    P.read('views/church').then(function (s) {
      if (!s) { empty = true; info.textContent = '아직 올린 자료가 없습니다.'; P.run.touch(['extra'], ['results']); return; }
      data = JSON.parse(s).church; data.parts.forEach(scan);
      info.textContent = data.title + ' · 기준일 ' + data.ver + ' · 사내용 자료입니다. 밖으로 나가지 않게 주의해 주세요.'; draw(); P.run.touch(['extra'], ['results']);
    }).catch(function () { asked = false; failed = true; P.run.touch([], ['results']); info.replaceChildren('자료를 불러오지 못했습니다. ', h('button.w-btn', {type: 'button', onclick: load}, '다시 불러오기')); });
  }
  function short(n) { return n.replace(/^온누리교회 /, '').replace(/^온누리 M/, 'M'); }
  function flat(t) { return /^(\S\n)+\S$/.test(t) ? t.replace(/\n/g, '') : t; }
  // '박 현'처럼 띄어 적은 두 글자 이름을 붙인다
  function norm(t) { return t.replace(/(^|[\s,/(\]])([가-힣]) +([가-힣])(?=$|[\s,/)])/g, '$1$2$3'); }

  /* 칸마다 어디에 속하는지 미리 적어 둔다 */
  function scan(p, pi) {
    p.list.forEach(function (s) {
      s.tabs.forEach(function (t) {
        var at = [], cells = []; t.r.forEach(function () { at.push([]); });
        t.r.forEach(function (row, r) { var c = 0; row.forEach(function (x) { while (at[r][c]) c++; var o = {t: flat(x[0]), r: r, c: c, rs: x[1] || 1, cs: x[2] || 1, f: x[3] || 0, part: pi, sec: s.name}; for (var a = r; a < r + o.rs; a++) for (var b = c; b < c + o.cs; b++) at[a][b] = o; cells.push(o); }); });
        t.cells = cells;
        function head(o, c) { for (var r = o.r - 1; r >= 0; r--) if (at[r][c].f === 1) return at[r][c]; return null; }
        cells.forEach(function (o) {
          if (o.f === 1 || !o.t || o.t === '-') return; var H = head(o, o.c), way = [], seen = [];
          at[o.r].slice(0, o.c).forEach(function (x, c) { if (x === o || seen.indexOf(x) >= 0 || !x.t) return; seen.push(x); var g = head(x, c); if (g && (LABEL.test(g.t.replace(/\s/g, '')) || g === H)) way.push(x.t.replace(/\n/g, ' ')); });
          o.role = H ? H.t.replace(/\n/g, ' ') : ''; o.isTeam = LABEL.test(o.role.replace(/\s/g, '')); o.way = way; index.push(o);
        });
      });
    });
  }

  function draw() {
    if (!data) return;
    // 표지의 차례를 따라 나눈다: 전체와 재단, 캠퍼스, 사역본부
    var g = [['전체·재단', []], ['캠퍼스', []], ['사역본부', []]]; data.parts.forEach(function (p, i) { g[/총괄|재단/.test(p.name) ? 0 : /^온누리/.test(p.name) ? 1 : 2][1].push(i); });
    bar.replaceChildren(h('div.mp-panel.g-whose.c-parts', null, g.map(function (x) { return h('div', {role: 'group', 'aria-label': x[0]}, h('span.g-small', null, x[0]), h('div.g-count', null, x[1].map(function (i) { return h('button.g-chip', {type: 'button', 'aria-pressed': String(i === st.part), onclick: function () { st.part = i; draw(); }}, short(data.parts[i].name)); }))); })));
    var p = data.parts[st.part];
    out.replaceChildren(h('h3.c-name', null, p.name), p.list.length > 1 && h('div.g-tools', null, p.list.map(function (s, i) { return h('button.g-chip', {type: 'button', onclick: function () { out.querySelectorAll('.c-sec')[i].scrollIntoView({block: 'start'}); }}, s.name || '본부'); })) || '',
      h('div', null, p.list.map(function (s) { return h('section.c-sec', null, s.name && h('h4', null, s.name), s.tabs.map(function (t) { return table(t, s.name || p.name); })); })));
  }
  function table(t, name) {
    var body = t.r.map(function () { return h('tr'); }), kind = ['', '.is-head', '.is-name', '.is-tint'];
    t.cells.forEach(function (o) { o.el = h((o.f === 1 ? 'th' : 'td') + kind[o.f] + (o.f !== 1 && !o.isTeam && t.w.slice(o.c, o.c + o.cs).reduce(function (x, y) { return x + y; }, 0) > 300 ? '.is-long' : ''), {rowSpan: o.rs, colSpan: o.cs}, o.t); body[o.r].append(o.el); });
    return h('div.scroll.c-wrap', {tabIndex: 0, role: 'region', 'aria-label': name + ' 표'}, h('table.c-table', null, h('colgroup', null, t.w.map(function (w) { return h('col', {style: 'width:' + w / 10 + '%'}); })), h('tbody', null, body)));
  }

  /* 통합 검색에 넣을 줄. 긴 명단은 본문으로 넣어 찾은 이름 언저리만 보이게 한다 */
  function rows() {
    return index.map(function (o, i) {
      var t = norm(o.t).replace(/\s*\n\s*/g, o.isTeam ? ' ' : ', '), way = [short(data.parts[o.part].name), o.sec].concat(o.way).filter(Boolean), long = t.length > 40;
      return {key: 'church/' + i, src: P.srcName('church'), board: 'church', view: 'church', free: true, ref: i, year: '', dept: '', title: long ? (o.way[o.way.length - 1] || o.sec || short(data.parts[o.part].name)) + (o.role ? ' ' + o.role : '') : t, meta: way.join(' › ') + (o.isTeam || !o.role ? '' : ' · ' + o.role), body: long ? [t] : [], days: [], months: []};
    });
  }
  function show(i) {
    var o = index[i]; if (!o) return; st.part = o.part; draw(); o.el.classList.add('is-hit');
    setTimeout(function () { o.el.scrollIntoView({block: 'center', inline: 'center'}); }, 60);
  }
})(window.P);
