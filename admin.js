// 관리(마스터만): 사람과 권한, 팀, 게시판과 칸, 업무 종류, 자료
(function (P) {
  var h = P.h, A = P.admin = {}, tab = 'people', users = {}, pickBoard = '', pickMan = '', byBoard = false, seeBoard = '';
  var TABS = {people: '사람과 권한', teams: '팀', boards: '게시판', data: '자료'};
  // 구조를 바꾸면 접속 중인 다른 화면에 새로고침 안내가 뜬다
  function save(map, text) { map['meta/defAt'] = P.defAt = Date.now(); return P.done(P.write(map), text); }
  function field(v, label, fn, o) { return h('input.w-in', Object.assign({value: v == null ? '' : v, 'aria-label': label, maxLength: 60, onchange: function () { fn(this.value.trim(), this); }}, o)); }
  function select(v, label, opts, fn) { var s = h('select.w-in', {'aria-label': label, onchange: function () { fn(this.value); }}, Object.keys(opts).map(function (k) { return h('option', {value: k}, opts[k]); })); s.value = v || ''; return s; }
  // 권한 네 단계를 늘 같은 자리에 둔다. 보기만 하는 게시판은 앞의 둘만 고른다
  function levels(label, kind, now, fn) {
    return h('div.g-lv', {role: 'group', 'aria-label': label}, (kind === 'items' ? ['none', 'view', 'propose', 'edit'] : ['none', 'view']).map(function (v) { return h('button.w-btn' + (v === now ? '.on' : '') + (v === 'none' ? '.no' : ''), {type: 'button', 'aria-pressed': String(v === now), onclick: function () { if (v !== now) fn(v); }}, P.LEVELS[v]); }), kind !== 'items' && h('span.g-small', null, '보기만 하는 게시판'));
  }
  function teamOpts() { var o = {'': '팀 없음'}; P.sorted(P.teams).forEach(function (t) { if (!P.teams[t].off) o[t] = P.teams[t].name; }); return o; }

  A.start = function () { P.listen('users', function (u) { users = u || {}; P.people = {}; Object.keys(users).forEach(function (k) { P.people[k] = users[k].name || users[k].email; }); A.draw(); }); };
  A.draw = function () {
    var box = P.$('adminbox'); if (!box) return;
    box.replaceChildren(h('h2', null, '관리'), h('div.g-tools', null, h('div.g-seg', {role: 'group', 'aria-label': '관리 메뉴'}, Object.keys(TABS).map(function (k) { return h('button.w-btn' + (k === tab ? '.on' : ''), {type: 'button', 'aria-pressed': String(k === tab), onclick: function () { tab = k; A.draw(); }}, TABS[k]); }))), {people: people, teams: teams, boards: boards, data: data}[tab]());
  };

  /* 사람과 권한 */
  function people() {
    var mail = h('input.w-in', {type: 'email', required: true, placeholder: '이메일(@cgnmail.net)', 'aria-label': '이메일'}), name = h('input.w-in', {required: true, maxLength: 30, placeholder: '이름', 'aria-label': '이름'}), team = select('', '팀', teamOpts(), function () {});
    var ids = P.sorted(P.boards).filter(function (b) { return !P.boards[b].off; }), list = Object.keys(users).sort(function (a, b) { return (users[a].team || '~').localeCompare(users[b].team || '~') || (users[a].name || a).localeCompare(users[b].name || b, 'ko'); });
    var form = h('form.g-tools', {onsubmit: function (e) {
      e.preventDefault(); var m = P.lower(mail.value), k = P.keyOf(m);
      if (!/^[a-z0-9._+-]+@cgnmail\.net$/.test(m)) return P.say('@cgnmail.net 회사 계정만 등록할 수 있습니다.', true);
      if (m === P.mail) return P.say('마스터 계정은 등록하지 않아도 모든 게시판을 봅니다.', true);
      if (users[k]) return P.say('이미 등록된 계정입니다.', true);
      var perms = {}; ids.forEach(function (b) { var d = P.boards[b].base; if (d && d !== 'none') perms[b] = d; });
      var map = {}; map['users/' + k] = {email: m, name: name.value.trim(), team: team.value, perms: perms, addedAt: Date.now()}; if (team.value) map['teams/' + team.value + '/members/' + k] = name.value.trim();
      pickMan = k; byBoard = false;
      P.done(P.write(map), name.value.trim() + ' 계정을 기본 권한으로 등록했습니다.');
    }}, mail, name, team, h('button.w-btn.on', null, '등록'));
    if (ids.indexOf(seeBoard) < 0) seeBoard = ids[0];
    return h('div', null, h('p.g-small', null, '바꾸면 바로 저장되고, 접속 중인 화면에도 곧바로 적용됩니다. 등록한 사람은 자기 업무일지를 쓸 수 있습니다. 팀장은 자기 팀의 업무일지와 팀 현황을 봅니다. ‘화면 보기’를 누르면 그 사람에게 보이는 화면을 미리 볼 수 있습니다.'), form,
      !list.length ? h('p', null, '아직 등록한 사람이 없습니다.') : [h('div.g-seg', {role: 'group', 'aria-label': '보는 방법'}, [['사람별로 보기', false], ['게시판별로 보기', true]].map(function (x) { return h('button.w-btn' + (byBoard === x[1] ? '.on' : ''), {type: 'button', 'aria-pressed': String(byBoard === x[1]), onclick: function () { byBoard = x[1]; A.draw(); }}, x[0]); })), byBoard ? board() : men()]);
    function level(k, b) { return levels(users[k].name + ' ' + P.boards[b].name + ' 권한', P.boards[b].kind, (users[k].perms || {})[b] || 'none', function (v) { P.done(P.ref('users/' + k + '/perms/' + b).set(v === 'none' ? null : v), users[k].name + ': ' + P.boards[b].name + ' ' + P.LEVELS[v]); }); }
    function men() { return h('div', null, h('div.g-bhead.g-mhead', {'aria-hidden': 'true'}, ['이름', '팀', '팀장', '권한 요약', '권한', '미리 보기', '삭제'].map(function (t) { return h('span', null, t); })), h('ul.g-edit.g-boards.g-men', null, list.map(row))); }
    // 한 게시판을 누가 보고 고치는지 견준다
    function board() {
      return h('div', null, h('label.g-lab.g-pick', null, '게시판', select(seeBoard, '게시판 고르기', ids.reduce(function (o, b) { o[b] = P.boards[b].name; return o; }, {}), function (v) { seeBoard = v; A.draw(); })),
        h('ul.g-edit.g-boards.g-perms.g-alone', null, list.map(function (k) { return h('li', null, h('span', null, h('b', null, users[k].name), h('small', null, P.teamName(users[k].team) || '팀 없음')), level(k, seeBoard)); })));
    }
    function row(k) {
      var u = users[k], lead = !!u.team && ((P.teams[u.team] || {}).leads || {})[k] === true, open = pickMan === k, n = {};
      ids.forEach(function (b) { var v = (u.perms || {})[b] || 'none'; n[v] = (n[v] || 0) + 1; });
      return h('li', null, h('span.g-who', null, h('b', null, u.name), h('small', null, u.email)),
        select(u.team, u.name + ' 팀', teamOpts(), function (t) { var m = {}; m['users/' + k + '/team'] = t; if (u.team) { m['teams/' + u.team + '/members/' + k] = null; m['teams/' + u.team + '/leads/' + k] = null; } if (t) m['teams/' + t + '/members/' + k] = u.name; P.done(P.write(m), u.name + ': 팀을 바꾸었습니다.'); }),
        h('label.chk', null, h('input', {type: 'checkbox', checked: lead, disabled: !u.team, 'aria-label': u.name + ' 팀장', onchange: function () { P.done(P.ref('teams/' + u.team + '/leads/' + k).set(this.checked ? true : null), u.name + (this.checked ? ': 팀장으로 정했습니다.' : ': 팀장에서 뺐습니다.')); }}), h('span', null, '팀장')),
        h('span.g-sum', null, ['edit', 'propose', 'view', 'none'].filter(function (v) { return n[v]; }).map(function (v) { return h('span.is-' + v, null, P.LEVELS[v] + ' ' + n[v]); })),
        h('button.w-btn' + (open ? '.on' : ''), {type: 'button', 'aria-label': u.name + ' 권한 고치기', 'aria-expanded': String(open), onclick: function () { pickMan = open ? '' : k; A.draw(); }}, '권한 고치기'),
        h('button.w-btn', {type: 'button', 'aria-label': u.name + ' 화면 미리 보기', onclick: function () { sessionStorage.setItem('cgn-platform-peek', k); history.replaceState(null, '', location.pathname + location.search); location.reload(); }}, '화면 보기'),
        h('button.w-btn', {type: 'button', 'aria-label': u.name + ' 삭제', onclick: function () { if (!confirm(u.name + ' 계정을 명단에서 삭제할까요? 더는 들어올 수 없습니다. 적어 둔 업무일지는 남습니다.')) return; var m = {}; m['users/' + k] = null; if (u.team) { m['teams/' + u.team + '/members/' + k] = null; m['teams/' + u.team + '/leads/' + k] = null; } P.done(P.write(m), '삭제했습니다.'); }}, '삭제'),
        open && h('div.g-fieldbox', null, h('ul.g-edit.g-perms', null, ids.map(function (b) { return h('li', null, h('b', null, P.boards[b].name), level(k, b)); }))));
    }
  }

  /* 팀 */
  function teams() {
    var name = h('input.w-in', {required: true, maxLength: 20, placeholder: '새 팀 이름', 'aria-label': '새 팀 이름'});
    return h('div', null, h('p.g-small', null, '이름을 바꾸거나 팀을 더해도 지난 기록은 그대로 이어집니다. 쓰지 않는 팀은 지우지 않고 보관하며, 팀원과 항목을 먼저 다른 팀으로 옮겨야 합니다. 업무일지의 ‘관련 팀’은 적을 때의 이름으로 남습니다.'),
      h('form.g-tools', {onsubmit: function (e) { e.preventDefault(); var n = Object.keys(P.teams).length + 1; set('t' + Date.now().toString(36), {name: name.value.trim(), order: n, desc: ''}, '팀을 더했습니다.'); }}, name, h('button.w-btn.on', null, '팀 추가')),
      h('ul.g-edit', null, P.sorted(P.teams).map(function (t, i, l) {
        var d = P.teams[t], n = Object.keys(d.members || {}).length, used = n || P.live.some(function (b) { var F = P.boards[b].fields || {}; return P.list(b).some(function (r) { return Object.keys(F).some(function (f) { return F[f].type === 'team' && r[f] === t; }); }); });
        return h('li' + (d.off ? '.off' : ''), null, field(d.name, d.name + ' 이름', function (v) { if (v) put(t, 'name', v); }, {maxLength: 20}), field(d.desc, d.name + ' 소개', function (v) { put(t, 'desc', v); }, {placeholder: '맡은 일 소개', maxLength: 100}), h('span.g-small', null, n + '명'),
          h('button.w-btn', {type: 'button', disabled: !i, 'aria-label': d.name + ' 위로', onclick: function () { swap('teams/', l, i); }}, '↑'), h('button.w-btn', {type: 'button', disabled: !d.off && !!used, title: used ? '팀원과 항목을 먼저 옮겨 주세요.' : null, onclick: function () { put(t, 'off', d.off ? null : true); }}, d.off ? '다시 쓰기' : '보관'));
      })));
    function set(t, v, text) { var m = {}; m['teams/' + t] = v; save(m, text); }
    function put(t, k, v) { var m = {}; m['teams/' + t + '/' + k] = v; save(m, '저장했습니다.'); }
  }
  // 바로 위와 순서를 바꾼다. 번호가 겹치지 않게 모두 다시 매긴다
  function swap(path, l, i, tail) { l = l.slice(); l.splice(i - 1, 0, l.splice(i, 1)[0]); var m = {}; l.forEach(function (k, n) { m[path + k + '/order'] = n + 1; }); save(m, '순서를 바꾸었습니다.'); }

  /* 게시판과 칸 */
  function boards() {
    var name = h('input.w-in', {required: true, maxLength: 20, placeholder: '새 게시판 이름', 'aria-label': '새 게시판 이름'});
    return h('div', null, h('p.g-small', null, '게시판과 칸을 여기에서 늘리고 바꿉니다. 칸을 숨겨도 적어 둔 내용은 남습니다. 새 게시판은 권한을 준 사람에게만 보입니다. 아래 기본 권한은 앞으로 등록하는 사람에게 처음 주는 권한이며, 이미 등록한 사람의 권한은 ‘사람과 권한’에서 바꿉니다.'),
      h('form.g-tools', {onsubmit: function (e) {
        e.preventDefault(); var id = 'b' + Date.now().toString(36), m = {}, nm = name.value.trim(); if (P.sorted(P.boards).some(function (b) { return P.boards[b].name === nm; })) return P.say('같은 이름의 게시판이 있습니다.', true);
        m['boards/' + id] = {name: nm, kind: 'items', order: Object.keys(P.boards).length + 1, base: 'none', title: 'title', fields: {title: {label: '제목', type: 'text', order: 1, need: true}, note: {label: '내용', type: 'long', order: 2}}}; pickBoard = id; save(m, '게시판을 만들었습니다. 칸을 더한 뒤 사람과 권한에서 볼 사람을 정해 주세요.');
      }}, name, h('button.w-btn.on', null, '게시판 추가')),
      h('div.g-bhead', {'aria-hidden': 'true'}, ['순서', '게시판 이름', '새로 등록한 사람의 기본 권한', '칸', '보관'].map(function (t) { return h('span', null, t); })),
      h('ul.g-edit.g-boards', null, P.sorted(P.boards).map(function (b, i, l) {
        var d = P.boards[b], now = d.base || 'none';
        return h('li' + (d.off ? '.off' : ''), null, h('button.w-btn', {type: 'button', disabled: !i, 'aria-label': d.name + ' 위로', title: '위로 옮기기', onclick: function () { swap('boards/', l, i); }}, '↑'),
          field(d.name, d.name + ' 이름', function (v) { if (v) put(b, 'name', v); }, {maxLength: 20}),
          levels(d.name + ' 기본 권한', d.kind, now, function (v) { put(b, 'base', v); }),
          d.kind === 'items' ? h('button.w-btn' + (pickBoard === b ? '.on' : ''), {type: 'button', 'aria-label': d.name + ' 칸 고치기', 'aria-expanded': String(pickBoard === b), onclick: function () { pickBoard = pickBoard === b ? '' : b; A.draw(); }}, '칸 고치기') : h('span.g-none'),
          h('button.w-btn', {type: 'button', 'aria-label': d.name + (d.off ? ' 다시 쓰기' : ' 보관'), onclick: function () { put(b, 'off', d.off ? null : true); }}, d.off ? '다시 쓰기' : '보관'), pickBoard === b && fields(b, d));
      })));
    function put(b, k, v) { var m = {}; m['boards/' + b + '/' + k] = v; save(m, '저장했습니다.'); }
  }
  function fields(b, d) {
    var label = h('input.w-in', {required: true, maxLength: 40, placeholder: '새 칸 이름', 'aria-label': '새 칸 이름'}), type = select('text', '새 칸 종류', P.TYPES, function () {}), fixed = P.BOARDS[b] ? P.BOARDS[b].fields : {};
    function put(f, k, v) { var m = {}; m['boards/' + b + '/fields/' + f + '/' + k] = v; save(m, '저장했습니다.'); }
    return h('div.g-fieldbox', null, h('p.g-small', null, P.BOARDS[b] ? '처음부터 있던 칸은 전용 화면이 쓰므로 숨길 수 없습니다. 이름과 고르기 내용은 바꿀 수 있고, 흐리게 보이는 내용은 색과 집계에 쓰여 바꿀 수 없습니다. 새 칸은 목록과 한 건 보기에 나옵니다.' : '칸 종류는 만든 뒤에 바꿀 수 없습니다. 다른 종류가 필요하면 새 칸을 만들고 예전 칸을 숨겨 주세요.'),
      h('ul.g-edit.g-flds', null, P.fieldsOf(d, true).map(function (f, i, l) {
        var x = d.fields[f];
        return h('li' + (x.off ? '.off' : ''), null, field(x.label, x.label + ' 칸 이름', function (v) { if (v) put(f, 'label', v); }, {maxLength: 40}), h('span.g-small', null, P.TYPES[x.type]),
          x.type !== 'select' ? h('span.g-none') : field((x.opts || []).join(', '), x.label + ' 고르기 내용', function (v) { var o = Array.from(new Set(v.split(',').map(function (s) { return s.trim(); }).filter(Boolean))); if (o.length) put(f, 'opts', o); }, {maxLength: 500, placeholder: '쉼표로 나눠 적기', disabled: !!(fixed[f] && fixed[f].lock), title: fixed[f] && fixed[f].lock ? '전용 화면의 색과 집계가 쓰는 값이라 바꿀 수 없습니다.' : null}),
          h('label.chk', null, h('input', {type: 'checkbox', checked: !!x.need, disabled: f === d.title, onchange: function () { put(f, 'need', this.checked || null); }}), h('span', null, '꼭 적기')),
          h('button.w-btn', {type: 'button', disabled: !i, 'aria-label': x.label + ' 위로', onclick: function () { swap('boards/' + b + '/fields/', l, i); }}, '↑'), fixed[f] || f === d.title ? h('span.g-none') : h('button.w-btn', {type: 'button', onclick: function () { put(f, 'off', x.off ? null : true); }}, x.off ? '다시 쓰기' : '숨기기'));
      })), h('form.g-tools', {onsubmit: function (e) { e.preventDefault(); var x = {label: label.value.trim(), type: type.value, order: Object.keys(d.fields).length + 1}, m = {}; if (x.type === 'select') x.opts = ['항목 1']; m['boards/' + b + '/fields/f' + Date.now().toString(36)] = x; save(m, x.type === 'select' ? '칸을 더했습니다. 고를 내용을 적어 주세요.' : '칸을 더했습니다.'); }}, label, type, h('button.w-btn.on', null, '칸 추가')));
  }

  /* 자료 */
  function data() {
    var file = h('input', {type: 'file', accept: '.json', 'aria-label': '플랫폼자료.json 고르기', style: 'max-width:100%', onchange: function () { upload(this); }}), kinds = P.meta.kinds || P.KINDS, box = {};
    return h('div', null, h('div.mp-panel.g-gap', null, h('h3', null, '자료 올리기'), h('p.g-small', null, '‘플랫폼자료.json’을 올리면 보기 게시판(일정, 로드맵, 주간회의 보고서, 연간 누적, 예산, 기본 기획)은 새 자료로 바뀝니다. 한 건씩 고치는 게시판에는 없던 항목만 더하고, 스토리보드는 비어 있는 칸도 채웁니다. 여기에서 적어 둔 내용과 지운 항목은 건드리지 않습니다.'), file),
      h('div.mp-panel.g-gap', null, h('h3', null, '업무일지의 업무 종류'), h('p.g-small', null, '쉼표로 나눠 적습니다. 지운 종류로 적은 지난 기록은 그대로 남습니다.'), Object.keys(P.KINDS).map(function (g) { box[g] = h('input.w-in', {value: (kinds[g] || []).join(', '), 'aria-label': g + ' 종류', maxLength: 500}); return h('label.g-lab', null, g, box[g]); }),
        h('button.w-btn.on', {type: 'button', onclick: function () { var o = {}, all = [], twice = false; Object.keys(box).forEach(function (g) { o[g] = box[g].value.split(',').map(function (s) { return s.trim(); }).filter(Boolean); o[g].forEach(function (k) { if (all.indexOf(k) >= 0) twice = true; all.push(k); }); }); if (twice) return P.say('같은 종류가 두 번 있습니다.', true); if (Object.keys(o).some(function (g) { return !o[g].length; })) return P.say('묶음마다 종류가 하나는 있어야 합니다.', true); P.meta.kinds = o; save({'meta/kinds': o}, '저장했습니다. 새로고침하면 업무일지에 나옵니다.'); }}, '종류 저장')),
      h('div.mp-panel.g-gap', null, h('h3', null, '전체 백업'), h('p.g-small', null, '모든 게시판, 권한, 바뀐 기록, 팀원 업무일지를 파일 하나로 내려받습니다. 개인 기록이 들어 있으니 다른 곳에 올리지 마세요.'), h('button.w-btn', {type: 'button', onclick: function () { P.read('').then(function (v) { var d = new Date(); P.save('경영관리플랫폼_백업_' + d.getFullYear() + P.two(d.getMonth() + 1) + P.two(d.getDate()) + '.json', JSON.stringify({app: 'cgn-platform-backup', schema: P.SCHEMA, at: Date.now(), data: v}), 'application/json'); }).catch(function (e) { P.say(e.message, true); }); }}, '백업 내려받기')));
  }
  function upload(input) {
    var f = input.files[0]; if (!f) return;
    f.text().then(function (t) {
      var o = JSON.parse(t); if (o.app !== 'cgn-platform' || o.schema !== P.SCHEMA || !o.made || !o.views || !o.items) throw new Error('이 버전에 맞는 플랫폼자료.json 파일이 아닙니다.');
      return Promise.all([P.read('items'), P.read('private'), P.read('gone')]).then(function (r) {
        var m = {}, n = 0, filled = 0, now = Date.now();
        Object.keys(o.views).forEach(function (k) { m['views/' + k] = o.views[k]; });
        Object.keys(o.items).forEach(function (b) { Object.keys(o.items[b]).forEach(function (id) { if ([r[0], r[1], r[2]].some(function (x) { return x && x[b] && x[b][id]; })) return; n++; m['items/' + b + '/' + id] = {v: o.items[b][id], at: now, by: P.mail}; }); });
        // 스토리보드는 자동 작업이 빈칸을 채워 오므로, 웹앱에서 비어 있는 칸(날짜는 덜 적힌 뒷부분)만 받는다
        Object.keys(o.items.story || {}).forEach(function (id) {
          var at = r[0] && r[0].story && r[0].story[id] ? 'items' : r[1] && r[1].story && r[1].story[id] ? 'private' : ''; if (!at) return;
          var v = o.items.story[id], was = r[at === 'items' ? 0 : 1].story[id].v, got = Object.keys(v).filter(function (k) { return typeof v[k] === 'string' && v[k] && (!was[k] || (k === 'date' && v[k] !== was[k] && v[k].indexOf(was[k] + '-') === 0)); });
          if (!got.length) return; filled++; got.forEach(function (k) { m[at + '/story/' + id + '/v/' + k] = v[k]; }); m[at + '/story/' + id + '/at'] = now; m[at + '/story/' + id + '/by'] = P.mail;
        });
        m['meta/made'] = o.made; m['meta/updatedAt'] = now;
        if (!confirm(P.stamp(o.made) + ' 기준 자료입니다. 보기 게시판을 이 자료로 바꾸고, 새 항목 ' + n + '건을 더할까요?' + (filled ? ' 스토리보드 ' + filled + '건은 비어 있던 칸을 채웁니다.' : ''))) return;
        return P.write(m).then(function () { location.reload(); });
      });
    }).catch(function (e) { P.say('올리지 못했습니다: ' + e.message, true); }).then(function () { input.value = ''; });
  }
})(window.P);
