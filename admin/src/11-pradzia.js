
/* ---- Pradžia: kas šiandien svarbu (vienas lapas) ir paieška per visus duomenis ----
   Šiame faile – tik funkcijos ir var (jis surenkamas po paleidimo kodo, todėl const/let čia negalima). */
var gq='';
function hGo(t,pre){if(pre=='late'||pre=='today')ocard=pre;if(pre=='debt'){sf={per:'',from:'',to:'',c:'',m:''};aq='';acard='u'}tab=t;render();scrollTo(0,0)}
function hSafe(f){try{return f()}catch(e){console.warn('Pradžia',e);return ''}}
function homeData(){
 const td=today(),tm=dstr(new Date(Date.now()+864e5)),wk=dstr(new Date(Date.now()+7*864e5));
 const A=db.orders.filter(o=>!o.invoiceId);
 const L=A.filter(o=>late(o)&&!needConf(o)),T=A.filter(o=>labSt(o.status)&&o.due==td&&!late(o)),D=A.filter(o=>done(o.status));
 const W=A.filter(o=>!done(o.status)&&o.status!='Pas kliniką'&&o.due&&o.due<=tm).sort((a,b)=>{const x=(a.due||'')+(hSafe(()=>dueHM(a))||'99'),y=(b.due||'')+(hSafe(()=>dueHM(b))||'99');return x<y?-1:x>y?1:0});
 const apNs=(db.ap||[]).filter(a=>!a.open&&!a.paid&&a.sp=='man'&&!Object.keys(a.split||{}).length);
 return {td,tm,wk,A,L,T,D,W,apNs}}
