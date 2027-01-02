'use strict';
{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
/* Reihenfolge nie ändern: Einträge speichern die Nummer */
const MEALS=['Frühstück','Mittagessen','Abendessen','Snacks','Supplemente'],SUP=4,MK=[['p','Protein'],['c','Kohlenh.'],['f','Fett']];
/* Weitere Nährwerte pro 100 g, freiwillig: fehlen sie (auch in alten Einträgen), gelten sie als unbekannt und nie als 0 */
const XK=['sat','sug','fib','salt'],noX=p=>XK.every(k=>p[k]==null);
/* Ältere Einträge mit Durchschnittswerten: weitere Nährwerte aus der Liste ergänzen, nur wenn Name und kcal noch übereinstimmen */
const avgX=e=>{if(!e.est||!noX(e))return e;const a=FOODS.find(f=>(f.name===e.name||f.name===e.like)&&f.k===e.k);return a?{...e,...Object.fromEntries(XK.map(k=>[k,a[k]]))}:e};
const fmt=(n,d=0)=>(+n||0).toLocaleString('de-DE',{maximumFractionDigits:d});
const num=v=>{v=String(v).trim().replace(/\s/g,'');if(v.includes(','))v=v.replace(/\./g,'').replace(',','.');return v===''?NaN:+v};
const inp=n=>n==null||isNaN(n)?'':String(Math.round(n*1000)/1000).replace('.',',');
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const dt=s=>{const[y,m,d]=s.split('-');return new Date(y,m-1,d,12)},plus=(s,n)=>{const d=dt(s);d.setDate(d.getDate()+n);return iso(d)};
const monday=s=>plus(s,-((dt(s).getDay()+6)%7));
let goal={k:2000,p:120,c:225,f:65},day=iso(new Date()),today=day,ents=[],prods=[],meal=0,cur=null,stream=null,hits=null,job=0;
/* Stern: star ist 'all' oder ein einzelner Wert (k p c f). Gerundet verglichen, so wie die Zahlen angezeigt werden */
let star='all';const STAR={all:'alle Ziele',k:'Kalorien',p:'Protein',c:'Kohlenhydrate',f:'Fett'};
/* Obst und Gemüse, freiwillig: og {on,add:[{id,date,name}]} (add = von Hand nachgetragen). Am Eintrag und Produkt ist og die Liste der Sorten:
   fehlt sie, entscheidet der Name, leer heißt ausdrücklich keins. zl am Produkt: Sorten laut Zutatenliste, nur als Vorschlag */
const OGZ=30;let og={on:false,add:[]};
const sorts=l=>Array.isArray(l)?l.filter(x=>typeof x==='string'&&x.trim()):null,ogOf=e=>e.pc?[]:sorts(e.og)??(e.ml?[]:PLANT.auto(e.name));
const won=t=>(star==='all'?['k','p','c','f']:[star]).every(k=>Math.round(t[k])>=Math.round(goal[k]));
const STARI='<svg class="star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.1L12 17.9l-6.3 3.5L7 14.3l-5.2-5 7.1-.9z"/></svg>';
/* pc: Kapseln und Tabletten in Stück, ohne Nährwerte */
const unit=e=>e.pc?'Stück':e.ml?'ml':'g';
/* por: {n,t,g} merkt sich "2 × Scheibe" zur Anzeige. Gerechnet wird immer mit der Menge g */
const porOk=(p,g)=>p&&typeof p.t==='string'&&p.n>0&&p.g>0&&Math.abs(p.n*p.g-g)<.01;
const amtT=(e,g=e.g)=>(porOk(e.por,g)?`${fmt(e.por.n,1)} × ${e.por.t} · `:'')+`${fmt(g,1)} ${unit(e)}`;
const cal=e=>({k:e.k*e.g/100,p:e.p*e.g/100,c:e.c*e.g/100,f:e.f*e.g/100});
const total=l=>l.reduce((a,e)=>{const x=cal(e);for(const k in a)a[k]+=x[k];return a},{k:0,p:0,c:0,f:0});


/* Speicher: IndexedDB, ein Eintrag pro Monat ("e-2027-01") plus "products" und "goal" */
const idb=new Promise((ok,no)=>{const r=indexedDB.open('tryharder',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const store=async(k,v)=>{const d=await idb;return new Promise((ok,no)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>ok();t.onerror=t.onabort=()=>no(t.error)})};
const readAll=async()=>{const d=await idb;return new Promise((ok,no)=>{const m=new Map(),r=d.transaction('kv').objectStore('kv').openCursor();r.onsuccess=()=>{const c=r.result;if(!c)return ok(m);m.set(c.key,c.value);c.continue()};r.onerror=()=>no(r.error)})};
const parse=(t,d)=>{try{return JSON.parse(t)??d}catch{return d}};
/* Eigene Mahlzeiten: [{id,name,at,items}], jede Zutat mit Menge g und Nährwerten pro 100 g */
let all=new Map(),pmap=new Map(),mixes=[],mx=null;
const into=()=>$('mixd').open; /* Hinzufügen-Dialog liegt über der Mahlzeit: Auswahl wird Zutat statt Eintrag */
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const putMonth=m=>store('e-'+m,[...all.values()].filter(e=>e.date.startsWith(m)));
const putProds=()=>store('products',[...pmap.values()]);
async function loadAll(){const m=await readAll();all=new Map();for(const[k,v]of m)if(k.startsWith('e-'))for(const e of v)all.set(e.id,e);pmap=new Map((m.get('products')||[]).map(p=>[p.id,p]));mixes=m.get('mixes')||[];kg=m.get('weight')||[];if(m.get('goal'))goal=m.get('goal');if(STAR[m.get('star')])star=m.get('star');if(m.get('og'))og=m.get('og');refresh();return m.has('goal')}
function refresh(){ents=[...all.values()];prods=[...pmap.values()];draw();if($('add').open)own();if($('cald').open)month()}
function ent(id=uid()){return{id,async set(e){const o=all.get(id);all.set(id,{...e,id});try{await putMonth(e.date.slice(0,7))}catch(x){o?all.set(id,o):all.delete(id);throw x}refresh()},async delete(){const o=all.get(id);if(!o)return;all.delete(id);try{await putMonth(o.date.slice(0,7))}catch(x){all.set(id,o);throw x}refresh()}}}

/* Strichcode als Fortschritt */
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
$('code').innerHTML=Array.from({length:64},()=>`<i style="width:${[.5,.5,.8,1.1][rnd()*4|0]}%"></i>`).join('');

function draw(){
  const l=ents.filter(e=>e.date===day),t=total(l),r=Math.round(goal.k)-Math.round(t.k);
  const n=dt(day);$('day').textContent=day===today?'Heute':day===plus(today,-1)?'Gestern':n.toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'long'});
  $('next').disabled=day>=today;
  $('kcal').textContent=fmt(t.k);$('left').textContent=fmt(Math.abs(r));$('leftl').textContent=(r<0?'kcal über':'kcal übrig bis')+' '+fmt(goal.k);
  $('star').hidden=!won(t);$('star').innerHTML=`${STARI} Ziel erreicht: ${STAR[star]}`;
  const pc=t.k/goal.k;[...$('code').children].forEach((b,i,a)=>b.classList.toggle('on',(i+.5)/a.length<pc));$('code').classList.toggle('over',pc>1.1);
  $('code').setAttribute('aria-label',Math.round(pc*100)+' Prozent vom Tagesziel');
  $('mac').innerHTML=MK.map(([k,n])=>`<div>${n}<br><b class="num">${fmt(t[k])}</b> / ${fmt(goal[k])} g<div><i style="width:${Math.min(100,t[k]/goal[k]*100||0)}%"></i></div></div>`).join('');
  $('meals').innerHTML=MEALS.map((m,i)=>{const x=l.filter(e=>e.meal===i).sort((a,b)=>a.at-b.at);return `<section class="meal"><div class="mh"><h2>${m}</h2>${x.length?`<span>${fmt(total(x).k)} kcal</span>`:''}<button data-add="${i}" aria-label="${m}: hinzufügen">Hinzufügen</button></div>${x.map(e=>{const c=cal(e);return `<button class="row" data-e="${esc(e.id)}"><span>${esc(e.name)}<small>${e.est?'geschätzt · ':''}${esc(amtT(e))}${e.pc?'':` · P ${fmt(c.p)} · K ${fmt(c.c)} · F ${fmt(c.f)}`}</small></span>${e.pc?'':`<b>${fmt(c.k)}</b>`}</button>`}).join('')}</section>`}).join('');
  const m=monday(day),w=Array.from({length:7},(_,i)=>{const d=plus(m,i);const t=total(ents.filter(e=>e.date===d));return{d,k:t.k,s:won(t)}}),max=Math.max(goal.k*1.3,...w.map(x=>x.k*1.13));
  const f=w.filter(x=>x.k&&x.d<today);
  $('avg').textContent=f.length?`Im Schnitt ${fmt(f.reduce((a,x)=>a+x.k,0)/f.length)} kcal an ${f.length} ${f.length>1?'abgeschlossenen Tagen':'abgeschlossenen Tag'}, Ziel ${fmt(goal.k)}`:`Gestrichelte Linie: dein Ziel von ${fmt(goal.k)} kcal`;
  $('wk').innerHTML=w.map(x=>`<button data-d="${x.d}" class="${x.d===day?'sel':''}" ${x.d>today?'disabled':''}>${x.s?`<span aria-label="Ziel erreicht">${STARI}</span>`:''}<span>${x.k?fmt(x.k):''}</span><i style="height:${x.k/max*140}px"></i><span>${dt(x.d).toLocaleDateString('de-DE',{weekday:'short'})}</span></button>`).join('')+`<div class="goal" style="bottom:${22+goal.k/max*140}px"></div>`;
  drawKg();drawOg();
}
const note=t=>{$('note').hidden=!t;$('notet').textContent=t||''};
function go(d){if(d>today)return;day=d;draw()}
const ok=async p=>{try{await p;return true}catch{note('Speichern hat nicht geklappt. Ist der Handyspeicher voll?');return false}};

/* Kalender: Monat mit kcal und Stern, darunter der gewählte Tag */
let cm='',cd='';
function month(){
  const by=new Map();for(const e of ents)if(e.date.startsWith(cm))by.set(e.date,[...(by.get(e.date)||[]),e]);
  const d1=dt(cm+'-01'),n=new Date(d1.getFullYear(),d1.getMonth()+1,0).getDate(),days=Array.from({length:n},(_,i)=>cm+'-'+String(i+1).padStart(2,'0'));let stars=0;
  $('c-m').textContent=d1.toLocaleDateString('de-DE',{month:'long',year:'numeric'});$('c-next').disabled=cm>=today.slice(0,7);
  $('c-g').innerHTML=['Mo','Di','Mi','Do','Fr','Sa','So'].map(x=>`<span>${x}</span>`).join('')+days.map((d,i)=>{
    const l=by.get(d),t=total(l||[]),s=!!l&&won(t);if(s)stars++;
    return `<button type="button" data-c="${d}" ${i?'':`style="grid-column:${(d1.getDay()+6)%7+1}"`} class="${l?'':'none'}${d===today?' now':''}${d===cd?' sel':''}" ${d>today?'disabled':''} aria-pressed="${d===cd}" aria-label="${dt(d).toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'})}${l?`, ${fmt(t.k)} kcal`:', nichts eingetragen'}${s?', Ziel erreicht':''}"><b>${i+1}</b>${l?`<small>${fmt(t.k)}</small>`:''}${s?STARI:''}</button>`}).join('');
  stats(by);
  $('c-leg').innerHTML=`Zahlen in kcal. ${STARI} Ziel erreicht (${STAR[star]}), in diesem Monat ${stars}-mal.`;
  const l=by.get(cd)||[],t=total(l);
  $('c-d').innerHTML=cd.startsWith(cm)?`<div class="mh"><h2>${dt(cd).toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'long'})}</h2>${l.length&&won(t)?STARI:''}<button type="button" class="main" id="c-open">Tag öffnen</button></div>`+
    (l.length?`<p style="margin:6px 0 4px">${fmt(t.k)} kcal · P ${fmt(t.p)} · K ${fmt(t.c)} · F ${fmt(t.f)}</p>`+MEALS.map((m,i)=>{const x=l.filter(e=>e.meal===i).sort((a,b)=>a.at-b.at);return x.length?`<h3>${m}</h3>`+x.map(e=>`<div class="row"><span>${esc(e.name)}<small>${e.est?'geschätzt · ':''}${esc(amtT(e))}</small></span>${e.pc?'':`<b>${fmt(cal(e).k)}</b>`}</div>`).join(''):''}).join(''):'<p class="mut" style="margin-top:8px">Nichts eingetragen.</p>'):'<p class="mut">Tippe auf einen Tag, um zu sehen, was du gegessen hast.</p>'}
/* Monat in Zahlen. Der laufende Tag zählt beim Schnitt nicht mit, bei der Serie nur, wenn das Ziel schon erreicht ist */
function stats(by){
  const t=[...by].filter(([d])=>d<today).map(([,l])=>total(l)).filter(t=>t.k>0),avg=k=>t.reduce((a,x)=>a+x[k],0)/t.length;
  const g=new Map();for(const e of ents){if(!g.has(e.date))g.set(e.date,[]);g.get(e.date).push(e)}const w=new Set([...g].filter(([,l])=>won(total(l))).map(([d])=>d));
  let run=0,best=0;for(let d=w.has(today)?today:plus(today,-1);w.has(d);d=plus(d,-1))run++;for(const d of w)if(!w.has(plus(d,-1))){let n=1;while(w.has(plus(d,n)))n++;best=Math.max(best,n)}
  const day1=n=>n===1?'1 Tag':n+' Tage';
  $('c-st').innerHTML=`<div>Ø kcal<b>${t.length?fmt(avg('k')):'–'}</b><small>Ziel ${fmt(goal.k)}</small></div><div>Ø Protein<b>${t.length?fmt(avg('p'))+' g':'–'}</b><small>Ziel ${fmt(goal.p)} g</small></div><div>Serie ${STARI}<b>${day1(run)}</b><small>Rekord ${day1(best)}</small></div>`}
const shift=n=>{const d=dt(cm+'-01');d.setMonth(d.getMonth()+n);cm=iso(d).slice(0,7);month()};

/* Tagesübersicht. Richtwerte: EU-Referenzmengen für Erwachsene (2.000 kcal), Ballaststoffe nach DGE */
const ND=[['k','Kalorien','kcal',0],['p','Protein','g',0],['c','Kohlenhydrate','g',0],['sug','davon Zucker','g',1],['f','Fett','g',0],['sat','davon gesättigte Fettsäuren','g',1],['fib','Ballaststoffe','g',1],['salt','Salz','g',2]];
const REF={sug:[90,'höchstens'],sat:[20,'höchstens'],fib:[30,'mindestens'],salt:[6,'höchstens']};
const amt=(e,k)=>e[k]==null?null:e[k]*e.g/100;
let pick='k';const dayList=()=>ents.filter(e=>e.date===day&&!e.pc).map(avgX);
function detail(){
  const l=dayList().sort((a,b)=>a.meal-b.meal||a.at-b.at),t={},has={};
  for(const[k]of ND){const v=l.map(e=>amt(e,k)).filter(v=>v!=null);has[k]=v.length;t[k]=v.reduce((a,b)=>a+b,0)}
  $('dett').textContent='Nährwerte: '+$('day').textContent;$('from').hidden=$('d-t').hidden=!l.length;
  if(!l.length){$('detc').innerHTML='<p class="mut">An diesem Tag ist noch nichts mit Nährwerten eingetragen.</p>';return}
  const r=Math.round(goal.k)-Math.round(t.k),en=[['p','Protein',4,'--cp'],['c','Kohlenh.',4,'--cc'],['f','Fett',9,'--cf']].map(([k,n,q,c])=>({k,n,c,e:t[k]*q})),sum=en.reduce((a,x)=>a+x.e,0);
  const bar=(n,v,d,max,txt,sub='',hot=false)=>`<div class="bar"><div><span>${n}</span><span><b>${txt}</b></span></div><div class="trk"><i style="width:${Math.min(100,max>0?v/max*100:0)}%"></i></div>${sub?`<small class="${hot?'hot':''}">${sub}</small>`:''}</div>`;
  const goalBar=([k,n,,d])=>bar(n,t[k],d,goal[k],`${fmt(t[k],d)} von ${fmt(goal[k])} g`);
  const refBar=([k,n,u,d])=>{const[m,w]=REF[k],gs=l.filter(e=>e.est&&e[k]!=null).length,part=has[k]<l.length,over=w==='höchstens'&&t[k]>m;n=n.replace('davon ','');n=n[0].toUpperCase()+n.slice(1);
    if(!has[k])return bar(n,0,d,m,'keine Angabe','Bei keinem Eintrag bekannt');
    return bar(n,t[k],d,m,`${part?'mind. ':''}${fmt(t[k],d)} g`,`${over?'▲ Über dem Richtwert: ':'Richtwert: '}${w} ${m} g${part?`. Bekannt bei ${has[k]} von ${l.length} Einträgen${gs?`, ${gs} davon geschätzt`:''}`:gs?`. ${gs} von ${l.length} Einträgen geschätzt`:''}`,over)};
  const late=new Set(l.filter(needs).map(e=>e.code)).size;
  $('detc').innerHTML=`<div class="hero"><p><span class="num">${fmt(t.k)}</span><br>kcal gegessen</p><p><b>${fmt(Math.abs(r))} kcal</b><br>${r<0?'über dem Ziel':'bis zum Ziel'}</p></div>`+
    (sum>0?`<section><h3>Woraus die Energie kommt</h3><div class="split" role="img" aria-label="${en.map(x=>`${x.n} ${fmt(x.e/sum*100)} Prozent`).join(', ')}">${en.filter(x=>x.e>0).map(x=>`<i style="flex:${x.e} 0 0;background:var(${x.c})"></i>`).join('')}</div><div class="leg">${en.map(x=>`<div><i style="background:var(${x.c})"></i>${x.n}<b>${fmt(x.e/sum*100)} %</b><small>${fmt(t[x.k])} g</small></div>`).join('')}</div></section>`:'')+
    `<section><h3>Deine Ziele</h3>${ND.filter(x=>'pcf'.includes(x[0])).map(goalBar).join('')}</section>`+
    `<section><h3>Weitere Nährwerte</h3>${ND.filter(x=>REF[x[0]]).map(refBar).join('')}${late?`<button type="button" id="late">Fehlende Werte nachladen</button>`:''}<p class="mut">Richtwerte für Erwachsene bei 2.000 kcal am Tag, nicht persönlich berechnet.</p></section>`;
  $('d-n').innerHTML=ND.map(([k,n])=>`<option value="${k}"${k===pick?' selected':''}>${n.replace('davon ','').replace(/^./,c=>c.toUpperCase())}</option>`).join('');sources(l,t);
  $('d-tab').innerHTML=`<table><tr><th scope="col">Lebensmittel</th>${ND.map(([,n,u])=>`<th scope="col">${n.replace('davon ','').replace('gesättigte Fettsäuren','ges. Fett')} ${u}</th>`).join('')}</tr>${l.map(e=>`<tr><td>${esc(e.name)}${e.est?'<br><small>geschätzt</small>':''}</td>${ND.map(([k,,,d])=>`<td>${e[k]==null?'–':fmt(amt(e,k),d)}</td>`).join('')}</tr>`).join('')}<tr><th scope="row">Summe</th>${ND.map(([k,,,d])=>`<th>${has[k]?(has[k]<l.length?'mind. ':'')+fmt(t[k],d):'–'}</th>`).join('')}</tr></table>`}
function sources(l=dayList()){
  const[k,,u,d]=ND.find(x=>x[0]===pick),m=new Map();for(const e of l){const v=amt(e,k);if(v!=null)m.set(e.name,(m.get(e.name)||0)+v)}
  const a=[...m].filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]),top=a.slice(0,8),rest=a.slice(8).reduce((s,x)=>s+x[1],0);if(rest)top.push([`${a.length-8} weitere`,rest]);
  $('d-l').innerHTML=top.map(([n,v])=>`<div class="bar"><div><span>${esc(n)}</span><span><b>${fmt(v,d)} ${u}</b></span></div><div class="trk"><i style="width:${v/Math.max(...top.map(x=>x[1]))*100}%"></i></div></div>`).join('')||'<p class="mut">Dazu gibt es an diesem Tag keine Angaben.</p>'}
