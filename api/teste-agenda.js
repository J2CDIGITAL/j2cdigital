// TEMPORÁRIO: cria uma reserva de teste pelo mesmo caminho do site e apaga em seguida.
const agendar = require('./agendar');
const g = require('./_google');
module.exports = async (req, res) => {
  if ((req.query || {}).k !== '2361a0981d03f016a4f22a36223d03c9') return res.status(404).end();
  const d = new Date(Date.now() + 20 * 86400e3); if (d.getUTCDay() === 0) d.setUTCDate(d.getUTCDate() + 1);
  const dia = d.toISOString().slice(0, 10), out = {};
  const falso = { setHeader() {}, status(s) { out.status = s; return this; }, json(j) { out.json = j; return this; } };
  await agendar({ method: 'POST', headers: {}, body: { dia, hora: '20:30', nome: 'TESTEAUTOMATICOJ2C', whatsapp: '85999999999', site: '' } }, falso);
  try {
    const t = await g.accessToken();
    const l = await g.gcal('/calendars/' + g.CAL() + '/events?q=TESTEAUTOMATICOJ2C&timeMin=' + encodeURIComponent(new Date().toISOString()), t);
    out.evento = (l.items || []).map((e) => ({ titulo: e.summary, inicio: e.start.dateTime, lembretes: (e.reminders.overrides || []).length, meet: !!e.hangoutLink }));
    out.apagados = 0;
    for (const e of l.items || []) { if (!/TESTEAUTOMATICOJ2C/.test(e.summary)) continue; await g.gcal('/calendars/' + g.CAL() + '/events/' + e.id, t, { method: 'DELETE' }); out.apagados++; }
  } catch (e) { out.erro = String(e.message).slice(0, 200); }
  res.status(200).json(out);
};
