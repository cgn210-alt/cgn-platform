// 로그인하고, 권한에 맞는 게시판만 읽어 화면을 엮는다
(function (P) {
  var $ = P.$, h = P.h, session = 0, seen = null, PEEK = 'cgn-platform-peek';
  function show(id) { ['setup', 'login', 'denied', 'fail', 'busy', 'app'].forEach(function (s) { $(s).classList.toggle('hide', s !== id); }); }
  function broke(e) { $('why').textContent = (e && e.message) || '연결 상태를 확인해 주세요.'; show('fail'); }
  function denied(e) { return /permission/i.test((e && (e.code + e.message)) || ''); }

  if (/KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line\//i.test(navigator.userAgent)) $('inapp').classList.remove('hide');
  if (!window.FIREBASE_CONFIG || !FIREBASE_CONFIG.apiKey) { show('setup'); return; }
  firebase.initializeApp(FIREBASE_CONFIG); P.db = firebase.database();
  $('signin').onclick = function () {
    var p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({prompt: 'select_account'});
    firebase.auth().signInWithPopup(p).catch(function (e) {
      if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') return firebase.auth().signInWithRedirect(p);
      if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') alert('로그인에 실패했습니다: ' + e.message);
    });
  };
  document.querySelectorAll('.out').forEach(function (b) { b.onclick = function () { sessionStorage.removeItem(PEEK); firebase.auth().signOut(); }; });
  $('peekend').onclick = function () { sessionStorage.removeItem(PEEK); history.replaceState(null, '', '#/admin'); location.reload(); };

  firebase.auth().onAuthStateChanged(function (user) {
    var mine = ++session; P.off.forEach(function (f) { f(); }); P.off = [];
    // 한 번 그린 화면은 새로 시작해 앞사람의 자료가 남지 않게 한다
    if (seen !== null) { location.reload(); return; }
    if (!user) { show('login'); return; }
    P.mail = P.lower(user.email); P.key = P.keyOf(P.mail); P.people = {}; $('who').textContent = P.mail; $('me').textContent = P.mail; show('busy');
    // 마스터 주소는 Firebase에만 있고 마스터 본인만 읽을 수 있다. 다른 사람은 거절된다
    P.read('master').then(function (m) { return P.lower(m) === P.mail; }, function (e) { if (denied(e)) return false; throw e; }).then(function (master) {
      if (mine !== session) return;
      var peek = master && sessionStorage.getItem(PEEK); if (!master) sessionStorage.removeItem(PEEK);
      P.master = master && !peek; if (P.master) { seen = 'master'; open(mine); return; }
      if (peek) { P.peek = true; P.key = peek; P.mail = peek.split(',').join('.'); }
      if (P.mail.slice(-P.DOMAIN.length) !== P.DOMAIN) { show('denied'); return; }
      P.listen('users/' + P.key, function (me) {
        var now = me ? JSON.stringify([me.team || '', P.sorted(me.perms).map(function (k) { return k + me.perms[k]; })]) : null;
        if (seen !== null) { if (seen !== now) location.reload(); return; }
        if (!me) { if (P.peek) { sessionStorage.removeItem(PEEK); location.reload(); return; } show('denied'); return; }
        if (P.peek) { $('peekname').textContent = me.name || P.mail; $('peek').classList.remove('hide'); document.body.classList.add('peeking'); }
        P.me = me; seen = now; open(mine);
      }, function () { if (seen === null) show('denied'); else location.reload(); });
    }).catch(broke);
  });

  function open(mine) {
    (P.master ? seed() : Promise.resolve()).then(function () { return Promise.all([P.read('meta'), P.read('teams'), P.master ? P.read('boards') : Promise.all(Object.keys(P.me.perms || {}).map(function (b) { return P.read('boards/' + b).then(function (d) { return [b, d]; }); })).then(function (l) { var o = {}; l.forEach(function (x) { if (x[1]) o[x[0]] = x[1]; }); return o; })]); }).then(function (r) {
      if (mine !== session) return;
      P.meta = r[0] || {}; P.teams = r[1] || {}; P.boards = r[2] || {}; P.defAt = P.meta.defAt || 0;
      if (P.meta.schema > P.SCHEMA) throw new Error('화면이 예전 버전입니다. Ctrl과 F5를 함께 눌러 새로고침해 주세요.');
      Object.keys(P.teams).forEach(function (t) { Object.assign(P.people, P.teams[t].members || {}); });
      P.live = P.sorted(P.boards).filter(function (b) { return !P.boards[b].off && P.can(b, 'view'); });
      var items = P.live.filter(function (b) { return P.boards[b].kind === 'items'; });
      return Promise.all(P.live.map(function (b) { return P.BOARDS[b] && !P.BOARDS[b].lazy ? P.read('views/' + b) : null; }).concat(items.map(function (b) { return late(b) ? null : P.read('items/' + b); }), P.master ? items.map(function (b) { return late(b) ? null : P.read('private/' + b); }) : [])).then(function (all) {
        if (mine !== session) return; var plan = '';
        P.live.forEach(function (b, i) { if (!all[i]) return; var o = JSON.parse(all[i]); if (b === 'plan') plan = o.html || ''; else Object.keys(o).forEach(function (k) { if (!P.RICH[k]) P.raw[k] = o[k]; }); });
        items.forEach(function (b, i) { P.items[b] = all[P.live.length + i] || {}; if (P.master) P.secret[b] = all[P.live.length + items.length + i] || {}; });
        // 이미지가 든 게시판은 화면을 열거나 승인할 때 읽기 시작한다
        var ears = {}; P.heard = function (b) { return ears[b] === 2; };
        P.hear = function (b) { if (ears[b] || items.indexOf(b) < 0) return; ears[b] = 1; follow('items/' + b, P.items, b, function () { ears[b] = 2; }); if (P.master) follow('private/' + b, P.secret, b, function () {}); };
        show('app'); draw(plan, items);
        // 다른 사람이 고친 것과 승인한 것이 바로 보이도록 계속 듣는다
        items.forEach(function (b) { if (!late(b)) P.hear(b); });
        log(P.key);
        P.listen('requests' + (P.master ? '' : '/' + P.key), P.board.requests);
        P.listen('teams', function (t) { P.teams = t || {}; if (P.master) { Object.keys(P.teams).forEach(function (k) { Object.assign(P.people, P.teams[k].members || {}); }); P.admin.draw(); whose(); } });
        if (P.master) { P.listen('boards', function (b) { if (b) { P.boards = b; P.admin.draw(); } }); P.admin.start(); }
        P.listen('meta/defAt', function (t) { if (t && t !== P.meta.defAt) $('newer').classList.remove('hide'); });
        var made = P.meta.made, last = P.meta.updatedAt; $('asof').textContent = made ? '보기 게시판 자료 기준 ' + P.stamp(made) : P.master ? '아직 올린 자료가 없습니다. 관리 › 자료에서 올려 주세요.' : '아직 올린 자료가 없습니다.'; if (last && window.cgnUpdated) cgnUpdated(last);
      });
    }).catch(broke);
  }
  // 구조가 Firebase에 없으면 기본 구조를 넣는다. 새 버전에서 늘어난 게시판과 칸도 이때 더해지고, 고친 것은 그대로 둔다
  function seed() {
    return Promise.all([P.read('boards'), P.read('teams'), P.read('meta/schema')]).then(function (r) {
      var m = {}, b = r[0] || {}; if (r[2] > P.SCHEMA) return;
      Object.keys(P.BOARDS).forEach(function (k) { if (!b[k]) m['boards/' + k] = P.BOARDS[k]; else Object.keys(P.BOARDS[k].fields || {}).forEach(function (f) { if (!(b[k].fields || {})[f]) m['boards/' + k + '/fields/' + f] = P.BOARDS[k].fields[f]; else if (P.OLDLABEL.indexOf(b[k].fields[f].label) >= 0) m['boards/' + k + '/fields/' + f + '/label'] = P.BOARDS[k].fields[f].label; }); });
      if (!r[1]) m.teams = P.TEAMS; if (r[2] !== P.SCHEMA) m['meta/schema'] = P.SCHEMA;
      return Object.keys(m).length ? P.write(m) : null;
    });
  }
  // 업무일지를 듣는다. 마스터는 구성원을 골라 그 사람의 일지를 읽을 수 있고, 그동안에는 적거나 고칠 수 없다
  var logOff = null;
  function log(key) {
    if (logOff) logOff(); P.logOf = key === P.key ? '' : key; P.raw.worklog = []; P.raw.worknow = []; P.run.touch(['worklog', 'worknow']);
    var r = P.ref('worklog/' + key), v = $('worklog'), cb = r.on('value', function (s) { var w = s.val() || {}; P.raw.worklog = docs(w.days); P.raw.worknow = P.logOf ? [] : docs(w.state); v.classList.toggle('is-empty', !P.raw.worklog.length); P.run.touch(['worklog', 'worknow']); }, function () { if (P.logOf) P.say('업무일지를 불러오지 못했습니다.', true); });
    logOff = function () { r.off('value', cb); }; if (!log.on) { log.on = true; P.off.push(function () { logOff(); }); }
    v.classList.toggle('is-reading', !!P.logOf); v.querySelector('h2').textContent = P.logOf ? (P.people[key] || '구성원') + ' 업무일지' : '업무일지'; v.querySelector('.g-mine').classList.toggle('hide', !!P.logOf); v.querySelector('.g-other').classList.toggle('hide', !P.logOf); whose();
  }
  function whose() {
    var box = $('logwho'); if (!box) return; var got = [], now = P.logOf || P.key;
    function row(name, keys) { got = got.concat(keys); return keys.length > 0 && h('div', null, h('span.g-small', null, name), h('div.g-count', null, keys.map(function (k) { return h('button.g-chip', {type: 'button', 'aria-pressed': String(k === now), onclick: function () { if (k !== (P.logOf || P.key)) log(k); }}, k === P.key ? mine() : P.people[k] || k); }))); }
    function names(o) { return Object.keys(o).filter(function (k) { return k !== P.key; }).sort(function (a, b) { return (P.people[a] || a).localeCompare(P.people[b] || b, 'ko'); }); }
    // 마스터 이름은 조직도 게시판의 경영관리실 실장에서 읽는다. 공개 저장소에는 이름을 적지 않는다
    function mine() { var r = P.list('org').filter(function (x) { return x.room === '경영관리실' && x.role === '실장'; })[0]; return P.people[P.key] || (r && r.name) || '내 일지'; }
    var hq = P.teams.hq || {}; box.replaceChildren.apply(box, [row(hq.name || '총괄', [P.key].concat(names(hq.members || {})))].concat(P.sorted(P.teams).filter(function (t) { return t !== 'hq'; }).map(function (t) { return row(P.teams[t].name, names(P.teams[t].members || {})); }), row('팀 없음', names(P.people).filter(function (k) { return got.indexOf(k) < 0 && !P.sorted(P.teams).some(function (t) { return (P.teams[t].members || {})[k]; }); }))).filter(Boolean));
  }
  function docs(o) { return Object.keys(o || {}).map(function (k) { return Object.assign({}, o[k], {id: k}); }); }
  function late(b) { return !!(P.BOARDS[b] || {}).lazy; }
  // first: 처음 읽었을 때 할 일. 내용이 비었어도 화면에 알린다
  function follow(path, into, b, first) { var was = late(b) ? null : JSON.stringify(into[b]); P.listen(path, function (v) { if (first) first(); v = v || {}; var now = JSON.stringify(v); if (now === was) return; was = now; into[b] = v; P.changed(b); if (b === 'board') tasks(); }, function () {}); }

  // 업무일지의 '관련 과제'는 업무판에서 자기 팀의 끝나지 않은 과제를 고른다
  function tasks() {
    var team = P.master ? '' : P.me.team, l = P.list('board').filter(function (r) { return r.state !== '완료' && (!team || r.team === team); }).map(function (r) { return r.title; }).sort();
    document.querySelectorAll('[data-w="task"]').forEach(function (s) { var v = s.value; s.replaceChildren(h('option', {value: ''}, '없음')); Array.from(new Set(l.concat(v || []))).forEach(function (t) { s.append(h('option', {value: t}, t)); }); s.value = v; });
  }

  function draw(plan, items) {
    var page = document.importNode($('tpl').content, true), root = page.querySelector('.mp'), nav = page.querySelector('.mp-tabs'), views = {}, icons = {};
    if (plan) { var t = document.createElement('template'); t.innerHTML = plan; root.append(t.content); }
    page.querySelectorAll('.mp-view').forEach(function (v) { views[v.id] = v; }); nav.querySelectorAll('.mp-tab').forEach(function (b) { icons[b.dataset.go] = b.querySelector('svg'); });
    // 추가·수정은 board.js가 맡으므로 전용 화면의 입력 칸을 뺀다. 업무일지는 전용 화면의 입력을 그대로 쓴다
    page.querySelectorAll('.mp-view').forEach(function (v) { if (v.id !== 'worklog') v.querySelectorAll('.mp-add,[data-add],[data-dutyadd],.st-new,.mp-unsaved,form').forEach(function (e) { e.remove(); }); });
    page.querySelectorAll('a[href*="calendar.google"]').forEach(function (e) { e.remove(); });
    teams(page); kinds(page);

    var tabs = []; function view(id, node) { views[id] = h('section.mp-view', {id: id, role: 'tabpanel', hidden: true}, node); views[id].setAttribute('aria-labelledby', 'tab-' + id); root.append(views[id]); }
    P.extra = [];
    P.live.forEach(function (b) {
      var d = P.boards[b]; if (d.host && P.live.indexOf(d.host) >= 0) return;
      if (!views[b]) { if (P.BOARDS[b] && d.kind !== 'items' && !P.pages[b]) return; view(b, P.pages[b] ? P.pages[b].make() : [h('h2', null, d.name), P.board.panel(b, true)]); if (d.kind === 'items') P.extra.push(b); }
      tabs.push([b, d.name]);
    });
    items.forEach(function (b) { var d = P.boards[b], v = views[d.host && P.live.indexOf(d.host) >= 0 ? d.host : b]; if (P.extra.indexOf(b) < 0 && v && !(P.BOARDS[b] || {}).own && P.can(b, 'propose')) { var p = P.board.panel(b, false), old = v.querySelectorAll(':scope > .g-panel'); if (old.length) old[old.length - 1].after(p); else v.prepend(p); } });
    tabs.push(['worklog', '업무일지']);
    if (P.team.any()) { view('team', h('div', {id: 'teambox'})); tabs.push(['team', '경영관리실 조직현황']); }
    if (P.master || items.some(function (b) { return P.can(b, 'propose') && !P.can(b, 'edit'); })) { view('req', h('div', {id: 'reqbox'})); tabs.push(['req', P.master ? '승인함' : '내 요청']); }
    if (P.master) { view('admin', h('div', {id: 'adminbox'})); tabs.push(['admin', '관리']); }
    var keep = tabs.map(function (x) { return x[0]; }); Object.keys(views).forEach(function (k) { if (keep.indexOf(k) < 0) views[k].remove(); });
    var first = tabs[0][0]; // 처음 여는 화면은 목록 차례와 상관없이 업무판이다
    function tab(x, sub) {
      var b = h('button.mp-tab' + (sub ? '.n-sub' : ''), {type: 'button', role: 'tab', id: 'tab-' + x[0], 'aria-selected': 'false', 'aria-controls': x[0]}); b.dataset.go = x[0]; var i = icons[x[0]] || ICON[x[0] === 'org' ? 'cgn' : x[0]] || ICON.other; b.append(typeof i === 'string' ? svg(i) : i, h('span', null, x[2] || x[1])); if (x[2]) b.setAttribute('aria-label', x[1]); if (x[0] === 'req') b.append(h('em.hide', {id: 'reqn'})); return b;
    }
    // 왼쪽 목록을 구역으로 나눈다. 구역에 없는 새 게시판은 '그 밖의 게시판'에 모인다
    // 구역 제목을 누르면 접고 편다. 처음에는 모두 접혀 있고, 펴고 접은 것은 이 기기에 기억한다
    var FOLD = 'cgn-platform-fold', shut = {}; try { shut = JSON.parse(localStorage.getItem(FOLD)) || {}; } catch (e) { shut = {}; }
    function isShut(name) { return shut[name] !== false; }
    function fold(sec, name) {
      shut[name] = !isShut(name); sec.classList.toggle('shut', shut[name]); sec.firstChild.setAttribute('aria-expanded', String(!shut[name]));
      try { localStorage.setItem(FOLD, JSON.stringify(shut)); } catch (e) { /* 저장이 막힌 브라우저에서는 기억하지 않는다 */ }
    }
    var put = {}; nav.replaceChildren.apply(nav, NAV.map(function (g) {
      var l = tabs.filter(function (x) { return g.of ? g.of.indexOf(x[0]) >= 0 : !put[x[0]] && !NAV.some(function (o) { return o.of && o.of.indexOf(x[0]) >= 0; }); }); if (!l.length) return null;
      if (g.of) l.sort(function (a, b) { return g.of.indexOf(a[0]) - g.of.indexOf(b[0]); }); l.forEach(function (x) { put[x[0]] = 1; });
      return h('div.n-sec' + (g.tree ? '.n-tree' : '') + (isShut(g.name) ? '.shut' : ''), {role: 'presentation'}, h('button.n-head', {type: 'button', 'aria-expanded': String(!isShut(g.name)), onclick: function () { fold(this.parentElement, g.name); }}, g.tree && svg(ICON.org), h('span', null, g.name), svg('M6 9l6 6 6-6')), h('div.n-list', {role: 'presentation'}, l.map(function (x) { return tab(g.tree && g.tree[x[0]] ? [x[0], g.tree[x[0]] + ' 조직도', g.tree[x[0]]] : x, g.sub && l.some(function (o) { return o[0] === g.sub[x[0]]; })); })));
    }).filter(Boolean));
    var finds = P.finds(); window.XVIEW = {}; P.LATE.forEach(function (x) { if (P.late(x)) finds.push(x[1]); }); window.XSRC = finds.map(P.srcName);
    finds.forEach(function (b) { var v = P.boards[b].host || b; (window.XVIEW[v] = window.XVIEW[v] || []).push(P.srcName(b)); });
    page.querySelector('.g-who').textContent = P.master ? '이 일지는 본인에게만 보입니다.' : '이 일지는 본인과 소속 팀장, 마스터만 볼 수 있습니다.';
    var wl = page.querySelector('#worklog'), lead = page.querySelector('.g-who').parentElement; lead.classList.add('g-mine'); lead.after(h('p.mp-small.g-other.hide', null, '읽기만 할 수 있습니다. 업무를 돕고 나누는 데에만 써 주세요.'));
    if (P.master) wl.querySelector('.mp-headrow').after(h('div.mp-panel.g-whose', {id: 'logwho', role: 'group', 'aria-label': '누구의 일지를 볼지 고르기'}));
    // 남의 기록을 누를 때 수정 화면이 열리지 않게 한다
    wl.addEventListener('click', function (e) { if (P.logOf && e.target.closest('.wl-line button,#log-list .mp-link')) { e.stopPropagation(); e.preventDefault(); } }, true);
    items.forEach(function (b) { Object.keys(P.RICH).forEach(function (k) { if (P.RICH[k].from === b) P.raw[k] = P.RICH[k].make(P.list(b)); }); });
    $('page').replaceChildren(page); tasks();
    document.body.append(h('script', {textContent: $('code').textContent}));
    var on = {team: P.team.draw, admin: P.admin.draw}; Object.keys(P.pages).forEach(function (k) { if (P.pages[k].open) on[k] = P.pages[k].open; }); document.querySelectorAll('.mp-tab').forEach(function (b) { if (on[b.dataset.go]) b.addEventListener('click', on[b.dataset.go]); if (P.master) b.addEventListener('click', function () { if (b.dataset.go !== 'worklog' && P.logOf) log(P.key); else if (b.dataset.go === 'worklog') whose(); }); });
    if (P.master) P.admin.draw(); var want = location.hash.slice(2), all = [].slice.call(document.querySelectorAll('.mp-tab')); (all.filter(function (x) { return x.dataset.go === want; })[0] || all.filter(function (x) { return x.dataset.go === first; })[0]).click();
  }
  var NAV = [{name: '조직도', of: ['org', 'team', 'church'], tree: {org: 'CGN', church: '온누리교회'}, sub: {team: 'org'}}, {name: '업무', of: ['board', 'worklog', 'duty', 'calendar', 'road']}, {name: '보고·예산', of: ['weekly', 'meeting', 'year', 'budget']},
    {name: 'CGN 자료', of: ['tube', 'story', 'award']}, {name: '시설현황', of: ['place', 'facility', 'asset']}, {name: '안내', of: ['phone', 'plan']}, {name: '그 밖의 게시판'}, {name: '관리', of: ['req', 'admin']}];
  // sub: 다른 화면의 아래 가지로 보일 화면. 윗가지를 볼 권한이 없으면 보통 가지로 나온다
  var ICON = {weekly: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h4', place: 'M4 21V6l8-3 8 3v15M2 21h20M9 21v-4h6v4M8 9h2m4 0h2M8 13h2m4 0h2', facility: 'M14.5 6.500a4 4 0 0 1 5-3.800l-2.500 2.500.8 2.200 2.200.8 2.500-2.500a4 4 0 0 1-5.500 4.300L8.500 18.500a2 2 0 0 1-3-3z', asset: 'M3 16v-4l2-5h12l3 5v4zM3 12h17M6 16v2m11-2v2M7 14h1m7 0h1', award: 'M7 4h10v6a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 15v4M8 20h8', tube: 'M3 5h18v14H3zM10 9l5 3-5 3z', cgn: 'M5 21V4h9v17M14 9h5v12M3 21h18M8 8h3M8 12h3M8 16h3', church: 'M12 2v6M9.5 4.5h5M5 21v-8l7-5 7 5v8zM10 21v-5h4v5', org: 'M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4', phone: 'M6 3h4l2 5-2.5 1.5a11 11 0 0 0 5 5L16 12l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2', team: 'M4 19V9m6 10V5m6 14v-7m4 7H2', req: 'M5 12l4 4 10-10M4 20h16', admin: 'M4 7h10m4 0h2M4 17h2m4 0h10M14 5v4M8 15v4', other: 'M5 4h14v16H5zM8 9h8M8 13h8M8 17h5'};
  function svg(d) { var n = 'http://www.w3.org/2000/svg', s = document.createElementNS(n, 'svg'), p = document.createElementNS(n, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); s.append(p); return s; }

  // 팀 이름과 새 팀을 전용 화면에 맞춘다
  function teams(page) {
    var live = P.sorted(P.teams).filter(function (t) { return !P.teams[t].off; }), color = {hq: '#5b6573', hr: '#a3368a', it: '#2a78d6', ops: '#16996a'}, more = ['#c99000', '#6b7d1e', '#f06400', '#1f4e9c']; window.TEAMS = {}; window.TINTS = {};
    P.sorted(P.teams).forEach(function (t, i) { window.TINTS[t] = color[t] || more[i % more.length]; }); live.forEach(function (t) { window.TEAMS[t] = P.teams[t].name; });
    P.sorted(P.teams).forEach(function (t) { if (P.teams[t].off) Object.defineProperty(window.TEAMS, t, {value: P.teams[t].name}); }); // 보관한 팀은 이름만 알아보게 한다
    [['#board', 'data-sec', 'team-'], ['#duty', 'data-sec-duty', 'duty-']].forEach(function (x) {
      var v = page.querySelector(x[0]); if (!v) return; var form =  v.querySelector('[' + x[1] + ']');
      (x[2] === 'duty-' ? live.filter(function (t) { return t !== 'hq'; }).concat(live.indexOf('hq') < 0 ? [] : 'hq') : live).forEach(function (t) {
        var s = v.querySelector('[' + x[1] + '="' + t + '"]'), fresh = !s; if (fresh) { s = form.cloneNode(true); s.id = x[2] + t; s.setAttribute(x[1], t); s.dataset.tint = t; s.querySelector('[data-team]').dataset.team = t; } v.append(s);
        s.querySelector('h2').textContent = P.teams[t].name; if (fresh || P.teams[t].desc) s.querySelector('.mp-teamhead p').textContent = P.teams[t].desc || '';
      });
      v.querySelectorAll('[' + x[1] + ']').forEach(function (s) { if (live.indexOf(s.getAttribute(x[1])) < 0) s.remove(); });
    });
    var seg = page.querySelector('[data-pick=""]').parentElement; // 팀 고르기 단추
    seg.replaceChildren(seg.firstElementChild); live.forEach(function (t) { var b = h('button.mp-btn', {type: 'button', 'aria-pressed': 'false'}, P.teams[t].name); b.dataset.pick = t; seg.append(b); });
    var s = page.querySelector('[data-w="team"]'); s.replaceChildren(h('option', {value: ''}, '없음')); live.concat('전사').forEach(function (t) { s.append(h('option', null, P.teams[t] ? P.teams[t].name : t)); });
  }
  function kinds(page) {
    var k = P.meta.kinds || P.KINDS, s = page.querySelector('[data-w="kind"]'); window.KINDS = {}; s.replaceChildren();
    Object.keys(P.KINDS).forEach(function (g) { var o = h('optgroup', {label: g}); (k[g] || []).forEach(function (n) { window.KINDS[n] = g; o.append(h('option', null, n)); }); s.append(o); });
  }
})(window.P);