/* Höchstens 10 Produkte auf einmal, erlaubt sind 15 Abfragen pro Minute */
async function late(){
  const b=$('late'),d=day,codes=[...new Set(ents.filter(e=>e.date===d&&needs(e)).map(e=>e.code))].slice(0,10);b.disabled=true;b.textContent='Ich lade …';let bad=false;
  for(const c of codes){const e0=ents.find(e=>e.date===d&&e.code===c&&needs(e));if(!e0)continue;const x=await extras(e0);if(!x){bad=true;break}
    for(const e of ents.filter(e=>e.date===d&&e.code===c&&needs(e)))if(!await ok(ent(e.id).set({...strip(e),...(e.k===e0.k?x:{tried:true})})))return detail();
    const p=prods.find(p=>p.code===c);if(p&&needs(p)&&p.k===e0.k){pmap.set(p.id,{...p,...x});await ok(putProds().then(refresh))}}
  if(day===d)detail();if(bad&&$('late'))$('late').textContent='Keine Verbindung. Noch einmal versuchen'}

/* Hinzufügen */
const msg=t=>{$('msg').hidden=!t;$('msg').textContent=t||''};
const words=t=>t.toLowerCase().split(/[\s,]+/).filter(Boolean);
let sugg=new Map();function own(){
  const q=$('q').value.trim().toLowerCase(),w=words(q),has=n=>w.every(x=>n.toLowerCase().includes(x)),nr=/^\d+$/.test(q);
  const mixn=new Set(into()?[]:mixes.map(m=>m.name.toLowerCase()));
  const mine=prods.filter(p=>!(into()&&p.pc)&&(p.code||!mixn.has(p.name.toLowerCase()))).filter(p=>!q||p.code===q||!nr&&has(p.name)).sort((a,b)=>b.at-a.at);
  /* Ohne Suche: zuerst, was in dieser Rubrik in den letzten 60 Tagen am häufigsten war, mit der dort zuletzt genommenen Menge */
  const key=x=>x.code||x.name.toLowerCase(),used=new Map(),since=plus(today,-60);for(const e of ents)if(e.meal===meal&&e.date>=since){const u=used.get(key(e))||{n:0,at:0};u.n++;if(e.at>u.at){u.at=e.at;u.e=e}used.set(key(e),u)}
  const often=q?[]:mine.filter(p=>used.has(key(p))).sort((a,b)=>used.get(key(b)).n-used.get(key(a)).n||b.at-a.at).slice(0,8).map(p=>{const e=used.get(key(p)).e;return!!e.pc===!!p.pc&&!!e.ml===!!p.ml?{...p,last:e.g,por:e.por}:p}),oi=new Set(often.map(p=>p.id)),rest=mine.filter(p=>!oi.has(p.id)).slice(0,q?10:6);
  sugg=new Map([...often,...rest].map(p=>[p.id,p]));
  const avg=nr||!q&&!cur?.code?FOODS.slice(0,cur?.code?undefined:0):FOODS.filter(f=>has(f.name)).slice(0,cur?.code?undefined:10);
  const plusb=(k,i,t)=>`<button class="plus" data-${k}="${esc(i)}" aria-label="${esc(t)} sofort eintragen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg></button>`;
  const known=p=>{const r=row(p,'p',p.id);return p.last>0&&!into()?`<div class="qr">${r}${plusb('q',p.id,`${p.name}, ${amtT(p,p.last)}`)}</div>`:r};
  const row=(p,k,i)=>`<button class="row" data-${k}="${esc(i)}"><span>${esc(p.name)}<small>${p.pc?'ohne Nährwerte':`${fmt(p.k)} kcal pro 100 ${unit(p)}`}${p.last?`, zuletzt ${esc(amtT(p,p.last))}`:''}</small></span></button>`;
  const sec=(t,h)=>h?`<p style="font-weight:700;padding-top:10px">${t}</p>${h}`:'';
  $('ownt').hidden=true;
  const mix=into()||cur?.code||nr?[]:mixes.filter(m=>!q||has(m.name)).sort((a,b)=>(used.get(b.name.toLowerCase())?.n||0)-(used.get(a.name.toLowerCase())?.n||0)||b.at-a.at);
  $('own').innerHTML=(into()||cur?.code||q&&!mix.length?'':`<div class="oh"><span>Eigene Mahlzeiten</span><button data-new>Neue Mahlzeit</button></div>`)+mix.map(m=>`<div class="qr"><button class="row" data-m="${esc(m.id)}"><span>${esc(m.name)}<small>${m.items.length} ${m.items.length>1?'Zutaten':'Zutat'} · ${esc(m.items.map(x=>x.name).join(', '))}</small></span><b>${fmt(total(m.items).k)} kcal</b></button>${plusb('qm',m.id,m.name)}</div>`).join('')+sec('Produkte aus Open Food Facts',(hits||[]).map((p,i)=>row(p,'h',i)).join(''))+(cur?.code?'':sec(`Oft unter „${MEALS[meal]}“`,often.map(known).join(''))+sec(q?'Schon mal gegessen':often.length?'Anderes zuletzt':'Zuletzt gegessen',rest.map(known).join('')))+sec('Durchschnittswerte',avg.map(p=>row(p,'f',FOODS.indexOf(p))).join(''))||`<p class="mut">${q?'Tippe auf „Suchen“, um in Open Food Facts nachzusehen.':'Was du einträgst, steht beim nächsten Mal hier.'}</p>`}
