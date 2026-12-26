// Uso único: abre a tela de autorização do Google. Acesse /api/google-auth?key=SEU_ADMIN_SECRET
module.exports = (req, res) => {
  const { key } = req.query || {};
  if (!process.env.ADMIN_SECRET || key !== process.env.ADMIN_SECRET) return res.status(403).send('Acesso negado.');
  const p = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: `https://${req.headers.host}/api/google-callback`,
    response_type: 'code',
    access_type: 'offline',
    prompt: 'consent',
    scope: 'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.freebusy',
    state: key,
  });
  res.redirect('https://accounts.google.com/o/oauth2/v2/auth?' + p);
};
