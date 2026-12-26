// 전화번호: CGN과 온누리교회의 내선, 직통, 휴대전화를 부서별로 묶어 보여 준다
(function (P) {
  var h = P.h, st = {org: '', area: '', q: ''}, out = null, bar = null;
  P.pages.phone = {make: make, refresh: function () { tools(); fill(); }};
  function make() {
    out = h('div'); bar = h('div');
    var q = h('input.w-in.o-find', {type: 'search', value: st.q, placeholder: '이름, 부서, 담당, 번호로 찾기', 'aria-label': '전화번호 찾기', oninput: function () { st.q = this.value; fill(); }});
    tools(); fill(); return [h('h2', null, P.boards.phone.name), h('p.g-small', null, '사내용 자료입니다. 밖으로 나가지 않게 주의해 주세요. 번호를 누르면 휴대폰에서 바로 전화가 걸립니다.'), q, bar, out, P.board.panel('phone', false)];
  }
  function rows() { return P.list('phone').sort(function (a, b) { return orgs().indexOf(a.org) - orgs().indexOf(b.org) || (a.order || 9999) - (b.order || 9999); }); }
  function orgs() { return P.boards.phone.fields.org.opts; }
  function uniq(l) { return Array.from(new Set(l)); }
  function tools() {
    if (!bar) return; var l = rows(), seg = function (label, list, now, fn) { return h('div.g-seg', {role: 'group', 'aria-label': label}, list.map(function (x) { return h('button.w-btn' + (x[0] === now ? '.on' : ''), {type: 'button', 'aria-pressed': String(x[0] === now), onclick: function () { fn(x[0]); tools(); fill(); }}, x[1]); })); };
    if (!st.org) st.org = orgs()[0]; var mine = l.filter(function (r) { return r.org === st.org; });
    bar.replaceChildren(h('div.g-tools', null, seg('기관 고르기', orgs().map(function (o) { return [o, o + ' ' + l.filter(function (r) { return r.org === o; }).length]; }), st.org, function (o) { st.org = o; st.area = ''; })),
      h('div.g-tools', null, seg('구분 고르기', [['', '전체']].concat(uniq(mine.map(function (r) { return r.area || ''; })).filter(Boolean).map(function (a) { return [a, a]; })), st.area, function (a) { st.area = a; })));
  }
  function call(v) { return v ? String(v).split(', ').map(function (n, i) { return [i > 0 && ', ', h('a', {href: 'tel:' + n.replace(/~.*/, '').replace(/[^\d+]/g, '')}, n)]; }) : ''; }
  function fill() {
    if (!out) return; var all = rows(), q = st.q.trim().toLowerCase(), bare = q.replace(/[\s-]/g, ''), digits = /^\d{2,}$/.test(bare);
    var l = all.filter(function (r) {
      if (!q) return r.org === st.org && (!st.area || r.area === st.area);
      return [r.name, r.dept, r.role, r.area, r.org, r.note].some(function (v) { return String(v || '').toLowerCase().indexOf(q) >= 0; }) || (digits && [r.ext, r.direct, r.mobile].some(function (v) { return String(v || '').replace(/-/g, '').indexOf(bare) >= 0; }));
    });
    // 찾을 때는 기관을 가리지 않고 모두에서 찾는다
    bar.classList.toggle('hide', !!q);
    var asof = uniq(l.map(function (r) { return r.org; })).map(function (o) { return o + ' ' + (all.filter(function (r) { return r.org === o; }).map(function (r) { return r.asof || ''; }).sort().pop() || ''); }).join(' · ');
    var groups = uniq(l.map(function (r) { return r.org + '|' + (r.area || '') + '|' + (r.dept || ''); }));
    out.replaceChildren(h('p.g-small', {'aria-live': 'polite'}, (q ? '모든 기관에서 ' : '') + l.length + '건' + (l.length ? ' · 기준일 ' + asof : '')), l.length ? h('div.o-tels', null, groups.map(function (g) {
      var x = l.filter(function (r) { return r.org + '|' + (r.area || '') + '|' + (r.dept || '') === g; }), r0 = x[0];
      return h('section.mp-panel', null, h('div.g-head', null, h('h3', null, r0.dept || r0.area), h('span.g-small', null, (q ? r0.org + ' · ' : '') + (r0.area || ''))), h('div.o-tel.o-telhead', {'aria-hidden': 'true'}, ['이름', '내선', '직통', '휴대전화'].map(function (t) { return h('span', null, t); })), h('ul', null, x.map(function (r) {
        return h('li.o-tel', null, h('span', null, h('button.o-num', {type: 'button', onclick: function () { P.board.open('phone', r.id); }}, r.name), h('span.g-small', null, [r.role, r.note].filter(Boolean).join(' · '))), h('span.o-ext', null, r.ext || ''), h('span', null, call(r.direct)), h('span', null, call(r.mobile)));
      })));
    })) : h('p', null, q ? '찾는 번호가 없습니다.' : '아직 적은 번호가 없습니다.'));
  }
})(window.P);