function openAdd(i){meal=i;hits=null;cur=null;$('addt').textContent='Zutat hinzufügen';$('addt').hidden=!into();$('addm').hidden=$('adds').hidden=into();$('addm').innerHTML=MEALS.map((m,n)=>`<option${n===i?' selected':''}>${m}</option>`).join('');$('q').value='';msg('');own();
  yest();$('add').showModal()}
function yest(){const l=ents.filter(e=>e.date===plus(day,-1)&&e.meal===meal).sort((a,b)=>a.at-b.at);$('copy').hidden=into()||!l.length;$('copy').innerHTML=`Wie am Vortag: ${fmt(total(l).k)} kcal<small>${esc(l.map(e=>e.name).join(', '))}</small>`}
const nowMeal=()=>{const d=new Date(),h=d.getHours()+d.getMinutes()/60;return h>=4&&h<11?0:h>=11&&h<14.5?1:h>=17&&h<21.5?2:3};
const valid=c=>/^(\d{8}|\d{12,14})$/.test(c)&&(10-[...c].slice(0,-1).reverse().reduce((a,x,i)=>a+x*(i%2?1:3),0)%10)%10===+c.at(-1);

/* Barcode lesen: erst Browser-Scanner, dann ZXing */
let det;
async function read(cv,thorough){
  if(det===undefined){det=null;try{if('BarcodeDetector'in window&&(await BarcodeDetector.getSupportedFormats()).includes('ean_13'))det=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e']})}catch{}}
  if(det)try{for(const r of await det.detect(cv))if(valid(r.rawValue))return r.rawValue}catch{}
  const Z=window.ZXing;if(!Z)return null;
  const h=new Map([[Z.DecodeHintType.POSSIBLE_FORMATS,[Z.BarcodeFormat.EAN_13,Z.BarcodeFormat.EAN_8,Z.BarcodeFormat.UPC_A]],[Z.DecodeHintType.TRY_HARDER,true]]);
  for(const max of thorough?[1600,1000,640,400]:[800])for(const rot of thorough?[0,90]:[0]){
    const s=Math.min(1,max/Math.max(cv.width,cv.height)),w=Math.round(cv.width*s),hh=Math.round(cv.height*s),c=document.createElement('canvas');
    c.width=rot?hh:w;c.height=rot?w:hh;const x=c.getContext('2d',{willReadFrequently:true});if(rot){x.translate(hh,0);x.rotate(Math.PI/2)}x.drawImage(cv,0,0,w,hh);
    try{const r=new Z.MultiFormatReader();r.setHints(h);const t=r.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(c)))).getText();if(valid(t))return t}catch{}
    if(thorough)await new Promise(r=>setTimeout(r));
  }
  return null}
