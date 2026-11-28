// Langue des pages secondaires : même choix que la page d'accueil (?lang=en ou mémorisé).
(function(){
  var h=document.documentElement, b=document.getElementById('btn-langue'), l='fr';
  try{var p=new URLSearchParams(location.search).get('lang'); if(p==='en'||p==='fr') l=p; else if(localStorage.getItem('tokam-langue')==='en') l='en'}catch(e){}
  function appliquer(x){h.lang=x; if(b){b.textContent=x==='fr'?'EN':'FR'; b.setAttribute('aria-label',x==='fr'?'Read in English':'Lire en français')}
    var t=document.querySelector('meta[name="titre-'+x+'"]'); if(t) document.title=t.content}
  if(b) b.addEventListener('click',function(){l=h.lang==='fr'?'en':'fr'; try{localStorage.setItem('tokam-langue',l)}catch(e){} appliquer(l)});
  appliquer(l);
})();
