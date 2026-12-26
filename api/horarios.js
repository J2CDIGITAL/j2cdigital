// GET /api/horarios -> dias e horários livres dos próximos dias (segunda a sábado, 18h às 21h).
const g = require('./_google');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const agora = Date.now();
    const hoje = new Date(agora - 3 * 3600e3); // data atual em Fortaleza
    const dias = [];
    for (let i = 0; i < 21 && dias.length < 10; i++) {
      const d = new Date(Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth(), hoje.getUTCDate() + i, 12));
      if (d.getUTCDay() === 0) continue; // domingo não atende
      dias.push(d.toISOString().slice(0, 10));
    }
    const token = await g.accessToken();
    const busy = await g.ocupados(token, g.inicio(dias[0], '00:00'), g.inicio(dias[dias.length - 1], '23:59'));
    const out = [];
    for (const dia of dias) {
      const slots = g.HORARIOS.filter((h) => {
        const ini = g.inicio(dia, h);
        return ini > agora + g.ANTECEDENCIA_H * 3600e3 && g.livre(busy, ini);
      });
      if (slots.length) out.push({ date: dia, label: g.rotulo(dia), slots });
      if (out.length >= 6) break;
    }
    res.status(200).json({ dias: out });
  } catch (e) {
    console.error(JSON.stringify({ tag: 'horarios', erro: String(e && e.message).slice(0, 400) }));
    res.status(500).json({ erro: 'indisponivel' });
  }
};