async function canvas(file,max=2000){const b=await createImageBitmap(file,{imageOrientation:'from-image'}),s=Math.min(1,max/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*s;c.height=b.height*s;c.getContext('2d').drawImage(b,0,0,c.width,c.height);return c}

const get=async u=>{try{const r=await fetch(u,{signal:AbortSignal.timeout(15000)});return{st:r.status,d:parse(await r.text(),null)}}catch{return{st:0,d:null}}};
/* Ohne "quantity" lässt die API neben "nutriments" Menge und Einheit weg, Getränke stünden dann in g */
const FL='code,product_name,product_name_de,brands,nutriments,categories_tags,quantity,product_quantity,product_quantity_unit,serving_quantity,nutrition_data_per,ingredients_text_de,ingredients_text';
const val=v=>v==null||v===''||!isFinite(v)?null:Math.max(0,Math.round(+v*100)/100);
/* Die Suche liefert Marken als "xx:gutes-land", die Produktabfrage als "Gutes Land, Kaufland" */
const brand=b=>{const s=String((Array.isArray(b)?b[0]:b)||'').split(',')[0].trim(),n=s.replace(/^[a-z]{2}:/,'');return n===s||n!==n.toLowerCase()?n:n.split('-').map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(' ')};
/* Fehlt die Einheit, entscheiden Kategorie oder Name. Über 100 kcal ist es eher Pulver oder Schokolade als ein Getränk */
const liquid=(p,nm,k)=>{const u=p.product_quantity_unit||String(p.quantity||'').match(/\d\s*(ml|cl|l|k?g)\b/i)?.[1];if(p.nutrition_data_per==='100ml')return true;if(u)return/^(ml|cl|l)$/i.test(u);
  const t=p.categories_tags||[];return k<=100&&(t.includes('en:beverages')||!!alike(nm,t)?.ml)};
function food(p){
  const n=p.nutriments||{},kj=val(n['energy-kj_100g']??n.energy_100g),k=val(n['energy-kcal_100g'])??(kj==null?null:Math.round(kj/4.184));
  const br=brand(p.brands),nm=String(p.product_name_de||p.product_name||'').trim();
  const v={p:val(n.proteins_100g),c:val(n.carbohydrates_100g),f:val(n.fat_100g)},miss=[['p','Protein'],['c','Kohlenhydrate'],['f','Fett']].filter(([x])=>v[x]==null).map(x=>x[1]);
  return{name:(nm.toLowerCase().includes(br.toLowerCase())?nm:br+' '+nm).trim().slice(0,120),k,p:v.p||0,c:v.c||0,f:v.f||0,miss,sat:val(n['saturated-fat_100g']),sug:val(n.sugars_100g),fib:val(n.fiber_100g),salt:val(n.salt_100g),ml:liquid(p,nm,k),portion:val(p.serving_quantity)||val(p.product_quantity),zl:PLANT.scan(p.ingredients_text_de||p.ingredients_text).slice(0,20),ps:[['Portion',val(p.serving_quantity)],['Packung',val(p.product_quantity)]].filter(([t,g])=>g>0&&!(t==='Portion'&&g===100)).map(([t,g])=>({t,g})),code:String(p.code||'')||null,tags:p.categories_tags||[],from:'off'}}
const full=f=>f.k!=null&&f.k<=900&&f.miss.length<3;
/* Alternative: genaueste Kategorie zuerst, sonst ein Wort aus dem Namen */
function alike(name,tags){
  for(const t of[...tags].reverse()){const f=FOODS.find(f=>f.tags.includes(t.replace(/^\w+:/,'')));if(f)return f}
  const w=words(name);return FOODS.find(f=>{const x=words(f.name)[0];return x.length>3&&w.some(y=>y===x||y.endsWith(x))})}
const offUrl=code=>`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${FL}`;
/* Früher gespeicherte Produkte einmalig um die weiteren Nährwerte ergänzen. Nur wenn die kcal passen, eigene Werte bleiben */
async function extras(p){
  const{st,d}=await get(offUrl(p.code));if(st!==200&&st!==404)return null;
  const f=d?.product&&d.status!==0?food(d.product):null,o={tried:true};
  if(f&&f.k!=null&&Math.abs(f.k-p.k)<=Math.max(3,p.k*.05))for(const k of XK)o[k]=f[k];return o}
const needs=p=>!!p.code&&!p.pc&&!p.est&&!p.tried&&noX(p);
async function openOwn(p){
  if(!needs(p))return openFood(p);const my=++job;msg('Ich lade die weiteren Nährwerte …');const x=await extras(p);if(my===job&&$('add').open)openFood({...p,...x})}
async function byCode(code){
  const my=++job,p=prods.find(p=>p.code===code);if(p&&!p.est)return openOwn(p);
  msg(`Barcode ${code} erkannt, ich suche das Produkt …`);
  const{st,d}=await get(offUrl(code));
  if(my!==job||!$('add').open)return;
  const f=d?.product&&d.status!==0?food(d.product):null;
  if(f&&full(f))return openFood({...f,code});
  if(p)return openFood(p);
  const a=f&&alike(f.name,f.tags);
  if(a)return openFood({...a,name:f.name||a.name,like:a.name,portion:f.portion||a.portion,zl:f.zl,code});
  cur={code,name:f?.name||''};$('q').value='';own();
  msg(st===0?'Keine Verbindung zur Produktdatenbank. Wähle unten einen ähnlichen Durchschnittswert oder versuch es später noch einmal.':st===429||st>=500?'Die Produktdatenbank ist gerade überlastet. Warte eine Minute oder wähle unten einen ähnlichen Durchschnittswert.':`${f?.name?`„${f.name}“ steht ohne Nährwerte in der Datenbank.`:'Dieses Produkt steht nicht in der Datenbank.'} Wähle unten, was am ehesten passt, oder tippe auf „Selbst eintragen“ und fotografier die Nährwerttabelle. Beim nächsten Scan ist es dann gespeichert.`)}
async function photo(file){
  if(!file)return;msg('Ich lese den Barcode …');let c;
  try{c=await canvas(file)}catch{return msg('Dieses Bild kann ich nicht öffnen.')}
  const code=await read(c,true);code?byCode(code):msg('Auf diesem Bild ist kein lesbarer Barcode.')}
async function find(q){
  if(!q)return;const d=q.replace(/\s/g,'');if(/^\d{8,14}$/.test(d))return valid(d)?byCode(d):msg('Diese Barcode-Nummer stimmt nicht. Prüf bitte die Ziffern.');
  const my=++job,e=encodeURIComponent(q);msg('Ich suche in Open Food Facts …');
  const use=l=>Array.isArray(l)?l.map(food).filter(f=>f.name&&full(f)).slice(0,15):null;
  let l=use((await get(`https://search.openfoodfacts.org/search?q=${e}&langs=de&page_size=30&fields=${FL}`)).d?.hits);
  if(my!==job||!$('add').open)return;
  /* Marke plus Produkt ("ja! skyr") findet nur die zweite Adresse, deshalb auch bei 0 Treffern */
  if(!l?.length){
    const u=`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${e}&search_simple=1&action=process&json=1&lc=de&page_size=30&fields=${FL}`;let x=await get(u);
    if(x.st===503){await new Promise(r=>setTimeout(r,2000));if(my!==job||!$('add').open)return;x=await get(u)}
    l=use(x.d?.products)}
  if(my!==job||!$('add').open)return;
  hits=l;
  msg(hits?hits.length?'':'Dazu gibt es keine Produkte mit Nährwerten. Schau bei den Durchschnittswerten oder trag die Werte selbst ein.':'Die Produktdatenbank ist gerade nicht erreichbar. Die Durchschnittswerte gehen trotzdem.');own()}
let lit=false;async function live(){
  msg('');job++;try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1280}}})}catch(e){return msg('Die Kamera ist nicht verfügbar. Erlaube sie in den Einstellungen für diese Seite oder App. Die Barcode-Nummer kannst du auch eintippen.')}
  const my=stream;if(!$('add').open)return off();$('cam').hidden=false;$('vid').srcObject=my;$('live').hidden=true;const tr=my.getVideoTracks()[0];$('torch').hidden=!tr.getCapabilities?.().torch;lit=false;msg('Halte den Barcode ruhig und gut beleuchtet ins Bild. Er wird automatisch erkannt.');await $('vid').play().catch(()=>{});
  const c=document.createElement('canvas');
  while(stream===my){const v=$('vid');if(v.videoWidth){c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d',{willReadFrequently:true}).drawImage(v,0,0);const code=await read(c);if(code&&stream===my){off();navigator.vibrate?.(60);byCode(code);return}}await new Promise(r=>setTimeout(r,180))}}
function off(){stream?.getTracks().forEach(t=>t.stop());stream=null;$('cam').hidden=true;$('live').hidden=false;$('vid').srcObject=null}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&stream)off()});


/* Lebensmittel-Formular */
const pcs=()=>$('f-unit').selectedIndex===3;
/* "Stück" gibt es nur bei Supplementen. Dann fallen die Nährwertfelder weg */
/* Portionen: übliche Maße nach Name (PORTIONS), dazu Angaben der Packung und eigene (ps am Produkt) */
let pt=null,pl=[];
const std=f=>(PORTIONS[f.like]||PORTIONS[f.name]||[]);
function loadPor(f){
  const k=f.code||(f.name||'').toLowerCase(),p=f.name?prods.find(p=>(p.code||p.name.toLowerCase())===k):null;
  const own=(f.ps||p?.ps||(f.portion>0&&f.portion!==100&&!std(f).length?[{t:'Portion',g:f.portion}]:[])).filter(x=>x&&typeof x.t==='string'&&x.g>0),names=new Set(own.map(x=>x.t));
  pl=[...own.map(x=>({...x,own:true})),...std(f).filter(x=>!names.has(x.t))];if(!pl.length&&f.ml)pl=[{t:'Glas',g:200}];
  const g=f.date?f.g:f.last;pt=porOk(f.por,g)?{...f.por}:null;if(pt&&!pl.some(x=>x.t===pt.t&&x.g===pt.g))pl.unshift({t:pt.t,g:pt.g,own:true});$('po-own').hidden=true;drawPor()}
function drawPor(){
  const on=pcs(),u=$('f-unit').selectedIndex===2?'ml':'g';$('f-po').hidden=on;$('chips').hidden=!on&&pl.length>0;
  $('po-l').innerHTML=pl.map((x,i)=>`<button type="button" data-po="${i}" aria-pressed="${!!pt&&pt.t===x.t&&pt.g===x.g}">${esc(x.t)} <span style="font-weight:400">${fmt(x.g,1)} ${u}</span></button>`).join('')+'<button type="button" class="bare" data-own>Eigene Portion</button>';
  $('po-n').hidden=!pt;$('po-o').textContent=pt?`${fmt(pt.n,1)} × ${pt.t}`:'';$('po-del').hidden=!pl.some(x=>x.own&&pt&&x.t===pt.t&&x.g===pt.g);$('po-u').textContent=u==='ml'?'Milliliter':'Gramm'}
function setPor(x,n){pt={n,t:x.t,g:x.g};if($('f-unit').selectedIndex===1)$('f-unit').selectedIndex=0;$('f-amt').value=inp(n*x.g);drawPor();calc()}
function pieces(){
  const u=$('f-unit'),may=!into()&&(+$('f-meal').value===SUP||!!cur?.pc);if(may&&u.options.length<4)u.add(new Option('Stück','1'));if(!may&&u.options.length>3){if(pcs())u.selectedIndex=0;u.remove(3)}
  const on=pcs();$('f-pc').hidden=!on;$('f-nut').hidden=on;$('f-nut').disabled=on;chips(cur||{},u.selectedIndex===2);$('f-og').hidden=!og.on||on;if(on)pt=null;drawPor();calc()}
function chips(f,ml){const pc=pcs(),set=[...new Set(pc?[f.pc&&f.last,1,2,3,4]:[f.pc?0:f.last,f.portion,50,100,150,200,250])].filter(x=>x>0).slice(0,6);
  $('chips').innerHTML=set.map(x=>`<button type="button" data-g="${x}">${fmt(x,1)} ${pc?'Stück':ml?'ml':'g'}</button>`).join('')}
