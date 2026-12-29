'use strict';
const SB='https://rmozeqylsvyiwmfyyiia.supabase.co', KEY='sb_publishable_69q59_FgJb4TzTFbEjJnVA_aXZaF7jp', SK='sucasa-prijava';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const q=encodeURIComponent;
const FAZE=['Upit','Izmjera','Nacrt i ponuda','Ponuda poslana','Dogovoreno','Materijal','Izrada','Montaža','Gotovo'];
const VRSTE=['Izmjera','Nacrt','Krojenje','Izrada','Montaža','Nabava','Ostalo'];
const LJUDI=['Toni','Sonja','Kruno','Siniša'];
const DOB=['Elgrad','Stoliv','Blažić','Schachermayer','Bastler','Iverpan'];
const MVR=['Ploče','Kant','Okovi','LED','Ostalo'], MDOB={'Ploče':'Elgrad','Kant':'Blažić','Okovi':'Schachermayer'};
// što obično slijedi kad posao uđe u fazu: korak, tko, za koliko dana
const DEF={'Upit':['Nazvati i dogovoriti izmjeru','Toni',1],'Izmjera':['Izmjeriti i predati mjere Sonji','Toni',5],'Nacrt i ponuda':['Napraviti nacrt i ponudu','Sonja',4],'Ponuda poslana':['Pitati za ponudu','Toni',3],'Dogovoreno':['Završni nacrt i popis materijala','Sonja',5],'Materijal':['Naručiti ploče, kant i okove','Toni',2],'Izrada':['Izraditi u radioni','Dečki',10],'Montaža':['Dogovoriti datum montaže','Toni',2],'Gotovo':['Zadnji račun i zahvala kupcu','Toni',2]};
const VTKO={'Izmjera':['Toni'],'Nacrt':['Sonja'],'Krojenje':['Kruno','Siniša'],'Izrada':['Kruno','Siniša'],'Montaža':['Kruno','Siniša'],'Nabava':['Toni'],'Ostalo':[]};

/* ---------- datumi ---------- */
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const D=s=>{const[y,m,d]=s.slice(0,10).split('-');return new Date(+y,m-1,+d,12)};
const today=()=>iso(new Date()), add=(s,n)=>{const d=D(s);d.setDate(d.getDate()+n);return iso(d)};
const diff=(a,b)=>Math.round((D(a)-D(b))/864e5), dow=s=>(D(s).getDay()+6)%7, monday=s=>add(s,-dow(s));
const DN=['pon','uto','sri','čet','pet','sub','ned'], DNF=['ponedjeljak','utorak','srijeda','četvrtak','petak','subota','nedjelja'], DNA=['ponedjeljak','utorak','srijedu','četvrtak','petak','subotu','nedjelju'];
const MJ=['siječnja','veljače','ožujka','travnja','svibnja','lipnja','srpnja','kolovoza','rujna','listopada','studenoga','prosinca'];
const kd=s=>`${D(s).getDate()}. ${D(s).getMonth()+1}.`;
const rel=s=>{const n=diff(s,today());return n===0?'danas':n===1?'sutra':n===-1?'jučer':n>1&&n<7?DN[dow(s)]+' '+kd(s):kd(s)};
const locDay=ts=>iso(new Date(ts));
const pl=(n,a,b,c)=>{const x=n%10,y=n%100;return `${n} ${x===1&&y!==11?a:x>1&&x<5&&(y<12||y>14)?b:c}`};
const dana=n=>pl(n,'dan','dana','dana');
const eur=n=>new Intl.NumberFormat('hr-HR',{minimumFractionDigits:2,maximumFractionDigits:2}).format(n)+' €';
const nextWork=s=>{do s=add(s,1);while(dow(s)>5);return s};

/* ---------- prijava i baza ---------- */
let ses=null, refreshing=null, uloga=null, broj=null;
try{ses=JSON.parse(localStorage.getItem(SK)||'null')}catch(e){}
function keep(s){ses=s?{a:s.access_token,r:s.refresh_token,t:Date.now()+(s.expires_in||3600)*1000,m:s.user?.email||ses?.m||''}:null;try{ses?localStorage.setItem(SK,JSON.stringify(ses)):localStorage.removeItem(SK)}catch(e){}}
async function auth(grant,body){
  const r=await fetch(`${SB}/auth/v1/token?grant_type=${grant}`,{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify(body)});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error('auth'),{status:r.status});keep(j);
}
function renew(){
  // druga kartica je možda već obnovila prijavu
  try{const s=JSON.parse(localStorage.getItem(SK)||'null');if(s&&s.r!==ses.r&&s.t>Date.now()+60000){ses=s;return Promise.resolve()}}catch(e){}
  return refreshing||=auth('refresh_token',{refresh_token:ses.r}).catch(e=>{if([400,401,403].includes(e.status)){keep(null);showLogin('Prijavi se ponovno.')}throw e}).finally(()=>{refreshing=null});
}
async function raw(path,o={},again){
  if(!ses)throw Error('prijava');if(ses.t<Date.now()+60000)await renew();
  const r=await fetch(SB+path,{...o,headers:{apikey:KEY,Authorization:'Bearer '+ses.a,...o.headers}});
  if(r.status===401&&!again){await renew();return raw(path,o,true)}
  if(!r.ok)throw Object.assign(Error('baza'),{status:r.status});return r;
}
async function api(path,o={}){const r=await raw('/rest/v1/'+path,{...o,headers:{'Content-Type':'application/json',...o.headers}});const t=await r.text();return t?JSON.parse(t):null}
const ins=(t,b,up)=>api(t+(up?'?on_conflict='+up:''),{method:'POST',headers:{Prefer:(up?'resolution=merge-duplicates,':'')+'return=representation'},body:JSON.stringify(b)});
// izmjena mora pogoditi redak, inače prava ne daju i javljamo grešku
const upd=async(t,id,b)=>{const r=await api(`${t}?id=eq.${q(id)}`,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify(b)});if(!r?.length)throw Error('prava');return r};
const del=async(t,id)=>{const r=await api(`${t}?id=eq.${q(id)}`,{method:'DELETE',headers:{Prefer:'return=representation'}});if(!r?.length)throw Error('prava')};
function showLogin(m){$('#login').hidden=false;$('#app').hidden=true;$('#lmsg').textContent=m||'';if($('#dlg').open)$('#dlg').close()}
$('#lform').addEventListener('submit',async e=>{e.preventDefault();const b=$('#lbtn');b.disabled=true;$('#lmsg').textContent='Prijavljujem…';
  try{await auth('password',{email:$('#lmail').value.trim(),password:$('#lpass').value});$('#lpass').value='';$('#lmsg').textContent='';await start()}
  catch(x){$('#lmsg').textContent=x.status===400?'Mail ili lozinka nisu točni.':x.status===429?'Previše pokušaja. Pričekaj malo pa pokušaj ponovno.':'Prijava nije uspjela. Provjeri internet.'}b.disabled=false});

const S={posao:[],raspored:[],materijal:[],biljeska:[],slika:[],poruka:[],ponuda:[],naplata:[],postavka:[]};
const ured=()=>uloga==='vlasnik'||uloga==='dizajn', gazda=()=>uloga==='vlasnik';
const ja=()=>uloga==='vlasnik'?'Toni':uloga==='dizajn'?'Sonja':(()=>{try{return localStorage.getItem('sucasa-ja')||'Radiona'}catch(e){return'Radiona'}})();
const P=id=>S.posao.find(p=>p.id===id);
const setg=k=>S.postavka.find(x=>x.kljuc===k)?.vrijednost||'';
let loading=null, later=false;
async function load(){
  if(loading){later=true;return loading}
  loading=(async()=>{do{later=false;
    const n=await api('rpc/stanje_broj',{method:'POST',body:'{}'});
    const t={posao:'order=created_at.desc',raspored:`datum=gte.${add(today(),-120)}&order=datum,sat,created_at`,materijal:'order=created_at.desc',biljeska:'order=created_at.desc',slika:'order=created_at.desc'};
    if(ured())Object.assign(t,{poruka:'order=created_at.desc',ponuda:'',postavka:''});if(gazda())t.naplata='';
    const ks=Object.keys(t),rs=await Promise.all(ks.map(k=>api(`${k}?select=*&${t[k]}`)));
    ks.forEach((k,i)=>{S[k]=rs[i]||[]});broj=n;
  }while(later)})().finally(()=>{loading=null});
  return loading;
}
async function start(){
  uloga=await api('rpc/moja_uloga',{method:'POST',body:'{}'});
  if(!uloga){keep(null);return showLogin('Ovaj mail nema pristup.')}
  $('#login').hidden=true;$('#app').hidden=false;document.body.classList.toggle('rad',!ured());
  await load();render(true);
}
async function save(fn,msg,undo){
  try{await fn()}catch(e){if(!ses)return false;toast(e.message==='prava'||e.status===403||e.status===401?'Za ovo nemaš pristup.':'Nije spremljeno. Provjeri internet pa pokušaj ponovno.');return false}
  if(msg)toast(msg,undo);
  try{await load();render()}catch(e){toast('Spremljeno, ali prikaz se nije osvježio.')}
  return true;
}
setInterval(async()=>{if(!ses||!uloga||document.hidden||loading)return;
  try{const n=await api('rpc/stanje_broj',{method:'POST',body:'{}'});if(n!==broj){await load();render()}}catch(e){}},15000);
document.addEventListener('visibilitychange',async()=>{if(!document.hidden&&ses&&uloga){try{await load();render()}catch(e){}}});

let tt;function toast(m,undo,lab='Vrati'){const t=$('#toast');t.innerHTML=`<span>${esc(m)}</span>`;if(undo){const b=document.createElement('button');b.textContent=lab;b.onclick=()=>{t.className='';undo()};t.append(b)}t.className='on';clearTimeout(tt);tt=setTimeout(()=>{t.className=''},undo?7000:3500)}

/* ---------- logika ---------- */
const active=()=>S.posao.filter(p=>!p.arhiva);
const short=p=>p?p.kupac+(p.posao?' – '+p.posao:''):'';
const evs=id=>S.raspored.filter(r=>r.posao_id===id);
const future=(id,v)=>evs(id).filter(r=>!r.gotovo&&r.datum>=today()&&(!v||v.includes(r.vrsta)));
const mats=id=>S.materijal.filter(m=>m.posao_id===id);
const tkoText=a=>a?.length?a.join(', '):'';

