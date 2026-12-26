// Só o próprio site pode usar o chat e a agenda. Pedidos vindos de outro endereço são recusados.
module.exports = function origemPermitida(req) {
  const o = req.headers.origin;
  if (!o) return false;
  try {
    const h = new URL(o).host;
    return h === req.headers.host || h === 'www.j2cdigital.com' || h === 'j2cdigital.com';
  } catch (e) { return false; }
};
