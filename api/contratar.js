// Contratação do IA CHAT J2C pela sessão de planos do site.
// GET devolve os planos e valores atuais; POST registra o pedido no sistema e devolve o endereço do pagamento.
const origemPermitida = require('./_origem');
const IA_CHAT_URL = process.env.IA_CHAT_URL || 'https://ia-chat-j2c.vercel.app';

const tentativas = new Map();
function excedeu(ip) {
  const agora = Date.now(), l = (tentativas.get(ip) || []).filter((t) => agora - t < 600000);
  l.push(agora); tentativas.set(ip, l);
  if (tentativas.size > 500) tentativas.clear();
  return l.length > 15;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).json({ erro: 'metodo' });
  const chave = process.env.SITE_KNOWLEDGE_KEY;
  if (!chave) return res.status(503).json({ indisponivel: true });
  try {
    let corpo;
    if (req.method === 'POST') {
      if (!origemPermitida(req)) return res.status(403).json({ erro: 'origem' });
      if (excedeu(String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x')) return res.status(429).json({ erro: 'Foram muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.' });
      const b = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
      if (b.site) return res.status(200).json({ destino: '/' }); // campo-armadilha para robôs
      corpo = {};
      for (const k of ['periodo', 'empresa', 'nome', 'email', 'telefone', 'instagram', 'forma', 'email_mp', 'extra']) corpo[k] = String(b[k] || '').slice(0, 160);
      corpo.valor = Number(b.valor);
      corpo.aceite = b.aceite === true;
    }
    const r = await fetch(IA_CHAT_URL + '/api/site/pedido', {
      method: req.method,
      headers: { 'x-site-key': chave, 'content-type': 'application/json' },
      body: corpo && JSON.stringify(corpo),
      signal: AbortSignal.timeout(corpo ? 50000 : 8000),
    });
    const j = await r.json().catch(() => null);
    if (!j || r.status === 401 || r.status >= 500) throw new Error('sistema_' + r.status);
    return res.status(r.status).json(j);
  } catch (e) {
    console.error(JSON.stringify({ tag: 'contratar', erro: String(e && e.message).slice(0, 200) }));
    return res.status(503).json({ indisponivel: true });
  }
};
