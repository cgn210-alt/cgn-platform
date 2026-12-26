// 퐁당 앱과 CGN 라이브앱의 공개 수치를 fondant.json에 적는다: 두 앱의 앱 장터 설치·평점, 퐁당 누리집이 로그인 없이 보여 주는 콘텐츠 수와 인기 순위
// CGN 웹사이트는 robots.txt가 허용하는 보도자료 피드(press.xml, 최근 50건)만 읽어 쌓는다. 자료 서버(api.cgnkorea.net)는 자동 수집을 막아 두어 읽지 않는다
// 영화는 국내에서만 볼 수 있는 작품이 있어 해외 서버에서는 덜 나온다. 그래서 영화 편수와 순위는 국내 PC에서 도는 kakao.mjs가 모은다
// 쓰는 법: node fondant.mjs <저장 폴더>
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
const file = process.argv[2] + '/fondant.json', old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}, at = Date.now(), day = new Date(at + 324e5).toISOString().slice(0, 10).replace(/-/g, '');
const now = {...old.now}, rank = {...old.rank}, days = old.days || {}, ranks = old.ranks || {}, ok = {...old.ok}, was = old.live || {}, live = {ok: {...was.ok}, now: {...was.now}, days: was.days || {}}, web = old.web || {press: {}}; let good = 0;
const get = async u => { const r = await fetch(u, {headers: {'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'ko'}, signal: AbortSignal.timeout(20000)}); if (!r.ok) throw new Error('HTTP ' + r.status); return r; };
const must = (...l) => { if (!l.every(Number.isFinite)) throw new Error('숫자를 찾지 못함'); return l; };
async function part(name, fn, seen = ok) { try { await fn(); seen[name] = at; good++; } catch (e) { console.log('실패', seen === ok ? '퐁당' : seen === live.ok ? '라이브앱' : '웹사이트', name, e.message); } }
async function google(id, now) {
  const t = await (await get(`https://play.google.com/store/apps/details?id=${id}&hl=ko&gl=KR`)).text(), m = /"[\d,]+\+",\d+,(\d+),"/.exec(t) || [], r = /"ratingValue":"([\d.]+)","ratingCount":"(\d+)"/.exec(t) || [], u = /업데이트 날짜<\/div><div[^>]*>(\d+)\. (\d+)\. (\d+)/.exec(t);
  [now.ins, now.gr, now.gn] = must(+m[1] || NaN, +r[1] || NaN, +r[2] || NaN); if (u) now.gAt = [u[1], u[2].padStart(2, '0'), u[3].padStart(2, '0')].join('-');
}
async function apple(id, now) { const r = (await (await get(`https://itunes.apple.com/lookup?id=${id}&country=kr`)).json()).results[0]; [now.ar, now.an] = must(r.averageUserRating, r.userRatingCount); now.ver = r.version; now.verAt = r.currentVersionReleaseDate.slice(0, 10); }

await Promise.all([
  part('google', () => google('com.cgntv.app', now)), part('apple', () => apple('1530311937', now)),
  part('google', () => google('net.cgntv.android.cgntvlive', live.now), live.ok), part('apple', () => apple('395872401', live.now), live.ok),
  part('보도자료', async () => {
    const t = await (await get('https://www.cgnkorea.net/press.xml')).text(), un = s => s.replace(/^<!\[CDATA\[|\]\]>$/g, '').replace(/&(lt|gt|quot|apos|#39|amp);/g, (m, k) => ({lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'", amp: '&'})[k]).trim();
    const l = [...t.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(x => { const f = k => (new RegExp(`<${k}>([\\s\\S]*?)</${k}>`).exec(x[1]) || [])[1] || ''; return [(/\/press\/([\w-]+)$/.exec(f('link').trim()) || [])[1], Date.parse(f('pubDate')), un(f('title'))]; }).filter(x => x[0] && x[1] && x[2]);
    if (!l.length) throw new Error('목록이 비어 있음'); l.forEach(x => { web.press[x[0]] = [x[1], x[2]]; }); web.at = at;
  }, {}),
  part('count', async () => { const l = await Promise.all(['program', 'media'].map(async k => (await (await get(`https://api.fondant.kr/v1/contents/${k}/total`)).json()).total)); [now.pg, now.md] = must(...l); }),
  part('rank', async () => {
    const l = await Promise.all(['popular_vod_top10', 'popular_channel_top10'].map(async k => (await (await get('https://api.fondant.kr/v1/contents/ranking?type=' + k)).json()).list.map(x => [x.id, x.info.title.trim(), x.contents_type])));
    if (!l[0].length) throw new Error('순위가 비어 있음'); [rank.v, rank.c] = l; const id = x => x.map(y => y[0]); ranks[day] = [id(l[0]), [], id(l[1])];
  })
]);
console.log(`퐁당·라이브앱·웹사이트 ${good}/7`);
if (!good) process.exit(1);
delete now.mv; delete rank.m;
// 칸의 순서: 설치, 구글 평가, 애플 평가, 시리즈, 영화(화면에서 채움), 영상
days[day] = ['ins', 'gn', 'an', 'pg', 'mv', 'md'].map(k => now[k] ?? null);
live.days[day] = ['ins', 'gn', 'an'].map(k => live.now[k] ?? null);
writeFileSync(file, JSON.stringify({at, ok, now, rank, days, ranks, live, web}));
