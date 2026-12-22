/* ---- Nustatymai, kopijos ---- */
function settings(){const D=dev();
 form('Laboratorija ir šis kompiuteris',[['name','Laboratorijos pavadinimas'],['info','Adresas, kodas, banko sąskaita, telefonas','area'],['viewers','Peržiūros prieiga (el. paštai, per kablelį): mato viską debesyje, bet negali keisti'],['devName','Šio kompiuterio pavadinimas (pvz. ZAVIMETA arba Namai): rodomas atsarginių kopijų failuose'],['devRole','Šio kompiuterio vaidmuo','sel',[['main','Pagrindinis: čia įvedami užsakymai ir apmokėjimai'],['view','Peržiūros: tik pasižiūrėti, čia nieko neįvedama']]]],
  {name:db.lab.name,info:db.lab.info,viewers:db.lab.viewers||'',devName:D.name||'',devRole:D.role||'main'},w=>{db.lab.name=w.name;db.lab.info=w.info;db.lab.viewers=String(w.viewers||'').trim();try{localStorage.setItem(DEVK,JSON.stringify({name:String(w.devName||'').trim(),role:w.devRole}))}catch(e){}});
 const d=$('#dlg'),b=document.createElement('p');b.id='bkdir';b.className='note';b.style.margin='12px 0 0';d.insertBefore(b,d.querySelector('.bt'));bkDirInfo();
 const L=(db.log||[]).slice(-30).reverse(),lg=document.createElement('details');
 lg.innerHTML=`<summary>Pakeitimų žurnalas (${(db.log||[]).length})</summary>`+(L.length?`<div class="wrap" style="max-height:260px"><table><tr><th>Kada</th><th>Kas</th><th>Detalės</th></tr>${L.map(x=>`<tr><td class="nw">${esc(fmtT(x.t))}${x.dev?'<br><small class="mu">'+esc(x.dev)+'</small>':''}</td><td class="w">${esc(x.what)}</td><td class="tx">${esc(x.detail)}</td></tr>`).join('')}</table></div>`:'<p class="note">Įrašų dar nėra. Čia rašomi apmokėjimų pakeitimai, sąskaitų grąžinimai ir atkūrimai.</p>');
 d.insertBefore(lg,d.querySelector('.bt'));
 const TR=(db.trash||[]).slice().reverse();if(TR.length){const tr=document.createElement('details');
  tr.innerHTML=`<summary>Programėlėje ištrinti užsakymai (${TR.length})</summary><div class="wrap" style="max-height:260px"><table><tr><th>Ištrinta</th><th>Užsakymas</th><th class="r">Suma</th><th></th></tr>${TR.map(x=>`<tr><td class="nw">${esc(fmtT(x.t))}</td><td class="w">${esc(x.o.num)} · ${esc(cno(x.o))} · ${esc(x.o.patient)}<br><small class="mu">${esc(tn(x.o.techId))}</small></td><td class="r nw">${eur(total(x.o))}</td><td><button class="g" type="button" onclick="trashBack('${esc(x.o.id)}')">Grąžinti</button></td></tr>`).join('')}</table></div>`;
  d.insertBefore(tr,d.querySelector('.bt'))}}
