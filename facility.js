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
  // 면적은 ㎡와 평을 함께 보인다. 하나만 적혀 있으면 다른 하나를 계산하고(1평 = 400/121㎡), 둘 다 적혀 있으면 그대로 둔다
  function area(s, digit) {
    var num = function (x, d) { return x.toLocaleString('ko-KR', {maximumFractionDigits: d, minimumFractionDigits: d}); };
    return String(s || '').replace(/(\d[\d,.]*)\s*(?:㎡|m²|m2|제곱미터)(\s*\([^)]*평\))?|(\d[\d,.]*)\s*평(\s*\([^)]*(?:㎡|m²|m2|제곱미터)\))?/g, function (all, m, py, p, sq) {
      var n = parseFloat((m || p).replace(/,/g, '')); if (py || sq || isNaN(n)) return all;
      return m ? m + '㎡(' + num(n * 121 / 400, digit || 0) + '평)' : p + '평(' + num(n * 400 / 121, digit || 0) + '㎡)';
    });
  }
  // 층별 칸은 한 줄에 '층 | 면적 | 용도'으로 적는다
  function floors(r) {
    var l = String(r.floors || '').split('\n').filter(function (x) { return x.trim(); }).map(function (x) { return x.split('|').map(function (c) { return c.trim(); }); }); if (!l.length) return null;
    return h('table.f-floors', null, h('caption', null, '층별 면적과 용도'), h('thead', null, h('tr', null, ['층', '면적', '용도'].map(function (t) { return h('th', {scope: 'col'}, t); }))), h('tbody', null, l.map(function (c) { return h('tr', null, h('th', {scope: 'row'}, c[0]), h('td.f-num', null, area(c[1], 1)), h('td', null, c.slice(2).join(' | '))); })));
  }

  function page(id) {
    var st = {q: '', kind: '', pic: false}, head = null, out = null, q = null, seg = null, PIC = id === 'place' ? 'placepic' : '';
    P.pages[id] = {make: make, refresh: refresh, open: function () { if (PIC) P.hear(PIC); }, show: detail};
    function rows() { return P.list(id).sort(function (a, b) { return (a.order || 999) - (b.order || 999) || String(b.from || '').localeCompare(String(a.from || '')) || String(a.title).localeCompare(String(b.title), 'ko'); }); }
    function kinds(l) { var o = (((P.boards[id].fields || {}).kind || {}).opts || []).slice(); l.forEach(function (r) { if (o.indexOf(r.kind || '') < 0) o.push(r.kind || ''); }); return o.filter(function (k) { return l.some(function (r) { return (r.kind || '') === k; }); }); }

    function make() {
      head = h('div'); out = h('div'); seg = h('div'); q = h('input.w-in', {type: 'search', placeholder: '이름, 업체, 담당, 위치로 찾기', 'aria-label': P.boards[id].name + ' 찾기', oninput: function () { st.q = this.value; fill(); }}); refresh();
      return [h('div.f-page', null, h('h2', null, P.boards[id].name), h('p.f-lead', null, LEAD[id]), head, seg, h('div.f-find', null, q), out), P.can(id, 'propose') ? P.board.panel(id, false) : ''];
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
      if (PIC && P.can(PIC, 'view')) seg.replaceChildren(h('div.g-seg.f-seg', {role: 'group', 'aria-label': '보기 고르기'}, [[false, '목록'], [true, '현장 사진' + (P.heard(PIC) ? ' ' + pics().length : '')]].map(function (x) { return h('button.w-btn' + (st.pic === x[0] ? '.on' : ''), {type: 'button', 'aria-pressed': String(st.pic === x[0]), onclick: function () { st.pic = x[0]; fill(); }}, x[1]); })));
      q.placeholder = st.pic ? '찍은 곳, 건물, 설명으로 찾기' : '이름, 업체, 담당, 위치로 찾기';
      if (st.pic) { out.replaceChildren(gallery()); return; }
      var all = rows(), w = st.q.trim().toLowerCase(), ks = kinds(all); if (st.kind && ks.indexOf(st.kind) < 0) st.kind = '';
      var l = all.filter(function (r) { return (!st.kind || r.kind === st.kind) && (!w || ['title', 'kind', 'state', 'place', 'use', 'hold', 'size', 'floors', 'vendor', 'owner', 'cycle', 'cost', 'note'].map(function (k) { return r[k] || ''; }).join(' ').toLowerCase().indexOf(w) >= 0); });
      var chip = function (k, t, n) { return h('button.g-chip', {type: 'button', 'aria-pressed': String(st.kind === k), onclick: function () { st.kind = k; fill(); }}, t + ' ' + n); };
      out.replaceChildren(h('div', null, ks.length > 1 && h('div.g-count', {role: 'group', 'aria-label': '구분 고르기'}, chip('', '전체', all.length), ks.filter(Boolean).map(function (k) { return chip(k, k, all.filter(function (r) { return r.kind === k; }).length); })),
        l.length ? kinds(l).map(function (k) { var x = l.filter(function (r) { return (r.kind || '') === k; }); return h('section.f-group', null, h('h3', null, k || '구분 없음', h('span', null, x.length + '건')), h('ul.f-cards', null, x.map(card))); }) : h('p', null, all.length ? '찾는 항목이 없습니다.' : '아직 적은 항목이 없습니다.')));
    }
    function lines(r, full) {
      var f = [['위치', r.place], ['소유·계약', r.hold], ['규모', area(r.size)], ['용도', full ? r.use : ''], ['기간', id === 'facility' && r.kind === '공사·수선' ? '' : span(r)], ['날짜', id === 'facility' && r.kind === '공사·수선' ? span(r) : ''], ['주기', r.cycle], ['업체·상대', r.vendor], ['비용', r.cost], ['담당', r.owner]];
      if (full) f.push(['확인할 점', r.note], ['출처', r.src], ['자료 기준일', day(r.asof)]);
      return h('dl.g-dl', null, f.map(function (x) { return x[1] ? [h('dt', null, x[0]), h('dd', null, x[1])] : null; }));
    }
    function card(r) {
      return h('li.mp-panel' + (r.floors || staffed(r) ? '.is-wide' : ''), null, cover(r), h('div.f-top', null, h('h4', null, h('button', {type: 'button', 'aria-haspopup': 'dialog', onclick: function () { detail(r.id); }}, r.title)), badge(r), dday(r), r._own && h('em.f-state', null, '마스터만')),
        r.use && h('p.f-use', null, r.use), lines(r), floors(r), staff(r), r.note && h('p.f-note', null, h('b', null, '확인할 점 '), r.note));
    }
    function detail(k) {
      if (PIC) P.hear(PIC); var r = rows().filter(function (x) { return x.id === k; })[0]; if (!r) { P.say('그 사이 없어진 항목입니다.', true); return; }
      P.board.modal(r.title, [h('div.f-top', null, badge(r), dday(r)), shots(r), lines(r, true), floors(r), staff(r, function () { detail(k); }),
        h('div.g-foot', null, h('button.w-btn', {type: 'button', onclick: function () { P.$('modal').close(); }}, '닫기'), P.can(id, 'propose') && h('button.w-btn.on', {type: 'button', onclick: function () { P.board.open(id, k, null, function () { if (rows().some(function (x) { return x.id === k; })) detail(k); }); }}, '고치기'))], {wide: !!r.floors || !!PIC || staffed(r), id: id + '-' + k, sub: r.kind});
    }

    /* 용역 인원: 증명사진, 생년, 입사년월, 근무교대일과 시간 */
    function staffed(r) { return id === 'asset' && r.kind === '용역' && P.can('crew', 'view'); }
    function staff(r, back) {
      if (!staffed(r)) return null;
      var l = P.list('crew').filter(function (c) { return c.asset === r.id; }).sort(function (a, b) { return (a.state === '그만둠') - (b.state === '그만둠') || (b.job === '안내') - (a.job === '안내') || String(a.name).localeCompare(String(b.name), 'ko'); });
      var on = l.filter(function (c) { return c.state !== '그만둠'; }), may = P.can('crew', 'propose'), n = function (j) { return on.filter(function (c) { return c.job === j; }).length; };
      var row = function (t, v) { return [h('dt', null, t), h('dd', null, v || '-')]; };
      return h('section.f-crew', {'aria-label': r.title + ' 인원'}, h('div.f-shead', null, h('h3', null, '근무 인원', h('span', null, on.length + '명' + (on.length ? '(' + ['안내', '미화'].filter(n).map(function (j) { return j + ' ' + n(j); }).join(', ') + ')' : ''))), may && h('button.w-btn', {type: 'button', 'aria-haspopup': 'dialog', onclick: function () { P.board.open('crew', null, {asset: r.id, state: '근무 중', _own: r._own}, back); }}, '인원 추가')),
        l.length ? h('ul', null, l.map(function (c) {
          return h('li' + (c.state === '그만둠' ? '.is-off' : ''), null, c.photo ? h('img', {src: c.photo, alt: c.name + ' 증명사진'}) : h('span.f-face', {'aria-hidden': 'true'}, String(c.name).slice(0, 1)),
            h('div', null, h('p', null, h('b', null, c.name), h('em.f-state', null, c.job), c.state === '그만둠' && h('em.f-state.is-warn', null, '그만둠')), h('dl', null, row('생년', c.born && c.born + '년'), row('입사', c.joined), row('교대일', c.turn), row('시간', c.hours)), c.note && h('p.g-small', null, c.note),
              may && h('button.f-edit', {type: 'button', 'aria-haspopup': 'dialog', 'aria-label': c.name + ' 고치기', onclick: function () { P.board.open('crew', c.id, null, back); }}, '고치기')));
        })) : h('p.g-small', null, '아직 적은 인원이 없습니다.'));
    }

    /* 현장 사진: 최근에 찍은 것이 앞에 온다 */
    function pics(k) {
      var on = rows().map(function (r) { return r.id; });
      return !PIC ? [] : P.list(PIC).filter(function (p) { return k ? p.place === k : P.master || on.indexOf(p.place) >= 0; }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : a.id < b.id ? 1 : -1; });
    }
    function thumb(p, back) { return h('button.f-shot', {type: 'button', 'aria-haspopup': 'dialog', 'aria-label': p.title + ' ' + day(p.date) + ' 사진 크게 보기', onclick: function () { zoom(p.id, back); }}, h('img', {src: p.img, alt: ''}), h('b', null, p.title), h('span', null, day(p.date) + (p._own ? ' · 마스터만' : ''))); }
    function adder(r, text) { return h('button.w-btn', {type: 'button', 'aria-haspopup': 'dialog', 'aria-label': r.title + ' ' + text, onclick: function () { upload(r); }}, text); }
    function cover(r) {
      if (!PIC || !P.can(PIC, 'view')) return null; var l = pics(r.id);
      if (l.length) return h('button.f-cover', {type: 'button', 'aria-haspopup': 'dialog', 'aria-label': r.title + ' 현장 사진 ' + l.length + '장 보기', onclick: function () { zoom(l[0].id); }}, h('img', {src: l[0].img, alt: ''}), h('span', null, l[0].title + ' · ' + day(l[0].date) + ' · ' + l.length + '장'));
      return P.heard(PIC) && P.can(PIC, 'propose') ? h('button.f-cover.is-none', {type: 'button', 'aria-haspopup': 'dialog', 'aria-label': r.title + ' 사진 넣기', onclick: function () { upload(r); }}, '사진 넣기') : null;
    }
    function shots(r) {
      if (!PIC || !P.can(PIC, 'view')) return null; var l = pics(r.id), may = P.can(PIC, 'propose'); if (!l.length && !may) return null;
      return h('section.f-shots', {'aria-label': '현장 사진'}, h('div.f-shead', null, h('h3', null, '현장 사진' + (l.length ? ' ' + l.length + '장' : '')), may && adder(r, '사진 넣기')),
        l.length ? h('div.f-wall', null, l.map(function (p) { return thumb(p, r.id); })) : h('p.g-small', null, P.heard(PIC) ? '아직 넣은 사진이 없습니다.' : '사진을 불러오는 중입니다.'));
    }
    function gallery() {
      if (!P.heard(PIC)) return h('p.g-small', null, '사진을 불러오는 중입니다.');
      var w = st.q.trim().toLowerCase(), may = P.can(PIC, 'propose'), rs = rows(), all = pics(), l = all.filter(function (p) { var r = rs.filter(function (x) { return x.id === p.place; })[0] || {}; return !w || [p.title, p.note, p.date, day(p.date), r.title, r.place].join(' ').toLowerCase().indexOf(w) >= 0; });
      var lost = l.filter(function (p) { return !rs.some(function (r) { return r.id === p.place; }); });
      // 찾는 말이 없으면 아직 사진이 없는 곳도 함께 보여 바로 넣을 수 있게 한다
      var sec = rs.map(function (r) { var x = l.filter(function (p) { return p.place === r.id; }); return x.length || (!w && may) ? h('section.f-group', null, h('div.f-shead', null, h('h3', null, r.title, x.length > 0 && h('span', null, x.length + '장')), may && adder(r, '사진 넣기')), x.length ? h('div.f-wall', null, x.map(function (p) { return thumb(p); })) : h('p.g-small', null, '아직 넣은 사진이 없습니다.')) : null; }).filter(Boolean);
      if (lost.length) sec.push(h('section.f-group', null, h('h3', null, '없어진 항목의 사진'), h('div.f-wall', null, lost.map(function (p) { return thumb(p); }))));
      return h('div', null, sec.length ? sec : h('p', null, all.length ? '찾는 사진이 없습니다.' : '아직 넣은 사진이 없습니다.'));
    }
    // back: 닫을 때 돌아갈 항목
    function zoom(k, back) {
      var p = P.list(PIC).filter(function (x) { return x.id === k; })[0]; if (!p) { P.say('그 사이 없어진 사진입니다.', true); return; }
      var l = pics(p.place), i = l.findIndex(function (x) { return x.id === k; }), r = rows().filter(function (x) { return x.id === p.place; })[0], go = function (n) { return h('button.w-btn', {type: 'button', disabled: !l[n], onclick: function () { zoom(l[n].id, back); }}, n < i ? '이전 사진' : '다음 사진'); };
      P.board.modal(p.title, [h('img.a-big', {src: p.img, alt: p.title}), p.note && h('p.f-use', null, p.note),
        h('div.g-foot', null, l.length > 1 && [go(i - 1), go(i + 1)], P.can(PIC, 'propose') && h('button.w-btn', {type: 'button', onclick: function () { P.board.open(PIC, k, null, function () { if (P.list(PIC).some(function (x) { return x.id === k; })) zoom(k, back); else if (r) detail(r.id); }); }}, '고치기·지우기'), r && h('button.w-btn.on', {type: 'button', onclick: function () { detail(r.id); }}, back ? '돌아가기' : '이 장소 보기'))],
        {wide: true, id: 'zoom', sub: [r && r.title, day(p.date) + '에 찍음', l.length > 1 && (i + 1) + '/' + l.length].filter(Boolean).join(' · ')});
    }
    // 여러 장을 한 번에 올린다. 찍은 곳과 날짜는 함께 넣고 한 장씩은 나중에 고친다
    function upload(r) {
      var got = [], busy = false, now = new Date(), iso = function (d) { return d.getFullYear() + '-' + P.two(d.getMonth() + 1) + '-' + P.two(d.getDate()); };
      var spot = h('input.w-in', {type: 'text', maxLength: 200, value: r.title, required: true}), date = h('input.w-in', {type: 'date', value: iso(now), max: iso(now), required: true}), note = h('textarea.w-in', {rows: 3, maxLength: 5000}), err = h('p.g-err', {role: 'alert'}), show = h('div.f-wall'), send = h('button.w-btn.on', {type: 'submit', disabled: true}, '');
      var pick = h('input', {type: 'file', accept: 'image/*', multiple: true, 'aria-label': '사진 고르기', onchange: function () {
        var l = Array.from(this.files), bad = 0; pick.value = ''; err.textContent = ''; if (!l.length || busy) return; if (got.length + l.length > 10) { err.textContent = '한 번에 10장까지 넣을 수 있습니다.'; return; }
        // 휴대폰에서 찍은 사진은 파일 날짜가 찍은 날이다
        if (!got.length && l[0].lastModified) date.value = iso(new Date(Math.min(l[0].lastModified, Date.now())));
        busy = true; draw(); l.reduce(function (a, f) { return a.then(function () { return P.board.shrink(f, 260000).then(function (x) { got.push(x); }, function () { bad++; }); }); }, Promise.resolve()).then(function () { busy = false; if (bad) err.textContent = bad + '장은 이미지로 열 수 없습니다. JPG나 PNG로 저장해 다시 골라 주세요.'; draw(); });
      }});
      function draw() {
        send.disabled = busy || !got.length; send.textContent = busy ? '사진 준비 중' : (got.length ? got.length + '장 ' : '') + (P.can(PIC, 'edit') ? '저장' : '승인 요청');
        show.replaceChildren.apply(show, got.map(function (x, i) { return h('div.f-shot', null, h('img', {src: x, alt: '고른 사진 ' + (i + 1)}), h('button.w-btn', {type: 'button', 'aria-label': '고른 사진 ' + (i + 1) + ' 빼기', onclick: function () { if (busy) return; got.splice(i, 1); draw(); }}, '빼기')); }));
      }
      var lab = function (t, e, c) { return h('label.' + c, null, h('span', null, t), e); };
      var form = h('form.g-form', {onsubmit: function (e) {
        e.preventDefault(); if (busy || !got.length) return; var t = spot.value.trim(); if (!t) { err.textContent = '찍은 곳을 적어 주세요.'; return; }
        busy = true; draw(); send.textContent = '저장하는 중'; var n = 0;
        (function next() {
          if (!got.length) { busy = false; P.say(P.can(PIC, 'edit') ? '사진 ' + n + '장을 저장했습니다.' : '사진 ' + n + '장의 승인을 요청했습니다.'); if (form.isConnected) detail(r.id); return; }
          var v = {title: t, place: r.id, date: date.value, img: got[0]}; if (note.value.trim()) v.note = note.value.trim();
          // 저장하지 못한 사진은 창에 남겨 다시 저장할 수 있게 한다
          P.board.commit(PIC, null, null, v, !!r._own, !!r._own).then(function (ok) { if (!ok) { busy = false; draw(); return; } got.shift(); n++; next(); });
        })();
      }}, h('div.g-fields', null, h('div.g-lab.wide', null, h('span', null, '사진 * (한 번에 10장까지)'), h('span.o-photo', null, pick), show), lab('찍은 곳 * (예: 1층 비전홀)', spot, 'one'), lab('찍은 날 *', date, 'one'), lab('설명', note, 'wide')), err,
        h('div.g-foot', null, h('button.w-btn', {type: 'button', onclick: function () { detail(r.id); }}, '취소'), send));
      draw(); P.board.modal('현장 사진 넣기', form, {wide: true, sub: r.title});
    }
  }
})(window.P);
