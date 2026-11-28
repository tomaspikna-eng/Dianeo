const { checkToken } = require('../lib/guard');

module.exports = function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!checkToken(req)) return res.status(401).json({ error: 'Neplatný aplikačný token.' });
  return res.status(200).json({
    ok: true,
    version: '0.2.0',
    claudeConfigured: Boolean(process.env.ANTHROPIC_API_KEY),
    model: process.env.CLAUDE_MODEL || 'claude-sonnet-5-5',
  });
};
