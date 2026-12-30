// POST /api/agendar { dia, hora, nome, whatsapp } -> cria o evento na agenda do Joelce.
const crypto = require('crypto');
const g = require('./_google');
const origemPermitida = require('./_origem');

// No máximo 10 tentativas de agendamento a cada 10 minutos por endereço de internet.
const tentativas = new Map();
function excedeu(ip) {
  const agora = Date.now(), l = (tentativas.get(ip) || []).filter((t) => agora - t < 600000);
  l.push(agora); tentativas.set(ip, l);
  if (tentativas.size > 500) tentativas.clear();
  return l.length > 10;
}

// Serviço escolhido no site: só entram os nomes conhecidos.
const ASSUNTOS = ['Gestão de Tráfego Pago', 'Criação de Sites', 'Sistemas de Gestão e Apps'];

const DDDS = new Set('11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 51 53 54 55 61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 91 92 93 94 95 96 97 98 99'.split(' '));

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ erro: 'metodo' });
  // Outro site não agenda por aqui. Sem origem = pedido do servidor do IA CHAT J2C (Direct do Instagram).
  if (req.headers.origin && !origemPermitida(req)) return res.status(403).json({ erro: 'origem' });
  if (excedeu(String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x')) return res.status(429).json({ erro: 'limite' });
  try {
    const b = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    if (b.site) return res.status(200).json({ ok: true }); // campo-armadilha para robôs
    const dia = String(b.dia || ''), hora = String(b.hora || '');
    const nome = String(b.nome || '').replace(/[<>\n\r]/g, ' ').trim().slice(0, 60);
    const zap = String(b.whatsapp || '').replace(/\D/g, '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dia) || !g.HORARIOS.includes(hora) || nome.length < 2) return res.status(400).json({ erro: 'dados' });
    if (zap.length !== 11 || !DDDS.has(zap.slice(0, 2)) || zap[2] !== '9') return res.status(400).json({ erro: 'whatsapp' });
    const assunto = ASSUNTOS.includes(b.assunto) ? b.assunto : '';
    const ini = g.inicio(dia, hora);
    if (!(ini > Date.now() + g.ANTECEDENCIA_H * 3600e3) || ini > Date.now() + 30 * 86400e3) return res.status(400).json({ erro: 'data' });
    if (new Date(dia + 'T12:00:00Z').getUTCDay() === 0) return res.status(400).json({ erro: 'domingo' });

    const token = await g.accessToken();
    const busy = await g.ocupados(token, ini, ini + g.DURACAO_MIN * 60000);
    if (!g.livre(busy, ini)) return res.status(409).json({ erro: 'ocupado' });

    const fmt = `(${zap.slice(0, 2)}) ${zap.slice(2, 7)}-${zap.slice(7)}`;
    const fim = ini + g.DURACAO_MIN * 60000;
    const iso = (t) => new Date(t).toISOString();
    await g.gcal(`/calendars/${g.CAL()}/events?conferenceDataVersion=1&sendUpdates=none`, token, {
      method: 'POST',
      body: JSON.stringify({
        summary: `Videochamada J2C Digital: ${nome}${assunto ? ` (${assunto})` : ''}`,
        description: `Lead agendado pelo ${String(b.origem||'').replace(/[^A-Za-z ]/g,'').slice(0,20)==='Instagram'?'Instagram (IA do Direct)':'site'}.\nNome: ${nome}${assunto ? `\nInteresse: ${assunto}` : ''}\nData e horário: ${dia.split('-').reverse().join('/')}, às ${hora}\nWhatsApp: ${fmt}\nAbrir conversa: https://wa.me/55${zap}\n\nEnviar o link da videochamada para o WhatsApp acima.`,
        start: { dateTime: iso(ini), timeZone: 'America/Fortaleza' },
        end: { dateTime: iso(fim), timeZone: 'America/Fortaleza' },
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'popup', minutes: 120 },
            { method: 'popup', minutes: 60 },
            { method: 'email', minutes: 120 },
            { method: 'email', minutes: 60 },
          ],
        },
        conferenceData: { createRequest: { requestId: crypto.randomUUID(), conferenceSolutionKey: { type: 'hangoutsMeet' } } },
      }),
    });
    res.status(200).json({ ok: true });
  } catch (e) {
    console.error(JSON.stringify({ tag: 'agendar', erro: String(e && e.message).slice(0, 400) }));
    res.status(500).json({ erro: 'indisponivel' });
  }
};