let lab=0;const reading=on=>{$('scan').disabled=on;$('scan').textContent=on?'Ich lese die Tabelle …':'Nährwerttabelle fotografieren'};
/* Foto der Nährwerttabelle: füllt nur das Formular, gespeichert wird erst nach Kontrolle */
async function label(file){
  if(!file||!$('food').open)return;const my=++lab,s=$('src'),say=t=>{s.hidden=false;s.textContent=t};$('sorts').hidden=true;reading(true);say('Ich lese die Tabelle. Das kann eine Minute dauern, das Foto bleibt auf deinem Gerät.');
  let r;try{r=await LABEL.read(await canvas(file,3600))}catch{r=null}
  if(my!==lab||!$('food').open)return;reading(false);
  if(!r)return say('Das Foto konnte ich nicht auswerten. Trag die Werte bitte selbst ein.');
  /* Mehrere Sorten auf einer Packung: der Nutzer wählt seine Spalte an den kcal */
  if(r.sorts){for(const k of['k','p','c','f',...XK])$('f-'+k).value='';calc();say('Auf der Packung stehen mehrere Sorten. Such deine Sorte in der Tabelle und tippe hier auf die kcal aus ihrer Spalte. Fehlt deine, trag die Werte selbst ein.');
    const b=$('sorts');b.hidden=false;b.innerHTML=r.sorts.map((x,i)=>`<button type="button" data-s="${i}" aria-pressed="false">${fmt(x.k)} kcal</button>`).join('');
    b.onclick=e=>{const t=e.target.closest('[data-s]');if(!t)return;for(const x of b.children)x.setAttribute('aria-pressed',x===t);fill(r.sorts[t.dataset.s],say,true)};return}
  fill(r,say)}
function fill(r,say,all){
  const N=[['k','kcal'],['p','Protein'],['c','Kohlenhydrate'],['f','Fett']],got=N.filter(([x])=>r[x]!=null),miss=N.filter(([x])=>r[x]==null).map(x=>x[1]);
  if(!got.length)return say('Auf dem Foto habe ich keine Nährwerte gefunden. Fotografier nur die Tabelle, gerade von vorn, hell und ohne Spiegelung.');
  for(const[x]of N)$('f-'+x).value=inp(r[x]);if(all)for(const x of XK)$('f-'+x).value='';for(const x of XK)if(r[x]!=null){$('f-'+x).value=inp(r[x]);$('f-more').open=true}
  if(r.ml&&$('f-unit').selectedIndex!==1)$('f-unit').selectedIndex=2;cur={...cur,est:false,like:null,portion:r.portion||cur.portion};if(r.portion&&r.portion!==100){pl=[{t:'Portion',g:r.portion,own:true},...pl.filter(x=>x.t!=='Portion')];if(pt?.t==='Portion')pt=null}drawPor();chips(cur,$('f-unit').selectedIndex===2);
  say('Vom Foto gelesen. Vergleiche die Werte pro 100 g unten mit der Packung, einzelne Ziffern können falsch sein.'+(miss.length?` Nicht lesbar: ${miss.join(', ')}. Trag das bitte nach.`:''));calc()}
function openFood(f){
  off();$('sorts').hidden=true;f=avgX(f);cur={...f};const ed=!!f.date,ml=!!f.ml;
  $('foodt').textContent=ed?'Eintrag ändern':'Wie viel davon?';$('f-name').value=f.name||'';$('f-k').value=inp(f.k);$('f-p').value=inp(f.p);$('f-c').value=inp(f.c);$('f-f').value=inp(f.f);for(const k of XK)$('f-'+k).value=inp(f[k]);$('f-more').open=!noX(f);
  $('f-unit').selectedIndex=ml?2:0;$('f-amt').value=ed?inp(f.g):f.last>0?inp(f.last):'';$('f-nd').open=f.k==null||!!f.like||!(ed||f.last>0||f.est);$('f-sum').textContent=f.k==null?'':`· ${fmt(f.k)} kcal`;
  $('f-meal').innerHTML=MEALS.map((m,i)=>`<option value="${i}">${m}</option>`).join('');$('f-meal').value=ed?f.meal:meal;$('f-ml').hidden=into();$('save').textContent=into()?'Als Zutat übernehmen':'Speichern';
  const s=$('src');s.hidden=!(f.from||f.est);s.textContent=f.est?(f.like?`Für dieses Produkt fehlen die Nährwerte. Ich rechne mit dem Durchschnitt für „${f.like}“.`:'Durchschnittswert, kein genauer Wert.')+' Steht die Tabelle auf der Packung, trag sie unten ein.':'Aus Open Food Facts, von Nutzern gepflegt. Vergleiche kurz mit der Packung.'+(f.miss?.length?` Es fehlt: ${f.miss.join(', ')}.`:'');
  setOg(f);loadPor(f);pieces();if(f.pc){$('f-unit').selectedIndex=3;pieces()}reading(false);
  $('del').hidden=!ed;$('add').close();calc();$('food').showModal();$('food').scrollTop=0;if(f.name){if(!$('f-amt').value&&!pl.length)$('f-amt').focus()}else $('f-name').focus()}
function form(){const u=$('f-unit');if(pcs())return{name:$('f-name').value.trim(),g:num($('f-amt').value),ml:false,pc:true,meal:+$('f-meal').value,k:0,p:0,c:0,f:0,sat:null,sug:null,fib:null,salt:null};return{name:$('f-name').value.trim(),g:num($('f-amt').value)*+u.value,ml:u.selectedIndex===2,meal:+$('f-meal').value,k:num($('f-k').value),p:num($('f-p').value)||0,c:num($('f-c').value)||0,f:num($('f-f').value)||0,...Object.fromEntries(XK.map(k=>{const v=num($('f-'+k).value);return[k,isNaN(v)?null:v]}))}}
function calc(){const x=form(),t=x.g>0?cal(x):{k:0,p:0,c:0,f:0};$('o-k').textContent=fmt(t.k);$('o-m').innerHTML=`P ${fmt(t.p,1)} g · K ${fmt(t.c,1)} g<br>F ${fmt(t.f,1)} g`;
  const s=4*x.p+4*x.c+9*x.f,w=x.k>900?'Mehr als 900 kcal pro 100 g gibt es nicht. Hast du kJ statt kcal eingetragen?':x.p+x.c+x.f>101?'Protein, Kohlenhydrate und Fett ergeben zusammen mehr als 100 g.':x.sug>x.c+.5?'Zucker ist ein Teil der Kohlenhydrate und kann nicht höher sein.':x.sat>x.f+.5?'Gesättigte Fettsäuren sind ein Teil vom Fett und können nicht höher sein.':x.g>3000?'Das sind mehr als 3 kg. Stimmt die Einheit?':x.k>40&&s>0&&Math.abs(s-x.k)>Math.max(30,x.k*.3)?'kcal und Nährwerte passen nicht gut zusammen. Bitte prüfen (bei Alkohol oder viel Ballaststoffen normal).':'';
  $('warn').hidden=!w;$('warn').textContent=w;return x}
async function save(ev){
  ev.preventDefault();const x=calc(),bad=(i,t)=>{$('warn').hidden=false;$('warn').textContent=t;if(i!=='f-amt')$('f-nd').open=true;$(i).focus()};
  if(!(x.g>0))return bad('f-amt','Bitte gib eine Menge größer als 0 ein.');if(!(x.k>=0&&x.k<=900))return bad('f-k','Bitte gib kcal pro 100 g zwischen 0 und 900 ein.');
  if([x.p,x.c,x.f].some(v=>v<0||v>100))return bad('f-p','Nährwerte müssen zwischen 0 und 100 g liegen.');
  const wx=!x.pc&&XK.find(k=>$('f-'+k).value.trim()&&!(x[k]>=0&&x[k]<=100));if(wx){$('f-more').open=true;return bad('f-'+wx,'Bitte gib eine Zahl zwischen 0 und 100 ein oder lass das Feld leer.')}
  $('save').disabled=true;const old=cur.date?cur:null,code=cur.code||null,now=Date.now();
  const por=pt&&!x.pc&&porOk(pt,x.g)?pt:null,ps=pl.filter(p=>p.own||cur.like).map(({t,g})=>({t,g}));
  const e={date:old?old.date:day,at:old?old.at:now,...x,por,code,tried:!!cur.tried,est:!x.pc&&!!cur.est&&x.k===cur.k&&x.p===cur.p&&x.c===cur.c&&x.f===cur.f};
  const so=x.pc?[]:og.on?formOg(x.name):sorts(cur.og);if(so)e.og=so;
  const mixing=into(),r=old?ent(old.id):ent();
  if(mixing||await ok(r.set(e))){
    const p=prods.find(p=>code?p.code===code:p.name.toLowerCase()===x.name.toLowerCase()&&!p.code);
    const{g,meal:_,...v}=x;const pid=p?.id||code||uid();pmap.set(pid,{...v,por,ps,og:so,zl:zl.length?zl:null,code,pc:!!x.pc,est:e.est,tried:cur.tried||p?.tried||false,id:pid,last:g,portion:cur.portion||p?.portion||null,at:now});ok(putProds().then(refresh));
    $('food').close();if(mixing){readMix();const{date,at,meal:_m,tried,pc,por:_p,...z}=e;mx.items.push(z);drawMix();$('save').disabled=false;return}
    toast(old?'Geändert':`${x.name} eingetragen`,()=>old?ent(old.id).set(strip(old)):r.delete())}
  $('save').disabled=false}
const strip=({id,...e})=>e;

/* Eigene Mahlzeiten. Eingetragen wird eine Zeile mit den Werten aller Zutaten, umgerechnet auf 100 g */
const r3=n=>Math.round(n*1000)/1000;
function blend(l){const g=l.reduce((a,x)=>a+x.g,0),per=k=>r3(l.reduce((a,x)=>a+x[k]*x.g,0)/g);
  /* Fehlt ein freiwilliger Wert bei einer Zutat, ist er für die ganze Mahlzeit unbekannt */
  return{g:r3(g),ml:l.every(x=>x.ml),...Object.fromEntries(['k','p','c','f'].map(k=>[k,per(k)])),...Object.fromEntries(XK.map(k=>[k,l.every(x=>x[k]!=null)?per(k):null])),est:l.some(x=>x.est),og:[...new Set(l.flatMap(ogOf))],code:null,tried:false}}
