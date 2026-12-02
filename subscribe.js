import crypto from 'crypto';
import { r } from './_db.js';
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const { sub, lat, lng, tz } = req.body || {};
  if (!sub?.endpoint || typeof lat !== 'number' || typeof lng !== 'number' || typeof tz !== 'string') return res.status(400).json({ error: 'bad' });
  const id = crypto.createHash('sha1').update(sub.endpoint).digest('hex');
  await r('SET', 'sub:' + id, JSON.stringify({ sub, lat, lng, tz }));
  await r('SADD', 'subs', id);
  res.status(200).json({ ok: true });
}
