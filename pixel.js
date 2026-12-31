/* Pixel da Meta (conjunto de dados J2CDIGITAL). Não coleta o que a pessoa digita. */
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;
s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('set','autoConfig',false,'1660506581972433');
fbq('init','1660506581972433');
fbq('track','PageView');
/* Um evento por clique, em todos os botões e links. Vai só o nome do botão, nunca o que a pessoa digita nem o endereço de links do chat. */
(function(){
  function nome(el){return (el.getAttribute('aria-label')||el.textContent||el.id||'botão').replace(/\s+/g,' ').trim().slice(0,80)}
  function custom(ev,n){fbq('trackCustom',ev,{content_name:n})}
  var conversou=false;
  document.addEventListener('click',function(e){
    var el=e.target.closest&&e.target.closest('a[href],button');if(!el||!window.fbq)return;
    var noChat=!!el.closest('#cw'),h=el.tagName==='A'?el.href:'';
    if(/wa\.me\//.test(h))return fbq('track','Contact',{content_name:'WhatsApp'});
    if(/instagram\.com\//.test(h))return fbq('track','Contact',{content_name:'Instagram'});
    if(/tiktok\.com\//.test(h))return fbq('track','Contact',{content_name:'TikTok'});
    if(/^mailto:/.test(h))return fbq('track','Contact',{content_name:'E-mail'});
    if(/\/contratar|\/cliente(\?|$)/.test(h))return custom('CliqueContratarOuEntrar',noChat?'Link no chat':nome(el));
    if(noChat){
      if(el.closest('#cf'))return; /* o envio de mensagem é contado abaixo, uma vez */
      return custom('CliqueBotao',h?'Link no chat':el.id==='cx'?'Fechar o chat':'Opção do chat');
    }
    var chat=el.getAttribute('data-chat');
    if(chat==='agendar')return custom('CliqueAgendar',el.getAttribute('data-servico')||nome(el));
    if(chat!==null||el.id==='fab')return custom('CliqueFalarComIA',nome(el));
    if(el.id==='ctBtn')return custom('CliquePagar',nome(el));
    if(el.id==='ofSim')return custom('CliquePacote','Incluir o pacote');
    if(el.id==='ofNao')return custom('CliquePacote','Seguir só com o plano');
    custom('CliqueBotao',nome(el));
  },true);
  document.addEventListener('submit',function(e){
    if(e.target.id==='cf'&&!conversou&&window.fbq){conversou=true;custom('ConversaComIA','Primeira mensagem')}
  },true);
})();