function openMix(m){mx=m?{...m,items:m.items.map(x=>({...x}))}:{name:$('q').value.trim(),items:[]};$('add').close();$('m-name').value=mx.name;$('mixt').textContent=m?m.name:'Neue Mahlzeit';$('m-warn').hidden=true;drawMix();$('mixd').showModal();$('mixd').scrollTop=0;if(m)$('m-go').focus()}
const readMix=()=>{mx.name=$('m-name').value.trim();document.querySelectorAll('#m-l input').forEach((x,i)=>mx.items[i].g=num(x.value))};
const today4=()=>ents.filter(e=>e.date===day&&e.meal===meal&&!e.pc).sort((a,b)=>a.at-b.at);
function drawMix(){
  $('m-warn').hidden=true;
  $('m-l').innerHTML=mx.items.map((x,i)=>`<div class="ing"><span>${esc(x.name)}<small>${x.est?'geschätzt · ':''}${fmt(x.k)} kcal pro 100 ${unit(x)}</small></span><input inputmode="decimal" value="${inp(x.g)}" aria-label="Menge ${esc(x.name)}"><span>${unit(x)}</span><button type="button" data-rm="${i}" aria-label="${esc(x.name)} entfernen">×</button></div>`).join('')||'<p class="mut">Noch keine. Du kannst scannen, suchen, fotografieren oder Durchschnittswerte nehmen.</p>';
  const n=today4().length;$('m-day').hidden=!!mx.id||!!mx.items.length||!n;$('m-day').textContent=`${n} ${n>1?'Einträge':'Eintrag'} aus „${MEALS[meal]}“ übernehmen`;
  $('m-go').textContent=(mx.id?'':'Speichern und ')+(mx.id?'Eintragen':'eintragen')+`: ${MEALS[meal]}`;$('m-save').textContent=mx.id?'Änderungen dauerhaft speichern':'Nur speichern';$('m-del').hidden=!mx.id;
  $('m-hint').textContent=mx.id?'Geänderte Mengen und Zutaten gelten nur für diesen Eintrag, außer du speicherst sie dauerhaft.':'Nach dem Speichern steht die Mahlzeit bei „Hinzufügen“ ganz oben.';sumMix()}
function sumMix(){const t=total(mx.items.filter(x=>x.g>0));$('m-k').textContent=fmt(t.k);$('m-m').innerHTML=`P ${fmt(t.p,1)} g · K ${fmt(t.c,1)} g<br>F ${fmt(t.f,1)} g`}
function goodMix(){readMix();const t=!mx.name?'Gib der Mahlzeit einen Namen.':!mx.items.length?'Füge mindestens eine Zutat hinzu.':mx.items.some(x=>!(x.g>0))?'Jede Zutat braucht eine Menge größer als 0. Was du weglässt, entfernst du mit ×.':'';$('m-warn').hidden=!t;$('m-warn').textContent=t;return!t}
const putMixes=async l=>{await store('mixes',l);mixes=l};
const keepMix=()=>{const m={...mx,id:mx.id||uid(),at:Date.now()};return ok(putMixes([...mixes.filter(x=>x.id!==m.id),m]))};
$('mf').oninput=()=>$('m-warn').hidden=true;$('m-add').onclick=()=>{readMix();openAdd(meal)};
$('m-day').onclick=()=>{readMix();mx.items=today4().map(avgX).map(({name,g,ml,k,p,c,f,sat,sug,fib,salt,code,est,og})=>({name,g,ml,k,p,c,f,sat,sug,fib,salt,code,est,og}));drawMix()};
$('m-l').oninput=()=>{readMix();sumMix()};$('m-l').onclick=e=>{const b=e.target.closest('[data-rm]');if(b){readMix();mx.items.splice(+b.dataset.rm,1);drawMix();$('m-add').focus()}};
$('m-save').onclick=async()=>{if(goodMix()&&await keepMix()){$('mixd').close();toast(`${mx.name} gespeichert`)}};
$('mf').onsubmit=async ev=>{ev.preventDefault();if($('m-go').disabled||!goodMix())return;$('m-go').disabled=true;
  const r=ent(),e={date:day,at:Date.now(),name:mx.name,meal,...blend(mx.items)},fresh=!mx.id;
  if((!fresh||await keepMix())&&await ok(r.set(e))){if(!fresh)ok(putMixes(mixes.map(m=>m.id===mx.id?{...m,at:Date.now()}:m)));$('mixd').close();toast(`${mx.name} eingetragen`,()=>r.delete())}
  $('m-go').disabled=false};
$('m-del').onclick=async()=>{const o=mixes;if(await ok(putMixes(mixes.filter(m=>m.id!==mx.id)))){$('mixd').close();toast('Mahlzeit gelöscht',()=>putMixes(o))}};
let tt;function toast(t,undo){const b=$('toast');b.hidden=false;b.firstChild.textContent=t;b.lastChild.hidden=!undo;b.lastChild.onclick=()=>{b.hidden=true;ok(undo())};clearTimeout(tt);tt=setTimeout(()=>b.hidden=true,6000)}

/* Sofort eintragen, mit der zuletzt genommenen Menge */
async function quickLog(v){const r=ent(),d=day;if(!await ok(r.set({date:d,at:Date.now(),meal,...v})))return false;$('add').close();toast(`${v.name}, ${amtT(v)} eingetragen`,()=>r.delete());return true}
async function quick(p){if(await quickLog({name:p.name,g:p.last,por:porOk(p.por,p.last)?p.por:null,ml:!!p.ml,pc:!!p.pc,k:p.k,p:p.p,c:p.c,f:p.f,...Object.fromEntries(XK.map(k=>[k,p[k]??null])),...(sorts(p.og)?{og:p.og}:{}),code:p.code||null,tried:!!p.tried,est:!!p.est})){pmap.set(p.id,{...p,at:Date.now()});ok(putProds().then(refresh))}}

/* Obst und Gemüse: Formular */
let zl=[],ogm=false;
function setOg(f){
  const p=f.code&&!f.zl?prods.find(p=>p.code===f.code):null;zl=sorts(f.zl||p?.zl)||[];ogm=!!sorts(f.og);
  const l=sorts(f.og)??(f.ml?[]:[...new Set([...PLANT.auto(f.name),...(PLANT.mix(f.name)?zl:[])])]);
  $('og-on').checked=!!l.length;$('og-t').value=l.join(', ');drawOgf()}
function drawOgf(){const on=$('og-on').checked,have=new Set(PLANT.list($('og-t').value));$('og-b').hidden=!on;$('og-z').hidden=!zl.length||on&&zl.every(x=>have.has(x));$('og-z').textContent=`Laut Zutatenliste übernehmen: ${zl.join(', ')}`}
function formOg(name){if(!$('og-on').checked)return[];const l=PLANT.list($('og-t').value);return l.length?l:[PLANT.canon(name)]}
$('og-on').onchange=()=>{ogm=true;const n=$('f-name').value.trim();if($('og-on').checked&&!$('og-t').value.trim())$('og-t').value=(PLANT.scan(n).length?PLANT.scan(n):PLANT.mix(n)?zl:n?[PLANT.canon(n)]:[]).join(', ');drawOgf()};
$('og-t').oninput=()=>{ogm=true;drawOgf()};$('og-z').onclick=()=>{ogm=true;$('og-t').value=PLANT.list([$('og-on').checked?$('og-t').value:'',...zl].join(',')).join(', ');$('og-on').checked=true;drawOgf();$('og-t').focus()};
$('f-name').addEventListener('input',()=>{if(ogm)return;const l=PLANT.auto($('f-name').value);$('og-on').checked=!!l.length;$('og-t').value=l.join(', ');drawOgf()});

/* Obst und Gemüse: Woche. Map Sorte (klein geschrieben) -> {name, food: aus Einträgen, hand: nachgetragen, day: am gewählten Tag} */
function ogWeek(){
  const a=monday(day),z=plus(a,6),m=new Map(),put=(n,d,k)=>{const i=n.toLowerCase(),x=m.get(i)||{name:n,food:false,hand:false,day:false};x[k]=true;if(d===day)x.day=true;m.set(i,x)};
  for(const e of ents)if(e.date>=a&&e.date<=z)for(const n of ogOf(e))put(n,e.date,'food');for(const x of og.add)if(x.date>=a&&x.date<=z)put(x.name,x.date,'hand');
  return new Map([...m].sort((a,b)=>a[1].name.localeCompare(b[1].name,'de')))}
const putOg=async v=>{await store('og',v);og=v;draw()};
const ogT=n=>n>=OGZ?'Geschafft!':`Noch ${OGZ-n} bis zum Ziel.`;
function drawOg(){
  $('ogs').hidden=!og.on;if(!og.on)return;const w=[...ogWeek().values()],n=w.length,a=monday(day),d=s=>dt(s).toLocaleDateString('de-DE',{day:'numeric',month:'short'});
  $('og-n').textContent=n;$('og-s').innerHTML=`von ${OGZ} Sorten ${a===monday(today)?'diese Woche':`vom ${d(a)} bis ${d(plus(a,6))}`}${n>=OGZ?' '+STARI:''}`;
  $('og-bar').setAttribute('aria-label',`${n} von ${OGZ} Sorten`);$('og-bar').firstChild.style.cssText=`width:${Math.min(100,n/OGZ*100)}%;min-width:0;background:light-dark(#00856b,#00a888)`;
  const grp=(t,l)=>l.length?`<h3>${esc(t)}</h3><div class="og">${l.map(x=>x.food?`<span>${esc(x.name)}</span>`:`<button data-og="${esc(x.name)}" aria-label="${esc(x.name)} entfernen">${esc(x.name)} ×</button>`).join('')}</div>`:'';
  $('og-l').innerHTML=grp($('day').textContent,w.filter(x=>x.day))+grp('Andere Tage dieser Woche',w.filter(x=>!x.day))||'<p class="mut" style="margin-top:10px">Noch nichts. Obst und Gemüse aus deinen Mahlzeiten erscheint hier von selbst.</p>';
  if($('ogd').open)drawOgd()}
function drawOgd(){
  const w=ogWeek(),q=$('og-q').value.split(/[,;]/).pop().trim().toLowerCase(),names=[...new Set([...[...w.values()].filter(x=>x.hand).map(x=>x.name),...PLANTS.map(p=>p.name)])].filter(n=>!q||n.toLowerCase().includes(q)||PLANT.canon(q)===n||PLANTS.some(p=>p.name===n&&p.w.some(x=>x.t.includes(q)))).sort((a,b)=>a.localeCompare(b,'de'));
  $('og-c').textContent=`${$('day').textContent}. ${w.size} von ${OGZ} Sorten in der Woche. ${ogT(w.size)}`;
  $('og-p').innerHTML=names.map(n=>{const x=w.get(n.toLowerCase()),own=x?.hand&&!x.food;return`<button type="button" data-n="${esc(n)}" aria-pressed="${!!own}" ${x&&!own?'disabled':''}>${esc(n)}</button>`}).join('')||'<span class="mut">Kenne ich noch nicht. Mit „Eintragen“ zählt es trotzdem.</span>'}
