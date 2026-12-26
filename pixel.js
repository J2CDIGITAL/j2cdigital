/* Pixel da Meta (conjunto de dados J2CDIGITAL). Não coleta o que a pessoa digita. */
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;
s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('set','autoConfig',false,'1660506581972433');
fbq('init','1660506581972433');
fbq('track','PageView');
document.addEventListener('click',function(e){
  var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;
  if(/wa\.me\//.test(a.href))fbq('track','Contact',{content_name:'WhatsApp'});
  else if(/instagram\.com\//.test(a.href))fbq('track','Contact',{content_name:'Instagram'});
  else if(/\/contratar|\/cliente(\?|$)/.test(a.href))fbq('trackCustom','CliqueContratarOuEntrar');
},true);
