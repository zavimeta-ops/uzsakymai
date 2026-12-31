/* ---- Finansai: pajamos pagal dalis (1 etapas) ---- */
let fm=today().slice(0,7);
const MS=['Sau','Vas','Kov','Bal','Geg','Bir','Lie','Rgp','Rgs','Spa','Lap','Gru'];
const LIM=300000;
/* Dalis = savarankiskas technikas (meistras); darbuotoju darbai priskiriami meistro daliai */
const parts=()=>db.techs.filter(t=>mOf(t.id)==t.id).sort((a,b)=>a.name.localeCompare(b.name,'lt'));
const pName=k=>k?tn(k):'Nepaskirstyta technikams';
const pmK=i=>i.payMethod=='cash'?'cash':'bank';
/* Sąskaitos suma pagal dalis; Vitoldo dalis nuo kitų technikų darbų perkeliama jo daliai */
function invSplit(i){const m={},v=vitId();invOrders(i.id).forEach(o=>{const p=mOf(o.techId||''),f=vFee(o);m[p]=(m[p]||0)+total(o)-f;if(f)m[v]=(m[v]||0)+f});return m}
function partKeys(S){const P=parts().map(t=>t.id);S.forEach(s=>Object.keys(s).forEach(k=>{if(!P.includes(k))P.push(k)}));return P}
function waitHtml(){const U=db.invoices.filter(i=>!i.paid).map(i=>({i,s:invSplit(i)})).sort((a,b)=>(a.i.date||'')>(b.i.date||'')?1:-1);
 const N={},v=vitId();db.orders.filter(o=>!o.invoiceId&&done(o.status)).forEach(o=>{const k=mOf(o.techId||''),f=vFee(o);N[k]=(N[k]||0)+total(o)-f;if(f)N[v]=(N[v]||0)+f});
 const K=partKeys([...U.map(x=>x.s),N]),pd=(p,f)=>f.reduce((s,x)=>s+(x.s[p]||0),0);
 const rows=K.map(p=>{const a=pd(p,U),n=N[p]||0;return a||n?`<tr><td>${esc(pName(p))}</td><td class="r"><b>${eur(a)}</b></td><td class="r">${eur(n)}</td></tr>`:''}).join('');
 if(!rows)return '<div class="empty">Neapmokėtų sąskaitų ir neišrašytų darbų nėra.</div>';
 const ta=U.reduce((s,x)=>s+invTot(x.i),0),tn=Object.values(N).reduce((a,b)=>a+b,0),td=today(),age=d=>d?Math.round((new Date(td)-new Date(d))/864e5):'';
 return `<table><tr><th>Dalis</th><th class="r">Išrašyta, laukia apmokėjimo</th><th class="r">Atlikta, dar neišrašyta</th></tr>${rows}<tr class="tot"><th>Iš viso</th><th class="r">${eur(ta)}</th><th class="r">${eur(tn)}</th></tr></table>`
 +(U.length?`<details style="margin-top:8px"><summary>Neapmokėtos sąskaitos (${U.length})</summary><table><tr><th>Data</th><th>Dokumentas</th><th>Klientas</th>${K.map(p=>`<th class="r">${esc(pName(p))}</th>`).join('')}<th class="r">Iš viso</th><th class="r">Dienų</th><th></th></tr>`
 +U.map(x=>`<tr><td class="nw">${x.i.date||''}</td><td class="w">${invDoc(x.i)}</td><td class="w">${esc(cni(x.i))}</td>${K.map(p=>`<td class="r">${x.s[p]?eur(x.s[p]):''}</td>`).join('')}<td class="r"><b>${eur(invTot(x.i))}</b></td><td class="r">${age(x.i.date)}</td><td class="r"><button class="g" onclick="openInv('${x.i.id}')">Atidaryti</button></td></tr>`).join('')+'</table></details>':'')}
/* ---- Klientų sąskaitų susiejimas su banko įplaukomis ----
   1) pagal Rivilės numerį mokėjimo paskirtyje (LAB26/108), kai suma sutampa;
   2) pagal mokėtoją (kliento pavadinimas ar „Mokėtojo pavadinimas“) ir sumą: viena sąskaita, visos neapmokėtos arba vienintelis jų derinys.
   Neaiškūs atvejai neliečiami – jie rodomi skiltyje „Sąskaitos klinikoms“ susieti ranka. */
const rivKey=v=>{const r=String(v||'').toUpperCase().match(/LAB\s*(\d{2})\D{0,12}?(\d{1,4})/);return r?r[1]+'/'+(+r[2]):''};
const rivFmt=k=>{const [y,n]=k.split('/');return 'LAB'+y+'/'+String(n).padStart(3,'0')};
function rivKeys(t){/* sumos (4050,00) ir „Nr.“ / „serija“ nepainiojamos su numeriais */const s=String(t||'').toUpperCase().replace(/\d+[.,]\d{2}\b/g,' '),o=new Set();const re=/LAB\s*(\d{2})/g;let m;
 while(m=re.exec(s)){const y=m[1],tail=s.slice(m.index+m[0].length,m.index+m[0].length+40).replace(/\b(NR|SERIJA|SERIJOS)\b\.?/g,' ').split(/[A-ZĄČĘĖĮŠŲŪŽ]/)[0];(tail.match(/\d{1,4}/g)||[]).forEach(n=>{if(+n>0&&n.length<4)o.add(y+'/'+(+n))})}return o}
const bkTx=k=>(db.bank&&db.bank.tx||[]).find(t=>t.k==k);
const payKey=n=>nz(String(n||'')).replace(/\b(uab|ab|mb|vsi|uzdaroji akcine bendrove|viesoji istaiga|mazoji bendrija|individuali imone|se|lietuvos filialas)\b/g,' ').split(/[^a-z0-9]+/).filter(w=>w.length>2);
function payerOf(c,cp){const P=payKey(cp);if(!P.length)return false;const pre=(a,b)=>a.length>=4&&b.length>=4?(a.startsWith(b)||b.startsWith(a)):a==b;
 return [c.name,...String(c.payer||'').split(',')].map(payKey).filter(K=>K.length).some(K=>K.slice(0,2).every(k=>P.some(p=>pre(k,p))))}
const invTx=t=>t.a>0&&!t.noInv&&(()=>{const R=bkRule(t);return !R||R.cat=='Klinikų apmokėjimai'})();
/* Jau ranka pažymėta apmokėta sąskaita tik susiejama su įplauka (apmokėjimas neįskaitomas antrą kartą) */
function invPay(L,t,auto){L.forEach(i=>{if(i.paid&&!i.bk){i.bk=[t.k];return}i.paid=true;i.paidAt=t.d;i.payMethod='bank';i.bk=[t.k];if(auto)i.autoPaid=1;else delete i.autoPaid});
 logAct(auto?'Apmokėta automatiškai pagal banką':'Apmokėjimas susietas su banku',`${L.map(i=>(i.rivNo?i.rivNo+' ':'')+i.no).join('; ')}: ${eur(t.a)}, ${t.d}, ${t.cp}`)}
function invMatch(){if(!db.bank||!(db.bank.tx||[]).length)return 0;const used=new Set(db.invoices.flatMap(i=>i.bk||[]));let n=0;
 const U=()=>db.invoices.filter(i=>(!i.paid||(!i.bk&&i.payMethod!='cash'))&&!i.noAuto&&!isCashInv(i)&&invTot(i)>0);if(!U().length)return 0;
 const from=db.invoices.map(i=>i.period?i.period+'-01':i.date).filter(Boolean).sort()[0]||'';
 (db.bank.tx||[]).filter(t=>t.d>=from&&!used.has(t.k)&&invTx(t)).sort((a,b)=>a.d<b.d?-1:1).forEach(t=>{const L=U().filter(i=>(i.period?i.period+'-01':i.date||'')<=t.d||(i.date||'')<=t.d),eq=v=>Math.abs(v-t.a)<0.011,S=A=>A.reduce((a,i)=>a+invTot(i),0);
  let hit=null;const K=rivKeys(t.r);
  if(K.size){const A=L.filter(i=>K.has(rivKey(i.rivNo)));if(A.length&&eq(S(A)))hit=A}
  if(!hit){const C=L.filter(i=>payerOf(cl(i.clientId),t.cp));
   const one=C.filter(i=>eq(invTot(i)));if(one.length==1)hit=one;
   else if(!one.length&&C.length>1&&eq(S(C)))hit=C;
   else if(!one.length&&C.length>2&&C.length<=10){const W=[];for(let m=1;m<(1<<C.length);m++){const A=C.filter((_,j)=>m>>j&1);if(A.length>1&&eq(S(A)))W.push(A);if(W.length>1)break}if(W.length==1)hit=W[0]}}
  if(hit){n+=hit.filter(i=>!i.paid).length;invPay(hit,t,true);used.add(t.k)}});
 return n}
/* Įplaukos, kurių nepavyko susieti: rodomos „Finansuose“ */
/* Nesusietos įplaukos: tik nuo pirmos programoje išrašytos sąskaitos. Senos (iki Rivilės datos, pvz. ranka įvesta spalio sąskaita) laikotarpio nepratęsia,
   o mokėjimai už Rivilės sąskaitas, kurių programoje nėra (LAB numeris ≤ paskutinio Rivilėje), nerodomi. */
function unmTx(){const used=new Set(db.invoices.flatMap(i=>i.bk||[])),reg=db.invoices.filter(i=>!i.manual),
  from=(reg.length?reg:db.invoices).map(i=>i.period?i.period+'-01':i.date).filter(Boolean).sort()[0];if(!from)return [];
 const nums=new Set(db.invoices.map(i=>+(((i.rivNo||'')+' '+(i.no||'')).match(/LAB\d{2}\/(\d+)/)||[])[1]||0).filter(Boolean)),mx=Math.max(0,...nums),
  old=t=>{const m=String(t.r||'').match(/LAB\s*\d{2}\D{0,12}?(\d{1,3})\b/i);if(!m)return false;const n=+m[1];return n<mx&&!nums.has(n)};
 return (db.bank&&db.bank.tx||[]).filter(t=>t.d>=from&&!used.has(t.k)&&invTx(t)&&!old(t))}
function unmHtml(){const T=unmTx();if(!T.length)return '';
 return `<h3 style="margin:20px 0 8px">Banko įplaukos, nesusietos su sąskaita (${T.length})</h3><p class="note">Klientų mokėjimai, kurių programa negalėjo vienareikšmiškai priskirti sąskaitai (nėra Rivilės numerio arba suma nesutampa). Susiekite ranka arba pažymėkite, kad tai ne sąskaitos apmokėjimas.</p><div class="wrap"><table><tr><th>Data</th><th>Mokėtojas</th><th>Paskirtis</th><th class="r">Suma</th><th></th></tr>${T.map(t=>`<tr><td class="nw">${t.d}</td><td class="w">${esc(t.cp)}</td><td class="tx">${esc(t.r||'')}</td><td class="r nw"><b>${eur(t.a)}</b></td><td class="act"><button class="g" onclick="txLink('${esc(t.k)}')">Susieti</button><button class="g" onclick="txSkip('${esc(t.k)}')">Ne sąskaita</button></td></tr>`).join('')}</table></div>`}
function txSkip(k){const t=bkTx(k);if(!t)return;ask(`${t.d} ${t.cp}, ${eur(t.a)}\n\nPažymėti, kad tai ne klientų sąskaitos apmokėjimas? Ji nebebus rodoma šiame sąraše.`,()=>{t.noInv=1;logAct('Įplauka pažymėta kaip ne sąskaitos apmokėjimas',`${t.d} ${t.cp}, ${eur(t.a)}`);save();render()},'Pažymėti')}
function txLink(k){const t=bkTx(k);if(!t)return;if(db.invoices.some(i=>(i.bk||[]).includes(k)))return alert('Ši įplauka jau susieta su sąskaita.');const d=$('#dlg'),U=db.invoices.filter(i=>(!i.paid||(!i.bk&&i.payMethod!='cash'))&&invTot(i)>0).sort((a,b)=>(payerOf(cl(b.clientId),t.cp)-payerOf(cl(a.clientId),t.cp))||((a.date||'')<(b.date||'')?-1:1));
 if(!U.length)return alert('Neapmokėtų sąskaitų nėra.');
 d.innerHTML=`<h3>Susieti įplauką su sąskaita</h3><p class="note" style="margin-top:-6px">${t.d} · ${esc(t.cp)} · <b>${eur(t.a)}</b><br>${esc(t.r||'')}</p>
 <div style="max-height:50vh;overflow:auto">${U.map(i=>`<label class="ck" style="display:flex;gap:8px;margin:4px 0;font-size:14px;color:var(--tx)"><input type="checkbox" style="width:auto;margin:3px 0 0" data-i="${i.id}"><span>${i.rivNo?'<b>'+esc(i.rivNo)+'</b> · ':''}${esc(i.no)} · ${esc(cni(i))} · <b>${eur(invTot(i))}</b> <small class="mu">${i.date||''}${i.paid?' · jau pažymėta apmokėta '+esc(i.paidAt||'')+' – bus tik susieta':''}</small></span></label>`).join('')}</div>
 <p id="tl_s" class="note" style="margin:8px 0 0"></p><label style="display:flex;gap:8px;align-items:center;font-weight:400;margin-top:8px"><input type="checkbox" id="tl_al" style="width:auto;margin:0" checked> Įsiminti mokėtoją „${esc(t.cp)}“ šiam klientui (kitą kartą bus susieta automatiškai)</label>
 <div class="bt"><button class="g" onclick="$('#dlg').close()">Atšaukti</button><button id="tl_ok" disabled>Pažymėti apmokėtomis</button></div>`;
 const pick=()=>[...d.querySelectorAll('[data-i]')].filter(e=>e.checked).map(e=>inv(e.dataset.i));
 const upd=()=>{const P=pick(),s=P.reduce((a,i)=>a+invTot(i),0),df=Math.round((t.a-s)*100)/100;$('#tl_s').innerHTML=P.length?`Pažymėta ${eur(s)}${df?` · <span class="red">skirtumas ${eur(df)}</span>`:' · suma sutampa'}`:'';$('#tl_ok').disabled=!P.length};
 d.querySelectorAll('[data-i]').forEach(e=>e.onchange=upd);
 $('#tl_ok').onclick=()=>{const P=pick(),s=P.reduce((a,i)=>a+invTot(i),0),go=()=>{invPay(P,t,false);
   if($('#tl_al').checked){[...new Set(P.map(i=>i.clientId))].forEach(cid=>{const c=cl(cid);if(c.id&&!payerOf(c,t.cp))c.payer=[c.payer,t.cp].filter(Boolean).join(', ')})}
   save();d.close();render();toast('Pažymėta apmokėta: '+P.length+' sąsk.')};
  Math.abs(s-t.a)>0.01?ask(`Įplauka ${eur(t.a)}, pažymėtos sąskaitos ${eur(s)}. Sumos nesutampa.\n\nVis tiek pažymėti apmokėtomis?`,go,'Pažymėti'):go()};
 d.onclose=null;d.showModal()}
