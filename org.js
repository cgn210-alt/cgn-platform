// 조직도: 한 사람을 한 항목(org)으로, 부서별 정원과 이사회는 orgunit으로 둔다. 숫자는 모두 항목에서 바로 세므로 고치면 함께 바뀐다
(function (P) {
  var h = P.h, HOME = '경영관리실', st = {view: '전체 현황'}, box = null;
  var VIEWS = ['전체 현황', '국내', '해외', '휴직', HOME];
  P.pages = {org: {make: make, refresh: draw}};
  function make() { box = h('div'); draw(); return [h('h2', null, P.boards.org.name), box, P.board.panel('org', false)]; }
  function by(a, b) { return (a.order || 9999) - (b.order || 9999); }
  function all() { return P.live.indexOf('org') < 0 ? [] : P.list('org').sort(by); }
  function units() { return P.live.indexOf('orgunit') < 0 ? [] : P.list('orgunit').sort(by); }
  function on(r) { return r.state !== '휴직'; }
  function uniq(l) { return Array.from(new Set(l)); }
  function dept(r) { return [r.div, r.room, r.unit].filter(Boolean).join(' › '); }
  function inUnit(u, l) { return l.filter(function (r) { return r.area === '국내' && r.div === u.div && (u.level === '본부' || (u.level === '실' ? r.room === u.room : (r.room || '') === (u.room || '') && r.unit === u.name)); }); }

  /* 사진. 사진이 없으면 이름의 첫 글자를 둔다 */
  function pic(r) { return r.photo ? h('img', {src: r.photo, alt: '', width: 72, height: 90}) : h('i', {'aria-hidden': 'true'}, String(r.name || '').slice(0, 1)); }
  // 근무연차. 보는 날짜로 그때그때 세므로 해마다 근속 기준일이 되면 저절로 한 해 늘어난다
  function years(r) {
    var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(r.joined || ''), d = new Date(); if (!m) return '';
    var n = d.getFullYear() - m[1] - ((d.getMonth() + 1) * 100 + d.getDate() < m[2] * 100 + Number(m[3]) ? 1 : 0); return n < 0 ? '' : n + 1 + '년차';
  }
  // 경영관리실 조직현황에서도 쓰는 사진 명단. names: {계정: 이름}
  P.faces = function (names, fn) {
    var l = all().filter(function (r) { return r.room === HOME; });
    return h('ul.o-faces', null, Object.keys(names).map(function (k) { return [k, l.filter(function (r) { return r.name === names[k]; })[0] || {name: names[k], order: 9999}]; }).sort(function (a, b) { return by(a[1], b[1]); }).map(function (x) {
      var r = x[1], body = [pic(r), h('b', null, r.name), h('span.g-small', null, tag(r)), years(r) && h('span.g-small', null, years(r))]; return h('li', null, fn ? h('button', {type: 'button', 'aria-label': r.name + ' 기록 보기', onclick: function () { fn(x[0]); }}, body) : h('div', null, body));
    }));
  };
  function tag(r) { return [r.role, r.type !== '정규' && r.type !== '현지' && r.type, r.state === '휴직' && '휴직'].filter(Boolean).join(' · '); }

  /* 숫자를 누르면 그 숫자를 이루는 사람을 보여 준다 */
  function names(title, l) {
    P.board.modal(title + ' ' + l.length + '명', h('ul.g-list', null, l.map(function (r) { return h('li', null, h('button.g-row', {type: 'button', onclick: function () { P.board.open('org', r.id); }}, h('span.g-title', null, r.name), h('span.g-small', null, [dept(r), tag(r), r.dual && '겸직 ' + r.dual].filter(Boolean).join(' · ')))); })));
  }
  function num(title, l) { return l.length ? h('button.o-num', {type: 'button', 'aria-label': title + ' ' + l.length + '명 명단 보기', onclick: function () { names(title, l); }}, String(l.length)) : h('span.g-small', null, '-'); }
  function tile(title, l, sub) { return h('button.mp-panel.g-tile.o-tile', {type: 'button', onclick: function () { names(title, l); }}, h('span.g-small', null, title), h('b', null, l.length + '명'), h('span.g-small', null, sub)); }
  function bars(title, l, key, order, note) {
    var ks = uniq(l.map(key)); if (order) ks.sort(function (a, b) { return (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99); });
    var g = ks.map(function (k) { return [k, l.filter(function (r) { return key(r) === k; })]; }), top = Math.max.apply(null, g.map(function (x) { return x[1].length; }).concat(1));
    return h('div.mp-panel', null, h('h3', null, title), note && h('p.g-small', null, note), l.length ? h('div.o-bars', null, g.map(function (x) {
      return h('button', {type: 'button', 'aria-label': x[0] + ' ' + x[1].length + '명 명단 보기', onclick: function () { names(title + ' · ' + x[0], x[1]); }}, h('span', null, x[0]), h('i', null, h('b', {style: 'width:' + x[1].length / top * 100 + '%'})), h('span', null, x[1].length + '명'), h('span.g-small', null, Math.round(x[1].length / l.length * 100) + '%'));
    })) : h('p.g-small', null, '해당하는 사람이 없습니다.'));
  }

  function draw() {
    if (!box) return; var l = all(), F = P.boards.org.fields, now = l.filter(on), asof = l.map(function (r) { return r.asof || ''; }).sort().pop();
    box.replaceChildren(h('p.g-small', null, (asof ? '조직도 기준일 ' + asof + ' · ' : '') + '숫자를 누르면 명단이 나옵니다. 휴직자는 재직 인원에 넣지 않고, 겸직은 본 소속에서 한 번만 셉니다.'),
      h('div.g-tools', null, h('div.g-seg', {role: 'group', 'aria-label': '조직도 보기'}, VIEWS.map(function (v) { return h('button.w-btn' + (v === st.view ? '.on' : ''), {type: 'button', 'aria-pressed': String(v === st.view), onclick: function () { st.view = v; draw(); }}, v === HOME ? v + ' 팀원' : v); }))),
      h('div', null, !l.length ? h('p', null, '아직 적은 사람이 없습니다.') : st.view === '전체 현황' ? sum(l, now, F) : st.view === '휴직' ? leave(l) : st.view === HOME ? home(l) : chart(l.filter(function (r) { return r.area === st.view; }))));
  }
  function sum(l, now, F) {
    var kr = now.filter(function (r) { return r.area === '국내'; }), ab = now.filter(function (r) { return r.area === '해외'; }), off = l.filter(function (r) { return !on(r); }), u = units(), roles = F.role.opts, types = F.type.opts;
    var tops = u.filter(function (x) { return Number(x.seat) && (x.level === '본부' || (x.level === '팀' && !u.some(function (y) { return y.level === '본부' && y.div === x.div; }))); });
    var seat = tops.reduce(function (a, x) { return a + Number(x.seat); }, 0), cur = tops.reduce(function (a, x) { return a + inUnit(x, now).length; }, 0), etc = kr.filter(function (r) { return !tops.some(function (x) { return inUnit(x, [r]).length; }); });
    var type = function (r) { return r.type; }, role = function (r) { return r.role; };
    return [h('div.g-tiles', null, tile('전체 재직', now, '국내 ' + kr.length + ' · 해외 ' + ab.length), tile('국내 재직', kr, types.filter(function (t) { return kr.some(function (r) { return r.type === t; }); }).map(function (t) { return t + ' ' + kr.filter(function (r) { return r.type === t; }).length; }).join(' · ')), tile('해외 재직', ab, types.filter(function (t) { return ab.some(function (r) { return r.type === t; }); }).map(function (t) { return t + ' ' + ab.filter(function (r) { return r.type === t; }).length; }).join(' · ')), tile('휴직', off, '재직 인원에 넣지 않음'),
      seat > 0 && h('div.mp-panel.g-tile', null, h('span.g-small', null, '국내 정원 대비'), h('b', null, cur + ' / ' + seat), h('span.g-small', null, gap(seat - cur) + (etc.length ? ' · 정원 밖 ' + etc.map(function (r) { return r.name; }).join(', ') : '')))),
      u.length > 0 && h('div.mp-panel.g-gap', null, h('h3', null, '국내 본부·실·팀별 인원'), h('div.scroll', {tabIndex: 0, role: 'region', 'aria-label': '국내 본부·실·팀별 인원 표'}, table(u.filter(function (x) { return ['본부', '실', '팀'].indexOf(x.level) >= 0; }), l, now, types.filter(function (t) { return kr.some(function (r) { return r.type === t; }); })))),
      h('div.g-two.g-gap', null, bars('국내 직책별', kr, role, roles), bars('해외 직책별', ab, role, roles), bars('국내 고용형태별', kr, type, types), bars('해외 고용형태별', ab, type, types), bars('해외 지사별', ab, function (r) { return r.div; }), bars('휴직 현황', off, function (r) { return r.room || r.div; }, null, '소속 실별로 나눕니다.')),
      board(u)];
  }
  function gap(n) { return n > 0 ? n + '명 부족' : n < 0 ? -n + '명 많음' : '정원과 같음'; }
  function table(u, l, now, types) {
    return h('table.g-table.o-table', null, h('thead', null, h('tr', null, ['부서', '정원', '재직', '정원 대비'].concat(types, '휴직').map(function (t) { return h('th', {scope: 'col'}, t); }))), h('tbody', null, u.map(function (x) {
      var m = inUnit(x, now), seat = Number(x.seat) || 0, off = inUnit(x, l).filter(function (r) { return !on(r); });
      return h('tr.is-' + {'본부': 'div', '실': 'room', '팀': 'unit'}[x.level] + (x.level === '팀' && !x.room ? u.some(function (y) { return y.level === '본부' && y.div === x.div; }) ? '.is-mid' : '.is-top' : ''), null, h('th', {scope: 'row'}, x.name), h('td', null, seat || '-'), h('td', null, num(x.name + ' 재직', m)), h('td', null, seat ? h('span.o-fill', null, h('i', {'aria-hidden': 'true'}, h('b', {style: 'width:' + Math.min(100, m.length / seat * 100) + '%'})), h('span', null, gap(seat - m.length))) : '-'),
        types.map(function (t) { return h('td', null, num(x.name + ' ' + t, m.filter(function (r) { return r.type === t; }))); }), h('td', null, num(x.name + ' 휴직', off)));
    })));
  }
  function board(u) {
    var l = u.filter(function (x) { return ['본부', '실', '팀'].indexOf(x.level) < 0; }); return l.length > 0 && h('div.mp-panel.g-gap', null, h('h3', null, '이사회·위원회와 별도 조직'), h('dl.g-dl', null, l.map(function (x) { return [h('dt', null, x.name), h('dd', null, x.lead || '', x.note && h('span.g-small', null, ' ' + x.note))]; })));
  }

  /* 본부(지사) → 실 → 팀. 사람을 누르면 자세히 보거나 고친다 */
  function man(r) { return h('li', null, h('button.o-man' + (on(r) ? '' : '.is-off') + (r.role !== '사원' ? '.is-lead' : ''), {type: 'button', onclick: function () { P.board.open('org', r.id); }}, r.name, h('small', null, r.role === '사원' ? tag(r).replace(/^사원( · )?/, '') : tag(r)))); }
  // 다른 부서에 소속을 두고 이 부서를 겸직하는 사람
  function also(t, l, own) { return l.filter(function (r) { return own.indexOf(r) < 0 && part(r, t); }).map(function (r) { return h('li', null, h('button.o-man.is-lead', {type: 'button', onclick: function () { P.board.open('org', r.id); }}, r.name, h('small', null, [part(r, t).slice(t.length).trim(), '겸직'].filter(Boolean).join(' · ')))); }); }
  function part(r, t) { return String(r.dual || '').split(',').map(function (z) { return z.trim(); }).filter(function (z) { return z.indexOf(t) === 0; })[0]; }
  function count(l) { var a = l.filter(on).length, b = l.length - a; return a + '명' + (b ? ' · 휴직 ' + b : ''); }
  function chart(l) {
    return uniq(l.map(function (r) { return r.div; })).map(function (d) {
      var m = l.filter(function (r) { return r.div === d; }), head = m.filter(function (r) { return !r.room && !r.unit; }), rest = m.filter(function (r) { return r.room || r.unit; });
      return h('section.o-div', null, h('div.o-top', null, h('h3', null, d), h('span', null, count(m))), head.length > 0 && h('ul.o-men', null, head.map(man)),
        h('div.o-rooms', null, uniq(rest.map(function (r) { return r.room || r.unit; })).map(function (n) {
          var x = rest.filter(function (r) { return (r.room || r.unit) === n; }), own = x.filter(function (r) { return !r.room || !r.unit; }), sub = x.filter(function (r) { return r.room && r.unit; });
          return h('div.mp-panel.o-room', null, h('div.g-head', null, h('h4', null, n), h('span.g-small', null, count(x))), own.length > 0 && h('ul.o-men', null, sub.length ? null : also(n, l, x), own.map(man)), uniq(sub.map(function (r) { return r.unit; })).map(function (t) {
            var y = sub.filter(function (r) { return r.unit === t; });
            return h('div.o-unit', null, h('h5', null, t, h('span.g-small', null, ' ' + count(y))), h('ul.o-men', null, also(t, l, y), y.map(man)));
          }));
        })));
    });
  }
  function leave(l) {
    l = l.filter(function (r) { return !on(r); }); if (!l.length) return h('p', null, '휴직 중인 사람이 없습니다.');
    return [h('div.g-two', null, bars('소속 실별', l, function (r) { return r.room || r.div; }), bars('직책별', l, function (r) { return r.role; }, P.boards.org.fields.role.opts)), h('div.mp-panel.g-gap', null, h('h3', null, '휴직자 명단 ' + l.length + '명'), h('div.scroll', null, h('table.g-table', null, h('thead', null, h('tr', null, ['이름', '본부', '실', '팀', '직책', '메모'].map(function (t) { return h('th', {scope: 'col'}, t); }))), h('tbody', null, l.map(function (r) { return h('tr', null, h('th', {scope: 'row'}, h('button.o-num', {type: 'button', onclick: function () { P.board.open('org', r.id); }}, r.name)), [r.div, r.room, r.unit, r.role, r.note].map(function (t) { return h('td', null, t || '-'); })); })))))];
  }
  // 경영관리실: 팀별 사진 명단. 전화번호 게시판을 볼 수 있으면 내선도 붙인다
  function home(l) {
    l = l.filter(function (r) { return r.room === HOME; }); var tel = {}; if (P.live.indexOf('phone') >= 0) P.list('phone').forEach(function (r) { if (r.org === 'CGN' && String(r.dept).indexOf(HOME) === 0) tel[r.name] = r; });
    var known = P.sorted(P.teams).map(function (t) { return P.teams[t].name; }), ts = uniq(l.map(function (r) { return r.unit || ''; })).sort(function (a, b) { return (known.indexOf(a) + 1 || (a ? 99 : 0)) - (known.indexOf(b) + 1 || (b ? 99 : 0)); });
    return ts.map(function (t) {
      var x = l.filter(function (r) { return (r.unit || '') === t; }), also = t ? l.filter(function (r) { return r.unit !== t && String(r.dual || '').indexOf(t) >= 0; }) : [];
      return h('section.mp-panel.g-gap', null, h('div.g-head', null, h('h3', null, t || '총괄'), h('span.g-small', null, count(x) + (also.length ? ' · 겸직 팀장 ' + also.map(function (r) { return r.name; }).join(', ') : ''))), h('ul.o-cards', null, x.map(function (r) {
        var p = tel[r.name]; return h('li' + (on(r) ? '' : '.is-off'), null, h('button', {type: 'button', 'aria-label': r.name + ' 자세히 보기', onclick: function () { P.board.open('org', r.id); }}, pic(r)), h('div', null, h('b', null, r.name), h('span.g-small', null, tag(r)), years(r) && h('span.g-small', null, '근무 ' + years(r)), r.dual && h('span.g-small', null, r.dual + ' 겸직'), p && p.ext && h('span.g-small', null, '내선 ' + p.ext), p && p.mobile && h('a.g-small', {href: 'tel:' + p.mobile}, p.mobile)));
      })));
    });
  }
})(window.P);