const fmtT=t=>t?new Date(t).toLocaleString('lt-LT',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}):'nežinoma';
const devSlug=()=>{const n=nz(devName()).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');return n?'-'+n:''};
/* Automatinė dienos atsarginė kopija: pirmą kartą per dieną (paspaudus programoje arba gavus debesies duomenis). Aplanke laikomos 60 naujausių dienos kopijų ir visos mėnesio kopijos (laboratorija-men-…) */
const AUTOK='dentlab.lastAuto';
/* Be paspaudimo (pvz. vos atsidarius ir gavus debesies duomenis) kopija daroma tik tada, kai naršyklė jau leidžia rašyti į pasirinktą aplanką */
async function autoBackupQuiet(){try{if(!window.showDirectoryPicker||localStorage.getItem(AUTOK)==today())return;const h=await idbGet('dir');if(h&&(await h.queryPermission({mode:'readwrite'}))=='granted')autoBackup()}catch(e){}}
async function autoBackup(){if(HL)return;
 if(CL.mode=='tech'||CL.mode=='view')return;if(typeof CL!='undefined'&&CL.user&&!CL.on)return;try{if(localStorage.getItem(AUTOK)==today()||!db.orders.length)return;localStorage.setItem(AUTOK,today())}catch(e){return}
 const name='laboratorija-auto-'+today()+devSlug()+'.json',data=JSON.stringify(db);
 const dl=msg=>{download(name,'application/json',data);toast(msg)};
 if(!window.showDirectoryPicker)return dl('Dienos atsarginė kopija atsisiųsta į atsisiuntimų aplanką.');
 try{const h=await idbGet('dir');
  if(!h)return dl('Dienos atsarginė kopija atsisiųsta į atsisiuntimų aplanką. Kad kopijos būtų saugomos jūsų aplanke, pasirinkite jį: ☰ Meniu → Nustatymai.');
  await writeBk(h,name,data);
  /* Mėnesio kopija: per mėnesį perrašoma, todėl lieka paskutinė mėnesio būsena. Šios kopijos netrinamos */
  try{const f=await h.getFileHandle('laboratorija-men-'+today().slice(0,7)+'.json',{create:true}),wr=await f.createWritable();await wr.write(data);await wr.close()}catch(e){}
  await pruneAuto(h)}
 catch(e){dl('Nepavyko įrašyti dienos kopijos į aplanką, ji atsisiųsta į atsisiuntimų aplanką.')}}
async function pruneAuto(h){try{const L=[];for await(const [n,e] of h.entries())if(e.kind=='file'&&/^laboratorija-auto-\d{4}-\d\d-\d\d.*\.json$/.test(n))L.push(n);L.sort();
 for(const n of L.slice(0,Math.max(0,L.length-60)))await h.removeEntry(n)}catch(e){}}
document.addEventListener('pointerdown',()=>{autoBackup()},true);
function download(name,type,data){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click()}
function clearOrders(){const n=db.orders.length,m=db.invoices.length;if(!n&&!m)return alert('Darbų ir sąskaitų nėra.');
 ask(`Bus ištrinti VISI ${n} užsakymai ir ${m} sąskaitos.\nKlientai, technikai, kainynas ir implantų sistemos liks.\n\nPrieš ištrinant bus išsaugota atsarginė kopija, iš kurios viską galima atkurti.\n\nTęsti?`,()=>{backup();db.orders=[];db.invoices=[];db.iseq=1;save();render();alert('Ištrinta. Atsarginė kopija išsaugota (jūsų pasirinktame aplanke arba atsisiuntimų aplanke).')},'Ištrinti')}
/* Pridedami užsakymai iš failo (pvz. surašyti iš užrašų): esami duomenys lieka, pasikartojantys praleidžiami.
   Klinikoms su apmokėjimo pasirinkimu faile galima nurodyti pay: "inv" arba "cash" (visam failui arba kiekvienam užsakymui) */
function addOrders(f){if(!f)return;const r=new FileReader();r.onload=()=>{let x;try{x=JSON.parse(r.result);if(x.type!='dentlab-orders'||!Array.isArray(x.orders))throw 0}catch(e){return alert('Tai ne užsakymų failas. Šis mygtukas skirtas tik užsakymams pridėti (atsarginei kopijai atkurti yra ☰ Meniu → Atkurti iš atsarginės kopijos).')}
 const c=(x.letter&&db.clients.find(k=>nz(k.letter)==nz(x.letter)))||db.clients.find(k=>nz(k.name).includes(nz(x.client)))||(x.alt||[]).map(a=>db.clients.find(k=>nz(k.name).includes(nz(a)))).find(Boolean);if(!c)return alert('Nerastas klientas „'+x.client+'“. Pirmiausia jį pridėkite skiltyje „Klientai“.');
 const T=nm=>db.techs.find(t=>nz(t.name).split(/\s+/)[0]==nz(nm));const miss=[...new Set(x.orders.map(o=>o.tech))].filter(nm=>!T(nm));if(miss.length)return alert('Nerasti technikai: '+miss.join(', ')+'. Patikrinkite skiltį „Gamyba ir kalendorius“.');
 const have=new Set(db.orders.map(o=>o.importKey).filter(Boolean)),N=x.orders.filter(o=>!have.has(x.key+'#'+o.k));
 if(!N.length)return alert('Visi šio failo užsakymai jau įvesti, nieko nepridėta.');
 const pOf=o=>payOpt(c.id)&&PAYT[o.pay||x.pay]?(o.pay||x.pay):'',nNo=payOpt(c.id)?N.filter(o=>!pOf(o)).length:0;
 const tot=N.reduce((s,o)=>s+o.items.reduce((a,i)=>a+i.qty*i.price,0),0);
 ask(`Klientui „${c.name}“ bus PRIDĖTA ${N.length} užsakymų, iš viso ${eur(tot)}.${x.orders.length>N.length?`\n(${x.orders.length-N.length} jau įvesti, jie bus praleisti.)`:''}${nNo?`\n${nNo} užsakym. be nurodyto apmokėjimo: juos pažymėkite skiltyje „Išrašyti“ (Apmokėjimas: Nepasirinktas).`:''}\n\nEsami užsakymai, klientai ir sąskaitos nebus keičiami ar trinami. Prieš pridedant bus išsaugota atsarginė kopija.\n\nTęsti?`,()=>{backup();
  N.forEach(o=>{const t=T(o.tech);db.orders.push({id:uid(),num:o.num||genNum(c.id,t.id,''),clientId:c.id,techId:t.id,patient:o.patient,date:o.date||x.date,due:'',status:'Baigta',doneAt:o.date||x.date,stage:'',hist:[],implantId:'',items:o.items.map(i=>({name:i.name,qty:i.qty,price:i.price})),notes:o.notes||'',paid:false,pay:pOf(o),importKey:x.key+'#'+o.k})});
  save();tab='bill';ic=c.id;im=(x.date||'').slice(0,7);if(payOpt(c.id)){const ps=[...new Set(N.map(o=>pOf(o)||'none'))];ipay=ps.length==1?ps[0]:'none'}
  sel=new Set(db.orders.filter(o=>o.importKey&&o.importKey.startsWith(x.key+'#')&&!o.invoiceId).map(o=>o.id));render();
  alert(`Pridėta ${N.length} užsakymų. Jie pažymėti skiltyje „Išrašyti“: spauskite „Darbų sąrašas klinikai“, kad atspausdintumėte ataskaitą.`)},'Pridėti')};r.readAsText(f)}
/* Tiekėjų sąskaitų failas (Claude paruošia iš nuotraukų): {type:'dentlab-ap',label,items:[{sup,code,no,date,due,net,vat,total,rate,cat,mark,note}]}.
   Tik prideda; sąskaita su tuo pačiu numeriu (lyginama be tarpų ir brūkšnelių) praleidžiama. Paskirstymas – pagal užrašą (mark), kaip įvedant ranka. */
function apImport(f){if(!f)return;const r=new FileReader();r.onload=()=>{let x;try{x=JSON.parse(r.result);if(x.type!='dentlab-ap'||!Array.isArray(x.items))throw 0}catch(e){return alert('Tai ne tiekėjų sąskaitų failas. Šis mygtukas skirtas tik Claude paruoštiems sąskaitų failams.')}
 db.ap=db.ap||[];db.sup=db.sup||[];const nk=v=>nz(v).replace(/[^a-z0-9]/g,''),N=x.items.filter(i=>i&&i.no&&+i.total&&!db.ap.some(a=>nk(a.no)==nk(i.no)));
 if(!N.length)return alert('Visos šio failo sąskaitos jau įvestos, nieko nepridėta.');
 const tot=N.reduce((s,i)=>s+(+i.total||0),0);
 ask(`Bus PRIDĖTA ${N.length} tiekėjų sąsk., iš viso ${eur(tot)}${x.label?' ('+x.label+')':''}.${x.items.length>N.length?`\n(${x.items.length-N.length} jau įvestos, jos bus praleistos.)`:''}\n\nEsamos sąskaitos ir kiti duomenys nebus keičiami ar trinami. Prieš pridedant bus išsaugota atsarginė kopija.\n\nTęsti?`,()=>{backup();
  N.forEach(i=>{const a={id:uid(),due:'',who:'',split:{},sp:'man',...i};apApplyMark(a);if(a.code&&!db.sup.some(s=>s.code==a.code))db.sup.push({code:a.code,name:a.sup});db.ap.push(a)});
  logAct('Įvestos tiekėjų sąskaitos',N.length+' sąsk. ('+(x.label||'failas')+')');save();render();toast('Pridėta '+N.length+' tiekėjų sąsk.')},'Pridėti')};r.readAsText(f)}
function backup(manual){if(HL)return;const name='laboratorija-'+today()+'-'+new Date().toTimeString().slice(0,5).replace(':','')+devSlug()+'.json',data=JSON.stringify(db);saveBk(name,data,manual)}
/* Pasirinktas aplankas atsimenamas naršyklėje (IndexedDB) */
function idb(){return new Promise((ok,no)=>{const r=indexedDB.open('dentlab-fs',1);r.onupgradeneeded=()=>r.result.createObjectStore('h');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
async function idbGet(k){const d=await idb();return new Promise(ok=>{const r=d.transaction('h').objectStore('h').get(k);r.onsuccess=()=>ok(r.result);r.onerror=()=>ok(null)})}
async function idbSet(k,v){const d=await idb();return new Promise(ok=>{const t=d.transaction('h','readwrite');t.objectStore('h').put(v,k);t.oncomplete=()=>ok();t.onerror=()=>ok()})}
async function pickBkDir(){const h=await window.showDirectoryPicker({id:'dentlab-bk',mode:'readwrite'});try{await idbSet('dir',h)}catch(e){}return h}
async function saveBk(name,data,manual){
 if(!window.showDirectoryPicker){download(name,'application/json',data);if(manual)toast('Atsarginė kopija atsisiųsta į atsisiuntimų aplanką (ši naršyklė neleidžia rinktis aplanko).');return}
 try{let h=await idbGet('dir');
  if(!h){if(manual){ask('Pasirinkite aplanką, kuriame bus saugomos atsarginės kopijos, pvz. tą patį, kuriame yra programa. Tai reikia padaryti tik vieną kartą.',()=>saveBk2(name,data),'Pasirinkti aplanką');return}download(name,'application/json',data);return}
  await writeBk(h,name,data)}
 catch(e){download(name,'application/json',data);toast('Nepavyko įrašyti į aplanką, kopija atsisiųsta į atsisiuntimų aplanką.')}}
async function saveBk2(name,data){try{await writeBk(await pickBkDir(),name,data)}catch(e){if(e&&e.name=='AbortError')return toast('Aplankas nepasirinktas, kopija neišsaugota.');download(name,'application/json',data);toast('Nepavyko įrašyti į aplanką, kopija atsisiųsta į atsisiuntimų aplanką.')}}
async function writeBk(h,name,data){
 if((await h.queryPermission({mode:'readwrite'}))!='granted'&&(await h.requestPermission({mode:'readwrite'}))!='granted')throw new Error('perm');
 const f=await h.getFileHandle(name,{create:true}),w=await f.createWritable();await w.write(data);await w.close();
 toast('Atsarginė kopija išsaugota aplanke „'+h.name+'“: '+name)}
async function bkDirInfo(){const el=$('#bkdir');if(!el)return;if(!window.showDirectoryPicker){el.innerHTML='Ši naršyklė kopijas saugo atsisiuntimų aplanke. Kad galėtumėte pasirinkti aplanką, naudokite Chrome arba Edge.';return}
 const h=await idbGet('dir').catch(()=>null);el.innerHTML=`Atsarginės kopijos saugomos: <b>${h?esc(h.name):'aplankas dar nepasirinktas'}</b> <button class="g" type="button" onclick="pickBkDir().then(bkDirInfo).catch(()=>{})">${h?'Keisti aplanką':'Pasirinkti aplanką'}</button>`}
/* Dalinis atkūrimas: iš kopijos grąžinami tik pažymėti užsakymai ir sąskaitos. Kiti dabartiniai duomenys (ir technikų nauji užsakymai) nekeičiami */
function restoreSel(f){if(!f)return;const r=new FileReader();r.onload=()=>{let x;try{x=JSON.parse(r.result);if(!Array.isArray(x.orders)||!Array.isArray(x.invoices||[]))throw 0}catch(e){return alert('Netinkamas failas.')}
 const CO=new Map(db.orders.map(o=>[o.id,o])),CI=new Map(db.invoices.map(i=>[i.id,i])),XI=new Map((x.invoices||[]).map(i=>[i.id,i]));
 const goneO=x.orders.filter(o=>!CO.has(o.id)),chgO=x.orders.filter(o=>CO.has(o.id)&&JSON.stringify(o)!==JSON.stringify(CO.get(o.id)));
 const goneI=(x.invoices||[]).filter(i=>!CI.has(i.id)),chgI=(x.invoices||[]).filter(i=>CI.has(i.id)&&JSON.stringify(i)!==JSON.stringify(CI.get(i.id)));
 if(!goneO.length&&!chgO.length&&!goneI.length&&!chgI.length)return alert('Šioje kopijoje nėra nieko, kas skirtųsi nuo dabartinių duomenų.');
 const fT=(x.meta||{}).savedAt,d=$('#dlg'),S=new Set();
 const xo=id=>x.orders.find(o=>o.id==id),oLine=o=>`${esc(o.num)} · ${esc(cno(o))} · ${esc(o.patient)} · ${eur(total(o))}`;
 const diffO=o=>{const c=CO.get(o.id),D=[];if(c.status!=o.status)D.push('statusas: '+esc(c.status)+' → '+esc(o.status));if(c.patient!=o.patient)D.push('pacientas');if(total(c)!=total(o))D.push('suma: '+eur(total(c))+' → '+eur(total(o)));if((c.invoiceId||'')!=(o.invoiceId||''))D.push(o.invoiceId?'buvo sąskaitoje':'nebuvo sąskaitoje');if(c.techId!=o.techId)D.push('technikas');if(JSON.stringify(c.items)!=JSON.stringify(o.items)&&total(c)==total(o))D.push('darbai');if((c.stage||'')!=(o.stage||''))D.push('etapas');if((c.notes||'')!=(o.notes||''))D.push('pastabos');return D.join(', ')||'kitos smulkmenos'};
 const iLine=i=>`${esc(i.no)} · ${esc(cn(i.clientId))} · ${eur(sum(x.orders.filter(o=>o.invoiceId==i.id)))}${i.paid?' · apmokėta '+esc(i.paidAt||''):''}`;
 const diffI=i=>{const c=CI.get(i.id),D=[];if(!!c.paid!=!!i.paid)D.push(i.paid?'kopijoje apmokėta '+esc(i.paidAt||''):'kopijoje neapmokėta');else if(i.paid&&(c.paidAt!=i.paidAt||c.payMethod!=i.payMethod))D.push('apmokėjimo data/būdas');if(c.no!=i.no)D.push('pavadinimas');if((c.period||'')!=(i.period||''))D.push('darbų mėnuo');return D.join(', ')||'kitos smulkmenos'};
 const sec=(t,L,key,line,note)=>L.length?`<h4>${t} (${L.length}) <button class="g" type="button" data-all="${key}" style="padding:2px 8px;font-size:12px">pažymėti visus</button></h4>${L.map(o=>`<label class="ck" style="display:flex;gap:8px;align-items:flex-start;margin:4px 0;font-size:14px;color:var(--tx)"><input type="checkbox" style="width:auto;margin:3px 0 0" data-k="${key}:${esc(o.id)}"><span>${line(o)}${note?`<br><small class="mu">${note(o)}</small>`:''}</span></label>`).join('')}`:'';
 d.innerHTML=`<h3>Atkurti pasirinktus iš kopijos</h3><p class="note" style="margin-top:-6px">Kopija išsaugota ${fmtT(fT)}${(x.meta||{}).dev?' („'+esc(x.meta.dev)+'“)':''}. Rodoma tik tai, kas skiriasi nuo dabartinių duomenų. Pažymėkite, ką grąžinti – visa kita liks kaip yra.</p>
 <div style="max-height:55vh;overflow:auto">${sec('Ištrinti užsakymai (kopijoje yra, dabar nėra)',goneO,'go',oLine)}${sec('Pakeisti užsakymai (bus grąžinta kopijos būsena)',chgO,'co',oLine,diffO)}${sec('Ištrintos sąskaitos',goneI,'gi',iLine)}${sec('Pakeistos sąskaitos (bus grąžinta kopijos būsena)',chgI,'ci',iLine,diffI)}</div>
 <p class="note" style="margin:10px 0 0">Grąžinant sąskaitą kartu grąžinami ir jos užsakymai. Prieš atkuriant bus išsaugota dabartinių duomenų atsarginė kopija.${CL.on?' Pakeitimai bus išsaugoti ir debesyje.':''}</p>
 <div class="bt"><button class="g" onclick="$('#dlg').close()">Atšaukti</button><button id="rs_ok" disabled>Atkurti pažymėtus</button></div>`;
 const upd=()=>{S.clear();d.querySelectorAll('[data-k]').forEach(e=>{if(e.checked)S.add(e.dataset.k)});const b=$('#rs_ok');b.disabled=!S.size;b.textContent='Atkurti pažymėtus'+(S.size?' ('+S.size+')':'')};
 d.querySelectorAll('[data-k]').forEach(e=>e.onchange=upd);
 d.querySelectorAll('[data-all]').forEach(b=>b.onclick=()=>{const L=[...d.querySelectorAll(`[data-k^="${b.dataset.all}:"]`)],on=!L.every(e=>e.checked);L.forEach(e=>e.checked=on);upd()});
 $('#rs_ok').onclick=()=>{const pick=[...S].map(k=>[k.slice(0,2),k.slice(3)]),cp=v=>JSON.parse(JSON.stringify(v));
  const n=pick.length;ask(`Bus grąžinta ${n} pažymėt. įraš. iš kopijos (${fmtT(fT)}).\nKiti dabartiniai duomenys nesikeis.\n\nPrieš tai bus išsaugota atsarginė kopija. Tęsti?`,()=>{try{backup()}catch(e){}
   const putO=o=>{const i=db.orders.findIndex(y=>y.id==o.id);if(i>=0)db.orders[i]=cp(o);else db.orders.push(cp(o))};
   const putI=v=>{const i=db.invoices.findIndex(y=>y.id==v.id);if(i>=0)db.invoices[i]=cp(v);else db.invoices.push(cp(v));x.orders.filter(o=>o.invoiceId==v.id).forEach(putO)};
   let no=0,ni=0;pick.forEach(([k,id])=>{if(k=='go'||k=='co'){const o=xo(id);if(o){putO(o);no++}}else{const v=XI.get(id);if(v){putI(v);ni++}}});
   /* Užsakymas negali rodyti į neegzistuojančią sąskaitą */
   const have=new Set(db.invoices.map(i=>i.id));db.orders.forEach(o=>{if(o.invoiceId&&!have.has(o.invoiceId))delete o.invoiceId});
   logAct('Atkurta dalis iš atsarginės kopijos',`Failas ${fmtT(fT)}: ${no} užs., ${ni} sąsk. (${pick.map(([k,id])=>k[1]=='o'?(xo(id)||{}).num:(XI.get(id)||{}).no).filter(Boolean).slice(0,20).join(', ')})`);
   save();d.close();render();toast(`Atkurta: ${no} užsakym., ${ni} sąskaitų.`)},'Atkurti')};
 d.onclose=null;d.showModal()};r.readAsText(f)}
/* Atkūrimas: prieš pakeičiant parodoma, kas bus prarasta, pakeista ir pridėta */
function restore(f){if(!f)return;const r=new FileReader();r.onload=()=>{let x;try{x=JSON.parse(r.result);if(!x.orders||!x.clients)throw 0}catch(e){return alert('Netinkamas failas.')}
 const FO=new Map(x.orders.map(o=>[o.id,o])),CO=new Map(db.orders.map(o=>[o.id,o])),FI=new Set((x.invoices||[]).map(i=>i.id));
 const lost=db.orders.filter(o=>!FO.has(o.id)&&!o.manual),added=x.orders.filter(o=>!CO.has(o.id)&&!o.manual),chg=x.orders.filter(o=>CO.has(o.id)&&JSON.stringify(o)!==JSON.stringify(CO.get(o.id)));
 const lostI=db.invoices.filter(i=>!FI.has(i.id)),lostP=db.invoices.filter(i=>i.paid&&!(x.invoices||[]).some(j=>j.id==i.id&&j.paid));
 const fT=(x.meta||{}).savedAt,cT=(db.meta||{}).savedAt,older=fT&&cT&&fT<cT,risk=lost.length||lostI.length||lostP.length||older;
 const ln=L=>L.slice(0,10).map(o=>'   '+o.num+' · '+cno(o)+' · '+o.patient).join('\n')+(L.length>10?'\n   … ir dar '+(L.length-10):'');
 const msg=`Failas: išsaugotas ${fmtT(fT)}${(x.meta||{}).dev?' kompiuteryje „'+x.meta.dev+'“':''}.\nDabartiniai duomenys: paskutinis pakeitimas ${fmtT(cT)}${(db.meta||{}).dev?' („'+db.meta.dev+'“)':''}.\n`
  +(older?'\n⚠ FAILAS SENESNIS UŽ DABARTINIUS DUOMENIS.\n':'')
  +`\nAtkūrus visi dabartiniai duomenys bus pakeisti failo duomenimis:\n`
  +(lost.length?`• bus PRARASTA ${lost.length} užsakym.:\n${ln(lost)}\n`:'• neprarasite nė vieno užsakymo\n')
  +(lostI.length?`• bus PRARASTA ${lostI.length} sąskaitų\n`:'')
  +(lostP.length?`• ${lostP.length} sąskaitų apmokėjimai išnyks\n`:'')
  +(chg.length?`• ${chg.length} užsakym. grįš į failo būseną\n`:'')
  +(added.length?`• bus pridėta ${added.length} užsakym. iš failo\n`:'')
  +(CL.on?'\nDuomenys bus pakeisti ir DEBESYJE (visuose kompiuteriuose), įskaitant technikų po kopijos įvestus užsakymus.\nJei reikia grąžinti tik kelis užsakymus ar sąskaitas, naudokite ☰ Meniu → Atkurti pasirinktus iš kopijos.\n':'')+`\nPrieš atkuriant bus išsaugota dabartinių duomenų atsarginė kopija.${risk?'\n\nJei norite tik pridėti užsakymus, šis mygtukas netinka.':''}`;
 ask(msg,()=>{try{backup()}catch(e){}const was=`${db.orders.length} užs., ${db.invoices.length} sąsk.`;db=x;migrate();seedBank();logAct('Atkurta iš atsarginės kopijos',`Failas ${fmtT(fT)}${(x.meta||{}).dev?' ('+x.meta.dev+')':''}; prarasta ${lost.length} užs., ${lostI.length} sąsk.; prieš atkūrimą buvo ${was}`);save();render()},risk?'Vis tiek atkurti':'Atkurti')};r.readAsText(f);$('#imp').value=''}
function csv(L){L=L||db.orders;const rows=[['Nr','Klinikos nr.','Klientas','Pacientas','Technikas','Gauta','Kito etapo terminas','Atlikta','Būsena','Suma','Apmokėta','Sąskaita','Etapas']].concat(L.map(o=>[o.num,o.extNo||'',cno(o),o.patient,tn(o.techId),o.date,o.due,o.doneAt||'',o.status,total(o).toFixed(2).replace('.',','),paid(o)?'Taip':'Ne',o.invoiceId?(inv(o.invoiceId)||{}).no:'',o.stage||'']));
 download('uzsakymai.csv','text/csv;charset=utf-8','﻿'+rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(';')).join('\n'))}
/* Meniu: atsidaro paspaudus, užsidaro paspaudus šalia arba Esc */
function menuTog(e){const m=$('#menu'),b=$('#menub');if(!m)return;if(e)e.stopPropagation();m.hidden=!m.hidden;b.setAttribute('aria-expanded',String(!m.hidden))}
document.addEventListener('click',e=>{const m=$('#menu');if(m&&!m.hidden&&!e.target.closest('.mw'))menuTog()});
document.addEventListener('keydown',e=>{const m=$('#menu');if(e.key=='Escape'&&m&&!m.hidden)menuTog()});
/* Atidarius per darbalaukio nuorodą (atskiras langas be skirtukų), langas išplečiamas per visą ekraną */
(function(){try{if(window.toolbar&&window.toolbar.visible===false&&window.outerWidth<screen.availWidth-40){window.moveTo(screen.availLeft||0,screen.availTop||0);window.resizeTo(screen.availWidth,screen.availHeight)}}catch(e){}})();
seedBank();render();
