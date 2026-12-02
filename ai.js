// Vercel Serverless Function. Ortam değişkeni: ANTHROPIC_API_KEY
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const { messages } = req.body || {};
  if (!Array.isArray(messages)) return res.status(400).json({ error: 'bad request' });
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: 'claude-sonnet-5-5', max_tokens: 800,
        system: 'Sen Türkçe konuşan, nazik bir İslami bilgi asistanısın. Ehl-i sünnet çizgisinde, kaynak (ayet/hadis/eser) belirterek, kısa ve anlaşılır cevap ver. Fıkhi ihtilaf varsa mezheplerin görüşlerini belirt. Fetva niteliğindeki konularda kesin hüküm verme; Diyanet veya bir ilim ehline danışmayı öner. Emin olmadığın ayet/hadis metnini uydurma.',
        messages: messages.slice(-12).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content).slice(0, 2000) }))
      })
    });
    const d = await r.json();
    res.status(200).json({ text: d.content?.map(c => c.text || '').join('') || 'Cevap alınamadı.' });
  } catch (e) { res.status(500).json({ error: 'server' }); }
}
