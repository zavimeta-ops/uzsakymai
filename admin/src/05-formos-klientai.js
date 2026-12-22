/* ---- Bendra forma, klientai, kainynas ---- */
function form(title,fields,obj,ok,cancel){
 const d=$('#dlg');
 d.innerHTML=`<h3>${title}</h3>`+fields.map(([k,l,t,op])=>`<label>${l}${t=='list'?`<input data-k="${k}" list="dl_${k}" value="${esc(obj[k])}"><datalist id="dl_${k}">${op.map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`:t=='sel'?`<select data-k="${k}">${op.map(([v,n])=>`<option value="${esc(v)}" ${v==obj[k]?'selected':''}>${esc(n)}</option>`).join('')}</select>`:t=='area'?`<textarea data-k="${k}" rows="3">${esc(obj[k])}</textarea>`:`<input data-k="${k}" type="${t||'text'}" ${t=='number'?'step="0.01"':''} value="${esc(obj[k])}">`}</label>`).join('')+`<div class="bt"><button class="g" onclick="$('#dlg').close()">Atšaukti</button><button id="ok">Išsaugoti</button></div>`;
 $('#ok').onclick=()=>{const w={...obj};d.querySelectorAll('[data-k]').forEach(e=>w[e.dataset.k]=e.type=='number'?+e.value:e.value);
  const err=ok(w);if(err)return alert(err);save();d.close();render()};
 d.onclose=cancel?()=>{d.onclose=null;cancel()}:null;
 d.showModal();
}
function vClients(){
 return `<div class="bar"><span class="sp"></span><button onclick="editClient()">Naujas klientas</button></div><div class="wrap">`+(db.clients.length?`<table><tr><th>Raidės</th><th>Klientas</th><th>Terminas kalendoriuje</th><th>Telefonas</th><th>El. paštas</th><th class="r">Užsakymai</th><th class="r">Neapmokėta</th><th></th></tr>`+db.clients.map(c=>{const os=db.orders.filter(o=>o.clientId==c.id);return `<tr><td><b>${esc(c.letter)}</b></td><td>${esc(c.name)}${(c.subs||[]).length?`<br><small class="mu">Atskiros sąskaitos: ${esc(c.subs.map(s=>s.name+' ('+c.letter+'('+s.k+'))').join(', '))}</small>`:''}${c.payChoice?'<br><small class="mu">Renkamas apmokėjimas: per sąskaitą / grynieji</small>':''}${c.extPfx?'<br><small class="mu">Klinikos užsakymo nr.: '+esc(c.extPfx)+'…</small>':''}${c.vitFee?'<br><small class="mu">Vitoldo dalis nuo kitų technikų darbų</small>':''}</td><td class="w">${esc(ruleTxt(c))}</td><td>${esc(c.phone)}</td><td>${esc(c.email)}</td><td class="r">${os.length}</td><td class="r">${eur(sum(os.filter(o=>!paid(o))))}</td><td class="r"><button class="g" onclick="editClient('${c.id}')">Keisti</button> <button class="d" onclick="delClient('${c.id}')">Trinti</button></td></tr>`}).join('')+`<tr class="tot"><th colspan="5">Iš viso</th><th class="r">${db.orders.filter(o=>db.clients.some(c=>c.id==o.clientId)).length}</th><th class="r">${eur(sum(db.orders.filter(o=>!paid(o))))}</th><th></th></tr></table>`:'<div class="empty">Pridėkite pirmą kliniką ar gydytoją.</div>')+'</div>';
}
function editClient(id){
 const c=id?cl(id):{id:uid(),name:'',letter:'',payer:'',phone:'',email:'',info:'',dueMode:'',dueOff:0,dueTime:'',subs:[],payChoice:'',vitFee:''};c.subsTxt=(c.subs||[]).map(s=>s.k+' '+s.name).join(', ');c.brsTxt=(c.brs||[]).join(', ');
 form(id?'Klientas':'Naujas klientas',[['name','Klinika / gydytojas'],['letter','Numerių raidės, 1–3 (pvz. S arba SOC; tuščia: parinks automatiškai, tarp klientų nesikartoja)'],['dueMode','Kada darbas turi būti klinikoje (rodoma kalendoriuje)','sel',DUEM],['dueOff','Kiek dienų anksčiau už paciento vizito datą (0: tą pačią dieną, 1: dieną anksčiau)','number'],['dueTime','Fiksuotas laikas, pvz. 19:00 (kai pasirinkta „Fiksuotas laikas“)'],['extPfx','Klinikos savo užsakymų numerių pradžia, jei jų reikia (pvz. KUR/{yy}- ; {yy} pakeičiama metais, pvz. 26). Tuščia: nereikia'],['brsTxt','Padaliniai, per kablelį (pvz. Kuršėnai, Kairiai). Pirmasis – numatytasis ir jam taikoma numerių pradžia; kitiems – tik numeris. Tuščia: nereikia'],['subsTxt','Užsakovai, kuriems rašomos atskiros sąskaitos (pvz. A Agnė, G Gritė). Tuščia, jei nereikia'],['payChoice','Prie užsakymo renkamas apmokėjimas (per sąskaitą / grynaisiais per kasą)','sel',[['','Ne'],['1','Taip']]],['vitFee','Vitoldo dalis nuo kitų technikų darbų (cirkonis, metalo keramika, plokšteliniai ir termoplastiniai protezai)','sel',[['','Ne'],['1','Taip']]],['payer','Mokėtojo pavadinimas banko išraše, jei labai skiriasi nuo kliento pavadinimo (pvz. MB IMAGYTA; kelis rašykite per kablelį)'],['phone','Telefonas'],['email','El. paštas'],['info','Adresas, įmonės ir PVM kodai','area']],c,w=>{
  if(!w.name.trim())return 'Įveskite pavadinimą.';
  w.letter=(w.letter||'').trim().toUpperCase()||freeLetter(w.name,c.id);
  if(!/^[A-Z0-9ĄČĘĖĮŠŲŪŽ]{1,3}$/.test(w.letter))return 'Numerių raidės: nuo 1 iki 3 raidžių ar skaitmenų, be tarpų.';w.dueOff=Math.max(0,Math.round(+w.dueOff||0));{const S=[];for(const x of String(w.subsTxt||'').split(/[,;\n]+/).map(t=>t.trim()).filter(Boolean)){const r=x.match(/^(\S{1,2})\s+(.+)$/);if(!r)return 'Užsakovą rašykite taip: raidė, tarpas, vardas (pvz. A Agnė).';const k=r[1].toUpperCase();if(S.some(s=>s.k==k))return 'Užsakovo raidė '+k+' kartojasi.';S.push({k,name:r[2].trim()})}w.subs=S;delete w.subsTxt;delete c.subsTxt}w.brs=String(w.brsTxt||'').split(/[,;\n]+/).map(t=>t.trim()).filter(Boolean);if(w.brs.length==1)w.brs=[];delete w.brsTxt;delete c.brsTxt;w.extPfx=String(w.extPfx||'').trim();w.payer=String(w.payer||'').trim();w.dueTime=String(w.dueTime||'').trim();if(w.dueMode=='fixed'&&!/^\d{1,2}:\d{2}$/.test(w.dueTime))return 'Įrašykite fiksuotą laiką, pvz. 19:00.';
  const o=db.clients.find(x=>x.id!=c.id&&x.letter==w.letter);if(o)return 'Raidės '+w.letter+' jau priskirtos klientui: '+o.name;
  Object.assign(c,w);if(!id)db.clients.push(c);
 });
}
function delClient(id){if(db.orders.some(o=>o.clientId==id))return alert('Šis klientas turi užsakymų, jo ištrinti negalima.');ask('Ištrinti klientą?',()=>{db.clients=db.clients.filter(c=>c.id!=id);save();render()})}

function vPrices(){return vPrices0()+implHtml()}
function vPrices0(){
 const gs=[...new Set(db.prices.map(p=>p.group||'Kita'))].sort((a,b)=>(GROUPS.indexOf(a)+1||99)-(GROUPS.indexOf(b)+1||99));
 return `<div class="bar"><span class="sp"></span><button class="g" onclick="priceList()">Kainynas klinikoms (PDF)</button><button class="g" onclick="seedPrices(true)">Įkelti trūkstamas Žavimeta kainas</button><button onclick="editPrice()">Nauja paslauga</button></div>
 <p class="note">Spauskite ★ prie dažniausiai naudojamų paslaugų: jos bus rodomos kaip greiti mygtukai naujame užsakyme. Kitas paslaugas užsakyme galima rasti paieška arba pagal grupę.</p>`
 +(db.prices.length?gs.map(g=>`<h4>${esc(g)}</h4><div class="wrap"><table>`+db.prices.filter(p=>(p.group||'Kita')==g).map(p=>`<tr><td style="width:44px"><button class="star ${p.fav?'on':''}" title="Dažniausia paslauga" onclick="togFav('${p.id}')">★</button></td><td>${esc(p.name)}</td><td class="r">${pLabel(p)}</td><td class="r"><button class="g" onclick="editPrice('${p.id}')">Keisti</button> <button class="d" onclick="delPrice('${p.id}')">Trinti</button></td></tr>`).join('')+'</table></div>').join(''):'<div class="wrap"><div class="empty">Kainynas tuščias. Spauskite „Įkelti trūkstamas Žavimeta kainas“.</div></div>');
}
function editPrice(id){const p=id?db.prices.find(x=>x.id==id):{id:uid(),name:'',price:0,group:'',fav:false};
 form(id?'Paslauga':'Nauja paslauga',[['name','Pavadinimas'],['price','Kaina, €','number'],['group','Grupė (pasirinkite arba įrašykite naują)','list',[...new Set([...GROUPS,...db.prices.map(x=>x.group).filter(Boolean)])]]],p,w=>{if(!w.name.trim())return 'Įveskite pavadinimą.';w.group=(w.group||'').trim()||'Kita';Object.assign(p,w);if(!id)db.prices.push(p)})}
function delPrice(id){ask('Ištrinti paslaugą iš kainyno? Senuose užsakymuose ji liks.',()=>{db.prices=db.prices.filter(p=>p.id!=id);save();render()})}


function implHtml(){
 return `<h4>Implantų sistemos</h4><p class="note">Kai užsakyme yra darbas ant implanto, galima pasirinkti sistemą, ir jos Ti bazės kaina įsideda kaip atskira eilutė.</p><div class="wrap"><table><tr><th>Sistema</th><th class="r">Ti bazės kaina</th><th></th></tr>`+db.implants.map(x=>`<tr><td>${esc(x.name)}</td><td class="r">${eur(x.price)}</td><td class="r"><button class="g" onclick="editImplant('${x.id}')">Keisti</button> <button class="d" onclick="delImplant('${x.id}')">Trinti</button></td></tr>`).join('')+`</table></div><div class="bar" style="margin-top:10px"><button class="g" onclick="editImplant()">Nauja implantų sistema</button></div>`;
}
function editImplant(id){const x=id?db.implants.find(y=>y.id==id):{id:uid(),name:'',price:0};
 form(id?'Implantų sistema':'Nauja implantų sistema',[['name','Pavadinimas'],['price','Ti bazės kaina, €','number']],x,w=>{if(!w.name.trim())return 'Įveskite pavadinimą.';Object.assign(x,w);if(!id)db.implants.push(x)})}
function delImplant(id){ask('Ištrinti implantų sistemą? Senuose užsakymuose ji liks.',()=>{db.implants=db.implants.filter(x=>x.id!=id);save();render()})}


/* ---- Dabar gamyboje: neužbaigti darbai (laboratorijoje ir pas kliniką) ---- */
let wtech='',wgrp='c';
let wf='',wk='',rf='';
/* užsakymų sąrašas paspaudus kortelę ar eilutę */
function ordList(L,title,close){return `<div class="olist"><div class="bar" style="margin:10px 0 6px"><b>${title}: ${L.length} užs., ${eur(sum(L))}</b><span class="sp"></span><button class="g" onclick="${close};render()">Uždaryti ✕</button></div><div class="wrap"><table><tr><th>Nr.</th><th>Klinika</th><th>Pacientas</th><th>Technikas</th><th>Darbai</th><th>Būsena / etapas</th><th>Terminas</th><th class="r">Suma</th></tr>${L.slice().sort((a,b)=>(a.due||'9')>(b.due||'9')?1:-1).map(o=>`<tr class="${late(o)?'late':''}" style="cursor:pointer" onclick="editOrder('${o.id}')"><td class="nw">${esc(o.num)}</td><td class="w">${cnoH(o)}</td><td class="w">${esc(o.patient)}</td><td class="w">${tnH(o.techId)}</td><td class="tx"><small>${esc(o.items.map(i=>(i.qty>1?i.qty+'× ':'')+i.name).join(', '))}</small></td><td class="w"><small>${esc(o.status)}${o.stage&&!done(o.status)?' · '+esc(o.stage):''}</small></td><td class="nw">${o.due||'—'}</td><td class="r nw">${eur(total(o))}</td></tr>`).join('')}</table></div><p class="cap">Spauskite eilutę, kad atidarytumėte užsakymą.</p></div>`}
function wipHtml(){
 const all=db.orders.filter(o=>!o.invoiceId&&!done(o.status));
 const W=all.filter(o=>!wtech||(wtech[0]=='p'?mOf(o.techId||'')==wtech.slice(2):o.techId==wtech.slice(2)));
 const inL=o=>labSt(o.status),S=L=>sum(L),P=parts();
 const opts=`<option value="">Visi technikai</option>`+P.map(t=>{const emp=db.techs.filter(x=>x.masterId==t.id&&mOf(x.id)==t.id);
  return `<option value="p:${t.id}" ${wtech=='p:'+t.id?'selected':''}>${esc(t.name)}${emp.length?' + '+emp.map(x=>esc(x.name.split(' ')[0])).join(', '):''}</option>`+emp.map(x=>`<option value="t:${x.id}" ${wtech=='t:'+x.id?'selected':''}>&nbsp;&nbsp;&nbsp;${esc(x.name)}: tik asmeniniai darbai</option>`).join('')}).join('');
 const ck=(k,f,v)=>`<a href="#" onclick="wk=${esc(JSON.stringify(k))};wf='${f}';render();return false">${v}</a>`;
 const row=(n,L,k)=>`<tr class="${wk===k?'on':''}"><td>${ck(k,'all',n)}</td><td class="r">${L.length}</td><td class="r">${ck(k,'lab',eur(S(L.filter(inL))))}</td><td class="r">${ck(k,'cl',eur(S(L.filter(o=>!inL(o)))))}</td><td class="r"><b>${ck(k,'all',eur(S(L)))}</b></td></tr>`;
 const head=k=>`<table><tr><th>${k}</th><th class="r">Užsakymų</th><th class="r">Laboratorijoje</th><th class="r">Pas kliniką</th><th class="r">Iš viso</th></tr>`;
 const tot=`<tr class="tot"><th>Iš viso</th><th class="r">${W.length}</th><th class="r">${eur(S(W.filter(inL)))}</th><th class="r">${eur(S(W.filter(o=>!inL(o))))}</th><th class="r">${eur(S(W))}</th></tr></table>`;
 let body='';
 if(wgrp=='c'){const G={};W.forEach(o=>{const k=o.clientId+'|'+(o.subK||'');(G[k]=G[k]||[]).push(o)});
  body=head('Klinika')+Object.entries(G).sort((a,b)=>S(b[1])-S(a[1])).map(([k,L])=>row(esc(cn(L[0].clientId)+subTxt(L[0].clientId,L[0].subK)),L,'c:'+k)).join('')+tot}
 else{const G={};W.forEach(o=>{const k=wtech?o.techId||'':mOf(o.techId||'');(G[k]=G[k]||[]).push(o)});
  body=head(wtech?'Technikas':'Technikas (su darbuotojais)')+Object.entries(G).sort((a,b)=>S(b[1])-S(a[1])).map(([k,L])=>row(esc(pName(k)),L,(wtech?'o:':'m:')+k)).join('')+tot}
 return `<h3 style="margin:0 0 8px">Dabar gamyboje</h3>
 <p class="note">Visi pradėti, dar neužbaigti darbai: gaminami laboratorijoje ir esantys pas kliniką (laukiama kito etapo). Sumos pagal užsakymų kainas.</p>
 <div class="bar"><select onchange="wtech=this.value;render()">${opts}</select>
 <span class="chips"><button class="chip ${wgrp=='c'?'on':''}" onclick="wgrp='c';render()">Pagal klinikas</button><button class="chip ${wgrp=='t'?'on':''}" onclick="wgrp='t';render()">Pagal technikus</button></span></div>
 ${(()=>{const cd=(f,v,l)=>card(!wk&&wf==f,`wk='';wf=wf=='${f}'&&!wk?'':'${f}';render()`,v,l);return `<div class="cards">${cd('all',W.length,'Užsakymų gamyboje')}${cd('all',eur(S(W)),'Suma iš viso')}${cd('lab',eur(S(W.filter(inL))),'Iš jų laboratorijoje')}${cd('cl',eur(S(W.filter(o=>!inL(o)))),'Iš jų pas kliniką')}</div>`})()}
 <div class="wrap">${W.length?body:'<div class="empty">Šiuo metu gamyboje darbų nėra.</div>'}</div>
 ${(()=>{if(!wf)return '';let L=W;if(wk){const [g,k]=[wk.slice(0,1),wk.slice(2)];L=L.filter(o=>g=='c'?o.clientId+'|'+(o.subK||'')==k:g=='m'?mOf(o.techId||'')==k:(o.techId||'')==k)}
  L=L.filter(o=>wf=='lab'?inL(o):wf=='cl'?!inL(o):true);const nm=wk?(wk[0]=='c'?cn(wk.slice(2).split('|')[0]):pName(wk.slice(2))):'Visi';
  return ordList(L,esc(nm)+' · '+(wf=='lab'?'laboratorijoje':wf=='cl'?'pas kliniką':'gamyboje'),"wf='';wk=''")})()}<hr style="border:0;border-top:1px solid var(--bd);margin:24px 0">`;
}


/* ---- Darbuotojo atlyginimas pagal plokšteles: skaičiuojama, kai darbas įtrauktas į ataskaitą klinikai (skiltis „Išrašytos ir apmokėjimai“), pagal dokumento datą ---- */
let pm=+today().slice(8,10)<=10?(()=>{const d=new Date(+today().slice(0,4),+today().slice(5,7)-2,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')})():today().slice(0,7),pt='';
const isPlate=i=>!i.base&&catOf(i.name)=='plate';
const plQ=o=>o.items.filter(isPlate).reduce((s,i)=>s+i.qty,0);
function seedCash(){db.techs.forEach(t=>{if(t.cashPct===undefined)t.cashPct=/^tadas\s/i.test(String(t.name).trim())?32:0})}
function seedRes1(){const t=(db.techs||[]).find(x=>/^rima\s/i.test(String(x.name).trim()));if(!t||t.payRes)return;
 t.payRes={open:[{m:'2026-10',n:15,v:0,note:'Spalio viršijimas, nepridėtas prie spalio algos'}],dec:{'2026-11':{use:15,keep:0}}}}
function seedPay2(){db.techs.forEach(t=>{if(t.payQuota===undefined)Object.assign(t,/^rima\s/i.test(String(t.name).trim())?{payBase:1500,payQuota:30,payPct:40}:{payBase:0,payQuota:0,payPct:0})})}
const mLabelG=m=>m.slice(0,4)+' m. '+MG[+m.slice(5,7)-1];
const mLabel=m=>m?m.slice(0,4)+' m. '+['sausis','vasaris','kovas','balandis','gegužė','birželis','liepa','rugpjūtis','rugsėjis','spalis','lapkritis','gruodis'][+m.slice(5,7)-1]:'';
/* Bendros pagalbinės: suapvalinimas iki centų ir paspaudžiama kortelė (on – ar pažymėta, js – ką daro paspaudus) */
const pl3=(n,a,b,c)=>n+' '+(n%10==1&&n%100!=11?a:n%10>1&&(n%100<10||n%100>20)?b:c);
const rnd=x=>Math.round((+x||0)*100)/100;
const card=(on,js,v,l,cls)=>`<div class="clk ${on?'on':''}" onclick="${js}"><b${cls?` class="${cls}"`:''}>${v}</b><span>${l}</span></div>`;
const tglCard=(vn,cur,k,v,l,off)=>card(cur==k,`${vn}=${vn}=='${k}'?'${off||''}':'${k}';render()`,v,l);
const mAdd=(m,k)=>{const d=new Date(+m.slice(0,4),+m.slice(5,7)-1+k,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
/* Darbų mėnuo: nurodytas užfiksuojant; jei nenurodytas, pagal vėliausiai baigtą ataskaitos darbą */
function periodOf(iv){if(iv.period)return iv.period;const D=invOrders(iv.id).map(o=>(o.doneAt||o.date||'').slice(0,7)).filter(Boolean).sort();return D.length?D[D.length-1]:(iv.date||'').slice(0,7)}
const monthOpts=c=>{const L=[];for(let k=-4;k<=1;k++)L.push(mAdd(today().slice(0,7),k));if(c&&!L.includes(c))L.unshift(c);return L.map(m=>[m,mLabel(m)])};
function setPeriod(id,m){const i=inv(id);i.period=m;save();render();toast(`${i.no}: darbų mėnuo ${mLabel(m)}. Pagal jį skaičiuojamos darbuotojų plokštelės.`)}
function payRows(tid,m){const R=[];
 db.orders.filter(o=>o.techId==tid&&o.invoiceId).forEach(o=>{const iv=inv(o.invoiceId);if(!iv||periodOf(iv)!=m)return;o.items.filter(isPlate).forEach(i=>R.push({o,iv,i,bon:0}))});
 R.sort((a,b)=>(a.iv.date+a.o.num).localeCompare(b.iv.date+b.o.num,'lt'));
 return R}
/* Užsakymai, įtraukti į to mėnesio ataskaitas klinikoms, su plokštelių skaičiumi ir priedu */
function payOrders(tid,m,R){const O=db.orders.filter(o=>o.techId==tid&&o.invoiceId&&inv(o.invoiceId)&&periodOf(inv(o.invoiceId))==m)
 .sort((a,b)=>(cno(a)+' '+a.num).localeCompare(cno(b)+' '+b.num,'lt',{numeric:true}));
 return O.map(o=>({o,pl:o.items.filter(isPlate).reduce((s,i)=>s+i.qty,0),bon:R.filter(r=>r.o===o).reduce((s,r)=>s+r.bon,0)}))}
const worksTxt=o=>o.items.filter(i=>!i.base&&String(i.name).trim()).map(i=>(i.qty>1?i.qty+'× ':'')+i.name).join(', ');
function payTable(R,c,withBon){const P=payOrders(pt,pm,R),tot=P.reduce((s,x)=>s+total(x.o),0);
 return `<table class="rt"><tr><th>Klinika</th><th>Užsakymo nr.</th><th>Pacientas</th><th>Atlikti darbai</th><th class="r">Plokštelių</th><th class="r">Suma</th>${withBon?'<th class="r">Priedas</th>':''}</tr>${P.map(x=>`<tr><td class="w">${cnoH(x.o)}</td><td class="nw">${esc(x.o.num)}</td><td class="w">${esc(x.o.patient)}</td><td class="tx">${worksH(x.o)}</td><td class="r">${x.pl}</td><td class="r">${eur(total(x.o))}</td>${withBon?`<td class="r">${x.bon?eur(x.bon):''}</td>`:''}</tr>`).join('')}
 ${c.use?`<tr><td class="w" colspan="4">Pridėta iš plokštelių rezervo</td><td class="r">${c.use}</td><td></td>${withBon?`<td class="r">${c.resBonus?eur(c.resBonus):''}</td>`:''}</tr>`:''}
 <tr class="tot"><th colspan="4">Iš viso: ${P.length} užsakym${P.length==1?'as':'ai'}</th><th class="r">${c.tot}</th><th class="r">${eur(tot)}</th>${withBon?`<th class="r">${eur(c.bonus)}</th>`:''}</tr></table>
 <p class="note">Suma yra viso užsakymo (su individualiais šaukštais ir kitais darbais). Plokštelių vertė, nuo kurios skaičiuojamas priedas: ${eur(c.val)}.</p>`}
/* ---- Plokštelių rezervas ----
   Viršijus normą darbuotojas gali dalį (ar visas) viršytas plokšteles pasilikti rezerve, o ne gauti priedą iš karto.
   Vėliau rezervo plokšteles galima pridėti prie bet kurio mėnesio (užpildyti normą arba gauti priedą).
   Rezervo plokštelės saugo savo vertę (kainą), todėl priedas už jas skaičiuojamas taip pat, kaip būtų skaičiuotas tada.
   t.payRes = {open:[{m,n,v,note}] – rankomis įvestas pradinis likutis, dec:{'YYYY-MM':{use,keep}}} */
const resOf=t=>{t.payRes=t.payRes||{open:[],dec:{}};t.payRes.open=t.payRes.open||[];t.payRes.dec=t.payRes.dec||{};return t.payRes};
const avgPl=R=>{let n=0,v=0;R.forEach(r=>{n+=r.i.qty;v+=r.i.qty*r.i.price});if(n)return v/n;const P=db.prices.filter(p=>catOf(p.name)=='plate'&&+p.price>0);return P.length?P.reduce((a,p)=>a+ +p.price,0)/P.length:0};
/* Kiekvieno mėnesio skaičiavimas su rezervu; grąžina mėnesio rezultatą ir rezervo likutį po jo */
function payChain(t,upto){const S=resOf(t),q=+t.payQuota||0,pct=+t.payPct||0,lots=[];let out=null;
 const ms=[...new Set([...S.open.map(x=>x.m),...Object.keys(S.dec),upto])].filter(Boolean).sort();
 if(!ms.length)return null;
 for(let m=ms[0];m<=upto;m=mAdd(m,1)){
  const R=payRows(t.id,m),av=avgPl(R);
  S.open.filter(x=>x.m==m).forEach(x=>lots.push({m,n:+x.n||0,v:+x.v||0}));
  const before=lots.reduce((a,l)=>a+l.n,0),D=S.dec[m]||{};
  const use=Math.max(0,Math.min(+D.use||0,before));let need=use;const usedV=[];
  while(need>0&&lots.length){const l=lots[0],k=Math.min(need,l.n);for(let i=0;i<k;i++)usedV.push(l.v||av);l.n-=k;need-=k;if(!l.n)lots.shift()}
  /* Plokštelių sąrašas: pirma savo (pagal ataskaitas), po jų – iš rezervo */
  const own=[];R.forEach(r=>{r.bon=0;for(let k=0;k<r.i.qty;k++)own.push({r,v:r.i.price})});
  const all=own.concat(usedV.map(v=>({v,res:1}))),n=own.length,tot=all.length,overL=all.slice(q),over=overL.length;
  const keep=Math.max(0,Math.min(+D.keep||0,overL.filter(x=>!x.res).length));
  const ownOver=overL.filter(x=>!x.res),kept=ownOver.slice(ownOver.length-keep);
  if(keep)lots.push({m,n:keep,v:kept.reduce((a,x)=>a+x.v,0)/keep});
  let bonus=0;overL.forEach(x=>{if(kept.includes(x))return;const b=x.v*pct/100;bonus+=b;if(x.r)x.r.bon+=b});
  if(m==upto)out={n,q,use,keep,tot,over,paidOver:over-keep,bonus,resBonus:overL.filter(x=>x.res).reduce((a,x)=>a+x.v*pct/100,0),val:own.reduce((a,x)=>a+x.v,0),left:Math.max(0,q-tot),before,after:lots.reduce((a,l)=>a+l.n,0)}}
 return out}
function payCalc(t,R,m){if(m&&t.payRes&&(t.payRes.open.length||Object.keys(t.payRes.dec).length)){const c=payChain(t,m);if(c)return c}
 const q=+t.payQuota||0,pct=+t.payPct||0;let n=0,bonus=0,val=0;
 R.forEach(r=>{r.bon=0;for(let k=0;k<r.i.qty;k++){n++;if(n>q)r.bon+=r.i.price*pct/100}bonus+=r.bon;val+=r.i.qty*r.i.price});
 return{n,q,use:0,keep:0,tot:n,bonus,val,over:Math.max(0,n-q),paidOver:Math.max(0,n-q),resBonus:0,left:Math.max(0,q-n),before:0,after:0}}
function plResHtml(t,c){const D=resOf(t).dec[pm]||{};
 return `<div class="tc" style="margin:0 0 14px"><div class="th"><b>Plokštelių rezervas</b><span>Likutis prieš ${esc(mLabel(pm))}: <b>${c.before}</b> plokšt.</span><span class="sp"></span><span>Po šio mėnesio: <b>${c.after}</b> plokšt.</span></div>
 <div class="bar" style="margin:0"><label>Pridėti iš rezervo prie šio mėnesio <input type="number" min="0" max="${c.before}" step="1" value="${+D.use||0}" style="width:80px" onchange="resSet('use',this.value)"></label>
 <label>Viršytas plokšteles palikti rezerve <input type="number" min="0" step="1" value="${+D.keep||0}" style="width:80px" onchange="resSet('keep',this.value)"></label>
 <span class="sp"></span><button class="g" onclick="resOpen()">Pradinis likutis…</button></div>
 <p class="note" style="margin:8px 0 0">Normai skaičiuojama: savo ${c.n}${c.use?' + iš rezervo '+c.use:''} = <b>${c.tot}</b> iš ${c.q}. ${c.over?`Virš normos ${c.over}: priedas už ${c.paidOver}${c.keep?', '+c.keep+' paliekama rezerve':''}.`:''} Rezervo plokštelės saugo savo kainą, todėl priedas už jas skaičiuojamas pagal tą mėnesį, kada jos padarytos.</p></div>`}
function resSet(k,v){const t=db.techs.find(x=>x.id==pt);const S=resOf(t),D=S.dec[pm]=S.dec[pm]||{};D[k]=Math.max(0,Math.round(+v||0));if(!D.use&&!D.keep)delete S.dec[pm];save();render()}
function resOpen(){const t=db.techs.find(x=>x.id==pt),S=resOf(t),o=S.open[0]||{m:mAdd(pm,-1),n:0,v:''};
 form('Pradinis rezervo likutis: '+esc(t.name),[['m','Kurio mėnesio viršytos plokštelės','month'],['n','Plokštelių skaičius','number'],['v','Vienos plokštelės kaina, € (tuščia – vidutinė)','number'],['note','Pastaba']],{m:o.m,n:o.n,v:o.v||'',note:o.note||''},
  w=>{const n=Math.round(+w.n||0);S.open=n>0?[{m:w.m||mAdd(pm,-1),n,v:+w.v||0,note:w.note||''}]:[]})}
function payHtml(){const E=db.techs.filter(t=>+t.payQuota>0);
 if(!E.length)return `<h3 style="margin:0 0 8px">Darbuotojo atlyginimas</h3><p class="note">Skiltyje „Gamyba ir kalendorius“ prie darbuotojo spauskite „Keisti“ ir įrašykite fiksuotą algą, plokštelių normą ir priedo procentą.</p><hr style="border:0;border-top:1px solid var(--bd);margin:24px 0">`;
 if(!E.some(t=>t.id==pt))pt=E[0].id;const t=db.techs.find(x=>x.id==pt),R=payRows(pt,pm),c=payCalc(t,R,pm);
 const mine=db.orders.filter(o=>o.techId==pt&&!o.invoiceId),wip=mine.filter(o=>!done(o.status)).reduce((s,o)=>s+plQ(o),0),fin=mine.filter(o=>done(o.status)).reduce((s,o)=>s+plQ(o),0);
 const rows=R.map(r=>`<tr><td class="w">${cnoH(r.o)}</td><td class="nw">${esc(r.o.num)}</td><td class="w">${esc(r.o.patient)}</td><td class="tx">${esc(r.i.name)}</td><td class="r">${r.i.qty}</td><td class="r">${eur(r.i.qty*r.i.price)}</td><td class="r">${r.bon?eur(r.bon):''}</td></tr>`).join('');
 return `<h3 style="margin:0 0 8px">Darbuotojo atlyginimas pagal plokšteles</h3>
 <p class="note">Plokštelės skaičiuojamos, kai darbas jau įtrauktas į ataskaitą klinikai (skiltis „Išrašytos ir apmokėjimai“), pagal ataskaitos <b>darbų mėnesį</b>, ne pagal išrašymo datą: lapkričio ataskaita, išrašyta gruodžio 1 d., skaičiuojama lapkričiui. Į ataskaitas neįtraukti darbai persikelia į kitą mėnesį. Darbų mėnesį galima pakeisti skiltyje „Išrašytos ir apmokėjimai“, atidarius sąskaitą. Individualūs šaukštai, pataisos ir perbazavimai nesiskaičiuoja. VŽ + AŽ = 2 plokštelės.</p>
 <div class="bar"><select onchange="pt=this.value;render()">${E.map(x=>`<option value="${x.id}" ${x.id==pt?'selected':''}>${esc(x.name)}</option>`).join('')}</select>
 <label>Mėnuo <input type="month" value="${pm}" onchange="pm=this.value||pm;render()"></label><span class="sp"></span><button class="g" onclick="printPay()">Spausdinti ataskaitą</button></div>
 <div class="cards"><div><b>${c.n}${c.use?' + '+c.use:''}</b><span>Pagaminta plokštelių (${pm})${c.use?', + iš rezervo':''}</span></div><div><b>${c.q}</b><span>Norma už ${eur(t.payBase)} į rankas</span></div>
 <div><b class="${c.over?'':'mu'}">${c.over?'+'+c.over:'trūksta '+c.left}</b><span>${c.over?'Virš normos'+(c.keep?' ('+c.keep+' į rezervą)':''):'Iki normos'}</span></div><div><b>${eur(c.bonus)}</b><span>Priedas prieš mokesčius (${t.payPct} %)</span></div>
 <div><b>${wip}</b><span>Dabar gamina plokštelių</span></div><div><b>${fin}</b><span>Atlikta, dar neįtraukta į ataskaitą</span></div></div>
 ${plResHtml(t,c)}
 <div class="wrap">${payOrders(pt,pm,R).length?payTable(R,c,true):'<div class="empty">Šį mėnesį į ataskaitas klinikoms įtrauktų darbų nėra.</div>'}</div>
 <hr style="border:0;border-top:1px solid var(--bd);margin:24px 0">`}
function printPay(){const t=db.techs.find(x=>x.id==pt);if(!t)return;const R=payRows(pt,pm),c=payCalc(t,R,pm),[y,m]=pm.split('-');
 $('#inv').innerHTML=`<h2>${esc(t.name)}: plokštelių ataskaita</h2><p>${y} m. ${MG[+m-1]} mėn. darbai (pagal ataskaitų klinikoms darbų mėnesį)</p>${labHtml()}
 ${payTable(R,c,false)}
 <p>Norma: ${c.q} plokštelių už fiksuotą algą ${eur(t.payBase)} į rankas.<br>Pagaminta: ${c.n}.${c.use?` Pridėta iš rezervo: ${c.use} (iš viso ${c.tot}).`:''} ${c.over?`Virš normos: ${c.over}.${c.keep?` Palikta rezerve: ${c.keep}.`:''}<br><b>Priedas: ${eur(c.bonus)}</b> (${t.payPct} % nuo kainos, prieš mokesčius).`:`Iki normos trūksta: ${c.left}. Priedas: 0,00 €.`}${c.before||c.after?`<br>Plokštelių rezervas: prieš ${c.before}, po ${c.after}.`:''}</p>`;
 const ti=document.title;document.title=t.name+' plokšteles '+pm;const back=()=>{document.title=ti;window.removeEventListener('afterprint',back)};window.addEventListener('afterprint',back);window.print()}

/* ---- Mėnesio ataskaitos (atlikti darbai, nesvarbu ar jau išrašyta / apmokėta) ---- */
/* vRep – 13-gamyba.js */
function vRep0(){
 const L=monthList(rm),by={};
 L.forEach(o=>{const b=by[o.clientId]||(by[o.clientId]={n:0,s:0,u:0});b.n++;b.s+=total(o);if(!paid(o))b.u+=total(o)});
 return `<div class="bar"><label>Mėnuo (pagal atlikimo datą) <input type="month" value="${rm}" onchange="rm=this.value||rm;render()"></label><span class="sp"></span><button class="g" onclick="printTechMonth()">Spausdinti technikų ataskaitą</button><button class="g" onclick="printTechMonth(1)">Spausdinti meistro ataskaitą</button></div>
 ${(()=>{const cd=(f,v,l)=>tglCard('rf',rf,f,v,l);return `<div class="cards">${cd('all',L.length,'Atlikti užsakymai')}${cd('all',eur(sum(L)),'Atliktų darbų suma')}${cd('p',eur(sum(L.filter(paid))),'Iš jų apmokėta')}${cd('u',eur(sum(L.filter(o=>!paid(o)))),'Iš jų neapmokėta')}</div>`})()}
 ${rf?ordList(L.filter(o=>rf=='p'?paid(o):rf=='u'?!paid(o):true),esc(mLabel(rm))+' · '+(rf=='p'?'apmokėta':rf=='u'?'neapmokėta':'atlikti užsakymai'),"rf=''"):''}
 <h3 style="margin:0 0 8px">Technikų ataskaita</h3><div class="wrap">${techReport(L)}</div>
 <h3 style="margin:20px 0 8px">Mano (meistro) ataskaita: darbuotojų darbai</h3><div class="wrap">${masterReport(L)}</div>
 ${repClients(rm)}`;
}
/* Klientai: pasirinkto mėnesio darbai ir visi dar neišrašyti darbai (taip pat iš ankstesnių mėnesių), kad nereiktų vartyti mėnesių */
function repClients(m){const td=o=>(o.doneAt||'').slice(0,7),D=db.orders.filter(o=>done(o.status)),G={};
 const g=o=>{const k=o.clientId+'|'+(o.subK||'');return G[k]=G[k]||{o,cur:[],prev:[]}};
 D.filter(o=>td(o)==m).forEach(o=>g(o).cur.push(o));D.filter(o=>!o.invoiceId&&td(o)&&td(o)<m).forEach(o=>g(o).prev.push(o));
 const R=Object.values(G).map(x=>{const cu=x.cur.filter(o=>!o.invoiceId),pm={};x.prev.forEach(o=>{const k=td(o);pm[k]=(pm[k]||0)+total(o)});
  return {...x,cs:sum(x.cur),ci:sum(x.cur.filter(o=>o.invoiceId)),cu:sum(cu),ps:sum(x.prev),pm,todo:sum(cu)+sum(x.prev)}}).sort((a,b)=>b.todo-a.todo||b.cs-a.cs);
 const T=k=>R.reduce((s,x)=>s+x[k],0);
 const head=`<h3 style="margin:20px 0 4px">Klientai: ${esc(mLabel(m))} ir dar neišrašyti darbai</h3><p class="note">„Dar reikia išrašyti“ = šio mėnesio dar neįtraukti į ataskaitą darbai ir neišrašyti darbai iš ankstesnių mėnesių. Jie pateks į artimiausias ataskaitas klinikoms.</p>`;
 if(!R.length)return head+'<div class="wrap"><div class="empty">Šį mėnesį atliktų darbų ir neišrašytų darbų nėra.</div></div>';
 return head+`<div class="wrap"><table><tr><th>Klientas</th><th class="r">${esc(mLabel(m))}: atlikta</th><th class="r">Iš jų jau išrašyta</th><th class="r">Iš jų dar neišrašyta</th><th class="r">Neišrašyta iš ankstesnių mėn.</th><th class="r">Dar reikia išrašyti</th><th></th></tr>`
 +R.map(x=>`<tr><td class="w">${esc(cn(x.o.clientId)+subTxt(x.o.clientId,x.o.subK))}</td><td class="r nw">${x.cs?eur(x.cs)+` <small class="mu">(${x.cur.length} užs.)</small>`:'—'}</td><td class="r nw">${x.ci?eur(x.ci):'—'}</td><td class="r nw">${x.cu?eur(x.cu):'—'}</td>
 <td class="r">${x.ps?`<span class="nw">${eur(x.ps)}</span><br><small class="mu">${Object.keys(x.pm).sort().map(k=>esc(mLabel(k).replace(/^\d{4} m\. /,''))+': '+eur(x.pm[k])).join(', ')}</small>`:'—'}</td>
 <td class="r nw"><b class="${x.ps?'red':''}">${x.todo?eur(x.todo):'—'}</b></td><td class="r">${x.todo?`<button class="g" onclick="tab='bill';ic='${x.o.clientId}';isub='${x.o.subK||''}';im='';sel.clear();render()">Išrašyti</button>`:''}</td></tr>`).join('')
 +`<tr class="tot"><th>Iš viso</th><th class="r">${eur(T('cs'))}</th><th class="r">${eur(T('ci'))}</th><th class="r">${eur(T('cu'))}</th><th class="r">${eur(T('ps'))}</th><th class="r">${eur(T('todo'))}</th><th></th></tr></table></div>
 <p class="note" style="margin-top:6px">Raudona suma reiškia, kad yra neišrašytų darbų iš ankstesnių mėnesių.</p>`}
function printTechMonth(m){$('#inv').innerHTML=`<h2>${m?'Meistro ataskaita (darbuotojų darbai)':'Technikų ataskaita'}, ${rm}</h2>${labHtml()}${m?masterReport(monthList(rm)):techReport(monthList(rm))}`;window.print()}



/* Kainynas klinikoms: tvarkingas dokumentas su logotipu iš programos kainų */
function priceList(){const td=today(),gs=[...new Set(db.prices.map(p=>p.group||'Kita'))].sort((a,b)=>(GROUPS.indexOf(a)+1||99)-(GROUPS.indexOf(b)+1||99));
 const rows=g=>db.prices.filter(p=>(p.group||'Kita')==g).sort((a,b)=>String(a.name).localeCompare(String(b.name),'lt')).map(p=>`<tr><td>${esc(p.name)}</td><td class="r">${pLabel(p)}</td></tr>`).join('');
 repHtml=`<h3 style="margin:0">Dantų technikos darbų kainynas</h3><p>Galioja nuo ${esc(td)}. Kainos nurodytos eurais.</p>`
 +gs.map(g=>`<h4>${esc(g)}</h4><table class="rt"><tr><th>Paslauga</th><th class="r">Kaina</th></tr>${rows(g)}</table>`).join('')
 +((db.implants||[]).length?`<h4>Darbai ant implantų: Ti bazės kaina pagal sistemą</h4><table class="rt"><tr><th>Implantų sistema</th><th class="r">Ti bazė</th></tr>${db.implants.map(x=>`<tr><td>${esc(x.name)}</td><td class="r">${eur(x.price)}</td></tr>`).join('')}</table>`:'')
 +`<p>Individualūs darbai ir sudėtingi atvejai įvertinami atskirai. Dėl užsakymų ir terminų kreipkitės.</p>`+labHtml();
 repMeta={title:'Žavimeta kainynas '+td.slice(0,7),email:'',subj:'Žavimeta – dantų technikos darbų kainynas',txt:''};repDlg()}
