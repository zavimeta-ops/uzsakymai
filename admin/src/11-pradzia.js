
/* ---- Pradžia: kas šiandien svarbu (vienas lapas) ir paieška per visus duomenis ----
   Šiame faile – tik funkcijos ir var (jis surenkamas po paleidimo kodo, todėl const/let čia negalima). */
var gq='';
function hGo(t,pre){if(pre=='late'||pre=='today')ocard=pre;if(pre=='debt'){sf={per:'',from:'',to:'',c:'',m:''};aq='';acard='u'}tab=t;render();scrollTo(0,0)}
function hSafe(f){try{return f()}catch(e){console.warn('Pradžia',e);return ''}}
function homeData(){
 const td=today(),tm=dstr(new Date(Date.now()+864e5)),wk=dstr(new Date(Date.now()+7*864e5));
 const A=db.orders.filter(o=>!o.invoiceId);
 const L=A.filter(late),T=A.filter(o=>labSt(o.status)&&o.due==td&&!late(o)),D=A.filter(o=>done(o.status));
 const W=A.filter(o=>!done(o.status)&&o.status!='Pas kliniką'&&o.due&&o.due<=tm).sort((a,b)=>{const x=(a.due||'')+(hSafe(()=>dueHM(a))||'99'),y=(b.due||'')+(hSafe(()=>dueHM(b))||'99');return x<y?-1:x>y?1:0});
 const apNs=(db.ap||[]).filter(a=>!a.open&&!a.paid&&a.sp=='man'&&!Object.keys(a.split||{}).length);
 return {td,tm,wk,A,L,T,D,W,apNs}}