function javi(){ // kome se treba javiti i zašto
  const t=today(),out=[];if(!ured())return out;
  for(const p of active()){
    if(p.tiho_do&&p.tiho_do>t)continue;
    const por=S.poruka.filter(x=>x.posao_id===p.id), last=por[0]?locDay(por[0].created_at):null, since=por.filter(x=>locDay(x.created_at)>=p.faza_od), d=diff(t,p.faza_od), dl=last?diff(t,last):999;
    const ev=S.raspored.find(r=>r.posao_id===p.id&&!r.gotovo&&(r.vrsta==='Montaža'||r.vrsta==='Izmjera')&&r.datum>t&&r.datum<=nextWork(t));
    if(ev&&pali('termin')&&!por.some(x=>x.razlog==='termin'&&diff(t,locDay(x.created_at))<4)){out.push({p,r:'termin',ev,zasto:`${ev.vrsta} je ${rel(ev.datum)}${ev.sat?' u '+ev.sat:''}`,n:0});continue}
    const nap=S.naplata.find(x=>x.posao_id===p.id);
    if(nap&&pali('naplata')&&+nap.ostalo>0&&nap.rok&&diff(t,nap.rok)>=3&&(!last||dl>=4)){out.push({p,r:'naplata',nap,zasto:`Uplata kasni ${dana(diff(t,nap.rok))}`,n:1});continue}
    if(p.faza==='Upit'&&(since.length?dl>=5:d>=1))out.push({p,r:'upit',zasto:since.length?`Zadnja poruka prije ${dana(dl)}`:`Upit čeka ${dana(d)}`,n:2});
    else if(p.faza==='Ponuda poslana'){const k=since.filter(x=>x.razlog==='ponuda'||x.razlog==='ponuda2').length;
      if(k===0&&d>=3)out.push({p,r:d>=10?'ponuda2':'ponuda',zasto:`Ponuda poslana prije ${dana(d)}, nema odgovora`,n:3});
      else if(k===1&&d>=10&&dl>=5)out.push({p,r:'ponuda2',zasto:`Ponuda poslana prije ${dana(d)}, i dalje nema odgovora`,n:3})}
    else if(p.faza==='Gotovo'&&d>=1&&d<=30&&!(nap&&+nap.ostalo>0)&&!por.some(x=>x.razlog==='recenzija'))out.push({p,r:'recenzija',zasto:`Gotovo prije ${dana(d)}, zamoli za recenziju`,n:5});
    else if(['Dogovoreno','Materijal','Izrada'].includes(p.faza)&&Math.min(d,dl)>=14)out.push({p,r:'stanje',zasto:`Bez poruke ${dana(Math.min(d,dl))}`,n:4});
  }
  return out.filter(x=>pali(x.r==='ponuda2'?'ponuda':x.r)).sort((a,b)=>a.n-b.n||(a.p.faza_od<b.p.faza_od?-1:1));
}
const IMER={upit:'Prvi dogovor',ponuda:'Pitaj za ponudu',ponuda2:'Zadnji put za ponudu',termin:'Potvrdi dolazak',naplata:'Podsjeti na uplatu',recenzija:'Zamoli za recenziju',stanje:'Javi kako stoji posao'};
function tekst(r,p,x={}){
  const s=uloga==='dizajn'?'Sonja':'Toni',a=`Pozdrav, ovdje ${s} iz SuCasa Designa. `;
  const ev=x.ev||S.raspored.find(e=>e.posao_id===p.id&&!e.gotovo&&e.datum>=today()&&(e.vrsta==='Montaža'||e.vrsta==='Izmjera')), nap=x.nap||S.naplata.find(n=>n.posao_id===p.id), link=setg('recenzija');
  return a+({
    upit:'Hvala na upitu. Kada Vam odgovara da se čujemo ili da dođemo pogledati prostor i uzeti mjere?',
    ponuda:'Jeste li stigli pogledati ponudu? Ako želite nešto promijeniti ili imate pitanja, slobodno mi se javite.',
    ponuda2:'Samo provjeravam je li Vam ponuda još aktualna. Ako ste odlučili drugačije, nema problema, samo mi javite.',
    termin:!ev?'Javljam se zbog dogovora za dolazak. Koji Vam dan odgovara?':ev.vrsta==='Montaža'?`Dolazimo na montažu u ${DNA[dow(ev.datum)]} ${kd(ev.datum)}${ev.sat?' oko '+ev.sat+' sati':''}. Molim Vas da do tada oslobodite prostor gdje ide namještaj. Ako Vam nešto iskrsne, javite mi.`:`Dolazim uzeti mjere u ${DNA[dow(ev.datum)]} ${kd(ev.datum)}${ev.sat?' oko '+ev.sat+' sati':''}. Ako Vam nešto iskrsne, javite mi.`,
    naplata:`Prema našoj evidenciji ostalo je za platiti još ${nap&&nap.ostalo?eur(+nap.ostalo):''}${nap?.rok?`, a rok je bio ${kd(nap.rok)}`:'.'} Ako ste već uplatili, zanemarite ovu poruku. Ako niste, možete li mi javiti kada planirate?`,
    recenzija:`Hvala Vam još jednom na povjerenju. Ako ste zadovoljni, puno bi nam značila kratka recenzija na Googleu.${link?' Ovdje je poveznica: '+link:''}`,
    stanje:{'Dogovoreno':'Samo da Vam javim da radimo na završnom nacrtu. ','Materijal':'Samo da Vam javim da smo u nabavi materijala. ','Izrada':'Samo da Vam javim da je Vaš namještaj u izradi. '}[p.faza]?({'Dogovoreno':'Samo da Vam javim da radimo na završnom nacrtu. ','Materijal':'Samo da Vam javim da smo u nabavi materijala. ','Izrada':'Samo da Vam javim da je Vaš namještaj u izradi. '}[p.faza]+'Čim budem znao termin montaže, javim Vam se.').replace('znao',s==='Sonja'?'znala':'znao'):'Samo da Vam javim kako stojimo. '
  }[r]||'');
}
function provjere(){ // što aplikacija sama primijeti
  const t=today(),o=[];
  for(const b of S.biljeska)if(b.vrsta==='problem'&&!b.rijeseno&&P(b.posao_id)&&!P(b.posao_id).arhiva)o.push({p:P(b.posao_id),t:b.tekst,s:`Javlja ${b.tko||'radiona'}`,c:'r',lab:'Problem',rij:b.id,n:0});
  for(const p of active()){
    const ev=evs(p.id),m=mats(p.id),fali=m.filter(x=>x.status!=='Stiglo'),mont=future(p.id,['Montaža'])[0],izr=future(p.id,['Krojenje','Izrada'])[0],prvi=[mont,izr].filter(Boolean).sort((a,b)=>a.datum<b.datum?-1:1)[0];
    if(prvi&&fali.length&&diff(prvi.datum,t)<=7)o.push({p,t:`${prvi.vrsta} je ${rel(prvi.datum)}, a ${pl(fali.length,'stvar još nije stigla','stvari još nisu stigle','stvari još nije stiglo')}`,c:'r',lab:'Materijal',n:1});
    if(p.do_kada&&p.do_kada<t&&p.faza!=='Gotovo')o.push({p,t:p.korak||'Sljedeći korak',s:`${p.tko}, rok je bio ${kd(p.do_kada)}`,c:'w',lab:'Kasni',n:2});
    if(p.rok&&FAZE.indexOf(p.faza)<8&&diff(p.rok,t)<=7&&!mont)o.push({p,t:`Obećano kupcu do ${kd(p.rok)}, a montaža nije u rasporedu`,c:'r',lab:'Rok',n:1});
    for(const [f,v] of [['Izmjera','Nacrt i ponuda'],['Montaža','Gotovo']])if(p.faza===f&&ev.some(r=>r.vrsta===f&&r.gotovo&&r.datum>=p.faza_od)&&!ev.some(r=>r.vrsta===f&&!r.gotovo))o.push({p,t:f==='Izmjera'?'Izmjereno, može Sonji na nacrt':'Montaža je gotova',c:'g',lab:'Dalje',faza:v,n:1.5});
    if((p.faza==='Izrada'||p.faza==='Montaža')&&!ev.some(r=>!r.gotovo)&&!ev.some(r=>r.vrsta===p.faza&&r.gotovo))o.push({p,t:`${p.faza} nema termin u rasporedu`,c:'w',lab:'Termin',ter:p.faza,n:3});
    if(p.faza==='Materijal'&&m.length&&!fali.length)o.push({p,t:'Sav materijal je stigao, može u izradu',c:'g',lab:'Dalje',faza:'Izrada',n:1.5});
  }
  for(const x of S.materijal)if(x.status==='Naručeno'&&x.stize&&x.stize<t&&(!x.posao_id||P(x.posao_id)&&!P(x.posao_id).arhiva))o.push({p:P(x.posao_id),t:`${x.naziv} je trebalo stići ${kd(x.stize)}`,s:x.dobavljac,c:'w',lab:'Dostava',n:2,mat:1});
  const stari=S.raspored.filter(r=>!r.gotovo&&r.datum<t&&(!r.posao_id||P(r.posao_id)&&!P(r.posao_id).arhiva));
  for(const r of stari)o.push({p:P(r.posao_id),t:`${r.vrsta}${r.opis?': '+r.opis:''} od ${kd(r.datum)} nije označeno kao gotovo`,s:tkoText(r.tko),c:'w',lab:'Raspored',ev:r.id,n:2});
  return o.filter(x=>['Materijal','Dostava'].includes(x.lab)?pali('materijal'):['Kasni','Rok','Termin','Raspored'].includes(x.lab)?pali('rok'):true).sort((a,b)=>a.n-b.n);
}

