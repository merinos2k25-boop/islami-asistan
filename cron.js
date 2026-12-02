import webpush from 'web-push';
import { r } from './_db.js';
const P = { Fajr: 'İmsak', Dhuhr: 'Öğle', Asr: 'İkindi', Maghrib: 'Akşam', Isha: 'Yatsı' };
const AY = [
  ['Bakara 2:286', 'Allah kimseye gücünün yettiğinden fazlasını yüklemez.'],
  ['Talâk 65:3', 'Kim Allah’a tevekkül ederse O, ona yeter.'],
  ['İnşirah 94:5-6', 'Elbette zorluğun yanında bir kolaylık vardır.'],
  ["Ra'd 13:28", 'Bilin ki kalpler ancak Allah’ı anmakla huzur bulur.'],
  ['İbrahim 14:7', 'Şükrederseniz, elbette size nimetimi artırırım.'],
  ['Zümer 39:53', 'Allah’ın rahmetinden ümidinizi kesmeyin.'],
  ['Bakara 2:153', 'Ey iman edenler! Sabır ve namazla yardım dileyin.'],
  ['Âl-i İmrân 3:134', 'Öfkelerini yutanlar ve insanları affedenler… Allah iyilik yapanları sever.']
];
const mins = (t) => { const [h, m] = t.slice(0, 5).split(':'); return +h * 60 + +m; };

export default async function handler(req, res) {
  if (req.query.key !== process.env.CRON_SECRET) return res.status(401).end();
  webpush.setVapidDetails(process.env.VAPID_SUBJECT, process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
  const ids = (await r('SMEMBERS', 'subs')) || [];
  const cache = {};
  let sent = 0;
  for (const id of ids) {
    const raw = await r('GET', 'sub:' + id);
    if (!raw) { await r('SREM', 'subs', id); continue; }
    const s = JSON.parse(raw);
    const now = new Date();
    const [hh, mm] = now.toLocaleString('en-GB', { timeZone: s.tz, hour12: false, hour: '2-digit', minute: '2-digit' }).split(':').map(Number);
    const date = now.toLocaleDateString('en-CA', { timeZone: s.tz });
    const nowM = (hh % 24) * 60 + mm;
    const push = async (dedupe, title, body) => {
      if (!(await r('SET', 'sent:' + id + ':' + dedupe + ':' + date, '1', 'NX', 'EX', 90000))) return;
      try { await webpush.sendNotification(s.sub, JSON.stringify({ title, body })); sent++; }
      catch (e) { if (e.statusCode === 404 || e.statusCode === 410) { await r('DEL', 'sub:' + id); await r('SREM', 'subs', id); } }
    };
    // Ezandan ~15 dk önce
    const ck = `${s.lat.toFixed(1)},${s.lng.toFixed(1)},${s.tz}`;
    try {
      cache[ck] ||= (await (await fetch(`https://api.aladhan.com/v1/timings?latitude=${s.lat}&longitude=${s.lng}&method=13&timezonestring=${encodeURIComponent(s.tz)}`)).json()).data.timings;
      for (const k in P) { const d = mins(cache[ck][k]) - nowM; if (d > 10 && d <= 15) await push(k, '🕌 ' + P[k] + ' vaktine 15 dk', cache[ck][k].slice(0, 5) + ' ezanı yaklaşıyor.'); }
    } catch {}
    // Saat başı ayet (06:00-22:59 arası)
    if (mm < 5 && hh >= 6 && hh < 23) { const a = AY[Math.floor(Math.random() * AY.length)]; await push('h' + hh, '📖 ' + a[0], a[1]); }
  }
  res.status(200).json({ subs: ids.length, sent });
}
