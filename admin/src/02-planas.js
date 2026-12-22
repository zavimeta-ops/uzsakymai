/* ---- Technikų krūvis ---- */
function weekDays(n){
 const t=new Date();t.setHours(12,0,0,0);t.setDate(t.getDate()-(t.getDay()+6)%7);
 return Array.from({length:n},(_,i)=>{const x=new Date(t);x.setDate(t.getDate()+i);return{d:dstr(x),w:['Pr','An','Tr','Kt','Pn','Št','Sk'][i%7],n:x.getDate(),we:i%7>4}});
}
function loadHtml(tid,selD,ex){
 const t=db.techs.find(x=>x.id==tid)||{},lim=t.lim||5,td=today(),days=weekDays(14);
 const A=db.orders.filter(o=>inLab(o)&&o.techId==tid&&o.id!=ex);
 const cnt=d=>A.filter(o=>o.due==d).length;
 const lt=A.filter(late).length,nd=A.filter(o=>!o.due).length;
 const row=(a,l)=>`<div class="wk"><small>${l}</small>${days.slice(a,a+7).map(x=>{const c=cnt(x.d);return `<div class="ch ${x.we?'we':''} ${c>lim?'hot':c==lim?'full':''} ${x.d==td?'tdy':''} ${x.d==selD?'sel':''}"><small>${x.w} ${x.n}</small><b>${c}</b></div>`}).join('')}</div>`;
 return `<div class="load"><div class="lh"><b>${esc(t.name)}</b> dabar laboratorijoje turi ${A.length} darb.${lt?`, <span class="red">vėluoja ${lt}</span>`:''}${nd?`, be termino ${nd}`:''}. Dienos riba: ${lim}.</div>${row(0,'Ši savaitė')}${row(7,'Kita savaitė')}${selD?`<div class="sl">Pasirinkta ${selD}: jau ${cnt(selD)} darb.</div>`:''}</div>`;
}
function vTechsAll(){
 const A=db.orders.filter(inLab),td=today(),C=db.orders.filter(o=>!o.invoiceId&&o.status=='Pas kliniką'),lt=A.filter(late),nd=A.filter(o=>!o.due),units=A.reduce((s,o)=>s+unitsOf(o),0);
 const tcd=(f,v,l)=>tglCard('tcf',tcf,f,v,l),TL={lab:[A,'laboratorijoje'],cl:[C,'pas kliniką'],late:[lt,'vėluoja'],nd:[nd,'be termino']};
 return `<div class="cards">${tcd('lab',A.length,`Darbų laboratorijoje (${units} vnt.)`)}${tcd('cl',C.length,'Pas kliniką, laukiama grįžtant')}${tcd('late',lt.length,'Vėluoja')}${tcd('nd',nd.length,'Be termino')}</div>
 ${tcf&&TL[tcf]?ordList(TL[tcf][0],'Visi technikai · '+TL[tcf][1],"tcf=''"):''}
 <p class="note">Skaičiuojami darbai, kurie dabar yra laboratorijoje (statusai „Gauta“ ir „Gamyboje“), pagal kito etapo terminą. Raudona diena reiškia, kad viršyta technikui nustatyta riba.</p>`
 +(db.techs.length?db.techs.map(t=>{
  const A=db.orders.filter(o=>inLab(o)&&o.techId==t.id).sort((a,b)=>(a.due||'9')>(b.due||'9')?1:-1);
  return `<div class="tc"><div class="th"><b>${esc(t.name)}</b><span>${[['lab',A.length+' darb. laboratorijoje'],['late','vėluoja '+A.filter(late).length],['cl','pas kliniką '+atClinic(t.id).length]].map(([f,l])=>`<a href="#" onclick="ttab='${t.id}';tcf='${f}';tw=0;render();return false">${l}</a>`).join(', ')}</span><span class="sp"></span><button class="g" onclick="editTech('${t.id}')">Keisti</button><button class="d" onclick="delTech('${t.id}')">Trinti</button></div>${loadHtml(t.id,'','')}
  <details><summary>Einamieji darbai (${A.length})</summary>${A.length?`<div class="wrap"><table><tr><th>Nr.</th><th>Klientas</th><th>Pacientas</th><th>Darbai</th><th>Etapas</th><th>Terminas</th></tr>${A.map(o=>`<tr class="${late(o)?'late':''}"><td>${esc(o.num)}</td><td>${cnoH(o)}</td><td>${esc(o.patient)}</td><td class="tx">${esc(o.items.map(i=>(i.qty>1?i.qty+'× ':'')+i.name).join(', '))}</td><td class="w">${esc(o.stage||o.status)}</td><td class="due nw">${o.due||'—'}${o.dueTime?' '+esc(o.dueTime):''}</td></tr>`).join('')}</table></div>`:'<div class="empty">Šiuo metu darbų nėra.</div>'}</details></div>`}).join('')
  :'<div class="wrap"><div class="empty">Pridėkite dantų technikus, kad galėtumėte juos priskirti užsakymams.</div></div>');
}

/* ---- Technikai: darbai pas kliniką, laukiantys grįžimo ---- */
const lastH=o=>(o.hist||[]).slice(-1)[0]||{};
const atClinic=tid=>db.orders.filter(o=>!o.invoiceId&&o.techId==tid&&o.status=='Pas kliniką').sort((a,b)=>(lastH(a).d||'').localeCompare(lastH(b).d||''));
const clinicEv=o=>{const l=lastH(o);return `<div class="ev" style="border-color:var(--mu)" onclick="evOpen('${o.id}')" title="Spauskite: grįžo iš klinikos arba keisti"><b>${esc(o.num)}</b> <span class="mu">po: ${esc(l.s||'—')}</span><small>${esc(cno(o))} · ${esc(o.patient)}</small><small>${l.d?'atiduota '+l.d:''}${o.due?' · grįžta apie '+o.due:''}</small></div>`};
/* ---- Technikai: pasirinkto techniko kalendorius ---- */
let tcf='',ttab='',tw=0,km='',pu='*';
/* ---- Mėnesio planas: kiekvienas meistras su savo darbuotojais = vienas vienetas ----
   Padaryta = išrašyta klinikoms už tą darbų mėnesį (kaip Rimos plokštelės). Prognozė = išrašyta + atlikta, dar neišrašyta + gaminama su atidavimu iki mėn. pabaigos.
   Nuostolio riba = vidutinės dalininko išlaidos per mėnesį (3 paskutiniai pilni mėn., skiltis „Išlaidos“: algos, mokesčiai, medžiagos, nuoma…; be išmokų dalininkams). */
