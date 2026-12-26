// 유튜브 공개 화면에 나온 채널 수치를 모아 now.json(지금 값)과 days.json(날짜별 값)에 적는다
// 쓰는 법: node youtube.mjs <channels.json> <저장 폴더>
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
const [, , listFile, dir] = process.argv, list = JSON.parse(readFileSync(listFile, 'utf8')).channels;
const load = f => existsSync(`${dir}/${f}`) ? JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')) : {};
const now = load('now.json'), days = load('days.json'), at = Date.now(), day = new Date(at + 324e5).toISOString().slice(0, 10).replace(/-/g, '');
const old = now.ch || {}, ch = {}; let good = 0;

async function get(u) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(u, {headers: {'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'en', Cookie: 'SOCS=CAI'}, signal: AbortSignal.timeout(20000)});
      if (r.ok) return await r.text(); throw new Error('HTTP ' + r.status);
    } catch (e) { if (i === 1) throw e; await new Promise(f => setTimeout(f, 2000)); }
  }
}
// '1.01M subscribers', '376,324,668 views' → 숫자. 없으면 null
function num(t) { const m = /([\d.,]+)\s*([KMB]?)/.exec(t || ''); return m ? Math.round(parseFloat(m[1].replace(/,/g, '')) * ({K: 1e3, M: 1e6, B: 1e9}[m[2]] || 1)) : null; }
const text = t => t.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

async function one(c) {
  const was = old[c.id] || {}, o = {...was}; ch[c.id] = o;
  try {
    const page = await get(`https://www.youtube.com/channel/${c.id}/about?hl=en`), from = page.indexOf('"aboutChannelViewModel":{');
    if (from < 0) throw new Error('수치를 찾지 못함');
    const a = page.slice(from, from + 20000), pick = k => num((new RegExp(`"${k}":"(.*?)"`).exec(a) || [])[1]);
    const s = pick('subscriberCountText'), v = pick('viewCountText'), n = pick('videoCountText');
    if (s === null) throw new Error('구독자 수가 없음');
    Object.assign(o, {s, v: v ?? was.v ?? 0, n: n ?? was.n ?? 0, at}); good++;
    (days[c.id] ||= {})[day] = [o.s, o.v, o.n];
  } catch (e) { console.log('수치 실패', c.name, e.message); }
  try {
    const feed = await get('https://www.youtube.com/feeds/videos.xml?channel_id=' + c.id);
    o.r = feed.split('<entry>').slice(1).map(x => { const g = r => (r.exec(x) || [])[1]; return [g(/<yt:videoId>(.*?)</), text(g(/<title>(.*?)</) || ''), Date.parse(g(/<published>(.*?)</)), +(g(/views="(\d+)"/) || 0), +(g(/starRating count="(\d+)"/) || 0)]; });
  } catch (e) { console.log('영상 목록 실패', c.name, e.message); }
}
const wait = [...list]; await Promise.all([1, 2, 3].map(async () => { while (wait.length) await one(wait.shift()); }));
console.log(`${good}/${list.length} 채널`);
if (good < list.length / 2) { console.error('절반 넘게 실패해 저장하지 않습니다'); process.exit(1); }
writeFileSync(`${dir}/now.json`, JSON.stringify({at, ch})); writeFileSync(`${dir}/days.json`, JSON.stringify(days));