/* ---------- prikaz ---------- */
const G={kuhinja:'<path d="M3 4h18v5H3zM3 13h18v7H3zM9 4v5M15 4v5M12 13v7M7 16v1M17 16v1"/>',ormar:'<rect x="4" y="3" width="16" height="17" rx="1.5"/><path d="M12 3v17M9.5 10.500v3M14.500 10.500v3M6 20v1.500M18 20v1.500"/>',komoda:'<rect x="5" y="4" width="14" height="8" rx="1"/><path d="M3 15h18v4H3zM9 15v4M15 15v4"/>',stan:'<path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6"/>',kupaona:'<path d="M4 11h16v2a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM8 11V6a2.500 2.500 0 0 1 5 0M9 18v3M15 18v3"/>',stol:'<path d="M3 8h18M5 8v11M19 8v11M5 13h14"/>',hodnik:'<path d="M12 8a2 2 0 1 1 2-2M12 8v2l8 6H4l8-6"/>',kutija:'<path d="M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8"/>',
Izmjera:'<path d="M3 16L16 3l5 5L8 21zM7 12l2 2M10 9l2 2M13 6l2 2"/>',Nacrt:'<path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4"/>',Krojenje:'<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.200 2.200M16.200 16.200l2.200 2.200M18.400 5.600l-2.200 2.200M7.800 16.200l-2.200 2.200"/>',Izrada:'<path d="M14 4l6 6-3 3-6-6zM12.500 8.500L4 17l3 3 8.500-8.500"/>','Montaža':'<path d="M2 6h12v11H2zM14 10h4l4 4v3h-8M7 19.500a1.800 1.800 0 1 0 0-.1M18 19.500a1.800 1.800 0 1 0 0-.1"/>',Nabava:'<path d="M3 4h3l2 11h10l2-8H7M9 19.500v.1M17 19.500v.1"/>',Ostalo:'<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
novac:'<path d="M17 7a6 6 0 1 0 0 10M4 10.500h8M4 13.500h8"/>',zvijezda:'<path d="M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z"/>',papir:'<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>',telefon:'<path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1z"/>',paz:'<path d="M12 3a6 6 0 0 0-6 6v4l-2 4h16l-2-4V9a6 6 0 0 0-6-6zM10 20h4"/>',upoz:'<path d="M12 4l9 16H3zM12 10v4M12 17v.1"/>',kvaka:'<path d="M5 12l5 5L20 7"/>',mail:'<path d="M3 6h18v12H3zM3 7l9 7 9-7"/>'};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${G[k]||G.kutija}</svg>`;
const vrstaPosla=p=>{const t=(p?p.posao+' '+p.kupac:'').toLowerCase();return /stan\b/.test(t)?'stan':/kuhinj/.test(t)?'kuhinja':/kupaon/.test(t)?'kupaona':/hodnik|predsob/.test(t)?'hodnik':/komod|tv|dnevni/.test(t)?'komoda':/ormar|garderob/.test(t)?'ormar':/stol/.test(t)?'stol':'kutija'};
const tile=(k,c='')=>`<span class="tile ${c}">${svg(k)}</span>`;
const steps=p=>{const i=FAZE.indexOf(p.faza);return `<span class="steps" role="img" aria-label="Faza ${i+1} od 9: ${p.faza}">${FAZE.map((_,k)=>`<i class="${k<i?'on':k===i?'on cur':''}"></i>`).join('')}</span>`};
const ugaseno=()=>setg('ugaseno').split(',').filter(Boolean), pali=k=>!ugaseno().includes(k);

const IC={tjedan:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',poslovi:'<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="11" rx="1.5"/><rect x="17" y="4" width="4" height="7" rx="1.5"/>',javi:'<path d="M20 15a3 3 0 0 1-3 3H9l-5 3V7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3z"/>',materijal:'<path d="M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8"/>',danas:'<path d="M4 12l5 5L20 6"/>',pazi:G.paz};
let wk=monday(dow(today())===6?add(today(),1):today()), sel=dow(today())===6?add(today(),1):today(), ffilt='', find='', mfilt='Treba', arh=false, drafts={}, showAll=false;
const who=a=>`<span class="who">${(a||[]).map(x=>`<i title="${esc(x)}">${esc(x.slice(0,2))}</i>`).join('')}</span>`;
const cls=v=>v==='Montaža'?'solid':v==='Izrada'||v==='Krojenje'?'izr':'';
function evHTML(r){const p=P(r.posao_id);return `<button class="ev ${r.gotovo?'done':cls(r.vrsta)}" data-a="ev" data-id="${r.id}" ${ured()?'draggable="true"':''}><small><span class="vr">${svg(r.vrsta)}${esc(r.vrsta)}${r.sat?' <b>'+esc(r.sat)+'</b>':''}</span></small><strong>${esc(p?p.kupac:r.opis)}</strong>${p&&(r.opis||p.posao)?`<small>${esc(r.opis||p.posao)}</small>`:''}${r.tko.length?who(r.tko):''}</button>`}
function weekHTML(){
  const t=today(),days=[0,1,2,3,4,5].map(i=>add(wk,i));if(!days.includes(sel))sel=days.includes(t)?t:days[0];
  const by=d=>S.raspored.filter(r=>r.datum===d&&(!r.posao_id||P(r.posao_id)));
  const cur=wk===monday(t)?'Ovaj tjedan':wk===add(monday(t),7)?'Idući tjedan':'Tjedan';
  return `<div class="whead"><h2>${cur}, ${kd(wk)} – ${kd(add(wk,5))}</h2>${ured()?'<button class="btn plan" data-a="plan">Pošalji plan</button>':''}${wk!==monday(t)?'<button class="btn ghost" data-a="wtoday">Danas</button>':''}<button class="arrow" data-a="w" data-n="-7" aria-label="Prethodni tjedan">‹</button><button class="arrow" data-a="w" data-n="7" aria-label="Sljedeći tjedan">›</button></div>
  <div class="strip">${days.map(d=>`<button data-a="sel" data-d="${d}" aria-pressed="${d===sel}" aria-label="${DNF[dow(d)]} ${kd(d)}">${DN[dow(d)]}<b>${D(d).getDate()}</b>${by(d).length?'<i></i>':''}</button>`).join('')}</div>
  <div class="week">${days.map(d=>{const l=by(d);return `<section class="day ${d===t?'today':''} ${d===sel?'sel':''}" data-d="${d}"><header><b>${d===t?'Danas':DNF[dow(d)][0].toUpperCase()+DNF[dow(d)].slice(1)}</b><span>${kd(d)}</span></header>${l.map(evHTML).join('')}${ured()?`<button class="plus" data-a="novi-ev" data-d="${d}">+ Dodaj</button>`:l.length?'':'<p class="empty">Ništa u planu.</p>'}</section>`}).join('')}</div>`;
}
function glavno(){ // najvažnija stvar dana i jedan gumb za nju
  const t=today(),pb=S.biljeska.find(b=>b.vrsta==='problem'&&!b.rijeseno&&P(b.posao_id)&&!P(b.posao_id).arhiva),j=ured()?javi().length:0;
  const m=S.raspored.filter(r=>r.vrsta==='Montaža'&&!r.gotovo&&r.datum>=t&&r.datum<=nextWork(t)&&P(r.posao_id)).sort((a,b)=>a.datum<b.datum?-1:1),fa=r=>mats(r.posao_id).filter(x=>x.status!=='Stiglo').length,mf=m.find(fa);
  if(pb)return{a:`${P(pb.posao_id).kupac}: javljen je problem.`,b:pb.tekst.length>70?pb.tekst.slice(0,67)+'…':pb.tekst,l:'Otvori posao',h:'#posao/'+pb.posao_id};
  if(mf){const n=fa(mf);return{a:`${mf.datum===t?'Danas':DN[dow(mf.datum)]===DN[dow(add(t,1))]?'Sutra':'U '+DNA[dow(mf.datum)]} je montaža.`,b:`${pl(n,'stvar još nije stigla','stvari još nisu stigle','stvari još nije stiglo')} (${P(mf.posao_id).kupac}).`,l:'Pogledaj što fali',h:'#posao/'+mf.posao_id}}
  if(m[0]&&m[0].datum===t)return{a:`Danas je montaža.`,b:short(P(m[0].posao_id))+(m[0].sat?', u '+m[0].sat:'')+'.',l:'Otvori posao',h:'#posao/'+m[0].posao_id};
  if(j)return{a:`${pl(j,'kupac čeka','kupca čekaju','kupaca čeka')} odgovor.`,b:j===1?'Poruka je već napisana.':'Poruke su već napisane.',l:'Pregledaj poruke',h:'#javi'};
  if(!S.raspored.some(r=>r.datum>=t&&!r.gotovo))return{a:'Raspored je prazan.',b:'Upiši prvi termin i vidiš cijeli tjedan.',l:'Dodaj termin',a2:'novi-ev'};
  return{a:'Sve je pod kontrolom.',b:'Nitko ne čeka i ništa ne kasni.',l:'Otvori poslove',h:'#poslovi'};
}
const UG=['Dogovoreno','Materijal','Izrada','Montaža'];
function brojke(){const ac=active(),ug=ac.filter(p=>UG.includes(p.faza)),pn=ug.map(p=>S.ponuda.find(x=>x.posao_id===p.id)).filter(x=>x?.iznos!=null);return{u:ug.length,v:ac.filter(p=>p.faza==='Ponuda poslana').length,z:pn.reduce((a,x)=>a+ +x.iznos,0),ok:pn.length<ug.length||pn.some(x=>/okvir/i.test(x.napomena))}}
const eur0=n=>new Intl.NumberFormat('hr-HR',{maximumFractionDigits:0}).format(n)+' €';
const dat=()=>{const t=today();return `${DNF[dow(t)][0].toUpperCase()+DNF[dow(t)].slice(1)}, ${D(t).getDate()}. ${MJ[D(t).getMonth()]}`};
function heroHTML(){const g=glavno(),b=brojke(),t=today(),dn=S.raspored.filter(r=>r.datum===t&&(!r.posao_id||P(r.posao_id))).length;
  return `<section class="hero"><div class="ht"><p>${dat()}</p><h1>${esc(g.a)} <span>${esc(g.b)}</span></h1><div class="tools">${g.h?`<a class="btn light" href="${g.h}">${esc(g.l)}</a>`:`<button class="btn light" data-a="${g.a2}">${esc(g.l)}</button>`}<button class="btn glass" data-a="novi-posao">Novi posao</button></div></div>
  <dl class="nums"><div><dd>${b.u}</dd><dt>u poslu</dt></div><div><dd>${b.v}</dd><dt>${b.v===1?'ponuda čeka':b.v>1&&b.v<5?'ponude čekaju':'ponuda čeka'}</dt></div><div><dd>${dn}</dd><dt>danas u planu</dt></div></dl></section>`}
function pipeHTML(){const ac=active(),g=[['Upiti',['Upit','Izmjera']],['Ponude',['Nacrt i ponuda','Ponuda poslana']],['Dogovoreno',['Dogovoreno']],['Izrada',['Materijal','Izrada']],['Montaža',['Montaža']]].map(([n,f])=>[n,ac.filter(p=>f.includes(p.faza)).length]),mx=Math.max(1,...g.map(x=>x[1])),b=brojke();
  return `<section class="sec"><header><h2>Dogovoreni poslovi</h2></header><div class="card pipe"><div><strong class="huge">${eur0(b.z)}</strong><small>${b.ok?'okvirno, ':''}${pl(b.u,'posao','posla','poslova')} od dogovora do montaže</small></div><div class="bars" role="img" aria-label="${g.map(x=>x[0]+': '+x[1]).join(', ')}">${g.map(([n,c],i)=>`<div><b>${c}</b><i class="${i>1?'on':''}" style="height:${Math.round(c/mx*84)+4}px"></i><span>${n}</span></div>`).join('')}</div></div></section>`}
const LIK={Problem:['upoz','r'],Materijal:['kutija','r'],Rok:['Ostalo','r'],Kasni:['Ostalo','w'],Termin:['Izmjera','w'],Raspored:['Ostalo','w'],Dostava:['Montaža','w'],Dalje:['kvaka','g']};
const inic=n=>n.split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
const provRow=x=>`<div class="row">${tile(...LIK[x.lab])}<div><strong>${esc(x.p?x.p.kupac:'')}</strong><small>${esc(x.t)}${x.s?` (${esc(x.s)})`:''}</small></div>${!ured()?'':x.rij?`<button class="btn" data-a="rijeseno" data-id="${x.rij}">Riješeno</button>`:x.faza?`<button class="btn" data-a="faza" data-id="${x.p.id}" data-f="${esc(x.faza)}">Prebaci</button>`:x.ter?`<button class="btn" data-a="novi-ev" data-p="${x.p.id}" data-v="${x.ter}">Zakaži</button>`:x.ev?`<button class="btn" data-a="ev" data-id="${x.ev}">Otvori</button>`:x.mat?`<a class="btn" href="#materijal">Otvori</a>`:`<a class="btn" href="#posao/${x.p.id}">Otvori</a>`}</div>`;
function vTjedan(){
  const t=today(),pr=provjere(),mine=active().filter(p=>p.tko===ja()&&p.korak).sort((a,b)=>(b.vazno-a.vazno)||((a.do_kada||'9')<(b.do_kada||'9')?-1:1)),jv=javi();
  return `${heroHTML()}
  ${weekHTML()}
  <div class="cols mas">
  <section class="sec"><header><h2>Treba riješiti</h2>${pr.length>5?`<button class="btn ghost" data-a="sve">${showAll?'Manje':'Svih '+pr.length}</button>`:''}</header><div class="list">${(showAll?pr:pr.slice(0,5)).map(provRow).join('')||'<p class="empty">Ništa ne kasni i ništa ne fali.</p>'}</div></section>
  ${pipeHTML()}
  <section class="sec"><header><h2>Tvoji sljedeći koraci</h2></header><div class="list">${mine.slice(0,8).map(p=>`<a class="row" href="#posao/${p.id}">${tile(vrstaPosla(p))}<div><strong>${esc(p.korak)}</strong><small>${esc(short(p))}</small></div>${p.do_kada?`<span class="tag ${p.do_kada<t?'r':p.do_kada===t?'w':''}">${rel(p.do_kada)}</span>`:p.vazno?'<span class="tag w">važno</span>':''}</a>`).join('')||'<p class="empty">Nemaš otvorenih koraka.</p>'}</div></section>
  <section class="sec"><header><h2>Javi se kupcima</h2>${jv.length?'<a class="btn ghost" href="#javi">Sve poruke</a>':''}</header><div class="list">${jv.slice(0,5).map(x=>`<a class="row" href="#javi"><span class="av">${esc(inic(x.p.kupac))}</span><div><strong>${esc(x.p.kupac)}</strong><small>${esc(x.zasto)}</small></div><span class="btn sm">Poruka</span></a>`).join('')||'<p class="empty">Nitko ne čeka poruku.</p>'}</div></section>${dogHTML()}</div>`;
}
function dogHTML(){ // što se zadnje dogodilo
  const l=[...S.poruka.map(x=>({t:x.created_at,k:'mail',a:`${IMER[x.razlog]||'Poruka'}`,p:x.posao_id,w:x.tko})),...S.biljeska.filter(b=>b.vrsta==='tijek').map(x=>({t:x.created_at,k:'kvaka',a:x.tekst.split('. Sljedeće')[0],p:x.posao_id,w:x.tko})),...S.raspored.filter(r=>r.gotovo&&r.gotovo_at).map(r=>({t:r.gotovo_at,k:r.vrsta,a:`${r.vrsta} gotovo`,p:r.posao_id,w:r.gotovo_tko,o:r.opis}))].sort((a,b)=>a.t<b.t?1:-1).slice(0,5);
  return l.length?`<section class="sec"><header><h2>Zadnje riješeno</h2></header><div class="list">${l.map(x=>`<a class="row" href="${x.p?'#posao/'+x.p:'#tjedan'}">${tile(x.k,'g')}<div><strong>${esc(P(x.p)?.kupac||x.o||'')}</strong><small>${esc(x.a)}${x.w?', '+esc(x.w):''}</small></div><small>${rel(locDay(x.t))}</small></a>`).join('')}</div></section>`:''}
const PAZI=[['upit','telefon','Upiti bez odgovora','Kad upit čeka dan, pripremi prvu poruku kupcu.'],['ponuda','papir','Ponude bez odgovora','Podsjeti kupca nakon 3 dana i još jednom nakon 10.'],['termin','Montaža','Potvrda dolaska','Dan prije montaže ili izmjere pripremi poruku s terminom.'],['materijal','kutija','Materijal prije montaže','Upozori ako nešto nije stiglo, a termin je blizu.'],['rok','Ostalo','Rokovi i raspored','Javi kad korak kasni ili posao nema termin.'],['stanje','mail','Kupci koji čekaju','Ako nema poruke 14 dana, predloži da javiš dokle je posao.'],['naplata','novac','Uplate','Pristojan podsjetnik 3 dana nakon roka.'],['recenzija','zvijezda','Google recenzija','Dan nakon završetka zamoli kupca za recenziju.']];
function vPazi(){const j=javi(),pr=provjere(),c={materijal:pr.filter(x=>['Materijal','Dostava'].includes(x.lab)).length,rok:pr.filter(x=>['Kasni','Rok','Termin','Raspored'].includes(x.lab)).length};for(const x of j){const k=x.r==='ponuda2'?'ponuda':x.r;c[k]=(c[k]||0)+1}
  const l=PAZI.filter(x=>gazda()||x[0]!=='naplata');
  return `<div class="top"><div><p class="date">Podsjetnici</p><h1>Aplikacija pazi. <span>Ti samo potvrdiš.</span></h1></div></div><div class="auto">${l.map(([k,i,n,o])=>{const on=pali(k);return `<section class="card ${on?'':'off'}"><header>${tile(i,on?'full':'')}<button class="sw" role="switch" aria-checked="${on}" aria-label="${n}" data-a="pazi" data-k="${k}" ${gazda()?'':'disabled'}></button></header><h3>${n}</h3><p>${o}</p><footer>${on?c[k]?`<b>${c[k]}</b> ${['materijal','rok'].includes(k)?'za provjeriti':'čeka poruku'}`:'Trenutno sve u redu':'Ugašeno'}</footer></section>`}).join('')}</div>`}
function jobHTML(p){const f=future(p.id)[0],fa=mats(p.id).filter(m=>m.status!=='Stiglo').length,t=today(),pb=S.biljeska.some(b=>b.posao_id===p.id&&b.vrsta==='problem'&&!b.rijeseno);
  return `<a class="job" href="#posao/${p.id}" data-job="${p.id}" ${ured()?'draggable="true"':''}><span class="jh">${tile(vrstaPosla(p))}<span><strong>${esc(p.kupac)}</strong><span>${esc([p.posao,p.mjesto!=='Osijek'?p.mjesto:''].filter(Boolean).join(', '))}</span></span></span>${steps(p)}${p.korak&&ured()?`<span class="k">${esc(p.tko)}: ${esc(p.korak)}</span>`:''}<footer>${pb?'<span class="tag r">problem</span>':''}${p.vazno?'<span class="tag w">važno</span>':''}${p.do_kada&&ured()?`<span class="tag ${p.do_kada<t?'r':''}">${rel(p.do_kada)}</span>`:''}${f?`<span class="tag g">${esc(f.vrsta.toLowerCase())} ${rel(f.datum)}</span>`:''}${fa?`<span class="tag">fali ${fa}</span>`:''}</footer></a>`}
function vPoslovi(){
  const m=p=>!find||(p.kupac+' '+p.posao+' '+p.mjesto+' '+p.telefon).toLocaleLowerCase('hr').includes(find.toLocaleLowerCase('hr'));
  const src=S.posao.filter(p=>p.arhiva===arh&&m(p)),c=f=>src.filter(p=>p.faza===f);
  const fz=ured()?FAZE:FAZE.slice(4), list=(ffilt?c(ffilt):src.filter(p=>fz.includes(p.faza))).sort((a,b)=>(b.vazno-a.vazno)||FAZE.indexOf(a.faza)-FAZE.indexOf(b.faza));
  return `<div class="top"><div><p class="date">${arh?'Završeni poslovi':'Od upita do montaže'}</p><h1>${arh?'Arhiva':`${pl(active().length,'otvoren posao','otvorena posla','otvorenih poslova')}`}</h1></div><div class="tools">${ured()?`<button class="btn" data-a="arh">${arh?'Otvoreni poslovi':'Arhiva'}</button><button class="btn main" data-a="novi-posao">Novi posao</button>`:''}</div></div>
  <input type="search" id="find" placeholder="Traži kupca ili posao" aria-label="Traži kupca ili posao" value="${esc(find)}" style="max-width:420px;margin-bottom:16px;background:var(--card)">
  ${arh?`<div class="cols">${src.map(jobHTML).join('')||'<p class="empty">Arhiva je prazna.</p>'}</div>`:`<div class="board">${fz.map(f=>`<section class="lane" data-f="${f}"><header><b>${f}</b><span>${c(f).length||''}</span></header>${c(f).sort((a,b)=>b.vazno-a.vazno).map(jobHTML).join('')}</section>`).join('')}</div>
  <div class="jobs"><div class="chips" style="margin-bottom:4px"><button class="chip" data-a="ff" data-f="" aria-pressed="${!ffilt}">Svi ${src.filter(p=>fz.includes(p.faza)).length}</button>${fz.filter(f=>c(f).length||f===ffilt).map(f=>`<button class="chip" data-a="ff" data-f="${f}" aria-pressed="${ffilt===f}">${f} ${c(f).length}</button>`).join('')}</div>${list.map(p=>jobHTML(p).replace('<footer>',`<footer>${ffilt?'':`<span class="tag">${p.faza}</span>`}`)).join('')||'<p class="empty">Nema takvih poslova.</p>'}</div>`}`;
}
const intl=t=>{let d=String(t||'').replace(/\D/g,'');if(d.startsWith('00'))d=d.slice(2);else if(d.startsWith('0'))d='385'+d.slice(1);return d.length>=10?d:''};
const mapa=p=>'https://www.google.com/maps/search/?api=1&query='+q([p.adresa,p.mjesto].filter(Boolean).join(', '));
function vPosao(id){
  const p=P(id);if(!p)return `<a class="back" href="#poslovi">‹ Poslovi</a><p class="empty">Posao nije pronađen. Možda je obrisan.</p>`;
  const i=FAZE.indexOf(p.faza),r=evs(id),m=mats(id),sl=S.slika.filter(x=>x.posao_id===id),b=S.biljeska.filter(x=>x.posao_id===id),po=S.poruka.filter(x=>x.posao_id===id),pn=S.ponuda.find(x=>x.posao_id===id),np=S.naplata.find(x=>x.posao_id===id),u=ured();
  const dnev=[...b,...po.map(x=>({...x,vrsta:'tijek',tekst:`${IMER[x.razlog]||'Poruka'} (${x.kanal||'poruka'})`}))].sort((a,c)=>a.created_at<c.created_at?1:-1);
  return `<a class="back" href="#poslovi">‹ Poslovi</a><div class="top job-top"><div class="jt">${tile(vrstaPosla(p),'full xl')}<div><h1>${esc(p.kupac)}</h1><p class="date">${esc([p.posao,[p.adresa,p.mjesto].filter(Boolean).join(', ')].filter(Boolean).join(' · '))}${p.rok?`. Obećano do ${kd(p.rok)}`:''}</p></div></div><div class="tools contact">${intl(p.telefon)?`<a class="btn" href="tel:+${intl(p.telefon)}">Nazovi</a>`:''}${p.adresa?`<a class="btn" href="${mapa(p)}" target="_blank" rel="noopener">Karta</a>`:''}${u?`<button class="btn" data-a="pisi" data-id="${id}">Poruka</button><button class="btn" data-a="uredi" data-id="${id}">Uredi</button>`:''}</div></div>
  <div class="phase" role="group" aria-label="Faza posla">${FAZE.map((f,k)=>u?`<button data-a="faza" data-id="${id}" data-f="${f}" class="${k<i?'was':''}" ${k===i?'aria-current="step"':''}>${f}</button>`:k===i?`<button aria-current="step" disabled style="flex:none">${f}</button>`:'').join('')}</div>
  <div class="detail"><div>
  ${u&&!p.arhiva?`<section class="next"><div><small>Sljedeći korak, ${esc(p.tko)}${p.do_kada?', '+(p.do_kada<today()?'kasni od ':'do ')+rel(p.do_kada):''}</small><strong>${esc(p.korak||'Nije upisano')}</strong></div><button class="btn" data-a="korak" data-id="${id}">${p.korak?'Riješeno':'Upiši'}</button></section>`:''}
  ${p.napomena?`<section class="sec"><header><h2>Napomena</h2></header><p class="list empty" style="color:var(--ink);white-space:pre-wrap">${esc(p.napomena)}</p></section>`:''}
  <section class="sec"><header><h2>Raspored</h2>${u?`<button class="btn ghost" data-a="novi-ev" data-p="${id}">+ Termin</button>`:''}</header><div class="list">${r.map(x=>`<button class="row" data-a="ev" data-id="${x.id}">${tile(x.vrsta)}<div><strong>${esc(x.vrsta)}${x.opis?': '+esc(x.opis):''}</strong><small>${DN[dow(x.datum)]} ${kd(x.datum)}${x.sat?' u '+esc(x.sat):''}${x.tko.length?', '+esc(tkoText(x.tko)):''}</small></div><span class="tag ${x.gotovo?'g':x.datum<today()?'r':''}">${x.gotovo?'gotovo':x.datum<today()?'kasni':'u planu'}</span></button>`).join('')||'<p class="empty">Još nema termina.</p>'}</div></section>
  <section class="sec"><header><h2>Materijal i okovi</h2><button class="btn ghost" data-a="novi-mat" data-p="${id}">${u?'+ Dodaj':'Nešto fali'}</button></header><div class="list">${m.map(x=>matRow(x,true)).join('')||'<p class="empty">Još ništa nije upisano.</p>'}</div></section>
  </div><div>
  ${u?`<section class="sec"><header><h2>Novac</h2><button class="btn ghost" data-a="novac" data-id="${id}">Uredi</button></header><div class="list"><div class="row"><div><small>Ponuda${pn?.broj?' '+esc(pn.broj):''}</small><span class="money">${pn?.iznos!=null?eur(+pn.iznos):'Nije upisano'}</span>${pn?.napomena?`<small>${esc(pn.napomena)}</small>`:''}</div></div>${gazda()?`<div class="row"><div><small>Još za naplatiti${np?.rok?', rok '+kd(np.rok):''}</small><strong>${np?.ostalo!=null?eur(+np.ostalo):'Nije upisano'}</strong></div>${np&&+np.ostalo>0?`<button class="btn" data-a="placeno" data-id="${id}">Plaćeno</button>`:''}</div>`:''}</div></section>`:''}
  <section class="sec"><header><h2>Mjere, nacrti i slike</h2><label class="btn ghost" style="color:var(--teal);font-size:16px" for="fup">+ Dodaj</label><input type="file" id="fup" data-id="${id}" accept="image/*,application/pdf" multiple hidden></header>${sl.length?`<div class="pics">${sl.map(x=>`<a class="pic" data-pic="${x.id}" ${/\.pdf$/.test(x.put)?'target="_blank" rel="noopener"':''} href="#posao/${id}">${/\.pdf$/.test(x.put)?esc(x.naziv||'PDF'):`<img alt="${esc(x.naziv||x.vrsta)}" data-put="${esc(x.put)}">`}<span class="tag">${esc(x.vrsta)}</span></a>`).join('')}</div>${sl.some(x=>/\.pdf$/.test(x.put))&&u?'<button class="btn ghost" data-a="datoteke" data-id="'+id+'" style="justify-self:start">Uredi datoteke</button>':''}`:'<p class="empty list">Ovdje stavi skice s mjerama, Sonjine nacrte i slike prostora.</p>'}${p.krojenje?`<a class="btn" href="/krojenje/#${esc(p.krojenje)}">Otvori krojnu listu</a>`:''}</section>
  <section class="sec"><header><h2>Bilješke</h2></header><form id="nform" data-id="${id}" style="display:grid;gap:8px"><textarea id="ntext" rows="2" style="min-height:64px;background:var(--card)" placeholder="Što je dogovoreno, što treba znati…" aria-label="Nova bilješka">${esc(drafts['n'+id]||'')}</textarea><div class="tools"><button class="btn main" name="v" value="biljeska">Spremi</button><button class="btn red" name="v" value="problem">Prijavi problem</button></div></form><div class="list">${dnev.map(x=>`<div class="note ${x.vrsta} ${x.rijeseno?'tijek':''}">${x.vrsta==='problem'?`<span><span class="tag ${x.rijeseno?'g':'r'}">${x.rijeseno?'riješeno':'problem'}</span></span>`:''}<p>${esc(x.tekst)}</p><small>${esc(x.tko)}, ${rel(locDay(x.created_at))}</small>${x.vrsta==='problem'&&!x.rijeseno&&u?`<button class="btn" data-a="rijeseno" data-id="${x.id}" style="justify-self:start">Riješeno</button>`:''}</div>`).join('')||'<p class="empty">Još nema bilješki.</p>'}</div></section>
  </div></div>`;
}
function matRow(x,noJob){const p=P(x.posao_id),n={'Treba':'Naručeno','Naručeno':'Stiglo','Stiglo':''}[x.status];
  const act=ured()?n?`<button class="btn" data-a="mat-dalje" data-id="${x.id}">${n==='Naručeno'?'Naručeno':'Stiglo'}</button>`:'':x.status!=='Stiglo'?`<button class="btn" data-a="mat-stiglo" data-id="${x.id}">Stiglo</button>`:'';
  return `<div class="row"><${ured()?`button data-a="mat" data-id="${x.id}"`:'div'} style="flex:1;display:grid;gap:1px;min-height:40px;align-content:center"><strong>${x.hitno?'<span class="tag r">hitno</span> ':''}${x.kolicina?esc(x.kolicina)+' ':''}${esc(x.naziv)}</strong><small>${esc([noJob?'':p?p.kupac:'Za radionu',noJob?x.dobavljac:'',x.status==='Naručeno'&&x.stize?'stiže '+rel(x.stize):'',x.status==='Treba'&&x.dodao&&x.dodao!=='Toni'&&x.dodao!=='Sonja'?'javlja '+x.dodao:''].filter(Boolean).join(', '))}</small></${ured()?'button':'div'}>${noJob||x.status==='Stiglo'?`<span class="tag ${x.status==='Stiglo'?'g':x.status==='Treba'?'w':''}">${x.status.toLowerCase()}</span>`:''}${act}</div>`}
function vMaterijal(){
  const all=S.materijal.filter(m=>!m.posao_id||P(m.posao_id)&&!P(m.posao_id).arhiva),c=s=>all.filter(m=>m.status===s),l=c(mfilt),g={};
  for(const m of l)(g[m.dobavljac||'Bez dobavljača']||=[]).push(m);
  return `<div class="top"><div><p class="date">Materijal i okovi</p><h1>${c('Treba').length?`Za naručiti: ${pl(c('Treba').length,'stvar','stvari','stvari')}`:'Sve je naručeno'}</h1></div><div class="tools"><button class="btn main" data-a="novi-mat">${ured()?'Dodaj materijal':'Nešto fali'}</button></div></div>
  <div class="chips">${['Treba','Naručeno','Stiglo'].map(s=>`<button class="chip" data-a="mf" data-s="${s}" aria-pressed="${s===mfilt}">${s==='Treba'?'Za naručiti':s} ${c(s).length}</button>`).join('')}</div>
  <div class="cols">${Object.keys(g).sort().map(k=>`<section class="sec"><header><h2>${esc(k)}</h2>${mfilt==='Treba'&&ured()?`<span class="tools"><button class="btn ghost" data-a="popis" data-k="${esc(k)}">Pošalji popis</button></span>`:''}</header><div class="list">${g[k].map(m=>matRow(m)).join('')}</div>${mfilt==='Treba'&&ured()&&g[k].length>1?`<button class="btn" data-a="sve-naruceno" data-k="${esc(k)}">Sve naručeno</button>`:''}</section>`).join('')||`<p class="empty">${mfilt==='Treba'?'Ništa ne treba naručiti.':mfilt==='Naručeno'?'Ništa nije na putu.':'Još ništa nije stiglo.'}</p>`}</div>`;
}
function msgHTML(x,i){const k=x.p.id+x.r,t=drafts[k]??tekst(x.r,x.p,x),ph=intl(x.p.telefon);
  return `<section class="msg" data-msg data-p="${x.p.id}" data-r="${x.r}"><header><span class="av">${esc(inic(x.p.kupac))}</span><div><h3><a href="#posao/${x.p.id}" style="color:inherit;text-decoration:none">${esc(x.p.kupac)}</a></h3><small style="color:var(--mut)">${esc([x.p.posao,x.zasto].filter(Boolean).join('. '))}</small></div><button class="btn ghost" data-a="tiho" data-id="${x.p.id}">Kasnije</button></header>
  <textarea data-k="${k}" aria-label="Poruka za ${esc(x.p.kupac)}">${esc(t)}</textarea>${x.r==='recenzija'&&!setg('recenzija')?'<small style="color:var(--org)">Fali poveznica za Google recenzije. Toni je upisuje u postavkama.</small>':''}
  <div class="contact">${ph?`<a class="btn main" data-ch="WhatsApp" target="_blank" rel="noopener" href="#javi">WhatsApp</a><a class="btn" data-ch="SMS" href="#javi">SMS</a>`:''}${x.p.mail?`<a class="btn ${ph?'':'main'}" data-ch="Mail" href="#javi">Mail</a>`:''}${ph?`<a class="btn" data-ch="Poziv" href="#javi">Nazovi</a>`:''}${!ph&&!x.p.mail?`<button class="btn" data-a="uredi" data-id="${x.p.id}">Upiši broj ili mail</button>`:''}<button class="btn ghost" data-a="javljeno" data-id="${x.p.id}" data-r="${x.r}">Već javljeno</button></div></section>`}
function vJavi(){const l=javi(),z=S.poruka.slice(0,8);
  return `<div class="top"><div><p class="date">Javi se kupcima</p><h1>${l.length?`${pl(l.length,'poruka je spremna','poruke su spremne','poruka je spremno')}. <span>Pročitaj, popravi i pošalji.</span>`:'Svima je javljeno.'}</h1></div><div class="tools"><a class="btn" href="#pazi">Podsjetnici</a></div></div>
  <div class="msgs" style="margin-bottom:30px">${l.map(msgHTML).join('')}</div>${z.length?`<section class="sec" style="max-width:620px"><header><h2>Zadnje javljeno</h2></header><div class="list">${z.map(x=>`<a class="row" href="#posao/${x.posao_id}"><div><strong>${esc(P(x.posao_id)?.kupac||'')}</strong><small>${esc(IMER[x.razlog]||x.razlog)}, ${esc(x.kanal)}, ${esc(x.tko)}</small></div><span class="tag">${rel(locDay(x.created_at))}</span></a>`).join('')}</div></section>`:''}`}
function taskHTML(r){const p=P(r.posao_id),fa=p?mats(p.id).filter(m=>m.status!=='Stiglo').length:0;
  return `<section class="task ${r.gotovo?'fin':''}"><div class="tools">${tile(r.vrsta,'full')}<b>${esc(r.vrsta)}${r.sat?' u '+esc(r.sat):''}</b>${who(r.tko)}${fa?`<span class="tag r">fali materijal: ${fa}</span>`:''}</div><h3>${esc(p?short(p):r.opis)}</h3>${p&&r.opis?`<p>${esc(r.opis)}</p>`:''}${p&&(p.adresa||r.vrsta==='Montaža')?`<p>${esc([p.adresa,p.mjesto].filter(Boolean).join(', '))}</p>`:''}<div class="contact">${r.gotovo?`<span class="tag g">gotovo${r.gotovo_tko?', '+esc(r.gotovo_tko):''}</span>`:`<button class="btn main" data-a="gotovo" data-id="${r.id}">Gotovo</button>`}${p?`<a class="btn" href="#posao/${p.id}">Otvori posao</a>`:''}${p&&r.vrsta==='Montaža'&&p.adresa?`<a class="btn" href="${mapa(p)}" target="_blank" rel="noopener">Karta</a>`:''}${r.vrsta==='Krojenje'?`<a class="btn" href="/krojenje/${p?.krojenje?'#'+esc(p.krojenje):''}">Krojenje</a>`:''}</div></section>`}
function vDanas(){const t=today(),ok=r=>(!r.posao_id||P(r.posao_id))&&(!r.tko.length||r.tko.some(x=>x==='Kruno'||x==='Siniša')),od=S.raspored.filter(r=>!r.gotovo&&r.datum<t&&ok(r)&&!P(r.posao_id)?.arhiva),d=S.raspored.filter(r=>r.datum===t&&ok(r)),n=S.raspored.find(r=>r.datum>t&&ok(r)),nd=n&&S.raspored.filter(r=>r.datum===n.datum&&ok(r));
  return `<section class="hero"><div class="ht"><p>${dat()}</p><h1>${d.length?`Danas ${d.every(r=>r.gotovo)?'je sve gotovo':'na redu: '+pl(d.filter(r=>!r.gotovo).length,'zadatak','zadatka','zadataka')}.`:'Danas nema ništa u planu.'}</h1><div class="tools"><button class="btn light" data-a="novi-mat">Nešto fali</button></div></div></section>
  <div class="big">${d.map(taskHTML).join('')}</div>${od.length?`<div class="whead"><h2>Ostalo od prije</h2></div><div class="big">${od.map(taskHTML).join('')}</div>`:''}${nd?`<div class="whead"><h2>Sljedeće: ${DNF[dow(n.datum)]} ${kd(n.datum)}</h2></div><div class="big">${nd.map(taskHTML).join('')}</div>`:''}`}
function vRTjedan(){return `<div class="top"><div><h1>Raspored</h1></div></div>${weekHTML()}`}

let route='';
function render(top){
  if(!uloga||$('#app').hidden)return;
  const h=location.hash.slice(1),[v,id]=h.split('/'),u=ured(),nav=u?[['tjedan','Tjedan'],['poslovi','Poslovi'],['javi','Javi se'],['materijal','Materijal'],['pazi','Podsjetnici']]:[['danas','Danas'],['tjedan','Tjedan'],['poslovi','Poslovi'],['materijal','Materijal']];
  const cur=v==='posao'?'poslovi':nav.some(n=>n[0]===v)?v:nav[0][0],nj=u?javi().length:0,nm=S.materijal.filter(m=>m.status==='Treba'&&(!m.posao_id||P(m.posao_id)&&!P(m.posao_id).arhiva)).length;
  $('#nav').innerHTML=nav.map(([k,n])=>`<a href="#${k}" class="n-${k}" ${k===cur?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>${n}${k==='javi'&&nj?`<b>${nj}</b>`:k==='materijal'&&nm&&u?`<b>${nm}</b>`:''}</a>`).join('');
  $('#me').innerHTML=`<span class="av">${u?ja().slice(0,2):'Ra'}</span><span>${u?ja():'Radiona'}<small>Postavke</small></span>`;
  const m=$('#main'),f=document.activeElement,fid=f&&m.contains(f)?(f.id?'#'+f.id:f.dataset.k?`[data-k="${f.dataset.k}"]`:null):null,ss=fid&&'selectionStart'in f?[f.selectionStart,f.selectionEnd]:null,sx=[...$$('.board,.chips,.phase',m)].map(e=>e.scrollLeft);
  m.innerHTML=(v==='posao'?vPosao(id):{tjedan:u?vTjedan:vRTjedan,poslovi:vPoslovi,javi:vJavi,pazi:vPazi,materijal:vMaterijal,danas:vDanas}[cur]())+(cur===nav[0][0]?`<div class="mob tools" style="margin-top:26px">${u?'<a class="btn" href="#pazi">Podsjetnici</a>':''}<button class="btn" data-a="postavke">Postavke i odjava</button></div>`:'');
  if(!top)$$('.board,.chips,.phase',m).forEach((e,i)=>{e.scrollLeft=sx[i]||0});
  if(v==='posao'){const c=$('.phase [aria-current]',m);if(top&&c)c.parentElement.scrollLeft=c.offsetLeft-c.parentElement.offsetLeft-40}
  if(fid&&!top){const e=$(fid,m);if(e){e.focus({preventScroll:true});if(ss&&ss[0]!=null)try{e.setSelectionRange(...ss)}catch(x){}}}
  if(top){scrollTo(0,0);m.classList.remove('in');void m.offsetWidth;m.classList.add('in')}slike();
}
addEventListener('hashchange',()=>render(true));

/* ---------- slike ---------- */
const url=new Map();
async function slike(){
  const need=$$('[data-pic]').map(a=>S.slika.find(s=>s.id===a.dataset.pic)).filter(Boolean),miss=need.filter(s=>!(url.get(s.put)?.t>Date.now())).map(s=>s.put);
  if(miss.length)try{const r=await(await raw('/storage/v1/object/sign/poslovi',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({expiresIn:3600,paths:miss})})).json();for(const x of r)if(x.signedURL)url.set(x.path,{u:SB+'/storage/v1'+x.signedURL,t:Date.now()+33e5})}catch(e){return}
  $$('[data-pic]').forEach(a=>{const s=S.slika.find(s=>s.id===a.dataset.pic),u=s&&url.get(s.put)?.u;if(!u)return;const i=$('img',a);if(i)i.src=u;else a.href=u});
}
async function smanji(f){
  if(f.type==='application/pdf')return{b:f,e:'pdf',t:f.type};
  const u=URL.createObjectURL(f);try{const i=new Image();i.src=u;await i.decode();const k=Math.min(1,2200/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(i.naturalWidth*k);c.height=Math.round(i.naturalHeight*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);
    const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.84));if(!b)throw Error('slika');return{b,e:'jpg',t:'image/jpeg'}}finally{URL.revokeObjectURL(u)}
}
async function dodaj(id,files,vrsta){
  const ur=vrsta==='Ponuda';let n=0;
  for(const f of files){toast(`Šaljem ${n+1} od ${files.length}…`);
    try{const {b,e,t}=await smanji(f),put=`${ur?'ured':'svi'}/${id}/${crypto.randomUUID()}.${e}`;await raw('/storage/v1/object/poslovi/'+put,{method:'POST',headers:{'Content-Type':t,'cache-control':'3600'},body:b});await ins('slika',{posao_id:id,put,naziv:f.name.slice(0,120),vrsta,ured:ur,tko:ja()});n++}
    catch(x){toast(`${f.name} nije poslano. ${x.status===413||f.size>2e7?'Datoteka je prevelika.':'Pokušaj ponovno.'}`);break}}
  await load();render();if(n===files.length)toast('Dodano.');
}

/* ---------- prozori ---------- */
const dlg=$('#dlg');
function open(title,body,foot){dlg.className='';dlg.innerHTML=`<form class="dl" method="dialog"><header><h2>${esc(title)}</h2><button type="button" class="x" data-a="zatvori" aria-label="Zatvori">×</button></header>${body}${foot?`<footer>${foot}</footer>`:''}</form>`;if(!dlg.open)dlg.showModal();dlg.scrollTop=0;return $('form',dlg)}
const shut=()=>dlg.open&&dlg.close();
dlg.addEventListener('click',e=>{if(e.target===dlg&&!$('form',dlg))shut()});
const opt=(l,v)=>l.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('');
const picks=(name,l,v,multi)=>`<div class="pick" data-pick="${name}" ${multi?'data-multi':''}>${l.map(x=>`<button type="button" class="chip" data-v="${esc(x)}" aria-pressed="${multi?v.includes(x):v===x}">${esc(x)}</button>`).join('')}</div>`;
const picked=(f,n)=>{const v=$$(`[data-pick="${n}"] [aria-pressed=true]`,f).map(b=>b.dataset.v);return $(`[data-pick="${n}"]`,f).hasAttribute('data-multi')?v:v[0]};
dlg.addEventListener('click',e=>{const b=e.target.closest('[data-pick] .chip');if(!b)return;const g=b.parentElement;if(g.hasAttribute('data-multi'))b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');else $$('.chip',g).forEach(x=>x.setAttribute('aria-pressed',x===b));g.dispatchEvent(new CustomEvent('pick',{bubbles:true,detail:b.dataset.v}))});
const jobSel=(v,none)=>`<select name="posao"><option value="">${none}</option>${active().filter(p=>p.faza!=='Gotovo'||p.id===v).sort((a,b)=>a.kupac.localeCompare(b.kupac,'hr')).map(p=>`<option value="${p.id}" ${p.id===v?'selected':''}>${esc(short(p))}</option>`).join('')}</select>`;
function onsave(f,fn){f.addEventListener('submit',async e=>{e.preventDefault();const b=$$('footer .btn',f);b.forEach(x=>x.disabled=true);const ok=await fn(f.elements,f);b.forEach(x=>x.disabled=false);if(ok)shut()})}
function ask(t,p,yes,red){return new Promise(r=>{const f=open(t,p?`<p>${esc(p)}</p>`:'',`<button type="button" class="btn" data-no>Ne</button><button class="btn ${red?'red':'main'}" style="flex:1">${esc(yes)}</button>`);let v=false;$('[data-no]',f).onclick=shut;f.onsubmit=e=>{e.preventDefault();v=true;shut()};dlg.addEventListener('close',()=>r(v),{once:true})})}

function dPosao(p){const n=!p;p=p||{kupac:'',posao:'',mjesto:'Osijek',adresa:'',telefon:'',mail:'',faza:'Upit',napomena:'',vazno:false,rok:''};
  const f=open(n?'Novi posao':'Uredi posao',`<div class="two"><label>Kupac<input name="kupac" required maxlength="120" value="${esc(p.kupac)}"></label><label>Što se radi<input name="posaoo" value="${esc(p.posao)}" placeholder="npr. kuhinja"></label></div>
  <div class="two"><label>Telefon<input name="telefon" type="tel" value="${esc(p.telefon)}"></label><label>Mail<input name="mail" type="email" value="${esc(p.mail)}"></label></div>
  <div class="two"><label>Adresa<input name="adresa" value="${esc(p.adresa)}"></label><label>Mjesto<input name="mjesto" value="${esc(p.mjesto)}"></label></div>
  ${n?`<label>Dokle je posao<select name="faza">${opt(FAZE,'Upit')}</select></label>`:''}<label>Obećano kupcu do<input name="rok" type="date" value="${p.rok||''}"></label><label>Napomena (vide je i dečki, ne piši cijene)<textarea name="napomena">${esc(p.napomena)}</textarea></label><label class="check"><input type="checkbox" name="vazno" ${p.vazno?'checked':''}>Važno, drži na vrhu</label>`,
  `${n?'':`<button type="button" class="btn" data-a="arhiviraj" data-id="${p.id}">${p.arhiva?'Vrati iz arhive':'U arhivu'}</button>${gazda()?`<button type="button" class="btn red" data-a="obrisi-posao" data-id="${p.id}">Obriši</button>`:''}`}<button class="btn main">Spremi</button>`);
  onsave(f,async e=>{const b={kupac:e.kupac.value.trim(),posao:e.posaoo.value.trim(),telefon:e.telefon.value.trim(),mail:e.mail.value.trim(),adresa:e.adresa.value.trim(),mjesto:e.mjesto.value.trim(),rok:e.rok.value||null,napomena:e.napomena.value.trim(),vazno:e.vazno.checked};if(!b.kupac)return false;
    if(!n)return save(()=>upd('posao',p.id,b),'Spremljeno.');const fz=e.faza.value,d=DEF[fz];let id;
    const ok=await save(async()=>{id=(await ins('posao',{...b,faza:fz,faza_od:today(),korak:d[0],tko:d[1],do_kada:radni(d[2])}))[0].id},'Posao je dodan.');if(ok)location.hash='posao/'+id;return ok});
}
const radni=n=>{let s=today();while(n-->0){s=add(s,1);if(dow(s)===6)s=add(s,1)}return s};
function dKorak(p,fz){ // riješen korak ili promjena faze
  const novo=!!fz&&fz!==p.faza,bilo=p.korak,i=FAZE.indexOf(p.faza);let f0=fz||p.faza,d=novo?DEF[f0]:null;
  const f=open(novo?`Prebaci u: ${f0}`:'Što je sljedeće?',`${novo?'':`<fieldset class="fs"><legend>Faza posla</legend>${picks('faza',[FAZE[i],FAZE[i+1]].filter(Boolean),p.faza)}</fieldset>`}<label>Sljedeći korak<input name="korak" value="${esc(novo?d[0]:'')}" placeholder="npr. ${esc((DEF[FAZE[i+1]]||DEF[p.faza])[0])}"></label><fieldset class="fs"><legend>Tko</legend>${picks('tko',[...LJUDI,'Dečki'],novo?d[1]:p.tko)}</fieldset><label>Do kada<input type="date" name="do" value="${novo?radni(d[2]):''}"></label>`,`<button class="btn main">Spremi</button>`);
  f.addEventListener('pick',e=>{if(e.target.dataset.pick!=='faza')return;f0=e.detail;const x=f0!==p.faza?DEF[f0]:null;f.elements.korak.value=x?x[0]:'';if(x){$$('[data-pick=tko] .chip',f).forEach(c=>c.setAttribute('aria-pressed',c.dataset.v===x[1]));f.elements.do.value=radni(x[2])}});
  onsave(f,async e=>{const b={faza:f0,korak:e.korak.value.trim(),tko:picked(f,'tko')||'Toni',do_kada:e.do.value||null};if(f0!==p.faza){b.faza_od=today();b.tiho_do=null}
    const t=[!novo&&bilo?`Riješeno: ${bilo}.`:'',f0!==p.faza?`Prebačeno u: ${f0}.`:'',b.korak?`Sljedeće: ${b.korak} (${b.tko}).`:''].filter(Boolean).join(' ');
    return save(async()=>{await upd('posao',p.id,b);if(t)await ins('biljeska',{posao_id:p.id,tekst:t,tko:ja(),vrsta:'tijek',ured:true})},'Spremljeno.',f0==='Montaža'&&!future(p.id,['Montaža']).length?()=>dEv(null,{p:p.id,v:'Montaža'}):null)});
  if(f0==='Montaža')f.elements.korak.focus();
}
function dEv(r,o={}){const n=!r;r=r||{posao_id:o.p||'',datum:o.d||(o.p?nextWork(today()):sel),sat:'',vrsta:o.v||'Montaža',opis:'',tko:VTKO[o.v||'Montaža'],gotovo:false};
  if(!ured()){const p=P(r.posao_id);open(p?p.kupac:r.opis,taskHTML(r));return}
  const f=open(n?'Novi termin':'Termin',`<fieldset class="fs"><legend>Što</legend>${picks('vrsta',VRSTE,r.vrsta)}</fieldset><label>Posao${jobSel(r.posao_id,'Nije vezano uz kupca')}</label><div class="two"><label>Datum<input type="date" name="datum" required value="${r.datum}"></label><label>U koliko sati<input type="time" name="sat" value="${esc(r.sat)}"></label></div>${n?`<label>Koliko radnih dana<input type="number" name="n" min="1" max="20" value="1" inputmode="numeric"></label>`:''}<fieldset class="fs"><legend>Tko</legend>${picks('tko',LJUDI,r.tko,true)}</fieldset><label>Opis<input name="opis" value="${esc(r.opis)}" placeholder="npr. ormar u hodniku"></label>${n?'':`<label class="check"><input type="checkbox" name="gotovo" ${r.gotovo?'checked':''}>Gotovo${r.gotovo_tko?`, označio ${esc(r.gotovo_tko)}`:''}</label>${r.posao_id?`<a href="#posao/${r.posao_id}" data-a="zatvori-link">Otvori posao</a>`:''}`}`,
  `${n?'':`<button type="button" class="btn red" data-a="obrisi-ev" data-id="${r.id}">Obriši</button>`}<button class="btn main">Spremi</button>`);
  let dir=!n;f.addEventListener('pick',e=>{if(e.target.dataset.pick==='tko')dir=true;else if(e.target.dataset.pick==='vrsta'&&!dir)$$('[data-pick=tko] .chip',f).forEach(c=>c.setAttribute('aria-pressed',VTKO[e.detail].includes(c.dataset.v)))});
  onsave(f,async e=>{const b={posao_id:e.posao.value||null,datum:e.datum.value,sat:e.sat.value,vrsta:picked(f,'vrsta'),opis:e.opis.value.trim(),tko:picked(f,'tko')};if(!b.posao_id&&!b.opis){e.opis.focus();toast('Odaberi posao ili upiši opis.');return false}
    if(!n){const g=e.gotovo.checked;return save(()=>upd('raspored',r.id,{...b,gotovo:g,...(g!==r.gotovo?{gotovo_tko:g?ja():null,gotovo_at:g?new Date().toISOString():null}:{})}),'Spremljeno.')}
    const l=[];let d=b.datum;for(let i=0;i<Math.min(20,Math.max(1,+e.n.value||1));i++){l.push({...b,datum:d,sat:i?'':b.sat});do d=add(d,1);while(dow(d)>4)}
    const zauz=l.flatMap(x=>S.raspored.filter(y=>y.datum===x.datum&&y.vrsta==='Montaža'&&!y.gotovo&&y.posao_id!==b.posao_id&&y.tko.some(t=>b.tko.includes(t)))),ok=await save(()=>ins('raspored',l),'Dodano u raspored.');
    if(ok&&zauz.length)toast(`Pazi: ${zauz[0].tko.filter(t=>b.tko.includes(t)).join(' i ')} ${kd(zauz[0].datum)} već ima montažu (${P(zauz[0].posao_id)?.kupac||zauz[0].opis}).`);if(ok){wk=monday(b.datum);sel=b.datum;render()}return ok});
}
function dMat(m,pid){const n=!m,u=ured();m=m||{posao_id:pid||'',naziv:'',kolicina:'',vrsta:'Okovi',dobavljac:'Schachermayer',status:'Treba',stize:'',hitno:!u};
  const f=open(n?(u?'Dodaj materijal':'Što fali?'):'Materijal',`${n?`<label>Što treba (svaki red je jedna stavka)<textarea name="naziv" required placeholder="6 kom Blum spojnica&#10;2 ploče H3331 ST10">${''}</textarea></label>`:`<div class="two"><label>Što<input name="naziv" required value="${esc(m.naziv)}"></label><label>Količina<input name="kolicina" value="${esc(m.kolicina)}"></label></div>`}<label>Za koga${jobSel(m.posao_id,'Za radionu')}</label>${u?`<fieldset class="fs"><legend>Vrsta</legend>${picks('vrsta',MVR,m.vrsta)}</fieldset><label>Dobavljač<input name="dob" list="dob" value="${esc(m.dobavljac)}"><datalist id="dob">${DOB.map(x=>`<option value="${x}">`).join('')}</datalist></label>${n?'':`<fieldset class="fs"><legend>Stanje</legend>${picks('status',['Treba','Naručeno','Stiglo'],m.status)}</fieldset>`}<label>Kada stiže<input type="date" name="stize" value="${m.stize||''}"></label>`:''}<label class="check"><input type="checkbox" name="hitno" ${m.hitno?'checked':''}>Hitno</label>`,
  `${n?'':`<button type="button" class="btn red" data-a="obrisi-mat" data-id="${m.id}">Obriši</button>`}<button class="btn main">Spremi</button>`);
  let dir=!n;if(u){f.elements.dob.oninput=()=>{dir=true};f.addEventListener('pick',e=>{if(e.target.dataset.pick==='vrsta'&&!dir)f.elements.dob.value=MDOB[e.detail]||''})}
  onsave(f,async e=>{const b={posao_id:e.posao.value||null,hitno:e.hitno.checked,...(u?{vrsta:picked(f,'vrsta'),dobavljac:e.dob.value.trim(),stize:e.stize.value||null}:{})};
    if(!n)return save(()=>upd('materijal',m.id,{...b,naziv:e.naziv.value.trim(),kolicina:e.kolicina.value.trim(),status:picked(f,'status')}),'Spremljeno.');
    const l=e.naziv.value.split('\n').map(x=>x.trim()).filter(Boolean).map(x=>{const k=x.match(/^(\d+(?:[.,]\d+)?\s*(?:x|kom\.?|m²|m2|m|par[a]?|pakiranj[ea]|ploč[aeu]))\s+(.+)$/i);return{...b,kolicina:k?k[1]:'',naziv:(k?k[2]:x).slice(0,300),dodao:ja()}});
    return l.length?save(()=>ins('materijal',l),u?`${pl(l.length,'stavka dodana','stavke dodane','stavki dodano')}.`:'Javljeno Toniju.'):false});
}
function dNovac(id){const a=S.ponuda.find(x=>x.posao_id===id)||{},b=S.naplata.find(x=>x.posao_id===id)||{},hr=x=>x==null?'':String(x).replace('.',',');
  const f=open('Novac',`<div class="two"><label>Iznos ponude (€)<input name="iznos" inputmode="decimal" value="${hr(a.iznos)}"></label><label>Broj ponude<input name="broj" value="${esc(a.broj||'')}"></label></div><label>Napomena uz ponudu<input name="nap" value="${esc(a.napomena||'')}"></label>${gazda()?`<div class="two"><label>Još za naplatiti (€)<input name="ostalo" inputmode="decimal" value="${hr(b.ostalo)}"></label><label>Rok uplate<input type="date" name="rok" value="${b.rok||''}"></label></div><p style="color:var(--mut);font-size:15px">Troškove i primljene uplate i dalje vodiš u aplikaciji Sucasa Design. Ovo služi samo za podsjetnik kupcu.</p>`:''}`,`<button class="btn main">Spremi</button>`);
  const num=s=>{s=s.trim().replace(/[\s€]/g,'');if(!s)return null;if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');return/^\d+(\.\d+)?$/.test(s)?+s:NaN};
  onsave(f,async e=>{const i=num(e.iznos.value),o=gazda()?num(e.ostalo.value):null;if(Number.isNaN(i)||Number.isNaN(o)){toast('Iznos upiši brojem, npr. 4.224,21');return false}
    return save(async()=>{await ins('ponuda',{posao_id:id,iznos:i,broj:e.broj.value.trim(),napomena:e.nap.value.trim()},'posao_id');if(gazda())await ins('naplata',{posao_id:id,ostalo:o,rok:e.rok.value||null},'posao_id')},'Spremljeno.')});
}
function dPisi(p){const l=['stanje','termin','upit','ponuda',...(gazda()?['naplata']:[]),'recenzija'];let r={'Upit':'upit','Ponuda poslana':'ponuda','Montaža':'termin','Gotovo':'recenzija'}[p.faza]||'stanje';
  const f=open(`Poruka: ${p.kupac}`,`<div class="pick" data-pick="r">${l.map(x=>`<button type="button" class="chip" data-v="${x}" aria-pressed="${x===r}">${IMER[x]}</button>`).join('')}</div><div id="pm"></div>`);
  const go=()=>{delete drafts[p.id+r];$('#pm',f).innerHTML=msgHTML({p,r,zasto:''});$('#pm [data-a=tiho]',f)?.remove();$('#pm .msg',f).style.padding=0};f.addEventListener('pick',e=>{r=e.detail;go()});go()}
function planTekst(d){const l=S.raspored.filter(r=>r.datum===d&&!r.gotovo&&(!r.posao_id||P(r.posao_id)&&!P(r.posao_id).arhiva));return `Plan za ${DNA[dow(d)]} ${kd(d)}\n\n`+(l.map(r=>{const p=P(r.posao_id);return `${r.tko.length?tkoText(r.tko)+': ':''}${r.vrsta}${r.sat?' u '+r.sat:''}, ${p?short(p):r.opis}${p&&r.opis?' ('+r.opis+')':''}${p&&r.vrsta==='Montaža'&&p.adresa?`\nAdresa: ${p.adresa}, ${p.mjesto}`:''}`}).join('\n\n')||'Nema ništa u planu.')}
function dTekst(t,txt){const f=open(t,`<textarea name="t" style="min-height:240px">${esc(txt)}</textarea>`,`<button type="button" class="btn" data-a="kopiraj">Kopiraj</button><button type="button" class="btn main" data-a="dijeli">Pošalji</button>`);return f}
function dTko(r){const rad=!ured(),go=async t=>{shut();try{if(t!=='Zajedno')localStorage.setItem('sucasa-ja',t)}catch(e){}
    await save(()=>upd('raspored',r.id,{gotovo:true,gotovo_tko:t,gotovo_at:new Date().toISOString()}),'Označeno kao gotovo.',()=>save(()=>upd('raspored',r.id,{gotovo:false,gotovo_tko:null,gotovo_at:null})))};
  if(!rad)return go(ja());const f=open('Tko je završio?',`<div class="big" style="margin:0">${['Kruno','Siniša','Zajedno'].map(x=>`<button type="button" class="btn" style="min-height:62px;font-size:20px" data-t="${x}">${x}</button>`).join('')}</div>`);$$('[data-t]',f).forEach(b=>{b.onclick=()=>go(b.dataset.t)})}
function dPost(){open('Postavke',`<p style="color:var(--mut)">Prijavljen: ${esc(ses.m||ja())}</p>${gazda()?`<label>Poveznica za Google recenziju<input name="rec" type="url" value="${esc(setg('recenzija'))}" placeholder="https://g.page/r/…"></label>`:''}<div class="tools"><a class="btn" href="/krojenje/">Otvori Krojenje</a><button type="button" class="btn" data-a="odjava">Odjavi se</button></div>`,gazda()?'<button class="btn main">Spremi</button>':'');
  if(gazda())onsave($('form',dlg),e=>save(()=>ins('postavka',{kljuc:'recenzija',vrijednost:/^https:\/\//.test(e.rec.value.trim())?e.rec.value.trim():''},'kljuc'),'Spremljeno.'))}

/* ---------- radnje ---------- */
const A={
  zatvori:shut,'zatvori-link':()=>setTimeout(shut),postavke:dPost,
  odjava:()=>{const t=ses?.a;keep(null);uloga=null;for(const k in S)S[k]=[];$('#main').innerHTML='';showLogin('Odjavljeno.');if(t)fetch(SB+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+t}}).catch(()=>{})},
  w:b=>{wk=add(wk,+b.dataset.n);sel=wk;render()},wtoday:()=>{wk=monday(today());sel=today();render()},sel:b=>{sel=b.dataset.d;render()},sve:()=>{showAll=!showAll;render()},
  ff:b=>{ffilt=b.dataset.f;render()},mf:b=>{mfilt=b.dataset.s;render()},arh:()=>{arh=!arh;render()},
  pazi:b=>{const k=b.dataset.k,u=ugaseno(),n=u.includes(k)?u.filter(x=>x!==k):[...u,k];save(()=>ins('postavka',{kljuc:'ugaseno',vrijednost:n.join(',')},'kljuc'),n.includes(k)?'Podsjetnik je ugašen.':'Podsjetnik je upaljen.')},'novi-posao':()=>dPosao(),uredi:b=>dPosao(P(b.dataset.id)),korak:b=>dKorak(P(b.dataset.id)),
  faza:b=>{const p=P(b.dataset.id);if(p&&b.dataset.f!==p.faza)dKorak(p,b.dataset.f)},
  'novi-ev':b=>dEv(null,{d:b.dataset.d,p:b.dataset.p,v:b.dataset.v}),ev:b=>dEv(S.raspored.find(r=>r.id===b.dataset.id)),
  gotovo:b=>{const r=S.raspored.find(r=>r.id===b.dataset.id);if(r)dTko(r)},
  'obrisi-ev':async b=>{const id=b.dataset.id;if(await save(()=>del('raspored',id),'Termin je obrisan.'))shut()},
  'novi-mat':b=>dMat(null,b.dataset.p),mat:b=>dMat(S.materijal.find(m=>m.id===b.dataset.id)),
  'obrisi-mat':async b=>{if(await save(()=>del('materijal',b.dataset.id),'Obrisano.'))shut()},
  'mat-dalje':b=>{const m=S.materijal.find(x=>x.id===b.dataset.id),o=m.status,n=o==='Treba'?'Naručeno':'Stiglo';save(()=>upd('materijal',m.id,{status:n}),`${m.naziv}: ${n.toLowerCase()}.`,()=>save(()=>upd('materijal',m.id,{status:o})))},
  'mat-stiglo':b=>{const m=S.materijal.find(x=>x.id===b.dataset.id),o=m.status;save(()=>upd('materijal',m.id,{status:'Stiglo'}),`${m.naziv}: stiglo.`,()=>save(()=>upd('materijal',m.id,{status:o})))},
  popis:b=>{const l=grupa(b.dataset.k);dTekst('Popis za '+b.dataset.k,'Pozdrav, trebamo:\n\n'+l.map(m=>`- ${m.kolicina?m.kolicina+' ':''}${m.naziv}`).join('\n')+'\n\nMolim cijenu i kada može biti spremno.\n\nToni Tomljanović\n099 440 4040\nSuCasa Design')},
  'sve-naruceno':async b=>{const l=grupa(b.dataset.k);if(await ask('Sve naručeno?',`${pl(l.length,'stavka ide','stavke idu','stavki ide')} u naručeno: ${b.dataset.k}.`,'Da, naručeno'))save(()=>api(`materijal?id=in.(${l.map(m=>m.id).join(',')})`,{method:'PATCH',body:JSON.stringify({status:'Naručeno'})}),'Označeno kao naručeno.')},
  novac:b=>dNovac(b.dataset.id),placeno:b=>{const o=S.naplata.find(x=>x.posao_id===b.dataset.id);save(()=>ins('naplata',{...o,ostalo:0},'posao_id'),'Označeno kao plaćeno.',()=>save(()=>ins('naplata',o,'posao_id')))},
  rijeseno:b=>save(()=>upd('biljeska',b.dataset.id,{rijeseno:true}),'Problem je riješen.',()=>save(()=>upd('biljeska',b.dataset.id,{rijeseno:false}))),
  pisi:b=>dPisi(P(b.dataset.id)),
  tiho:b=>{const p=P(b.dataset.id),o=p.tiho_do;save(()=>upd('posao',p.id,{tiho_do:add(today(),3)}),`Podsjetit ću te ${kd(add(today(),3))}`,()=>save(()=>upd('posao',p.id,{tiho_do:o})))},
  javljeno:b=>zapisi(b.dataset.id,b.dataset.r,'već javljeno','').then(ok=>ok&&shut()),
  plan:()=>{const t=today(),l=[t,...[1,2,3,4,5,6,7].map(i=>add(t,i))].filter(d=>dow(d)<6);let d=wk<=add(t,6)&&add(wk,5)>=t&&sel>=t?sel:nextWork(t);if(!l.includes(d))l.push(d);
    const f=dTekst('Plan za dečke',planTekst(d));$('textarea',f).insertAdjacentHTML('beforebegin',`<div class="pick" data-pick="d">${l.slice(0,7).map(x=>`<button type="button" class="chip" data-v="${x}" aria-pressed="${x===d}">${x===t?'danas':x===add(t,1)?'sutra':DN[dow(x)]+' '+kd(x)}</button>`).join('')}</div>`);f.addEventListener('pick',e=>{f.elements.t.value=planTekst(e.detail)})},
  kopiraj:async()=>{const t=$('textarea',dlg);try{await navigator.clipboard.writeText(t.value);toast('Kopirano.')}catch(e){t.select();toast('Označeno je, kopiraj ručno.')}},
  dijeli:async()=>{const t=$('textarea',dlg).value;if(navigator.share)try{await navigator.share({text:t});shut()}catch(e){if(e.name!=='AbortError')window.open('https://wa.me/?text='+q(t),'_blank','noopener')}else window.open('https://wa.me/?text='+q(t),'_blank','noopener')},
  arhiviraj:async b=>{const p=P(b.dataset.id);if(await save(()=>upd('posao',p.id,{arhiva:!p.arhiva}),p.arhiva?'Vraćeno.':'Posao je u arhivi.'))shut()},
  'obrisi-posao':async b=>{const p=P(b.dataset.id);if(await ask('Obrisati posao?',`${short(p)}: brišu se i raspored, materijal, bilješke i slike. To se ne može vratiti. Ako je posao samo gotov, stavi ga u arhivu.`,'Obriši zauvijek',true)){const l=S.slika.filter(s=>s.posao_id===p.id).map(s=>s.put);if(await save(async()=>{if(l.length)await raw('/storage/v1/object/poslovi',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefixes:l})});await del('posao',p.id)},'Posao je obrisan.'))location.hash='poslovi'}},
  datoteke:b=>{const l=S.slika.filter(s=>s.posao_id===b.dataset.id);open('Datoteke',`<div class="list">${l.map(s=>`<div class="row"><div><strong>${esc(s.naziv||s.vrsta)}</strong><small>${esc(s.vrsta)}, ${esc(s.tko)}</small></div><button type="button" class="btn red" data-a="obrisi-sliku" data-id="${s.id}">Obriši</button></div>`).join('')}</div>`)},
  'obrisi-sliku':async b=>{const s=S.slika.find(x=>x.id===b.dataset.id);if(s&&await ask('Obrisati datoteku?',s.naziv,'Obriši',true))save(async()=>{await raw('/storage/v1/object/poslovi',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefixes:[s.put]})});await del('slika',s.id)},'Obrisano.')}
};
const grupa=k=>S.materijal.filter(m=>m.status==='Treba'&&(m.dobavljac||'Bez dobavljača')===k&&(!m.posao_id||P(m.posao_id)&&!P(m.posao_id).arhiva));
async function zapisi(id,r,kanal,tekst){const ok=await save(()=>ins('poruka',{posao_id:id,razlog:r,kanal,tekst,tko:ja()}),'Zapisano da je javljeno.');if(ok)delete drafts[id+r];return ok}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');if(b&&A[b.dataset.a]){if(b.tagName!=='A')e.preventDefault();A[b.dataset.a](b);return}
  const c=e.target.closest('[data-ch]');if(c){const m=c.closest('[data-msg]'),p=P(m.dataset.p),t=$('textarea',m).value.trim(),k=c.dataset.ch,ph=intl(p.telefon),r=m.dataset.r;
    const s=uloga==='dizajn'?'Sonja Nađ\n091 487 3399\nSuCasa Design':'Toni Tomljanović\n099 440 4040\nSuCasa Design';
    c.href=k==='WhatsApp'?`https://wa.me/${ph}?text=${q(t)}`:k==='SMS'?`sms:+${ph}?&body=${q(t)}`:k==='Poziv'?`tel:+${ph}`:`mailto:${q(p.mail).replace('%40','@')}?subject=${q({ponuda:'Ponuda',ponuda2:'Ponuda',termin:'Dogovor dolaska',naplata:'Uplata',recenzija:'Hvala Vam',upit:'Vaš upit',stanje:'Vaš namještaj'}[r]||'SuCasa Design')}&body=${q((t+'\n\n'+s).replace(/\n/g,'\r\n'))}`;
    setTimeout(async()=>{if(await ask(k==='Poziv'?'Jeste li se čuli?':'Je li poruka poslana?',p.kupac,k==='Poziv'?'Da, čuli smo se':'Da, poslano'))zapisi(p.id,r,k,k==='Poziv'?'':t)},700);return}
  const a=e.target.closest('[data-pic]');if(a&&$('img',a)){e.preventDefault();const s=S.slika.find(x=>x.id===a.dataset.pic),u=url.get(s.put)?.u;if(!u)return;dlg.className='photo';dlg.innerHTML=`<img src="${esc(u)}" alt="${esc(s.naziv)}"><footer><button class="btn" data-a="zatvori">Zatvori</button>${ured()?`<button class="btn red" data-a="obrisi-sliku" data-id="${s.id}">Obriši</button>`:''}</footer>`;dlg.showModal()}
});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset?.k)drafts[t.dataset.k]=t.value;else if(t.id==='ntext')drafts['n'+t.form.dataset.id]=t.value;else if(t.id==='find'){find=t.value;render()}});
document.addEventListener('submit',e=>{const f=e.target;if(f.id!=='nform')return;e.preventDefault();const t=$('#ntext').value.trim(),v=e.submitter?.value||'biljeska',id=f.dataset.id;if(!t){$('#ntext').focus();toast(v==='problem'?'Napiši što je problem.':'Upiši bilješku.');return}
  save(()=>ins('biljeska',{posao_id:id,tekst:t,tko:ja(),vrsta:v}).then(()=>{delete drafts['n'+id];$('#ntext').value=''}),v==='problem'?'Problem je javljen.':'Spremljeno.')});
