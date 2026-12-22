const K='dentlab.v1';
let db;try{db=JSON.parse(localStorage.getItem(K))}catch(e){}
db=db||{clients:[],prices:[],orders:[],techs:[],invoices:[],iseq:1,lab:{name:'',info:''}};
/* Šio kompiuterio pavadinimas ir vaidmuo (pagrindinis / peržiūros) saugomi tik šiame kompiuteryje */
const DEVK='dentlab.dev';
const dev=()=>{try{return JSON.parse(localStorage.getItem(DEVK))||{}}catch(e){return {}}};
const devName=()=>dev().name||'';
/* Skaičiavimų atmintis: tie patys sunkūs skaičiavimai (darbų planas, išlaidos, grafikai) per vieną veiksmą atliekami tik kartą.
   Galioja tik einamam veiksmui – išvaloma po jo, prieš kiekvieną vaizdą ir išsaugant, todėl pasenusių skaičių būti negali. */
var MEMO=new Map(),MEMO_T=0;
function memoClear(){MEMO.clear()}
function memo(k,f){if(MEMO.has(k))return MEMO.get(k);const v=f();MEMO.set(k,v);if(!MEMO_T)MEMO_T=setTimeout(()=>{MEMO_T=0;MEMO.clear()},0);return v}
/* HL – nematomas suvestinių perskaičiavimas iš Mato telefono (?sync=1): tie patys skaičiavimai, bet rašomos TIK suvestinės; šio įrenginio kopija neliečiama */
const HL=window.parent!==window&&location.search=='?sync=1';if(HL){window.alert=()=>{};window.confirm=()=>false}
let WIPED=false;
const save=()=>{memoClear();if(HL||WIPED)return;try{db.meta=db.meta||{};db.meta.savedAt=new Date().toISOString();db.meta.dev=devName();if(!(typeof CL!='undefined'&&(CL.mode=='tech'||CL.mode=='view')))localStorage.setItem(K,JSON.stringify(db))}catch(e){alert('Nepavyko išsaugoti duomenų. Padarykite atsarginę kopiją.')}if(typeof clPush=='function')clPush()};
/* Svarbių finansinių pakeitimų žurnalas: kas, kada, ką pakeitė */
function logAct(what,detail){db.log=db.log||[];db.log.push({t:new Date().toISOString(),dev:devName(),what,detail:detail||''});if(db.log.length>500)db.log=db.log.slice(-500)}
const ST=['Gauta','Gamyboje','Pas kliniką','Baigta','Išduota'];
const done=s=>s=='Baigta'||s=='Išduota';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* Ikonos: vienodo stiliaus linijinės (vietoj jaustukų, kurie kiekviename įrenginyje atrodo kitaip) */
const ICO={tooth:'M12 5.5C10.500 4 8.500 3.500 7 4 4.500 4.800 4 7.500 4.500 10c.4 2 1.200 3 1.600 5.500.3 2 .6 4.500 1.900 4.500 1.500 0 1.500-3 2.200-4.500.4-.9 1-1.300 1.800-1.300s1.400.4 1.800 1.300c.7 1.500.7 4.500 2.200 4.500 1.300 0 1.600-2.500 1.900-4.500.4-2.500 1.200-3.500 1.600-5.500.5-2.500 0-5.200-2.500-6C15.500 3.500 13.500 4 12 5.500z',in:'M12 4v12M7 11l5 5 5-5M5 20h14',out:'M12 16V4M7 9l5-5 5 5M5 20h14',cal:'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4',trend:'M4 17l5-5 4 3 7-8M15 7h5v5',bank:'M4 9l8-5 8 5M5 9h14M7 9v8M12 9v8M17 9v8M4 20h16',doc:'M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5',limit:'M4 18a8 8 0 1 1 16 0M12 18l4-6',alert:'M12 4l9 16H3zM12 10v4M12 17v.5',list:'M8 6h12M8 12h12M8 18h12M4 6h.5M4 12h.5M4 18h.5'};
const ico=k=>`<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICO[k]||ICO.list}"/></svg>`;
const uid=()=>Math.random().toString(36).slice(2,9);
const eur=n=>(+n||0).toLocaleString('lt-LT',{style:'currency',currency:'EUR'});
const dstr=d=>new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const today=()=>dstr(new Date());
const total=o=>o.items.reduce((s,i)=>s+i.qty*i.price,0);
const units=o=>o.items.reduce((s,i)=>s+i.qty,0);
const sum=L=>L.reduce((s,o)=>s+total(o),0);
const cl=id=>db.clients.find(c=>c.id==id)||{};
const cn=id=>cl(id).name||'—';
const tn=id=>(db.techs.find(t=>t.id==id)||{}).name||'—';
const inv=id=>db.invoices.find(i=>i.id==id);
const invOrders=id=>db.orders.filter(o=>o.invoiceId==id);
const paid=o=>o.invoiceId?!!(inv(o.invoiceId)||{}).paid:!!o.paid;
const inLab=o=>!o.invoiceId&&(o.status=='Gauta'||o.status=='Gamyboje');
/* Vėluoja: termino diena praėjo, arba šiandien jau praėjo nurodytas laikas (11:00, „iki 19:00“; „ryte“ = iki 12:00, „po pietų“ = iki 18:00) */
const dueHM=o=>{const t=String(o.dueTime||''),m=t.match(/(\d{1,2})[:.](\d{2})/);return m?m[1].padStart(2,'0')+':'+m[2]:/ryte/.test(t)?'12:00':/piet/.test(t)?'18:00':''};
const late=o=>{if(o.invoiceId||done(o.status)||!o.due)return false;const td=today();if(o.due<td)return true;if(o.due>td||!labSt(o.status))return false;const h=dueHM(o);return !!h&&new Date().toTimeString().slice(0,5)>=h};
/* Kas minutę: jei atsirado naujų vėluojančių, ekranas atnaujinamas (tik kai niekas neįvedinėjama ir nėra atidaryto lango) */
let LATEN=-1;if(!/jsdom/.test(navigator.userAgent))setInterval(()=>{try{const n=(db.orders||[]).filter(late).length;if(LATEN<0){LATEN=n;return}if(n!=LATEN){LATEN=n;const a=document.activeElement;if(!document.querySelector('dialog[open]')&&!(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)))render()}}catch(e){}},60000);
const monthList=m=>db.orders.filter(o=>done(o.status)&&(o.doneAt||'').slice(0,7)==m);
const applySt=(o,v)=>{o.status=v;if(done(v))o.doneAt=o.doneAt||today();else delete o.doneAt};
let ipay='inv',isub='',tab='home',q='',fs='',rm=today().slice(0,7),ic='',im='',sel=new Set(),aq='',acard='';
let af={t:'',c:'',s:'',m:'',i:'',q:'',p:''};

