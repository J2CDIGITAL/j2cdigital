// Uso único: recebe o retorno do Google e mostra o código (refresh token) para você colar na Vercel.
module.exports = async (req, res) => {
  const { code, state } = req.query || {};
  if (!process.env.ADMIN_SECRET || state !== process.env.ADMIN_SECRET) return res.status(403).send('Acesso negado.');
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: `https://${req.headers.host}/api/google-callback`,
      grant_type: 'authorization_code',
    }),
  });
  const j = await r.json();
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (!j.refresh_token) return res.status(400).send('<p>Não veio o código. Volte e repita a autorização.</p>');
  res.send(`<body style="font-family:sans-serif;max-width:640px;margin:40px auto"><h2>Autorização concluída</h2>
  <p>Copie o código abaixo e cadastre na Vercel como <b>GOOGLE_REFRESH_TOKEN</b>. Não compartilhe com ninguém e não envie no chat.</p>
  <textarea readonly style="width:100%;height:120px">${j.refresh_token}</textarea>
  <p>Depois de cadastrar, você pode apagar os arquivos google-auth.js e google-callback.js.</p></body>`);
};
