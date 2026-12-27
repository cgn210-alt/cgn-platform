// 게시판 정의만으로 움직이는 기본 화면: 목록, 세기, 추가·수정·삭제, 승인 요청, 승인함
(function (P) {
  var h = P.h, panels = {}, B = P.board = {};

  /* 목록 */
  B.panel = function (id, open) {
    var def = P.boards[id], box = h('div.g-panel'), st = {pick: {}, box: box, open: open, more: false};
    panels[id] = st; draw(id); return box;
  };
  B.refresh = function (id) { if (panels[id]) fill(id); if (B.last) B.requests(B.last); };
  function draw(id) {
    var st = panels[id], def = P.boards[id];
    var head = h('div.g-tools', null,
      P.can(id, 'propose') && h('button.w-btn.on', {type: 'button', onclick: function () { edit(id, null); }}, def.name + ' 추가'),
      st.open ? null : h('button.w-btn', {type: 'button', 'aria-expanded': String(!!st.show), onclick: function () { st.show = !st.show; draw(id); }}, st.show ? def.name + ' 목록 닫기' : def.name + ' 고치기'),
      !P.can(id, 'edit') && P.can(id, 'propose') && h('span.g-small', null, '추가하거나 고치면 마스터가 승인한 뒤 반영됩니다.'));
    st.body = null; if (!st.open && !st.show) { st.box.replaceChildren(head); return; }
    st.body = h('div'); st.box.replaceChildren(head, h('div.g-body', null, st.body)); fill(id);
  }
  function fill(id) {
    var st = panels[id]; if (!st.body) return;
    var def = P.boards[id], F = def.fields || {}, keys = P.fieldsOf(def), rows = P.list(id), picks = keys.filter(function (k) { return F[k].type === 'select' || F[k].type === 'team'; });
    var found = rows.filter(function (r) {
      return picks.every(function (k) { return !st.pick[k] || r[k] === st.pick[k]; });
    });
    // 고르는 칸마다 건수를 세어 보여 준다. 칸을 늘리면 세는 것도 함께 늘어난다
    var counts = picks.map(function (k) {
      var n = {}; rows.forEach(function (r) { var v = r[k] || ''; n[v] = (n[v] || 0) + 1; });
      var list = F[k].type === 'team' ? P.sorted(P.teams) : F[k].opts || [], extra = Object.keys(n).filter(function (v) { return list.indexOf(v) < 0; });
      return h('div.g-count', null, h('span.g-small', null, F[k].label), list.concat(extra).filter(function (v) { return n[v]; }).map(function (v) {
        return h('button.g-chip', {type: 'button', 'aria-pressed': String(st.pick[k] === v && !!v), disabled: !v, onclick: function () { st.pick[k] = st.pick[k] === v ? '' : v; fill(id); }}, (v ? P.show(v, F[k]) : '미정') + ' ' + n[v]);
      }));
    });
    var sums = keys.filter(function (k) { return F[k].type === 'number' && k !== 'order'; }).map(function (k) { return F[k].label + ' 합계 ' + found.reduce(function (a, r) { return a + (Number(r[k]) || 0); }, 0).toLocaleString('ko-KR'); });
    found.sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
    var shown = st.more ? found : found.slice(0, 30);
    var ul = h('ul.g-list', null, shown.map(function (r) {
      var meta = keys.filter(function (k) { return k !== def.title && ['long', 'link', 'check', 'photo', 'shot'].indexOf(F[k].type) < 0 && r[k]; }).map(function (k) { return P.show(r[k], F[k]); }).join(' · ');
      return h('li', null, h('button.g-row', {type: 'button', onclick: function () { edit(id, r.id); }}, h('span.g-title', null, String(r[def.title] || '(제목 없음)'), r._own && h('span.g-lock', null, '마스터만')), h('span.g-small', null, meta)));
    }));
    st.body.replaceChildren(h('div', null, h('p.g-small', null, ['모두 ' + rows.length + '건', found.length < rows.length && '찾은 것 ' + found.length + '건'].concat(sums).filter(Boolean).join(' · ')), counts,
      found.length ? ul : h('p.g-small', null, rows.length ? '찾는 항목이 없습니다.' : '아직 적은 항목이 없습니다.'),
      shown.length < found.length && h('button.w-btn', {type: 'button', onclick: function () { st.more = true; fill(id); }}, found.length + '건 모두 보기')));
  }

  /* 한 건 보기와 고치기 */
  function input(f, v) {
    var o = {'aria-label': f.label, required: !!f.need};
    if (f.type === 'long') return h('textarea.w-in', Object.assign(o, {rows: 5, maxLength: 5000, value: v || ''}));
    if (f.type === 'check') return h('input', {type: 'checkbox', checked: !!v, 'aria-label': f.label});
    if (f.type === 'photo') return photo(f, v);
    if (f.type === 'shot') return shot(f, v);
    if (f.type === 'ref') {
      var from = P.list(f.from), t = (P.boards[f.from] || {}).title, r = h('select.w-in', o, h('option', {value: ''}, '고르기'), from.sort(function (a, b) { return String(a[t]).localeCompare(String(b[t]), 'ko'); }).map(function (x) { return h('option', {value: x.id}, String(x[t])); }));
      if (v && !from.some(function (x) { return x.id === v; })) r.append(h('option', {value: v}, '(없어진 항목)')); r.value = v || ''; return r;
    }
    if (f.type === 'select' || f.type === 'team') {
      var list = f.type === 'team' ? P.sorted(P.teams).filter(function (t) { return !P.teams[t].off || t === v; }) : (f.opts || []).slice(); if (v && list.indexOf(v) < 0) list.push(v);
      var s = h('select.w-in', o, h('option', {value: ''}, '고르기'), list.map(function (x) { return h('option', {value: x}, P.show(x, f)); })); s.value = v || ''; return s;
    }
    return h('input.w-in', Object.assign(o, {type: {date: 'date', number: 'number', link: 'url'}[f.type] || 'text', step: f.type === 'number' ? 'any' : null, maxLength: f.type === 'text' ? 200 : null, value: v == null ? '' : v}));
  }
  // 사진은 144×180으로 줄여 항목 안에 함께 저장한다. 얼굴이 가운데에 오도록 위쪽을 살려 자른다
  function photo(f, v) {
    var box = h('span.o-photo'), pick = h('input', {type: 'file', accept: 'image/*', 'aria-label': f.label + ' 고르기', onchange: function () {
      if (!this.files[0]) return; var img = new Image(), url = URL.createObjectURL(this.files[0]);
      img.onerror = function () { URL.revokeObjectURL(url); P.say('이 파일은 사진으로 열 수 없습니다.', true); };
      img.onload = function () { var c = h('canvas', {width: 144, height: 180}), w = Math.min(img.width, img.height * .8), t = w * 1.25; c.getContext('2d').drawImage(img, (img.width - w) / 2, 0, w, t, 0, 0, 144, 180); URL.revokeObjectURL(url); set(c.toDataURL('image/jpeg', .82)); }; img.src = url;
    }});
    function set(x) { box.value = x || ''; box.replaceChildren.apply(box, [x && h('img', {src: x, alt: '지금 사진'}), pick, x && h('button.w-btn', {type: 'button', onclick: function () { pick.value = ''; set(''); }}, '사진 지우기')].filter(Boolean)); }
    set(v); return box;
  }
  // 상장처럼 글자를 읽어야 하는 이미지. 자르지 않고 긴 쪽을 1280 이하로 줄여 약 300KB 안으로 저장한다
  function shot(f, v) {
    var box = h('span.o-photo.a-pick'), pick = h('input', {type: 'file', accept: 'image/*', 'aria-label': f.label + ' 고르기', onchange: function () { if (this.files[0]) B.shrink(this.files[0], f.max).then(set, function (e) { P.say(e.message, true); }); }});
    function set(x) { box.value = x || ''; box.replaceChildren.apply(box, [x && h('img', {src: x, alt: '지금 이미지'}), pick].filter(Boolean)); }
    set(v); return box;
  }
  // 다시 그려 저장하므로 사진 파일에 든 위치 정보는 남지 않는다
  B.shrink = function (file, max) {
    return new Promise(function (ok, bad) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onerror = function () { URL.revokeObjectURL(url); bad(new Error('이 파일은 이미지로 열 수 없습니다. JPG나 PNG로 저장해 다시 골라 주세요.')); };
      img.onload = function () {
        var s = Math.min(1, 1280 / Math.max(img.width, img.height)), q = .86, x = '';
        do { var w = Math.max(1, Math.round(img.width * s)), t = Math.max(1, Math.round(img.height * s)), c = h('canvas', {width: w, height: t}), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, t); g.drawImage(img, 0, 0, w, t); x = c.toDataURL('image/jpeg', q); if (q > .7) q -= .08; else s *= .85; } while (x.length > (max || 400000) && s > .02);
        URL.revokeObjectURL(url); ok(x);
      }; img.src = url;
    });
  };
  // 큰 이미지는 지금 항목과 바뀌기 전 기록에만 남기고, 새 내용의 기록에는 표시만 적어 자료가 거듭 쌓이지 않게 한다
  function slim(id, old, now, keep) {
    var F = (P.boards[id] || {}).fields || {}; old = old && Object.assign({}, old); now = now && Object.assign({}, now);
    Object.keys(F).forEach(function (k) { if (F[k].type !== 'shot') return; var a = old && old[k], b = now && now[k]; if (a && a === b) { old[k] = now[k] = '그대로'; return; } if (b && !keep) now[k] = '새 이미지'; if (a && keep) old[k] = '앞 이미지'; });
    return {old: old, now: now};
  }
  // 개인정보 게시판은 기록에 정해 둔 칸만 남긴다
  function brief(id, v) { var l = (P.BOARDS[id] || {}).brief; if (!l || !v) return v; var o = {}; l.forEach(function (k) { if (v[k]) o[k] = v[k]; }); return o; }
  // 처리한 요청에서도 그 밖의 칸을 지운다
  function tidy(r) { var o = {}; ['now', 'old'].forEach(function (k) { if (r[k] && (P.BOARDS[r.board] || {}).brief) o[k] = brief(r.board, r[k]); }); return o; }
  function valueOf(f, e) { return f.type === 'check' ? e.checked : f.type === 'number' ? (e.value === '' ? '' : Number(e.value)) : e.value.trim(); }
  // 앱의 모든 창. o: sub 작은 설명, wide 넓은 창, id 같은 창을 다시 그릴 때의 이름, off 닫을 때 할 일
  function modal(title, body, o) {
    o = o || {}; var d = P.$('modal'), again = d.open && o.id && d._id === o.id, top = d.scrollTop, at = again ? [].indexOf.call(d.querySelectorAll('button,input,select'), document.activeElement) : -1;
    d.setAttribute('aria-label', title); d.classList.toggle('is-wide', !!o.wide); d.tabIndex = -1; d._id = o.id; d.onclose = function () { if (d.open) return; d._id = null; if (o.off) o.off(); };
    d.replaceChildren(h('div.g-mtop', null, h('div', null, h('h2', null, title), o.sub && h('p.g-small', null, o.sub)), h('button.g-x', {type: 'button', 'aria-label': '닫기', title: '닫기', onclick: function () { d.close(); }}, '×')), h('div.g-mbody', null, body));
    if (!d.open) d.showModal(); if (again) { d.scrollTop = top; (d.querySelectorAll('button,input,select')[at] || d).focus({preventScroll: true}); } else { d.scrollTop = 0; d.focus(); } return d;
  }
  B.modal = modal;
  B.open = edit;
  // preset: 새 항목에 미리 넣을 값, back: 창을 닫은 뒤 할 일
  function edit(id, item, preset, back) {
    var def = P.boards[id], F = def.fields, own = !!(P.secret[id] && P.secret[id][item]), was = item ? (own ? P.secret[id][item] : (P.items[id] || {})[item]) : null, v = was ? was.v : Object.assign({}, preset), may = P.can(id, 'propose'), inp = {};
    if (item && !was) { P.say('그 사이 없어진 항목입니다.', true); return; }
    if (v._own) own = true; delete v._own;
    var keys = P.fieldsOf(def);
    if (!may) { modal(String(v[def.title] || def.name), h('dl.g-dl', null, keys.filter(function (k) { return v[k] !== '' && v[k] != null; }).map(function (k) { return [h('dt', null, F[k].label), h('dd', null, link(F[k], v[k]))]; }))); return; }
    var err = h('p.g-err', {role: 'alert'}), past = h('div'), hide = P.master && h('input', {type: 'checkbox', checked: own, 'aria-label': '마스터만 보기'});
    var send = h('button.w-btn.on', {type: 'submit'}, P.can(id, 'edit') ? '저장' : '승인 요청');
    var form = h('form.g-form', {onsubmit: function (e) {
      e.preventDefault(); var n = Object.assign({}, v), bad = '';
      keys.forEach(function (k) { n[k] = valueOf(F[k], inp[k]); if (F[k].need && n[k] === '') bad = bad || F[k].label + ' 칸을 채워 주세요.'; if (n[k] && F[k].like && !new RegExp(F[k].like).test(n[k])) bad = bad || F[k].label + ' 칸의 모양을 확인해 주세요.'; if (n[k] && F[k].type === 'link' && !/^https?:\/\//.test(n[k])) bad = bad || '링크는 http로 시작해야 합니다.'; });
      Object.keys(n).forEach(function (k) { if (n[k] == null) delete n[k]; });
      if (bad) { err.textContent = bad; return; }
      if (was && same(v, n) && (!hide || hide.checked === own)) { P.$('modal').close(); return; }
      send.disabled = true; commit(id, item, was, n, own, hide ? hide.checked : false).then(function (ok) { send.disabled = false; if (ok) P.$('modal').close(); });
    }}, h('div.g-fields', null, keys.map(function (k) { inp[k] = input(F[k], v[k]); return h((F[k].type === 'photo' || F[k].type === 'shot' ? 'div.g-lab.' : 'label.') + (F[k].type === 'long' || F[k].type === 'photo' || F[k].type === 'shot' ? 'wide' : F[k].type === 'check' ? 'chk' : 'one'), null, h('span', null, F[k].label + (F[k].need ? ' *' : '')), inp[k]); })),
      hide && h('label.chk', null, hide, h('span', null, '마스터만 보기(다른 사람에게는 자료가 가지 않습니다)')), past, err,
      h('div.g-foot', null, item && h('button.w-btn.is-del', {type: 'button', onclick: function () { var can = P.can(id, 'edit'); P.ask(can ? '이 항목을 삭제할까요?' : '이 항목의 삭제를 요청할까요?', String(v[def.title] || ''), can ? '삭제' : '삭제 요청', true).then(function (yes) { if (yes) commit(id, item, was, null, own, own).then(function (ok) { if (ok) P.$('modal').close(); }); }); }}, P.can(id, 'edit') ? '삭제' : '삭제 요청'), h('button.w-btn', {type: 'button', onclick: function () { P.$('modal').close(); }}, '취소'), send));
    modal(item ? def.name + ' 수정' : def.name + ' 추가', form, {off: back, sub: was && '마지막 수정 ' + P.stamp(was.at) + ' · ' + who(was.by)});
    if (P.master && item) P.ref('log/' + id).orderByChild('item').equalTo(item).once('value').then(function (s) {
      var l = Object.values(s.val() || {}).sort(function (a, b) { return b.at - a.at; }); if (l.length) past.append(h('details.g-log', null, h('summary', null, '바뀐 기록 ' + l.length + '건'), l.map(function (r) { return h('div', null, h('p.g-small', null, P.stamp(r.at) + ' · ' + who(r.by) + (r.ok ? ' · ' + who(r.ok) + ' 승인' : '') + ' · ' + {add: '추가', set: '수정', del: '삭제'}[r.op]), diff(def, r.old, r.now)); })));
    }).catch(function () {});
  }
  function link(f, v) { return f.type === 'photo' || f.type === 'shot' ? h('img.o-shot', {src: v, alt: '사진'}) : f.type === 'link' && /^https?:\/\//.test(v) ? h('a', {href: v, target: '_blank', rel: 'noopener noreferrer'}, v) : P.show(v, f); }
  function same(a, b) { return Object.keys(Object.assign({}, a, b)).every(function (k) { return (a[k] == null ? '' : a[k]) === (b[k] == null ? '' : b[k]); }); }
  function who(mail) { if (!mail) return ''; var n = P.people[P.keyOf(mail)]; return n || String(mail).split('@')[0]; }
  B.who = who;
  function diff(def, old, now) {
    old = old || {}; now = now || {}; var F = def.fields || {}, ks = P.fieldsOf(def, true).filter(function (k) { return (old[k] == null ? '' : old[k]) !== (now[k] == null ? '' : now[k]); });
    return h('dl.g-dl', null, ks.map(function (k) { return [h('dt', null, F[k].label), h('dd', null, old[k] !== '' && old[k] != null && h('del', null, P.show(old[k], F[k])), now[k] !== '' && now[k] != null && h('ins', null, P.show(now[k], F[k])))]; }));
  }
  B.diff = diff;

  // 저장하는 단 하나의 길. 항목, 바뀐 기록, 지운 표시를 한 번에 쓴다
  B.apply = function (id, item, old, now, own, hide, by, ok) {
    var at = Date.now(), m = {}, log = {item: item, op: !now ? 'del' : old ? 'set' : 'add', at: at, by: by};
    var s = slim(id, brief(id, old), brief(id, now)); if (ok) log.ok = ok; if (old) log.old = s.old; if (now) log.now = s.now;
    if (now) { m[(hide ? 'private/' : 'items/') + id + '/' + item] = {v: now, at: at, by: by}; if (old && own !== hide) m[(own ? 'private/' : 'items/') + id + '/' + item] = null; }
    else { m[(own ? 'private/' : 'items/') + id + '/' + item] = null; m['gone/' + id + '/' + item] = at; }
    m['log/' + id + '/' + P.newId()] = log; return m;
  };
  B.commit = commit;
  function commit(id, item, was, now, own, hide) {
    var cur = item && (own ? P.secret[id] : P.items[id] || {})[item];
    if (item && (!cur || cur.at !== was.at)) { P.say('그 사이 다른 사람이 고쳤습니다. 닫고 다시 열어 주세요.', true); return Promise.resolve(false); }
    if (P.can(id, 'edit')) { var key = item || P.newId(), map = B.apply(id, key, was && was.v, now, own, hide, P.mail), more = P.master && id === 'org' ? P.admin.fromOrg(map, key, was && was.v, now) : ''; return P.done(P.write(map), (now ? '저장했습니다.' : '삭제했습니다.') + more); }
    var r = {board: id, item: item || P.newId(), op: !now ? 'del' : was ? 'set' : 'add', at: Date.now(), by: P.mail, status: 'wait'};
    var s = slim(id, was && was.v, now, true); if (was) { r.base = was.at; r.old = s.old; } if (now) r.now = s.now;
    return P.done(P.ref('requests/' + P.key + '/' + P.newId()).set(r), '승인을 요청했습니다. ‘내 요청’에서 진행을 볼 수 있습니다.');
  }

  /* 승인함: 마스터는 모두, 다른 사람은 자기 요청만 */
  B.requests = function (all) {
    B.last = all;     var list = []; if (P.master) Object.keys(all || {}).forEach(function (k) { Object.keys(all[k]).forEach(function (id) { list.push(Object.assign({key: k, id: id}, all[k][id])); }); });
    else Object.keys(all || {}).forEach(function (id) { list.push(Object.assign({key: P.key, id: id}, all[id])); });
    list.sort(function (a, b) { return (b.status === 'wait') - (a.status === 'wait') || (a.status === 'wait' ? a.at - b.at : b.at - a.at); });
    list.forEach(function (r) { if (r.status === 'wait' && P.boards[r.board] && P.live.indexOf(r.board) >= 0) P.hear(r.board); });
    var n = list.filter(function (r) { return r.status === 'wait'; }).length, badge = P.$('reqn'); if (badge) { badge.textContent = n || ''; badge.classList.toggle('hide', !n); }
    var box = P.$('reqbox'); if (!box) return;
    box.replaceChildren(h('h2', null, P.master ? '승인함' : '내 요청'), h('p.g-small', null, P.master ? '요청을 승인하면 바로 게시판에 반영되고, 누가 요청하고 승인했는지 기록됩니다.' : '마스터가 승인하면 게시판에 반영됩니다. 기다리는 요청은 거둘 수 있습니다.'),
      list.length ? h('ul.g-req', null, list.slice(0, 200).map(card)) : h('p.g-small', null, P.master ? '들어온 요청이 없습니다.' : '보낸 요청이 없습니다.'));
  };
  function card(r) {
    var def = P.boards[r.board] || {name: '없어진 게시판', fields: {}}, cur = (P.items[r.board] || {})[r.item], wait = r.status === 'wait';
    var stale = wait && P.master && r.op !== 'add' && (!cur || cur.at !== r.base), name = String((r.now || r.old || {})[def.title] || ''), note = wait && P.master && r.board === 'org' && P.admin.orgNote(r.item, cur && cur.v, r.now);
    return h('li.g-card', null, h('div.g-head', null, h('h3', null, def.name + ' ' + {add: '추가', set: '수정', del: '삭제'}[r.op] + ' · ' + name), h('span.g-tag' + (wait ? '.on' : ''), null, {wait: '기다리는 중', ok: '승인됨', no: '돌려보냄'}[r.status])),
      h('p.g-small', null, who(r.by) + ' · ' + P.stamp(r.at) + (r.doneAt ? ' · 처리 ' + P.stamp(r.doneAt) : '')), diff(def, r.old, r.now), r.reason && h('p', null, '돌려보낸 까닭: ' + r.reason),
      note && h('p.g-small', null, note),
      stale && h('p.g-err', null, cur ? '요청한 뒤에 이 항목이 바뀌었습니다. 승인하면 지금 내용이 요청한 내용으로 바뀝니다.' : '요청한 뒤에 이 항목이 없어졌습니다. 돌려보내 주세요.'),
      wait && h('div.g-tools', null, P.master ? [h('button.w-btn.on', {type: 'button', disabled: !!(stale && !cur), onclick: function () { this.disabled = true; approve(r); }}, '승인'), h('button.w-btn', {type: 'button', onclick: function () { var t = prompt('돌려보내는 까닭을 적어 주세요.', ''); if (t !== null) P.done(P.ref('requests/' + r.key + '/' + r.id).update(Object.assign({status: 'no', reason: t.trim().slice(0, 300), doneAt: Date.now()}, tidy(r))), '돌려보냈습니다.'); }}, '돌려보내기')]
        : h('button.w-btn', {type: 'button', onclick: function () { P.done(P.ref('requests/' + r.key + '/' + r.id).remove(), '요청을 거두었습니다.'); }}, '요청 거두기')));
  }
  function approve(r) {
    var cur = (P.items[r.board] || {})[r.item]; // 누르는 때의 내용을 기준으로 한다
    // 요청 뒤에 생긴 칸이나 다른 사람이 고친 칸은 지키고, 요청에서 바꾼 칸만 반영한다
    var now = null; if (r.now) { now = Object.assign({}, cur ? cur.v : r.now); Object.keys(r.now).forEach(function (k) { if (!r.old || r.now[k] !== r.old[k]) now[k] = r.now[k]; }); }
    var m = B.apply(r.board, r.item, cur && cur.v, now, false, false, r.by, P.mail), at = 'requests/' + r.key + '/' + r.id; m[at + '/status'] = 'ok'; m[at + '/doneAt'] = Date.now();
    var td = tidy(r); Object.keys(td).forEach(function (k) { m[at + '/' + k] = td[k]; });
    Object.keys(now || {}).forEach(function (k) { if (((P.boards[r.board].fields || {})[k] || {}).type === 'shot') m[at + '/now/' + k] = '새 이미지'; });
    var more = r.board === 'org' ? P.admin.fromOrg(m, r.item, cur && cur.v, now) : '';
    P.done(P.write(m), '승인해 게시판에 반영했습니다.' + more);
  }

  // 통합 검색에 넣을 게시판. 수상기관처럼 다른 게시판 안에서만 보이는 것도 함께 넣는다
  P.finds = function () { return P.extra.concat(P.live.filter(function (b) { var d = P.BOARDS[b] || {}; return d.own && !d.lazy && P.extra.indexOf(d.host) >= 0; })); };
  P.extraRows = function () {
    return P.finds().flatMap(function (id) {
      var def = P.boards[id], F = def.fields, ks = P.fieldsOf(def), of = function (t) { return ks.filter(function (k) { return F[k].type === t; }); }, team = of('team'), tel = id === 'phone' ? ['ext', 'direct', 'mobile'].filter(function (k) { return ks.indexOf(k) >= 0; }) : [];
      return P.list(id).map(function (r) {
        // free: 팀 칸이 없는 게시판은 부서 이름을 찾는 말로 그대로 견준다
        return {key: 'x/' + id + '/' + r.id, src: P.srcName(id), board: id, view: P.extra.indexOf(id) < 0 ? def.host : id, free: !team.length, ref: r.id, year: '', dept: team.map(function (k) { return P.teamName(r[k]); })[0] || '', title: String(r[def.title] || ''),
          meta: [def.name].concat(ks.filter(function (k) { return k !== def.title && k !== 'order' && tel.indexOf(k) < 0 && ['long', 'link', 'photo', 'shot', 'check'].indexOf(F[k].type) < 0 && r[k]; }).map(function (k) { return P.show(r[k], F[k]); })).join(' · '),
          tel: tel.map(function (k) { return String(r[k] || '').replace(/-/g, ''); }).filter(Boolean), calls: tel.flatMap(function (k) { return r[k] ? String(r[k]).split(', ').map(function (v) { return [F[k].label, v]; }) : []; }),
          body: of('long').flatMap(function (k) { return String(r[k] || '').split('\n').filter(Boolean); }), days: of('date').filter(function (k) { return r[k]; }).map(function (k) { return [r[k], r[k]]; }), months: []};
      });
    }).concat(P.LATE.filter(P.late).flatMap(function (x) { return P.pages[x[1]].rows(); }));
  };
  // 따로 읽는 자료는 처음 검색할 때 읽는다: [필요한 권한, 화면]
  P.LATE = [['church', 'church'], ['weeklydoc', 'weekly']];
  P.late = function (x) { return P.live.indexOf(x[0]) >= 0 && P.live.indexOf(x[1]) >= 0; };
  P.wake = function () { P.LATE.filter(P.late).forEach(function (x) { (P.pages[x[1]].wake || P.pages[x[1]].open)(); }); };
  P.waking = function () { return P.LATE.filter(P.late).map(function (x) { return P.pages[x[1]].waiting(); }).filter(Boolean).join(' '); };
})(window.P);
