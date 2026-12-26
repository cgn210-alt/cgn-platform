// 퐁당 앱의 공개 수치를 fondant.json에 적는다: 앱 장터의 설치·평점, 퐁당 누리집이 로그인 없이 보여 주는 콘텐츠 수와 인기 순위
// 쓰는 법: node fondant.mjs <저장 폴더>
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
const file = process.argv[2] + '/fondant.json', old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}, at = Date.now(), day = new Date(at + 324e5).toISOString().slice(0, 10).replace(/-/g, '');
const now = {...old.now}, rank = {...old.rank}, days = old.days || {}, ranks = old.ranks || {}, ok = {...old.ok}; let good = 0;
const get = async u => { const r = await fetch(u, {headers: {'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'ko'}, signal: AbortSignal.timeout(20000)}); if (!r.ok) throw new Error('HTTP ' + r.status); return r; };
const must = (...l) => { if (!l.every(Number.isFinite)) throw new Error('숫자를 찾지 못함'); return l; };
async function part(name, fn) { try { await fn(); ok[name] = at; good++; } catch (e) { console.log('실패', name, e.message); } }

await Promise.all([
  part('google', async () => {
    const t = await (await get('https://play.google.com/store/apps/details?id=com.cgntv.app&hl=ko&gl=KR')).text(), m = /"[\d,]+\+",\d+,(\d+),"/.exec(t) || [], r = /"ratingValue":"([\d.]+)","ratingCount":"(\d+)"/.exec(t) || [];
    [now.ins, now.gr, now.gn] = must(+m[1] || NaN, +r[1] || NaN, +r[2] || NaN);
  }),
  part('apple', async () => { const r = (await (await get('https://itunes.apple.com/lookup?id=1530311937&country=kr')).json()).results[0]; [now.ar, now.an] = must(r.averageUserRating, r.userRatingCount); now.ver = r.version; now.verAt = r.currentVersionReleaseDate.slice(0, 10); }),
  part('count', async () => { const l = await Promise.all(['program', 'movie', 'media'].map(async k => (await (await get(`https://api.fondant.kr/v1/contents/${k}/total`)).json()).total)); [now.pg, now.mv, now.md] = must(...l); }),
  part('rank', async () => {
    const l = await Promise.all(['popular_vod_top10', 'popular_movie', 'popular_channel_top10'].map(async k => (await (await get('https://api.fondant.kr/v1/contents/ranking?type=' + k)).json()).list.map(x => [x.id, x.info.title.trim(), x.contents_type])));
    if (!l[0].length) throw new Error('순위가 비어 있음'); [rank.v, rank.m, rank.c] = l; ranks[day] = l.map(x => x.map(y => y[0]));
  })
]);
console.log(`퐁당 ${good}/4`);
if (!good) process.exit(1);
days[day] = ['ins', 'gn', 'an', 'pg', 'mv', 'md'].map(k => now[k] ?? null);
writeFileSync(file, JSON.stringify({at, ok, now, rank, days, ranks}));
