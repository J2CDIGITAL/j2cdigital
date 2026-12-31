// Regra da casa: na mesma conversa, a IA nunca repete resposta, pergunta nem abertura.
// Mesmas regras de lib/argumentos.ts do IA CHAT J2C: ao mudar lá, mudar aqui.
const limpar = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function parecida(a, b) {
  const x = limpar(a), y = limpar(b);
  if (!x || !y) return false;
  if (x === y) return true;
  const p = new Set(x.split(' ')), q = new Set(y.split(' '));
  if (p.size < 6 || q.size < 6) return false;
  let n = 0; for (const w of p) if (q.has(w)) n++;
  return n / (p.size + q.size - n) >= 0.75;
}
function perguntasDe(t) {
  const s = String(t).replace(/(https?:\/\/|www\.)\S+/gi, ' ').replace(/\b\S+\.\S+\/\S*\?\S+/g, ' ');
  return (s.match(/[^.!?\n]*\?+/g) || []).map(p => p.trim()).filter(p => limpar(p).length > 3);
}
const VAZIAS = new Set('a o as os um uma uns umas de do da dos das em no na nos nas por para pelo pela com sem e ou que se eu voce voces ela ele isso isto esse essa este esta seu sua seus suas meu minha te me lhe ja mais muito bem ai aqui la hoje agora entao assim ser esta sao e eh foi vai vou pode posso quer como qual quais quanto quantos quantas quando onde porque ter tem algum alguma ao aos'.split(' '));
const palavras = t => new Set(limpar(t).split(' ').filter(w => w.length > 1 && !VAZIAS.has(w)).map(w => w.length > 4 ? w.replace(/(oes|aes|es|s)$/, '') : w));
function mesmaPergunta(a, b) {
  if (limpar(a) === limpar(b)) return true;
  const p = palavras(a), q = palavras(b);
  if (!p.size || !q.size) return false;
  let n = 0; for (const w of p) if (q.has(w)) n++;
  const menor = Math.min(p.size, q.size);
  return menor <= 2 ? n === menor && Math.max(p.size, q.size) <= 3 : n >= 3 && n / menor >= 0.6;
}
const RECONHECE = /^(entendo|entendi|compreendo|claro|perfeito|otimo|otima|obrigad[oa]|imagino|certo|legal|maravilha|excelente|show|combinado|sei como|que bom|que legal|faz sentido|boa pergunta|sem problema|com certeza|fico feliz)/;
function aberturaDe(t) { const s = limpar(String(t).split('\n')[0]); const m = RECONHECE.exec(s); return m ? m[1] : s.split(' ').slice(0, 3).join(' '); }

// Lê o que o próprio atendente já escreveu nesta conversa.
function memoriaDe(msgs) {
  const enviadas = msgs.filter(m => m.role === 'assistant').map(m => m.content);
  return { enviadas, perguntas: enviadas.flatMap(perguntasDe), aberturas: enviadas.slice(-6).map(aberturaDe).filter(Boolean) };
}
function textoDaMemoria(m) {
  if (!m.enviadas.length) return '';
  return ['O QUE VOCÊ JÁ DISSE NESTA CONVERSA (nada disso pode voltar, nem com outras palavras)',
    m.perguntas.length ? 'Perguntas já feitas:\n' + m.perguntas.slice(-20).map(p => '- ' + p.slice(0, 180)).join('\n') : '',
    'Começos já usados, comece de outro jeito: ' + [...new Set(m.aberturas)].join('; '),
    'Releia as suas respostas anteriores: se um argumento já apareceu, use outro, ligado ao negócio da pessoa.'].filter(Boolean).join('\n');
}
// [tipo, aviso]. Quanto maior o peso, pior.
function repeticoes(novo, m) {
  const r = [];
  if (m.enviadas.some(e => parecida(novo, e))) r.push([100, 'A mensagem é igual ou quase igual a uma que você já enviou. Escreva outra, com outra ideia.']);
  const ps = perguntasDe(novo);
  for (const p of ps) { const x = m.perguntas.find(q => mesmaPergunta(p, q)); if (x) r.push([30, `A pergunta "${p.slice(0, 160)}" repete esta, já feita: "${x.slice(0, 160)}". Pergunte sobre outra coisa ou termine com um convite, sem pergunta.`]); }
  if (ps.length > 1) r.push([3, 'Há mais de uma pergunta. Deixe só a que mais ajuda a avançar.']);
  const a = aberturaDe(novo);
  if (a && m.aberturas.includes(a)) r.push([1, `O começo "${a}" já foi usado há pouco. Comece de outro jeito, direto no ponto.`]);
  return r;
}
function semPerguntaRepetida(t, m) {
  let s = t;
  for (const p of perguntasDe(t)) if (m.perguntas.some(x => mesmaPergunta(p, x))) s = s.replace(p, '');
  s = s.replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  return limpar(s).split(' ').length >= 5 ? s : t;
}
const peso = r => r.reduce((n, x) => n + x[0], 0);
module.exports = { memoriaDe, textoDaMemoria, repeticoes, semPerguntaRepetida, peso };
