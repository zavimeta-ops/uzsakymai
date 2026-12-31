/* ---- Mano mėnuo: vienas aiškus dalininko mėnesio vaizdas ----
   Kelias iš viršaus į apačią: darbai (pagaminta → išrašyta → dar galima išrašyti) → pinigai (gauta → laukiama iš klinikų)
   → išlaidos (sumokėta → dar laukia → prognozė pagal vidurkį) → mėnesio pabaigos prognozė → ateinantys ir praėję mėnesiai.
   Kiekviena kortelė paspaudžiama – atsiveria, iš ko skaičius sudarytas ir iš kur paimtas.
   Pastaba: šis failas surenkamas po render() iškvietimo, todėl čia tik function ir var. */
/* Vardas kilmininku: Matas → Mato, Rima → Rimos, Klaudijus → Klaudijaus */
function mmGen(n){return String(n).split(' ')[0].replace(/as$/,'o').replace(/is$/,'io').replace(/us$/,'aus').replace(/a$/,'os')}
/* Kieno darbai: dalininko ir jo darbuotojų (pvz. Mato, Rimos ir Klaudijaus) arba tik paties */
function mmWho(team,n){const L=(team&&team.length?team.map(x=>x.n):[n]).map(mmGen);return L.length>1?L.slice(0,-1).join(', ')+' ir '+L[L.length-1]:L[0]}
var mmP='Matas',mmM='',mmOpen={},mmWin=6;
/* Šiam mėnesiui prognozuojamos ne visos išlaidų rūšys: algos, mokesčiai, lizingai, EBITUM ir draudimai jau žinomi tiksliai (žiniaraštis, grafikai) */
/* Reguliarios išlaidos, kurios kartojasi kas mėnesį – tik jos prognozuojamos pagal vidurkį (vienkartinės: remontai, baldai, „Kita“ – ne) */
var MM_REG=['Nuoma ir komunaliniai','Kuras','Maitinimas','Telia','Medžiagos','Atliekų tvarkymas','Programos','Banko mokesčiai','Ūkio prekės'];
var MM_FUT=MM_REG.concat(['Darbuotojų algos','Žanetos alga','Mokesčiai (VMI)','Sodra ir PSD','Draudimas']);
var MM_KNOWN=['Darbuotojų algos','Žanetos alga','Mokesčiai (VMI)','Sodra ir PSD','Pelno mokestis','Paskola Ebitum','Lizingas: Audi A6','Lizingas: Volvo XC60','Lizingas: staklės Roland','Draudimas'];
function mmEnd(m){return m+'-'+String(new Date(+m.slice(0,4),+m.slice(5),0).getDate()).padStart(2,'0')}
function mmAl(al,pid){try{return +(zanFix({...al})[pid]||0)}catch(e){return +(al[pid]||0)}}
/* Banko išlaidos per mėnesį (tikri pinigai): rūšis → suma dalininkui; atskirai išmokos sau */
function mmPaid(m,pid){BKSAL=null;const o={},L=[];let pay=0;
 (db.bank&&db.bank.tx||[]).filter(t=>t.a<0&&t.d.slice(0,7)==m).forEach(t=>{const R=bkRule(t);if(!R||R.sp=='none'||R.kind=='int')return;const v=rnd(mmAl(bkAlloc(t),pid));if(v<0.005)return;
  if(R.kind=='pay'){pay=rnd(pay+v);L.push({d:t.d,c:'Išmokėta sau',t:t.cp,v});return}o[R.cat]=rnd((o[R.cat]||0)+v);L.push({d:t.d,c:R.cat,t:t.cp+(t.r?' – '+t.r.slice(0,50):''),v})});
 return {cat:o,pay,L:L.sort((a,b)=>a.d<b.d?1:-1),tot:rnd(Object.values(o).reduce((a,x)=>a+x,0))}}
/* Vidutinės išlaidos per mėnesį pagal rūšis (3 pilni praėję mėnesiai, sąskaitos – pagal sąskaitos datą) */
function mmAvg(m,pid,E){const full=[1,2,3].map(k=>mAdd(m,-k)),o={};(E||expRows()).filter(x=>full.includes(x.m)).forEach(x=>{const v=mmAl(x.al,pid);if(v)o[x.cat]=(o[x.cat]||0)+v/3});
 Object.keys(o).forEach(k=>o[k]=rnd(o[k]));return o}
/* Grafikų (lizingai, EBITUM) įmokos mėnesiui m – dalininko dalis */
function mmSched(m,pid,n){const out=[];const T=(db.bank&&db.bank.tx)||[];
 ((db.fin&&db.fin.sched)||[]).forEach(S=>{const M=T.filter(t=>t.a<0&&new RegExp(S.p).test((t.cp||'')+' '+(t.r||''))),big=M.slice().sort((a,b)=>a.d<b.d?1:-1)[0];if(!big)return;
  const k=mmAl(bkAlloc(big),pid)/(-big.a||1);if(!(k>0))return;schedState(S,M).filter(x=>x.d.slice(0,7)==m&&x.left>0.05).forEach(x=>out.push({c:'Lizingas',t:S.l+' ('+x.d+')',v:rnd(x.left*k)}))});
 try{loanRows().filter(x=>!x.paid&&x.d.slice(0,7)==m&&x.who==n).forEach(x=>out.push({c:'EBITUM',t:'EBITUM įmoka Nr. '+x.n+' ('+x.d+')',v:x.tot}))}catch(e){}
 return out}