function homePay(wk){const I=apInd(),out=[];
 (db.ap||[]).filter(a=>!a.paid&&!a.inst&&!a.noDebt&&(!a.open||apOpenOk(a,I))).forEach(a=>out.push({d:a.due||'',l:String(a.sup).replace(/["„“]/g,'')+(a.open?'':' '+(a.no||'')),v:+a.total||0,go:`apEdit('${a.id}')`}));
 hSafe(()=>plannedRows().filter(x=>!x.paid).forEach(x=>out.push({d:x.due,l:x.l,v:x.v,go:"hGo('fin')"})));
 out.sort((a,b)=>(a.d||'9')<(b.d||'9')?-1:1);
 const td=today(),soon=out.filter(x=>x.d&&x.d>=td&&x.d<=wk),od=out.filter(x=>x.d&&x.d<td);return {all:out,soon,od,sum:rnd(soon.reduce((s,x)=>s+x.v,0)),osum:rnd(od.reduce((s,x)=>s+x.v,0))}}
function vHome(){const H=homeData(),td=H.td,y=td.slice(0,4),m=td.slice(0,7);
 const att=[[H.L.length,'Vėluoja','darbai po termino',"hGo('orders','late')",'xr'],
  [H.T.length,'Atiduoti šiandien','dar laboratorijoje',"hGo('orders','today')",'xa'],
  [H.D.length,'Atlikta, be sąskaitos','išrašyti klinikoms',"hGo('bill')",'xb'],
  [H.apNs.length,'Paskirstyti sąskaitas',H.apNs.slice(0,2).map(a=>String(a.sup).replace(/["„“]/g,'').split(/[ ,]/)[0]+' '+(a.no||'')).join(', '),"hGo('ap')",'xn'],
  [hSafe(chkCount)||0,'Patikra','neatitikimai duomenyse',"hGo('chk')",'xn']].filter(x=>x[0]>0);
 /* Bankas */
 const B=hSafe(()=>{const t=(db.bank.tx||[]).reduce((m,x)=>x.d>m?x.d:m,'');return t?bankBalAt(t):null});
 /* Klinikos skolingos */
 const U=db.invoices.filter(i=>!i.paid),us=rnd(U.reduce((s,i)=>s+invTot(i),0)),d60=dstr(new Date(Date.now()-60*864e5)),uo=rnd(U.filter(i=>(i.date||'')<d60).reduce((s,i)=>s+invTot(i),0));
 const P=hSafe(()=>homePay(H.wk))||{all:[],soon:[],od:[],sum:0,osum:0};
 const Lm=hSafe(()=>limData(y)),lim=300000;
 const card=(lbl,val,sub,go,cls)=>`<div class="hk clk" onclick="${go}"><span>${lbl}</span><b class="${cls||''}">${val}</b><small>${sub||''}</small></div>`;
 const bal=hSafe(()=>ZAN_BAL[balStart]?balCalc(m):null);
 return `<div class="hhd"><h2>${['Sekmadienis','Pirmadienis','Antradienis','Trečiadienis','Ketvirtadienis','Penktadienis','Šeštadienis'][new Date().getDay()]}, ${esc(td)}</h2></div>
 ${att.length?`<div class="hatt">${att.map(([n,l,s,go,c])=>`<div class="clk ${c}" onclick="${go}"><b>${n}</b><span><b>${l}</b><br>${esc(s)}</span></div>`).join('')}</div>`:`<p class="note" style="margin:0 0 14px">✓ Šiandien skubių darbų nėra.</p>`}
 <div class="hkp">
 ${card('Banko likutis',B?eur(B.v):'—',B?esc(B.d)+((db.bank.tx||[]).some(t=>t.man&&t.d>=B.d)?' · su rankiniu būdu įvestomis':''):'banko išrašas neįkeltas',"hGo('bank')")}
 ${card('Klinikos skolingos',eur(us),uo?`<span class="red">senesnės nei 60 d.: ${eur(uo)}</span>`:U.length+' sąskaitos',"hGo('arch','debt')")}
 ${card('Mokėti per 7 dienas',eur(P.sum),(B?'po jų banke liks '+eur(rnd(B.v-P.sum)):'')+(P.osum?`<br><span class="red">ir pradelsta: ${eur(P.osum)} (${P.od.length} sąsk.)</span>`:''),"hGo('ap')",B&&B.v-P.sum<0?'red':'')}
 ${Lm?card(`Pajamos ${y} m. iš 300 000 €`,eur(Lm.now),`liko ${eur(lim-Lm.now)} · prognozė ${eur(Lm.exp)}`+`<span class="pbar" style="display:block;margin:6px 0 0"><span style="width:${Math.min(100,Lm.now/lim*100).toFixed(1)}%;background:${Lm.exp>lim?'var(--red)':'var(--ac)'}"></span></span>`,"hGo('inc')",Lm.exp>lim?'red':''):''}
 </div>
 <div class="hcols">
 <section class="hsec"><div class="hst"><h3>Darbai iki rytojaus</h3><a href="#" onclick="hGo('orders');return false">Visi darbai</a></div>
 ${H.W.length?`<div class="wrap"><table><tr><th>Terminas</th><th>Klientas</th><th>Pacientas</th><th>Darbai</th><th>Technikas</th><th>Būsena</th></tr>
 ${H.W.slice(0,12).map(o=>`<tr class="clk" onclick="editOrder('${o.id}')"><td class="nw ${late(o)?'red':''}"><b>${late(o)?'Vėluoja':o.due==td?'Šiandien':'Rytoj'}</b>${o.due==td?' '+esc(hSafe(()=>dueHM(o))||''):''}</td><td class="w">${esc(cno(o))}</td><td class="w">${esc(o.patient||'')}</td><td class="tx">${esc(worksTxt(o))}</td><td class="nw">${esc(tn(o.techId))}</td><td class="nw">${esc(o.status||'')}</td></tr>`).join('')}</table></div>${H.W.length>12?`<p class="note">Ir dar ${H.W.length-12}.</p>`:''}`:'<p class="note">Darbų su terminu iki rytojaus nėra.</p>'}
 <p class="hch"><span>Laboratorijoje: ${H.A.filter(o=>labSt(o.status)).length}</span><span>Pas kliniką: ${H.A.filter(o=>o.status=='Pas kliniką').length}</span></p>
 </section>
 <section class="hsec"><div class="hst"><h3>Artimiausi mokėjimai</h3><a href="#" onclick="hGo('ap');return false">Visi</a></div>
 ${P.all.length?`<div class="hpl">${P.all.filter(x=>!x.d||x.d>=td).slice(0,9).map(x=>`<div class="clk" onclick="${x.go}"><span><b class="${x.d&&x.d<td?'red':''}">${x.d?esc(x.d.slice(5)):'be termino'}</b> · ${esc(x.l)}</span><span class="nw">${eur(x.v)}</span></div>`).join('')}</div>${P.od.length?`<p class="note red clk" style="margin:8px 0 0" onclick="hGo('ap')">Pradelsta: ${P.od.length} sąsk., ${eur(P.osum)} – seniausia nuo ${esc(P.od[0].d)}</p>`:''}`:'<p class="note">Neapmokėtų sąskaitų nėra.</p>'}
 </section></div>
 ${bal&&bal.lik?`<section class="hsec"><div class="hst"><h3>Dalininkų likutis, ${esc(mLabel(m))}</h3><a href="#" onclick="hGo('fin');return false">Balansas ir detalės</a></div>
 <div class="hkp">${BAL_P.map(n=>`<div class="hk clk" onclick="hGo('fin')"><span>${esc(n)}</span><b class="${bal.lik[n]<0?'red':''}">${eur(bal.lik[n])}</b><small>balansas ${eur(bal.bal[n])} − 32 % ${eur(bal.pct[n])}</small></div>`).join('')}</div></section>`:''}`}
/* Paieška: užsakymai, sąskaitos klinikoms, tiekėjų sąskaitos, banko operacijos */
function gSearch(v){gq=String(v||'').trim();if(gq.length<2)return;tab='find';render()}
function vFind(){const k=nz(gq),num=+gq.replace(/\s/g,'').replace(',','.');const isN=/^-?[\d\s]+([.,]\d{1,2})?$/.test(gq.trim())&&num>0;
 const hit=s=>nz(s).includes(k),amt=v=>isN&&Math.abs(Math.abs(+v||0)-num)<0.005;
 const O=db.orders.filter(o=>hit([o.num,o.patient,cno(o),worksTxt(o)].join(' '))),I=db.invoices.filter(i=>hit([i.no,i.rivNo,cni(i)].join(' '))||amt(invTot(i))),
  AP=(db.ap||[]).filter(a=>hit([a.sup,a.no,a.note].join(' '))||amt(a.total)),T=(db.bank.tx||[]).filter(t=>hit([t.cp,t.r].join(' '))||amt(t.a));
 const n=O.length+I.length+AP.length+T.length,blk=(t,L,h,row)=>L.length?`<h3 style="margin:18px 0 8px">${t} (${L.length})</h3><div class="wrap"><table><tr>${h}</tr>${L.slice(0,30).map(row).join('')}</table></div>${L.length>30?'<p class="note">Rodoma 30 – patikslinkite paiešką.</p>':''}`:'';
 return `<h2 style="margin:0 0 4px">Paieška: „${esc(gq)}“</h2><p class="note" style="margin:0 0 8px">${n?'Rasta: '+n+'. Paspauskite eilutę – atsidarys.':'Nieko nerasta.'}</p>
 ${blk('Užsakymai',O.sort((a,b)=>(b.date||'')>(a.date||'')?1:-1),'<th>Nr.</th><th>Data</th><th>Klientas</th><th>Pacientas</th><th>Darbai</th><th>Technikas</th><th>Būsena</th>',o=>`<tr class="clk" onclick="${o.invoiceId?'showOrder':'editOrder'}('${o.id}')"><td class="nw">${esc(o.num||'')}</td><td class="nw">${esc(o.date||'')}</td><td class="w">${esc(cno(o))}</td><td class="w">${esc(o.patient||'')}</td><td class="tx">${esc(worksTxt(o))}</td><td class="nw">${esc(tn(o.techId))}</td><td class="nw">${o.invoiceId?'sąskaitoje':esc(o.status||'')}</td></tr>`)}
 ${blk('Sąskaitos klinikoms',I.sort((a,b)=>(b.date||'')>(a.date||'')?1:-1),'<th>Nr.</th><th>Data</th><th>Klientas</th><th class="r">Suma</th><th>Apmokėta</th>',i=>`<tr class="clk" onclick="openInv('${i.id}')"><td class="nw">${esc(i.rivNo||i.no||'')}</td><td class="nw">${esc(i.date||'')}</td><td class="w">${esc(cni(i))}</td><td class="r nw">${eur(invTot(i))}</td><td class="nw">${i.paid?esc(i.paidAt||'taip'):'<b class="red">ne</b>'}</td></tr>`)}
 ${blk('Tiekėjų sąskaitos',AP.sort((a,b)=>(b.date||'')>(a.date||'')?1:-1),'<th>Tiekėjas</th><th>Nr.</th><th>Data</th><th class="r">Suma</th><th>Būsena</th>',a=>`<tr class="clk" onclick="apEdit('${a.id}')"><td class="w">${esc(a.sup||'')}</td><td class="nw">${esc(a.no||'')}</td><td class="nw">${esc(a.date||'')}</td><td class="r nw">${eur(a.total)}</td><td class="nw">${a.paid?'apmokėta '+esc(a.paidAt||''):a.inst?'išsimokėjimas':'<b>neapmokėta</b>'+(a.due?' iki '+esc(a.due):'')}</td></tr>`)}
 ${blk('Banko operacijos',T.sort((a,b)=>b.d>a.d?1:-1),'<th>Data</th><th>Kam / iš ko</th><th>Paskirtis</th><th class="r">Suma</th><th>Rūšis</th>',t=>`<tr class="clk" onclick="bkEdit('${esc(t.k)}')"><td class="nw">${esc(t.d)}</td><td class="w">${esc(t.cp||'')}</td><td class="tx">${esc((t.r||'').slice(0,90))}</td><td class="r nw ${t.a>0?'grn':''}">${eur(t.a)}</td><td class="nw">${esc((bkRule(t)||{cat:'Nepriskirta'}).cat)}</td></tr>`)}`}