/* Išrašyta klinikoms 2026-01…10 (iki programos): Rivilės pardavimai (pardavimai 2026.xls) + Žanetos mėnesių pajamų lentelės (ISLAIDOS.xls 26-01…26-10, lapkričio lentelė).
   Kiekviena klinikos įplauka susieta su Rivilės sąskaita(-omis) → priskirta sąskaitos darbų mėnesiui. Imagytos grynųjų sąskaitos padalintos pagal tos pačios Imagytos banko sąskaitos dalis (apytiksliai).
   _riv – Rivilės suma už tą darbų mėnesį (patikrai), _gr – iš jos grynųjų Imagytos sąskaitos. Darbuotojų (Rimos, Klaudijaus) darbai – meistro dalyje. */
let HIST_INV={};const HIST_TO='2026-11';
const histOf=(m,pid)=>{const H=HIST_INV[m];if(!H||m>=HIST_TO)return null;const n=BAL_P.find(x=>bkWho(x)==pid);return n?(H[n]||0):0};
/* ---- Pinigų srauto prognozė (banke), 90 d. ----
   Pradžia: banko likutis pagal paskutinį išrašą. Įplaukos: neapmokėtos pavedimu klinikų sąskaitos (sąskaitos data + kliento įprastas apmokėjimo laikas),
   šio mėnesio prognozė (išrašoma mėn. pabaigoje), vėlesni mėnesiai – 3 mėn. vidurkis; subsidijos – pagal ankstesnius mėnesius.
   Išmokos: kiekviena išlaidų rūšis – 3 pilnų mėnesių mediana įprastą mėnesio dieną (atėmus, kas šį mėnesį jau sumokėta);
   tiekėjų sąskaitos – pagal terminą; algos ir mokesčiai – pagal žiniaraštį, kai jis yra. Vienkartinės rūšys (MB Smilefactor Lab, baldai) neprognozuojamos. */