function setRiv(id,v){const i=inv(id);if(!i)return;const k=rivKey(v);if(String(v).trim()&&!k){alert('Rivilės numerį rašykite taip: LAB26/108.');return openInv(id)}
 if(k&&db.invoices.some(x=>x.id!=id&&rivKey(x.rivNo)==k)){alert('Sąskaita su Rivilės Nr. '+rivFmt(k)+' jau yra.');return openInv(id)}
 i.rivNo=k?rivFmt(k):'';const n=invMatch();save();if(n){openInv(id);toast(n+' sąsk. pažymėta apmokėta pagal banko išrašą.')}else toast(i.rivNo?'Išsaugota: '+i.rivNo:'Rivilės Nr. ištrintas.')}

/* ---- Patikra: duomenų neatitikimai vienoje vietoje. Kiekvieną galima sutvarkyti mygtuku arba pažymėti „Patikrinta“ (tada nebeskaičiuojamas) ---- */
let chkShowOk=false;
function chkList(){const P=[],r2=rnd,nm=n=>esc(String(n||'').replace(/["„“]/g,'')),AP=db.ap||[],add=(g,k,t,act,info)=>P.push({g,k:String(k).replace(/[^a-z0-9:|,._-]/gi,'_'),t,act:act||'',info:!!info});BKSAL=null;
 const btn=(l,f)=>`<button class="g" onclick="${f}">${l}</button>`;
 /* Tiekėjų sąskaitos */
 const seen={};AP.filter(a=>!a.open).forEach(a=>{const k=supKey(a)+'|'+nz(String(a.no||'').replace(/\s+/g,''));(seen[k]=seen[k]||[]).push(a)});
 Object.entries(seen).filter(([k,L])=>L.length>1).forEach(([k,L])=>add('Tiekėjų sąskaitos','apdup:'+k,`<b>Ta pati sąskaita įvesta ${L.length} kartus:</b> ${nm(L[0].sup)} ${esc(L[0].no)} (${L.map(a=>eur(a.total)).join(', ')}). Ištrinkite perteklinę.`,L.map(a=>btn('Atidaryti '+eur(a.total),`apEdit('${a.id}')`)).join(' ')));
 AP.forEach(a=>{if(a.sp=='man'&&a.split&&Object.keys(a.split).length){const t=Object.values(a.split).reduce((x,y)=>x+(+y||0),0);if(Math.abs(t-(+a.total||0))>0.02&&Math.abs(t-(+a.net||0))>0.02)add('Tiekėjų sąskaitos','apsplit:'+a.id,`<b>Paskirstyta ne visa suma:</b> ${nm(a.sup)} ${esc(a.no)} – sąskaita ${eur(a.total)}, paskirstyta ${eur(t)}.`,btn('Taisyti',`apEdit('${a.id}')`))}
  if(!a.open&&!a.paid&&a.sp=='man'&&!Object.keys(a.split||{}).length)add('Tiekėjų sąskaitos','apns:'+a.id,`<b>Nepaskirstyta dalims:</b> ${nm(a.sup)} ${esc(a.no)}, ${eur(a.total)}.`,btn('Paskirstyti',`apEdit('${a.id}')`))});
 const I=apInd();AP.filter(a=>a.open&&!a.paid).forEach(o=>{const L=AP.filter(a=>!a.open&&sameSup(a,o)&&(a.date||'')<=o.date);
  if(o.noDebt){add('Tiekėjų sąskaitos','apnd:'+o.id,`Ne skola: ${nm(o.sup)} ${eur(o.total)} – ${esc(o.noDebt)}. Į „Sumokėjus visas skolas“ neįtraukiama; Rivilėje turi sutvarkyti buhalterė.`,'',1);return}
  if(o.inst){add('Tiekėjų sąskaitos','apinst:'+o.id,`Išsimokėjimas: ${nm(o.sup)} ${eur(o.total)} – ${esc(o.inst.who||'')}${o.inst.note?', '+esc(o.inst.note):''}. Mokama kas mėnesį su įprasta sąskaita, todėl į „Sumokėjus visas skolas“ ② visa suma neįtraukiama.`,btn('Keisti',`apInst('${o.id}')`),1);return}
  if(!L.length){if(!apOpenOk(o,I))add('Tiekėjų sąskaitos','apmiss:'+o.id,`<b>Rivilės skola be sąskaitų:</b> ${nm(o.sup)} ${eur(o.total)} (likutis ${esc(o.date)}). Suveskite to tiekėjo neapmokėtas sąskaitas arba paskirstykite šią eilutę – kitaip jos nėra „Sumokėjus visas skolas“ stulpelyje ②.`,btn('Paskirstyti eilutę',`apEdit('${o.id}')`)+' '+btn('Tai išsimokėjimas',`apInst('${o.id}')`));return}
  const t=r2(L.filter(a=>!a.paid||(a.paidAt||'')>o.date).reduce((x,a)=>x+(+a.total||0),0));if(Math.abs(t-o.total)<=0.02)return;
  const k=apKey(o.sup),from=dstr(new Date(new Date(o.date+'T12:00:00').getTime()-30*864e5)),B=(db.bank.tx||[]).filter(x=>x.a<0&&x.d>=from&&x.d<=o.date&&k&&nz(x.cp).includes(k)),bs=r2(B.reduce((x,y)=>x-y.a,0)),late=r2(L.filter(a=>(a.date||'')>shiftD(o.date,10)).reduce((x,a)=>x+(+a.total||0),0));
  /* Ar skirtumas paaiškinamas Rivilės atsilikimu: Rivilė dar neįskaitė paskutinių mokėjimų ir dar neturi naujausių sąskaitų (vienintelis toks derinys) */
  const X=r2(bs-(o.total-t)),C=L.filter(a=>(!a.paid||(a.paidAt||'')>o.date)&&(a.date||'')>=dstr(new Date(new Date(o.date+'T12:00:00').getTime()-45*864e5))).slice(0,14);let W=null;
  if(B.length&&X>=-0.02){if(Math.abs(X)<=0.02)W=[];else{
   /* pirmiausia: ar skirtumą sudaro naujausios sąskaitos (jų Rivilė dažniausiai dar neturi) */
   const N=C.slice().sort((x,y)=>(y.date||'').localeCompare(x.date||''));let acc=0;for(let k=0;k<N.length;k++){acc+=+N[k].total||0;if(Math.abs(acc-X)<=0.02){W=N.slice(0,k+1);break}if(acc>X+0.02)break}
   if(!W){const S=[];for(let m=1;m<(1<<C.length)&&S.length<2;m++){const Q=C.filter((_,j)=>m>>j&1);if(Math.abs(Q.reduce((x,a)=>x+(+a.total||0),0)-X)<=0.02)S.push(Q)}if(S.length==1)W=S[0]}}}
  if(W){add('Tiekėjų sąskaitos','aplik:'+o.id,`${nm(o.sup)}: skirtumas su Rivile ${eur(r2(o.total-t))} paaiškintas – Rivilė ${esc(o.date)} dar neįskaitė mokėjimo ${B.map(x=>esc(x.d.slice(5))+' '+eur(-x.a)).join(', ')}${W.length?` ir dar neturėjo sąskaitų ${W.map(a=>esc(a.no)+' ('+eur(a.total)+')').join(', ')}`:''}. Jūsų suvesti duomenys teisingi.`,'',1);return}
  add('Tiekėjų sąskaitos','aplik:'+o.id,`<b>${nm(o.sup)}:</b> Rivilėje skola ${eur(o.total)} (${esc(o.date)}), suvesta neapmokėtų sąskaitų ${eur(t)}, skirtumas <b>${eur(r2(o.total-t))}</b>.${B.length?` Per 30 d. iki ${esc(o.date)} bankas sumokėjo ${eur(bs)} (${B.map(x=>esc(x.d.slice(5))+' '+eur(-x.a)).join(', ')}).`:''} Patikrinkite, ar suvestos visos to tiekėjo sąskaitos ir ar apmokėtos pažymėtos apmokėtomis; jei viskas gerai – „Patikrinta“.`)});
 const od=AP.filter(a=>!a.paid&&!a.open&&a.due&&a.due<today());if(od.length)add('Tiekėjų sąskaitos','apod',`Pradelstos tiekėjų sąskaitos: ${od.length} vnt., ${eur(od.reduce((x,a)=>x+(+a.total||0),0))}. Įkėlus naują banko išrašą apmokėtos pasižymės pačios.`,btn('Žiūrėti',"tab='ap';render()"),1);
 /* Bankas */
 const bt={};(db.bank.tx||[]).forEach(t=>{const k=t.d+'|'+t.a+'|'+t.cp+'|'+t.r;(bt[k]=bt[k]||[]).push(t)});
 Object.values(bt).filter(L=>L.length>1).forEach(L=>add('Bankas','bkdup:'+L.map(t=>t.k).sort().join(','),`<b>Du vienodi mokėjimai tą pačią dieną:</b> ${esc(L[0].d)} ${esc(L[0].cp)} ${eur(L[0].a)} ×${L.length}. Jei tai tikri atskiri mokėjimai, pažymėkite „Patikrinta“.`));
 (db.bank.tx||[]).filter(t=>t.d>=balStart+'-01').forEach(t=>{if(!bkRule(t))add('Bankas','bknr:'+t.k,`<b>Be kategorijos:</b> ${esc(t.d)} ${esc(t.cp)} ${eur(t.a)} <small class="mu">${esc(t.r||'')}</small>`,btn('Priskirti',`bkEdit('${esc(t.k)}')`));else if(bkUn(t))add('Bankas','bkun:'+t.k,`<b>Nepaskirstyta dalims:</b> ${esc(t.d)} ${esc(t.cp)} ${eur(t.a)} <small class="mu">${esc(t.r||'')}</small>`,btn('Paskirstyti',`bkEdit('${esc(t.k)}')`))});
 /* Klientų sąskaitos */
 db.invoices.forEach(i=>{if(i.manual)return;const O=invOrders(i.id).map(o=>(o.doneAt||'').slice(0,7)).filter(Boolean).sort();if(!O.length)return;const last=O[O.length-1],pm=periodOf(i);
  if(pm>last)add('Klientų sąskaitos','invper:'+i.id+pm,`<b>Darbų mėnuo vėlesnis nei patys darbai:</b> ${esc(i.no)} – nurodyta ${esc(mLabel(pm))}, bet paskutinis darbas atliktas ${esc(mLabel(last))}. Dėl to ${esc(mLabel(last))} planas ir technikų plokštelės rodo ${eur(invTot(i))} per mažai.`,btn('Pataisyti mėnesį',`openInv('${i.id}')`))});
 db.invoices.forEach(i=>{if(!i.manual&&!invOrders(i.id).length)add('Klientų sąskaitos','inv0:'+i.id,`<b>Sąskaita be darbų:</b> ${esc(i.no)} (${esc(i.date)}).`,btn('Atidaryti',`openInv('${i.id}')`));
  const u=unalloc(i);if(u>0.004)add('Klientų sąskaitos','invun:'+i.id,`<b>Suma nepaskirstyta technikams:</b> ${esc(i.no)} – ${eur(u)}.`,btn('Atidaryti',`openInv('${i.id}')`));
  if(i.paid&&i.payMethod=='cash'&&!i.cashSplit)add('Klientų sąskaitos','invcs:'+i.id,`<b>Grynųjų paskirstymas neįvestas:</b> ${esc(i.no)}, ${eur(invTot(i))}.`,btn('Paskirstyti',`cashSplit('${i.id}')`));
  if(i.paid&&!i.paidAt)add('Klientų sąskaitos','invpd:'+i.id,`<b>Apmokėta, bet be datos:</b> ${esc(i.no)}.`,btn('Įrašyti datą',`editPay('${i.id}')`));
  if(!i.paid&&!i.rivNo&&!isCashInv(i))add('Klientų sąskaitos','invrv:'+i.id,`<b>Nėra Rivilės Nr.:</b> ${esc(i.no)}, ${eur(invTot(i))}. Įrašius, apmokėjimas susies automatiškai.`,btn('Įrašyti',`openInv('${i.id}')`),1)});
 {const G=expSug();if(G.length){const f=G.filter(x=>x.full).length;add('Išlaidos','oldsug:'+G.length,`<b>${G.length} senų mokėjimų (iki ${SUG_TO}, ${eur(G.reduce((a,x)=>a+x.v,0))}) be rūšies arba nepriskirti dalininkui.</b> Programa paruošė pasiūlymus ${f} iš jų – peržiūrėkite ir patvirtinkite. Kol nesutvarkyta, metų išlaidų ataskaita netiksli.`,btn('Peržiūrėti',"tab='exp';exFix=true;exSel=null;render()"))}}
 const U=unmTx();if(U.length)add('Klientų sąskaitos','unm',`<b>${U.length} banko įplaukos nesusietos su sąskaita</b> (${eur(U.reduce((a,t)=>a+t.a,0))}) – kol nesusietos, šios pajamos nepriskirtos dalims.`,btn('Susieti',"tab='arch';render()"));
 /* Užsakymai */
 const ids=new Set(db.invoices.map(i=>i.id));db.orders.filter(o=>o.invoiceId&&!ids.has(o.invoiceId)).forEach(o=>add('Užsakymai','oinv:'+o.id,`<b>Rodo į ištrintą sąskaitą:</b> ${esc(o.num)} ${esc(o.patient)}.`,btn('Atidaryti',`showOrder('${o.id}')`)));
 const on={};db.orders.forEach(o=>{const k=o.clientId+'|'+o.num;(on[k]=on[k]||[]).push(o)});Object.entries(on).filter(([k,L])=>L.length>1).forEach(([k,L])=>add('Užsakymai','onum:'+k,`<b>Pasikartojantis numeris:</b> ${esc(L[0].num)} – ${esc(cn(L[0].clientId))} ×${L.length} (${L.map(o=>esc(o.patient)).join(', ')}).`));
 db.orders.filter(o=>!o.invoiceId&&o.items.some(i=>!i.base&&String(i.name).trim()&&!(+i.price>0))).forEach(o=>add('Užsakymai','oprc:'+o.id,`<b>Darbas be kainos:</b> ${esc(o.num)} ${esc(cno(o))} – ${esc(o.items.filter(i=>!i.base&&!(+i.price>0)).map(i=>i.name).join(', '))}.`,btn('Atidaryti',`showOrder('${o.id}')`)));
 const old=db.orders.filter(o=>!o.invoiceId&&done(o.status)&&(o.doneAt||'')<mAdd(today().slice(0,7),-1)+'-01');if(old.length)add('Užsakymai','oold',`Atlikta, bet seniau nei praėjusį mėnesį ir dar neįtraukta į sąskaitą: ${old.length} užs., ${eur(sum(old))}.`,btn('Žiūrėti',"tab='arch';acard='n';render()"),1);
 /* Balansas */
 {const m=today().slice(0,7),r=balCalc(m);if(Math.abs(r.un)>0.004)add('Balansas','bun:'+m,`<b>${esc(m)} balanse nepaskirstyta suma:</b> ${eur(r.un)} – Banko skiltyje priskirkite operacijas dalims.`,btn('Bankas',"tab='bank';render()"))}
 /* Debesies pagrindinio dokumento dydis: Firestore riba – 1 MB. Perspėjama iš anksto, kad būtų laiko suskaidyti (pvz. tiekėjų sąskaitas į atskirą rinkinį) */
 try{const m={...db};delete m.orders;delete m.invoices;m.bank={...(db.bank||{})};delete m.bank.tx;const kb=Math.round(new Blob([JSON.stringify({j:JSON.stringify(m)})]).size/1024);
  if(kb>600)add('Programa','metasize:'+(kb>800?2:1),`Pagrindinis debesies įrašas užima ${kb} KB iš 1024 KB galimų. ${kb>800?'<b class="red">Skubiai</b> praneškite Claude':'Praneškite Claude'} – reikia perkelti dalį duomenų (pvz. tiekėjų sąskaitas) į atskirus įrašus, kitaip pakeitimai nustos saugotis.`)}catch(e){}
 const OK=db.chkOk||{};P.forEach(x=>x.ok=!!OK[x.k]);return P}
function apInst(id){const a=(db.ap||[]).find(x=>x.id==id);if(!a)return;const I=a.inst||{};
 form('Išsimokėjimas: '+esc(String(a.sup).replace(/["„“]/g,''))+', '+eur(a.total),[['on','Ar tai išsimokėjimas, mokamas dalimis kas mėnesį su įprasta sąskaita?','sel',[['1','Taip – visos sumos į „Sumokėjus visas skolas“ ② neįtraukti'],['','Ne – tai įprasta skola']]],['who','Kieno','sel',BAL_P.map(n=>[n,n])],['note','Pastaba (pvz. iPhone 17 Pro ir Apple Watch, numeris …333)']],{on:a.inst?'1':'1',who:I.who||'Matas',note:I.note||''},w=>{
  if(w.on){a.inst={who:w.who,note:String(w.note||'').trim()};logAct('Tiekėjo skola pažymėta kaip išsimokėjimas',`${a.sup}: ${eur(a.total)}, ${w.who}${a.inst.note?', '+a.inst.note:''}`)}else{delete a.inst;logAct('Nuimtas išsimokėjimo požymis',`${a.sup}: ${eur(a.total)}`)}})}
const chkCount=()=>chkList().filter(x=>!x.ok&&!x.info).length;
function chkOk(k,on){db.chkOk=db.chkOk||{};if(on)db.chkOk[k]=today();else delete db.chkOk[k];logAct(on?'Patikra: pažymėta patikrinta':'Patikra: grąžinta',k);save();render()}
var chkInfo=false;
function vChk(){const P=chkList(),L=P.filter(x=>chkShowOk||!x.ok),G=[...new Set(L.map(x=>x.g))],n=P.filter(x=>!x.ok&&!x.info).length,nok=P.filter(x=>x.ok).length;
 return `<div class="cards"><div><b class="${n?'red':''}">${n}</b><span>Reikia sutvarkyti arba patikrinti</span></div><div><b>${P.filter(x=>x.info&&!x.ok).length}</b><span>Informacija</span></div><div class="clk ${chkShowOk?'on':''}" onclick="chkShowOk=!chkShowOk;render()"><b>${nok}</b><span>Pažymėta „Patikrinta“ ${chkShowOk?'(rodoma)':'(spauskite, kad rodytų)'}</span></div></div>
 <p class="note">Programa pati randa neatitikimus: dubliuotas ar nepaskirstytas sąskaitas, nesusietus mokėjimus, skirtumus su Rivile. Sutvarkykite mygtuku šalia, o jei viskas gerai – spauskite „Patikrinta“, ir eilutė nebesiskaičiuos.</p>
 ${(()=>{const row=x=>`<tr class="${x.ok?'mu':''}"><td style="white-space:normal">${x.t}</td><td class="act" style="white-space:nowrap;text-align:right">${x.act} ${x.ok?`<button class="g" onclick="chkOk('${esc(x.k)}',false)">Grąžinti</button>`:x.info?'':`<button class="g" onclick="chkOk('${esc(x.k)}',true)">Patikrinta</button>`}</td></tr>`,
  part=(Q)=>[...new Set(Q.map(x=>x.g))].map(g=>`<h4 style="margin:14px 0 6px">${esc(g)}</h4><div class="wrap"><table>${Q.filter(x=>x.g==g).map(row).join('')}</table></div>`).join(''),
  T=L.filter(x=>!x.info&&!x.ok),I=L.filter(x=>x.info&&!x.ok),K=L.filter(x=>x.ok);
  return `<h3 style="margin:18px 0 0">Reikia sutvarkyti</h3>${T.length?part(T):'<p class="note" style="margin:8px 0">✓ Neatitikimų nerasta.</p>'}${I.length?`<details style="margin-top:18px" ${chkInfo?'open':''} ontoggle="chkInfo=this.open"><summary>Informacija – nieko daryti nereikia (${I.length})</summary>${part(I)}</details>`:''}${K.length?`<h3 style="margin:18px 0 0">Pažymėta „Patikrinta“</h3>${part(K)}`:''}`})()}`}
function vInc(){return vFin('inc')}
function vFin(only){only=only||'part';
 const y=fm.slice(0,4),Y=db.invoices.filter(i=>i.paid&&(i.paidAt||'').slice(0,4)==y).map(i=>({i,s:invSplit(i),m:i.paidAt.slice(0,7),k:pmK(i)}));
 const K=partKeys(Y.map(x=>x.s)),inM=Y.filter(x=>x.m==fm).sort((a,b)=>a.i.paidAt>b.i.paidAt?1:-1);
 const cell=(p,f)=>Y.filter(f).reduce((s,x)=>s+(x.s[p]||0),0);
 const tot=f=>Y.filter(f).reduce((s,x)=>s+invTot(x.i),0);
 /* Menesio lentele pagal dalis */
 const rows=K.map(p=>{const b=cell(p,x=>x.m==fm&&x.k=='bank'),c=cell(p,x=>x.m==fm&&x.k=='cash');return b||c?`<tr><td>${esc(pName(p))}</td><td class="r">${eur(b)}</td><td class="r">${eur(c)}</td><td class="r"><b>${eur(b+c)}</b></td></tr>`:''}).join('');
 const tb=tot(x=>x.m==fm&&x.k=='bank'),tc=tot(x=>x.m==fm&&x.k=='cash');
 const mTbl=inM.length?`<table><tr><th>Dalininkas</th><th class="r">Pavedimu</th><th class="r">Grynaisiais</th><th class="r">Iš viso</th></tr>${rows}<tr class="tot"><th>Iš viso</th><th class="r">${eur(tb)}</th><th class="r">${eur(tc)}</th><th class="r">${eur(tb+tc)}</th></tr></table>`:'<div class="empty">Šį mėnesį apmokėtų sąskaitų nėra. Skiltyje „Išrašytos ir apmokėjimai“ pažymėkite jas kaip apmokėtas ir nurodykite apmokėjimo datą.</div>';
 /* Metu lentele pagal menesius */
 const M=MS.map((_,n)=>y+'-'+String(n+1).padStart(2,'0'));
 const mat=(k,t)=>{const L=Y.filter(x=>x.k==k);if(!L.length)return '';const KK=K.filter(p=>L.some(x=>x.s[p]));
  return `<h3 style="margin:20px 0 8px">${t}, ${y} m.</h3><div class="wrap"><table><tr><th>Dalis</th>${MS.map(m=>`<th class="r">${m}</th>`).join('')}<th class="r">Iš viso</th></tr>`
  +KK.map(p=>`<tr><td>${esc(pName(p))}</td>${M.map(m=>{const v=cell(p,x=>x.k==k&&x.m==m);return `<td class="r">${v?eur(v):''}</td>`}).join('')}<th class="r">${eur(cell(p,x=>x.k==k))}</th></tr>`).join('')
  +`<tr><th>Iš viso</th>${M.map(m=>{const v=tot(x=>x.k==k&&x.m==m);return `<th class="r">${v?eur(v):''}</th>`}).join('')}<th class="r">${eur(tot(x=>x.k==k))}</th></tr></table></div>`};
 /* 300 000 EUR riba: buhalterės patvirtinta suma, programoje išrašyta po jos ir planas iki metų pabaigos */
 const lim=limHtml(y);
 /* Menesio saskaitu sarasas */
 const list=inM.length?`<table><tr><th>Apmokėta</th><th>Dokumentas</th><th>Klientas</th><th>Būdas</th>${K.map(p=>`<th class="r">${esc(pName(p))}</th>`).join('')}<th class="r">Iš viso</th><th></th></tr>`
  +inM.map(x=>`<tr><td class="nw">${x.i.paidAt}</td><td class="w">${invDoc(x.i)}</td><td class="w">${esc(cni(x.i))}</td><td>${x.k=='cash'?'Grynaisiais':'Pavedimu'}</td>${K.map(p=>`<td class="r">${x.s[p]?eur(x.s[p]):''}</td>`).join('')}<td class="r"><b>${eur(invTot(x.i))}</b></td><td class="r"><button class="g" onclick="openInv('${x.i.id}')">Atidaryti</button></td></tr>`).join('')+'</table>':'';
 if(only=='part')return `<div class="bar"><label>Mėnuo <input type="month" value="${fm}" onchange="fm=this.value||fm;render()"></label><span class="sp"></span><button class="g" onclick="zanDlg()" title="Vienas Excel failas: sąskaitos, mokėjimai, bankas ir likučiai palyginimui su Rivile">Mėnesio paketas Žanetai</button></div>
 <p class="note">Skaičiuojama Žanetos metodu: pinigai priskiriami dalininkui pagal apmokėjimo datą. Rimos ir Klaudijaus darbai įskaičiuojami Mato daliai. Išlaidos atimamos tik tada, kai sumokamos.</p>
 ${balHtml(fm)}${plannedHtml(fm)}${schedHtml()}${payoutHtml(y)}${cashMonthHtml()}${divHtml()}`;
 return `<div class="bar"><label>Mėnuo (pagal apmokėjimo datą) <input type="month" value="${fm}" onchange="fm=this.value||fm;render()"></label><span class="sp"></span><button class="g" onclick="manualInv()">Įvesti sąskaitą be darbų</button><button class="g" ${inM.length?'':'disabled'} onclick="finCsv()">Eksportuoti mėnesį (CSV)</button></div>
 <p class="note">Pajamos priskiriamos dalims pagal apmokėjimo datą, kaip skaičiuoja Žaneta. Darbuotojų (pvz., Rimos, Klaudijaus) darbai įskaičiuojami jų meistro daliai. Sąskaitose su Vitoldo dalimi (pvz. Imagyta) jo dalis nuo kitų technikų darbų priskiriama Vitoldui.</p>
 ${lim}
 <h3 style="margin:20px 0 8px">Gauta pinigų, ${esc(mLabel(fm))}</h3><div class="wrap">${mTbl}</div><p class="cap">Klinikų apmokėtos sąskaitos pagal apmokėjimo datą. Šaltinis: skiltis „Sąskaitos klinikoms“ (apmokėjimas susietas su banko išrašu arba pažymėtas grynaisiais).</p>
 ${(()=>{const U=unmTx();return U.length?`<p class="note red" style="margin:12px 0 0"><b>${U.length} banko įplaukos (${eur(U.reduce((a,t)=>a+t.a,0))}) dar nesusietos su sąskaita</b> – kol nesusietos, jos nepriskirtos dalininkams. <a href="#" onclick="tab='arch';render();return false">Susieti skiltyje „Sąskaitos klinikoms“ →</a></p>`:''})()}
 <h3 style="margin:20px 0 8px">Klinikos dar skolingos (šiandien)</h3><div class="wrap">${waitHtml()}</div><p class="cap">Išrašytos, bet dar neapmokėtos sąskaitos ir atlikti, dar neišrašyti darbai, padalinti dalininkams.</p>
 ${list?`<h3 style="margin:20px 0 8px">Apmokėtos klinikų sąskaitos, ${esc(mLabel(fm))}</h3><div class="wrap">${list}</div>`:''}
 ${mat('bank','Gauta pavedimais')}${mat('cash','Gauta grynaisiais')}`;
}
/* ---- Dalių balansas (Žanetos pagrindinė lentelė) ----
   Balansas = likutis pradžiai + subsidijos/įnešimai + pajamos (pavedimu apmokėtos sąskaitos, pagal apmokėjimo datą)
              − išlaidos − medžiagos − bendros („Visų“, ÷4).
   Kitam mėnesiui likutis pradžiai = šio mėnesio balansas (jei yra Žanetos patvirtintas – imamas jos).
   Išimta = grynaisiais gautos pajamos nuo metų pradžios; 32 % jų atidedama; Likutis = balansas − 32 %. */
const BAL_P=['Matas','Tadas','Mečislovas','Vitoldas'];
let ZAN_BAL={};
const balStart='2026-11';
function balCalc(m){const K=BAL_P.map(n=>[n,bkWho(n)]),z={},E=()=>Object.fromEntries(BAL_P.map(n=>[n,0]));
 const r={open:E(),sub:E(),inc:E(),exp:E(),mat:E(),vis:E(),bal:E(),isimta:E(),pct:E(),lik:E(),un:0};const nm=k=>{const x=K.find(y=>y[1]==k);return x?x[0]:null};
 const add=(o,k,v)=>{const n=nm(k);if(n)o[n]=Math.round((o[n]+v)*100)/100;else r.un=Math.round((r.un+v)*100)/100};
 if(!ZAN_BAL[balStart])return r; /* be laboratorijos duomenų (dar neįkelti) – nuliai */
 const prev=mAdd(m,-1);
 /* Ankstesnis mėnuo skaičiuojamas vieną kartą (anksčiau – 9 kartus, todėl kas mėnesį lėtėjo dešimtis kartų) */
 const P=m<=balStart||ZAN_BAL[prev]?null:balCalc(prev);
 if(m<=balStart){const Z=ZAN_BAL[balStart];BAL_P.forEach(n=>r.open[n]=(Z.open[n]||0))}
 else{BAL_P.forEach(n=>r.open[n]=ZAN_BAL[prev]?ZAN_BAL[prev].bal[n]:P.bal[n])}
 /* pajamos: pavedimu apmokėtos sąskaitos; grynaisiais – į „Išimta“ */
 const cashM={};db.invoices.filter(i=>i.paid&&(i.paidAt||'').slice(0,7)==m).forEach(i=>{const S=invSplit(i);Object.entries(S).forEach(([k,v])=>{if(pmK(i)=='cash'){const n=nm(k);if(n)cashM[n]=(cashM[n]||0)+v}else add(r.inc,k,v)})});
 /* Grynųjų atidėjimas, atiduotas kitam dalininkui vietoj įnešimo į banką (cashSplit eilutė su to/kept):
    kieno atidėjimas – įskaitoma kaip įnešta (32 % jau „sumokėti“), kas paėmė – nurašoma nuo balanso kaip išlaida. */
 r.move=E();r.moves=[];db.invoices.filter(i=>i.paid&&pmK(i)=='cash'&&(i.paidAt||'').slice(0,7)==m&&i.cashSplit).forEach(i=>Object.entries(i.cashSplit.rows||{}).forEach(([k,x])=>{if(!x.to||!(x.kept>0)||!nm(k)||!nm(x.to))return;
  add(r.sub,k,x.kept);add(r.exp,x.to,x.kept);add(r.move,k,x.kept);add(r.move,x.to,-x.kept);r.moves.push({from:nm(k),to:nm(x.to),v:x.kept,no:i.no,d:i.paidAt,share:x.v,out:x.out})}));
 /* banko operacijos */
 BKSAL=null;(db.bank&&db.bank.tx||[]).filter(t=>t.d.slice(0,7)==m).forEach(t=>{const R=bkRule(t);
  if(t.a>0){if(!R||R.cat=='Klinikų apmokėjimai'||(R.kind=='inc'&&R.sp=='none'))return;if(R.sp=='none'){r.un=Math.round((r.un+t.a)*100)/100;return}const o=bkAlloc(t);Object.entries(o).forEach(([k,v])=>add(r.sub,k,v));return}
  if(R&&R.sp=='none')return;const o=bkAlloc(t),mat=t.ov&&t.ov.zan?!!t.zmat:R&&R.cat=='Medžiagos',vis=t.vis||(R&&(R.sp=='zan'||R.sp=='eq4'&&!t.ov)?o:null);
  Object.entries(o).forEach(([k,v])=>{const w=vis&&vis[k]?Math.min(v,vis[k]):0;if(w)add(r.vis,k,w);if(v-w)add(mat?r.mat:r.exp,k,v-w)})});
 /* Avansinis pelno mokestis (sprendimas 2026-12-08): dalijamas pagal dalininkų 32 % atidėjimą (ZAN_BAL lapkritis), mažina ir balansą, ir atidėjimą – galutinis likutis nesikeičia.
    Iki Žanetos patvirtinto mėnesio sumokėti (06-02, 09-19, 09-21) įskaitomi pirmą atvirą mėnesį. */
 r.pm=E();{const Zp=ZAN_BAL[balStart].pct,T=BAL_P.reduce((a,n)=>a+(Zp[n]||0),0),first=mAdd(balStart,1);
  if(T>0&&m>balStart){const V=(db.bank&&db.bank.tx||[]).filter(t=>t.ov&&t.ov.av&&t.a<0&&((t.d.slice(0,7)<=balStart?first:t.d.slice(0,7))==m)).reduce((a,t)=>a-t.a,0);
   if(V){let left=Math.round(V*100);BAL_P.forEach((n,i)=>{const c=i==BAL_P.length-1?left:Math.round(V*100*(Zp[n]||0)/T);left-=c;r.pm[n]=c/100})}}}
 BAL_P.forEach(n=>{r.bal[n]=Math.round((r.open[n]+r.sub[n]+r.inc[n]-r.exp[n]-r.mat[n]-r.vis[n]-r.pm[n])*100)/100;
  const i0=m<=balStart?ZAN_BAL[balStart].isimta[n]:(ZAN_BAL[prev]?ZAN_BAL[prev].isimta[n]:P.isimta[n])+(cashM[n]||0);r.isimta[n]=Math.round(i0*100)/100;
  r.pct[n]=m<=balStart?ZAN_BAL[balStart].pct[n]:(ZAN_BAL[prev]?ZAN_BAL[prev].pct[n]:P.pct[n])+Math.round((cashM[n]||0)*0.32)-r.pm[n];r.pct[n]=Math.round(r.pct[n]*100)/100;r.lik[n]=Math.round((r.bal[n]-r.pct[n])*100)/100});
 return r}
/* ---- Numatomi mokėjimai: priskaičiuoti, bet dar neišmokėti atlyginimai ir mokesčiai (Žanetos žiniaraštis) ----
   part: kam tenka ('*' – „Visų“, ÷4; '-' – įmonės mokėjimas, dalininkams nedalijamas, pvz. avansinis pelno mokestis). Įvykdytas, kai banke nuo 'from' randamas toks pat mokėjimas (gavėjas, suma). */
let PLANNED=[];
function plannedRows(){return plannedSal().concat(recRows())}
function plannedSal(){const used=new Set(),out=[];PLANNED.forEach(P=>P.items.forEach(([l,part,v,who])=>{
 /* Žanetos alga: iš jos išskaičiuojamas Volvo XC60 lizingas (FN-25-671946), nurašytas tą patį mėnesį, kai mokama alga */
 let gross=v,lz=0;if(/^zaneta/.test(nz(String(l)))&&P.due){const m=P.due.slice(0,7);lz=Math.round(-(db.bank&&db.bank.tx||[]).filter(t=>t.a<0&&String(t.d).slice(0,7)==m&&/671946/.test(t.r||'')).reduce((a,t)=>a+t.a,0)*100)/100;
  if(lz>0){v=Math.max(0,Math.round((gross-lz)*100)/100);const k=gross?v/gross:0;if(typeof part=='object'&&part)part=Object.fromEntries(Object.entries(part).map(([n2,x])=>[n2,Math.round(x*k*100)/100]));l=l+' (alga '+eur(gross)+' − Volvo lizingas '+eur(lz)+')'}}
 const t=(db.bank&&db.bank.tx||[]).find(t=>!used.has(t.k)&&t.a<0&&t.d>=P.from&&Math.abs(-t.a-v)<0.05&&nz(t.cp+' '+(t.r||'')).includes(nz(who||String(l).split(' – ')[0])));if(t)used.add(t.k);
 const sp={};const addp=(n,x)=>{if(n=='*')BAL_P.forEach(b=>sp[b]=Math.round(((sp[b]||0)+x/4)*100)/100);else sp[n]=Math.round(((sp[n]||0)+x)*100)/100};
 if(part=='-'){}else if(typeof part=='string')addp(part,v);else Object.entries(part).forEach(([n,x])=>addp(n,x));
 out.push({src:P.src,due:P.due,l,v,sp,paid:t?t.d:''})}));return out}
/* ---- Nuolatiniai mokėjimai: lizingai, draudimai ir EBITUM paskolos įmoka ----
   Bankas juos nurašo kas mėnesį (arba mokami pagal grafiką), todėl dalininkas turi matyti, kad jie dar laukia.
   Suma ir diena imama iš praėjusių mėnesių banko išrašo, paskirstymas – toks pat kaip paskutinio tokio mokėjimo.
   Kai šį mėnesį banke atsiranda toks mokėjimas, eilutė pažymima sumokėta (kaip ir algos). */
const RECUR=[
 {l:'Audi A6 lizingas (FN-22-320026)',p:/320026/,auto:1},
 {l:'Roland staklių lizingas (FC-241-22148)',p:/FC-241-22148/,auto:1},
 {l:'Volvo XC60 lizingas (FN-25-671946) – iš Žanetos algos',p:/671946/,auto:1,back:7}, /* back – įmoka nurašoma kelias dienas po mėnesio galo, todėl priskiriama praėjusiam mėnesiui (pvz. 12-01–12-04 – už lapkritį) */
 {l:'Allianz draudimas',p:/allianz/i},
 {l:'Compensa gyvybės draudimas (sutartis 3126053763)',p:/3126053763/,one:1}]; /* one – mėnesio įmoka yra viena operacija (kartais sumokama už du mėn. iš karto) */
function recRows(){const T=(db.bank&&db.bank.tx)||[];if(!T.length)return [];const cm=today().slice(0,7),out=[],r=rnd;
 const lastBank=T.reduce((m,t)=>t.d>m?t.d:m,'');
 RECUR.forEach(R=>{const M=T.filter(t=>t.a<0&&R.p.test((t.cp||'')+' '+(t.r||'')));if(!M.length)return;
  const fm=t=>R.back?dstr(new Date(new Date(t.d).getTime()-R.back*864e5)):t.d;
  const S=schedOf(R);if(S){out.push(...schedPlan(S,M,R));return}
  const by={};M.forEach(t=>{const m=fm(t).slice(0,7);(by[m]=by[m]||[]).push(t)});
  const past=Object.keys(by).filter(m=>m<cm).sort().slice(-3);if(!past.length||past[past.length-1]<mAdd(cm,-2))return; /* nebemokama */
  const sum=m=>r(-by[m].reduce((a,t)=>a+t.a,0));let m0=past[past.length-1],exp=sum(m0);
  if(past.length>1){const pv=sum(past[past.length-2]);if(exp>pv*1.5)exp=pv} /* vienkartinė didesnė įmoka – imame įprastą */
  const big=by[m0].slice().sort((a,b)=>a.a-b.a)[0];if(R.one)exp=r(-big.a);const day=Math.min(+fm(big).slice(8),new Date(+cm.slice(0,4),+cm.slice(5),0).getDate()),due=cm+'-'+String(day).padStart(2,'0');
  const paidNow=r(-(by[cm]||[]).reduce((a,t)=>a+t.a,0)),left=r(exp-paidNow);
  const al=zanFix(bkAlloc(big)),bt=-big.a||1,sp={};Object.entries(al).forEach(([k,v])=>{const n=BAL_P.find(x=>bkWho(x)==k);if(n)sp[n]=r((sp[n]||0)+v/bt*Math.max(left,0))});
  const paid=left<=Math.max(1,exp*0.1)?(by[cm]||[]).map(t=>t.d).sort().pop():'';
  out.push({src:'Nuolatinis mokėjimas'+(R.auto?' (nurašo bankas)':''),due,l:R.l+(paidNow&&!paid?' – liko '+eur(left):''),v:paid?exp:left,sp:paid?{}:sp,paid,rec:1,auto:R.auto?1:0,est:!paid&&due>lastBank})});
 /* EBITUM paskola: šio ir praėjusių mėnesių nesumokėtos įmokos pagal grafiką; moka eilės dalininkas */
 try{loanRows().filter(x=>!x.paid&&x.d.slice(0,7)<=cm).forEach(x=>out.push({src:'EBITUM paskolos grafikas ('+(DIV.loan.no||'')+')',due:x.d,l:'EBITUM paskolos įmoka Nr. '+x.n+' – moka '+x.who,v:x.tot,sp:{[x.who]:x.tot},paid:'',rec:1,auto:0}))}catch(e){}
 return out}

/* ---- Lizingų grafikai (banko „Mokėjimų grafikas“) ----
   db.fin.sched: [{k,l,p (sutarties nr.),who (kam tenka – tekstas),from (nuo kurios dienos nurašymai skaičiuojami šiam grafikui),
   rows:[[data, likutinė vertė, turto vertės dengimas, palūkanos, draudimas, mokėti], …]}].
   Bankui atsiuntus naują grafiką, pakeičiamos tik būsimos (nesumokėtos) eilutės. Nurašymai priskiriami eilutėms iš eilės (seniausia pirmiausia). */
function schedOf(R){return ((db.fin&&db.fin.sched)||[]).find(s=>R.p.test(s.p))||null}
function schedState(S,M){const pays=(M||[]).filter(t=>t.a<0&&t.d>=S.from).sort((a,b)=>a.d<b.d?-1:1);let paid=rnd(-pays.reduce((a,t)=>a+t.a,0)),cum=0;
 return S.rows.map(r=>{const tot=r[5];const got=Math.max(0,Math.min(tot,rnd(paid-cum)));cum=rnd(cum+tot);
  const last=got>=tot-0.05?(()=>{let c=0;for(const t of pays){c=rnd(c-t.a);if(c>=cum-0.05)return t.d}return ''})():'';return {d:r[0],bal:r[1],pr:r[2],int:r[3],ins:r[4],tot,got:rnd(got),left:rnd(tot-got),paid:last}})}
function schedPlan(S,M,R){const cm=today().slice(0,7),out=[],r=rnd,big=(M||[]).slice().sort((a,b)=>a.d<b.d?1:-1)[0];
 const al=big?zanFix(bkAlloc(big)):{},bt=big?-big.a||1:1;
 schedState(S,M).filter(x=>x.d.slice(0,7)<=cm).filter(x=>x.d.slice(0,7)==cm||x.left>0.05).forEach(x=>{const sp={};if(x.left>0.05)Object.entries(al).forEach(([k,v])=>{const n=BAL_P.find(y=>bkWho(y)==k);if(n)sp[n]=r((sp[n]||0)+v/bt*x.left)});
  out.push({src:'Lizingo grafikas ('+S.p+'): dengimas '+eur(x.pr)+', palūkanos '+eur(x.int)+(x.ins?', draudimas '+eur(x.ins):''),due:x.d,l:R.l+(x.got&&x.left>0.05?' – liko '+eur(x.left):''),v:x.left>0.05?x.left:x.tot,sp,paid:x.left>0.05?'':x.paid,rec:1,auto:1})});
 return out}
function schedHtml(){const L=(db.fin&&db.fin.sched)||[];if(!L.length)return '';const T=(db.bank&&db.bank.tx)||[];
 const rows=L.map(S=>{const M=T.filter(t=>t.a<0&&new RegExp(S.p).test((t.cp||'')+' '+(t.r||''))),st=schedState(S,M),nx=st.find(x=>x.left>0.05),last=S.rows[S.rows.length-1];
  return {S,st,nx,last,debt:nx?nx.bal:0}});
 const E=(()=>{try{const R=loanRows(),u=R.filter(x=>!x.paid);return u.length?{nx:u[0],debt:rnd(u.reduce((a,x)=>a+x.pr,0)),end:R[R.length-1].d,n:u.length}:null}catch(e){return null}})();
 return `<h3 style="margin:20px 0 8px">Lizingai ir paskolos: kiek dar liko mokėti</h3><div class="wrap"><table><tr><th>Sutartis</th><th>Kam tenka</th><th class="r">Kita įmoka</th><th class="r">Liko skolos</th><th class="r">Liko įmokų</th><th>Pabaiga</th></tr>
 ${rows.map(x=>`<tr><td class="w"><b>${esc(x.S.l)}</b><br><small class="mu">${esc(x.S.p)}</small></td><td class="w">${esc(x.S.who||'')}</td><td class="r nw">${x.nx?eur(x.nx.left)+'<br><small class="mu">'+x.nx.d+'</small>':'—'}</td><td class="r nw"><b>${eur(x.debt)}</b></td><td class="r nw">${x.st.filter(y=>y.left>0.05).length}${x.S.partial?'+':''}</td><td class="nw">${x.S.partial?(x.S.end||'?')+'<br><small class="mu">grafikas įvestas iki '+x.last[0]+'</small>':x.last[0]}${x.S.calcFrom?'<br><small class="mu">nuo '+esc(x.S.calcFrom)+' – apskaičiuota (bankas rodė tik 12 mėn.)</small>':''}${x.last[5]>x.S.rows[0][5]*3?'<br><small class="mu">paskutinė (išpirkimas) '+eur(x.last[5])+'</small>':''}</td></tr>`).join('')}
 ${E?`<tr><td class="w"><b>EBITUM paskola</b><br><small class="mu">${esc(DIV.loan.no||'')}</small></td><td class="w">pagal eilę: ${esc(DIV.loan.rot.join(', '))}</td><td class="r nw">${eur(E.nx.tot)}<br><small class="mu">${E.nx.d} – ${esc(E.nx.who)}</small></td><td class="r nw"><b>${eur(E.debt)}</b></td><td class="r nw">${E.n}</td><td class="nw">${E.end}</td></tr>`:''}
 </table></div><p class="note">Skola – likutinė turto vertė pagal banko grafiką (be būsimų palūkanų). Įmokos pažymimos sumokėtomis pagal banko nurašymus. Bankui atsiuntus naują grafiką (perskaičiavus palūkanas), įveskite jį – pasikeis tik būsimos įmokos.</p>`}
/* ---- Dividendai ir EBITUM paskola (Žanetos skaičiavimas) ---- */
let DIV={profit:0,share:{},ded:[],loan:{no:'',sum:0,rot:[],sched:[]}};
function loanRows(){const L=DIV.loan,P=(db.bank&&db.bank.tx||[]).filter(t=>t.a<-1000&&/ebitum/i.test(t.cp)).sort((a,b)=>a.d<b.d?-1:1);
 return L.sched.map(([d,pr,it],i)=>({n:i+1,d,pr,it,tot:Math.round((pr+it)*100)/100,who:L.rot[i%L.rot.length],paid:P[i]?P[i].d:''}))}
function divCalc(){const R=loanRows(),o={};BAL_P.forEach(n=>{const due=DIV.share[n]||0,ded=DIV.ded.reduce((a,x)=>a+(x.v[n]||0),0),pd=R.filter(r=>r.paid&&r.who==n),fu=R.filter(r=>!r.paid&&r.who==n);
 const lp=pd.reduce((a,r)=>a+r.tot,0),lf=fu.reduce((a,r)=>a+r.tot,0);o[n]={due,ded,lp,np:pd.length,lf,nf:fu.length,left:Math.round((due-ded-lp)*100)/100,after:Math.round((due-ded-lp-lf)*100)/100}});return o}
function divHtml(){const D=divCalc(),R=loanRows(),S=k=>BAL_P.reduce((a,n)=>a+D[n][k],0);
 return `<h3 style="margin:24px 0 8px">Dividendai (pelnas ${eur(DIV.profit)}) ir EBITUM paskola</h3><div class="wrap"><table><tr><th>Dalis</th><th class="r">Priklauso</th><th class="r">Išskaita</th><th class="r">EBITUM įmokos (sumokėtos)</th><th class="r"><b>Liko išmokėti</b></th><th class="r">Dar numatytos EBITUM įmokos</th><th class="r">Liko po visų įmokų</th></tr>
 ${BAL_P.map(n=>{const x=D[n];return `<tr><td>${esc(n)}</td><td class="r nw">${eur(x.due)}</td><td class="r nw">−${eur(x.ded)}</td><td class="r nw">${x.np?'−'+eur(x.lp)+` <small class="mu">(${x.np})</small>`:''}</td><td class="r nw"><b>${eur(x.left)}</b></td><td class="r nw">${x.nf?'−'+eur(x.lf)+` <small class="mu">(${x.nf})</small>`:''}</td><td class="r nw ${x.after<0?'red':''}">${eur(x.after)}</td></tr>`}).join('')}
 <tr class="tot"><th>Iš viso</th><th class="r nw">${eur(S('due'))}</th><th class="r nw">−${eur(S('ded'))}</th><th class="r nw">−${eur(S('lp'))}</th><th class="r nw">${eur(S('left'))}</th><th class="r nw">−${eur(S('lf'))}</th><th class="r nw">${eur(S('after'))}</th></tr></table></div>
 <details style="margin-top:8px"><summary>EBITUM paskolos grafikas (${esc(DIV.loan.no)}, ${eur(DIV.loan.sum)}) – kas moka kurią įmoką</summary><div class="wrap"><table><tr><th>Nr.</th><th>Įmokos data</th><th class="r">Kredito dalis</th><th class="r">Palūkanos</th><th class="r">Iš viso</th><th>Moka</th><th>Sumokėta</th></tr>
 ${R.map(r=>`<tr><td>${r.n}</td><td class="nw">${r.d}</td><td class="r">${eur(r.pr)}</td><td class="r">${eur(r.it)}</td><td class="r"><b>${eur(r.tot)}</b></td><td>${esc(r.who)}</td><td class="nw">${r.paid?'✓ '+r.paid:'<span class="mu">laukia</span>'}</td></tr>`).join('')}</table></div>
 <p class="note">Įmokas paeiliui moka Mečislovas, Matas ir Tadas. Sumokėtos įmokos randamos banko išraše automatiškai. Vitoldas EBITUM įmokų nemoka.</p></details>`}
function plannedHtml(m){const L=plannedRows().filter(x=>x.due.slice(0,7)>=m||!x.paid);if(!L.length||m<'2026-12')return '';const un=L.filter(x=>!x.paid),T=n=>un.reduce((a,x)=>a+(x.sp[n]||0),0);
 return `<h3 style="margin:20px 0 8px">Būsimi mokėjimai: algos, mokesčiai, lizingai, draudimai, EBITUM</h3><div class="wrap"><table><tr><th>Mokėjimas</th><th class="r">Suma</th>${BAL_P.map(n=>`<th class="r">${esc(n)}</th>`).join('')}<th>Būsena</th></tr>
 ${L.map(x=>`<tr class="${x.paid?'mu':''}"><td class="w">${esc(x.l)}<br><small class="mu">${esc(x.src)}, iki ${x.due}</small></td><td class="r nw">${eur(x.v)}</td>${BAL_P.map(n=>`<td class="r nw">${x.sp[n]?eur(x.sp[n]):''}</td>`).join('')}<td class="nw">${x.paid?'✓ sumokėta '+x.paid:'<b>laukia</b>'}</td></tr>`).join('')}
 <tr class="tot"><th>Dar nesumokėta</th><th class="r nw">${eur(un.reduce((a,x)=>a+x.v,0))}</th>${BAL_P.map(n=>`<th class="r nw">${eur(T(n))}</th>`).join('')}<th></th></tr></table></div>
 <p class="note">Kai mokėjimas atsiranda banko išraše, jis pažymimas sumokėtu ir patenka į balansą kaip išlaida. „Visų“ (Žanetos) dalis dalinama keturiems. Lizingų ir draudimų sumos – pagal praėjusį mėnesį (tiksli suma paaiškės, kai bankas nurašys); EBITUM – pagal paskolos grafiką ir eilę.</p>`}
/* Išrašytos, dar neapmokėtos sąskaitos pagal dalininkus (pagal tą pačią dalių taisyklę kaip pajamos). Apmokėjus – suma iš čia dingsta ir pereina į pajamas */
function recCalc(){const o={},r=rnd;BAL_P.forEach(n=>o[n]={bank:0,cash:0,n:0});
 db.invoices.filter(i=>!i.paid).forEach(i=>{const S=invSplit(i),c=isCashInv(i);Object.entries(S).forEach(([k,v])=>{const n=BAL_P.find(x=>bkWho(x)==k);if(!n||!(v>0))return;o[n][c?'cash':'bank']+=v;o[n].n++})});
 BAL_P.forEach(n=>{o[n].bank=r(o[n].bank);o[n].cash=r(o[n].cash)});return o}
/* Dar nesumokėtos tiekėjų sąskaitos pagal dalininkus (kaip išlaidos: pagal sąskaitos paskirstymą). '' – dar nepaskirstyta dalims */
/* Rivilės likučio eilutės (2026-11-26, viena tiekėjui) įtraukiamos tik tada, kai to tiekėjo atskirų sąskaitų nesuvesta ir eilutė paskirstyta – kitaip skola būtų skaičiuojama du kartus */
/* Tas pats tiekėjas atpažįstamas pagal įmonės kodą (pavadinimai Rivilėje ir sąskaitose gali skirtis: „UAB TECHDENTIKA“ ir „Techdentika, UAB“) */
const supKey=a=>String(a.code||'').trim()?'c'+String(a.code).trim():'n'+apKey(a.sup);
const sameSup=(a,b)=>supKey(a)==supKey(b)||(!!apKey(a.sup)&&apKey(a.sup)==apKey(b.sup));
const apInd=()=>{const m=new Map(),m2=new Map(),put=(M,k,d)=>{if(!M.has(k)||d<M.get(k))M.set(k,d)};(db.ap||[]).filter(a=>!a.open).forEach(a=>{const d=a.date||'';put(m,supKey(a),d);if(apKey(a.sup))put(m2,apKey(a.sup),d)});
 const first=a=>[m.get(supKey(a)),apKey(a.sup)?m2.get(apKey(a.sup)):undefined].filter(x=>x!=null).sort()[0];return {has:x=>first(x)!=null,cov:a=>{const f=first(a);return f!=null&&f<=(a.date||'')}}};
/* likučio eilutė laikoma padengta, jei to tiekėjo atskira sąskaita suvesta ne vėlesne data nei likutis */
const apOpenOk=(a,I)=>!I.cov(a)&&(a.sp!='man'||Object.keys(a.split||{}).length);
function apMiss(){const I=apInd();return (db.ap||[]).filter(a=>!a.paid&&!a.inst&&!a.noDebt&&a.open&&!I.cov(a)&&!apOpenOk(a,I))}
function apDue(){BKSAL=null;const o={},r=rnd,I=apInd();BAL_P.forEach(n=>o[n]=0);o['']=0;
 (db.ap||[]).filter(a=>!a.paid&&!a.inst&&!a.noDebt&&(!a.open||apOpenOk(a,I))).forEach(a=>{Object.entries(zanFix(bkAlloc(apT(a)))).forEach(([k,v])=>{const n=k?BAL_P.find(x=>bkWho(x)==k):'';o[n!=null?n:'']=(o[n!=null?n:'']||0)+v})});
 Object.keys(o).forEach(k=>o[k]=r(o[k]));return o}
/* Ateities likutis: balansas − tiekėjams − algos ir mokesčiai = liks sumokėjus − 32 % = galutinis */
function futCalc(bal,ap,pl,pct){const r=rnd,left=r(bal-ap-pl);return {left,fin:r(left-pct)}}
function recHtml(r){const R=recCalc(),A=apDue(),un=plannedRows().filter(x=>!x.paid),pl=n=>Math.round(un.reduce((a,x)=>a+(x.sp[n]||0),0)*100)/100,S=f=>BAL_P.reduce((a,n)=>a+f(n),0);
 const F=n=>futCalc(r.bal[n],A[n],pl(n),r.pct[n]),neg=v=>v?'−'+eur(v).replace('−',''):'—',rc=n=>R[n].bank+R[n].cash;
 const th=(t,h)=>`<th class="r" style="white-space:normal;min-width:110px">${t}${h?`<br><small style="font-weight:400">${h}</small>`:''}</th>`;
 return `<h3 style="margin:20px 0 8px">Sumokėjus visas skolas: kiek kiekvienam liktų, jei viską apmokėtume šiandien</h3>
 <p class="note" style="margin:0 0 8px">Čia – <b>visos</b> neapmokėtos skolos, nepriklausomai nuo termino, be prognozių. Prognozė <b>šio mėnesio gale</b> (tik šio mėnesio mokėjimai, laukiami klinikų pinigai ir įprastų išlaidų prognozė) – skiltyje <a href="#" onclick="tab='mm';render();return false">„Mano mėnuo“</a>. Skaičiuojama iš kairės į dešinę: <b>kiek dabar turi</b> → atimame, <b>ką dar reikia sumokėti</b> → <b>kiek liks</b> → atimame <b>32 % mokesčiams</b> → <b>liktų sumokėjus viską</b>.</p>
 <div class="wrap"><table><tr><th>Kas</th>${th('① Dabar turi','balansas')}${th('② Reikia sumokėti tiekėjams','neapmokėtos sąskaitos')}${th('③ Reikia sumokėti algas, mokesčius, lizingus','Sodra, VMI, algos, lizingai, draudimai, EBITUM')}${th('④ Liks sumokėjus','① − ② − ③')}${th('⑤ Reikės sumokėti mokesčių','32 % nuo išimtų grynųjų')}${th('⑥ Sumokėjus viską','④ − ⑤')}<th class="r mu" style="white-space:normal;min-width:120px;border-left:2px solid var(--bd)">Klinikos dar skolingos<br><small style="font-weight:400">kai sumokės, ① padidės</small></th></tr>
 ${BAL_P.map(n=>`<tr><td><b>${esc(n)}</b></td><td class="r nw">${eur(r.bal[n])}</td><td class="r nw">${neg(A[n])}</td><td class="r nw">${neg(pl(n))}</td><td class="r nw"><b class="${F(n).left<0?'red':''}">${eur(F(n).left)}</b></td><td class="r nw">${neg(r.pct[n])}</td><td class="r nw"><b class="${F(n).fin<0?'red':''}">${eur(F(n).fin)}</b></td><td class="r nw mu" style="border-left:2px solid var(--bd)">${rc(n)?'+'+eur(rc(n)):'—'}</td></tr>`).join('')}
 <tr class="tot"><th>Iš viso</th><th class="r nw">${eur(S(n=>r.bal[n]))}</th><th class="r nw">${neg(S(n=>A[n]))}</th><th class="r nw">${neg(S(pl))}</th><th class="r nw">${eur(S(n=>F(n).left))}</th><th class="r nw">${neg(S(n=>r.pct[n]))}</th><th class="r nw">${eur(S(n=>F(n).fin))}</th><th class="r nw" style="border-left:2px solid var(--bd)">+${eur(S(rc))}</th></tr></table></div>
 ${A['']?`<p class="note red" style="margin:8px 0 0">Dar ${eur(A[''])} tiekėjų sąskaitų nepaskirstyta dalims, todėl stulpelyje ② jų nėra. Paskirstykite jas skiltyje „Mokėti tiekėjams“.</p>`:''}
 ${(()=>{const M=apMiss();if(!M.length)return '';const t=M.reduce((a,x)=>a+(+x.total||0),0);return `<p class="note red" style="margin:8px 0 0">Rivilės skolos tiekėjams 2026-11-26, kurių atskirų sąskaitų dar nesuvedėte (todėl ② jų nėra): <b>${eur(t)}</b> – ${M.sort((a,b)=>b.total-a.total).map(x=>esc(String(x.sup).replace(/["„“]/g,''))+' '+eur(x.total)).join(', ')}. Suveskite jų sąskaitas arba paskirstykite šias eilutes skiltyje „Mokėti tiekėjams“.</p>`})()}
 ${(()=>{const X=(db.ap||[]).filter(a=>!a.paid&&a.inst);return X.length?`<p class="note" style="margin:6px 0 0">Išsimokėjimai (mokami kas mėnesį su įprasta sąskaita, į ② neįtraukti): ${X.map(a=>esc(String(a.sup).replace(/["„“]/g,''))+' '+eur(a.total)+' – '+esc(a.inst.who||'')+(a.inst.note?' ('+esc(a.inst.note)+')':'')).join('; ')}.</p>`:''})()}
 <p class="note" style="margin:6px 0 0">Kai sumokama tiekėjui ar algos, suma iš ② ar ③ dingsta ir sumažėja ① – ④ ir ⑥ nepasikeičia. Kai klinika sumoka sąskaitą, suma iš paskutinio stulpelio pereina į ① ir ④ bei ⑥ padidėja.</p>`}
/* Banko išmokos dalininkams (algos, atskaitingi). Balanse jos jau įeina į „Išlaidos“ – čia tik detalizacija */
function payoutHtml(y){BKSAL=null;const T=(db.bank&&db.bank.tx||[]).filter(t=>t.d.startsWith(y)&&(bkRule(t)||{}).kind=='pay');if(!T.length)return '';
 const PO={};/* pagal tai, kam operacija priskirta (kaip balanse), o ne kas pervedė */T.forEach(t=>Object.entries(bkAlloc(t)).forEach(([k,v])=>{const o=PO[k]=PO[k]||{m:0,out:0,in:0};if(t.a<0)o.out+=v;else o.in+=v;if(t.d.slice(0,7)==fm)o.m+=t.a<0?v:-v}));
 const K=Object.keys(PO).sort((a,b)=>bkKey(a).localeCompare(bkKey(b),'lt')),S=f=>K.reduce((a,k)=>a+f(PO[k]),0);
 return `<h3 style="margin:20px 0 8px">Išmokėta dalininkams per banką, ${y} m.</h3><div class="wrap"><table><tr><th>Dalininkas</th><th class="r">${esc(mLabel(fm))}</th><th class="r">Išmokėta per metus</th><th class="r">Įnešta atgal</th><th class="r">Iš viso paimta</th></tr>
 ${K.map(k=>{const o=PO[k];return `<tr><td>${esc(bkKey(k))}</td><td class="r nw">${o.m?eur(o.m):'—'}</td><td class="r nw">${eur(o.out)}</td><td class="r nw">${o.in?eur(o.in):'—'}</td><td class="r nw"><b>${eur(o.out-o.in)}</b></td></tr>`}).join('')}
 <tr class="tot"><th>Iš viso</th><th class="r nw">${eur(S(o=>o.m))}</th><th class="r nw">${eur(S(o=>o.out))}</th><th class="r nw">${eur(S(o=>o.in))}</th><th class="r nw">${eur(S(o=>o.out-o.in))}</th></tr></table></div>
 <p class="cap">Banko pavedimai dalininkams (algos, atskaitingi asmenys) pagal banko išrašą. Einamajame balanse jie jau įskaičiuoti į „Išlaidos“. Grynieji – stulpelyje „Išimta“.</p>`}
/* Banko likutis datai e: paskutinio išrašo pradinis likutis + operacijos iki e (null, jei išrašų nėra) */
function bankBalAt(e){const S0=((db.bank||{}).stmts||[]).filter(x=>x.open!=null&&x.from&&x.from<=e).sort((a,b)=>a.from<b.from?1:-1)[0];if(!S0)return null;const T0=(db.bank.tx||[]).filter(t=>t.d>=S0.from&&t.d<=e);return {v:rnd(S0.open+T0.reduce((a,t)=>a+t.a,0)),d:T0.map(t=>t.d).sort().pop()||S0.from}}
function balHtml(m){if(m<balStart)return '';const r=balCalc(m),Z=ZAN_BAL[m],S=o=>BAL_P.reduce((a,n)=>a+(o[n]||0),0);
 const C=[['open','Pradžioje','Likutis mėnesio pradžioje'],['sub','Įnešta','Subsidijos ir įnešimai'],['inc','Gauta','Gauta pavedimais (klinikų apmokėjimai)'],['exp','Išlaidos','Išlaidos',-1],['mat','Medžiagos','Medžiagos',-1],['vis','Bendros','Bendros išlaidos, dalinamos ÷4',-1],['pm','PM avansas','Sumokėtas avansinis pelno mokestis, dalinamas pagal mokėtinus mokesčius (32 %); tiek pat sumažėja ir mokėtini mokesčiai',-1]].filter(c=>c[0]!='pm'||BAL_P.some(n=>r.pm&&r.pm[n]));
 const cell=(k,n,sg)=>{const v=(sg||1)*(r[k][n]||0),zv=Z&&Z[k]?(sg||1)*(Z[k][n]||0):null,d=zv!=null&&Math.abs(v-zv)>0.009;return `<td class="r nw ${d?'red':''}" ${d?`title="Žanetos: ${eur(zv)}"`:''}>${eur(v)}${d?`<br><small>Žaneta: ${eur(zv)}</small>`:''}</td>`};
 const bal=n=>{const v=r.bal[n],zv=Z?Z.bal[n]:null,d=zv!=null&&Math.abs(v-zv)>0.009;return `<td class="r nw"><b>${eur(v)}</b>${d?`<br><small class="red">Žaneta: ${eur(zv)}</small>`:''}</td>`};
 return `<h3 style="margin:20px 0 8px">Einamasis balansas, ${esc(mLabel(m))}</h3><div class="wrap"><table><tr><th>Dalininkas</th>${C.map(c=>`<th class="r" title="${c[2]}">${c[1]}</th>`).join('')}<th class="r" title="Einamasis balansas">Balansas</th><th class="r" title="Paimta grynaisiais nuo metų pradžios">Išimta</th><th class="r" title="32 % nuo išimtų grynųjų: tiek pelno mokesčio ir GPM dar reikės sumokėti">Mokesčiai 32 %</th><th class="r" title="Balansas − mokesčiai 32 %">Po mokesčių</th></tr>
 ${BAL_P.map(n=>`<tr><td>${esc(n)}</td>${C.map(c=>cell(c[0],n,c[3])).join('')}${bal(n)}<td class="r nw">${eur(r.isimta[n])}</td><td class="r nw">${eur(r.pct[n])}</td><td class="r nw"><b>${eur(r.lik[n])}</b></td></tr>`).join('')}
 <tr class="tot"><th>Iš viso</th>${C.map(c=>`<th class="r nw">${eur((c[3]||1)*S(r[c[0]]))}</th>`).join('')}<th class="r nw">${eur(S(r.bal))}</th><th class="r nw">${eur(S(r.isimta))}</th><th class="r nw">${eur(S(r.pct))}</th><th class="r nw">${eur(S(r.lik))}</th></tr></table></div><p class="cap">Balansas = pradžioje + įnešta + gauta − išlaidos − medžiagos − bendros${BAL_P.some(n=>r.pm&&r.pm[n])?' − PM avansas':''}. <b>Mokesčiai 32 %</b> – pelno mokestis ir GPM nuo išimtų grynųjų, kuriuos dar reikės sumokėti. <b>Po mokesčių</b> = balansas − mokesčiai 32 %. Užvedus pelę ant stulpelio pavadinimo – paaiškinimas.</p>
 ${(()=>{const B=bankBalAt(m+'-31');if(!B)return '';const b=B.v,zb=Z&&Z.bank;
  return `<p style="margin:8px 0"><b>Likutis banke mėnesio pabaigoje: ${eur(b)}</b> <small class="mu">(pagal įkeltus išrašus)</small>${zb!=null?(Math.abs(zb-b)<0.01?' <span class="mu">✓ sutampa su Žanetos</span>':` <span class="red">(Žanetos: ${eur(zb)})</span>`):''}</p>`})()}
 ${m==today().slice(0,7)?recHtml(r):''}${(()=>{if(m<'2026-12'||m==today().slice(0,7))return '';const un=plannedRows().filter(x=>!x.paid);if(!un.length)return '';return `<p style="margin:8px 0"><b>Balansas po numatomų mokėjimų:</b> ${BAL_P.map(n=>`${esc(n)} <b class="${r.bal[n]-un.reduce((a,x)=>a+(x.sp[n]||0),0)<0?'red':''}">${eur(r.bal[n]-un.reduce((a,x)=>a+(x.sp[n]||0),0))}</b>`).join(' · ')}</p>`})()}
 ${r.un?`<p class="note red">Nepaskirstyta suma: ${eur(r.un)} – Banko skiltyje priskirkite šias operacijas dalims (pvz. grynųjų įnešimus).</p>`:''}
 <p class="note">${Z?'Raudonai – kur programos skaičiavimas skiriasi nuo Žanetos lentelės (jos skaičius parašytas po apačia). Kitam mėnesiui imamas Žanetos patvirtintas balansas.':'Likučiai pradžiai – ankstesnio mėnesio balansas'+(ZAN_BAL[mAdd(m,-1)]?' iš Žanetos lentelės':'')+'. Pajamos – pavedimu apmokėtos sąskaitos pagal apmokėjimo datą; grynaisiais gautos pajamos pridedamos prie „Išimta“.'}</p>`}
function finCsv(){
 const L=db.invoices.filter(i=>i.paid&&(i.paidAt||'').slice(0,7)==fm).sort((a,b)=>a.paidAt>b.paidAt?1:-1).map(i=>({i,s:invSplit(i)})),K=partKeys(L.map(x=>x.s));
 const n=v=>(+v||0).toFixed(2).replace('.',',');
 const rows=[['Apmokėta','Dokumentas','Klientas','Būdas',...K.map(pName),'Iš viso']].concat(L.map(x=>[x.i.paidAt,x.i.no,cni(x.i),x.i.payMethod=='cash'?'Grynaisiais':'Pavedimu',...K.map(p=>n(x.s[p])),n(invTot(x.i))]));
 download('pajamos-pagal-dalis-'+fm+'.csv','text/csv;charset=utf-8','﻿'+rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(';')).join('\n'))}


/* ---- 300 000 € riba ----
   Atspirties taškas: Žanetos (Rivilės) suskaičiuota metų pajamų suma. Prie jos pridedama tai, ko Žaneta dar neįvedė:
   ranka įrašytos sumos ir programoje išrašytos sąskaitos, kurių jos sumoje dar nėra. Prognozei – atlikti neišrašyti darbai ir planuojamos sąskaitos. */
let limOpen='now';
function limData(y){
 const C=db.fin.conf[y],I=db.invoices.filter(i=>(i.date||'').slice(0,4)==y),inc=new Set(C?C.inc||[]:[]);
 /* Sąskaita su Rivilės nr., mažesniu už didžiausią jau įtrauktą į Žanetos sumą (pvz. vėliau įvesta spalio sąskaita), jau yra Rivilėje – nepridedama antrą kartą */
 const labN=i=>+(((i.rivNo||'')+' '+(i.no||'')).match(/LAB\d{2}\/(\d+)/)||[])[1]||0,maxIn=Math.max(0,...I.filter(i=>inc.has(i.id)).map(labN));
 const after=C?I.filter(i=>!inc.has(i.id)&&!(labN(i)&&labN(i)<=maxIn)):[],A=db.fin.add[y]||[],P=db.fin.plan[y]||[],wipOn=!!db.fin.wip[y];
 /* fin.limIn[y] – vadovo sprendimas, kurioms klinikoms šiais metais dar bus išrašyta; kitų baigti darbai rodomi atskirai kaip perkeliami (nedingsta) */
 const In=(db.fin.limIn||{})[y],N0=db.orders.filter(o=>!o.invoiceId&&done(o.status)&&(o.doneAt||'').slice(0,4)<=y),N=In?N0.filter(o=>In.c.includes(o.clientId)):N0,NX=In?N0.filter(o=>!In.c.includes(o.clientId)):[],W=db.orders.filter(o=>!o.invoiceId&&!done(o.status));
 const now=(C?+C.amt||0:0)+A.reduce((s,a)=>s+(+a.amt||0),0)+after.reduce((s,i)=>s+invTot(i),0);
 const nis=sum(N),wip=sum(W),plan=P.reduce((s,p)=>s+(+p.amt||0),0);
 /* Darbai, atlikti šiais metais, bet sąskaita išrašyta kitų metų data: į sąskaitų sumą nepatenka, todėl rodomi atskirai */
 const fwL=db.invoices.filter(i=>(i.date||'')>y+'-12-31').map(i=>({i,v:rnd(sum(invOrders(i.id).filter(o=>(o.doneAt||'').slice(0,4)==y)))})).filter(x=>x.v>0.004),fw=rnd(fwL.reduce((a,x)=>a+x.v,0));
 return {In,N0,NX,nx:rnd(sum(NX)),C,I,after,A,N,W,P,wipOn,now,nis,wip,plan,fwL,fw,exp:now+nis+plan+(wipOn?wip:0)}}
/* Įspėjimas apie šių metų darbus su kitų metų sąskaitos data */
function limInTog(y,c,on){const D=limData(y),all=[...new Set(D.N0.map(o=>o.clientId))],S=new Set(D.In?D.In.c:all);on?S.add(c):S.delete(c);db.fin.limIn=db.fin.limIn||{};db.fin.limIn[y]={c:[...S],at:today()};
 logAct('Pajamų riba: kam dar bus išrašyta '+y+' m.',[...S].map(cn).join(', ')||'niekam');save();render()}
function fwHtml(D,y){if(D.In){const v=rnd(D.nx+D.fw);return v>0?`<p class="note" style="margin:10px 0 0">Išrašoma ${+y+1} m. (vadovo sprendimas ${esc(D.In.at)}): <b>${eur(v)}</b> jau baigtų darbų${D.fw?`, iš jų ${eur(D.fw)} jau su ${+y+1} m. sąskaitos data`:''}. Į ${y} m. sumą neįtraukta. Jei būtų priskirta ${y} m., metų suma būtų ${eur(rnd(D.exp+v))}.</p>`:''}
 if(!D.fw)return '';const t=rnd(D.exp+D.fw);return `<div class="alrt"><b>Šių metų darbai su ${+y+1} m. sąskaitos data: ${eur(D.fw)}</b><br>${D.fwL.map(x=>esc(x.i.no)+' ('+esc(x.i.date)+') – '+eur(x.v)).join('; ')}.<br>Aukščiau esančiose sumose jų <b>nėra</b>. Pelno mokesčiui pajamos paprastai priskiriamos metams, kada darbas atliktas, o ne kada išrašyta sąskaita. Jei taip, metų suma būtų <b class="${t>LIM?'red':''}">${eur(t)}</b>. Pasitikslinkite su Žaneta iki metų pabaigos.</div>`}
const lrow=(sign,label,amt,act,cls)=>`<tr class="${cls||''}"><td class="lsg">${sign}</td><td class="w">${label}</td><td class="r nw">${eur(amt)}</td><td class="r nw">${act||''}</td></tr>`;
const ltot=(label,amt,cls)=>`<tr class="ltot"><td class="lsg">=</td><td><b>${label}</b></td><td class="r nw"><b class="${cls||''}">${eur(amt)}</b></td><td></td></tr>`;
function limHtml(y){const D=limData(y);
 if(!D.C)return `<div class="tc"><div class="th"><b>${y} m. pajamos ir 300 000 € riba (7 % pelno mokesčiui)</b></div>
  <p style="margin:0 0 12px">Įveskite Žanetos Rivilėje suskaičiuotą šių metų pajamų sumą (visos išrašytos sąskaitos). Tada programa parodys, kiek dar galima išrašyti iki ribos.</p>
  <button onclick="confEdit('${y}')">Įvesti Žanetos sumą</button></div>`;
 const left=LIM-D.now,res=LIM-D.exp,pc=v=>Math.max(0,Math.min(100,v/LIM*100)).toFixed(2);
 const card=(k,l,v,cls,sub)=>`<div class="clk lc ${limOpen==k?'on':''}" onclick="limOpen=limOpen=='${k}'?'':'${k}';render()" title="Spauskite, kad pamatytumėte, iš ko susideda"><span>${l}</span><b class="${cls||''}">${v}</b><small>${sub}</small><i>${limOpen==k?'▲ slėpti':'▼ iš ko susideda'}</i></div>`;
 let pan='';
 if(limOpen=='now'){const dup=a=>a.cid&&D.after.some(i=>i.clientId==a.cid)?`<br><small class="red">Šiai klinikai programoje jau išrašyta sąskaita (žr. žemiau). Jei tai ta pati suma, šią eilutę ištrinkite, kad nesiskaičiuotų dukart.</small>`:'';
  pan=`<h4>Iš ko susideda šių metų pajamos</h4><p class="note">Visos šių metų išrašytos sąskaitos: ir apmokamos pavedimu, ir grynaisiais. Pagal šią sumą tikrinama 300 000 € riba.</p>
  <div class="wrap"><table class="led">${lrow('','Žanetos suskaičiuota suma Rivilėje <span class="mu">('+esc(D.C.at)+(D.C.note?', '+esc(D.C.note):'')+')</span>',D.C.amt,`<button class="g" onclick="confEdit('${y}')">Atnaujinti</button>`)}
  ${D.A.map(a=>lrow('+',esc(a.name)+' <span class="mu">· Žaneta dar neįvedė</span>'+dup(a),a.amt,`<button class="g" onclick="addEdit('${y}','${a.id}')">Keisti</button> <button class="d" onclick="addDel('${y}','${a.id}')" title="Ištrinti">×</button>`)).join('')}
  ${D.after.map(i=>lrow('+','Programoje išrašyta: '+esc(i.no)+' <span class="mu">('+esc(i.date||'')+') · Žanetos sumoje dar nėra</span>',invTot(i),'')).join('')}
  ${ltot('Šių metų pajamos dabar',D.now,D.now>=LIM?'red':'')}</table></div>
  <div class="bar" style="margin:10px 0 0"><button onclick="addEdit('${y}')">+ Pridėti sumą, kurios Žaneta dar neįvedė</button><span class="note" style="margin:0">pvz. Imagytos grynieji. Kai Žaneta įves viską, spauskite „Atnaujinti“ ir įrašykite naują jos sumą.</span></div>`}
 else if(limOpen=='left')pan=`<h4>Kiek dar galima išrašyti iki ribos</h4>
  <div class="wrap"><table class="led">${lrow('','Pajamų riba metams',LIM)}${lrow('−','Šių metų pajamos dabar',D.now)}${ltot(left<0?'Riba jau viršyta':'Dar galima išrašyti iki gruodžio 31 d.',Math.abs(left),left<0?'red':'')}</table></div>
  <p class="note" style="margin:8px 0 0">Kol metų pajamos neviršija 300 000 €, taikomas 7 % pelno mokestis, viršijus – 17 %. Kitas lengvatos sąlygas tikrina Žaneta.</p>`;
 else if(limOpen=='fore'){const G={};D.N.forEach(o=>{const k=o.clientId+'|'+(o.subK||'')+'|'+(o.pay||'');(G[k]=G[k]||[]).push(o)});
  pan=`<h4>Kiek numatoma metų pabaigoje</h4><p class="note">Prie dabartinių pajamų pridedama tai, už ką sąskaitos dar bus išrašytos šiais metais.</p>
  <div class="wrap"><table class="led">${lrow('','Šių metų pajamos dabar',D.now)}
  ${Object.values(G).sort((a,b)=>sum(b)-sum(a)).map(L=>{const o=L[0];return lrow('+',esc(cno(o))+` <span class="mu">· atlikta, sąskaita dar neišrašyta (${L.length} užs.)</span>`,sum(L),`<button class="g" onclick="tab='bill';ic='${o.clientId}';isub='${o.subK||''}';im='';ipay='${o.pay||'inv'}';sel.clear();render()">Išrašyti</button>`)}).join('')}
  ${[...D.P].sort((a,b)=>(a.m||'').localeCompare(b.m||'')).map(p=>lrow('+',esc(p.name||cn(p.cid))+` <span class="mu">· planuojama${p.m?', '+esc(mLabel(p.m)):''}</span>`+(p.note?'<br><small class="mu">'+esc(p.note)+'</small>':''),p.amt,`<button class="g" onclick="planEdit('${y}','${p.id}')">Keisti</button> <button class="d" onclick="planDel('${y}','${p.id}')" title="Ištrinti">×</button>`)).join('')}
  ${[...new Set(D.N0.map(o=>o.clientId))].length?`<tr><td></td><td colspan="3"><b>Kam šiais metais dar bus išrašyta?</b> <small class="mu">Nepažymėtų klinikų baigti darbai rodomi kaip perkeliami į kitus metus.</small><div style="display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:6px">${[...new Set(D.N0.map(o=>o.clientId))].map(c=>`<label style="display:flex;gap:6px;align-items:center;margin:0;color:inherit"><input type="checkbox" style="width:auto;margin:0" ${!D.In||D.In.c.includes(c)?'checked':''} onchange="limInTog('${y}','${c}',this.checked)">${esc(cn(c))} · ${eur(sum(D.N0.filter(o=>o.clientId==c)))}</label>`).join('')}</div></td></tr>`:''}
  ${D.wip?lrow(D.wipOn?'+':'',`<label style="display:flex;gap:8px;align-items:center;margin:0;color:inherit;font-size:inherit"><input type="checkbox" style="width:auto;margin:0" ${D.wipOn?'checked':''} onchange="db.fin.wip['${y}']=this.checked;save();render()"> Dabar gaminami darbai</label><small class="mu">Pažymėkite, jei jie bus baigti ir išrašyti iki metų pabaigos.</small>`,D.wip,'',D.wipOn?'':'mu'):''}
  ${ltot('Numatoma metų pabaigoje',D.exp,D.exp>LIM?'red':'')}
  ${lrow('',res<0?'<b class="red">Viršys ribą</b>':'Liks iki ribos',Math.abs(res),'',res<0?'red':'')}</table></div>
  <div class="bar" style="margin:10px 0 0"><button onclick="planEdit('${y}')">+ Pridėti planuojamą sąskaitą</button><span class="note" style="margin:0">pvz. gruodžio darbai klinikai, už kuriuos sąskaitą išrašysite iki metų pabaigos.</span></div>`}
 return `<div class="tc"><div class="th"><b>${y} m. pajamos ir 300 000 € riba (7 % pelno mokesčiui)</b></div>
 <div class="cards" style="margin-bottom:10px">${card('now','Šių metų pajamos dabar',eur(D.now),D.now>=LIM?'red':'',`Žanetos suma${D.A.length+D.after.length?' ir dar '+(D.A.length+D.after.length)+' jos neįvest'+(D.A.length+D.after.length==1?'a suma':'os sumos'):''}`)}
 ${card('left',left<0?'Riba jau viršyta':'Dar galima išrašyti iki ribos',eur(Math.abs(left)),left<0?'red':'','iki 300 000 €')}
 ${card('fore','Numatoma metų pabaigoje',eur(D.exp),D.exp>LIM?'red':'',res<0?'<span class="red">viršys ribą '+eur(-res)+'</span>':'liks '+eur(res)+' iki ribos')}</div>
 <div class="lbar"><div style="width:${pc(D.exp)}%;background:${D.exp>LIM?'var(--red)':'#e0a100'};opacity:.5"></div><div style="width:${pc(D.now)}%;background:${D.now>=LIM?'var(--red)':'var(--ac)'}"></div></div>
 <div class="lleg"><span><i style="background:var(--ac)"></i>dabar ${Math.round(D.now/LIM*100)} %</span><span><i style="background:#e0a100;opacity:.5"></i>numatoma ${Math.round(D.exp/LIM*100)} %</span><span class="sp"></span><span>riba 300 000 €</span></div>
 ${fwHtml(D,y)}
 ${pan?`<div class="lpan">${pan}</div>`:''}</div>`}
/* Ranka pridedama suma, kurios Žaneta dar neįvedė (pvz. Imagytos grynieji) */
function addEdit(y,id){const L=db.fin.add[y]=db.fin.add[y]||[],a=id?L.find(x=>x.id==id):{id:uid(),name:'',amt:'',cid:''};if(!a)return;
 form(id?'Suma, kurios Žaneta dar neįvedė':'Pridėti sumą, kurios Žaneta dar neįvedė',[['name','Kas tai (pvz. Imagytos lapkričio grynieji)'],['amt','Suma, €','number'],['cid','Klinika (nebūtina: padeda pastebėti, jei ta pati sąskaita bus įvesta ir programoje)','sel',[['','—']].concat(db.clients.map(c=>[c.id,c.name]))]],a,w=>{
  w.name=String(w.name||'').trim();w.amt=Math.round((+w.amt||0)*100)/100;if(!w.name)return 'Įrašykite, kas tai.';if(!(w.amt>0))return 'Įveskite sumą.';
  logAct(id?'Pakeista suma, kurios Žaneta dar neįvedė':'Pridėta suma, kurios Žaneta dar neįvedė',`${y} m.: ${w.name}, ${eur(w.amt)}`);Object.assign(a,w);if(!id)L.push(a);limOpen='now'})}
function addDel(y,id){const a=(db.fin.add[y]||[]).find(x=>x.id==id);if(!a)return;ask(`Ištrinti „${a.name}“, ${eur(a.amt)}?`,()=>{logAct('Ištrinta suma, kurios Žaneta dar neįvedė',`${y} m.: ${a.name}, ${eur(a.amt)}`);db.fin.add[y]=db.fin.add[y].filter(x=>x.id!=id);save();render()},'Ištrinti')}
/* Planuojama sąskaita (prognozei) */
function planEdit(y,id){const L=db.fin.plan[y]=db.fin.plan[y]||[],p=id?L.find(x=>x.id==id):{id:uid(),cid:'',name:'',note:'',m:today().slice(0,4)==y?today().slice(0,7):y+'-12',amt:''};if(!p)return;
 const ms=[];for(let k=1;k<=12;k++)ms.push(y+'-'+String(k).padStart(2,'0'));
 form(id?'Planuojama sąskaita':'Pridėti planuojamą sąskaitą',[['name','Kas tai (pvz. Jūsų medicinos namai, gruodžio darbai)'],['amt','Numatoma suma, €','number'],['m','Kada bus išrašyta','sel',ms.map(m=>[m,mLabel(m)])],['note','Pastaba (nebūtina)']],{...p,name:p.name||(p.cid?cn(p.cid):'')},w=>{
  w.name=String(w.name||'').trim();w.note=String(w.note||'').trim();w.amt=Math.round((+w.amt||0)*100)/100;if(!w.name)return 'Įrašykite, kas tai.';if(!(w.amt>0))return 'Įveskite sumą.';
  Object.assign(p,w);if(!id)L.push(p);limOpen='fore'})}
function planDel(y,id){const p=(db.fin.plan[y]||[]).find(x=>x.id==id);if(!p)return;ask(`Ištrinti planuojamą sąskaitą „${p.name||cn(p.cid)}“, ${eur(p.amt)}?`,()=>{db.fin.plan[y]=db.fin.plan[y].filter(x=>x.id!=id);save();render()},'Ištrinti')}
/* Žanetos suma: įvedimas ir atnaujinimas. Atnaujinant paklausiama, kas iš pridėtų sumų jau yra naujoje sumoje */
function confEdit(y){const C=db.fin.conf[y],I=db.invoices.filter(i=>(i.date||'').slice(0,4)==y).sort((a,b)=>(a.date||'').localeCompare(b.date||''));
 const old=new Set(C?C.inc||[]:[]),NI=I.filter(i=>!old.has(i.id)),A=db.fin.add[y]||[];
 const st={a:'',d:today(),n:''},ci=new Set(C?[]:NI.map(i=>i.id)),ca=new Set(),d=$('#dlg');
 const grab=()=>{const a=$('#cf_a'),b=$('#cf_d'),c=$('#cf_n');if(a)st.a=a.value;if(b)st.d=b.value;if(c)st.n=c.value};
 const ck=(set,id,attr,label,amt)=>`<label class="ck" style="display:flex;gap:8px;align-items:center;margin:4px 0;color:var(--tx);font-size:14px"><input type="checkbox" style="width:auto;margin:0" ${attr}="${id}" ${set.has(id)?'checked':''}> <span style="flex:1">${label}</span><b>${eur(amt)}</b></label>`;
 const ckAll=(set,L,k)=>{const n=L.filter(x=>set.has(x.id)).length;return `<label class="ck" style="display:flex;gap:8px;align-items:center;margin:4px 0 6px;padding-bottom:6px;border-bottom:1px solid var(--bd);color:var(--tx);font-size:14px;font-weight:600"><input type="checkbox" style="width:auto;margin:0" data-all="${k}" ${n==L.length?'checked':''} ${n&&n<L.length?'data-ind="1"':''}> Pažymėti visas</label>`};
 const draw=()=>{
  d.innerHTML=`<h3>${C?'Atnaujinti Žanetos sumą':'Žanetos suskaičiuota šių metų pajamų suma'}</h3>
  <p class="note" style="margin-top:-6px">Įrašykite sumą, kurią Žaneta suskaičiavo Rivilėje: visos ${y} m. išrašytos sąskaitos.${C?` Dabartinė: ${eur(C.amt)} (${esc(C.at)}).`:''}</p>
  <div class="g2"><label>Suma, €<input id="cf_a" type="number" step="0.01" value="${esc(st.a)}" placeholder="pvz. 280735"></label><label>Kada suskaičiuota<input id="cf_d" type="date" value="${esc(st.d)}"></label><label>Pastaba (nebūtina)<input id="cf_n" value="${esc(st.n)}"></label></div>
  ${A.length?`<div class="pk"><b>Ar šios sumos jau yra naujoje Žanetos sumoje?</b><p class="note" style="margin:2px 0 6px">Pažymėkite tas, kurias Žaneta jau įvedė. Pažymėtos bus išbrauktos, kad nesiskaičiuotų dukart.</p>${A.length>1?ckAll(ca,A,'ca'):''}${A.map(a=>ck(ca,a.id,'data-ca',esc(a.name),a.amt)).join('')}</div>`:''}
  ${NI.length?`<div class="pk"><b>Ar šios programos sąskaitos jau yra Žanetos sumoje?</b><p class="note" style="margin:2px 0 6px">${C?'Pažymėkite tas, kurias Žaneta jau įvedė.':'Jei Žaneta įvedė visas sąskaitas, palikite visas pažymėtas.'} Nepažymėtos bus pridėtos prie jos sumos.</p>${NI.length>1?ckAll(ci,NI,'ci'):''}${NI.map(i=>ck(ci,i.id,'data-ci',esc(i.no)+' <span class="mu">('+esc(i.date||'')+')</span>',invTot(i))).join('')}</div>`:''}
  <div class="bt">${C?'<button class="d" id="cf_x">Pašalinti sumą</button><span style="flex:1"></span>':''}<button class="g" onclick="$('#dlg').close()">Atšaukti</button><button id="cf_ok">Išsaugoti</button></div>`;
  d.querySelectorAll('[data-ci]').forEach(e=>e.onchange=()=>{grab();e.checked?ci.add(e.dataset.ci):ci.delete(e.dataset.ci);draw()});
  d.querySelectorAll('[data-ca]').forEach(e=>e.onchange=()=>{grab();e.checked?ca.add(e.dataset.ca):ca.delete(e.dataset.ca);draw()});
  d.querySelectorAll('[data-all]').forEach(e=>e.onchange=()=>{grab();const set=e.dataset.all=='ci'?ci:ca,L=e.dataset.all=='ci'?NI:A;if(e.checked)L.forEach(x=>set.add(x.id));else set.clear();draw()});
  $('#cf_ok').onclick=()=>{grab();const a=Math.round((+String(st.a).replace(',','.')||0)*100)/100;if(!(a>0))return alert('Įveskite Žanetos sumą.');
   db.fin.conf[y]={amt:a,at:st.d||today(),note:String(st.n||'').trim(),inc:[...old,...ci]};
   const rm=A.filter(x=>ca.has(x.id));if(rm.length)db.fin.add[y]=A.filter(x=>!ca.has(x.id));
   if(db.fin.extra&&db.fin.extra[y])delete db.fin.extra[y];
   logAct(C?'Atnaujinta Žanetos pajamų suma':'Įvesta Žanetos pajamų suma',`${y} m.: ${eur(a)} (${db.fin.conf[y].at})${C?', buvo '+eur(C.amt):''}${rm.length?'; išbraukta: '+rm.map(x=>x.name).join(', '):''}`);limOpen='now';save();d.close();render()};
  const x=$('#cf_x');if(x)x.onclick=()=>ask('Pašalinti Žanetos sumą? Ranka pridėtos sumos ir planas liks.',()=>{logAct('Pašalinta Žanetos pajamų suma',`${y} m.: ${eur(C.amt)}`);delete db.fin.conf[y];save();d.close();render()},'Pašalinti')};
 d.onclose=null;draw();d.showModal()}


/* ---- Datos pasirinkimas: savaitė nuo pirmadienio, savaitgaliai pilki, šventės raudonos ---- */
const MNAMES=['Sausis','Vasaris','Kovas','Balandis','Gegužė','Birželis','Liepa','Rugpjūtis','Rugsėjis','Spalis','Lapkritis','Gruodis'];
function dpClose(){const p=document.getElementById('dpop');if(p)p.remove()}
function dpOpen(inp){dpClose();const host=inp.closest('dialog')||document.body,p=document.createElement('div');p.id='dpop';
 let ym=(/^\d{4}-\d{2}-\d{2}$/.test(inp.value)?inp.value:today()).slice(0,7);
 const draw=()=>{const [y,m]=ym.split('-').map(Number),off=(new Date(y,m-1,1,12).getDay()+6)%7,days=new Date(y,m,0).getDate(),td=today();
  let h=`<div class="dph"><button type="button" class="g" data-n="-1" aria-label="Ankstesnis mėnuo">‹</button><b>${MNAMES[m-1]} ${y}</b><button type="button" class="g" data-n="1" aria-label="Kitas mėnuo">›</button></div><div class="dpg">${['Pr','An','Tr','Kt','Pn','Št','Sk'].map(x=>`<span class="dpw">${x}</span>`).join('')}`;
  const tot=Math.ceil((off+days)/7)*7;
  for(let k=0;k<tot;k++){const x=new Date(y,m-1,1-off+k,12),ds=dstr(x),w=k%7,oth=x.getMonth()!=m-1;
   h+=`<button type="button" class="dpd ${oth?'oth':''} ${w>4?'we':''} ${isHol(ds)?'hol':''} ${ds==td?'tdy':''} ${ds==inp.value?'on':''}" data-d="${ds}" title="${oth?MNAMES[x.getMonth()]+' ':''}${isHol(ds)?'Šventinė diena':''}">${x.getDate()}</button>`}
  p.innerHTML=h+`</div><div class="dpf"><span class="mu" style="font-size:12px;flex:1"><b style="color:var(--red)">■</b> šventė</span><button type="button" class="g" data-d="${td}">Šiandien</button>${inp.value?'<button type="button" class="g" data-d="">Išvalyti</button>':''}</div>`};
 p.onmousedown=e=>e.preventDefault();
 p.onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.n){const [y,m]=ym.split('-').map(Number);ym=dstr(new Date(y,m-1+(+b.dataset.n),1,12)).slice(0,7);draw();return}
  if(b.dataset.d!==undefined){inp.value=b.dataset.d;dpClose();inp.dispatchEvent(new Event('change',{bubbles:true}))}};
 draw();host.appendChild(p);const r=inp.getBoundingClientRect();
 p.style.left=Math.max(4,Math.min(r.left,innerWidth-p.offsetWidth-4))+'px';p.style.top=(r.bottom+4+p.offsetHeight>innerHeight?Math.max(4,r.top-p.offsetHeight-4):r.bottom+4)+'px'}
function dpWire(){document.querySelectorAll('input[data-ind]').forEach(e=>{e.indeterminate=true});document.querySelectorAll('input[type=date]').forEach(inp=>{inp.type='text';inp.dataset.dp='1';inp.placeholder='pasirinkite datą';inp.autocomplete='off';inp.inputMode='none';inp.readOnly=true;
 inp.addEventListener('click',()=>dpOpen(inp));inp.addEventListener('focus',()=>dpOpen(inp));inp.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==inp)dpClose()},150))})}
/* Ranka įrašyta data sutvarkoma į formatą 2026-12-10 dar prieš kitus įvykius */
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||!t.dataset.dp)return;const v=t.value.trim(),r=v.match(/^(\d{4})\D+(\d{1,2})\D+(\d{1,2})$/);
 t.value=!v?'':r?`${r[1]}-${r[2].padStart(2,'0')}-${r[3].padStart(2,'0')}`:''},true);
document.addEventListener('keydown',e=>{if(e.key=='Escape')dpClose()});
new MutationObserver(dpWire).observe(document.body,{childList:true,subtree:true});


/* ---- Grynųjų paskirstymas: dalis atidedama mokesčiams ir įnešama į banką (apvalinama iki 5 ar 10 €), likutis išmokamas ---- */
const isCashInv=i=>(i.paid?i.payMethod:(i.payPlan||(i.payType=='cash'?'cash':'bank')))=='cash';
const cashBtn=i=>isCashInv(i)?`<button class="${i.paid&&i.cashSplit?'g':''}" onclick="cashGo('${i.id}')" title="Kiek įnešti į banką ir kiek išmokėti kiekvienam">${i.paid&&i.cashSplit?'Grynieji ✓':'Paskirstyti grynuosius'}</button>`:'';
/* Neapmokėtą sąskaitą pirmiausia pažymime apmokėta grynaisiais, tada atsidaro paskirstymas */
function cashGo(id){const i=inv(id);if(i.paid)return cashSplit(id);i.payPlan='cash';editPay(id)}
function cashCalc(v,pct,step,mode){const ex=v*pct/100;if(!(pct>0))return{ex:0,bank:0,out:Math.round(v*100)/100};
 let b=(mode=='near'?Math.round(ex/step):Math.ceil(ex/step))*step;b=Math.min(b,Math.floor(v/step)*step);return{ex,bank:b,out:Math.round((v-b)*100)/100}}
function cashSplit(id){const i=inv(id);if(!i)return;const S=invSplit(i),d=$('#dlg'),P=i.cashSplit||{};
 let step=P.step||10,mode=P.mode||'up';const pct={};Object.keys(S).forEach(k=>{pct[k]=P.rows&&P.rows[k]?P.rows[k].pct:(+(db.techs.find(t=>t.id==k)||{}).cashPct||0)});
 const K=Object.keys(S).filter(k=>S[k]>0);
 /* kam atitenka atidėjimas: '' – į banką (įprasta); dalininko id – tas pasiima grynais */
 const HS=BAL_P.map(n=>bkWho(n)),giv={},own={};K.forEach(k=>{const x=P.rows&&P.rows[k];if(x&&x.to){giv[k]=x.to;own[k]=x.out}});
 const calc=k=>{const c=cashCalc(S[k],k?pct[k]:0,step,mode);if(!giv[k]||!(pct[k]>0))return c;const out=Math.round(Math.max(0,Math.min(S[k],own[k]==null?c.out:own[k]))*100)/100;return {ex:c.ex,bank:0,out,to:giv[k],kept:Math.round((S[k]-out)*100)/100}};
 const draw=()=>{let tb=0,to=0,tk=0;const rows=K.map(k=>{const c=calc(k);tb+=c.bank;to+=c.out;tk+=c.kept||0;
   const sel=HS.includes(k)&&pct[k]>0?`<br><select data-g="${k}" style="margin-top:4px;width:auto" title="Kam atitenka atidėjimas"><option value="">atidėjimas į banką</option>${HS.filter(h=>h&&h!=k).map(h=>`<option value="${h}" ${giv[k]==h?'selected':''}>atiduoti: ${esc(pName(h))}</option>`).join('')}</select>`:'';
   return `<tr><td>${esc(pName(k))}${sel}</td><td class="r">${eur(S[k])}</td><td class="r">${k?`<input data-k="${k}" type="number" min="0" max="100" step="1" style="width:70px;text-align:right" value="${pct[k]}"> %`:'—'}</td><td class="r mu">${c.ex?eur(c.ex):''}</td><td class="r"><b>${eur(c.bank)}</b>${c.kept?`<br><small class="nw">atiduodama ${eur(c.kept)}</small>`:''}</td><td class="r">${c.to?`<input data-o="${k}" type="number" min="0" max="${S[k]}" step="1" style="width:90px;text-align:right" value="${c.out}">`:`<b>${eur(c.out)}</b>`}</td></tr>`}).join('');
  d.innerHTML=`<h3>Grynųjų paskirstymas: ${esc(i.no)}</h3><p class="note" style="margin-top:-6px">Gauta grynaisiais ${eur(invTot(i))} (${i.paidAt||''}). Nuo dalies atidedama mokesčiams ir įnešama į banką, likutis išmokamas iš kasos.${i.vf&&vfTot(i)?' Vitoldo dalis nuo kitų technikų darbų ('+eur(vfTot(i))+') jau priskirta jam.':''}</p>
  <div class="bar"><label>Apvalinti iki <select id="c_st"><option value="5" ${step==5?'selected':''}>5 €</option><option value="10" ${step==10?'selected':''}>10 €</option></select></label>
  <label><select id="c_md"><option value="up" ${mode=='up'?'selected':''}>į didesnę pusę (skola nesikaupia)</option><option value="near" ${mode=='near'?'selected':''}>iki artimiausio</option></select></label></div>
  <div class="wrap"><table><tr><th>Dalis</th><th class="r">Grynųjų dalis</th><th class="r">Atidėti</th><th class="r">Tiksliai</th><th class="r">Įnešti į banką</th><th class="r">Išmokėti</th></tr>${rows}
  <tr class="tot"><th>Iš viso</th><th class="r">${eur(invTot(i))}</th><th></th><th></th><th class="r">${eur(tb)}</th><th class="r">${eur(to)}</th></tr></table></div>
  ${tk?`<p class="note" style="margin:8px 0 0">${eur(tk)} ne į banką, o dalininkui: kieno atidėjimas – jam įskaitoma kaip įnešta, kas paima – nurašoma nuo jo balanso.</p>`:''}
  ${S['']>0?'<p class="note red" style="margin:8px 0 0">Dalis sumos dar nepaskirstyta technikams. Pirmiausia paskirstykite ją („Keisti sumas“).</p>':''}
  <p class="note" style="margin:8px 0 0">Išmokėjimą iš kasos ir įnešimą į banką įforminkite kasos išlaidų orderiais, kad kasos likutis atitiktų tikrovę.</p>
  <div class="bt"><button class="g" onclick="$('#dlg').close()">Atšaukti</button><button id="c_ok">Išsaugoti</button></div>`;
  $('#c_st').onchange=e=>{step=+e.target.value;draw()};$('#c_md').onchange=e=>{mode=e.target.value;draw()};
  d.querySelectorAll('[data-k]').forEach(e=>e.onchange=()=>{pct[e.dataset.k]=Math.max(0,Math.min(100,+e.value||0));draw()});
  d.querySelectorAll('[data-g]').forEach(e=>e.onchange=()=>{const k=e.dataset.g;if(e.value)giv[k]=e.value;else{delete giv[k];delete own[k]}draw()});
  d.querySelectorAll('[data-o]').forEach(e=>e.onchange=()=>{own[e.dataset.o]=+e.value||0;draw()});
  $('#c_ok').onclick=()=>{const rows={};K.forEach(k=>{const c=calc(k);rows[k]={v:S[k],pct:k?pct[k]:0,bank:c.bank,out:c.out};if(c.kept>0)Object.assign(rows[k],{to:c.to,kept:c.kept})});
   i.cashSplit={step,mode,rows};logAct('Grynųjų paskirstymas',`${i.no}: ${Object.entries(rows).map(([k,x])=>pName(k)+' '+eur(x.out)+(x.bank?', į banką '+eur(x.bank):'')+(x.kept?', atiduota ('+pName(x.to)+') '+eur(x.kept):'')).join('; ')}`);save();d.close();render();toast('Išsaugota: į banką '+eur(Object.values(rows).reduce((a,r)=>a+r.bank,0))+', išmokėti '+eur(Object.values(rows).reduce((a,r)=>a+r.out,0))+'.')}};
 d.style.width=d.style.maxWidth='min(880px,96vw)';d.onclose=()=>{d.style.width=d.style.maxWidth=''};draw();if(!d.open)d.showModal()}
function cashMonthHtml(){const L=db.invoices.filter(i=>i.paid&&i.payMethod=='cash'&&(i.paidAt||'').slice(0,7)==fm).sort((a,b)=>a.paidAt>b.paidAt?1:-1);if(!L.length)return '';
 const T={},G=[];let rows='';
 L.forEach(i=>{const R=i.cashSplit&&i.cashSplit.rows;if(!R){rows+=`<tr><td class="nw">${i.paidAt}</td><td class="w">${esc(i.no)}</td><td colspan="3" class="red">Grynųjų paskirstymas dar neįvestas</td><td class="r">${eur(invTot(i))}</td><td class="r"><button class="g" onclick="cashSplit('${i.id}')">Paskirstyti</button></td></tr>`;return}
  Object.entries(R).forEach(([k,r])=>{const t=T[k]=T[k]||{v:0,bank:0,out:0};t.v+=r.v;t.bank+=r.bank;t.out+=r.out;if(r.kept>0)G.push({k,to:r.to,v:r.kept,d:i.paidAt});
   rows+=`<tr><td class="nw">${i.paidAt}</td><td class="w">${esc(i.no)}</td><td>${esc(pName(k))}</td><td class="r">${eur(r.v)}</td><td class="r">${eur(r.bank)}${r.kept?`<br><small>atiduota (${esc(pName(r.to))}) ${eur(r.kept)}</small>`:''}</td><td class="r">${eur(r.out)}</td><td class="r"><button class="g" onclick="cashSplit('${i.id}')">Keisti</button></td></tr>`})});
 const tb=Object.values(T).reduce((a,t)=>a+t.bank,0),to=Object.values(T).reduce((a,t)=>a+t.out,0);
 return `<h3 style="margin:20px 0 8px">Grynieji pinigai, ${fm}: įnešti į banką ir išmokėti</h3>
 <div class="cards"><div><b>${eur(tb)}</b><span>Įnešti į banką (mokesčiams)</span></div><div><b>${eur(to)}</b><span>Išmokėta iš kasos</span></div>${Object.entries(T).map(([k,t])=>`<div><b>${eur(t.out)}</b><span>${esc(pName(k))}: išmokėta${t.bank?', į banką '+eur(t.bank):''}</span></div>`).join('')}</div>
 <div class="wrap"><table><tr><th>Data</th><th>Dokumentas</th><th>Dalis</th><th class="r">Grynųjų dalis</th><th class="r">Į banką</th><th class="r">Išmokėta</th><th></th></tr>${rows}<tr class="tot"><th colspan="4">Iš viso</th><th class="r">${eur(tb)}</th><th class="r">${eur(to)}</th><th></th></tr></table></div>${G.map(g=>`<p class="note" style="margin:6px 0 0">${g.d}: ${esc(pName(g.k))} atidėjimas ${eur(g.v)} ne į banką – paėmė ${esc(pName(g.to))}. ${esc(pName(g.k))}: įskaityta kaip įnešta; ${esc(pName(g.to))}: nurašyta nuo balanso.</p>`).join('')}`}

