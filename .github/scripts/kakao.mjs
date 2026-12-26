// 카카오톡채널의 공개 수치와 퐁당의 영화 편수·순위를 모아 yt-data 가지의 kakao.json에 올린다. 카카오가 해외 서버(GitHub)의 접속을 받지 않아 국내 PC에서 돌린다
// 쓰는 법: node .github/scripts/kakao.mjs
import {readFileSync, writeFileSync, existsSync, mkdtempSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), git = (...a) => execFileSync('git', a, {cwd: root, encoding: 'utf8', windowsHide: true});
const list = JSON.parse(readFileSync(join(root, 'channels.json'), 'utf8')).kakao, at = Date.now(), day = new Date(at + 324e5).toISOString().slice(0, 10).replace(/-/g, ''), base = 'https://pf.kakao.com/rocket-web/web/';
const get = async u => { const r = await fetch(base + u, {headers: {'User-Agent': 'Mozilla/5.0'}, signal: AbortSignal.timeout(20000)}); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };

const got = {};
for (const c of list) {
  try {
    const p = (await get('v2/profiles/' + c.id)).cards.find(x => x.type === 'profile').profile;
    if (!Number.isFinite(p.friend_count)) throw new Error('친구 수가 없음');
    // 최근 소식: [번호, 제목, 올린 때, 좋아요, 댓글, 공유]
    const r = (await get(`profiles/${c.id}/posts`)).items.slice(0, 10).map(x => [x.id, x.title || '', x.published_at, x.like_count || 0, x.comment_count || 0, x.share_count || 0]);
    got[c.id] = {f: p.friend_count, p: p.viewable_post_count || 0, at, r};
  } catch (e) { console.log('실패', c.name, e.message); }
}
let mv = null;
try {
  const fd = async u => { const r = await fetch('https://api.fondant.kr/v1/contents/' + u, {headers: {'User-Agent': 'Mozilla/5.0'}, signal: AbortSignal.timeout(20000)}); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };
  const n = (await fd('movie/total')).total, rank = (await fd('ranking?type=popular_movie')).list.map(x => [x.id, x.info.title.trim(), x.contents_type]);
  if (!Number.isFinite(n) || !rank.length) throw new Error('값이 비어 있음'); mv = {n, rank};
} catch (e) { console.log('실패 퐁당 영화', e.message); }
console.log(`${Object.keys(got).length}/${list.length} 채널, 퐁당 영화 ${mv ? mv.n : '-'}`);
if (!Object.keys(got).length && !mv) process.exit(1);

// 작업 중인 폴더를 건드리지 않도록 임시 폴더에서 yt-data 가지에 더한다
const dir = join(mkdtempSync(join(tmpdir(), 'cgn-kakao-')), 'out'), sub = (...a) => git('-C', dir, ...a);
git('fetch', '-q', 'origin', 'yt-data'); git('worktree', 'add', '-q', '--detach', dir, 'FETCH_HEAD');
try {
  const f = join(dir, 'kakao.json'), was = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {ch: {}, days: {}};
  for (const id in got) { was.ch[id] = got[id]; (was.days[id] ||= {})[day] = [got[id].f, got[id].p]; }
  if (mv) was.mv = {at, ...mv, days: {...(was.mv || {}).days, [day]: [mv.n, mv.rank.map(x => x[0])]}};
  writeFileSync(f, JSON.stringify({at, ch: was.ch, days: was.days, mv: was.mv}));
  sub('add', 'kakao.json'); sub('commit', '-qm', '카카오톡채널·퐁당 영화 수치');
  for (let i = 0; ; i++) { try { sub('push', '-q', 'origin', 'HEAD:yt-data'); break; } catch (e) { if (i === 2) throw e; sub('pull', '-q', '--rebase', 'origin', 'yt-data'); } }
  console.log('올렸습니다');
} finally { git('worktree', 'remove', '--force', dir); }