const CF_SKIP=['MB Smilefactor Lab','Baldai ir įranga','Nepriskirta','Išmokos dalininkams'],CF_PLAN=['Mokesčiai (VMI)','Sodra ir PSD','Darbuotojų algos','Išmokos dalininkams','Žanetos alga'];
function cashFlow(days){days=days||90;BKSAL=null;const td=today(),cm=td.slice(0,7),end=dstr(new Date(Date.parse(td+'T12:00')+days*864e5)),B=bankBalAt(td);if(!B)return null;
 const med=a=>{const b=a.slice().sort((x,y)=>x-y);return b.length?b[Math.floor(b.length/2)]:0},dOf=(m,day)=>{const L=new Date(+m.slice(0,4),+m.slice(5),0).getDate();return m+'-'+String(Math.min(day,L)).padStart(2,'0')},addD=(d,n)=>dstr(new Date(Date.parse(d+'T12:00')+n*864e5));
 const EV=[],ev=(d,v,l,k)=>{if(d<td)d=addD(td,1);if(d<=end&&Math.abs(v)>0.5)EV.push({d,v:rnd(v),l,k})};
 const M3=[1,2,3].map(k=>mAdd(cm,-k)),months=[cm,mAdd(cm,1),mAdd(cm,2),mAdd(cm,3)];
 /* mokėjimo laikas pagal klientą */
 const pd={};db.invoices.filter(i=>i.paid&&i.paidAt&&i.date&&!isCashInv(i)).forEach(i=>{(pd[i.clientId]=pd[i.clientId]||[]).push((Date.parse(i.paidAt)-Date.parse(i.date))/864e5)});
 const lag=c=>Math.max(1,Math.round(med(pd[c]||[])||10)),lagAll=Math.max(1,Math.round(med(Object.values(pd).flat())||10));
 /* įplaukos: neapmokėtos sąskaitos */
 db.invoices.filter(i=>!i.paid&&!isCashInv(i)).forEach(i=>ev(addD(i.date||td,lag(i.clientId)),invTot(i),'Klinika: '+cn(i.clientId)+(i.rivNo?' '+i.rivNo:''),'in'));
 /* šio ir kitų mėnesių darbai (be grynųjų Imagytos) */
 const P=planData(cm),fcNow=P.reduce((a,u)=>a+u.fc,0)-db.invoices.filter(i=>periodOf(i)==cm).reduce((a,i)=>a+invTot(i),0);
 const cashShare=(()=>{const L=M3.map(m=>HIST_INV[m]&&m<HIST_TO?(HIST_INV[m]._gr||0)/Math.max(1,HIST_INV[m]._riv):0);return med(L)})();
 const avgInv=med(M3.map(m=>planData(m).reduce((a,u)=>a+u.inv,0)));
 ev(addD(dOf(cm,31),lagAll),Math.max(fcNow,avgInv)*(1-cashShare),fcNow>=avgInv?'Šio mėnesio darbai (prognozė, apmokės pavedimu)':'Šio mėnesio darbai (3 mėn. vidurkis – programoje įvesta mažiau)','in');
 [1,2].forEach(k=>{const m=mAdd(cm,k);ev(addD(dOf(m,31),lagAll),avgInv*(1-cashShare),mLabel(m)+' darbai (vidurkis)','in')});
 /* banko istorija pagal rūšis */
 const H={};(db.bank.tx||[]).filter(t=>t.d>=M3[2]+'-01').forEach(t=>{const R=bkRule(t);if(!R||R.cat=='Vidiniai pervedimai'||R.cat=='Dalininkų įnešimai'||R.cat=='Draudimo išmokos')return;if(R.kind=='int'&&t.a<0)return;if(R.cat=='Klinikų apmokėjimai')return;const k=R.cat,m=t.d.slice(0,7);const h=H[k]=H[k]||{m:{},days:[],dir:t.a>0?1:-1};h.m[m]=(h.m[m]||0)+t.a;h.days.push(+t.d.slice(8))});
 const plan=plannedRows(),planM=new Set(plan.map(x=>x.due.slice(0,7)));
 plan.filter(x=>!x.paid&&!x.rec).forEach(x=>ev(x.due,-x.v,x.l,'plan')); /* nuolatiniai (lizingai ir pan.) jau prognozuojami pagal banko istoriją */
 const apU=(db.ap||[]).filter(a=>!a.paid&&!a.noDebt&&!a.open);
 Object.entries(H).forEach(([k,h])=>{if(CF_SKIP.includes(k))return;const md=h.dir>0?M3.reduce((a,m)=>a+(h.m[m]||0),0)/3:med(M3.map(m=>h.m[m]||0));if(Math.abs(md)<1)return;const day=Math.round(med(h.days))||15;
  months.forEach(m=>{if(CF_PLAN.includes(k)&&planM.has(m))return;let v=md;if(m==cm)v=md-(h.m[cm]||0);
   const apK=apU.filter(a=>(a.cat||'Kita')==k&&(a.due||a.date||'').slice(0,7)<=m&&(m==cm||(a.due||a.date||'').slice(0,7)==m)).reduce((a,x)=>a+(+x.total||0),0);
   if(h.dir<0&&apK)v=Math.min(v,-apK);
   if(h.dir<0?v<0:v>0)ev(dOf(m,day),v,k+(m==cm?' (likusi šio mėn. dalis)':''),h.dir>0?'in':'rec')})});
 /* tiekėjų sąskaitos be istorijos rūšies */
 apU.filter(a=>!H[a.cat||'Kita']).forEach(a=>ev(a.due||addD(a.date||td,14),-(+a.total||0),'Tiekėjas: '+String(a.sup||'').replace(/["„“]/g,'')+' '+(a.no||''),'ap'));
 EV.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:b.v-a.v);let bal=B.v,min={v:bal,d:td};EV.forEach(e=>{bal=rnd(bal+e.v);e.bal=bal;if(bal<min.v)min={v:bal,d:e.d}});
 const po=H['Išmokos dalininkams'];const pout=po?Math.round(-M3.reduce((a,m)=>a+(po.m[m]||0),0)/3):0;
 return {start:B,EV,min,end:bal,lag:lagAll,cashShare,pout}}
/* ---- Pajamų riba 300 000 € (lengvatinis pelno mokesčio tarifas mažoms įmonėms) ----
   Skaičiuojama pagal sąskaitų datą (kaip Rivilėje): Rivilės pardavimai iki nurodytos datos + visos programoje išrašytos sąskaitos po jos, ir per kasą (grynieji Rivilėje irgi įtraukiami į pardavimus). */
const REV_LIM=300000;
/* Pajamų riba Mėnesio plane: tie patys skaičiai kaip „Pajamos“ skiltyje (limData) – vienas šaltinis */
function revHtml(){const y=today().slice(0,4),D=limData(y);if(!D.C)return '';const left=REV_LIM-D.now,pc=Math.min(100,D.now/REV_LIM*100),warn=left<REV_LIM*0.08;
 return `<h3 style="margin:18px 0 8px">Pajamų riba ${y} m.: 300 000 €</h3>
 <div class="cards"><div class="clk" onclick="tab='inc';limOpen='now';render()" title="Iš ko susideda – skiltyje „Pajamos ir 300 000 €“"><b>${eur(D.now)}</b><span>Išrašyta per ${y} m. (su grynaisiais)</span></div><div><b class="${left<0||warn?'red':''}">${left<0?'viršyta '+eur(-left):eur(left)}</b><span>${left<0?'Riba viršyta':'Dar galima išrašyti iki ribos'}</span></div></div>
 <div class="lbar" style="margin:2px 0 4px"><div style="width:${pc}%;background:${left<0?'var(--red)':warn?'#e0a100':'var(--ac)'}"></div></div>
 <p class="cap">Skaičiuojama pagal sąskaitų datą: Žanetos suma Rivilėje + vėliau programoje išrašytos sąskaitos. Išsamiau – skiltyje „Pajamos ir 300 000 €“.</p>`}
function cfHtml(){const C=cashFlow(90);if(!C)return '<p class="note">Pinigų srauto prognozei reikia įkelti banko išrašą.</p>';const td=today();
 const old=(Date.parse(td)-Date.parse(C.start.d))/864e5>3;
 const W=[];for(let k=0;k<13;k++){const a=dstr(new Date(Date.parse(td+'T12:00')+k*7*864e5)),b=dstr(new Date(Date.parse(td+'T12:00')+(k*7+6)*864e5));const L=C.EV.filter(e=>e.d>=a&&e.d<=b);const prev=k?W[k-1].end:C.start.v;
  W.push({a,b,inn:L.filter(e=>e.v>0).reduce((s,e)=>s+e.v,0),out:L.filter(e=>e.v<0).reduce((s,e)=>s+e.v,0),end:rnd(prev+L.reduce((s,e)=>s+e.v,0)),low:Math.min(prev,...L.map(e=>e.bal))})}
 const mx=Math.max(...W.map(w=>Math.abs(w.end)),Math.abs(C.start.v),1);
 return `<h3 style="margin:18px 0 8px">Pinigų srautas banke – 90 dienų prognozė</h3>
 <div class="cards"><div><b>${eur(C.start.v)}</b><span>Banke dabar (išrašas iki ${esc(C.start.d)})</span></div><div><b class="${C.min.v<0?'red':''}">${eur(C.min.v)}</b><span>Mažiausiai bus ${esc(C.min.d)}</span></div><div><b class="${C.end<0?'red':''}">${eur(C.end)}</b><span>Po 90 dienų</span></div></div>
 ${old?`<p class="note red" style="margin:0 0 8px">Banko išrašas senesnis nei 3 dienos – įkelkite naują skiltyje „Bankas“, kad prognozė būtų tiksli.</p>`:''}
 ${C.min.v<0?`<p class="note red" style="margin:0 0 8px"><b>Dėmesio:</b> ${esc(C.min.d)} pinigų banke gali pritrūkti ${eur(-C.min.v)}. Paspauskite savaitę, kad pamatytumėte, kas tą savaitę mokama.</p>`:''}
 <div class="wrap"><table><tr><th>Savaitė</th><th class="r">Įplaukos</th><th class="r">Išmokos</th><th class="r">Pabaigoje</th><th style="min-width:160px"></th></tr>
 ${W.map((w,i)=>`<tr style="cursor:pointer" class="${cfw===i?'on':''}" onclick="cfw=cfw===${i}?-1:${i};render()"><td class="nw">${w.a.slice(5)} – ${w.b.slice(5)}</td><td class="r nw">${w.inn?'+'+eur(w.inn):'—'}</td><td class="r nw">${w.out?eur(w.out):'—'}</td><td class="r nw"><b class="${w.low<0?'red':''}">${eur(w.end)}</b>${w.low<0&&w.low<w.end?`<br><small class="red">žemiausiai ${eur(w.low)}</small>`:''}</td><td><div class="pbar" style="margin:0"><span style="width:${Math.min(100,Math.abs(w.end)/mx*100)}%;background:${w.end<0?'var(--red)':'var(--ac)'}"></span></div></td></tr>
  ${cfw===i?`<tr><td colspan="5"><table>${C.EV.filter(e=>e.d>=w.a&&e.d<=w.b).map(e=>`<tr><td class="nw">${e.d.slice(5)}</td><td class="w">${esc(e.l)}</td><td class="r nw ${e.v<0?'':'mu'}">${e.v>0?'+':''}${eur(e.v)}</td><td class="r nw mu">${eur(e.bal)}</td></tr>`).join('')||'<tr><td class="mu">Šią savaitę nieko nenumatyta</td></tr>'}</table></td></tr>`:''}`).join('')}</table></div>
 <p class="cap">Prognozė: klinikų sąskaitos apmokamos vidutiniškai per ${C.lag} d.; šio mėnesio darbai išrašomi mėn. pabaigoje; pasikartojančios išlaidos – 3 mėnesių mediana, kitos įplaukos (subsidijos, grynųjų įnešimai) – 3 mėnesių vidurkis, įprastą mėnesio dieną; algos ir mokesčiai – pagal žiniaraštį; tiekėjų sąskaitos – pagal terminą. Grynieji (pvz. Imagytos ~${Math.round(C.cashShare*100)} %) į banką neįskaičiuoti. Vienkartinės išlaidos neprognozuojamos.${C.pout>0?` <b>Išmokos sau neįskaičiuotos</b> (per pastaruosius 3 mėn. vidutiniškai ${eur(C.pout)}/mėn.) – tai jūsų sprendimas; prognozė rodo, kiek galima išsimokėti neperžengiant nulio.`:''}</p>`}
let cfw=-1;
function workDays(a,b){let n=0;const d=new Date(a+'T12:00');const e=new Date(b+'T12:00');while(d<=e){const x=dstr(d),w=d.getDay();if(w&&w<6&&!isHol(x))n++;d.setDate(d.getDate()+1)}return n}
function planData(m){const cm=today().slice(0,7),cur=m==cm,end=m+'-31',v=vitId(),P=parts();
 const net=o=>total(o)-vFee(o),inv_=o=>{if(!o.invoiceId)return false;const i=inv(o.invoiceId);return i&&periodOf(i)==m};
 const fin=o=>!o.invoiceId&&inLab(o)&&o.stage==STG.DEL&&o.due&&o.due<=end;
 const per=t=>{const L=db.orders.filter(o=>o.techId==t.id);const I=L.filter(inv_),D=cur?L.filter(o=>!o.invoiceId&&done(o.status)):[],G=cur?L.filter(fin):[];
  const pl=L2=>L2.reduce((a,o)=>a+plQ(o),0);
  return {t,inv:I.reduce((a,o)=>a+net(o),0),dn:D.reduce((a,o)=>a+net(o),0),go:G.reduce((a,o)=>a+net(o),0),plI:pl(I),plF:pl(I)+pl(D)+pl(G),q:+t.payQuota||0,base:+t.payBase||0,pct:+t.payPct||0,
   later:cur?L.filter(o=>!o.invoiceId&&!done(o.status)&&!fin(o)).reduce((a,o)=>a+net(o),0):0}};
 /* vidutinės išlaidos */
 const E=expRows(),full=[1,2,3].map(k=>mAdd(m,-k)),avg=pid=>{/* vienas šaltinis su „Mano mėnuo“: reguliarios išlaidos + lizingai/EBITUM pagal grafikus (be vienkartinių) */const n=BAL_P.find(x=>bkWho(x)==pid);if(n&&typeof mmBE=='function'){try{return Math.round(mmBE({n,pid,A:mmAvg(m,pid,E)}).exp)}catch(e){}}return Math.round(E.filter(x=>full.includes(x.m)).reduce((a,x)=>a+(x.al[pid]||0),0)/3)};
 const fees={};db.orders.forEach(o=>{const f=vFee(o);if(!f||!v)return;const ok=inv_(o)||(cur&&(!o.invoiceId&&done(o.status)||fin(o)));if(ok)fees[v]=(fees[v]||0)+f});
 return P.map(M=>{const mem=[M,...db.techs.filter(x=>x.masterId==M.id)].map(per);const h=histOf(m,M.id);if(h!=null){mem.forEach((r,i)=>{r.inv=0;r.plI=r.plF=0;if(i)r.inMaster=1});mem[0].inv=h;mem[0].hist=1}const S=k=>mem.reduce((a,x)=>a+x[k],0);
  const inc=S('inv')+(M.id==v?(fees[v]||0)*0:0),fc=S('inv')+S('dn')+S('go');
  return {M,mem,inv:S('inv'),fc,later:S('later'),be:avg(M.id),goal:+((db.fin.goals||{})[M.id])||0,vfee:M.id==v?fees[v]||0:0,hist:h!=null}})}
const gen=n=>String(n).split(' ')[0].replace(/as$/,'o').replace(/is$/,'io').replace(/us$/,'aus');
function planHtml(){const cm=today().slice(0,7);if(!km)km=cm;const m=km,cur=m==cm,D=planData(m);if(pu!='*'&&!D.some(x=>x.M.id==pu))pu='*';const me=pu=='*'?null:D.find(x=>x.M.id==pu);
 const wdAll=workDays(m+'-01',m+'-31'),wdLeft=cur?workDays(today(),m+'-31'):0,wdGone=wdAll-wdLeft;
 const pct=(a,b)=>b?Math.round(a/b*100):0,bar=(v,b,g)=>{const mx=Math.max(v,b,g,1);return `<div class="pbar" title="Prognozė ${eur(v)}"><span style="width:${Math.min(100,v/mx*100)}%;background:${v>=Math.max(b,g||0)?'var(--ac)':v>=b?'#d9a400':'var(--red)'}"></span>${b?`<i style="left:${b/mx*100}%" title="Nuostolio riba ${eur(b)}"></i>`:''}${g?`<i class="g" style="left:${g/mx*100}%" title="Tikslas ${eur(g)}"></i>`:''}</div>`};
 const goalIn=x=>`<input type="number" min="0" step="100" value="${x.goal||''}" placeholder="—" style="width:90px" onchange="db.fin.goals=db.fin.goals||{};db.fin.goals['${x.M.id}']=+this.value||0;save();render()">`;
 const res=x=>x.fc-x.be;
 /* Mano komanda detaliai */
 const pay=r=>{if(!r.q||r.inMaster)return '';const n=r.plF,over=Math.max(0,n-r.q);return `${n} / ${r.q} plokšt.${n<r.q?` <b class="red">trūksta ${r.q-n}</b>`:over?` <span class="mu">+${over} virš normos</span>`:' ✓'}`};
 const need=me?Math.max(0,Math.max(me.be,me.goal)-me.fc):0;
 const rowP=r=>r.inMaster?`<tr class="mu"><td>${esc(r.t.name)}</td><td colspan="9"><small>šio mėnesio duomenys – meistro eilutėje</small></td></tr>`:`<tr><td><b>${esc(r.t.name)}</b>${r.hist&&db.techs.some(x=>x.masterId==r.t.id)?' <small class="mu">(su darbuotojais)</small>':''}${r.t.masterId?'':' <small class="mu">(dalininkas)</small>'}${r.t.masterId&&!r.base&&!r.q?` <a href="#" onclick="editTech('${r.t.id}');return false" class="red"><small>įrašyti algą ir normą</small></a>`:''}</td><td class="r nw">${eur(r.inv)}</td>${cur?`<td class="r nw">${eur(r.dn)}</td><td class="r nw">${eur(r.go)}</td>`:''}<td class="r nw"><b>${eur(r.inv+r.dn+r.go)}</b></td><td class="nw">${pay(r)||'—'}</td>${cur?`<td class="r nw mu">${r.later?eur(r.later):'—'}</td>`:''}</tr>`;
 const thP=`<tr><th>Kas</th><th class="r">Išrašyta</th>${cur?'<th class="r">Atlikta, dar neišrašyta</th><th class="r">Atiduos iki mėn. galo</th>':''}<th class="r">${cur?'Prognozė':'Iš viso'}</th><th>Plokštelės / norma</th>${cur?'<th class="r">Vėlesni darbai</th>':''}</tr>`;
 const meRows=me?me.mem.map(rowP).join(''):'';
 const S=k=>me?me.mem.reduce((a,x)=>a+x[k],0):0;
 const team=!me?'':`<h3 style="margin:16px 0 8px">${me.mem.length>1?esc(gen(me.M.name))+' komanda: '+me.mem.map(r=>esc(r.t.name.split(' ')[0])).join(', '):esc(me.M.name)} – ${esc(mLabel(m))}</h3>
 <div class="cards"><div><b>${eur(me.fc)}</b><span>${cur?'Prognozė mėnesiui':'Išrašyta už mėnesį'}</span></div><div><b>${eur(me.be)}</b><span>Nuostolio riba (vid. išlaidos/mėn.) <a href="#" onclick="tab='exp';exBy='part';exCat='${me.M.id}';render();return false">iš ko?</a></span></div><div><b>${me.goal?eur(me.goal):'—'}</b><span>Mano tikslas ${goalIn(me)}</span></div><div><b class="${res(me)<0?'red':''}">${res(me)>=0?'+':''}${eur(res(me))}</b><span>${cur?'Mėnesio rezultatas, jei prognozė pasitvirtins':'Rezultatas (išrašyta − riba)'}</span></div>${cur?`<div><b class="${need?'red':''}">${need?eur(need):'✓'}</b><span>${need?`Dar trūksta iki ${me.goal>me.be?'tikslo':'ribos'} · ${wdLeft} d. d. (${eur(need/Math.max(1,wdLeft))}/d.)`:'Prognozė pasiekia tikslą'}</span></div>`:''}</div>
 ${bar(me.fc,me.be,me.goal)}
 <div class="wrap"><table>${thP}${meRows}
 <tr class="tot"><th>Komanda</th><th class="r nw">${eur(S('inv'))}</th>${cur?`<th class="r nw">${eur(S('dn'))}</th><th class="r nw">${eur(S('go'))}</th>`:''}<th class="r nw">${eur(me.fc)}</th><th></th>${cur?`<th class="r nw">${eur(S('later'))}</th>`:''}</tr></table></div>
 <p class="cap">Padaryta = išrašyta klinikoms už šį darbų mėnesį (kaip skaičiuojamos Rimos plokštelės). ${cur?`Prognozė prideda atliktus, dar neišrašytus darbus ir darbus, kurių atidavimas suplanuotas iki ${m}-${String(new Date(+m.slice(0,4),+m.slice(5),0).getDate()).padStart(2,'0')}. „Vėlesni darbai“ – gaminami, bet atiduos vėliau (CO, CO2, pas kliniką). Praėjo ${wdGone} iš ${wdAll} darbo dienų.`:''} Nuostolio riba – vidutinės ${esc(gen(me.M.name))} dalies reguliarios išlaidos per mėnesį (algos su mokesčiais, medžiagos, nuoma, kuras ir kt. – 3 mėn. vidurkis; lizingai ir EBITUM – pagal grafikus; be vienkartinių pirkinių ir be išmokų sau). Tas pats skaičius kaip „Mano mėnuo“. Skaičiuojami tik programoje įvesti užsakymai.</p>
 ${(()=>{const r=balCalc(cm<balStart?balStart:cm);const n=BAL_P.find(x=>bkWho(x)==me.M.id);return n?`<p style="margin:10px 0">Dabartinis ${esc(gen(n))} einamasis balansas: <b>${eur(r.bal[n])}</b>, likutis po 32 %: <b>${eur(r.lik[n])}</b>. ${cur?`Jei mėnesio prognozė pasitvirtins, šį mėnesį balansas ${res(me)>=0?'paaugs':'sumažės'} maždaug <b>${eur(Math.abs(res(me)))}</b> (kai klinikos sumokės).`:''} <a href="#" onclick="tab='fin';render();return false">Daugiau – „Dalininkai“ →</a></p>`:''})()}`;
 /* visa įmonė */
 const T=k=>D.reduce((a,x)=>a+x[k],0);
 const co=me?'':(()=>{const fc=T('fc'),be=T('be'),gl=T('goal'),need=Math.max(0,Math.max(be,gl)-fc),res=fc-be;
  const bm=cm<balStart?balStart:cm,B=balCalc(bm),bal=BAL_P.reduce((a,n)=>a+(B.bal[n]||0),0),lik=BAL_P.reduce((a,n)=>a+(B.lik[n]||0),0);
  const Rc=recCalc(),rec=BAL_P.reduce((a,n)=>a+Rc[n].bank+Rc[n].cash,0),A=apDue(),ap=Object.values(A).reduce((a,v)=>a+v,0);
  const bk=bankBalAt(today());
  const allP=D.flatMap(x=>x.mem),SP=k=>allP.reduce((a,r)=>a+r[k],0);
  return `<h3 style="margin:16px 0 8px">Visa laboratorija – ${esc(mLabel(m))}</h3>
  <div class="cards"><div><b>${eur(fc)}</b><span>${cur?'Prognozė mėnesiui':'Išrašyta už mėnesį'}</span></div><div><b>${eur(be)}</b><span>Nuostolio riba (visų vid. išlaidos/mėn.)</span></div><div><b>${gl?eur(gl):'—'}</b><span>Tikslų suma</span></div><div><b class="${res<0?'red':''}">${res>=0?'+':''}${eur(res)}</b><span>${cur?'Mėnesio rezultatas pagal prognozę':'Rezultatas (išrašyta − riba)'}</span></div>${cur?`<div><b class="${need?'red':''}">${need?eur(need):'✓'}</b><span>${need?`Trūksta · ${wdLeft} d. d. (${eur(need/Math.max(1,wdLeft))}/d.)`:'Prognozė pasiekia ribą ir tikslus'}</span></div>`:''}</div>
  ${bar(fc,be,gl)}
  ${revHtml()}
  <h3 style="margin:18px 0 8px">Pinigai dabar</h3>
  <div class="cards"><div class="clk" onclick="tab='bank';render()"><b>${bk?eur(bk.v):'—'}</b><span>Banke${bk?' ('+esc(bk.d)+')':''}</span></div><div class="clk" onclick="tab='fin';render()"><b>${eur(bal)}</b><span>Dalininkų einamieji balansai kartu</span></div><div class="clk" onclick="tab='fin';render()"><b>${eur(lik)}</b><span>Atėmus mokėtinus mokesčius (32 %)</span></div><div class="clk" onclick="tab='inc';render()"><b>${eur(rec)}</b><span>Klinikos dar skolingos</span></div><div class="clk" onclick="tab='ap';render()"><b>−${eur(ap)}</b><span>Skolingi tiekėjams</span></div></div>
  ${cfHtml()}
  <h3 style="margin:18px 0 8px">Kiekvienas žmogus</h3><div class="wrap"><table>${thP}${D.map(x=>x.mem.map(rowP).join('')).join('')}
  <tr class="tot"><th>Visa laboratorija</th><th class="r nw">${eur(SP('inv'))}</th>${cur?`<th class="r nw">${eur(SP('dn'))}</th><th class="r nw">${eur(SP('go'))}</th>`:''}<th class="r nw">${eur(fc)}</th><th></th>${cur?`<th class="r nw">${eur(SP('later'))}</th>`:''}</tr></table></div>
  <p class="cap">Padaryta = išrašyta klinikoms už darbų mėnesį. ${cur?`Prognozė prideda atliktus, dar neišrašytus darbus ir atidavimus iki mėn. galo. Praėjo ${wdGone} iš ${wdAll} darbo dienų.`:''} Skaičiuojami tik programoje įvesti užsakymai. Kortelės „Pinigai dabar“ – paspaudžiamos.</p>`})();
 const all=`<h3 style="margin:22px 0 8px">${me?'Visa laboratorija':'Pagal dalininkus'} – ${esc(mLabel(m))}</h3><div class="wrap"><table><tr><th>Vienetas</th><th class="r">Išrašyta</th><th class="r">${cur?'Prognozė':'Iš viso'}</th><th class="r">Nuostolio riba</th><th class="r">Tikslas</th><th class="r">Rezultatas</th><th style="min-width:160px">Eiga</th></tr>
 ${D.map(x=>`<tr class="${x.M.id==pu?'on':''}" style="cursor:pointer" onclick="if(event.target.tagName!='INPUT'){pu='${x.M.id}';render();scrollTo(0,0)}"><td><b>${esc(x.M.name)}</b>${x.mem.length>1?`<br><small class="mu">su ${x.mem.slice(1).map(r=>esc(r.t.name.split(' ')[0])).join(', ')}</small>`:''}</td><td class="r nw">${eur(x.inv)}</td><td class="r nw"><b>${eur(x.fc)}</b></td><td class="r nw">${eur(x.be)}</td><td class="r nw">${goalIn(x)}</td><td class="r nw"><b class="${res(x)<0?'red':''}">${res(x)>=0?'+':''}${eur(res(x))}</b></td><td>${bar(x.fc,x.be,x.goal)}</td></tr>`).join('')}
 <tr class="tot"><th>Iš viso</th><th class="r nw">${eur(T('inv'))}</th><th class="r nw">${eur(T('fc'))}</th><th class="r nw">${eur(T('be'))}</th><th class="r nw">${eur(T('goal'))}</th><th class="r nw">${eur(T('fc')-T('be'))}</th><th></th></tr></table></div>
 <p class="cap">Spauskite eilutę, kad pamatytumėte to dalininko planą viršuje. Kiekvienas meistras skaičiuojamas su savo darbuotojais. Sumos be Vitoldo dalies nuo kitų technikų darbų (ji priskiriama Vitoldui, kaip pajamose). Juosta: žalia – prognozė virš tikslo ir ribos, geltona – virš ribos, raudona – žemiau ribos; brūkšniai – riba ir tikslas.</p>`;
 const histN=D.some(x=>x.hist)?`<p class="note" style="margin:0 0 10px">📚 ${esc(mLabel(m))} – duomenys iš Rivilės pardavimų ir Žanetos pajamų lentelių (programa pradėta naudoti nuo 2026-11). Rimos ir Klaudijaus darbai šiuose mėnesiuose atskirai nežinomi – jie Mato eilutėje. Rivilėje už šį mėnesį išrašyta ${eur(HIST_INV[m]._riv)}${HIST_INV[m]._gr?`, iš jų Imagytos grynųjų sąskaitos ${eur(HIST_INV[m]._gr)} (padalintos apytiksliai)`:''}.</p>`:'';
 const yr=(()=>{const y=m.slice(0,4),M=[...Array(12)].map((_,i)=>y+'-'+String(i+1).padStart(2,'0')).filter(x=>x<=cm&&(HIST_INV[x]||x>=HIST_TO));if(!M.length)return '';
  const V=M.map(x=>{const P=planData(x);return {x,P,t:P.reduce((a,u)=>a+(x==cm?u.fc:u.inv),0)}});const mx=Math.max(...V.map(v=>v.t),1);
  return `<h3 style="margin:22px 0 8px">Išrašyta per ${y} m. pagal mėnesius</h3><div class="wrap"><table><tr><th>Mėnuo</th>${D.map(u=>`<th class="r">${esc(u.M.name.split(' ')[0])}</th>`).join('')}<th class="r">Iš viso</th><th style="min-width:140px"></th></tr>
  ${V.map(v=>`<tr class="${v.x==m?'on':''}" style="cursor:pointer" onclick="km='${v.x}';render();scrollTo(0,0)"><td class="nw">${esc(mLabel(v.x).replace(/^\d{4} m\. /,''))}${v.x==cm?' <small class="mu">(prognozė)</small>':HIST_INV[v.x]&&v.x<HIST_TO?' <small class="mu">📚</small>':''}</td>${v.P.map(u=>`<td class="r nw">${eur(v.x==cm?u.fc:u.inv)}</td>`).join('')}<td class="r nw"><b>${eur(v.t)}</b></td><td><div class="pbar" style="margin:0"><span style="width:${v.t/mx*100}%;background:var(--ac)"></span></div></td></tr>`).join('')}
  <tr class="tot"><th>Iš viso</th>${D.map((u,i)=>`<th class="r nw">${eur(V.reduce((a,v)=>a+(v.x==cm?v.P[i].fc:v.P[i].inv),0))}</th>`).join('')}<th class="r nw">${eur(V.reduce((a,v)=>a+v.t,0))}</th><th></th></tr></table></div>
  <p class="cap">📚 – iki programos (Rivilė + Žanetos lentelės). Spauskite mėnesį, kad pamatytumėte jo detales viršuje.</p>`})();
 return `<div class="bar"><span class="chips"><button class="chip ${pu=='*'?'on':''}" onclick="pu='*';render()">🏢 Visa laboratorija</button>${D.map(x=>`<button class="chip ${x.M.id==pu?'on':''}" onclick="pu='${x.M.id}';render()">${esc(x.M.name.split(' ')[0])}${x.mem.length>1?' + '+x.mem.slice(1).map(r=>esc(r.t.name.split(' ')[0])).join(', '):''}</button>`).join('')}</span><span class="sp"></span><label>Darbų mėnuo <input type="month" value="${m}" onchange="km=this.value||km;render()"></label>${!cur?` <button class="g" onclick="km='';render()">Šis mėnuo</button>`:''}</div>${histN}${co}${team}${all}${me?'':yr}`}

/* Vienetai pagal dabartinį etapą: šaukštų etape gaminami tik šaukštai, vėlesniuose etapuose šaukštai nebeskaičiuojami */
const unitsOf=o=>stageItems(o).reduce((s,x)=>s+x.i.qty,0)||1;
function calDays(n,off){const t=new Date();t.setHours(12,0,0,0);t.setDate(t.getDate()-(t.getDay()+6)%7+off*7);return Array.from({length:n},(_,i)=>{const x=new Date(t);x.setDate(t.getDate()+i);return{d:dstr(x),w:['Pr','An','Tr','Kt','Pn','Št','Sk'][i%7],n:x.getDate(),m:x.getMonth()+1,we:i%7>4}})}
const ev=(o,showDate)=>`<div class="ev ${late(o)?'lt':''}" onclick="evOpen('${o.id}')" title="${esc(o.num+' · '+o.patient+' · '+cno(o))}">${o.num?`<span class="evn">${esc(o.num)}</span>`:''}<b>${esc(o.stage||'Etapas nenustatytas')}</b>${stDesc2(o.stage)?` <span class="mu">${esc(stDesc2(o.stage))}</span>`:''} <span>${unitsOf(o)} vnt.</span><small class="sti">${esc(stItemsTxt(o))}</small>${showDate?` <span class="mu">${o.due||'be termino'}</span>`:''}<small>${o.dueTime?'<b>'+esc(o.dueTime)+'</b> · ':''}${esc(cno(o))}</small></div>`;
/* Paspaudus darbą kalendoriuje: trumpa kortelė su veiksmais (baigti etapą, keisti užsakymą) */
function evOpen(id){const o=db.orders.find(x=>x.id==id);if(!o)return;const d=$('#dlg'),l=lastH(o);
 const btn=labSt(o.status)&&o.stage?`<button onclick="evAct('${id}','done')">${o.stage==STG.DEL?'✓ Baigta (atiduota)':'✓ Etapas atiduotas klinikai'}</button>`
  :o.status=='Pas kliniką'?`<button onclick="evAct('${id}','ret')">↩ Grįžo iš klinikos</button>`:done(o.status)?`<button class="g" onclick="evAct('${id}','corr')">Korekcija</button>`:'';
 d.innerHTML=`<h3>${esc(o.num)} · ${esc(o.patient)}</h3><p class="note" style="margin-top:-6px">${esc(cno(o))}${o.extNo?' · '+esc(o.extNo):''} · ${esc(tn(o.techId))}</p>
 <p style="margin:6px 0"><b>${esc(o.stage||'Etapas nenustatytas')}</b>${stDesc2(o.stage)?' <span class="mu">'+esc(stDesc2(o.stage))+'</span>':''}${o.due?` · terminas <b class="${late(o)?'red':''}">${o.due}${o.dueTime?' '+esc(o.dueTime):''}</b>`:''}</p>
 <p style="margin:6px 0">${esc(stItemsTxt(o)||worksTxt(o))}</p>${o.notes?`<p class="note">📝 ${esc(o.notes)}</p>`:''}${l.s?`<p class="note">Ankstesnis etapas: ${esc(l.s)} (${l.d})</p>`:''}
 <div class="bt" style="flex-wrap:wrap">${btn}<button class="g" onclick="evAct('${id}','edit')">Atidaryti / keisti</button><button class="g" onclick="$('#dlg').close()">Uždaryti</button></div>`;
 d.onclose=null;if(!d.open)d.showModal()}
function evAct(id,a){const d=$('#dlg');d.close();setTimeout(()=>{if(a=='done')stageDone(id);else if(a=='ret')pickStage(id,'ret');else if(a=='corr')pickStage(id,'corr');else editOrder(id)},0)}
function vTechs(){
 if(!db.techs.length)return '<div class="bar"><span class="sp"></span><button onclick="editTech()">Naujas technikas</button></div><div class="wrap"><div class="empty">Pridėkite dantų technikus, kad galėtumėte juos priskirti užsakymams.</div></div>';
 if(myTechs()&&!myTechs().includes(ttab))ttab=myTechs()[0];if(ttab!='*'&&!db.techs.some(t=>t.id==ttab))ttab=db.techs[0].id;
 const chips=db.techs.map(t=>{const n=db.orders.filter(o=>inLab(o)&&o.techId==t.id).length;return `<button class="chip ${t.id==ttab?'on':''}" onclick="ttab='${t.id}';tw=0;tcf='';render()">${esc(t.name)} <small>${n}</small></button>`}).join('')+`<button class="chip ${ttab=='*'?'on':''}" onclick="ttab='*';tcf='';render()">Visi technikai</button>`;
 const head=`<div class="bar"><div class="chips">${chips}</div><span class="sp"></span><button class="g" onclick="editTech()">Naujas technikas</button></div>`;
 if(ttab=='*')return head+vTechsAll();
 return head+techCal(db.techs.find(t=>t.id==ttab));
}
function techCal(t){
 const A=db.orders.filter(o=>inLab(o)&&o.techId==t.id),td=today(),lim=t.lim||5;
 const days=calDays(28,tw),last=days[27].d,first=days[0].d;
 const lt=A.filter(late),nd=A.filter(o=>!o.due),later=A.filter(o=>o.due>last).length;
 let weeks='';
 for(let w=0;w<4;w++){
  const ws=days.slice(w*7,w*7+7);
  weeks+=`<div class="wkh">${ws[0].m}-${String(ws[0].n).padStart(2,'0')} … ${ws[6].m}-${String(ws[6].n).padStart(2,'0')}</div><div class="cal">`+ws.map(x=>{
   const L=A.filter(o=>o.due==x.d).sort((a,b)=>(a.stage||'').localeCompare(b.stage||'','lt')||cn(a.clientId).localeCompare(cn(b.clientId),'lt'));
   const u=L.reduce((s,o)=>s+unitsOf(o),0);
   return `<div class="dc ${x.we?'we':''} ${x.d==td?'tdy':''} ${L.length>lim?'hot':L.length==lim?'full':''}"><div class="dh"><b>${x.w} ${String(x.m).padStart(2,'0')}-${String(x.n).padStart(2,'0')}</b><span class="dn">${L.length?L.length+' užs. · '+u+' vnt.':''}</span></div>${L.map(o=>ev(o)).join('')}</div>`}).join('')+'</div>';
 }
 const st=(sep)=>A.reduce((s,o)=>s+unitsOf(o),0);
 const C=atClinic(t.id);
 const tcd=(f,v,l)=>tglCard('tcf',tcf,f,v,l);
 const TL={lab:[A,'laboratorijoje'],cl:[C,'pas kliniką'],late:[lt,'vėluoja'],nd:[nd,'be termino']};
 return `<div class="cards">${tcd('lab',A.length,`Darbų laboratorijoje (${st()} vnt.)`)}${tcd('cl',C.length,'Pas kliniką, laukiama grįžtant')}${tcd('late',lt.length,'Vėluoja')}${tcd('nd',nd.length,'Be termino')}<div class="clk" onclick="editTech('${t.id}')"><b>${lim}</b><span>Dienos riba – spauskite keisti</span></div></div>
 ${tcf&&TL[tcf]?ordList(TL[tcf][0],esc(t.name)+' · '+TL[tcf][1],"tcf=''"):''}
 ${lt.length?`<div class="lateb"><b class="red">Vėluoja (${lt.length})</b><div class="evs">${lt.sort((a,b)=>a.due>b.due?1:-1).map(o=>ev(o,true)).join('')}</div></div>`:''}
 ${nd.length?`<div class="lateb" style="border-color:var(--bd)"><b>Be termino (${nd.length})</b><div class="evs">${nd.map(o=>ev(o,true)).join('')}</div></div>`:''}
 ${C.length?`<details class="lateb" style="border-color:var(--bd)" open><summary>Pas kliniką, laukiama grįžtant kitam etapui (${C.length})</summary><div class="evs">${C.map(clinicEv).join('')}</div><p class="note" style="margin:6px 0 0">Kai darbas grįžta iš klinikos, spauskite jį ir pasirinkite kitą etapą bei datą.</p></details>`:''}
 <div class="bar"><button class="g" onclick="tw--;render()">‹ Ankstesnė savaitė</button><button class="g" onclick="tw=0;render()">Šiandien</button><button class="g" onclick="tw++;render()">Kita savaitė ›</button><span class="sp"></span>${later?`<span class="note" style="margin:0">Vėlesnių darbų už šio laikotarpio: ${later}</span>`:''}</div>
 ${weeks}
 <p class="note">Kiekviename langelyje: etapas, darbų vienetai ir klinika. Spustelėkite įrašą, kad atvertumėte užsakymą. Raudona dienos riba reiškia, kad užsakymų per daug.</p>
 <div style="margin-top:8px"><button class="g" onclick="editTech('${t.id}')">Keisti techniką</button> <button class="d" onclick="delTech('${t.id}')">Trinti techniką</button></div>`;
}
function editTech(id){const t=id?db.techs.find(x=>x.id==id):{id:uid(),name:'',lim:5,masterId:''};
 const hasEmp=id&&db.techs.some(x=>x.masterId==id),ops=[['','— nėra (pats meistras / savarankiškas) —']].concat(hasEmp?[]:db.techs.filter(x=>x.id!=t.id&&!x.masterId).map(x=>[x.id,x.name]));
 form(id?'Technikas':'Naujas technikas',[['name','Vardas, pavardė'],['masterId','Dirba po meistru (darbuotojo darbai ataskaitose įskaitomi meistrui)','sel',ops],['lim','Kiek darbų per dieną jis spėja (riba įspėjimui)','number'],['payBase','Atlyginimas: fiksuota alga per mėnesį, € į rankas (0, jei nemokama pagal plokšteles)','number'],['payQuota','Plokštelinių protezų norma per mėnesį už fiksuotą algą (0: nesiskaičiuoja)','number'],['payPct','Priedas už kiekvieną plokštelę virš normos, % nuo jos kainos (prieš mokesčius)','number'],['cashPct','Nuo jo dalies grynųjų atidedama mokesčiams, % (įnešama į banką; 0, jei neatidedama)','number'],['email','El. paštas prisijungimui prie programėlės (mato tik savo užsakymus; tuščia – neprisijungia)']],t,w=>{w.cashPct=Math.max(0,Math.min(100,+w.cashPct||0));if(!w.name.trim())return 'Įveskite vardą.';w.payBase=Math.max(0,+w.payBase||0);w.payQuota=Math.max(0,Math.round(+w.payQuota||0));w.payPct=Math.max(0,+w.payPct||0);w.lim=Math.max(1,Math.round(+w.lim||5));w.masterId=w.masterId||'';w.email=mail(w.email);if(w.email&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(w.email))return 'Neteisingas el. pašto adresas.';Object.assign(t,w);if(!id)db.techs.push(t)})}
function delTech(id){if(db.orders.some(o=>o.techId==id))return alert('Šis technikas turi užsakymų, jo ištrinti negalima.');ask('Ištrinti techniką?',()=>{db.techs=db.techs.filter(t=>t.id!=id);save();render()})}