document.addEventListener('change',e=>{if(e.target.id!=='fup')return;const l=[...e.target.files],id=e.target.dataset.id;if(!l.length)return;e.target.value='';
  const f=open('Što je ovo?',`<div class="big" style="margin:0">${['Mjere','Nacrt','Slika',...(ured()?['Ponuda']:[])].map(x=>`<button type="button" class="btn" style="min-height:56px;font-size:18px" data-t="${x}">${x}${x==='Ponuda'?' (dečki ne vide)':''}</button>`).join('')}</div>`);$$('[data-t]',f).forEach(b=>{b.onclick=()=>{shut();dodaj(id,l,b.dataset.t)}})});
/* povlačenje mišem na računalu */
let drag=null;
document.addEventListener('dragstart',e=>{const x=e.target.closest?.('.ev[draggable],.job[draggable]');if(!x)return;drag=x.dataset.job?{j:x.dataset.job}:{e:x.dataset.id};e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','x')});
const zone=e=>drag&&e.target.closest?.(drag.e?'.day':'.lane');
document.addEventListener('dragover',e=>{const z=zone(e);$$('.over').forEach(x=>x!==z&&x.classList.remove('over'));if(z){e.preventDefault();z.classList.add('over')}});
document.addEventListener('dragend',()=>{drag=null;$$('.over').forEach(x=>x.classList.remove('over'))});
document.addEventListener('drop',e=>{const z=zone(e);if(!z)return;e.preventDefault();const d=drag;drag=null;z.classList.remove('over');
  if(d.e){const r=S.raspored.find(x=>x.id===d.e),o=r.datum,n=z.dataset.d;if(o!==n)save(()=>upd('raspored',r.id,{datum:n}),`Prebačeno na ${DNA[dow(n)]} ${kd(n)}`,()=>save(()=>upd('raspored',r.id,{datum:o})))}
  else{const p=P(d.j);if(p&&p.faza!==z.dataset.f)dKorak(p,z.dataset.f)}});

(async()=>{if(!ses)return showLogin();try{await start()}catch(e){if(ses){$('#app').hidden=false;$('#main').innerHTML='<p class="empty">Nema veze s bazom. Provjeri internet.</p><button class="btn main" id="opet">Pokušaj ponovno</button>';$('#opet').onclick=()=>location.reload()}}})();