/* Nimmt eine nachgetragene Sorte für die ganze angezeigte Woche heraus */
const ogDrop=n=>{const a=monday(day),z=plus(a,6);return{...og,add:og.add.filter(x=>!(x.date>=a&&x.date<=z&&x.name.toLowerCase()===n.toLowerCase()))}};
const ogAdd=l=>{const w=ogWeek();return{...og,add:[...og.add,...l.filter(n=>!w.has(n.toLowerCase())).map(name=>({id:uid(),date:day,name}))]}};
$('ogb').onclick=()=>{$('og-q').value='';$('ogd').showModal();drawOgd();$('ogd').scrollTop=0};$('og-q').oninput=drawOgd;
$('og-p').onclick=async e=>{const b=e.target.closest('[data-n]');if(!b)return;const n=b.dataset.n;await ok(putOg(b.getAttribute('aria-pressed')==='true'?ogDrop(n):ogAdd([n])));[...$('og-p').children].find(x=>x.dataset.n===n)?.focus()};
$('ogf').onsubmit=async e=>{e.preventDefault();const l=PLANT.list($('og-q').value);if(!l.length)return $('og-q').focus();const w=ogWeek(),old=l.filter(n=>w.has(n.toLowerCase()));if(await ok(putOg(ogAdd(l)))){$('og-q').value='';drawOgd();if(old.length)$('og-c').textContent+=` Schon gezählt: ${old.join(', ')}.`}};
$('og-l').onclick=async e=>{const b=e.target.closest('[data-og]');if(!b)return;const o=og;if(await ok(putOg(ogDrop(b.dataset.og))))toast(`${b.dataset.og} entfernt`,()=>putOg(o))};
$('s-og').onchange=async e=>{if(!await ok(putOg({...og,on:e.target.checked})))e.target.checked=og.on};

/* Gewicht: [{date,kg}], ein Wert pro Tag */
let kg=[];const okKg=v=>Number.isFinite(v)&&v>=30&&v<=300,putKg=async l=>{l=[...l].sort((a,b)=>a.date<b.date?-1:1);await store('weight',l);kg=l};
const dn=s=>Math.round(dt(s)/864e5),dshort=s=>dt(s).toLocaleDateString('de-DE',{day:'numeric',month:'short'}),sgn=n=>(n>0?'+':n<0?'−':'±')+Math.abs(n).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1});
/* Trend pro Woche: Ausgleichsgerade über die letzten 28 Tage. Erst ab 4 Werten über mindestens 14 Tage, sonst ist es nur Schwankung */
function trend(){const l=kg.filter(w=>w.date>plus(today,-28));if(l.length<4||dn(l.at(-1).date)-dn(l[0].date)<14)return null;
  const x=l.map(w=>dn(w.date)),mx=x.reduce((a,b)=>a+b)/x.length,my=l.reduce((a,w)=>a+w.kg,0)/l.length;return Math.round(x.reduce((a,v,i)=>a+(v-mx)*(l[i].kg-my),0)/x.reduce((a,v)=>a+(v-mx)**2,0)*70)/10}
const trendT=()=>{const t=trend();return t==null?'Den Trend siehst du nach etwa zwei Wochen mit mindestens vier Werten.':`Trend der letzten 4 Wochen: ${sgn(t)} kg pro Woche.`};
function chart(el,days){
  const l=kg.filter(w=>w.date>plus(today,-days));if(l.length<2){el.innerHTML='';return}
  const W=Math.max(260,el.clientWidth||328),H=170,L=34,B=22,v=l.map(w=>w.kg),pad=Math.max(.5,(Math.max(...v)-Math.min(...v))*.12),step=[.5,1,2,5,10,20,50].find(s=>(Math.max(...v)-Math.min(...v)+2*pad)/s<=4)||50,lo=Math.floor((Math.min(...v)-pad)/step)*step,hi=Math.ceil((Math.max(...v)+pad)/step)*step;
  const a=dn(l[0].date),z=dn(l.at(-1).date),X=w=>L+(dn(w.date)-a)/(z-a)*(W-L-8),Y=k=>6+(hi-k)/(hi-lo)*(H-B-12),grid=[];for(let k=lo;k<=hi+.01;k+=step)grid.push(k);
  const say=w=>`${dshort(w.date)}: ${fmt(w.kg,1)} kg`;
  el.innerHTML=`<div class="wc"><output>${say(l.at(-1))}</output><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Gewicht von ${say(l[0])} bis ${say(l.at(-1))}">${grid.map(k=>`<line x1="${L}" x2="${W}" y1="${Y(k)}" y2="${Y(k)}" stroke="var(--line)"/><text x="${L-6}" y="${Y(k)+4}" text-anchor="end">${fmt(k,1)}</text>`).join('')}<text x="${L}" y="${H-2}">${dshort(l[0].date)}</text><text x="${W}" y="${H-2}" text-anchor="end">${dshort(l.at(-1).date)}</text><polyline points="${l.map(w=>X(w).toFixed(1)+','+Y(w.kg).toFixed(1)).join(' ')}" fill="none" stroke="var(--cp)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle r="5" cx="${X(l.at(-1))}" cy="${Y(l.at(-1).kg)}" fill="var(--cp)" stroke="var(--bg)" stroke-width="2"/></svg></div>`;
  const c=el.firstChild,s=c.querySelector('svg');c.onpointermove=c.onpointerdown=e=>{const r=s.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W,w=l.reduce((m,w)=>Math.abs(X(w)-x)<Math.abs(X(m)-x)?w:m);c.querySelector('output').textContent=say(w);const p=c.querySelector('circle');p.setAttribute('cx',X(w));p.setAttribute('cy',Y(w.kg))}}
function drawKg(){const w=kg.at(-1);$('w-s').textContent=w?`Zuletzt ${fmt(w.kg,1)} kg (${w.date===today?'heute':dshort(w.date)}). ${trendT()}`:'Trag dein Gewicht ein und sieh, ob dein Kalorienziel passt.';chart($('w-c'),90);if($('wd').open)drawWd()}
function drawWd(){$('w-t').textContent=kg.length?trendT():'';$('w-rl').hidden=kg.length<2;chart($('w-big'),+$('w-r').value);if(kg.length>1&&!$('w-big').innerHTML)$('w-big').innerHTML='<p class="mut">In diesem Zeitraum gibt es weniger als zwei Werte.</p>';$('w-dl').hidden=!kg.length;
  $('w-list').innerHTML=[...kg].reverse().map(w=>`<div class="qr"><span style="flex:1">${dt(w.date).toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric'})}</span><b>${fmt(w.kg,1)} kg</b><button type="button" class="plus" data-wd="${esc(w.date)}" aria-label="${dshort(w.date)} löschen">×</button></div>`).join('')}
$('wb').onclick=()=>{$('w-l').textContent=`${$('day').textContent} in kg`;$('w-kg').value=inp(kg.find(w=>w.date===day)?.kg);$('w-w').hidden=true;$('wd').showModal();drawWd();$('wd').scrollTop=0;$('w-kg').focus()};
$('w-r').onchange=drawWd;$('w-kg').oninput=()=>$('w-w').hidden=true;
$('wf').onsubmit=async e=>{e.preventDefault();const v=Math.round(num($('w-kg').value)*10)/10,o=kg;if(!okKg(v)){$('w-w').hidden=false;$('w-w').textContent='Bitte gib ein Gewicht zwischen 30 und 300 kg ein.';return}
  if(await ok(putKg([...kg.filter(w=>w.date!==day),{date:day,kg:v}]))){$('wd').close();draw();toast(`${fmt(v,1)} kg gespeichert`,()=>putKg(o).then(draw))}};
$('w-list').onclick=async e=>{const b=e.target.closest('[data-wd]');if(!b)return;const o=kg;if(await ok(putKg(kg.filter(w=>w.date!==b.dataset.wd)))){$('wd').close();draw();toast('Gewicht gelöscht',()=>putKg(o).then(draw))}};
addEventListener('resize',()=>{chart($('w-c'),90);if($('wd').open)chart($('w-big'),+$('w-r').value)});

/* Ereignisse */
$('detb').onclick=()=>{detail();$('det').showModal();$('det').scrollTop=0};$('d-n').onchange=e=>{pick=e.target.value;sources()};$('detc').onclick=e=>{if(e.target.id==='late')late()};
$('calb').onclick=()=>{cd=day;cm=day.slice(0,7);month();$('cald').showModal();$('cald').scrollTop=0};$('c-prev').onclick=()=>shift(-1);$('c-next').onclick=()=>shift(1);
$('c-g').onclick=e=>{const b=e.target.closest('[data-c]');if(b){cd=b.dataset.c;month();$('c-g').querySelector(`[data-c="${cd}"]`).focus()}};$('c-d').onclick=e=>{if(e.target.id==='c-open'){$('cald').close();go(cd);scrollTo(0,0)}};
$('setb').onclick=()=>{$('s-star').value=star;$('s-og').checked=og.on;$('setd').showModal()};$('s-goal').onclick=()=>{$('setd').close();$('goalb').click()};
$('s-star').onchange=async e=>{const v=e.target.value;if(await ok(store('star',v))){star=v;draw()}else{e.target.value=star;$('setd').close()}};
$('prev').onclick=()=>go(plus(day,-1));$('next').onclick=()=>go(plus(day,1));
$('wk').onclick=e=>{const b=e.target.closest('[data-d]');if(b)go(b.dataset.d)};
$('meals').onclick=e=>{const a=e.target.closest('[data-add]'),r=e.target.closest('[data-e]');if(a)openAdd(+a.dataset.add);if(r){const x=ents.find(x=>x.id===r.dataset.e);if(x)openFood(x)}};
$('own').onclick=e=>{const b=e.target.closest('button');if(!b)return;const{p,f,h,m,q,qm}=b.dataset;if('new'in b.dataset)openMix();else if(q)quick(sugg.get(q));else if(qm){const x=mixes.find(x=>x.id===qm);quickLog({name:x.name,...blend(x.items)})}else if(m)openMix(mixes.find(x=>x.id===m));else if(p){const{id,date,...x}=sugg.get(p);openOwn(x)}else if(h)openFood(hits[h]);else if(f){const x=FOODS[f];openFood({...x,code:cur?.code||null,name:cur?.name||x.name,like:cur?.code?x.name:null})}};
$('fab').onclick=()=>openAdd(nowMeal());$('addm').onchange=e=>{meal=e.target.selectedIndex;yest();own()};$('f-amt').onfocus=e=>e.target.select();$('ff').addEventListener('invalid',()=>$('f-nd').open=true,true);
$('po-l').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('own'in b.dataset){$('po-own').hidden=!$('po-own').hidden;if(!$('po-own').hidden)$('po-t').focus();return}
  const i=+b.dataset.po,x=pl[i];if(!(pt&&pt.t===x.t&&pt.g===x.g))setPor(x,1);$('po-l').querySelector(`[data-po="${i}"]`).focus()};
