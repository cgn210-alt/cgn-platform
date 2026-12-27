// 공통 도구, 자료 읽고 쓰기, 전용 화면을 움직이는 실행기(dash)
(function (P) {
  P.$ = function (id) { return document.getElementById(id); };
  // 요소 만들기: P.h('button.w-btn', {onclick: f}, '저장')
  P.h = function (tag, props) {
    var t = tag.split('.'), e = document.createElement(t[0] || 'div'), kids = [].slice.call(arguments, 2);
    if (t.length > 1) e.className = t.slice(1).join(' ');
    Object.keys(props || {}).forEach(function (k) { if (props[k] == null) return; if (k in e && k !== 'list') e[k] = props[k]; else e.setAttribute(k, props[k]); });
    kids.flat(3).forEach(function (c) { if (c != null && c !== false) e.append(c); }); return e;
  };
  P.lower = function (s) { return String(s || '').trim().toLowerCase(); };
  P.keyOf = function (mail) { return P.lower(mail).split('.').join(','); };
  P.two = function (n) { return String(n).padStart(2, '0'); };
  P.stamp = function (t) { var d = new Date(t); return d.getFullYear() + '.' + P.two(d.getMonth() + 1) + '.' + P.two(d.getDate()) + ' ' + P.two(d.getHours()) + ':' + P.two(d.getMinutes()); };
  P.sorted = function (o) { return Object.keys(o || {}).sort(function (a, b) { return (o[a].order || 999) - (o[b].order || 999) || (a < b ? -1 : 1); }); };
  P.newId = function () { return P.db.ref(P.ROOT + '/x').push().key; };
  P.ref = function (path) {
    var r = P.db.ref(P.ROOT + (path ? '/' + path : '')); if (!P.peek) return r;
    // 팀원 화면 미리 보기에서는 읽기만 한다
    function no() { return Promise.reject(new Error('미리 보기에서는 저장되지 않습니다.')); }
    var o = {set: no, update: no, remove: no}; ['on', 'off', 'once', 'orderByKey', 'orderByChild'].forEach(function (k) { o[k] = function () { return r[k].apply(r, arguments); }; }); return o;
  };
  P.read = function (path) { return P.ref(path).once('value').then(function (s) { return s.val(); }); };
  P.write = function (map) { return P.ref('').update(map); };
  P.off = [];
  P.listen = function (path, fn, bad) { var r = P.ref(path), cb = r.on('value', function (s) { fn(s.val()); }, bad); P.off.push(function () { r.off('value', cb); }); };
  P.say = function (text, bad) { var m = P.$('toast'); m.textContent = text; m.classList.toggle('bad', !!bad); m.classList.remove('hide'); clearTimeout(P.sayT); P.sayT = setTimeout(function () { m.classList.add('hide'); }, bad ? 9000 : 5000); };
  P.done = function (p, text) { return p.then(function () { if (text) P.say(text); return true; }, function (e) { P.say('저장하지 못했습니다: ' + (/permission/i.test(e.code + e.message) ? '권한이 없거나 그 사이 권한이 바뀌었습니다.' : e.message), true); return false; }); };
  // 되묻는 창. 브라우저의 기본 창 대신 앱과 같은 모양으로 띄운다
  P.ask = function (title, text, ok, bad) {
    return new Promise(function (done) {
      function end(yes) { if (d.open) d.close(); d.remove(); done(yes); }
      var d = P.h('dialog.g-ask', {role: 'alertdialog', 'aria-label': title}, P.h('h2', null, title), text && P.h('p', null, text), P.h('div.g-foot', null, P.h('button.w-btn', {type: 'button', onclick: function () { end(false); }}, '취소'), P.h('button.w-btn.on.is-ok' + (bad ? '.is-bad' : ''), {type: 'button', onclick: function () { end(true); }}, ok)));
      d.addEventListener('close', function () { end(false); }); document.body.append(d); d.showModal();
    });
  };
  P.can = function (board, need) {
    var l = P.master ? 'edit' : (P.me && P.me.perms && P.me.perms[board]) || 'none', o = ['none', 'view', 'propose', 'edit']; return o.indexOf(l) >= o.indexOf(need);
  };
  P.teamName = function (id) { return (P.teams[id] && P.teams[id].name) || id || ''; };
  P.srcName = function (b) { var n = P.boards[b].name; return P.NAMES.indexOf(n) < 0 ? n : n + ' 게시판'; };
  P.refName = function (f, v) { var o = (P.items[f.from] || {})[v] || (P.secret[f.from] || {})[v]; return o ? String(o.v[P.boards[f.from].title] || '') : ''; };
  P.show = function (v, f) { return v == null || v === '' ? '' : f.type === 'team' ? P.teamName(v) : f.type === 'check' ? (v ? '예' : '아니요') : f.type === 'photo' ? '사진 있음' : f.type === 'shot' ? '이미지 있음' : f.type === 'ref' ? P.refName(f, v) : f.type === 'number' ? Number(v).toLocaleString('ko-KR') : String(v); };
  P.fieldsOf = function (def, all) { return P.sorted(def.fields).filter(function (k) { return all || !def.fields[k].off; }); };
  P.save = function (name, text, type) { var a = P.h('a', {href: URL.createObjectURL(new Blob([text], {type: type})), download: name}); document.body.append(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); };

  // 게시판의 항목. 공유 항목과 '마스터만' 항목은 저장 위치가 다르고, 마스터에게만 합쳐서 보인다
  P.items = {}; P.secret = {}; P.raw = {};
  P.list = function (board) {
    var pick = function (o, own) { return Object.keys(o || {}).map(function (id) { return Object.assign({}, o[id].v, {id: id, updatedAt: o[id].at, _by: o[id].by, _own: own}); }); };
    return pick(P.items[board], false).concat(pick(P.secret[board], true));
  };
  P.changed = function (board) {
    var hit = Object.keys(P.RICH).filter(function (k) { return P.RICH[k].from === board; });
    hit.forEach(function (k) { P.raw[k] = P.RICH[k].make(P.list(board)); });
    P.run.touch(hit.concat('extra'));
    if (P.board) P.board.refresh(board);
    if (board === 'org' && P.master) P.admin.draw();
    Object.keys(P.pages || {}).forEach(function (k) { if (k === board || (P.boards[board] || {}).host === k) P.pages[k].refresh(); });
  };

  // 클로드 아티팩트의 dash를 대신한다. 그리는 동안 읽은 자료를 기억해, 바뀐 자료를 쓰는 부분만 다시 그린다
  P.run = (function () {
    var calc = {}, draws = [], hooks = [], params = {}, memo = {}, reading = null, queue = null;
    function inputs(id) { return calc[id] ? calc[id].inputs.concat.apply([id], calc[id].inputs.map(inputs)) : [id]; }
    function value(id) {
      if (id in memo) return memo[id];
      if (id === 'calendar' || id === 'holidays') return memo[id] = (P.raw[id] || []).filter(function (r) { return r.date >= params.calStart && r.date < params.calEnd; });
      return memo[id] = calc[id] ? calc[id].fn.apply(null, calc[id].inputs.map(value)) : P.raw[id] || [];
    }
    function each(d) { var was = reading; reading = d.uses; document.querySelectorAll('[data-draw="' + d.name + '"]').forEach(function (e) { d.fn(e); }); reading = was; }
    var dash = {
      colors: ['#f06400', '#1f4e9c', '#c99000', '#16996a', '#2a78d6', '#a3368a', '#6b7d1e', '#8b95a1'],
      data: function (id) { if (reading) inputs(id).forEach(function (k) { reading.add(k); }); return {status: 'ok', data: value(id)}; },
      calc: function (id, o) {
        // 검색 자료에 새 게시판의 항목을 더한다
        calc[id] = id === 'finder' ? {inputs: o.inputs.concat('extra'), fn: function () { return o.fn.apply(null, arguments).concat(P.extraRows()); }} : o;
      },
      loader: function () {}, params: function () { return params; },
      setParams: function (o) { Object.assign(params, o); touch(['calendar', 'holidays'], ['cal-range', 'results']); },
      onData: function (f) { hooks.push(f); setTimeout(f); },
      setLink: function (id) { history.replaceState(null, '', '#/' + id); },
      draw: function (name, fn) { if (fn) { var d = {name: name, fn: fn, uses: new Set()}; draws.push(d); setTimeout(function () { each(d); }); } else draws.forEach(function (d) { if (d.name === name) each(d); }); }
    };
    function touch(ids, names) {
      Object.keys(memo).forEach(function (k) { if (inputs(k).some(function (i) { return ids.indexOf(i) >= 0; })) delete memo[k]; });
      if (!queue) { queue = {ids: new Set(), names: new Set()}; setTimeout(flush); }
      ids.forEach(function (i) { queue.ids.add(i); }); (names || []).forEach(function (n) { queue.names.add(n); });
    }
    function flush() {
      var q = queue; queue = null; hooks.forEach(function (f) { f(); });
      draws.forEach(function (d) { if (q.names.has(d.name) || Array.from(d.uses).some(function (u) { return q.ids.has(u); })) each(d); });
    }
    // 업무일지 화면의 저장만 받아 준다. 게시판 항목은 board.js를 거친다
    var store = {
      doc: function (path) {
        var m = path.match(/^data\/users\/me\/worklog\/(days|state)\/([\w-]+)$/), at = m && 'worklog/' + P.key + '/' + m[1] + '/' + m[2];
        function no() { return Promise.reject(new Error('여기에서는 저장하지 않습니다.')); }
        // 다른 사람의 일지를 보는 동안에는 저장을 막아, 그 기록이 내 일지에 섞이지 않게 한다
        return m && !P.logOf ? {set: function (r) { return P.ref(at).set(r); }, delete: function () { return P.ref(at).remove(); }, update: no} : {set: no, delete: no, update: no};
      },
      collection: function () { return {add: function () { return Promise.reject(new Error('여기에서는 저장하지 않습니다.')); }}; }
    };
    window.dash = dash; window.claude = {use: function (n) { return Promise.resolve(n === 'user' ? {id: function () { return 'me'; }} : n === 'db' ? store : null); }};
    return {touch: touch, apply: function (id, docs) { return calc[id].fn(docs); }};
  })();
})(window.P);
