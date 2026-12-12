(() => {
 function enhance(){
 const header=document.querySelector('#site-header header');
 if(!header)return;
 const logo=header.querySelector('.logo');
 header.className='lac';
 header.innerHTML=`<nav aria-label="Navigation principale">
 <button type="button" aria-expanded="false" aria-controls="lac-menu"><i></i>Menu</button>
 <div id="lac-menu" hidden>
 <a href="#le-domaine">Le domaine</a><a href="/terrains.html">Les terrains</a>
 <a href="#style-de-vie">Le style de vie</a><a href="/carte.html">Carte du domaine</a>
 <a href="/contact.html?objet=visite">Demander une visite</a>
 <a href="/client.html">Espace client</a><a href="/admin.html">Espace administrateur</a>
 </div></nav>
 <div class="acces"><a href="/client.html">Espace client</a><a href="/admin.html">Administration</a></div>`;
 header.querySelector('nav').after(logo);
 const button=header.querySelector('button'),panel=document.getElementById('lac-menu');
 function toggle(open){
   panel.hidden=!open;
   button.setAttribute('aria-expanded',String(open));
   button.lastChild.textContent=open?'Fermer':'Menu';
 }
 button.onclick=()=>toggle(panel.hidden);
 document.addEventListener('click',e=>{if(!button.contains(e.target))toggle(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){toggle(false);button.focus()}});
 document.addEventListener('focusin',e=>{if(!header.querySelector('nav').contains(e.target))toggle(false)});
 function landscape(){
 const figure=document.querySelector('.dream-hero-image');
 if(figure)figure.innerHTML='<img src="/assets/rives.svg" width="720" height="660" alt="Illustration de collines boisées au bord du lac"><figcaption>Évocation du paysage de l’Estrie</figcaption>';
 }
 landscape();
 new MutationObserver(landscape).observe(document.getElementById("main"),{childList:true});
 }
 if(document.readyState==='complete')enhance();
 else document.addEventListener('DOMContentLoaded',enhance);
})();
