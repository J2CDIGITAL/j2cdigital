// Funções de apoio para falar com o Google Agenda (sem dependências externas).
const CAL = () => encodeURIComponent(process.env.CALENDAR_ID || 'primary');

async function accessToken() {
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
      grant_type: 'refresh_token',
    }),
  });
  const j = await r.json();
  if (!j.access_token) throw new Error('token_google: ' + (j.error || r.status) + ' ' + String(j.error_description || '').slice(0, 120));
  // Sem a permissão de criar eventos dá para ler os horários, mas não reservar. Melhor avisar logo.
  if (j.scope && !/auth\/calendar(\.events)?(\s|$)/.test(j.scope)) throw new Error('sem_permissao_de_criar_eventos. Permissoes recebidas: ' + j.scope);
  return j.access_token;
}

async function gcal(path, token, opts = {}) {
  const r = await fetch('https://www.googleapis.com/calendar/v3' + path, {
    ...opts,
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('google_' + r.status + ': ' + String((j.error && j.error.message) || '').slice(0, 200) + ' [' + String((j.error && j.error.errors && j.error.errors[0] && j.error.errors[0].reason) || '') + ']');
  return j;
}

// Regras de atendimento: segunda a sábado, das 18h às 21h, videochamadas de 30 minutos (Fortaleza, UTC-3).
const HORARIOS = ['18:00', '18:30', '19:00', '19:30', '20:00', '20:30'];
const DURACAO_MIN = 30;
const ANTECEDENCIA_H = 3;
const NOMES = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

const inicio = (dia, hora) => Date.parse(`${dia}T${hora}:00-03:00`);
const rotulo = (dia) => {
  const d = new Date(dia + 'T12:00:00Z');
  const [y, m, dd] = dia.split('-');
  return `${NOMES[d.getUTCDay()]}, ${dd}/${m}`;
};
async function ocupados(token, de, ate) {
  const j = await gcal('/freeBusy', token, {
    method: 'POST',
    body: JSON.stringify({
      timeMin: new Date(de).toISOString(),
      timeMax: new Date(ate).toISOString(),
      timeZone: 'America/Fortaleza',
      items: [{ id: process.env.CALENDAR_ID || 'primary' }],
    }),
  });
  const cal = Object.values(j.calendars || {})[0] || {};
  if (cal.errors && cal.errors.length) {
    // Mostra nos registros qual é a agenda da conta autorizada, para conferir com a que foi cadastrada.
    const p = await gcal('/calendars/primary/events?maxResults=1&fields=summary', token).catch((e) => ({ summary: String(e.message) }));
    throw new Error('agenda_inacessivel: ' + cal.errors.map((e) => e.reason).join(',') + '. Cadastrada: ' + (process.env.CALENDAR_ID || 'primary') + '. Da conta autorizada: ' + p.summary);
  }
  return (cal.busy || []).map((b) => [Date.parse(b.start), Date.parse(b.end)]);
}
const livre = (busy, ini) => !busy.some(([a, b]) => ini < b && ini + DURACAO_MIN * 60000 > a);

module.exports = { CAL, accessToken, gcal, HORARIOS, DURACAO_MIN, ANTECEDENCIA_H, inicio, rotulo, ocupados, livre };