function mmData(n,m){const pid=bkWho(n),cm=today().slice(0,7),cur=m==cm,past=m<cm,end=mmEnd(m),E=expRows(),r=rnd;
 /* darbai (komanda: dalininkas ir jo darbuotojai) */
 let W=null;try{W=(planData(m)||[]).find(x=>x.M.id==pid)}catch(e){}
 const team=W?W.mem.map(x=>({n:x.t.name,inv:r(x.inv),dn:r(x.dn),go:r(x.go),later:r(x.later)})):[];
 const B=balCalc(m),Bp=balCalc(mAdd(m,-1));
 /* pinigai iš klinikų */
 const paidInv=db.invoices.filter(i=>i.paid&&(i.paidAt||'').slice(0,7)==m).map(i=>({t:(i.rivNo||'')+' '+(cn(i.clientId)||'').replace(/["„“]/g,''),d:i.paidAt,v:r(invSplit(i)[pid]||0),c:pmK(i)=='cash'?'grynieji':'pavedimu'})).filter(x=>x.v>0);
 const openInv=db.invoices.filter(i=>!i.paid).map(i=>({t:(i.rivNo||i.no||'').slice(0,40),d:i.date,v:r(invSplit(i)[pid]||0),c:isCashInv(i)?'grynieji':'pavedimu'})).filter(x=>x.v>0);
 const P=mmPaid(m,pid);
 /* dar laukia šį mėnesį */
 const wait=[];if(!past){
  plannedRows().filter(x=>!x.paid&&x.sp[n]>0&&x.due<=end).forEach(x=>wait.push({c:x.rec?(x.auto?'Nurašys bankas':'Pagal grafiką'):'Algos ir mokesčiai',t:x.l,d:x.due,v:r(x.sp[n])}));
  BKSAL=null;const I=apInd();(db.ap||[]).filter(a=>!a.paid&&!a.inst&&!a.noDebt&&(!a.open||apOpenOk(a,I))&&(a.due||a.date||'')<=end).forEach(a=>{const v=r(mmAl(bkAlloc(apT(a)),pid));if(v>0.004)wait.push({c:(a.due||a.date||'')<today()?'Tiekėjai – vėluoja':'Tiekėjai',t:String(a.sup).replace(/["„“]/g,'')+(a.open?'':' '+(a.no||'')),d:a.due||a.date||'',v,ap:a.id})})}
 /* prognozė pagal vidurkį (tik tai, kas dar neįvesta ir nesumokėta) */
 const A=mmAvg(m,pid,E),fc=[];if(!past){const got={};E.filter(x=>x.m==m).forEach(x=>{const v=mmAl(x.al,pid);if(v)got[x.cat]=(got[x.cat]||0)+v});
  Object.entries(A).forEach(([c,a])=>{if(!MM_REG.includes(c))return;const left=r(a-(got[c]||0));if(left>=5)fc.push({c,t:'vidurkis '+eur(a)+(got[c]?', jau įvesta '+eur(got[c]):''),v:left})})}
 const S=L=>r(L.reduce((a,x)=>a+x.v,0));
 return {n,pid,m,cur,past,team,W,B,Bp,paidInv,openInv,P,wait,fc,A,E,S}}
/* Ateinančių mėnesių prognozė. Pajamos: klinikos sumoka už praėjusio mėnesio darbus, todėl
   kitą mėnesį ateina už šio mėnesio darbus (išrašyta + dar galima išrašyti), vėlesniais – 3 pilnų mėnesių darbų vidurkis.
   (Banko pajamų istorija programoje yra tik nuo Žanetos balanso pradžios, todėl ji vidurkiui netinka.) */
function mmFuture(D,k,curWork){const out=[],r=rnd,{n,pid,E}=D,cm=today().slice(0,7);
 /* darbų vidurkiai – 3, 6 ir 12 pilnų praėjusių mėnesių; mėnuo, kuriame visa laboratorija neturi duomenų, neįskaitomas */
 const wk=[...Array(12)].map((_,j)=>{try{const P=planData(mAdd(cm,-(j+1)))||[];if(!(P.reduce((a,x)=>a+x.inv,0)>0))return null;const w=P.find(x=>x.M.id==pid);return w?w.inv:0}catch(e){return null}});
 const AV={};[3,6,12].forEach(k=>{const L=wk.slice(0,k).filter(x=>x!=null);AV[k]={v:L.length?r(L.reduce((a,x)=>a+x,0)/L.length):0,n:L.length}});
 const avgW=AV[mmWin].v,nW=AV[mmWin].n;D.AV=AV;
 const A=mmAvg(cm,pid,E),avg=r(Object.entries(A).filter(([c])=>MM_FUT.includes(c)).reduce((a,[,v])=>a+v,0));
 for(let i=1;i<=k;i++){const m=mAdd(cm,i),sc=mmSched(m,pid,n),inc=i==1?r(curWork):avgW;
  const ex=r(avg+sc.reduce((a,x)=>a+x.v,0));out.push({m,inc,incT:i==1?'už '+mLabelG(cm)+' darbus':'darbų vidurkis ('+nW+' mėn.)',avg,sc,ex,res:r(inc-ex)})}return out}
/* Nuostolio riba: kiek komanda turi padaryti darbų per mėnesį, kad dalininko balansas nemažėtų */
function mmBE(D){const r=rnd,{n,pid}=D,cm=today().slice(0,7);
 const cats=Object.entries(D.A).filter(([c])=>MM_FUT.includes(c)).map(([c,v])=>({c,v:r(v)})).filter(x=>x.v>=1).sort((a,b)=>b.v-a.v);
 const sc=[1,2,3].flatMap(i=>mmSched(mAdd(cm,i),pid,n)),liz=r(sc.filter(x=>x.c=='Lizingas').reduce((a,x)=>a+x.v,0)/3),ebi=r(sc.filter(x=>x.c=='EBITUM').reduce((a,x)=>a+x.v,0)/3);
 if(liz)cats.push({c:'Lizingai (pagal grafikus, vid. per mėn.)',v:liz});if(ebi)cats.push({c:'EBITUM ('+mmGen(n)+' eilės įmokos, vid. per mėn.)',v:ebi});
 const pays=[1,2,3].map(i=>mmPaid(mAdd(cm,-i),pid).pay),pay=r(pays.reduce((a,x)=>a+x,0)/3);
 const exp=r(cats.reduce((a,x)=>a+x.v,0));return {cats,exp,pay,need:r(exp+pay)}}
function vMM(pn,pm,st){const cm=today().slice(0,7);if(!mmM)mmM=cm;if(!BAL_P.includes(mmP))mmP=BAL_P[0];const m=pm||mmM;let D;const mmP_=pn||mmP;
 try{D=mmData(mmP_,m)}catch(e){return `<p class="note red">Nepavyko suskaičiuoti: ${esc(e.message)}</p>`}
 const {B,P,S}=D,n=mmP_,r=rnd,eurS=v=>eur(v),neg=v=>v?'−'+eur(Math.abs(v)):eur(0);
 const team=D.team,T=k=>r(team.reduce((a,x)=>a+x[k],0));
 const recv=S(D.openInv),waitT=S(D.wait),fcT=S(D.fc),paidT=r(P.tot+P.pay),gotT=S(D.paidInv);
 const endF=r(B.bal[n]+recv-waitT-fcT),free=r(endF-B.pct[n]);
 const tbl=(L,cols)=>L.length?`<div class="wrap"><table>${L.map(x=>`<tr>${cols.map(c=>c(x)).join('')}</tr>`).join('')}</table></div>`:'<p class="note">Nėra.</p>';
 const card=(id,color,icon,title,val,sub,body)=>`<details class="mmc" style="--mc:${color}" ${mmOpen[id]?'open':''} ontoggle="mmOpen['${id}']=this.open"><summary><span class="mmi">${ico(icon)}</span><span class="mmt">${title}</span><b>${val}</b><small>${sub}</small></summary><div class="mmb">${body}</div></details>`;
 const months=[];for(let k=-6;k<=0;k++)months.push(mAdd(cm,k));
 /* 1. Darbai */
 const worksBody=team.length?`<div class="wrap"><table><tr><th>Kas</th><th class="r">Išrašyta</th>${D.past?'':'<th class="r">Atlikta, neišrašyta</th><th class="r">Bus baigta iki mėn. galo</th><th class="r">Gaminama vėliau</th>'}</tr>${team.map(x=>`<tr><td>${esc(x.n)}</td><td class="r nw">${eur(x.inv)}</td>${D.past?'':`<td class="r nw">${eur(x.dn)}</td><td class="r nw">${eur(x.go)}</td><td class="r nw mu">${eur(x.later)}</td>`}</tr>`).join('')}<tr class="tot"><th>Iš viso</th><th class="r nw">${eur(T('inv'))}</th>${D.past?'':`<th class="r nw">${eur(T('dn'))}</th><th class="r nw">${eur(T('go'))}</th><th class="r nw">${eur(T('later'))}</th>`}</tr></table></div>
  <p class="note">Darbų vertė pagal kainyną (be Vitoldo priemokos). <b>Išrašyta</b> – darbai, įtraukti į šio mėnesio ataskaitas klinikoms. <b>Atlikta, neišrašyta</b> – baigti, bet dar ne ataskaitoje. <b>Bus baigta</b> – atidavimo terminas iki mėnesio galo. <a href="#" onclick="tab='bill';render();return false">Išrašyti →</a></p>`:'<p class="note">Darbų nėra.</p>';
 /* 2. Pinigai iš klinikų */
 const incBody=`<h4>Gauta ${esc(mLabel(m))}</h4>${tbl(D.paidInv,[x=>`<td class="nw">${x.d}</td>`,x=>`<td class="w">${esc(x.t)} <small class="mu">${x.c}</small></td>`,x=>`<td class="r nw">${eur(x.v)}</td>`])}
  ${B.sub[n]?`<p class="note">Dar gauta kitų įplaukų (subsidija ir pan.): <b>${eur(B.sub[n])}</b>.</p>`:''}
  <h4>Laukiama – išrašytos, dar neapmokėtos sąskaitos</h4>${tbl(D.openInv,[x=>`<td class="nw">${x.d}</td>`,x=>`<td class="w">${esc(x.t)} <small class="mu">${x.c}</small></td>`,x=>`<td class="r nw">${eur(x.v)}</td>`])}
  <p class="note">Rodoma jūsų dalis kiekvienoje sąskaitoje. Pajamos skaičiuojamos tada, kai klinika sumoka (Žanetos metodas). <a href="#" onclick="tab='arch';render();return false">Visos sąskaitos →</a></p>`;
 /* 3. Išlaidos – sumokėta */
 const pc=Object.entries(P.cat).sort((a,b)=>b[1]-a[1]);
 const paidBody=`<div class="mmbars">${pc.map(([c,v])=>`<div><span>${esc(c)}</span><i style="width:${Math.max(2,v/Math.max(1,pc[0][1])*100)}%"></i><b>${eur(v)}</b></div>`).join('')}${P.pay?`<div class="mu"><span>Išmokėta sau (alga, atskaitingi)</span><i style="width:${Math.max(2,P.pay/Math.max(1,pc[0]?pc[0][1]:P.pay)*100)}%;background:var(--mu)"></i><b>${eur(P.pay)}</b></div>`:''}</div>
  <details><summary class="mu">Visi mokėjimai (${P.L.length})</summary>${tbl(P.L,[x=>`<td class="nw">${x.d}</td>`,x=>`<td>${esc(x.c)}</td>`,x=>`<td class="w"><small>${esc(x.t)}</small></td>`,x=>`<td class="r nw">${eur(x.v)}</td>`])}</details>
  <p class="note">Tikri banko mokėjimai šį mėnesį, jūsų dalis pagal paskirstymo taisykles. <a href="#" onclick="tab='exp';render();return false">Išlaidų ataskaita →</a></p>`;
 /* 4. Dar laukia */
 const grp={};D.wait.forEach(x=>(grp[x.c]=grp[x.c]||[]).push(x));
 const waitBody=Object.keys(grp).length?Object.entries(grp).map(([c,L])=>`<h4>${esc(c)} – ${eur(S(L))}</h4>${tbl(L.sort((a,b)=>a.d<b.d?-1:1),[x=>`<td class="nw ${x.d<today()?'red':''}">${x.d||''}</td>`,x=>`<td class="w">${x.ap?`<a href="#" onclick="apEdit('${x.ap}');return false">${esc(x.t)}</a>`:esc(x.t)}</td>`,x=>`<td class="r nw">${eur(x.v)}</td>`])}`).join('')+`<p class="note">Algos ir mokesčiai – iš Žanetos žiniaraščio; lizingai ir EBITUM – iš grafikų; tiekėjai – įvestos, dar neapmokėtos sąskaitos (raudonai – terminas praėjęs). Kai bankas nurašo, eilutė iš čia dingsta.</p>`:'<p class="note">Šį mėnesį daugiau žinomų mokėjimų nėra.</p>';
 /* 5. Prognozė pagal vidurkį */
 const fcBody=D.fc.length?tbl(D.fc.sort((a,b)=>b.v-a.v),[x=>`<td>${esc(x.c)}</td>`,x=>`<td class="w mu"><small>${esc(x.t)}</small></td>`,x=>`<td class="r nw">${eur(x.v)}</td>`])+`<p class="note">Reguliarios išlaidos, kurių sąskaitos dar neatėjo (nuoma, kuras, maistas, Telia, medžiagos…). Vienkartinės (remontai, baldai, „Kita“) neprognozuojamos. Skaičiuojama: 3 praėjusių mėnesių vidurkis minus tai, kas šį mėnesį jau įvesta ar sumokėta. Atėjus sąskaitai, prognozė mažėja.</p>`:'<p class="note">Visos įprastos šio mėnesio išlaidos jau įvestos.</p>';
 /* 6. Mėnesio pabaigos prognozė (kriokliukas) */
 const steps=[['Balansas dabar',B.bal[n],'mėnesio pradžia '+eur(B.open[n])+' + gauta '+eur(r((B.inc[n]||0)+(B.sub[n]||0)))+' − išleista '+eur(paidT)+(B.pm&&B.pm[n]?' − pelno mokesčio avansas '+eur(B.pm[n]):'')+(B.move&&B.move[n]?(B.move[n]>0?' + grynųjų atidėjimas, paimtas kito dalininko ':' − paimtas kito dalininko grynųjų atidėjimas ')+eur(Math.abs(B.move[n])):''),'var(--c-bank)'],['+ Laukiama iš klinikų',recv,'išrašytos, neapmokėtos sąskaitos','var(--c-in)'],['− Dar laukia mokėti',-waitT,'algos, mokesčiai, lizingai, EBITUM, tiekėjai','var(--c-pay)'],['− Prognozė pagal vidurkį',-fcT,'dar neatėjusios sąskaitos','var(--c-pay)'],['= Mėnesio pabaigoje',endF,'jei klinikos sumokės ir viskas bus apmokėta','var(--c-bank)'],['− 32 % mokesčiams',-B.pct[n],'nuo išimtų grynųjų (pelno mokestis ir GPM)','var(--c-lim)'],['= Mėnesio pabaigoje po mokesčių',free,'jūsų dalis pagal apskaitą; ar tiek pinigų yra banke – žr. banko likutį','var(--c-info)'],['+ Šio mėnesio darbai, dar neišrašyti',r(T('dn')+T('go')),'kai išrašysite ir klinikos sumokės (dažniausiai kitą mėnesį)','var(--c-info)'],['= Kai bus apmokėti ir šie darbai',r(free+T('dn')+T('go')),'dažniausiai kito mėnesio 10 d.; kito mėnesio išlaidos neįskaičiuotos','var(--c-info)']];
 const mx=Math.max(1,...steps.map(s=>Math.abs(s[1])));
 const wf=`<div class="mmwf">${steps.map(s=>`<div class="${s[0][0]=='='?'eq':''}"><span>${s[0]}<br><small class="mu">${s[2]}</small></span><i style="width:${Math.abs(s[1])/mx*100}%;background:${s[1]<0&&s[0][0]=='='?'var(--c-late)':s[3]}"></i><b class="${s[1]<0?'red':''}">${eur(s[1])}</b></div>`).join('')}</div>`;
 /* 7. Ateinantys mėnesiai */
 const F=D.cur?mmFuture(D,3,T('inv')+T('dn')+T('go')):[];let run=endF;
 const futH=F.length?`<div class="wrap"><table><tr><th>Mėnuo</th><th class="r">Pajamos (laukiama)</th><th class="r">Išlaidos (vid.)</th><th class="r">Lizingai, EBITUM</th><th class="r">Rezultatas</th><th class="r">Balansas mėn. gale</th></tr>${F.map(x=>{run=r(run+x.res);return `<tr><td>${esc(mLabel(x.m))}</td><td class="r nw">${eur(x.inc)}<br><small class="mu">${esc(x.incT)}</small>${x.m!=F[0].m?`<br><small class="mu">3 mėn. ${eur(D.AV[3].v)} · 6 mėn. ${eur(D.AV[6].v)} · 12 mėn. ${eur(D.AV[12].v)}</small>`:''}</td><td class="r nw">−${eur(x.avg)}</td><td class="r nw" title="${esc(x.sc.map(y=>y.t+' '+eur(y.v)).join('\n'))}">${x.sc.length?'−'+eur(r(x.sc.reduce((a,y)=>a+y.v,0))):'—'}</td><td class="r nw ${x.res<0?'red':''}"><b>${eur(x.res)}</b></td><td class="r nw ${run<0?'red':''}">${eur(run)}</td></tr>`}).join('')}</table></div><p class="note">Pajamos – klinikos moka už praėjusio mėnesio darbus: sausį ateis už gruodžio darbus (išrašyta ir dar bus išrašyta), vėliau – darbų vidurkis (dalininko ir jo darbuotojų; pasirinkite 3, 6 ar 12 mėn.; po suma matysite visus tris, kad būtų aiškus galimas svyravimas; be Vitoldo priemokos). Išlaidos – reguliarių išlaidų, algų ir mokesčių 3 mėnesių vidurkis (be vienkartinių ir be išmokų sau); lizingai ir EBITUM – tikslios grafiko įmokos (užveskite pelę – matysite kurios). Išmokos sau (alga, atskaitingi) čia neįskaitytos – rezultatas parodo, kiek galima išsimokėti.</p>`:'';
 /* 7a. Nuostolio riba */
 let beH='';if(D.cur&&D.AV){const BE=mmBE(D),wv=D.AV[mmWin].v,ok=wv>=BE.exp,ok2=wv>=BE.need,mx=Math.max(BE.need,wv,1);
  const bar=(t,v,c,sub)=>`<div><span>${t}<br><small class="mu">${sub}</small></span><i style="width:${v/mx*100}%;background:${c}"></i><b>${eur(v)}</b></div>`;
  beH=`<h3 style="margin:24px 0 8px">Kiek minimaliai reikia uždirbti per mėnesį</h3>
  <div class="mmwf">${bar('Išlaidos per mėnesį',BE.exp,'var(--c-pay)','tiek reikia, kad balansas nemažėtų')}${bar('+ Išmokos sau (vid. 3 mėn.)',BE.pay,'var(--mu)',esc(mmGen(n))+' alga ir atskaitingi')}${bar('= Reikia uždirbti',BE.need,'var(--c-lim)','kad padengtumėte išlaidas ir išsimokėtumėte kaip įprastai')}${bar(esc(mmWho(team,n))+' darbų vidurkis ('+mmWin+' mėn.)',wv,ok2?'var(--c-in)':ok?'var(--c-pay)':'var(--c-late)',ok2?'✓ užtenka':ok?'išlaidas dengia, bet išsimokėti įprastai neužtenka':'✗ nepadengia net išlaidų')}</div>
  <p class="note" style="margin:8px 0 4px"><b class="${ok?'':'red'}">${ok?`Viršijate ribą ${eur(rnd(wv-BE.exp))} per mėnesį.`:`Trūksta ${eur(rnd(BE.exp-wv))} per mėnesį, kad padengtumėte išlaidas.`}</b> Darbai vertinami kainyno kainomis; pinigai už juos ateina kitą mėnesį.</p>
  <details><summary class="mu">Iš ko sudarytos išlaidos (${BE.cats.length} rūšys)</summary><div class="mmbars">${BE.cats.map(x=>`<div><span>${esc(x.c)}</span><i style="width:${x.v/Math.max(1,BE.cats[0].v)*100}%"></i><b>${eur(x.v)}</b></div>`).join('')}</div>
  <p class="note">3 mėnesių vidurkis: reguliarios išlaidos (nuoma, kuras, maistas, Telia, medžiagos…), darbuotojų algos, VMI, Sodra, draudimas; lizingai ir EBITUM – pagal grafikus. Vienkartinės išlaidos neįskaičiuotos. 32 % mokesčiai nuo išsiimtų grynųjų – atskirai.</p></details>`}
 /* 8. Praėję mėnesiai */
 const hist=[];for(let k=6;k>=1;k--){const mm=mAdd(cm,-k);try{const b=balCalc(mm),w=(planData(mm)||[]).find(x=>x.M.id==D.pid),p=mmPaid(mm,D.pid);hist.push({m:mm,inv:w?r(w.inv):0,inc:mm<balStart?null:(ZAN_BAL[mm]?r((ZAN_BAL[mm].inc[n]||0)+((ZAN_BAL[mm].sub||{})[n]||0)):r((b.inc[n]||0)+(b.sub[n]||0))),ex:p.tot,pay:p.pay,bal:mm<balStart?null:(ZAN_BAL[mm]?ZAN_BAL[mm].bal[n]:b.bal[n]),zan:!!ZAN_BAL[mm]})}catch(e){}}
 const histH=hist.length?`<div class="wrap"><table><tr><th>Mėnuo</th><th class="r">Išrašyta darbų${team.length>1?' (su darbuotojais)':''}</th><th class="r">Gauta pinigų</th><th class="r">Išlaidos</th><th class="r">Išmokėta sau</th><th class="r">Balansas mėn. gale</th><th></th></tr>${hist.map(x=>`<tr><td>${esc(mLabel(x.m))}${x.zan?' <small class="mu">(Žanetos)</small>':''}</td><td class="r nw">${eur(x.inv)}</td><td class="r nw">${x.inc==null?'<span class="mu">—</span>':eur(x.inc)}</td><td class="r nw">−${eur(x.ex)}</td><td class="r nw mu">${x.pay?'−'+eur(x.pay):'—'}</td><td class="r nw ${x.bal<0?'red':''}"><b>${x.bal==null?'<span class="mu">—</span>':eur(x.bal)}</b></td><td><button class="g" onclick="mmM='${x.m}';render()">Atidaryti</button></td></tr>`).join('')}</table></div><p class="note">Gauti pinigai ir balansas skaičiuojami nuo Žanetos balanso pradžios (${esc(mLabel(balStart))}); ankstesniems mėnesiams rodomi darbai ir banko išlaidos.</p>`:'';
 const out=`<!--H--><div class="mmh"><div class="mmseg">${BAL_P.map(x=>`<button class="${x==n?'on':''}" onclick="mmP='${x}';render()">${esc(x)}</button>`).join('')}</div>
  <div class="mmnav"><button class="g" onclick="mmM=mAdd(mmM,-1);render()">‹</button><b>${esc(mLabel(m))}</b><button class="g" onclick="mmM=mAdd(mmM,1);render()" ${m>=cm?'disabled':''}>›</button>${m!=cm?`<button class="g" onclick="mmM='';render()">Šis mėnuo</button>`:''}</div></div>
 <!--/H--><p class="note" style="margin:4px 0 12px">${esc(n)}${team.length>1?' su komanda ('+team.slice(1).map(x=>esc(x.n.split(' ')[0])).join(', ')+')':''}. Paspauskite bet kurią kortelę – pamatysite, iš ko skaičius sudarytas.</p>
 <div class="mmg">
  ${card('w','var(--c-info)','tooth','Darbai',eur(T('inv')+(D.past?0:T('dn')+T('go'))),D.past?'išrašyta':'išrašyta '+eur(T('inv'))+' · dar bus išrašyta '+eur(r(T('dn')+T('go'))),worksBody)}
  ${card('i','var(--c-in)','in','Gauta iš klinikų',eur(gotT+(B.sub[n]||0)),'laukiama dar '+eur(recv),incBody)}
  ${card('p','var(--c-pay)','out','Išleista',eur(P.tot),P.pay?'ir išmokėta sau '+eur(P.pay):'tikri banko mokėjimai',paidBody)}
  ${D.past?'':card('a','var(--c-pay)','cal','Dar laukia mokėti',eur(waitT),'žinomi mokėjimai iki '+mmEnd(m).slice(5),waitBody)}
  ${D.past?'':card('f','var(--c-pay)','trend','Prognozė (vidurkis)',eur(fcT),'dar neatėjusios sąskaitos',fcBody)}
 </div>
 ${D.past?`<h3 style="margin:20px 0 8px">${esc(mLabel(m))} pabaigoje: <span class="${B.bal[n]<0?'red':''}">${eur(B.bal[n])}</span></h3><p class="note">Mėnesio pradžia ${eur(B.open[n])}, gauta ${eur(r((B.inc[n]||0)+(B.sub[n]||0)))}, išleista ${eur(r((B.exp[n]||0)+(B.mat[n]||0)+(B.vis[n]||0)+(B.pm[n]||0)))}.</p>`:`<h3 style="margin:20px 0 8px">Kiek liks mėnesio pabaigoje</h3>${wf}`}
 ${beH}${futH?`<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin:24px 0 8px"><h3 style="margin:0">Ateinantys mėnesiai (prognozė)</h3><span class="mmseg">Darbų vidurkis: ${[3,6,12].map(k=>`<button class="${mmWin==k?'on':''}" style="padding:4px 12px;font-size:13px" onclick="mmWin=${k};render()">${k} mėn.${D.AV&&D.AV[k].n<k?' ('+D.AV[k].n+')':''}</button>`).join('')}</span></div>${futH}`:''}
 ${histH?`<h3 style="margin:24px 0 8px">Praėję mėnesiai</h3>${histH}`:''}`;
 if(!st)return out;
 /* telefonui: be valdymo mygtukų ir nuorodų į kitus programos langus */
 return out.replace(/<!--H-->[\s\S]*?<!--\/H-->/,'').replace(/<button[^>]*>[\s\S]*?<\/button>/g,'').replace(/ onclick="[^"]*"/g,'').replace(/<a href="#"[^>]*>([\s\S]*?)<\/a>/g,'$1').replace(/<span class="mmseg">Darbų vidurkis: <\/span>/,'<small class="mu">darbų vidurkis '+mmWin+' mėn.</small>').replace(/ ontoggle="[^"]*"/g,'').replace(/ open(?=[ >])/g,'')}
/* Telefono programėlei: dalininko „Mano mėnuo“ (ir Matui – visų dalininkų bei įmonės) – perskaičiuojama ne dažniau kaip kas 5 min. */
/* Įmonės vaizdas vadovo telefonui: sprendimai → pinigai → gamyba → mėnesio rezultatas → mokėjimai. Tik skaitymui, be nuorodų į kompiuterio langus */
function coHtml(){try{const td=today(),cm=td.slice(0,7),B=bankState(),L=limData(td.slice(0,4)),P=homePay(dstr(new Date(Date.now()+7*864e5))),rc=db.invoices.filter(i=>!i.paid),rs=rnd(rc.reduce((a,i)=>a+invTot(i),0)),rf=rnd(rc.filter(i=>(i.date||'')>td).reduce((a,i)=>a+invTot(i),0)),A=db.orders.filter(o=>!o.invoiceId),dn=A.filter(o=>done(o.status)),G=hPayGroups(),e0=v=>eur(v).replace(/,\d\d/,'');
 /* Kortelė atsiskleidžia paspaudus (details – be skripto, nes telefone rodomas paruoštas HTML) */
 const k=(ic,t,v,s,c,body)=>`<details class="cok" style="--mc:var(--c-${c})"><summary><span>${ico(ic)}${t}</span><b>${v}</b><small>${s}</small><em></em></summary><div class="cod">${body||'<p class="note">Duomenų nėra.</p>'}</div></details>`;
 const tb=R=>R.length?`<table class="st">${R.join('')}</table>`:'<p class="note">Nėra.</p>',tr=(l,m,v,cls)=>`<tr><td>${l}${m?`<br><small class="mu">${m}</small>`:''}</td><td class="r nw ${cls||''}">${v}</td></tr>`,head=(t,v)=>`<h4><span>${esc(t)}</span><b>${eur(v)}</b></h4>`,md=d=>esc(String(d||'').slice(5));
 const bankB=B?tb((db.bank.tx||[]).map((t,i)=>[t,i]).sort((a,b)=>a[0].d<b[0].d?1:a[0].d>b[0].d?-1:b[1]-a[1]).slice(0,20).map(([t])=>tr(esc(t.cp||t.r||'—'),md(t.d),eur(t.a),t.a<0?'':'grn')))+'<p class="note">Paskutinės 20 operacijų.</p>':'';
 const byC={};rc.forEach(i=>{const n=clShort(cni(i));(byC[n]=byC[n]||[]).push(i)});
 const clinB=Object.entries(byC).map(([n,L2])=>[n,L2,rnd(L2.reduce((a,i)=>a+invTot(i),0))]).sort((a,b)=>b[2]-a[2]).map(([n,L2,v])=>head(n,v)+tb(L2.sort((a,b)=>a.date<b.date?-1:1).map(i=>tr(esc(i.rivNo||(periodOf(i)?mLabel(periodOf(i)):'Sąskaita')),esc(i.date||'')+((i.date||'')>td?' · būsima data':''),eur(invTot(i)))))).join('');
 const payL=L2=>tb(L2.map(x=>tr(esc(x.l),x.d,eur(x.v))));
 const payB=(P.od.length?head('Pradelsta',P.osum)+payL(P.od):'')+head('Per 7 dienas',P.sum)+payL(P.soon);
 const exp=rnd(L.exp+(L.In?0:L.fw)),limB=tb([L.C?tr('Žanetos (Rivilės) suma','',eur(+L.C.amt||0)):'',L.A.length?tr('Pridėta ranka','',eur(rnd(L.A.reduce((a,x)=>a+(+x.amt||0),0)))):'',...L.after.map(i=>tr(esc(clShort(cni(i))),esc((i.rivNo?i.rivNo+' · ':'')+(i.date||'')),eur(invTot(i)))),tr('<b>Išrašyta iš viso</b>','',`<b>${eur(L.now)}</b>`),L.nis?tr('Atlikta, dar neišrašyta','',eur(L.nis)):'',L.plan?tr('Planuojama','',eur(L.plan)):'',L.wipOn&&L.wip?tr('Gamyboje','',eur(L.wip)):'',tr('<b>Liko iki 300 000 €</b>','',`<b>${eur(rnd(300000-exp))}</b>`,exp>300000?'red':''),L.nx+L.fw&&L.In?tr('Perkelta į kitus metus','',eur(rnd(L.nx+L.fw))):''].filter(Boolean));
 const tech=db.techs.map(t=>{const X=A.filter(o=>o.techId==t.id),lab=X.filter(o=>labSt(o.status)),cl=X.filter(o=>o.status=='Pas kliniką'),lt=X.filter(late),d=X.filter(o=>done(o.status));return {n:t.name.split(' ')[0],lab:lab.length,cl:cl.length,lt:lt.length,d:sum(d)}}).filter(x=>x.lab||x.cl||x.lt||x.d),S=f=>tech.reduce((a,x)=>a+x[f],0);
 const LT=A.filter(late).sort((a,b)=>a.due<b.due?-1:1);
 const U=planData(cm).map(u=>({n:u.M.name.split(' ')[0],fc:u.fc,be:u.be||null}));
 return `${decHtml(decisions().map(x=>({...x,go:'',l:''}))).replace(/<span class="dl">[^<]*<\/span>/g,'')}
 <h3>Pinigai</h3><div class="cogrid">${k('bank','Banke',B?eur(B.v):'—',B?(B.old?`<b class="red">${B.d}, ${B.days} d. senumo</b>`:B.d):'','bank',bankB)}${k('in','Klinikos skolingos',eur(rs),rf?`iš jų su būsima data ${e0(rf)}`:pl3(rc.length,'sąskaita','sąskaitos','sąskaitų'),'in',clinB)}${k('cal','Mokėti per 7 d.',eur(P.sum),P.osum?`<b class="red">ir pradelsta ${e0(P.osum)}</b>`:'','pay',payB)}${k('limit','Metų pajamos',eur(L.now),`riba 300 000 €, numatoma ${e0(L.exp+(L.In?0:L.fw))}`,'lim',limB)}</div>
 <h3>Gamyba dabar</h3><table class="st cot"><tr><th>Technikas</th><th class="r">Laborat.</th><th class="r">Klinikoje</th><th class="r">Vėluoja</th><th class="r">Neišrašyta</th></tr>${tech.map(x=>`<tr><td>${esc(x.n)}</td><td class="r">${x.lab||'—'}</td><td class="r">${x.cl||'—'}</td><td class="r">${x.lt?`<b class="red">${x.lt}</b>`:'—'}</td><td class="r nw">${x.d?e0(x.d):'—'}</td></tr>`).join('')}<tr><td><b>Iš viso</b></td><td class="r"><b>${S('lab')}</b></td><td class="r"><b>${S('cl')}</b></td><td class="r"><b>${S('lt')}</b></td><td class="r nw"><b>${e0(S('d'))}</b></td></tr></table>
 ${LT.length?`<details><summary>Vėluojantys darbai (${LT.length})</summary><table class="st">${LT.map(o=>`<tr><td><b>${esc(o.num)}</b> ${esc(o.patient)}<br><small class="mu">${esc(clShort(cn(o.clientId)))} · ${esc(tn(o.techId).split(' ')[0])}${o.stage?' · '+esc(o.stage):''}</small></td><td class="r nw red">${esc(o.due.slice(5))}</td></tr>`).join('')}</table></details>`:''}
 <h3>${esc(mLabel(cm))}: ar mėnuo pelningas</h3><table class="st cot"><tr><th>Dalininkas</th><th class="r">Darbų prognozė</th><th class="r">Išlaidos</th><th class="r">Skirtumas</th></tr>${U.map(u=>`<tr><td>${esc(u.n)}</td><td class="r nw">${e0(u.fc)}</td><td class="r nw">${u.be==null?'—':e0(u.be)}</td><td class="r nw">${u.be==null?'—':`<b class="${u.fc<u.be?'red':''}">${e0(u.fc-u.be)}</b>`}</td></tr>`).join('')}</table><p class="note">Darbų vertė su darbuotojais ir vidutinės mėnesio išlaidos (be išmokų sau).</p>
 <h3>Mokėjimų eilė</h3>${G.map(g=>`<details class="coq"><summary><span>${esc(g.t)}<small>${pl3(g.L.length,'mokėjimas','mokėjimai','mokėjimų')}</small></span><b>${eur(g.sum)}</b></summary><table class="st">${g.L.map(x=>`<tr><td>${esc(x.l)}<br><small class="mu">${x.d||'be termino'}</small></td><td class="r nw">${eur(x.v)}</td></tr>`).join('')}</table></details>`).join('')}`}
 catch(e){console.warn('Įmonė',e);return '<p class="note red">Įmonės suvestinės suskaičiuoti nepavyko.</p>'}}
var MM_SUM={t:0,h:{},co:''};
function mmSum(){const now=Date.now();if(now-MM_SUM.t<3e5&&Object.keys(MM_SUM.h).length)return MM_SUM;memoClear();const h={};
 BAL_P.forEach(n=>{try{h[n]=vMM(n,today().slice(0,7),1)}catch(e){h[n]='<p class="note red">Nepavyko suskaičiuoti.</p>'}});
 const co=coHtml();
 MM_SUM={t:now,h,co,at:new Date().toLocaleString('lt-LT',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'})};return MM_SUM}
/* Sunkiems skaičiavimams – atmintis (žr. memo() 01-pagrindas.js). Rezultatai tik skaitomi, todėl saugu grąžinti tą patį objektą. */
(function(){const w=(n,kf)=>{const f=window[n];if(typeof f!='function'||f.memo)return;const g=function(...a){return memo(n+'|'+kf(a),()=>f.apply(this,a))};g.memo=1;window[n]=g};
 w('planData',a=>a[0]);w('expRows',()=>'');w('mmPaid',a=>a[0]+'|'+a[1]);w('mmSched',a=>a[0]+'|'+a[1]+'|'+a[2]);w('balCalc',a=>a[0])})();