$('po-p').onclick=()=>setPor(pt,pt.n<1?1:pt.n+1);$('po-m').onclick=()=>setPor(pt,pt.n>1?pt.n-1:.5);$('po-h').onclick=()=>setPor(pt,pt.n%1?Math.max(1,Math.floor(pt.n)):pt.n+.5);
const addPor=()=>{const t=$('po-t').value.trim(),g=num($('po-g').value);if(!t)return $('po-t').focus();if(!(g>0&&g<=3000))return $('po-g').focus();const x={t,g,own:true};pl=[x,...pl.filter(y=>y.t!==t)];$('po-t').value=$('po-g').value='';$('po-own').hidden=true;setPor(x,1)};
$('po-add').onclick=addPor;$('po-own').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();addPor()}};
$('po-del').onclick=()=>{const s=std({...cur,name:$('f-name').value.trim()});pl=pl.filter(x=>!(x.t===pt.t&&x.g===pt.g));for(const x of s)if(!pl.some(y=>y.t===x.t))pl.push(x);pt=null;$('f-amt').value='';drawPor();calc()};
$('f-amt').addEventListener('input',()=>{if(pt){pt=null;drawPor()}});
$('photo').onclick=()=>$('file').click();$('file').onchange=e=>{const f=e.target.files[0];photo(f);e.target.value=''};
$('scan').onclick=()=>$('lfile').click();$('lfile').onchange=e=>{const f=e.target.files[0];label(f);e.target.value=''};$('food').addEventListener('close',()=>lab++);
$('live').onclick=live;$('stop').onclick=()=>{off();msg('')};$('torch').onclick=()=>{lit=!lit;stream?.getVideoTracks()[0].applyConstraints({advanced:[{torch:lit}]}).catch(()=>{})};
$('snap').onclick=async()=>{const v=$('vid');if(!v.videoWidth)return;const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);msg('Ich lese den Barcode …');const code=await read(c,true);if(!stream)return;if(code){off();byCode(code)}else msg('Noch kein Barcode lesbar. Geh etwas weiter weg, bis das Bild scharf ist.')};
$('q').oninput=()=>{hits=null;own()};$('find').onsubmit=e=>{e.preventDefault();find($('q').value.trim())};
$('hand').onclick=()=>{const q=$('q').value.trim();const n=/^\d*$/.test(q)?cur?.name||'':q;openFood({code:cur?.code||null,name:n,ml:!!alike(n,[])?.ml,pc:meal===SUP&&!into()&&!cur?.code})};
$('copy').onclick=async()=>{const l=ents.filter(e=>e.date===plus(day,-1)&&e.meal===meal),d=day,rs=[];$('copy').disabled=true;for(const e of l){const r=ent();if(await ok(r.set({...strip(e),date:d,at:Date.now()})))rs.push(r)}$('copy').disabled=false;$('add').close();if(rs.length)toast(`${rs.length} ${rs.length>1?'Einträge':'Eintrag'} übernommen`,()=>Promise.all(rs.map(r=>r.delete())))};
$('ff').oninput=calc;$('f-meal').onchange=$('f-unit').onchange=pieces;$('ff').onsubmit=save;
$('chips').onclick=e=>{const g=e.target.dataset.g;if(g){if($('f-unit').selectedIndex===1)$('f-unit').selectedIndex=0;$('f-amt').value=inp(+g);calc()}};
$('del').onclick=async()=>{const o=cur;if(await ok(ent(o.id).delete())){$('food').close();toast('Gelöscht',()=>ent(o.id).set(strip(o)))}};
document.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('add').addEventListener('close',()=>{off();job++});
const gs=()=>{const s=num($('g-p').value)*4+num($('g-c').value)*4+num($('g-f').value)*9;$('g-sum').textContent=isNaN(s)?'':`Deine Makros ergeben zusammen ${fmt(s)} kcal.`};
$('goalb').onclick=()=>{for(const k in goal)$('g-'+k).value=goal[k];gs();$('goal').showModal()};$('gf').oninput=gs;
$('gf').onsubmit=async e=>{e.preventDefault();const g={};for(const k of'kpcf'){g[k]=num($('g-'+k).value);if(!(g[k]>0)){$('g-sum').textContent='Bitte überall eine Zahl größer als 0 eintragen.';return}}if(await ok(store('goal',g))){goal=g;$('goal').close();draw()}};
document.addEventListener('visibilitychange',()=>{const n=iso(new Date());if(!document.hidden&&n!==today){const w=day===today;today=n;if(w)go(n);else draw()}});

$('c-go').onclick=()=>{const a=num($('c-a').value),w=num($('c-w').value),h=num($('c-h').value),t=$('g-sum');
  if(!(a>=18&&a<=90&&w>=40&&w<=250&&h>=130&&h<=220)){t.textContent=a<18?'Der Rechner ist nur für Erwachsene gedacht.':'Bitte Alter, Gewicht und Größe prüfen.';return}
  const g=10*w+6.25*h-5*a+ +$('c-s').value,k=Math.floor(Math.max(g,g*$('c-t').value+ +$('c-z').value)/50)*50,p=Math.round(w*2),f=Math.round(w*.9);
  $('g-k').value=k;$('g-p').value=p;$('g-f').value=f;$('g-c').value=Math.max(50,Math.round((k-4*p-9*f)/4));t.textContent='Schätzung, auf etwa 10 % genau. Prüfe nach 3 Wochen dein Gewicht und passe das Ziel an.'};
$('gf').addEventListener('input',e=>{if(e.target.id.startsWith('c-'))$('g-sum').textContent=''});
const iOS=/iP(hone|ad|od)/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
$('exp').onclick=()=>{$('setd').close();backup('tryharder-'+today+'.json',JSON.stringify({app:'tryharder',v:1,goal,star,entries:ents,products:prods,mixes,weight:kg,og}))};
async function backup(n,j){const f=new File([j],n,{type:'application/json'});
  if(iOS&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch{}return}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9e3);toast('Sicherung heruntergeladen')}
$('imp').onclick=()=>$('ifile').click();
$('ifile').onchange=async e=>{const f=e.target.files[0];if(!f)return;$('setd').close();const d=parse(await f.text(),null);e.target.value='';
  const okE=x=>x&&typeof x.id==='string'&&/^\d{4}-\d\d-\d\d$/.test(x.date)&&MEALS[x.meal]&&[x.g,x.k,x.p,x.c,x.f].every(Number.isFinite);
  if(!['tryharder','essenstracker'].includes(d?.app)||!Array.isArray(d.entries))return note('Das ist keine Sicherung aus dieser App.');
  const l=d.entries.filter(okE);for(const x of l)all.set(x.id,x);for(const p of d.products||[])if(p?.id&&p.name&&Number.isFinite(p.k))pmap.set(p.id,p);
  const okM=m=>m&&typeof m.id==='string'&&typeof m.name==='string'&&m.name&&Array.isArray(m.items)&&m.items.length&&m.items.every(x=>x&&typeof x.name==='string'&&x.g>0&&[x.g,x.k,x.p,x.c,x.f].every(Number.isFinite)),lm=(Array.isArray(d.mixes)?d.mixes:[]).filter(okM),li=new Set(lm.map(m=>m.id));
  if(await ok((async()=>{if(['k','p','c','f'].every(k=>d.goal?.[k]>0&&Number.isFinite(d.goal[k]))){const{k,p,c,f}=d.goal;await store('goal',{k,p,c,f});goal={k,p,c,f}}if(typeof d.star==='string'&&Object.hasOwn(STAR,d.star)){await store('star',d.star);star=d.star}
    const lw=(Array.isArray(d.weight)?d.weight:[]).filter(w=>w&&/^\d{4}-\d\d-\d\d$/.test(w.date)&&okKg(w.kg)),lwd=new Set(lw.map(w=>w.date));if(lw.length)await putKg([...kg.filter(w=>!lwd.has(w.date)),...lw.map(({date,kg})=>({date,kg}))]);
    const lo=(Array.isArray(d.og?.add)?d.og.add:[]).filter(x=>x&&typeof x.id==='string'&&/^\d{4}-\d\d-\d\d$/.test(x.date)&&typeof x.name==='string'&&x.name.trim()).map(({id,date,name})=>({id,date,name})),loi=new Set(lo.map(x=>x.id));if(d.og){const v={on:typeof d.og.on==='boolean'?d.og.on:og.on,add:[...og.add.filter(x=>!loi.has(x.id)),...lo]};await store('og',v);og=v}
    if(lm.length)await putMixes([...mixes.filter(m=>!li.has(m.id)),...lm]);for(const m of new Set(l.map(x=>x.date.slice(0,7))))await putMonth(m);await putProds()})())){refresh();toast(`${l.length} Einträge geladen`)}};
/* Installieren: iOS trennt den Speicher von Safari und App, deshalb zuerst installieren */
const app=matchMedia('(display-mode:standalone)').matches||navigator.standalone===true;let ask;
if(iOS&&!app){$('inst').hidden=false;$('instt').textContent='Zuerst installieren: in Safari auf „Teilen“ und dann „Zum Home-Bildschirm“ tippen. Trag erst danach etwas ein, denn die App hat einen eigenen Speicher.'}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;$('inst').hidden=$('instb').hidden=false;$('instt').textContent='TryHarder als App auf den Startbildschirm legen'});
$('instb').onclick=async()=>{$('inst').hidden=true;await ask?.prompt();ask=null};addEventListener('appinstalled',()=>$('inst').hidden=true);
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
draw();loadAll().then(has=>{navigator.storage?.persist?.();if(!has&&!(iOS&&!app)){$('goalb').click();$('calc').open=true;$('goalt').textContent='Dein Tagesziel'}},()=>note('Der Speicher ist nicht verfügbar. Nutzt du einen privaten Tab? Öffne die App normal.'));
$('goal').addEventListener('close',()=>$('goalt').textContent='Tagesziel');
}
