// Outils partagés : envoi et lecture des messages ntfy
const NTFY='https://ntfy.sh';
const ROOT=new URL('./',document.currentScript.src).href; // racine du site
const $=id=>document.getElementById(id);
const NOMS={fils:'ton fils',fille:'ta fille',papa:'papa'};
async function publish(o){
  const r=await fetch(NTFY,{method:'POST',body:JSON.stringify(o)});
  if(!r.ok)throw new Error('ntfy');
}
// Demande de position envoyée à "cible" (sujet), réponses attendues sur "retour" (sujet)
function demande(cible,retour,qui,repondant,titre){
  return publish({topic:cible,title:titre,
    message:'Tu partages ta position 5 minutes ?',priority:5,tags:['round_pushpin','ask-'+qui],
    actions:[
      {action:'view',label:"c'est OK",url:ROOT+'partage.html#to='+retour+'&moi='+repondant+'&de='+qui,clear:true},
      {action:'http',label:"c'est pô OK",url:NTFY+'/'+retour,method:'POST',
       headers:{Title:'=?UTF-8?B?'+btoa(unescape(encodeURIComponent("c'est pô OK")))+'?=',Tags:'no_entry,from-'+repondant},body:"c'est pô OK",clear:true}
    ]});
}
// Lit les réponses de "qui" sur le sujet "topic" (10 dernières minutes)
async function reponses(topic,qui){
  const r=await fetch(NTFY+'/'+topic+'/json?poll=1&since=10m');
  const txt=await r.text();
  return txt.trim().split('\n').filter(Boolean).map(l=>JSON.parse(l))
    .filter(m=>m.event==='message'&&(m.tags||[]).includes('from-'+qui));
}
// Affiche la dernière réponse dans un bloc (status, carte)
function afficher(m,el){
  const t=new Date(m.time*1000).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
  if(m.click&&/^https:\/\/www\.google\.com\/maps\?q=-?[\d.]+,-?[\d.]+$/.test(m.click)){
    const q=m.click.split('q=')[1];
    el.status.textContent=m.title||'Position reçue';
    el.mapbox.style.display='block';
    const src='https://maps.google.com/maps?q='+q+'&z=16&output=embed';
    if(el.map.src!==src)el.map.src=src;
    el.gmaps.href=m.click;
    el.when.textContent='Dernière position : '+t+(m.message?' · '+m.message:'');
    return false;
  }
  el.status.textContent=(m.message||m.title||'')+' ('+t+')';
  return /terminé|pô OK|maintenant/i.test((m.message||'')+(m.title||''));
}
function suivre(topic,qui,el){
  let last=null,timer=null;
  const tick=async(first)=>{
    try{
      const msgs=await reponses(topic,qui);
      if(!msgs.length)return;
      const m=msgs[msgs.length-1];
      if(m.id===last)return;last=m.id;
      if(afficher(m,el)&&!first)clearInterval(timer);
    }catch(e){}
  };
  tick(true);
  return{start(){clearInterval(timer);timer=setInterval(()=>tick(false),5000);setTimeout(()=>clearInterval(timer),7*60*1000)}};
}
function bloc(prefix){
  return{status:$(prefix+'status'),mapbox:$(prefix+'mapbox'),map:$(prefix+'map'),gmaps:$(prefix+'gmaps'),when:$(prefix+'when')};
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
