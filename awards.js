// 수상이력: 대표 수상, 연도별 이력, 수상기관 소개, 상장·상패 이미지. 이미지는 커서 이 화면을 열 때만 읽는다
(function (P) {
  var h = P.h, st = {tab: 'year', q: '', area: '', org: ''}, top = null, bar = null, out = null;
  // 등급의 색. 초청과 인증은 상이 아니므로 수상 건수에 넣지 않는다
  var TONE = {'대상': 'gold', '최우수상': 'gold', '플래티넘': 'gold', '금상': 'gold', '1등': 'gold', '우수상': 'silver', '은상': 'silver', '2등': 'silver', '동상': 'bronze', '초청': 'plain', '인증': 'plain'}, EXTRA = ['초청', '인증'];
  var CUP = '<svg viewBox="0 0 64 64" aria-hidden="true"><path class="a-leaf" d="M13 20c-5 9-3 21 6 28M51 20c5 9 3 21-6 28M9 26l5 3M8 34l6 1M11 42l6-2M55 26l-5 3M56 34l-6 1M53 42l-6-2"/><path class="a-body" d="M21 10h22v13a11 11 0 0 1-22 0zM30 33h4v8h-4zM24 41h16v5H24zM21 46h22v5H21z"/><path class="a-ear" d="M21 13h-6v4a7 7 0 0 0 7 7M43 13h6v4a7 7 0 0 1-7 7"/><path class="a-star" d="M32 14l2.2 4.4 4.8.7-3.5 3.4.8 4.8-4.3-2.3-4.3 2.3.8-4.8-3.5-3.4 4.8-.7z"/></svg>';
  var MEDAL = '<svg viewBox="0 0 360 420" aria-hidden="true"><path class="a-band" d="M70-20h66l66 190h-62zM290-20h-66l-66 190h62z"/><circle class="a-disc" cx="180" cy="270" r="112"/><circle class="a-ring" cx="180" cy="270" r="92"/><path class="a-mark" d="M180 206l19.500 39.500 43.500 6.300-31.500 30.700 7.400 43.400-38.900-20.500-38.900 20.500 7.400-43.400-31.500-30.700 43.500-6.300z"/></svg>';
  P.pages.award = {make: make, refresh: refresh, open: function () { P.hear('awardpic'); }, show: detail};

  function svg(cls, s) { var e = h('span.' + cls); e.innerHTML = s; return e; }
  function rows() { return P.list('award').sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : a.id < b.id ? -1 : 1; }); }
  function pics(id) { return P.list('awardpic').filter(function (p) { return !id || p.award === id; }).sort(function (a, b) { return a.id < b.id ? -1 : 1; }); }
  function orgOf(id) { return P.list('awardorg').filter(function (o) { return o.id === id; })[0]; }
  function won(l) { return l.filter(function (r) { return EXTRA.indexOf(r.grade) < 0; }).length; }
  function year(r) { return String(r.date || '').slice(0, 4); }
  function day(d) { return String(d || '').split('-').map(function (x, i) { return i ? String(Number(x)) : x; }).join('.') || '날짜 확인 필요'; }
  function cup(r) { return svg('a-cup.is-' + (TONE[r.grade] || 'cgn'), CUP); }

  function make() {
    top = h('div'); bar = h('div'); out = h('div'); refresh();
    return [h('div.a-page', null, top, bar, out), P.board.panel('award', false)];
  }
  function refresh() {
    if (!top) return; hero(); tools(); fill();
    var d = P.$('modal'), id = d && d.open && String(d._id || ''); if (id && id.indexOf('award-') === 0) detail(id.slice(6));
  }

  /* 머리와 대표 수상 */
  function hero() {
    var l = rows(), ys = l.map(year).filter(Boolean).sort(), star = l.filter(function (r) { return r.star; }).slice(0, 4), n = l.length - won(l);
    // 가운데 두 자리에 최근 수상이 오도록 놓는다. 읽는 차례는 최근 순서 그대로 둔다
    top.replaceChildren(h('header.a-hero', null, h('i.a-slash', {'aria-hidden': 'true'}), svg('a-medal', MEDAL), h('p.a-eng', {lang: 'en'}, 'Awards'), h('h2', null, P.boards.award.name),
      h('p.a-lead', null, l.length ? ys[0] + '년부터 ' + ys[ys.length - 1] + '년까지 수상 ' + won(l) + '건' + (n ? ', 초청·인증 ' + n + '건' : '') : '아직 적은 이력이 없습니다.')),
      star.length ? h('ul.a-podium.is-' + star.length, {'aria-label': '대표 수상'}, star.map(function (r, i) {
        return h('li.is-p' + (i + 1), null, h('button', {type: 'button', 'aria-haspopup': 'dialog', onclick: function () { detail(r.id); }}, h('span.a-ribbon', null, org(r)), h('span.a-in', null, cup(r), h('b', null, r.title), h('span.a-name', null, r.name), r.part && h('span.a-part', null, r.part)), h('span.a-pill', null, day(r.date))));
      })) : '');
  }
  function org(r) { var o = orgOf(r.org); return o ? o.short || o.name : '수상기관 미정'; }

  /* 보기 고르기와 찾기 */
  function tools() {
    var seg = function (label, list, now, fn) { return h('div.g-seg', {role: 'group', 'aria-label': label}, list.map(function (x) { return h('button.w-btn' + (x[0] === now ? '.on' : ''), {type: 'button', 'aria-pressed': String(x[0] === now), onclick: function () { fn(x[0]); tools(); fill(); }}, x[1]); })); };
    var q = bar.querySelector('input') || h('input.w-in', {type: 'search', placeholder: '작품, 상, 기관으로 찾기', 'aria-label': '수상이력 찾기', oninput: function () { st.q = this.value; fill(); }}), typing = document.activeElement === q;
    var no = P.list('awardorg').length;
    bar.replaceChildren(h('div.a-bar', null, seg('보기 고르기', [['year', '연도별 이력'], ['org', '수상기관 ' + no], ['pic', '상장·상패']], st.tab, function (v) { st.tab = v; }), st.tab === 'year' && seg('국내와 해외 고르기', [['', '전체'], ['국내', '국내'], ['해외', '해외']], st.area, function (v) { st.area = v; }), q));
    if (typing) q.focus();
  }
  function hit(words) { var q = st.q.trim().toLowerCase(); return !q || words.join(' ').toLowerCase().indexOf(q) >= 0; }
  function fill() { out.replaceChildren(h('div', null, {year: years, org: orgs, pic: gallery}[st.tab]())); }

  /* 연도별 이력 */
  function years() {
    var l = rows().filter(function (r) { var o = orgOf(r.org) || {}; return (!st.area || o.area === st.area) && (!st.org || r.org === st.org) && hit([r.title, r.name, r.part, r.grade, r.kind, r.date, o.name, o.short, o.eng, r.text]); }), ys = Array.from(new Set(l.map(year)));
    return [h('p.g-small', {'aria-live': 'polite'}, '수상 ' + won(l) + '건' + (l.length > won(l) ? ', 초청·인증 ' + (l.length - won(l)) + '건' : '')),
      st.org && h('div.g-count', null, h('button.g-chip', {type: 'button', 'aria-pressed': 'true', 'aria-label': (orgOf(st.org) || {}).name + '만 보기 풀기', onclick: function () { st.org = ''; fill(); }}, (orgOf(st.org) || {}).name + ' ×')),
      ys.length > 3 && h('div.g-count', {role: 'group', 'aria-label': '연도로 가기'}, ys.map(function (y) { return h('button.g-chip', {type: 'button', onclick: function () { var e = P.$('award-' + (y || 'none')); e.scrollIntoView({block: 'start'}); e.focus({preventScroll: true}); }}, y || '날짜 미확인'); })),
      l.length ? h('div.a-years', null, ys.map(function (y) {
        var x = l.filter(function (r) { return year(r) === y; });
        return h('section.a-year', {id: 'award-' + (y || 'none'), tabIndex: -1, 'aria-label': y ? y + '년' : '날짜 미확인'}, h('div.a-yhead', null, h('h3' + (y ? '' : '.is-none'), null, y || '날짜 미확인'), h('span', null, won(x) ? '수상 ' + won(x) + '건' : '초청·인증')), h('ul.a-rows', null, x.map(row)));
      })) : h('p', null, st.q || st.area || st.org ? '찾는 이력이 없습니다.' : '아직 적은 이력이 없습니다.')];
  }
  function row(r) {
    var p = pics(r.id);
    return h('li', null, h('button.a-row', {type: 'button', 'aria-haspopup': 'dialog', onclick: function () { detail(r.id); }}, cup(r),
      h('span.a-text', null, h('span.a-tags', null, h('em.is-' + (TONE[r.grade] || 'cgn'), null, r.grade), h('span', null, day(r.date)), r.by && r.by !== 'CGN' && h('span', null, r.by), r._own && h('span', null, '마스터만')), h('b', null, r.title), h('span.a-name', null, r.name + (r.part ? ' · ' + r.part : '')), h('span.a-org', null, org(r))),
      p[0] && h('img', {src: p[0].img, alt: '', loading: 'lazy'})));
  }

  /* 수상기관 */
  function orgs() {
    var all = rows(), l = P.list('awardorg').map(function (o) { return Object.assign({mine: all.filter(function (r) { return r.org === o.id; })}, o); }).filter(function (o) { return hit([o.name, o.short, o.eng, o.place, o.about, o.prize]); });
    l.sort(function (a, b) { return b.mine.length - a.mine.length || a.name.localeCompare(b.name, 'ko'); });
    return [h('div.g-tools', null, h('span.g-small', null, '기관 ' + l.length + '곳. CGN이 많이 받은 차례입니다.'), P.can('awardorg', 'propose') && h('button.w-btn', {type: 'button', 'aria-haspopup': 'dialog', onclick: function () { P.board.open('awardorg', null); }}, '수상기관 추가')),
      l.length ? h('ul.a-orgs', null, l.map(function (o) {
        return h('li.mp-panel', null, orgBody(o, 'h3'), h('div.a-foot', null, o.mine.length > 0 && h('button.w-btn', {type: 'button', onclick: function () { st.org = o.id; st.area = ''; st.q = ''; bar.querySelector('input').value = ''; st.tab = 'year'; tools(); fill(); }}, '받은 이력 ' + o.mine.length + '건 보기'), P.can('awardorg', 'propose') && h('button.w-btn', {type: 'button', 'aria-label': o.name + ' 고치기', 'aria-haspopup': 'dialog', onclick: function () { P.board.open('awardorg', o.id); }}, '고치기')));
      })) : h('p', null, '찾는 기관이 없습니다.')];
  }
  function orgBody(o, tag) {
    return [h(tag, null, o.name), o.eng && h('p.g-small', {lang: 'en'}, o.eng), h('p.a-where', null, [o.place, o.since].filter(Boolean).join(' · ')), o.about && h('p', null, o.about), o.prize && h('p.a-prize', null, o.prize),
      /^https?:\/\//.test(o.link || '') && h('p', null, h('a.a-link', {href: o.link, target: '_blank', rel: 'noopener noreferrer'}, (o.home ? '공식 누리집' : '참고 자료') + ' 열기')), o.note && h('p.g-small', null, '확인할 점: ' + o.note)];
  }

  /* 상장·상패 */
  function gallery() {
    var all = rows(), l = pics().map(function (p) { return Object.assign({at: all.filter(function (r) { return r.id === p.award; })[0]}, p); }).filter(function (p) { return (p.at || P.master) && hit([p.title, p.kind, (p.at || {}).title, (p.at || {}).name, p.at ? org(p.at) : '']); });
    l.sort(function (a, b) { var x = (a.at || {}).date || '', y = (b.at || {}).date || ''; return x < y ? 1 : x > y ? -1 : a.id < b.id ? -1 : 1; });
    if (!P.heard('awardpic')) return [h('p.g-small', null, '이미지를 불러오는 중입니다.')];
    return [h('p.g-small', {'aria-live': 'polite'}, '이미지 ' + l.length + '장.' + (P.can('awardpic', 'propose') ? ' 새 이미지는 연도별 이력에서 상을 누른 뒤 넣습니다.' : '')),
      l.length ? h('ul.a-wall', null, l.map(function (p) { return h('li', null, h('button', {type: 'button', 'aria-haspopup': 'dialog', onclick: function () { zoom(p); }}, h('span.a-frame', null, h('img', {src: p.img, alt: p.title})), h('b', null, p.at ? p.at.title : p.title), h('span.g-small', null, [p.at && org(p.at), p.at && year(p.at), p.kind].filter(Boolean).join(' · ')))); })) : h('p', null, st.q ? '찾는 이미지가 없습니다.' : '아직 넣은 이미지가 없습니다.')];
  }
  function zoom(p) {
    var back = function () { if (p.award) detail(p.award); }, has = p.award && rows().some(function (r) { return r.id === p.award; });
    P.board.modal(p.title, [h('img.a-big', {src: p.img, alt: p.title}), h('p.g-small', null, [p.kind, p.src && '출처: ' + p.src, p.note].filter(Boolean).join(' · ')),
      h('div.g-foot', null, P.can('awardpic', 'propose') && h('button.w-btn', {type: 'button', onclick: function () { P.board.open('awardpic', p.id, null, has && back); }}, '바꾸기·지우기'), has && h('button.w-btn.on', {type: 'button', onclick: back}, '이력 보기'))], {wide: true});
  }

  /* 한 건 자세히 */
  function detail(id) {
    var r = rows().filter(function (x) { return x.id === id; })[0]; if (!r) { P.say('그 사이 없어진 이력입니다.', true); return; }
    P.hear('awardpic'); var p = pics(id), o = orgOf(r.org), back = function () { detail(id); }, may = P.can('awardpic', 'propose');
    var add = function () { P.board.open('awardpic', null, {award: id, title: r.title + ' 상장', kind: '상장', _own: r._own}, back); };
    var line = function (k, v) { return v ? [h('dt', null, k), h('dd', null, v)] : null; };
    P.board.modal(r.title, [h('div.a-detail', null,
      h('div.a-shots', null, p.length ? p.map(function (x) { return h('button.a-frame', {type: 'button', 'aria-label': x.title + ' 크게 보기', onclick: function () { zoom(x); }}, h('img', {src: x.img, alt: x.title}), h('span.g-small', null, [x.kind, x.title].filter(Boolean).join(' · '))); })
        : h('div.a-empty', null, cup(r), h('p.g-small', null, P.heard('awardpic') ? '아직 넣은 상장이나 상패 이미지가 없습니다.' : '이미지를 불러오는 중입니다.')), may && h('button.w-btn', {type: 'button', onclick: add}, '상장·상패 이미지 넣기')),
      h('div', null, h('p.a-tags', null, h('em.is-' + (TONE[r.grade] || 'cgn'), null, r.grade), h('span', null, day(r.date)), r.kind && h('span', null, r.kind)),
        h('dl.g-dl', null, line('상', r.name), line('부문', r.part), line('제작', r.by), line('작품 소개', r.text), line('출처', r.src), line('자료', /^https?:\/\//.test(r.link || '') && h('a', {href: r.link, target: '_blank', rel: 'noopener noreferrer'}, r.link)), line('확인할 점', r.note)),
        o && h('section.a-host', null, h('p.a-hosth', null, '수상기관'), orgBody(o, 'h3')))),
      h('div.g-foot', null, h('button.w-btn', {type: 'button', onclick: function () { P.$('modal').close(); }}, '닫기'), P.can('award', 'propose') && h('button.w-btn.on', {type: 'button', onclick: function () { P.board.open('award', id, null, function () { if (rows().some(function (x) { return x.id === id; })) detail(id); }); }}, '이력 고치기'))], {wide: true, id: 'award-' + id, sub: org(r) + (year(r) ? ' · ' + year(r) + '년' : '')});
  }
})(window.P);