function homePay(wk){const I=apInd(),out=[];
 (db.ap||[]).filter(a=>!a.paid&&!a.inst&&!a.noDebt&&(!a.open||apOpenOk(a,I))).forEach(a=>out.push({d:a.due||'',l:String(a.sup).replace(/["„“]/g,'')+(a.open?'':' '+(a.no||'')),v:+a.total||0,go:`apEdit('${a.id}')`,ap:a}));
 hSafe(()=>plannedRows().filter(x=>!x.paid).forEach(x=>out.push({d:x.due,l:x.l,v:x.v,go:"hGo('fin')",pl:x})));
 out.sort((a,b)=>(a.d||'9')<(b.d||'9')?-1:1);
 const td=today(),soon=out.filter(x=>x.d&&x.d>=td&&x.d<=wk),od=out.filter(x=>x.d&&x.d<td);return {all:out,soon,od,sum:rnd(soon.reduce((s,x)=>s+x.v,0)),osum:rnd(od.reduce((s,x)=>s+x.v,0))}}
/* Banko būklė: paskutinė operacija išraše, kiek jam dienų ir kiek klinikos sumokėjo po jo (pagal pažymėtas sąskaitas) */
function bankState(){const t=(db.bank.tx||[]).reduce((m,x)=>x.d>m?x.d:m,'');if(!t)return null;const B=bankBalAt(t),days=Math.round((new Date(today())-new Date(B.d))/864e5),L=db.invoices.filter(i=>i.paid&&!isCashInv(i)&&(i.paidAt||'')>B.d);
 return {v:B.v,d:B.d,days,old:days>3,inn:rnd(L.reduce((a,i)=>a+invTot(i),0))}}
/* Kas prašosi vadovo sprendimo: tik tai, ką reikia nuspręsti ar padaryti, svarbiausia viršuje */
function decisions(){const out=[],y=today().slice(0,4),add=(c,t,s,go,l)=>out.push({c,t,s,go,l}),B=hSafe(bankState),D=hSafe(()=>limData(y)),P=hSafe(()=>homePay(dstr(new Date(Date.now()+7*864e5)))),C=hSafe(()=>cashFlow(30));
 if(D&&D.C){const t=rnd(D.exp+(D.In?0:D.fw));if(t>LIM)add('late',D.now>LIM?`Metų pajamų riba viršyta ${eur(rnd(D.now-LIM))}`:`Metų pajamos gali viršyti 300 000 €`,`Jau išrašyta ${eur(D.now)}, atlikta ir dar neišrašyta ${eur(D.nis)}${D.fw&&!D.In?`, su ${+y+1} m. data išrašyta ${eur(D.fw)}`:''} – iš viso ${eur(t)}. Viršijus pelno mokestis 17 % vietoj 7 %. Nuspręskite su Žaneta iki gruodžio 31 d.`,"hGo('inc')",'Skaičiavimas')}
 if(B&&B.old)add('pay',`Banko išrašas ${B.days} d. senumo`,`Likutis ${eur(B.v)} buvo ${B.d}.${B.inn?` Po to klinikos sumokėjo ${eur(B.inn)}, bet išlaidų programa dar nemato.`:''} Kol neįkeltas naujas, likutis ir mokėjimų eilė netikslūs.`,"hGo('bank')",'Įkelti išrašą');
 if(C&&C.min.v<0)add('late',`Banke gali pritrūkti ${eur(-C.min.v)}`,`Prognozė ${C.min.d}, jei būtų apmokėtos visos sąskaitos, taip pat pradelstos. Nuspręskite, ką mokėti pirmiausia.`,"hGo('plan')",'Prognozė');
 if(P&&P.osum)add('pay',`Pradelsta mokėjimų: ${eur(P.osum)}`,`${pl3(P.od.length,'mokėjimas','mokėjimai','mokėjimų')}, seniausias nuo ${P.od[0].d}.`,"hGo('ap')",'Sąskaitos');
 return out}
var DEC_C={late:'alert',pay:'out',lim:'limit'};
function decHtml(L){return L.length?`<section class="decs"><h3>Reikia jūsų sprendimo</h3>${L.map(x=>`<div class="dec d-${x.c}" ${x.go?`onclick="${x.go}"`:''}><span class="di">${ico(DEC_C[x.c])}</span><div><b>${x.t}</b><p>${x.s}</p></div><span class="dl">${esc(x.l||'')} ›</span></div>`).join('')}</section>`:''}
function vHome(){const H=homeData(),td=H.td,y=td.slice(0,4),m=td.slice(0,7);
 const att=[[H.L.length,'Vėluoja','galutinis atidavimas po termino',"hGo('orders','late')",'xr'],
  [H.A.filter(needConf).length,'Ar atiduota?','tarpinio etapo terminas praėjo',"(document.querySelector('.confb')||{}).scrollIntoView&&document.querySelector('.confb').scrollIntoView({behavior:'smooth'})",'xa'],
  [H.T.length,'Atiduoti šiandien','dar laboratorijoje',"hGo('orders','today')",'xa'],
  [H.D.length,'Atlikta, be sąskaitos','išrašyti klinikoms',"hGo('bill')",'xb'],
  [H.apNs.length,'Paskirstyti sąskaitas',H.apNs.slice(0,2).map(a=>String(a.sup).replace(/["„“]/g,'').split(/[ ,]/)[0]+' '+(a.no||'')).join(', '),"hSplit()",'xn'],
  [hSafe(chkCount)||0,'Patikra','neatitikimai duomenyse',"hGo('chk')",'xn']].filter(x=>x[0]>0);
 /* Bankas */
 const B=hSafe(bankState)||null;
 /* Klinikos skolingos */
 const U=db.invoices.filter(i=>!i.paid),us=rnd(U.reduce((s,i)=>s+invTot(i),0)),d60=dstr(new Date(Date.now()-60*864e5)),uo=rnd(U.filter(i=>(i.date||'')<d60).reduce((s,i)=>s+invTot(i),0)),uf=U.filter(i=>(i.date||'')>td),ufs=rnd(uf.reduce((s,i)=>s+invTot(i),0));
 const P=hSafe(()=>homePay(H.wk))||{all:[],soon:[],od:[],sum:0,osum:0};
 const Lm=hSafe(()=>limData(y)),lim=300000;
 const card=(lbl,val,sub,go,cls)=>`<div class="hk clk" onclick="${go}"><span>${lbl}</span><b class="${cls||''}">${val}</b><small>${sub||''}</small></div>`;
 const bal=hSafe(()=>ZAN_BAL[balStart]?balCalc(m):null);
 return `<div class="hhd"><h2>${['Sekmadienis','Pirmadienis','Antradienis','Trečiadienis','Ketvirtadienis','Penktadienis','Šeštadienis'][new Date().getDay()]}, ${esc(td)}</h2></div>
 ${hSafe(()=>decHtml(decisions()))}${att.length?`<div class="hatt">${att.map(([n,l,s,go,c])=>`<div class="clk ${c}" onclick="${go}"><b>${n}</b><span><b>${l}</b><br>${esc(s)}</span></div>`).join('')}</div>`:`<p class="note" style="margin:0 0 14px">✓ Šiandien skubių darbų nėra.</p>`}${hSafe(()=>confHtml(H.A.filter(needConf)))}
 <div class="hkp">
 ${card(B&&B.old?'Banko likutis '+B.d.slice(5):'Banko likutis',B?eur(B.v):'—',B?(B.old?`<span class="red">išrašas ${B.days} d. senumo</span>`+(B.inn?`<br>po jo klinikos sumokėjo +${eur(B.inn)}`:''):esc(B.d))+((db.bank.tx||[]).some(t=>t.man&&t.d>=B.d)?' · su rankiniu būdu įvestomis':''):'banko išrašas neįkeltas',"hGo('bank')")}
 ${card('Klinikos skolingos',eur(us),uo?`<span class="red">senesnės nei 60 d.: ${eur(uo)}</span>`:pl3(U.length,'sąskaita','sąskaitos','sąskaitų')+(ufs?`<br>iš jų ${eur(ufs)} – su būsima data (${esc(uf[0].date)})`:''),"hGo('arch','debt')")}
 ${card('Mokėti per 7 dienas',eur(P.sum),(B?'po jų banke liks '+eur(rnd(B.v-P.sum)):'')+(P.osum?`<br><span class="red">ir pradelsta: ${eur(P.osum)} (${P.od.length} sąsk.)</span>`:''),"hGo('ap')",B&&B.v-P.sum<0?'red':'')}
 ${Lm?card(`Pajamos ${y} m. iš 300 000 €`,eur(Lm.now),`liko ${eur(lim-Lm.now)} · prognozė ${eur(Lm.exp)}`+(Lm.fw?`<br>ir ${eur(Lm.fw)} su ${+y+1} m. data`:'')+`<span class="pbar" style="display:block;margin:6px 0 0"><span style="width:${Math.min(100,Lm.now/lim*100).toFixed(1)}%;background:${Lm.exp>lim?'var(--red)':'var(--ac)'}"></span></span>`,"hGo('inc')",Lm.exp>lim?'red':''):''}
 </div>
 <div class="hcols">
 <div class="hcol"><section class="hsec"><div class="hst"><h3>Darbai iki rytojaus</h3><a href="#" onclick="hGo('orders');return false">Visi darbai</a></div>
 ${H.W.length?`<div class="wrap"><table><tr><th>Terminas</th><th>Klientas</th><th>Pacientas</th><th>Darbai</th><th>Technikas</th><th>Būsena</th></tr>
 ${H.W.slice(0,12).map(o=>`<tr class="clk" onclick="editOrder('${o.id}')"><td class="nw ${late(o)?'red':''}"><b>${needConf(o)?'Ar atiduota?':late(o)?'Vėluoja':o.due==td?'Šiandien':'Rytoj'}</b>${o.due==td?' '+esc(hSafe(()=>dueHM(o))||''):''}</td><td class="w">${cnoH(o)}</td><td class="w">${esc(o.patient||'')}</td><td class="tx">${worksH(o)}</td><td class="nw">${tnH(o.techId)}</td><td class="nw">${esc(o.status||'')}</td></tr>`).join('')}</table></div>${H.W.length>12?`<p class="note">Ir dar ${H.W.length-12}.</p>`:''}`:'<p class="note">Darbų su terminu iki rytojaus nėra.</p>'}
 <p class="hch"><span>Laboratorijoje: ${H.A.filter(o=>labSt(o.status)).length}</span><span>Pas kliniką: ${H.A.filter(o=>o.status=='Pas kliniką').length}</span></p>
 </section> ${bal&&bal.lik?`<section class="hsec" style="margin-top:14px"><div class="hst"><h3>Dalininkų balansas po mokesčių, ${esc(mLabel(m))}</h3><a href="#" onclick="hGo('fin');return false">Balansas ir detalės</a></div>
 <div class="hkp hk2">${BAL_P.map(n=>`<div class="hk clk" onclick="hGo('fin')"><span>${esc(n)}</span><b class="${bal.lik[n]<0?'red':''}">${eur(bal.lik[n])}</b><small>balansas ${eur(bal.bal[n])}<br>− mokesčiams 32 % ${eur(bal.pct[n])}</small></div>`).join('')}</div></section>`:''}</div>
 ${hSafe(()=>hPaySec(B))}
 </div>`}
/* Paieška: užsakymai, sąskaitos klinikoms, tiekėjų sąskaitos, banko operacijos */
function gSearch(v){gq=String(v||'').trim();if(gq.length<2)return;tab='find';render()}
function vFind(){const k=nz(gq),num=+gq.replace(/\s/g,'').replace(',','.');const isN=/^-?[\d\s]+([.,]\d{1,2})?$/.test(gq.trim())&&num>0;
 const hit=s=>nz(s).includes(k),amt=v=>isN&&Math.abs(Math.abs(+v||0)-num)<0.005;
 const O=db.orders.filter(o=>hit([o.num,o.patient,cno(o),worksTxt(o)].join(' '))),I=db.invoices.filter(i=>hit([i.no,i.rivNo,cni(i)].join(' '))||amt(invTot(i))),
  AP=(db.ap||[]).filter(a=>hit([a.sup,a.no,a.note].join(' '))||amt(a.total)),T=(db.bank.tx||[]).filter(t=>hit([t.cp,t.r].join(' '))||amt(t.a));
 const n=O.length+I.length+AP.length+T.length,blk=(t,L,h,row)=>L.length?`<h3 style="margin:18px 0 8px">${t} (${L.length})</h3><div class="wrap"><table><tr>${h}</tr>${L.slice(0,30).map(row).join('')}</table></div>${L.length>30?'<p class="note">Rodoma 30 – patikslinkite paiešką.</p>':''}`:'';
 return `<h2 style="margin:0 0 4px">Paieška: „${esc(gq)}“</h2><p class="note" style="margin:0 0 8px">${n?'Rasta: '+n+'. Paspauskite eilutę – atsidarys.':'Nieko nerasta.'}</p>
 ${blk('Užsakymai',O.sort((a,b)=>(b.date||'')>(a.date||'')?1:-1),'<th>Nr.</th><th>Data</th><th>Klientas</th><th>Pacientas</th><th>Darbai</th><th>Technikas</th><th>Būsena</th>',o=>`<tr class="clk" onclick="${o.invoiceId?'showOrder':'editOrder'}('${o.id}')"><td class="nw">${esc(o.num||'')}</td><td class="nw">${esc(o.date||'')}</td><td class="w">${cnoH(o)}</td><td class="w">${esc(o.patient||'')}</td><td class="tx">${worksH(o)}</td><td class="nw">${tnH(o.techId)}</td><td class="nw">${o.invoiceId?'sąskaitoje':esc(o.status||'')}</td></tr>`)}
 ${blk('Sąskaitos klinikoms',I.sort((a,b)=>(b.date||'')>(a.date||'')?1:-1),'<th>Nr.</th><th>Data</th><th>Klientas</th><th class="r">Suma</th><th>Apmokėta</th>',i=>`<tr class="clk" onclick="openInv('${i.id}')"><td class="nw">${esc(i.rivNo||i.no||'')}</td><td class="nw">${esc(i.date||'')}</td><td class="w">${esc(cni(i))}</td><td class="r nw">${eur(invTot(i))}</td><td class="nw">${i.paid?esc(i.paidAt||'taip'):'<b class="red">ne</b>'}</td></tr>`)}
 ${blk('Tiekėjų sąskaitos',AP.sort((a,b)=>(b.date||'')>(a.date||'')?1:-1),'<th>Tiekėjas</th><th>Nr.</th><th>Data</th><th class="r">Suma</th><th>Būsena</th>',a=>`<tr class="clk" onclick="apEdit('${a.id}')"><td class="w">${esc(a.sup||'')}</td><td class="nw">${esc(a.no||'')}</td><td class="nw">${esc(a.date||'')}</td><td class="r nw">${eur(a.total)}</td><td class="nw">${a.paid?'apmokėta '+esc(a.paidAt||''):a.inst?'išsimokėjimas':'<b>neapmokėta</b>'+(a.due?' iki '+esc(a.due):'')}</td></tr>`)}
 ${blk('Banko operacijos',T.sort((a,b)=>b.d>a.d?1:-1),'<th>Data</th><th>Kam / iš ko</th><th>Paskirtis</th><th class="r">Suma</th><th>Rūšis</th>',t=>`<tr class="clk" onclick="bkEdit('${esc(t.k)}')"><td class="nw">${esc(t.d)}</td><td class="w">${esc(t.cp||'')}</td><td class="tx">${esc((t.r||'').slice(0,90))}</td><td class="r nw ${t.a>0?'grn':''}">${eur(t.a)}</td><td class="nw">${esc((bkRule(t)||{cat:'Nepriskirta'}).cat)}</td></tr>`)}`}

/* Mokėjimų eilė pagal prioritetus: kas privaloma, kas labiausiai vėluoja; kaupiama suma lyginama su banko likučiu */
function hPrio(id,ev){if(ev)ev.stopPropagation();const a=(db.ap||[]).find(x=>x.id==id);if(!a)return;a.prio=!a.prio;logAct((a.prio?'Pažymėta prioritetine: ':'Nuimtas prioritetas: ')+String(a.sup).replace(/["„“]/g,'')+' '+(a.no||''));save();render()}
function hPayGroups(){const td=today(),wk=dstr(new Date(Date.now()+7*864e5)),d70=dstr(new Date(Date.now()-70*864e5)),P=homePay(wk),G=[
 {k:'must',t:'Privaloma',h:'Sodra, VMI, pelno mokestis, darbuotojų algos – kitaip blokuos sąskaitas',L:[]},
 {k:'auto',t:'Nurašys bankas arba pagal grafiką',h:'lizingai, draudimai, EBITUM paskola – sąskaitoje turi būti pinigų',L:[]},
  {k:'sal',t:'Dalininkų atlyginimai',h:'Matas, Žaneta, Vitoldas, Mečislovas',L:[]},
 {k:'old',t:'Labai vėluoja (daugiau nei 70 d.)',h:'seniausios pirmiausia',L:[]},
 {k:'prio',t:'Pažymėtos prioritetinės',h:'★ – pažymėjote, kad mokėti pirmiausia',L:[]},
 {k:'od',t:'Pradelstos',h:'iki 70 d.',L:[]},
 {k:'soon',t:'Artimiausios 7 dienos',h:'',L:[]}];const g=k=>G.find(x=>x.k==k).L;
 P.all.forEach(x=>{if(x.pl&&x.pl.rec){g('auto').push(x);return}if(x.pl){(/atlyginimas/i.test(x.l)&&!/Rima|Klaudij/i.test(x.l)?g('sal'):g('must')).push(x);return}
  if(x.ap&&x.ap.prio)g('prio').push(x);else if(x.d&&x.d<d70)g('old').push(x);else if(x.d&&x.d<td)g('od').push(x);else if(x.d&&x.d<=wk)g('soon').push(x)});
 G.forEach(x=>{x.L.sort((a,b)=>(a.d||'9')<(b.d||'9')?-1:1);x.sum=rnd(x.L.reduce((s,y)=>s+y.v,0))});return G.filter(x=>x.L.length)}
var HPO={};
function hPaySec(B){const td=today(),G=hPayGroups(),bank=B?B.v:0;let cum=0;
 const days=d=>d&&d<td?Math.round((new Date(td)-new Date(d))/864e5):0;
 const row=x=>{cum=rnd(cum+x.v);const ok=cum<=bank+0.005,dd=days(x.d),unk=B&&x.pl&&x.pl.rec&&dd&&x.d>B.d;
  return `<div class="clk ${ok?'':'hno'}" onclick="${x.go}"><span>${x.ap?`<button class="hstar ${x.ap.prio?'on':''}" title="${x.ap.prio?'Nuimti prioritetą':'Mokėti pirmiausia'}" aria-label="Prioritetas" onclick="hPrio('${x.ap.id}',event)">★</button> `:''}${esc(x.l)}<br><small class="${unk?'mu':dd>70?'red':dd?'':'mu'}">${unk?'turėjo nurašyti '+esc(x.d)+' – paaiškės įkėlus išrašą':x.d?(dd?'vėluoja '+dd+' d. (nuo '+esc(x.d)+')':'iki '+esc(x.d)):'be termino'}</small></span><span class="nw r">${eur(x.v)}<br><small class="mu">iš viso ${eur(cum)}</small></span></div>`};
 const all=rnd(G.reduce((a,g)=>a+g.sum,0));
 return `<section class="hsec"><div class="hst"><h3>Mokėjimų eilė</h3><a href="#" onclick="hGo('ap');return false">Visos tiekėjų sąskaitos</a></div>
 <p class="note" style="margin:0 0 8px">Mokėti iš viršaus į apačią. Iš viso <b>${eur(all)}</b>${B?`, banke ${B.old?esc(B.d)+' buvo':'yra'} <b>${eur(bank)}</b>`:''}. Paspauskite grupę – pamatysite mokėjimus; ★ – mokėti pirmiausia.</p>
 ${G.length?G.map(x=>{const st=cum,body=x.L.map(row).join(''),ok=B&&cum<=bank+0.005,some=B&&!ok&&st<bank-0.005;return `<details class="hgrp" ${HPO[x.k]?'open':''} ontoggle="HPO['${x.k}']=this.open"><summary class="hgh"><b>${esc(x.t)}</b><span class="nw">${eur(x.sum)}</span><small class="mu">${pl3(x.L.length,'mokėjimas','mokėjimai','mokėjimų')}${x.h?' · '+esc(x.h):''}</small>${B?`<i class="${ok?'k':some?'s':'n'}">${ok?'užtenka':some?'užtenka daliai':'neužtenka'}</i>`:''}</summary><div class="hpl">${body}</div></details>`}).join(''):'<p class="note">Neapmokėtų sąskaitų nėra.</p>'}
 </section>`}

/* Tarpinio etapo terminas praėjo: programa nebespėja, kad darbas atiduotas, o paklausia */
function needConf(o){return !o.invoiceId&&labSt(o.status)&&!!o.stage&&o.stage!=STG.DEL&&!!o.due&&o.due<today()}
function confHtml(L){if(!L.length)return '';L=L.slice().sort((a,b)=>a.due<b.due?-1:a.due>b.due?1:0);
 return `<div class="confb"><h3 style="margin:0 0 4px">Terminas praėjo – ar atiduota klinikai? (${L.length})</h3><p class="note" style="margin:0 0 8px">Tarpinio etapo data praėjo. Pažymėkite, ar darbas atiduotas klinikai, ar dar laboratorijoje.</p><div class="wrap"><table>${L.map(o=>`<tr><td class="nw">${o.due.slice(5)}</td><td class="nw"><b>${esc(o.num)}</b></td><td class="w">${cnoH(o)} · ${esc(o.patient||'')}</td><td class="nw">${esc(o.stage)}</td><td class="nw">${tnH(o.techId)}</td><td class="act nw"><button onclick="confGive('${o.id}')">✓ Atiduota</button> <button class="g" onclick="confKeep('${o.id}')">Dar čia</button></td></tr>`).join('')}</table></div></div>`}
function confGive(id){const o=db.orders.find(x=>x.id==id);if(!o)return;const prev=JSON.stringify(o),st=o.stage,dd=o.due;finishStage(o,dd);save();render();
 toast(`${o.num}: „${st}“ pažymėta atiduota (${dd}).`,()=>{const i=db.orders.findIndex(x=>x.id==id);if(i>=0)db.orders[i]=JSON.parse(prev);save();render()})}
function confKeep(id){const o=db.orders.find(x=>x.id==id),d=$('#dlg');if(!o)return;const m=cl(o.clientId).dueMode||'';let dv=dstr(new Date(Date.now()+864e5)),pt=(m=='ampm'||m=='hour')?(o.dueTime||''):'';
 d.innerHTML=`<h3>${esc(o.num)}: „${esc(o.stage)}“ dar laboratorijoje</h3><p class="note" style="margin-top:-6px">${esc(cno(o))}, ${esc(o.patient||'')}. Nurodykite naują datą.</p><div class="g2">${apptHtml(o.clientId,dv,pt,'k_d','k_tm')}</div><div class="bt"><button class="g" onclick="$('#dlg').close()">Atšaukti</button><button id="k_ok">Išsaugoti</button></div>`;
 apptWire(d,o.clientId,'k_d');
 $('#k_ok').onclick=()=>{dv=$('#k_d').value;const t=$('#k_tm');pt=t?t.value:'';if(!dv)return alert('Pasirinkite datą.');if((m=='ampm'||m=='hour')&&!pt)return alert(m=='ampm'?'Pasirinkite: ryte ar po pietų.':'Įrašykite valandą.');
  applyDue(o,dv,pt);if(o.due<today())return alert('Data jau praėjusi. Pasirinkite vėlesnę.');lastNew=o.id;save();d.close();render()};
 d.onclose=null;d.showModal()}

/* „Paskirstyti sąskaitas“: iš karto atidaromas pirmos nepaskirstytos sąskaitos paskirstymo langas */
function hSplit(){const L=homeData().apNs.slice().sort((a,b)=>(a.date||'')<(b.date||'')?-1:1);hGo('ap');if(L.length)setTimeout(()=>apEdit(L[0].id),0)}
