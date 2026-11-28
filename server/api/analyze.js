const { analyze, validateInput } = require('../lib/analyze');
const { checkToken, rateLimited } = require('../lib/guard');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Povolený je iba POST.' });
  if (!checkToken(req)) return res.status(401).json({ error: 'Neplatný aplikačný token.' });
  if (rateLimited(req)) return res.status(429).json({ error: 'Príliš veľa požiadaviek. Skús to o minútu.' });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return res.status(503).json({ error: 'Server nemá nastavený ANTHROPIC_API_KEY.' });

  const body = typeof req.body === 'string' ? safeParse(req.body) : req.body;
  const problem = validateInput(body);
  if (problem) return res.status(400).json({ error: problem });

  try {
    const result = await analyze(body, {
      apiKey,
      model: process.env.CLAUDE_MODEL || 'claude-sonnet-5-5',
    });
    return res.status(200).json(result);
  } catch (e) {
    if (e.name === 'AbortError') return res.status(504).json({ error: 'Rozpoznanie trvalo príliš dlho. Skús to znova.' });
    if (e.status === 429 || e.status === 529) return res.status(503).json({ error: 'Služba je preťažená. Skús to o chvíľu.' });
    console.error('analyze failed', e.status || '', e.message);
    return res.status(502).json({ error: 'Rozpoznanie sa nepodarilo.' });
  }
};

function safeParse(s) {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}