/* Kiekvienai klinikai sava raidė, kuri nesikartoja */
function freeLetter(name,selfId){
 const used=new Set(db.clients.filter(c=>c.id!=selfId).map(c=>c.letter));
 const base=(name||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/[^A-Z]/g,'');
 for(const ch of [...base,...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'])if(!used.has(ch))return ch;
 return '';
}
/* Savi pranešimų langai: įterpiamose (smėlio dėžės) peržiūrose naršyklės alert/confirm neveikia */
function ask(msg,yes,okLabel){let m=document.getElementById('askd');if(m)m.remove();m=document.createElement('dialog');m.id='askd';
 m.innerHTML=`<p style="margin:0 0 16px;white-space:pre-line">${esc(msg)}</p><div class="bt"><button class="g" id="ask_n">Atšaukti</button><button id="ask_y">${okLabel||'Taip'}</button></div>`;
 document.body.appendChild(m);m.querySelector('#ask_n').onclick=()=>m.close();m.querySelector('#ask_y').onclick=()=>{m.close();yes()};m.onclose=()=>m.remove();m.showModal()}
window.alert=function(msg){let m=document.getElementById('askd');if(m)m.remove();m=document.createElement('dialog');m.id='askd';
 m.innerHTML=`<p style="margin:0 0 16px;white-space:pre-line">${esc(msg)}</p><div class="bt"><button id="ask_y">Gerai</button></div>`;
 document.body.appendChild(m);m.querySelector('#ask_y').onclick=()=>m.close();m.onclose=()=>m.remove();m.showModal()};
const tList=()=>{const T=myTechs();return T?db.techs.filter(t=>T.includes(t.id)):db.techs};
const initials=tid=>{const w=String((db.techs.find(t=>t.id==tid)||{}).name||'').trim().split(/\s+/).filter(Boolean);return w.length?(w[0][0]+(w.length>1?w[w.length-1][0]:'')).toUpperCase():''};
function genNum(cid,tid,sk){
 const L=(cl(cid).letter||'U')+(sk?'('+sk+')':'');let m=0;
 db.orders.forEach(o=>{const r=String(o.num).match(/^(.+?)-(\d+)(?:\s.*)?$/);if(r&&r[1]==L)m=Math.max(m,+r[2])});if(db.next&&db.next[L])m=Math.max(m,+db.next[L]);
 return L+'-'+String(m+1).padStart(3,'0')+(initials(tid)?' '+initials(tid):'');
}
function migrate(){const RN={'CO nustatymas':'CO','CO2 nustatymas':'CO2','CO2 korekcija':'Korekcija','Naujas karkaso taikymas':'Karkaso taikymas','Individualus šaukštas':'Individualūs šaukštai','Individualus šaukštas + CO':'Individualūs šaukštai + CO'};
 if(!db.implants)db.implants=[{id:'im1',name:'Megagen AnyOne',price:50},{id:'im2',name:'Straumann',price:80},{id:'im3',name:'MIS',price:50}];db.techs=db.techs||[];db.invoices=db.invoices||[];{const isE=t=>/^(rima|klaudijus)\s/i.test(String(t.name).trim());let mt=db.techs.find(t=>/^matas\s+[šs]ukys/i.test(String(t.name).trim()));
 if(!mt&&db.techs.some(isE)){mt={id:'t'+Math.random().toString(36).slice(2,9),name:'Matas Šukys',lim:5,masterId:''};db.techs.push(mt)}
 if(mt)db.techs.forEach(t=>{if(isE(t)&&!t.masterId)t.masterId=mt.id})}db.iseq=db.iseq||1;[['Cirkonio daugiasluoksnis vainikėlis','Pilno kontūro cirkonio vainikėlis'],['Cirkonio daugiasluoksnis vainikėlis ant implanto','Pilno kontūro cirkonio vainikėlis ant implanto'],['Cirkonio – keramikos vainikėlis','Cirkonio–keramikos vainikėlis'],['Cirkonio – keramikos vainikėlis ant implanto','Cirkonio–keramikos vainikėlis ant implanto']].forEach(([a,b])=>{const x=db.prices.find(p=>p.name==a);if(x&&!db.prices.some(p=>p.name==b))x.name=b});{const a=db.prices.find(p=>p.name=='Išimamas protezas be individualaus šaukšto');if(a&&!db.prices.some(p=>p.name=='Plokštelinis protezas'))a.name='Plokštelinis protezas'}db.lab=db.lab||{name:'',info:''};db.fin=db.fin||{};db.fin.extra=db.fin.extra||{};db.fin.conf=db.fin.conf||{};db.fin.add=db.fin.add||{};db.fin.plan=db.fin.plan||{};db.fin.wip=db.fin.wip||{};
 db.clients.forEach(c=>{if(!c.letter)c.letter=freeLetter(c.name,c.id)});
 db.orders.forEach(o=>{if(!o.hist)o.hist=[];if(o.stage==null)o.stage='';o.stage=RN[o.stage]||o.stage;o.hist.forEach(h=>h.s=RN[h.s]||h.s);if(!o.num)o.num='U-'+String(o.no||0).padStart(4,'0');if(o.status=='Pasimatuojama')o.status='Pas kliniką';if(done(o.status)&&!o.doneAt)o.doneAt=o.date||today()});
 seedVit();seedPay3();seedExt();seedBrs();
}
/* VšĮ turi savo užsakymų numerius KUR/26-… (vieną kartą; vėliau keičiama skiltyje „Klientai“) */
/* VšĮ: Kuršėnai (numatytasis, KUR/…) ir Kairiai (tik numeris) */
function seedBrs(){db.flags=db.flags||{};if(db.flags.brs)return;db.clients.forEach(c=>{if(c.brs===undefined&&c.extPfx&&/(^|[^a-z])vsi([^a-z]|$)/.test(nz(c.name))){c.brs=['Kuršėnai','Kairiai'];window.SEEDED=1}});db.flags.brs=1}
function seedExt(){db.flags=db.flags||{};if(db.flags.ext)return;db.clients.forEach(c=>{if(c.extPfx===undefined&&/(^|[^a-z])vsi([^a-z]|$)/.test(nz(c.name)))c.extPfx='KUR/{yy}-'});db.flags.ext=1}
/* Vitoldo dalis nuo kitų technikų darbų įjungiama MB Imagyta (galima keisti skiltyje „Klientai“) */
function seedVit(){db.clients.forEach(c=>{if(c.vitFee===undefined)c.vitFee=/imagyta/.test(nz(c.name))?'1':''})}
/* Egisimai įjungiamas apmokėjimo pasirinkimas (vieną kartą; vėliau galima keisti skiltyje „Klientai“) */
function seedPay3(){db.flags=db.flags||{};if(db.flags.egisPay)return;db.clients.forEach(c=>{if(/egisim/.test(nz(c.name)))c.payChoice='1'});db.flags.egisPay=1}

const PRICES=[];
[['Neišimami protezai',[
['Pilno kontūro cirkonio vainikėlis',100,0,1],['Pilno kontūro cirkonio vainikėlis ant implanto',100],
['Metalo keramikos vainikėlis',120,0,1],['Metalo keramikos vainikėlis ant implanto',120],
['Cirkonio–keramikos vainikėlis',150,0,1],['Cirkonio–keramikos vainikėlis ant implanto',150],
['Lietas vainikėlis',70],['Lietas vainikėlis su plastiko apdaila',100],
['Plastmasinis vainikėlis',50],['Plastmasinis laikinas vainikėlis',50,0,1],['Plastmasinis laikinas vainikėlis ant implanto',60],
['Plastmasinis tiltas su metalo sija',70],['Plastmasinis frezuotas PMMA vainikėlis',50],['Pavaškavimas',30],
['Kultinis įklotas',50],['Sudedamas kultinis įklotas',50],['Detalės išliejimas',20]]],
['Išimami protezai',[
['Plokštelinis protezas',150],['Estetinė 1-2 dantų akrilinė plokštelė be kabliukų',100],['Individualus šaukštas',30],
['Termoplastinis lankstus protezas, 1 dantis',150],['Termoplastiniai lankstūs protezai, 2-3 dantys (jei ne pilnas gomurys)',200],
['Termoplastiniai lankstūs protezai, 4 ir daugiau dantų',250],['1 danties pataisa su polimerizuota plastmase',50,1],
['Hibridinis protezas 4 implantų sistema su metaline sija (All on 4)',1000,1],['Hibridinio protezo perbazavimas',80],
['Hibridinis laikinas dantų protezas ant implantų (All on 4)',500]]],
['Plokštelių pataisos',[
['Plokštelės lūžis (skilimas) + pastiprinimas',50],['1 kabliuko įstatymas',40],['2 kabliukų įstatymas',50],['1 danties ir kabliuko įstatymas',50],
['1 danties įstatymas',40],['2 dantų įstatymas',50],['3 dantų įstatymas',60],['4 dantų įstatymas',70],['5 ir daugiau dantų įstatymas',80],
['Plokštelės perbazavimas',80],['Plokštelės naujinimas (apnašų valymas, poliravimas)',20]]],
['Kapos',[['Balinimo kapa',30,0,1],['Kapa nuo bruksizmo (vieno sluoksnio)',40,0,1],['Kapa nuo bruksizmo (dviejų sluoksnių)',50],['Kapa sąkandžio kėlimui (su ortodontine plastmase)',70]]],
['Diagnostiniai modeliai',[['Modelio atpilimas',10],['Du modeliai okliudatoriuje',20]]]
].forEach(([g,L])=>L.forEach(([n,pr,f,v])=>{if(!/ ant implanto$/.test(n))PRICES.push([g,n,pr,f,v])}));
const GROUPS=[...new Set(PRICES.map(x=>x[0]))];
function seedPrices(manual){
 let n=0;PRICES.forEach(([g,name,price,from,fav])=>{if(!db.prices.some(p=>p.name==name)){db.prices.push({id:uid(),name,price,group:g,fav:!!fav,from:!!from});n++}});
 db.seeded=true;save();if(manual){alert('Pridėta paslaugų: '+n);render()}
}
const nz=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const pLabel=p=>(p.from?'nuo ':'')+eur(p.price);
const chip=p=>`<button type="button" class="chip" onclick="qpick('${p.id}')">${esc(p.name)} <small>${pLabel(p)}</small></button>`;
function pickerHtml(){
 const f=db.prices.filter(p=>p.fav),g=[...new Set(db.prices.map(p=>p.group||'Kita'))].sort((a,b)=>(GROUPS.indexOf(a)+1||99)-(GROUPS.indexOf(b)+1||99));
 return `<div class="pk">${f.length?`<div class="chips">${f.map(chip).join('')}</div>`:'<p class="note" style="margin:0">Skiltyje „Kainynas“ pažymėkite ★ dažniausias paslaugas, kad jos čia būtų po ranka.</p>'}
 <div class="ac" style="margin-top:10px"><input id="f_ps" autocomplete="off" placeholder="Rašykite pirmas raides (pvz. kap, cirk) arba spauskite, kad pasirinktumėte iš sąrašo…" style="width:100%" oninput="psearch(this.value)" onfocus="psearch(this.value)" onclick="psearch(this.value)" onkeydown="pkey(event)" onblur="setTimeout(()=>{const p=$('#f_pr');if(p&&document.activeElement!==$('#f_ps'))p.hidden=true},250)"><div id="f_pr" class="acl" hidden onmousedown="event.preventDefault()" onpointerdown="event.preventDefault()"></div></div></div>`;
}
const resHtml=L=>L.length?L.map(chip).join(''):'<span class="note">Nieko nerasta.</span>';
let pidx=-1;
const pgrp=p=>p.group||'Kita';
function pmatches(v){
 const k=nz(v).trim();
 if(!k)return db.prices.map((p,i)=>[p,i]).sort((a,b)=>((GROUPS.indexOf(pgrp(a[0]))+1||99)-(GROUPS.indexOf(pgrp(b[0]))+1||99))||a[1]-b[1]).map(x=>x[0]);
 const words=k.split(/\s+/);
 return db.prices.map(p=>{const n=nz(p.name),ws=n.split(/[^a-z0-9]+/);let sc=-1;
  if(n.startsWith(k))sc=0;else if(words.every(w=>ws.some(x=>x.startsWith(w))))sc=1;else if(words.every(w=>n.includes(w)))sc=2;return [p,sc]}).filter(x=>x[1]>=0).sort((a,b)=>a[1]-b[1]).map(x=>x[0]).slice(0,30);
}
function psearch(v){
 const el=$('#f_pr');if(!el)return;const L=pmatches(v),empty=!nz(v).trim();pidx=empty?-1:0;el.hidden=false;
 let h='',lg=null;
 L.forEach((p,i)=>{if(empty&&pgrp(p)!=lg){lg=pgrp(p);h+=`<div class="acg">${esc(lg)}</div>`}h+=`<div class="aci ${i==pidx?'on':''}" data-id="${p.id}" onclick="qpick('${p.id}')"><span>${esc(p.name)}</span><small>${pLabel(p)}</small></div>`});
 el.innerHTML=h||'<div class="acg">Nieko nerasta. Galite įrašyti darbą rankomis žemiau.</div>';
}
function pkey(e){
 const el=$('#f_pr'),it=[...el.querySelectorAll('.aci')];
 if(e.key=='Escape'){el.hidden=true;return}
 if(e.key=='ArrowDown'||e.key=='ArrowUp'){e.preventDefault();if(el.hidden)psearch(e.target.value);if(!it.length)return;pidx=e.key=='ArrowDown'?Math.min(it.length-1,pidx+1):Math.max(0,pidx-1);it.forEach((x,i)=>x.classList.toggle('on',i==pidx));it[pidx].scrollIntoView({block:'nearest'});return}
 if(e.key=='Enter'){e.preventDefault();if(!el.hidden&&it[pidx])qpick(it[pidx].dataset.id)}
}
function togFav(id){const p=db.prices.find(x=>x.id==id);p.fav=!p.fav;save();render()}
migrate();seedRules();seedSubs();seedPay();seedPay2();seedRes1();seedCash();mergeImpPrices();if(!HL)try{localStorage.setItem(K,JSON.stringify(db))}catch(e){}if(!db.seeded&&!db.prices.length)seedPrices();

/* Praėjus tarpinio etapo terminui, laikoma, kad etapas atiduotas klinikai. Galutinis etapas (atidavimas) automatiškai NEužbaigiamas:
   jį pažymite patys, o praėjus terminui darbas rodomas kaip vėluojantis */
/* Anksčiau praėjus terminui tarpinis etapas būdavo pažymimas atiduotu automatiškai. Dabar programa nespėja: tokie darbai rodomi sąraše „Terminas praėjo – ar atiduota?“ */
function autoAdvance(){return 0}
const NAVG=['Pradžia','Darbai','Sąskaitos klinikoms','Mokėjimai','Dalininkai','Ataskaitos'];let NAVT=[];
function navGo(k){const T=NAVT[k]||[];let t=T[0];try{const L=JSON.parse(localStorage.getItem('dentlab.nav')||'{}');if(T.includes(L[k]))t=L[k]}catch(e){}if(t){tab=t;render()}}
/* Jei viena skiltis sugenda, kitos veikia toliau: vietoj tuščio lango – aiškus pranešimas su klaidos tekstu */
function errBox(e){console.error(e);return `<div class="tc"><h3 style="margin:0 0 8px">Šios skilties parodyti nepavyko</h3><p style="margin:0 0 8px">Duomenys nepažeisti, kitos skiltys veikia. Atsiųskite šį tekstą Claude:</p><p class="note" style="user-select:all;margin:0 0 12px">${esc(tab)} · ${esc(typeof ADMV!='undefined'?ADMV:'')} · ${esc((e&&e.message)||e)} · ${esc(String((e&&e.stack)||'').split('\n')[1]||'').trim().slice(0,160)}</p><button onclick="render()">Bandyti dar kartą</button> <button class="g" onclick="location.reload()">Perkrauti programą</button></div>`}
/* Neapdorotos klaidos (pvz. paspaudus mygtuką) – trumpas pranešimas, kad nebūtų tylaus neveikimo */
let ERRT=0;addEventListener('error',e=>{if(!e.message||Date.now()-ERRT<15000||/ResizeObserver|Script error/.test(e.message))return;ERRT=Date.now();try{toast('Veiksmas nepavyko: '+e.message.slice(0,120)+'. Jei kartosis – perkraukite programą ir praneškite Claude.')}catch(x){}});
function render(){if(HL)return;
 refLoad();autoAdvance();memoClear();
 {const h=$('header h1'),v=dev().role=='view';h.innerHTML=(CL.mode=='tech'?esc((CL.me||{}).name||'Mano užsakymai'):'<img class="lgo" src="../brand/logo-trumpas.svg" alt="Žavimeta"><img class="lgo lgd" src="../brand/logo-trumpas-tamsus.svg" alt="">')+(CL.mode=='view'?' <small class="red">· peržiūra: pakeitimai neišsaugomi</small>':'')+(v?' <small class="red" title="Čia įvesti pakeitimai nepateks į pagrindinį kompiuterį ir dings atkuriant kopiją. Keisti: ☰ Meniu → Nustatymai.">· peržiūros kompiuteris</small>':'')}
 const TM=CL.mode=='tech',TB=TM?[['orders','Užsakymai'],['techs','Kalendorius'],['mine','Mano darbai']]:[['home','Pradžia','Kas šiandien svarbu: vėluojantys darbai, ką išrašyti, ką mokėti, pinigai'],'|',['orders','Užsakymai','Gaminami ir atlikti, dar neišrašyti darbai'],['techs','Gamyba ir kalendorius','Darbų srautas: kas kur yra, kas liko padaryti, kalendorius ir krūvis'],['plan','Mėnesio planas','Kiekvieno dalininko (su darbuotojais) mėnesio planas, prognozė ir nuostolio riba'],'|',['bill','Išrašyti','Atliktų darbų sąrašai klinikoms ir jų užfiksavimas'],['arch','Išrašytos ir apmokėjimai','Išrašytos sąskaitos klinikoms ir jų apmokėjimai'],['clients','Klientai'],['prices','Kainynas'],'|',['ap','Mokėti tiekėjams','Ką ir iki kada mokėti tiekėjams; eksportas Žanetai'],['bank','Bankas','Banko išrašų įkėlimas ir operacijų priskyrimas'],['exp','Išlaidos','Kiek išleidome, kam ir kieno; kuras, Telia, maitinimas'],'|',['mm','Mano mėnuo','Vienas aiškus vaizdas: darbai, gauti ir laukiami pinigai, išlaidos, ką dar reikės mokėti, prognozė'],['fin','Balansas','Kiek pinigų turi kiekvienas dalininkas ir kiek jam liks'],['inc','Pajamos ir 300 000 €','Kiek gavome, iš ko ir kas dar skolingas; 300 000 € riba'],'|',['rep','Gamybos ataskaitos','Mėnesio ataskaitos klinikoms, gamyba, darbuotojų plokštelės'],['all','Darbų bazė','Visi darbai su filtrais'],['chk','Patikra'+(()=>{try{const n=chkCount();return n?' <b class="red">'+n+'</b>':' ✓'}catch(e){return ''}})(),'Duomenų patikra: neatitikimai ir ką sutvarkyti']];
 if(!TM&&tab=='find'&&!gq)tab='home';if(!TB.some(x=>Array.isArray(x)&&x[0]==tab)&&!(tab=='find'&&!TM))tab=TM?'orders':'home';document.body.classList.toggle('techm',TM);
 {const isB=x=>Array.isArray(x),G=[];if(TM)G.push(['',TB.filter(isB)]);else{let c=null;TB.forEach(x=>{if(x=='|'){c=null;return}if(typeof x=='string')return;if(!c){c=[NAVG[G.length]||'',[]];G.push(c)}c[1].push(x)})}
  const gi=tab=='find'?-1:Math.max(0,G.findIndex(g=>g[1].some(x=>x[0]==tab))),btn=x=>`<button class="${tab==x[0]?'on':''}" ${x[2]?`title="${x[2]}"`:''} onclick="tab='${x[0]}';render()">${x[1]}</button>`;
  try{const L=JSON.parse(localStorage.getItem('dentlab.nav')||'{}');if(gi>=0&&L[gi]!=tab){L[gi]=tab;localStorage.setItem('dentlab.nav',JSON.stringify(L))}}catch(e){}
  if(TM){$('#tabs').innerHTML=G[0][1].map(btn).join('');$('#sub').innerHTML='';$('#sub').hidden=true}
  else{$('#tabs').innerHTML=G.map((g,k)=>{const badge=g[1].map(x=>(x[1].match(/<b class="red">.*?<\/b>/)||[''])[0]).join('');return `<button class="ng${k==gi?' on':''}" title="${g[1].map(x=>x[1].replace(/<[^>]+>/g,'').trim()).join(' · ')}" onclick="navGo(${k})">${g[0]}${badge?' '+badge:''}</button>`}).join('');const one=tab=='find'||G[gi][1].length<2;$('#sub').hidden=one;$('#sub').innerHTML=one?'':G[gi][1].map(btn).join('');NAVT=G.map(g=>g[1].map(x=>x[0]))}
  {const b=$('#sub .on');if(b&&b.scrollIntoView)b.scrollIntoView({block:'nearest',inline:'nearest'})}}
 let H;try{H={orders:vOrders,techs:vTechs,bill:vBill,arch:vArch,all:vAll,clients:vClients,prices:vPrices,rep:vRep,plan:planHtml,fin:vFin,mm:vMM,inc:vInc,ap:vAp,exp:vExp,bank:vBank,mine:vMine,chk:vChk,home:vHome,find:vFind}[tab]()}catch(e){H=errBox(e)}
 $('#main').innerHTML=(TM?'':refBanner())+H;
 fitWraps();
}
/* Didelės lentelės užpildo likusį ekrano aukštį, kad slinkties juosta visada matoma */
function fitWraps(){document.querySelectorAll('.wrap.big').forEach(w=>{const t=w.getBoundingClientRect().top;w.style.maxHeight=Math.max(220,innerHeight-t-16)+'px'})}
if(window.addEventListener)window.addEventListener('resize',fitWraps);

