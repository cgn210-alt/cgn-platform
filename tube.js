// 동영상공유플랫폼: 유튜브 채널별 수치와 그 변화, 퐁당 앱, CGN 라이브앱, 카카오톡채널, 사람이 적는 인스타그램·페이스북, CGN 웹사이트, IPTV·케이블 가입자, 위성방송과 그 이력, 드림온플러스, 드림온브릿지, 유튜브 밖의 시청 통로
// 채널 목록은 channels.json, 수치는 자동 작업(.github/workflows/youtube.yml)이 yt-data 가지에 모은 것을 읽는다. 카카오톡채널은 국내 PC에서 도는 kakao.mjs가 같은 가지에 올린다. 모두 공개된 숫자다
(function (P) {
  var h = P.h, BASE = 'https://raw.githubusercontent.com/cgn210-alt/cgn-platform/yt-data/', DAY = 864e5, FRESH = 90;
  var st = {group: '전체', by: 'v', span: 7, ch: '', what: 1, sort: 's', desc: true, all: false}, box = null, info = null, L = null, K = [], F = null, TV = null, days = {}, dates = [], at = 0, got = 0, busy = false;
  // 인스타그램과 페이스북은 허락 없는 자동 수집을 막으므로 담당자가 적는다. 기록은 items/tube/<계정>-<날짜>에 {f: 팔로워, p: 둘째 값}으로 둔다
  var SNS = [{k: 'insta', name: '인스타그램', id: '@cgn_korea', url: 'https://www.instagram.com/cgn_korea/', two: '게시물', unit: '개'}, {k: 'face', name: '페이스북', id: 'cgnfriends', url: 'https://www.facebook.com/cgnfriends/', two: '페이지 좋아요', unit: '명'}], N = null, heard = false, snsBox = null, webBox = null, fonBox = null, tvBox = null, D = null, satBox = null, dreamBox = null, bridgeBox = null; // 방문자는 주마다 items/tube/web-<그 주 월요일 연월일>에 {f: 방문자, p: 페이지 조회}, 시청률은 달마다 tv-<연월>에 {b: {방송사 key: 시청률}, f: 전체 시청률, p: 시청자 수, s: 자료 이름}으로 둔다
  P.pages.tube = {make: make, refresh: function () {}, open: load};
  var BY = {s: '구독자', v: '누적 조회수', avg: '최근 영상 평균 조회', rate: '구독자 대비 시청', up: '늘어난 조회'}, WHAT = ['구독자', '조회수', '동영상 수'];
  var OUT = [
    ['IPTV', [['KT Olleh TV', '237번'], ['SK Btv', '292번'], ['LG U+ tv', '271번']]],
    ['케이블 방송', [['LG 헬로비전', '288번'], ["D'Live", '304번'], ['현대 HCN (서울 서초구)', '550번']]],
    ['앱', [['퐁당 OTT 앱', '내려받기', 'http://www.fondant.kr/about/download.html'], ['CGN 라이브앱', "마켓에서 'CGNTV Live' 검색"], ['CGN 라이브앱 (안드로이드)', '구글 플레이', 'https://play.google.com/store/apps/details?id=net.cgntv.android.cgntvlive'], ['CGN 라이브앱 (아이폰)', '앱 스토어', 'https://apps.apple.com/kr/app/id395872401']]],
    ['웹·소셜', [['CGN 웹사이트', 'cgnkorea.net', 'https://www.cgnkorea.net/'], ['인스타그램', '@cgn_korea', 'https://www.instagram.com/cgn_korea/'], ['페이스북', 'cgnfriends', 'https://www.facebook.com/cgnfriends/']]]
  ];

  function make() { box = h('div'); info = h('p.g-small', {'aria-live': 'polite'}, '수치를 불러오는 중입니다.'); return [h('h2', null, P.boards.tube.name), info, box, outside()]; }
  function read(u) { return fetch(u + '?t=' + Math.floor(Date.now() / 6e4)).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function hear() {
    if (heard) return; heard = true;
    P.listen('items/tube', function (v) { N = v || {}; if (snsBox) { var o = snsBox; o.replaceWith(social()); } if (webBox) { var w = webBox; w.replaceWith(site()); } if (tvBox) { var t = tvBox; t.replaceWith(cable()); } }, function () { heard = false; });
  }
  function past() {
    if (D) return; P.read('views/tube').then(function (s) { if (!s) return; D = JSON.parse(s); if (snsBox) { var s2 = snsBox; s2.replaceWith(social()); } if (fonBox) { var f = fonBox; f.replaceWith(fondant()); } if (tvBox) { var t = tvBox; t.replaceWith(cable()); } if (satBox) { var a = satBox; a.replaceWith(sat()); } if (dreamBox) { var b = dreamBox; b.replaceWith(dream()); } if (bridgeBox) { var c = bridgeBox; c.replaceWith(bridge()); } }).catch(function () {});
  }
  function load(force) {
    hear(); past();
    if (busy || (force !== true && Date.now() - got < 3e5)) return; busy = true;
    Promise.all([read('channels.json'), read(BASE + 'now.json'), read(BASE + 'days.json'), read(BASE + 'kakao.json').catch(function () { return {ch: {}, days: {}}; }), read(BASE + 'fondant.json').catch(function () { return null; }), read('tv.json').catch(function () { return null; })]).then(function (r) {
      busy = false; got = Date.now(); at = r[1].at; F = movies(r[4], r[3].mv); TV = r[5]; days = Object.assign({}, r[2], r[3].days); var seen = {};
      Object.keys(days).forEach(function (k) { Object.keys(days[k]).forEach(function (d) { seen[d] = 1; }); }); dates = Object.keys(seen).sort();
      L = r[0].channels.map(function (c) { var o = r[1].ch[c.id] || {}; return Object.assign({}, c, {s: o.s || 0, v: o.v || 0, n: o.n || 0, r: o.r || [], late: o.at && at - o.at > DAY ? o.at : 0}, recent(o)); });
      K = (r[0].kakao || []).map(function (c) { var o = r[3].ch[c.id] || {}; return Object.assign({}, c, {f: o.f || 0, p: o.p || 0, r: o.r || [], at: o.at || 0}); });
      draw();
    }).catch(function () { busy = false; info.replaceChildren('수치를 불러오지 못했습니다. ', again()); });
  }
  // 퐁당 영화는 국내 PC가 따로 모으므로 같은 날짜끼리 합친다
  function movies(f, m) {
    if (f && m) { f.now.mv = m.n; f.rank.m = m.rank; f.ok.movie = m.at; Object.keys(m.days).forEach(function (d) { if (f.days[d]) f.days[d][4] = m.days[d][0]; if (f.ranks[d]) f.ranks[d][1] = m.days[d][1]; }); }
    return f;
  }
  function again() { return h('button.g-chip', {type: 'button', onclick: function () { load(true); }}, '다시 불러오기'); }

  /* 셈 */
  // 올린 지 하루가 지나고 90일이 안 된 영상만 센다. 막 올린 영상은 조회가 덜 쌓여 평균을 낮춘다
  function recent(o) {
    var l = (o.r || []).filter(function (x) { var a = at - x[2]; return a > DAY && a < FRESH * DAY; }), v = sum(l, function (x) { return x[3]; }), last = Math.max.apply(null, (o.r || []).map(function (x) { return x[2]; }).concat(0));
    return {k: l.length, avg: l.length ? v / l.length : null, rate: l.length && o.s ? v / l.length / o.s * 100 : null, like: v ? sum(l, function (x) { return x[4]; }) / v * 1000 : null, last: last, rest: !last || at - last > FRESH * DAY};
  }
  function sum(l, f) { return l.reduce(function (a, x) { return a + (f(x) || 0); }, 0); }
  function big(n) { return n >= 1e8 ? (n / 1e8).toFixed(1).replace('.0', '') + '억' : n >= 1e4 ? (n / 1e4).toFixed(n < 1e5 ? 1 : 0).replace('.0', '') + '만' : Math.round(n).toLocaleString(); }
  function full(n) { return Math.round(n).toLocaleString(); }
  function more(n) { return n === null ? '-' : n > 0 ? '+' + full(n) : full(n); }
  function dot(d) { return d.slice(0, 4) + '.' + d.slice(4, 6) + '.' + d.slice(6); }
  function ago(d, n) { var t = new Date(Date.UTC(d.slice(0, 4), d.slice(4, 6) - 1, d.slice(6)) - n * DAY); return t.toISOString().slice(0, 10).replace(/-/g, ''); }
  // 견줄 날짜: 고른 기간만큼 앞선 날. 아직 그만큼 쌓이지 않았으면 가장 오래된 날
  function from() { var end = dates[dates.length - 1], want = ago(end, st.span), l = dates.filter(function (d) { return d <= want; }); return l.length ? l[l.length - 1] : dates[0]; }
  function up(c, i) { var m = days[c.id] || {}, f = from(), l = Object.keys(m).sort(), b = l.filter(function (d) { return d <= f; }).pop() || l[0]; return l.length < 2 || b === l[l.length - 1] ? null : m[l[l.length - 1]][i] - m[b][i]; }
  function val(c, k) { return k === 'up' ? up(c, 1) : c[k]; }
  function say(k, v) { return v === null ? '-' : k === 'rate' ? v.toFixed(v < 10 ? 1 : 0) + '%' : k === 'up' ? more(v) : big(v); }
  function url(c) { return 'https://www.youtube.com/channel/' + c.id; }
  function out(u, t, cls) { return h('a' + (cls || ''), {href: u, target: '_blank', rel: 'noopener noreferrer'}, t); }

  /* 화면 */
  function draw() {
    if (!L) return; var l = L.filter(function (c) { return st.group === '전체' || c.group === st.group; }), late = L.filter(function (c) { return c.late; }).length;
    info.replaceChildren('유튜브 공개 수치 · ' + P.stamp(at) + ' 기준' + (late ? ' · ' + late + '개 채널은 하루 넘게 갱신되지 않음' : '') + ' ', again());
    var groups = ['전체'].concat(L.map(function (c) { return c.group; }).filter(function (g, i, a) { return a.indexOf(g) === i; }));
    box.replaceChildren(h('div.g-count.t-jump', {role: 'group', 'aria-label': '아래 칸으로 가기'}, [['퐁당 앱', '.t-fondant'], ['CGN 라이브앱', '.t-live'], ['카카오톡채널', '.t-kakao'], ['인스타그램·페이스북', '.t-sns'], ['CGN 웹사이트', '.t-web'], ['IPTV·케이블', '.t-tv'], ['위성방송', '.t-sat'], ['드림온플러스', '.t-dream'], ['드림온브릿지', '.t-bridge'], ['방송·앱·웹', '.t-outside']].map(function (x) { return h('button.g-chip', {type: 'button', onclick: function () { var e = P.$('tube').querySelector(x[1]); if (e) e.scrollIntoView({block: 'start'}); }}, x[0] + ' ↓'); })), h('div.g-count.t-pick', {role: 'group', 'aria-label': '채널 묶음'}, groups.map(function (g) { return chip(g + ' ' + (g === '전체' ? L.length : L.filter(function (c) { return c.group === g; }).length), g === st.group, function () { st.group = g; st.ch = ''; st.all = false; draw(); }); })),
      tiles(l), h('div.g-two.g-gap', null, rank(l), h('div.t-side', null, st.group === '전체' ? share() : '', hot(l))), trend(l), table(l), fondant(), live(), kakao(), social(), site(), cable(), sat(), dream(), bridge(), notes());
  }
  function chip(t, on, fn) { return h('button.g-chip', {type: 'button', 'aria-pressed': String(on), onclick: fn}, t); }
  function tile(t, b, s) { return h('div.mp-panel.g-tile', null, h('span.g-small', null, t), h('b', null, b), h('span.g-small', null, s)); }
  function tiles(l) {
    var u = l.map(function (c) { return up(c, 1); }), any = u.some(function (x) { return x !== null; }), w = l.filter(function (c) { return c.k; }), run = l.filter(function (c) { return !c.rest; }).length, k = sum(w, function (c) { return c.k; });
    return h('div.g-tiles', null, tile('구독자 합계', big(sum(l, function (c) { return c.s; })) + '명', '여러 채널을 함께 구독한 사람은 겹쳐 셈'), tile('누적 조회수', big(sum(l, function (c) { return c.v; })) + '회', any ? dot(from()) + ' 뒤 ' + more(sum(u, function (x) { return x; })) + '회' : '변화는 내일부터 나옵니다'),
      tile('동영상', full(sum(l, function (c) { return c.n; })) + '개', '채널 ' + l.length + '곳 중 ' + run + '곳이 최근 ' + FRESH + '일 안에 올림'), tile('최근 영상 평균 조회', k ? big(sum(w, function (c) { return c.avg * c.k; }) / k) + '회' : '-', k ? '최근 ' + FRESH + '일 영상 ' + k + '편 (채널마다 최대 15편)' : '최근 ' + FRESH + '일 안에 올린 영상이 없음'));
  }
  function bar(c, v, top, text, fn) { return h('button', {type: 'button', 'aria-label': c + ' ' + text + ' 자세히 보기', onclick: fn}, h('span', null, c), h('i', null, h('b', {style: 'width:' + Math.max(0, v / top * 100) + '%'})), h('span', null, text)); }
  function rank(l) {
    var x = l.filter(function (c) { return val(c, st.by) !== null && val(c, st.by) !== 0; }).sort(function (a, b) { return val(b, st.by) - val(a, st.by); }), top = x.length ? Math.max(val(x[0], st.by), 1e-9) : 1, tell = {avg: '최근 ' + FRESH + '일 안에 올린 영상 한 편이 평균 몇 번 재생됐는지 봅니다.', rate: '최근 영상 평균 조회를 구독자 수로 나눈 값입니다. 높을수록 구독자가 실제로 많이 보거나 구독자 밖으로 퍼진 채널입니다.', up: dot(from()) + ' 뒤로 늘어난 조회수입니다.'}[st.by];
    return h('div.mp-panel', null, h('h3', null, '어떤 채널에서 많이 보나'), h('div.g-count', {role: 'group', 'aria-label': '견줄 값'}, Object.keys(BY).map(function (k) { return chip(BY[k], k === st.by, function () { st.by = k; draw(); }); })), tell && h('p.g-small', null, tell),
      x.length ? h('div.o-bars.t-bars', null, x.slice(0, st.all ? 99 : 12).map(function (c) { return bar(c.name, val(c, st.by), top, say(st.by, val(c, st.by)), function () { detail(c); }); })) : h('p.g-small', null, st.by === 'up' ? '이틀 치가 쌓이는 내일부터 보입니다.' : '견줄 값이 없습니다.'),
      x.length > 12 && h('button.g-chip', {type: 'button', onclick: function () { st.all = !st.all; draw(); }}, st.all ? '12곳만 보기' : x.length + '곳 모두 보기'));
  }
  function share() {
    var g = {}, all = sum(L, function (c) { return c.v; }); L.forEach(function (c) { g[c.group] = (g[c.group] || 0) + c.v; }); var ks = Object.keys(g).sort(function (a, b) { return g[b] - g[a]; });
    return h('div.mp-panel', null, h('h3', null, '묶음별 누적 조회 비중'), h('div.o-bars.t-bars', null, ks.map(function (k) { return bar(k, g[k], g[ks[0]], Math.round(g[k] / all * 100) + '%', function () { st.group = k; st.ch = ''; draw(); }); })));
  }
  function hot(l) {
    var v = []; l.forEach(function (c) { c.r.forEach(function (x) { if (at - x[2] < 30 * DAY) v.push([c, x]); }); }); v.sort(function (a, b) { return b[1][3] - a[1][3]; });
    return h('div.mp-panel', null, h('h3', null, '최근 30일 영상 중 많이 본 것'), v.length ? videos(v.slice(0, 7), true) : h('p.g-small', null, '최근 30일 안에 올린 영상이 없습니다.'));
  }
  function videos(v, who) { return h('ol.t-videos', null, v.map(function (x) { return h('li', null, out('https://www.youtube.com/watch?v=' + x[1][0], x[1][1]), h('span.g-small', null, (who ? x[0].name + ' · ' : '') + '조회 ' + full(x[1][3]) + ' · 좋아요 ' + full(x[1][4]) + ' · ' + P.stamp(x[1][2]).slice(5, 10))); })); }

  /* 주별 변화 */
  function monday(d) { return ago(d, (new Date(iso(d)).getUTCDay() + 6) % 7); }
  function weekName(m) { var e = ago(m, -6); return m.slice(0, 4) + '년 ' + Number(m.slice(4, 6)) + '/' + Number(m.slice(6)) + '~' + Number(e.slice(4, 6)) + '/' + Number(e.slice(6)); }
  // 한 주의 값은 그 주까지 마지막으로 모은 값. 늘어난 수는 두 주에 모두 값이 있는 채널끼리만 빼서, 나중에 더한 채널이 한꺼번에 늘어난 것처럼 보이지 않게 한다
  function byWeek(use) {
    var W = {}, first = ''; use.forEach(function (c) { Object.keys(days[c.id] || {}).forEach(function (d) { W[monday(d)] = 1; if (!first || d < first) first = d; }); });
    function last(c, m) { var x = days[c.id] || {}, e = ago(m, -6), d = Object.keys(x).filter(function (y) { return y <= e; }).sort().pop(); return d ? x[d] : null; }
    var all = Object.keys(W).sort().reverse(); if (!all.length) return '';
    return [sheet('유튜브 주별 표', '.t-few.t-week', ['기간', '늘어난 조회수', '늘어난 구독자', '늘어난 동영상', '누적 조회수', '구독자', '동영상'], all.map(function (m) {
      var p = ago(m, 7), t = [0, 0, 0], g = [0, 0, 0]; use.forEach(function (c) { var a = last(c, m), b = W[p] && last(c, p); if (!a) return; [0, 1, 2].forEach(function (i) { t[i] += a[i]; if (b) g[i] += a[i] - b[i]; }); });
      return [weekName(m)].concat([1, 0, 2].map(function (i) { return W[p] ? more(g[i]) : '-'; }), [1, 0, 2].map(function (i) { return full(t[i]); }));
    })), h('p.g-small', null, '한 주는 월요일부터 일요일까지이고, 그 주에 마지막으로 모은 값입니다. ' + dot(first) + '부터 모으기 시작했습니다. 유튜브가 구독자 수를 앞의 세 자리만 공개해, 큰 채널은 구독자가 늘어도 바로 보이지 않습니다.')];
  }

  /* 날마다의 변화 */
  function trend(l) {
    var one = l.filter(function (c) { return c.id === st.ch; }), use = one.length ? one : l, x = [], shown;
    for (var i = 1; i < dates.length; i++) { var t = 0, ok = false; use.forEach(function (c) { var m = days[c.id] || {}, a = m[dates[i - 1]], b = m[dates[i]]; if (a && b) { ok = true; t += b[st.what] - a[st.what]; } }); if (ok) x.push([dates[i], t]); }
    shown = x.slice(-st.span); var top = Math.max.apply(null, shown.map(function (d) { return Math.abs(d[1]); }).concat(1));
    return h('div.mp-panel.g-gap.t-trend', null, h('h3', null, '날마다 늘어난 ' + WHAT[st.what]),
      h('div.g-tools', null, h('div.g-count', {role: 'group', 'aria-label': '볼 값'}, WHAT.map(function (w, i) { return chip(w, i === st.what, function () { st.what = i; draw(); }); })), h('div.g-count', {role: 'group', 'aria-label': '기간'}, [7, 30, 90, 365].map(function (n) { return chip(n === 365 ? '1년' : n + '일', n === st.span, function () { st.span = n; draw(); }); })),
        h('select.w-in', {'aria-label': '채널', onchange: function () { st.ch = this.value; draw(); }}, h('option', {value: ''}, st.group === '전체' ? '모든 채널' : st.group + ' 모두'), l.map(function (c) { return h('option', {value: c.id, selected: c.id === st.ch}, c.name); }))),
      shown.length ? [h('div.scroll.t-chart', {tabIndex: 0, role: 'region', 'aria-label': '날마다 늘어난 ' + WHAT[st.what] + ' 그림'}, shown.map(function (d, i) { return h('div' + (d[1] < 0 ? '.is-down' : ''), {title: dot(d[0]) + ' ' + more(d[1])}, h('span', null, shown.length <= 31 ? (Math.abs(d[1]) >= 1e4 ? (d[1] < 0 ? '-' : '') + big(Math.abs(d[1])) : full(d[1])) : ''), h('i', {style: 'height:' + Math.max(2, Math.abs(d[1]) / top * 130) + 'px'}), h('em', null, shown.length <= 31 || i % 7 === 0 ? Number(d[0].slice(4, 6)) + '.' + Number(d[0].slice(6)) : '')); })), h('p.g-small', null, dot(shown[0][0]) + '부터 ' + dot(shown[shown.length - 1][0]) + '까지 ' + more(sum(shown, function (d) { return d[1]; })))]
        : h('p.g-small', null, dates.length ? dot(dates[0]) + '부터 모으기 시작했습니다. 이틀 치가 쌓이는 다음 날부터 막대가 나옵니다.' : '아직 모은 수치가 없습니다.'),
      h('h4', null, '주별 변화 · ' + (one.length ? one[0].name : st.group === '전체' ? '모든 채널' : st.group + ' 모두')), byWeek(use));
  }

  /* 채널 표 */
  function table(l) {
    var C = [['name', '채널'], ['s', '구독자'], ['v', '조회수'], ['n', '동영상'], ['up', '늘어난 조회'], ['avg', '최근 평균 조회'], ['rate', '구독자 대비'], ['like', '조회 1천 회당 좋아요'], ['last', '마지막 게시']], d = st.desc ? -1 : 1;
    var x = l.slice().sort(function (a, b) { var p = val(a, st.sort), q = val(b, st.sort); if (st.sort === 'name') return d * p.localeCompare(q, 'ko'); if (p === null || q === null) return (p === null) - (q === null); return d * (p - q); });
    return h('div.mp-panel.g-gap', null, h('h3', null, '채널별 수치와 바로가기'), h('p.g-small', null, '채널 이름을 누르면 유튜브 채널이 열리고, 칸 제목을 누르면 순서가 바뀝니다. 늘어난 조회는 ' + (dates.length > 1 ? dot(from()) + ' 뒤로 늘어난 값입니다.' : '내일부터 나옵니다.')),
      h('div.scroll.g-gap', {tabIndex: 0, role: 'region', 'aria-label': '채널별 수치 표'}, h('table.o-table.t-table', null, h('thead', null, h('tr', null, C.map(function (c) { return h('th', {scope: 'col', 'aria-sort': st.sort === c[0] ? (st.desc ? 'descending' : 'ascending') : 'none'}, h('button', {type: 'button', onclick: function () { st.desc = st.sort === c[0] ? !st.desc : c[0] !== 'name'; st.sort = c[0]; draw(); }}, c[1] + (st.sort === c[0] ? (st.desc ? ' ▼' : ' ▲') : ''))); }))),
        h('tbody', null, x.map(function (c) { return h('tr', null, h('th', {scope: 'row'}, out(url(c), c.name), h('span.g-small', null, c.group + (c.rest ? ' · 쉬는 중' : ''))), h('td', null, full(c.s)), h('td', null, c.v ? full(c.v) : '-'), h('td', null, c.n ? full(c.n) : '-'), h('td', null, more(up(c, 1))), h('td', null, c.k ? full(c.avg) : '-'), h('td', null, say('rate', c.rate)), h('td', null, c.like === null ? '-' : c.like.toFixed(0)), h('td', null, c.last ? P.stamp(c.last).slice(0, 10) : '-')); })))));
  }
  function detail(c) {
    P.board.modal(c.name, h('div', null, h('p', null, out(url(c), '유튜브에서 채널 열기', '.w-btn.on.t-go')), h('div.g-tiles', null, tile('구독자', big(c.s) + '명', '늘어난 수 ' + more(up(c, 0))), tile('조회수', big(c.v) + '회', '늘어난 수 ' + more(up(c, 1))), tile('동영상', full(c.n) + '개', '늘어난 수 ' + more(up(c, 2))), tile('최근 영상 평균 조회', c.k ? big(c.avg) + '회' : '-', c.k ? '구독자의 ' + say('rate', c.rate) : '최근 ' + FRESH + '일 영상 없음')),
      c.r.length > 0 && h('h3', null, '최근 올린 영상'), c.r.length > 0 && videos(c.r.map(function (x) { return [c, x]; }), false)), {sub: c.group, wide: true});
  }
  function star(v) { return v ? '★ ' + v.toFixed(1) : '-'; }
  // 콘텐츠플랫폼기획실 주간보고의 누적 가입자수, 접속자수, 조회수. 늘어난 수는 바로 앞 주와 빼서 구한다
  function joined() {
    var l = D && D.fondant ? D.fondant.log.slice().reverse() : []; if (!l.length) return ''; var a = l[0], z = l[l.length - 1];
    function near(i) { return l[i + 1] && new Date(l[i][0].replace(/\./g, '/')) - new Date(l[i + 1][0].replace(/\./g, '/')) < 10 * DAY; }
    function grew(i) { return near(i) ? more(l[i][2] - l[i + 1][2]) : '-'; }
    function num(v) { return v != null ? full(v) : '-'; }
    function use(name, k, unit) { return tile(name, a[k] != null ? full(a[k]) + unit : '-', near(0) && a[k] != null && l[1][k] != null ? '앞 주보다 ' + more(a[k] - l[1][k]) + unit : ''); }
    return [h('h4', null, '가입자수와 주간 이용'), h('div.g-tiles', null, tile('누적 가입자', full(a[2]) + '명', a[1] + ' 주간'), tile('한 주 동안', grew(0) + (near(0) ? '명' : ''), near(1) ? '앞 주 ' + grew(1) + '명' : ''), l.length > 1 && tile(z[0].slice(0, 4) + '년 ' + z[1] + ' 주간 뒤로', more(a[2] - z[2]) + '명', '그때 ' + full(z[2]) + '명'), use('주간 접속자', 3, '명'), use('주간 조회수', 4, '회')),
      sheet('퐁당 가입자수와 주간 이용 표', '.t-few.t-join', ['기간', '누적 가입자', '앞 주보다', '접속자', '조회수'], l.map(function (x, i) { return [x[0].slice(0, 4) + '년 ' + x[1], full(x[2]), grew(i), num(x[3]), num(x[4])]; })), h('p.g-small', null, '출처: ' + D.fondant.src + '. 접속자는 한 주 동안 여러 번 들어와도 한 명으로 셉니다. 기록이 없으면 -로 둡니다.')];
  }
  /* 퐁당 앱 */
  // 매일 모은 앱 설치와 콘텐츠 수를 주별로 묶는다. 어느 하루 못 모은 값은 그 주의 다른 날 값을 쓴다
  function pack(ds) { var W = {}; Object.keys(ds).sort().forEach(function (d) { var w = W[monday(d)] = W[monday(d)] || []; ds[d].forEach(function (v, i) { if (v != null) w[i] = v; }); }); return W; }
  function appWeeks() {
    var W = pack(F.days), all = Object.keys(W).sort().reverse(); if (!all.length) return '';
    return [h('h4', null, '앱 설치와 콘텐츠 주별 변화'), sheet('퐁당 앱 설치와 콘텐츠 주별 표', '.t-few.t-week', ['기간', '늘어난 설치', '늘어난 영상', '안드로이드 누적 설치', '시리즈', '영화', '영상 전체'], all.map(function (m) {
      var a = W[m], b = W[ago(m, 7)] || []; function num(i) { return a[i] != null ? full(a[i]) : '-'; } function grew(i) { return a[i] != null && b[i] != null ? more(a[i] - b[i]) : '-'; }
      return [weekName(m), grew(0), grew(5), num(0), num(3), num(4), num(5)];
    })), h('p.g-small', null, '한 주는 월요일부터 일요일까지이고, 그 주에 마지막으로 모은 값입니다. ' + dot(Object.keys(F.days).sort()[0]) + '부터 모으기 시작했습니다. 아이폰 설치 수는 애플이 공개하지 않습니다.')];
  }
  function fondant() {
    if (!F) return ''; var n = F.now, ds = Object.keys(F.days).sort(), last = ds[ds.length - 1], want = ago(last, st.span), b = ds.filter(function (d) { return d <= want; }).pop() || ds[0], two = b !== last;
    // 칸의 순서: 설치, 구글 평가, 애플 평가, 시리즈, 영화, 회차
    function grew(i) { var x = F.days[last][i], y = F.days[b][i]; return two && x != null && y != null ? dot(b) + ' 뒤 ' + more(x - y) : '변화는 내일부터 나옵니다'; }
    var old = {google: '구글 플레이', apple: '앱 스토어', count: '콘텐츠 수', rank: '인기 순위', movie: '영화'}, late = Object.keys(old).filter(function (k) { return !F.ok[k] || at - F.ok[k] > DAY; }).map(function (k) { return old[k]; });
    var had = Object.keys(F.ranks).sort().filter(function (d) { return d < last; }).pop();
    function list(title, l, i) {
      return l && l.length ? h('div.mp-panel', null, h('h4', null, title), h('ol.t-videos.t-rank', null, l.map(function (x, k) {
        var o = had && F.ranks[had][i].length ? F.ranks[had][i].indexOf(x[0]) : -2, m = o === -2 || o === k ? '' : o < 0 ? '새로 들어옴' : o > k ? '▲ ' + (o - k) : '▼ ' + (k - o);
        return h('li', null, out('https://www.fondant.kr/' + (i === 2 ? 'live/' + x[0] + '/play' : (x[2] === 'movie' ? 'movie/' : 'series/') + x[0]), x[1]), m && h('span.g-small', null, m));
      }))) : '';
    }
    return fonBox = h('div.mp-panel.g-gap.t-fondant', null, h('h3', null, '퐁당 앱'), h('p.g-small', null, P.stamp(F.at) + ' 기준. ' + (D && D.fondant ? '가입자수와 주간 이용은 주간보고에서 옮깁니다. ' : '가입자, ') + '하루 이용자, 콘텐츠별 재생 수는 공개되지 않아 퐁당 관리자만 볼 수 있습니다.' + (late.length ? ' 하루 넘게 갱신되지 않은 값: ' + late.join(', ') : '')),
      h('div.g-tiles', null, tile('안드로이드 누적 설치', n.ins ? full(n.ins) + '회' : '-', grew(0)), tile('구글 플레이 평점', star(n.gr), n.gn ? '평가 ' + full(n.gn) + '개' : ''), tile('앱 스토어 평점 (아이폰)', star(n.ar), n.an ? '평가 ' + full(n.an) + '개 · 애플은 설치 수를 공개하지 않음' : ''), tile('시리즈', full(n.pg || 0) + '편', grew(3)), tile('영화', (n.mv ? full(n.mv) + '편' : '-'), grew(4)), tile('영상 전체', full(n.md || 0) + '개', grew(5))), joined(), appWeeks(),
      h('h4', null, '퐁당에서 많이 보는 콘텐츠'), h('p.g-small', null, '퐁당이 보여 주는 인기 순위 그대로입니다. 순위만 공개되고 재생 수는 나오지 않습니다.' + (had ? ' 화살표는 ' + dot(had) + '과 견준 것입니다.' : '')),
      h('div.t-ranks', null, list('시리즈 10위', F.rank.v, 0), list('영화 10위', F.rank.m, 1), list('실시간 채널 10위', F.rank.c, 2)));
  }
  /* CGN 라이브앱: 앱 장터에 나오는 수치만 있다 */
  function liveWeeks(ds) {
    var W = pack(ds), all = Object.keys(W).sort().reverse(); if (!all.length) return '';
    return [h('h4', null, '주별 변화'), sheet('CGN 라이브앱 주별 표', '.t-few.t-week', ['기간', '늘어난 설치', '안드로이드 누적 설치', '구글 플레이 평가 수', '앱 스토어 평가 수'], all.map(function (m) {
      var a = W[m], b = W[ago(m, 7)] || []; function num(i) { return a[i] != null ? full(a[i]) : '-'; }
      return [weekName(m), a[0] != null && b[0] != null ? more(a[0] - b[0]) : '-', num(0), num(1), num(2)];
    })), h('p.g-small', null, '한 주는 월요일부터 일요일까지이고, 그 주에 마지막으로 모은 값입니다. ' + dot(Object.keys(ds).sort()[0]) + '부터 모으기 시작했습니다. 아이폰 설치 수는 애플이 공개하지 않습니다.')];
  }
  function live() {
    var L = F && F.live; if (!L) return ''; var n = L.now, ds = Object.keys(L.days).sort(), last = ds[ds.length - 1], want = ago(last, st.span), b = ds.filter(function (d) { return d <= want; }).pop() || ds[0], x = L.days[last][0], y = L.days[b][0];
    var old = {google: '구글 플레이', apple: '앱 스토어'}, late = Object.keys(old).filter(function (k) { return !L.ok[k] || at - L.ok[k] > DAY; }).map(function (k) { return old[k]; });
    function day(s) { return s ? s.replace(/-/g, '.') : '-'; }
    return h('div.mp-panel.g-gap.t-live', null, h('h3', null, 'CGN 라이브앱'), h('p.g-small', null, '실시간 방송을 보는 앱입니다. ' + P.stamp(F.at) + ' 기준. 하루 이용자와 방송별 시청 수는 공개되지 않아 앱 관리자만 볼 수 있습니다.' + (late.length ? ' 하루 넘게 갱신되지 않은 값: ' + late.join(', ') : '')),
      h('div.g-tiles', null, tile('안드로이드 누적 설치', n.ins ? full(n.ins) + '회' : '-', b !== last && x != null && y != null ? dot(b) + ' 뒤 ' + more(x - y) : '변화는 내일부터 나옵니다'), tile('구글 플레이 평점', star(n.gr), n.gn ? '평가 ' + full(n.gn) + '개' : ''), tile('앱 스토어 평점 (아이폰)', star(n.ar), n.an ? '평가 ' + full(n.an) + '개 · 애플은 설치 수를 공개하지 않음' : ''), tile('최근 업데이트', day(n.gAt > n.verAt ? n.gAt : n.verAt || n.gAt), '안드로이드 ' + day(n.gAt) + ' · 아이폰 ' + day(n.verAt))), liveWeeks(L.days));
  }
  /* 카카오톡채널 */
  // 매일 모은 친구 수를 월요일부터 일요일까지로 묶는다. 한 주의 값은 그 주에 마지막으로 모은 값
  function weeks(l) {
    var W = {};
    l.forEach(function (c, i) { Object.keys(days[c.id] || {}).sort().forEach(function (d) { var m = monday(d), w = W[m] = W[m] || {v: l.map(function () { return null; }), d: d}; w.v[i] = days[c.id][d][0]; if (d > w.d) w.d = d; }); });
    var all = Object.keys(W).sort().reverse(); if (!all.length) return '';
    // 빠진 채널이 있는 주는 합계를 내지 않는다
    function total(m) { return W[m] && W[m].v.every(function (x) { return x !== null; }) ? sum(W[m].v, function (x) { return x; }) : null; }
    return [h('h4', null, '주별 친구 수'), sheet('카카오톡채널 주별 친구 수 표', '.t-few.t-week', ['기간', '합계', '앞 주보다'].concat(l.map(function (c) { return c.name; })), all.map(function (m) {
      var t = total(m), p = total(ago(m, 7)); return [weekName(m), t === null ? '-' : full(t), t === null || p === null ? '-' : more(t - p)].concat(W[m].v.map(function (x) { return x === null ? '-' : full(x); }));
    })), h('p.g-small', null, '그 주에 마지막으로 모은 값입니다. 맨 위 줄은 ' + dot(W[all[0]].d) + '까지의 값이며, 2026년 12월 27일부터 모으기 시작했습니다.')];
  }
  function kakao() {
    var l = K.filter(function (c) { return c.at; }), posts = []; if (!K.length) return '';
    l.forEach(function (c) { c.r.forEach(function (x) { if (at - x[2] < FRESH * DAY) posts.push([c, x]); }); }); var liked = posts.filter(function (x) { return x[1][3] + x[1][4] + x[1][5]; }).sort(function (a, b) { return b[1][3] + b[1][4] + b[1][5] - a[1][3] - a[1][4] - a[1][5]; });
    var old = l.filter(function (c) { return at - c.at > DAY; }).length, u = l.map(function (c) { return up(c, 0); }), any = u.some(function (x) { return x !== null; }), base = Object.keys(days[(l[0] || {}).id] || {}).sort()[0], since = any ? (base > from() ? base : from()) : '';
    return h('div.mp-panel.g-gap.t-kakao', null, h('h3', null, '카카오톡채널'), h('p.g-small', null, '채널 이름을 누르면 카카오톡채널이 열립니다. 메시지를 열어 본 수와 소식 조회수는 채널 관리자센터에서만 볼 수 있습니다.' + (old ? ' ' + old + '곳은 하루 넘게 갱신되지 않았습니다.' : '') + (l.length ? ' ' + P.stamp(Math.max.apply(null, l.map(function (c) { return c.at; }))) + ' 기준.' : '')),
      l.length ? [h('div.g-tiles', null, tile('친구 합계', full(sum(l, function (c) { return c.f; })) + '명', any ? dot(since) + ' 뒤 ' + more(sum(u, function (x) { return x; })) + '명' : '변화는 내일부터 나옵니다'), tile('최근 ' + FRESH + '일 소식 반응', full(sum(posts, function (x) { return x[1][3] + x[1][4] + x[1][5]; })) + '건', '좋아요·댓글·공유, 소식 ' + posts.length + '개 (채널마다 최대 10개)')),
        h('div.scroll', {tabIndex: 0, role: 'region', 'aria-label': '카카오톡채널 수치 표'}, h('table.t-table.t-short', null, h('thead', null, h('tr', null, ['채널', '친구', '늘어난 친구', '소식', '마지막 소식'].map(function (t) { return h('th', {scope: 'col'}, t); }))), h('tbody', null, l.slice().sort(function (a, b) { return b.f - a.f; }).map(function (c) { var last = c.r.reduce(function (a, x) { return Math.max(a, x[2]); }, 0); return h('tr', null, h('th', {scope: 'row'}, out('https://pf.kakao.com/' + c.id, c.name)), h('td', null, full(c.f)), h('td', null, more(up(c, 0))), h('td', null, full(c.p)), h('td', null, last ? P.stamp(last).slice(0, 10) : '-')); })))),
        weeks(l), liked.length > 0 && h('h4', null, '최근 반응이 많은 소식'), liked.length > 0 && h('ol.t-videos', null, liked.slice(0, 5).map(function (x) { return h('li', null, out('https://pf.kakao.com/' + x[0].id + '/' + x[1][0], x[1][1] || '제목 없는 소식'), h('span.g-small', null, x[0].name + ' · 좋아요 ' + x[1][3] + ' · 댓글 ' + x[1][4] + ' · 공유 ' + x[1][5] + ' · ' + P.stamp(x[1][2]).slice(5, 10))); }))]
        : h('p', null, '아직 모은 수치가 없습니다.'));
  }
  /* 인스타그램·페이스북 */
  function rec(k, d) { return (N || {})[k + '-' + d]; }
  function daysOf(k) { return Object.keys(N || {}).filter(function (x) { return x.indexOf(k + '-') === 0 && N[x].v; }).map(function (x) { return x.slice(k.length + 1); }).sort(); }
  function today() { var d = new Date(); return d.getFullYear() + P.two(d.getMonth() + 1) + P.two(d.getDate()); }
  // 기록을 주별로 묶는다. 한 주에 여러 번 적었으면 마지막 값을 쓴다
  function snsWeeks(ds, see) {
    var W = {}; ds.slice().reverse().forEach(function (d) { var w = W[monday(d)] = W[monday(d)] || {}; SNS.forEach(function (a) { var o = see(a.k, d); if (o && o.v) w[a.k] = o.v.f; }); });
    return [h('h4', null, '주별 팔로워'), sheet('인스타그램·페이스북 주별 팔로워 표', '.t-few.t-join', ['기간'].concat(SNS.reduce(function (l, a) { return l.concat(a.name, '앞 주보다'); }, [])), Object.keys(W).sort().reverse().map(function (m) {
      var b = W[ago(m, 7)] || {}; return [weekName(m)].concat(SNS.reduce(function (l, a) { var x = W[m][a.k], y = b[a.k]; return l.concat(x != null ? full(x) : '-', x != null && y != null ? more(x - y) : '-'); }, []));
    })), h('p.g-small', null, '한 주는 월요일부터 일요일까지이고, 그 주의 마지막 기록입니다. 주간보고에서 옮긴 값은 회의를 한 날이 든 주에 넣습니다. 기록이 없는 주는 줄이 없습니다.')];
  }
  function social() {
    // 주간보고에서 옮긴 값(D.sns.log의 날짜, 인스타그램, 페이스북). 같은 날짜에 사람이 적은 값이 있으면 그쪽을 쓴다
    var auto = {}; ((D && D.sns || {}).log || []).forEach(function (x) { auto[x[0].replace(/\./g, '')] = {insta: {v: {f: x[1]}}, face: {v: {f: x[2]}}}; });
    function see(k, d) { return rec(k, d) || (auto[d] || {})[k]; }
    function when(k) { return daysOf(k).concat(Object.keys(auto)).sort().filter(function (d, i, l) { return d !== l[i - 1]; }); }
    var can = P.can('tube', 'edit'), all = {}; SNS.forEach(function (a) { when(a.k).forEach(function (d) { all[d] = 1; }); }); var ds = Object.keys(all).sort().reverse(), late = ds.length ? Math.round((Date.parse(iso(today())) - Date.parse(iso(ds[0]))) / DAY) : 0;
    // 바로 앞의 기록과 견준 값
    function step(a, d) { var l = when(a.k), i = l.indexOf(d); return i > 0 ? see(a.k, d).v.f - see(a.k, l[i - 1]).v.f : null; }
    return snsBox = h('div.mp-panel.g-gap.t-sns', null, h('h3', null, '인스타그램·페이스북'), h('p.g-small', null, '두 곳은 허락 없는 자동 수집을 막아, 커뮤니케이션실 주간보고에 적힌 팔로워 수를 월요일마다 옮깁니다. 보고서에 없는 주는 담당자가 화면에서 본 숫자를 적습니다.' + (late > 10 ? ' 마지막으로 적은 지 ' + late + '일이 지났습니다.' : '')),
      can && h('p', null, h('button.w-btn.on', {type: 'button', 'aria-haspopup': 'dialog', disabled: !N, onclick: function () { write(today()); }}, '수치 적기')),
      ds.length ? [h('div.g-tiles', null, SNS.map(function (a) {
        var l = when(a.k), z = l[l.length - 1]; if (!z) return tile(a.name + ' 팔로워', '-', '아직 적은 수치가 없습니다');
        var want = ago(z, st.span), b = l.filter(function (d) { return d <= want; }).pop() || l[0], v = see(a.k, z).v; return tile(a.name + ' 팔로워', full(v.f) + '명', dot(z) + ' 기준' + (b !== z ? ' · ' + dot(b) + ' 뒤 ' + more(v.f - see(a.k, b).v.f) : '') + (v.p != null ? ' · ' + a.two + ' ' + full(v.p) + a.unit : ''));
      })), snsWeeks(ds, see), h('h4', null, '적은 기록'), h('div.scroll.g-gap', {tabIndex: 0, role: 'region', 'aria-label': '인스타그램·페이스북 기록 표'}, h('table.t-table.t-short', null, h('thead', null, h('tr', null, h('th', {scope: 'col'}, '적은 날짜'), SNS.map(function (a) { return [h('th', {scope: 'col'}, a.name + ' 팔로워'), h('th', {scope: 'col'}, '늘어난 수'), h('th', {scope: 'col'}, a.two)]; }), can && h('th', {scope: 'col'}, '고치기'))),
        h('tbody', null, ds.slice(0, st.old ? 999 : 10).map(function (d) { return h('tr', null, h('th', {scope: 'row'}, dot(d)), SNS.map(function (a) { var o = see(a.k, d), v = o && o.v; return [h('td', null, v ? full(v.f) : '-'), h('td', null, v ? more(step(a, d)) : '-'), h('td', null, v && v.p != null ? full(v.p) : '-')]; }), can && h('td', null, !SNS.some(function (a) { return rec(a.k, d); }) ? '주간보고' : h('button.g-chip', {type: 'button', 'aria-haspopup': 'dialog', 'aria-label': dot(d) + ' 수치 고치기', onclick: function () { write(d); }}, '고치기'))); })))),
        ds.length > 10 && h('button.g-chip', {type: 'button', onclick: function () { st.old = !st.old; snsBox.replaceWith(social()); }}, st.old ? '최근 10번만 보기' : ds.length + '번 모두 보기')]
        : h('p', null, N ? '아직 적은 수치가 없습니다.' + (can ? ' 위의 단추를 눌러 첫 수치를 적어 주세요.' : '') + ' 첫 수치가 들어오면 주별 표가 나옵니다.' : '기록을 불러오는 중입니다.'));
  }
  function iso(d) { return d.slice(0, 4) + '-' + d.slice(4, 6) + '-' + d.slice(6); }
  function write(first) {
    var err = h('p.g-err', {role: 'alert'}), send = h('button.w-btn.on', {type: 'submit'}, '저장'), del = h('button.w-btn.is-del', {type: 'button', onclick: wipe}, '이 날짜 지우기'), inp = {}, note = h('p.g-small', {'aria-live': 'polite'});
    var day = h('input.w-in', {type: 'date', value: iso(first), min: '2005-01-01', max: iso(today()), required: true, onchange: fill});
    function at() { return day.value.replace(/-/g, ''); }
    function box(id) { return inp[id] = h('input.w-in', {type: 'text', inputMode: 'numeric', autocomplete: 'off', maxLength: 13}); }
    function fill() { var had = false; SNS.forEach(function (a) { var o = rec(a.k, at()); had = had || !!o; ['f', 'p'].forEach(function (x) { inp[a.k + x].value = o && o.v[x] != null ? full(o.v[x]) : ''; }); }); del.style.display = had ? '' : 'none'; note.textContent = had ? '이 날짜에 적어 둔 값입니다. 고쳐서 저장하면 바뀝니다.' : ''; err.textContent = ''; }
    function store(m, text) { send.disabled = del.disabled = true; return P.done(P.write(m), text).then(function (ok) { send.disabled = del.disabled = false; if (ok) P.$('modal').close(); }); }
    function wipe() { var d = at(), m = {}; P.ask(dot(d) + ' 수치를 지울까요?', '이 날짜에 적은 인스타그램과 페이스북 수치가 함께 지워집니다.', '지우기', true).then(function (yes) { if (!yes) return; SNS.forEach(function (a) { var o = rec(a.k, d); if (o) Object.assign(m, P.board.apply('tube', a.k + '-' + d, o.v, null, false, false, P.mail)); }); store(m, dot(d) + ' 수치를 지웠습니다.'); }); }
    function save(e) {
      e.preventDefault(); var d = at(), m = {}, odd = [], bad = '', any = false; if (!/^20\d{6}$/.test(d) || d > today()) bad = '날짜를 확인해 주세요.';
      SNS.forEach(function (a) {
        var v = {}; ['f', 'p'].forEach(function (x) { var t = inp[a.k + x].value.replace(/[,\s]/g, ''); if (!t) return; if (/^\d{1,10}$/.test(t)) v[x] = Number(t); else bad = bad || a.name + ' 칸에는 숫자만 적어 주세요. 1.2만은 12000으로 적습니다.'; });
        var o = rec(a.k, d); if (v.f == null) { if (v.p != null || o) bad = bad || a.name + ' 팔로워 수를 적어 주세요.'; return; }
        any = true; if (o && o.v.f === v.f && (o.v.p == null ? null : o.v.p) === (v.p == null ? null : v.p)) return;
        var b = daysOf(a.k).filter(function (x) { return x < d; }).pop(), w = b && rec(a.k, b).v.f; if (w && Math.abs(v.f - w) > w * .3) odd.push(a.name + ' 팔로워가 ' + dot(b) + ' ' + full(w) + '명에서 ' + full(v.f) + '명으로 바뀝니다.');
        Object.assign(m, P.board.apply('tube', a.k + '-' + d, o && o.v, v, false, false, P.mail));
      });
      if (bad || !any) { err.textContent = bad || '적은 수치가 없습니다.'; return; } if (!Object.keys(m).length) { P.$('modal').close(); return; }
      (odd.length ? P.ask('숫자가 맞나요?', odd.join(' '), '맞습니다') : Promise.resolve(true)).then(function (yes) { if (yes) store(m, dot(d) + ' 수치를 저장했습니다.'); });
    }
    var form = h('form.g-form', {onsubmit: save, noValidate: true}, h('label.g-lab', null, h('span', null, '날짜'), day), note, SNS.map(function (a) { return h('section.t-form', null, h('h3', null, a.name + ' ', out(a.url, a.id + ' 열기')), h('div.g-fields', null, h('label.one', null, h('span', null, '팔로워'), box(a.k + 'f')), h('label.one', null, h('span', null, a.two + ' (선택)'), box(a.k + 'p')))); }), err,
      h('div.g-foot', null, del, h('button.w-btn', {type: 'button', onclick: function () { P.$('modal').close(); }}, '취소'), send));
    fill(); P.board.modal('인스타그램·페이스북 수치 적기', form, {sub: '한 곳만 적어도 됩니다. 같은 날짜에는 하나만 남습니다.'});
  }
  /* CGN 웹사이트 */
  function mon(m) { return m.slice(0, 4) + '.' + m.slice(4); }
  // 적은 방문자와 보도자료를 한 주에 한 줄로 묶는다. 보도자료는 가장 오래된 글이 든 주의 앞이 잘렸을 수 있어 그다음 주부터 세고, 내지 않은 주는 0건으로 보인다
  function siteWeeks(l, ws, can) {
    function key(t) { return monday(new Date(t + 9 * 36e5).toISOString().slice(0, 10).replace(/-/g, '')); }
    var n = {}, ms = [], end = key(at), p0 = l.length ? ago(key(l[l.length - 1][1]), -7) : '', m = [p0, ws[ws.length - 1]].filter(Boolean).sort()[0]; if (!m) return '';
    l.forEach(function (x) { n[key(x[1])] = (n[key(x[1])] || 0) + 1; }); for (; m <= end; m = ago(m, -7)) ms.push(m);
    return [h('h4', null, '주별 방문자와 보도자료'), sheet('웹사이트 주별 방문자와 보도자료 표', '.t-few.t-week', ['기간', '방문자', '앞 주보다', '페이지 조회', '보도자료', '보도자료 최근 4주'].concat(can ? '적기' : []), ms.map(function (m) {
      var o = rec('web', m), v = o && o.v, b = rec('web', ago(m, 7)), four = ago(m, 21);
      return [weekName(m), v ? full(v.f) : '-', v && b && b.v ? more(v.f - b.v.f) : '-', v && v.p != null ? full(v.p) : '-', p0 && m >= p0 ? (n[m] || 0) + '건' : '-', p0 && four >= p0 ? [0, 7, 14, 21].reduce(function (a, k) { return a + (n[ago(m, k)] || 0); }, 0) + '건' : '-'].concat(can ? [m < end ? h('button.g-chip', {type: 'button', disabled: !N, 'aria-haspopup': 'dialog', 'aria-label': weekName(m) + ' 방문자 ' + (v ? '고치기' : '적기'), onclick: function () { visit('web', m); }}, v ? '고치기' : '적기') : '-'] : []);
    }).reverse()), h('p.g-small', null, '한 주는 월요일부터 일요일까지입니다. 방문자는 한 주 동안 여러 번 들어와도 한 명으로 세므로, 넉 주를 더해도 한 달 방문자와 같지 않습니다. 보도자료는 웹사이트에 올린 날로 셉니다.')];
  }
  function site() {
    var W = F && F.web, l = W ? Object.keys(W.press).map(function (k) { return [k].concat(W.press[k]); }).sort(function (a, b) { return b[1] - a[1]; }) : [], can = P.can('tube', 'edit'), ms = daysOf('web').reverse(), z = ms[0], v = z && rec('web', z).v, y = new Date(at).getFullYear();
    var was = z && rec('web', ago(z, 7)); function year(n) { return l.filter(function (x) { return new Date(x[1]).getFullYear() === n; }).length; }
    return webBox = h('div.mp-panel.g-gap.t-web', null, h('h3', null, 'CGN 웹사이트'), h('p.g-small', null, out('https://www.cgnkorea.net/', 'cgnkorea.net'), ' 방문자 수는 공개되지 않아 웹사이트 담당자가 주마다 적습니다. 보도자료는 저절로 모읍니다.' + (W && W.at ? ' ' + P.stamp(W.at) + ' 기준.' + (at - W.at > DAY ? ' 보도자료가 하루 넘게 갱신되지 않았습니다.' : '') : '')),
      can && h('p', null, h('button.w-btn.on', {type: 'button', 'aria-haspopup': 'dialog', disabled: !N, onclick: function () { visit('web'); }}, '방문자 적기')),
      h('div.g-tiles', null, tile('한 주 방문자', v ? full(v.f) + '명' : '-', v ? weekName(z) + (was && was.v ? ' · 앞 주보다 ' + more(v.f - was.v.f) : '') : '아직 적은 수치가 없습니다'), tile('한 주 페이지 조회', v && v.p != null ? full(v.p) + '회' : '-', v && v.p != null ? '한 사람이 평균 ' + (v.f ? (v.p / v.f).toFixed(1) : '-') + '쪽을 봄' : ''),
        l.length > 0 && tile('올해 낸 보도자료', year(y) + '건', '최근 30일 ' + l.filter(function (x) { return at - x[1] < 30 * DAY; }).length + '건'), l.length > 0 && tile('마지막 보도자료', P.stamp(l[0][1]).slice(0, 10), Math.max(0, Math.floor((at - l[0][1]) / DAY)) + '일 전')),
      siteWeeks(l, ms, can), l.length > 0 && h('h4', null, '최근 보도자료'), l.length > 0 && h('ol.t-videos', null, l.slice(0, 5).map(function (x) { return h('li', null, out('https://www.cgnkorea.net/news/press/' + x[0], x[2]), h('span.g-small', null, P.stamp(x[1]).slice(0, 10))); })));
  }
  // 달마다 적는 창. 끝난 달만 적는다. 이번 달은 아직 덜 쌓여 견줄 수 없다
  var MONTH = {
    web: {title: '웹사이트 방문자 적기', what: '방문자 수', week: true, hint: '구글 애널리틱스에서 기간을 그 주 월요일부터 일요일까지로 고른 뒤, 활성 사용자와 조회수를 그대로 적습니다.', f: '방문자 (활성 사용자)', p: '페이지 조회 (선택)',
      like: /^\d{1,10}$/, bad: '숫자만 적어 주세요. 1.2만은 12000으로 적습니다.', check: function (v) { return v.p != null && v.p < v.f ? '페이지 조회가 방문자보다 적습니다. 두 칸이 바뀌지 않았는지 확인해 주세요.' : ''; }},
    tv: {title: '시청률 적기', what: '시청률', many: true, hint: '받은 자료에 나온 한 달 평균 시청률을 방송사별로 적습니다. 자료에 없는 방송사는 비워 두세요. 자료마다 조사 기준이 달라, 같은 자료로 이어서 적어야 견줄 수 있습니다.', f: '전체 시청률 (%, 선택)', p: '전체 시청자 수 (선택)', s: '자료 이름과 기준', eg: '예: 닐슨코리아, 전국 유료방송 가입가구',
      like: /^\d{1,2}(\.\d{1,4})?$/, bad: '시청률은 0.012처럼 숫자만, 소수점 아래 넷째 자리까지 적어 주세요.', odd: function (v) { var l = TV.rows.filter(function (x) { return v.b && v.b[x.key] >= 1; }).map(function (x) { return x.short + ' ' + v.b[x.key] + '%'; }).concat(v.f >= 1 ? '전체 ' + v.f + '%' : []); return l.length ? '1%가 넘는 시청률이 있습니다: ' + l.join(', ') + '. 소수점이 빠지지 않았는지 확인해 주세요.' : ''; }}
  };
  function visit(kind, first) {
    var c = MONTH[kind], unit = c.week ? '주' : '달', tell = c.week ? weekName : mon, opts = [], d = new Date(), err = h('p.g-err', {role: 'alert'}), send = h('button.w-btn.on', {type: 'submit'}, '저장'), del = h('button.w-btn.is-del', {type: 'button', onclick: wipe}, '이 ' + unit + ' 지우기');
    if (c.week) for (var w = monday(d.getFullYear() + P.two(d.getMonth() + 1) + P.two(d.getDate())), k = 1; k <= 53; k++) opts.push(ago(w, 7 * k));
    else for (var i = (d.setDate(1), 0); i < 36; i++) { d.setMonth(d.getMonth() - 1); opts.push(d.getFullYear() + P.two(d.getMonth() + 1)); } if (first && opts.indexOf(first) < 0) opts.push(first);
    var pick = h('select.w-in', {onchange: fill}, opts.map(function (m) { return h('option', {value: m}, (c.week ? weekName(m) : m.slice(0, 4) + '년 ' + Number(m.slice(4)) + '월') + (rec(kind, m) ? ' (적음)' : '')); })), f = num(), p = num(), s = c.s && h('input.w-in', {type: 'text', maxLength: 60, placeholder: c.eg}), each = c.many ? TV.rows.map(function (x) { return {key: x.key, name: x.name, box: num()}; }) : []; if (first) pick.value = first;
    function num() { return h('input.w-in', {type: 'text', inputMode: 'decimal', autocomplete: 'off', maxLength: 13}); }
    function fill() {
      var o = rec(kind, pick.value), last = daysOf(kind).pop(); f.value = o && o.v.f != null ? (c.many ? String(o.v.f) : full(o.v.f)) : ''; each.forEach(function (x) { var n = o && o.v.b && o.v.b[x.key]; x.box.value = n != null ? String(n) : ''; }); p.value = o && o.v.p != null ? full(o.v.p) : ''; del.style.display = o ? '' : 'none'; err.textContent = '';
      if (s) s.value = o ? o.v.s || '' : last ? rec(kind, last).v.s || '' : '';
    }
    function store(now, text) { var m = pick.value, o = rec(kind, m); send.disabled = del.disabled = true; P.done(P.write(P.board.apply('tube', kind + '-' + m, o && o.v, now, false, false, P.mail)), tell(m) + text).then(function (ok) { send.disabled = del.disabled = false; if (ok) P.$('modal').close(); }); }
    function wipe() { P.ask(tell(pick.value) + ' ' + c.what + (kind === 'tv' ? '을' : '를') + ' 지울까요?', '이 ' + unit + '에 적은 값이 모두 지워집니다.', '지우기', true).then(function (yes) { if (yes) store(null, ' 수치를 지웠습니다.'); }); }
    function save(e) {
      e.preventDefault(); var a = f.value.replace(/[,%\s]/g, ''), b = p.value.replace(/[,\s]/g, ''), v = {}, off = ''; each.forEach(function (x) { var n = x.box.value.replace(/[,%\s]/g, ''); if (!n) return; if (!c.like.test(n)) off = off || x.name + ' ' + c.bad; else (v.b = v.b || {})[x.key] = Number(n); }); if (off) { err.textContent = off; return; }
      if (!a && !v.b) { err.textContent = c.what + (kind === 'tv' ? '을' : '를') + ' 적어 주세요.'; return; }
      if (a && !c.like.test(a)) { err.textContent = c.bad; return; } if (b && !/^\d{1,10}$/.test(b)) { err.textContent = MONTH.web.bad; return; } if (a) v.f = Number(a); if (b) v.p = Number(b);
      if (s) { v.s = s.value.trim(); if (!v.s) { err.textContent = '자료 이름과 기준을 적어 주세요. 기준이 다른 값끼리 견주지 않으려면 필요합니다.'; return; } }
      var no = c.check && c.check(v), odd = c.odd && c.odd(v); if (no) { err.textContent = no; return; }
      (odd ? P.ask('숫자가 맞나요?', odd, '맞습니다') : Promise.resolve(true)).then(function (yes) { if (yes) store(v, ' 수치를 저장했습니다.'); });
    }
    fill(); P.board.modal(c.title, h('form.g-form', {onsubmit: save, noValidate: true}, h('p.g-small', null, c.hint), h('label.g-lab', null, h('span', null, unit), pick), h('div.g-fields.t-visit', null, each.map(function (x) { return h('label.one', null, h('span', null, x.name + ' (%)'), x.box); }), h('label.one', null, h('span', null, c.f), f), h('label.one', null, h('span', null, c.p), p), s && h('label.wide', null, h('span', null, c.s), s)), err,
      h('div.g-foot', null, del, h('button.w-btn', {type: 'button', onclick: function () { P.$('modal').close(); }}, '취소'), send)), {sub: c.week ? '끝난 주만 적습니다. 한 주에 하나만 남습니다.' : '끝난 달만 적습니다. 한 달에 하나만 남습니다.'});
  }
  /* IPTV·케이블: 정부가 반기마다 발표하는 가입자 수. 발표가 나오면 tv.json을 고친다 */
  function cable() {
    if (!TV) return ''; var H = TV.halves, a = H[0], b = H[1], use = TV.rows.filter(function (x) { return !x.part; }), cut = TV.rows.filter(function (x) { return x.part; });
    function add(l, i) { return sum(l, function (x) { return x.now[i]; }); }
    function kind(k) { return use.filter(function (x) { return x.kind === k; }); }
    function sub(l) { return b ? b.name + '보다 ' + more(add(l, 0) - add(l, 1)) : ''; }
    return tvBox = h('div.mp-panel.g-gap.t-tv', null, h('h3', null, 'IPTV·케이블 방송'), h('p.g-small', null, 'CGN 채널이 나오는 방송사의 가입자 수로, CGN을 실제로 본 사람 수가 아닙니다. 방송미디어통신위원회 ' + a.name + ' 자료(' + a.told + ' 발표, 6개월 평균)이며 반기마다 새로 나옵니다.'),
      h('div.g-tiles', null, tile('CGN이 나오는 ' + use.length + '곳 가입자', big(add(use, 0)) + '명', sub(use)), tile('IPTV ' + kind('IPTV').length + '곳', big(add(kind('IPTV'), 0)) + '명', sub(kind('IPTV'))), tile('케이블 ' + kind('케이블').length + '곳', big(add(kind('케이블'), 0)) + '명', sub(kind('케이블'))), tile('전체 유료방송 가운데', (add(use, 0) / a.all * 100).toFixed(1) + '%', '전체 가입자 ' + big(a.all) + '명')),
      h('div.scroll.g-gap', {tabIndex: 0, role: 'region', 'aria-label': 'IPTV·케이블 가입자 표'}, h('table.t-table.t-short', null, h('thead', null, h('tr', null, ['방송사', 'CGN 번호', '가입자', '앞 반기보다', '전체 가운데'].map(function (t) { return h('th', {scope: 'col'}, t); }))),
        h('tbody', null, TV.rows.map(function (x) { return h('tr', null, h('th', {scope: 'row'}, x.name, h('span.g-small.t-kind', null, x.kind + (x.part ? ' · CGN은 ' + x.part + '만' : ''))), h('td', null, x.no), h('td', null, full(x.now[0])), h('td', null, x.now[1] != null ? more(x.now[0] - x.now[1]) : '-'), h('td', null, (x.now[0] / a.all * 100).toFixed(1) + '%')); })))),
      h('p.g-small', null, (cut.length ? cut.map(function (x) { return x.name; }).join(', ') + '은 일부 지역에서만 CGN이 나와 합계에서 뺐습니다. ' : '') + '한 집이 여러 대를 쓰면 여러 번 세고, 요금제에 따라 CGN이 빠져 있을 수 있습니다. 출처: ', a.src.concat(b ? b.src : []).map(function (s, i) { return [i ? ', ' : '', out(s[1], s[0])]; })), weekly(), rating());
  }
  // 시청률은 공개되지 않아 담당자가 받은 자료를 달마다 방송사별로 적는다
  // 콘텐츠플랫폼기획실 주간보고의 IPTV 시청률. 값의 차례는 도구의 TV와 같다: CGN, CBS, CTS, C채널, GOODTV
  function weekly() {
    if (!D || !D.rating || !D.rating.log.length) return ''; var o = D.rating, l = o.log.slice().reverse(), a = l[0], b = l[1], t = o.top;
    function place(v) { return v.filter(function (x) { return x > v[0]; }).length + 1; }
    function step(x, y) { var d = x - y; return (d > 0 ? '+' : d < 0 ? '-' : '') + Math.abs(d).toFixed(5); }
    return [h('h4', null, '주간 시청률 (IPTV, 기독교 방송 5곳)'), h('p.g-small', null, '회사가 받은 IPTV 시청률로, KT·SK·LG를 나누지 않은 값입니다. 보고서에 단위가 적혀 있지 않아 숫자를 그대로 옮겼습니다.'),
      h('div.g-tiles', null, tile('CGN 주간 시청률', a[2][0].toFixed(5), a[1] + (b ? ' · 앞 보고보다 ' + step(a[2][0], b[2][0]) : '')), tile('주간 순위', place(a[2]) + '위', '5곳 가운데 · ' + a[0] + ' 보고'), a[3] && tile('CGN 누적 시청률', a[3][0].toFixed(5), '누적 순위 ' + place(a[3]) + '위')),
      sheet('주간 시청률 표', '.t-few.t-week', ['보고일', '기간', 'CGN', '순위', 'CBS', 'CTS', 'C채널', 'GOODTV', 'CGN 누적'], l.map(function (x, i) { return [x[0], x[1] + (l[i + 1] && l[i + 1][1] === x[1] ? ' *' : ''), h('b', null, x[2][0].toFixed(5)), place(x[2]) + '위'].concat(x[2].slice(1).map(function (v) { return v.toFixed(5); }), x[3] ? x[3][0].toFixed(5) : '-'); })),
      l.some(function (x, i) { return l[i + 1] && l[i + 1][1] === x[1]; }) && h('p.g-small', null, '* 보고서에 앞 주와 같은 기간으로 적혀 있습니다. 숫자는 앞 주와 다릅니다.'),
      t && [h('h4', null, '많이 본 프로그램 (' + t.span + ')'), sheet('많이 본 프로그램 표', '.t-few', ['프로그램', '방송', '시청률'], t.rows.map(function (x) { return [x[0], x[1], x[2].toFixed(5)]; }))], h('p.g-small', null, '출처: ' + o.src)];
  }
  function rating() {
    var can = P.can('tube', 'edit'), ms = daysOf('tv').reverse(), cols = TV.rows.concat({key: '', short: '전체'});
    function get(m, k) { var v = rec('tv', m).v; return k ? (v.b || {})[k] : v.f; }
    // 같은 방송사의 바로 앞 기록과 견준다
    function step(m, k) { var a = get(m, k), n = ms.slice(ms.indexOf(m) + 1).filter(function (x) { return get(x, k) != null; })[0]; if (!n) return ''; if (rec('tv', m).v.s !== rec('tv', n).v.s) return '자료가 다름'; var x = Number((a - get(n, k)).toFixed(4)); return (x > 0 ? '+' : '') + x + '%p'; }
    return [h('h4', null, '방송사별 시청률'), h('p.g-small', null, '시청률은 공개되지 않아 담당자가 받은 자료를 달마다 적습니다. 작은 글자는 같은 방송사의 바로 앞 기록과 견준 값입니다.'), can && h('p', null, h('button.w-btn.on', {type: 'button', 'aria-haspopup': 'dialog', disabled: !N, onclick: function () { visit('tv'); }}, '시청률 적기')),
      ms.length ? h('div.scroll', {tabIndex: 0, role: 'region', 'aria-label': '방송사별 시청률 기록 표'}, h('table.t-table.t-rate', null, h('thead', null, h('tr', null, ['달'].concat(cols.map(function (c) { return c.short; }), '시청자 수', '자료', can ? '고치기' : []).map(function (t) { return h('th', {scope: 'col'}, t); }))),
        h('tbody', null, ms.slice(0, 13).map(function (m) { var o = rec('tv', m).v; return h('tr', null, h('th', {scope: 'row'}, mon(m)), cols.map(function (c) { var x = get(m, c.key); return h('td', null, x != null ? [x + '%', h('span.g-small.t-kind', null, step(m, c.key))] : '-'); }), h('td', null, o.p != null ? full(o.p) : '-'), h('td.t-src', null, o.s || '-'), can && h('td', null, h('button.g-chip', {type: 'button', 'aria-haspopup': 'dialog', 'aria-label': mon(m) + ' 시청률 고치기', onclick: function () { visit('tv', m); }}, '고치기'))); }))))
        : h('p', null, N ? '아직 적은 시청률이 없습니다.' : '기록을 불러오는 중입니다.')];
  }
  /* 위성방송: 안테나로 바로 받아 보는 무료 방송이라 시청자를 셀 수 없다. 지금 위성이 바뀌면 tv.json의 sat을 고친다. 이력과 드림온플러스, 드림온브릿지는 내부 자료라 views/tube에만 두고, 권한이 있는 사람만 읽는다 */
  function sheet(name, cls, head, rows) { return h('div.scroll.g-gap', {tabIndex: 0, role: 'region', 'aria-label': name}, h('table.t-table' + cls, null, h('thead', null, h('tr', null, head.map(function (t) { return h('th', {scope: 'col'}, t); }))), h('tbody', null, rows.map(function (r) { return h('tr', null, r.map(function (x, i) { return h(i ? 'td' : 'th', i ? null : {scope: 'row'}, x); })); })))); }
  function pairs(l) { return h('dl.t-pairs', null, l.map(function (x) { return h('div', null, h('dt', null, x[0]), h('dd', null, x[1])); })); }
  function sat() {
    if (!TV || !TV.sat) return ''; var S = TV.sat, on = S.rows.filter(function (x) { return x.on; }), off = S.rows.filter(function (x) { return !x.on; }), k = S.sky, d = k.now[0] - k.now[1];
    return satBox = h('div.mp-panel.g-gap.t-sat', null, h('h3', null, '위성방송'), h('p.g-small', null, '안테나와 수신기만 있으면 가입하지 않고 보는 무료 방송이라 가입자 수가 없습니다. 시청자 수도 공개된 자료에서 찾지 못했습니다. ' + S.told + '에 확인한 내용입니다.'),
      sheet('위성방송 표', '.t-sky', ['위성', '상태', '채널', '볼 수 있는 곳'], on.concat(D ? [] : off).map(function (x) { return [x.name, x.on ? '방송 중' : x.end + ' 종료', x.what, (x.on ? '' : '종료 전: ') + x.area]; })),
      h('p.g-small', null, '출처: ', S.src.map(function (s, i) { return [i ? ', ' : '', out(s[1], s[0])]; })),
      D && [h('h4', null, '지금 쓰는 위성'), pairs(D.now), h('h4', null, '종료한 위성'), sheet('종료한 위성 표', '.t-sky.t-ended', ['위성', '권역', '시작', '종료', '참고'], D.end), h('h4', null, '위성 이력'), pairs(D.years), h('p.g-small', null, '출처: ' + D.src)],
      h('h4', null, '참고: KT스카이라이프'), h('p.g-small', null, '국내 유료 위성방송입니다. ' + TV.halves[0].name + ' 가입자는 ' + full(k.now[0]) + '명(' + TV.halves[1].name + '보다 ' + (d > 0 ? '+' : '') + full(d) + ')입니다. ', out(k.src[1], k.src[0]), '에서 CGN을 찾지 못해 CGN이 나오는 곳에 넣지 않았습니다.'));
  }
  function dream() {
    if (!D) return dreamBox = h('div.t-dream.hide'); var o = D.dream, s = o.stock, known = o.log.filter(function (x) { return x[1] !== null; }), z = known[known.length - 1], a = o.area.rows, all = sum(a, function (x) { return x[1]; });
    return dreamBox = h('div.mp-panel.g-gap.t-sat.t-dream', null, h('h3', null, '드림온플러스'), h('p.g-small', null, o.what),
      h('div.g-tiles', null, tile('배포 누계', full(z[1]) + '대', z[0] + ' 보고' + (z === o.log[o.log.length - 1] ? '' : '. 그 뒤 누계는 보고서에 없음')), tile('재고', full(s.all) + '대', s.day + ' · 본사 ' + s.hq + ' · 지사 ' + s.br)),
      h('h4', null, '배포와 재고'), sheet('드림온플러스 배포와 재고 표', '.t-few', ['보고일', '배포 누계', '재고'], o.log.slice().reverse().map(function (x) { return [x[0], x[1] === null ? '-' : full(x[1]) + '대', full(x[2]) + '대']; })),
      h('h4', null, '지역별 배포 (' + o.area.day + ')'), sheet('드림온플러스 지역별 배포 표', '.t-few', ['받은 곳', '대수'], a.map(function (x) { return [x[0], full(x[1]) + '대']; }).concat([['합계', full(all) + '대']])), h('p.g-small', null, '수신기 교체 비용을 셈하려고 정리한 수라 배포 누계보다 적습니다.'),
      h('h4', null, '지나온 일'), pairs(o.years), h('p.g-small', null, '출처: ' + o.src));
  }
  // 드림온브릿지는 선교지 보안 때문에 이름과 나라를 넣지 않고 합계만 둔다
  function bridge() {
    if (!D || !D.bridge) return bridgeBox = h('div.t-bridge.hide'); var o = D.bridge, z = o.log[o.log.length - 1];
    return bridgeBox = h('div.mp-panel.g-gap.t-sat.t-bridge', null, h('h3', null, '드림온브릿지'), h('p.g-small', null, o.what + ' ', out(o.url, '홈페이지')),
      h('div.g-tiles', null, tile('신청', z[1] + '명', z[0] + ' 보고 · 신규 신청 ' + z[2] + '명 포함'), tile('설치 진행 중', z[3] + '명', '장비 구매나 개통을 기다리는 중'), tile('설치 완료', z[4] + '명', '설치를 마친 선교사')),
      h('h4', null, '신청과 설치 현황'), sheet('드림온브릿지 신청과 설치 현황 표', '.t-few', ['보고일', '전체', '신규', '진행', '완료'], o.log.slice().reverse().map(function (x) { return x.map(function (v, i) { return i ? v + '명' : v; }); })), h('p.g-small', null, '선교지 보안을 위해 이름과 나라는 넣지 않고 합계만 둡니다.'),
      h('h4', null, '지원 방법'), pairs(o.how), h('h4', null, '지나온 일'), pairs(o.years), h('p.g-small', null, '출처: ' + o.src));
  }
  function notes() {
    return h('details.mp-panel.g-gap', null, h('summary', null, '숫자를 읽는 법'), h('ul', null, ['유튜브는 구독자 수를 앞의 세 자리까지만 공개합니다. 101만 명 채널은 1만 명이 늘어야 숫자가 바뀝니다.', '구독자 합계는 채널마다 더한 값이라 실제 사람 수보다 많습니다. 실제 시청자 수, 연령, 나라, 시청 시간은 채널 관리자만 유튜브 스튜디오에서 볼 수 있습니다.', '쉬는 중은 ' + FRESH + '일 넘게 새 영상이 없는 채널입니다. 최근 영상 평균은 올린 지 하루가 지나고 ' + FRESH + '일이 안 된 영상으로 셉니다.', '수치는 하루에 여러 번 저절로 모으며, 날짜별 값은 그날 마지막에 모은 값입니다.'].map(function (t) { return h('li', null, t); })));
  }
  function outside() {
    return h('div.mp-panel.g-gap.t-outside', null, h('h3', null, '유튜브 밖에서 보는 곳'), h('p.g-small', null, '이 통로들은 시청자 수가 공개되지 않아 안내와 바로가기만 둡니다.'), h('div.t-out', null, OUT.map(function (g) { return h('section', null, h('h4', null, g[0]), h('dl', null, g[1].map(function (x) { return h('div', null, h('dt', null, x[0]), h('dd', null, x[2] ? out(x[2], x[1]) : x[1])); }))); })));
  }
})(window.P);
