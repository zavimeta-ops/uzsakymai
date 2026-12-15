
/* ==== Gamybos ataskaita (2026-12-15) ====
   Keturios dalys: „Dabar gamyboje“ (kur stovi darbai, kas vėluoja, kas užstrigo, krūvis), „Pagaminta“ (per laikotarpį: kiek, kas, kokių darbų,
   kiek laiko užtruko, korekcijos, tendencija), „Atlyginimai“ (Rimos plokštelės) ir „Išrašymas klinikoms“ (spausdinamos ataskaitos, neišrašyti darbai).
   Filtrai bendri: technikas (dalininkas su darbuotojais arba vienas žmogus), klinika, laikotarpis.
   Pastaba: šis failas surenkamas po render() iškvietimo, todėl čia tik function ir var. */
var gsec='now',gT='',gC='',gPer='m0',gOpen='',gGrp='t';
function gDays(a,b){if(!a||!b)return null;return Math.round((new Date(b)-new Date(a))/864e5)}
function gFilt(o){if(gC&&o.clientId!=gC)return false;if(!gT)return true;const k=gT.slice(2);return gT[0]=='p'?mOf(o.techId||'')==k:(o.techId||'')==k}
/* Darbo rūšis pagal kainyną (be žandikaulio ir „ant implanto“ priedų) */
function gGroupOf(name){if(/^Darbai pagal sąskaitą/i.test(String(name)))return 'Sąskaitos be išskaidymo į darbus';const b=String(name||'').trim().replace(JAW_RE,'').replace(IMP_RE,'').trim(),p=db.prices.find(x=>x.name==b)||db.prices.find(x=>x.name==String(name).trim());
 if(p&&p.group)return p.group;if(/^Ti bazė/i.test(b))return 'Implantų dalys';const c=catOf(name);return c=='plate'?'Išimami protezai':c=='tray'?'Išimami protezai':'Kita'}
function gItems(o){return o.items.filter(i=>!i.base&&String(i.name).trim()).map(i=>({n:wShort(String(i.name).replace(JAW_RE,'').trim()),g:gGroupOf(i.name),q:+i.qty||1,v:(+i.qty||1)*(+i.price||0)}))}
function gCorr(o){return (o.hist||[]).some(h=>h.s==STG.KOR)||o.stage==STG.KOR}
function gPeriod(){const cm=today().slice(0,7);if(gPer=='m0')return {a:cm,b:cm,l:mLabel(cm)};if(gPer=='m1'){const m=mAdd(cm,-1);return {a:m,b:m,l:mLabel(m)}}
 if(gPer=='q')return {a:mAdd(cm,-2),b:cm,l:'paskutiniai 3 mėn.'};if(gPer=='y')return {a:mAdd(cm,-11),b:cm,l:'paskutiniai 12 mėn.'};return {a:gPer,b:gPer,l:mLabel(gPer)}}
function gTechOpts(){return `<option value="">Visi technikai</option>`+parts().map(t=>{const emp=db.techs.filter(x=>x.masterId==t.id&&mOf(x.id)==t.id);
 return `<option value="p:${t.id}" ${gT=='p:'+t.id?'selected':''}>${esc(t.name)}${emp.length?' + '+emp.map(x=>esc(x.name.split(' ')[0])).join(', '):''}</option>`+emp.map(x=>`<option value="t:${x.id}" ${gT=='t:'+x.id?'selected':''}>&nbsp;&nbsp;&nbsp;${esc(x.name)}: tik asmeniniai</option>`).join('')}).join('')}
/* Paspaudžiama eilutė/kortelė: atsiveria užsakymų sąrašas */
var GL={};
/* raktas – trumpas maišos kodas, kad pavadinimai su kabutėmis nesugadintų onclick */
function gKey(k,L){let h=0;for(const ch of String(k))h=(h*31+ch.charCodeAt(0))|0;const id='k'+(h>>>0).toString(36);GL[id]=L;return id}
function gLink(k,L,v){k=gKey(k,L);return `<a href="#" onclick="gGo('${k}');return false">${v}</a>`}
function gCard(k,L,v,l,color,sub){k=gKey(k,L);return `<div class="clk gk ${gOpen==k?'on':''}" style="--kc:${color}" onclick="gGo('${k}')"><b style="color:${color}">${v}</b><span>${l}</span>${sub?`<small class="mu">${sub}</small>`:''}</div>`}
/* atidaro / uždaro sąrašą ir nuslenka prie jo */
function gGo(k){gOpen=gOpen==k?'':k;render();if(gOpen)setTimeout(()=>{const l=document.querySelector('.olist');if(l)l.scrollIntoView({behavior:'smooth',block:'start'})},0)}
function gList(){if(!gOpen||!GL[gOpen])return '';return ordList(GL[gOpen],esc(GL[gOpen].title||'Užsakymai'),"gOpen=''")}
function gBar(v,mx,color){return `<i class="gbar" style="width:${mx?Math.max(2,v/mx*100):0}%;background:${color}"></i>`}

/* ---- 1. Dabar gamyboje ---- */
function gNow(){const td=today(),W=db.orders.filter(o=>!o.invoiceId&&!done(o.status)&&gFilt(o)),inL=o=>labSt(o.status),S=L=>sum(L);
 const T=(L,t)=>{L.title=t;return L};
 const lab=T(W.filter(inL),'Gaminama laboratorijoje'),cl=T(W.filter(o=>!inL(o)),'Pas kliniką, laukiama grįžtant'),lt=T(W.filter(late),'Vėluoja');
 const wk=dstr(new Date(Date.now()+7*864e5)),soon=T(lab.filter(o=>o.due&&o.due<=wk),'Atiduoti per 7 dienas');
 const lastD=o=>{const h=(o.hist||[]).slice(-1)[0];return h?h.d:o.date},stuck=T(cl.filter(o=>gDays(lastD(o),td)>14),'Pas kliniką ilgiau nei 14 d.');
 const old=T(W.filter(o=>gDays(o.date,td)>30),'Gamyboje ilgiau nei 30 d.');
 let h=`<div class="cards">${gCard('n-lab',lab,lab.length,'Gaminama laboratorijoje','var(--c-bank)',eur(S(lab)))}${gCard('n-cl',cl,cl.length,'Pas kliniką, laukiama grįžtant','var(--c-info)',eur(S(cl)))}${gCard('n-late',lt,lt.length,'Vėluoja',lt.length?'var(--c-late)':'var(--mu)','terminas praėjo')}${gCard('n-soon',soon,soon.length,'Atiduoti per 7 dienas','var(--c-pay)',eur(S(soon)))}${gCard('n-stuck',stuck,stuck.length,'Pas kliniką > 14 d.',stuck.length?'var(--c-pay)':'var(--mu)','galbūt pamiršta')}${gCard('n-old',old,old.length,'Gamyboje > 30 d.',old.length?'var(--c-late)':'var(--mu)','nuo gavimo')}</div><!--GLIST-->`;
 /* Kur stovi darbai: etapai laboratorijoje ir paskutinis atiduotas etapas pas kliniką */
 const rows=[];STAGES.forEach(s=>{const L=T(lab.filter(o=>o.stage==s),'Laboratorijoje: '+s);if(L.length)rows.push({l:'🔧 '+s,sub:'gaminama laboratorijoje',L,k:'s-l-'+s})});
 const noS=T(lab.filter(o=>!STAGES.includes(o.stage)),'Laboratorijoje: kitas etapas');if(noS.length)rows.push({l:'🔧 Kitas / nenustatytas etapas',sub:'gaminama laboratorijoje',L:noS,k:'s-l-x'});
 const byCl={};cl.forEach(o=>{const s=((o.hist||[]).slice(-1)[0]||{}).s||'—';(byCl[s]=byCl[s]||[]).push(o)});Object.entries(byCl).forEach(([s,L])=>{T(L,'Pas kliniką po: '+s);rows.push({l:'🏥 Pas kliniką po „'+s+'“',sub:'laukiama, kol grįš',L,k:'s-c-'+s})});
 const mxS=Math.max(1,...rows.map(r=>S(r.L)));
 h+=`<h3 style="margin:20px 0 4px">Kur dabar stovi darbai</h3><p class="note">Kiekvienas neužbaigtas užsakymas: kuriame etape gaminamas arba po kurio etapo laukiamas iš klinikos. Paspauskite eilutę – pamatysite užsakymus.</p>
 <div class="wrap"><table><tr><th>Etapas</th><th class="r">Užsakymų</th><th class="r">Vėluoja</th><th class="r">Vid. dienų nuo gavimo</th><th style="width:30%"></th><th class="r">Suma</th></tr>${rows.map(r=>{const ln=r.L.filter(late).length,ag=Math.round(r.L.reduce((a,o)=>a+(gDays(o.date,td)||0),0)/r.L.length);
  const lk=gLink(r.k,r.L,esc(r.l));return `<tr class="${gOpen==gKey(r.k,r.L)?'on':''}"><td>${lk}<br><small class="mu">${r.sub}</small></td><td class="r">${r.L.length}</td><td class="r">${ln?`<b class="red">${ln}</b>`:'—'}</td><td class="r ${ag>30?'red':''}">${ag}</td><td>${gBar(S(r.L),mxS,r.k[2]=='l'?'var(--c-bank)':'var(--c-info)')}</td><td class="r nw">${eur(S(r.L))}</td></tr>`}).join('')||'<tr><td colspan="6" class="empty">Gamyboje darbų nėra.</td></tr>'}</table></div>`;
 /* Pagal techniką / kliniką */
 const G={};W.forEach(o=>{const k=gGrp=='c'?o.clientId+'|'+(o.subK||''):(gT?o.techId||'':mOf(o.techId||''));(G[k]=G[k]||[]).push(o)});
 const nm=k=>gGrp=='c'?cn(k.split('|')[0])+subTxt(k.split('|')[0],k.split('|')[1]):pName(k);
 h+=`<div style="display:flex;gap:12px;align-items:center;margin:22px 0 6px;flex-wrap:wrap"><h3 style="margin:0">Gamyboje pagal ${gGrp=='c'?'klinikas':'technikus'}</h3><span class="chips"><button class="chip ${gGrp=='t'?'on':''}" onclick="gGrp='t';render()">Technikai</button><button class="chip ${gGrp=='c'?'on':''}" onclick="gGrp='c';render()">Klinikos</button></span></div>
 <div class="wrap"><table><tr><th>${gGrp=='c'?'Klinika':'Technikas'}</th><th class="r">Užsakymų</th><th class="r">Laboratorijoje</th><th class="r">Pas kliniką</th><th class="r">Vėluoja</th><th class="r">Iš viso</th></tr>${Object.entries(G).sort((a,b)=>S(b[1])-S(a[1])).map(([k,L])=>{const n=nm(k),a=T(L.filter(inL),n+' · laboratorijoje'),b=T(L.filter(o=>!inL(o)),n+' · pas kliniką'),c=T(L.filter(late),n+' · vėluoja');T(L,n+' · gamyboje');const kk='g-'+gGrp+'-'+k;
  return `<tr><td class="w">${gLink(kk,L,esc(gGrp=='c'?clShort(n):n))}</td><td class="r">${L.length}</td><td class="r nw">${a.length?gLink(kk+'-l',a,eur(S(a))):'—'}</td><td class="r nw">${b.length?gLink(kk+'-c',b,eur(S(b))):'—'}</td><td class="r">${c.length?gLink(kk+'-x',c,`<b class="red">${c.length}</b>`):'—'}</td><td class="r nw"><b>${eur(S(L))}</b></td></tr>`}).join('')}
 <tr class="tot"><th>Iš viso</th><th class="r">${W.length}</th><th class="r">${eur(S(lab))}</th><th class="r">${eur(S(cl))}</th><th class="r">${lt.length||'—'}</th><th class="r">${eur(S(W))}</th></tr></table></div>`;
 /* Krūvis: kiek darbų atiduoti kiekvieną dieną (laboratorijoje esantys) */
 const days=[];for(let i=0;i<14;i++){const d=dstr(new Date(Date.now()+i*864e5));days.push(d)}
 const techs=[...new Set(lab.map(o=>o.techId||''))].sort((a,b)=>tn(a).localeCompare(tn(b),'lt'));
 if(techs.length){const cnt=(t,d)=>lab.filter(o=>(o.techId||'')==t&&o.due==d&&!late(o)),lateT=t=>lab.filter(o=>(o.techId||'')==t&&late(o));
  h+=`<h3 style="margin:22px 0 4px">Krūvis: ką atiduoti ateinančias 2 savaites</h3><p class="note">Laboratorijoje esantys darbai pagal etapo terminą. Skaičius – užsakymų tą dieną (oranžinė – 2–3, raudona – 4 ir daugiau); paspaudus – sąrašas. Vėluojantys – atskirame stulpelyje.</p>
  <div class="wrap"><table class="gload"><tr><th>Technikas</th><th class="r">Vėluoja</th>${days.map(d=>{const wd=new Date(d).getDay();return `<th class="r ${wd==0||wd==6?'we':''}">${['S','P','A','T','K','Pn','Š'][wd]}<br><small>${d.slice(8)}</small></th>`}).join('')}<th class="r">Vėliau</th></tr>
  ${techs.map(t=>{const lt2=T(lateT(t),tn(t)+' · vėluoja'),later=T(lab.filter(o=>(o.techId||'')==t&&(!o.due||o.due>days[13])),tn(t)+' · vėliau / be termino');
   return `<tr><td class="nw">${tnH(t)}</td><td class="r">${lt2.length?gLink('ld-'+t,lt2,`<b class="red">${lt2.length}</b>`):'—'}</td>${days.map(d=>{const L=T(cnt(t,d),tn(t)+' · '+d),wd=new Date(d).getDay();return `<td class="r ${wd==0||wd==6?'we':''} ${L.length>=4?'hot':L.length>=2?'mid':''}">${L.length?gLink('l-'+t+d,L,L.length):''}</td>`}).join('')}<td class="r mu">${later.length?gLink('lv-'+t,later,later.length):'—'}</td></tr>`}).join('')}</table></div>`}
 return h}

/* ---- 2. Pagaminta per laikotarpį ---- */
function gDone(){const P=gPeriod(),inP=o=>{const m=(o.doneAt||'').slice(0,7);return m>=P.a&&m<=P.b},D=db.orders.filter(o=>done(o.status)&&o.doneAt&&inP(o)&&gFilt(o)),S=L=>sum(L),T=(L,t)=>{L.title=t;return L};
 /* įvesti atgaline data (gavimo ir atlikimo data ta pati, be įvedimo laiko) – trukmei netinka */
 const real=o=>!(o.date==o.doneAt&&!o.createdAt),lead=L=>{const x=L.filter(real).map(o=>gDays(o.date,o.doneAt)).filter(v=>v!=null&&v>=0);return x.length?Math.round(x.reduce((a,v)=>a+v,0)/x.length):null};
 const cor=T(D.filter(gCorr),'Su korekcija'),dur=lead(D);T(D,'Užbaigta: '+P.l);
 const ontime=(()=>{const H=D.flatMap(o=>(o.hist||[]).filter(h=>h.due));if(!H.length)return null;return Math.round(H.filter(h=>h.d<=h.due).length/H.length*100)})();
 const pers=[['m0','Šis mėnuo'],['m1','Praėjęs'],['q','3 mėn.'],['y','12 mėn.']];
 let h=`<div class="bar" style="margin-bottom:10px"><span class="chips">${pers.map(([k,l])=>`<button class="chip ${gPer==k?'on':''}" onclick="gPer='${k}';gOpen='';render()">${l}</button>`).join('')}</span><label style="margin:0">arba mėnuo <input type="month" value="${/^\d{4}-\d\d$/.test(gPer)?gPer:''}" onchange="gPer=this.value||'m0';gOpen='';render()"></label></div>
 <div class="cards">${gCard('d-all',D,D.length,'Užbaigta užsakymų','var(--c-in)',esc(P.l))}${gCard('d-sum',D,eur(S(D)),'Pagaminta už','var(--c-in)',D.length?'vid. užsakymas '+eur(S(D)/D.length):'')}
 <div class="gk" style="--kc:var(--c-info)"><b style="color:var(--c-info)">${dur==null?'—':dur+' d.'}</b><span>Vid. gamybos trukmė</span><small class="mu">nuo gavimo iki atidavimo${D.filter(real).length<D.length?' · iš '+D.filter(real).length+' užs.':''}</small></div>
 ${gCard('d-cor',cor,cor.length,'Su korekcija',cor.length?'var(--c-pay)':'var(--mu)',D.length?Math.round(cor.length/D.length*100)+' % užsakymų':'')}
 <div class="gk" style="--kc:var(--c-lim)"><b style="color:var(--c-lim)">${ontime==null?'—':ontime+' %'}</b><span>Etapai atiduoti laiku</span><small class="mu">${ontime==null?'skaičiuojama nuo 2026-12-16':'pagal etapo terminą'}</small></div></div><!--GLIST-->`;
 if(!D.length)return h+'<div class="wrap"><div class="empty">Per šį laikotarpį užbaigtų užsakymų nėra (pagal filtrus).</div></div>';
 /* Darbų rūšys */
 const R={};D.forEach(o=>gItems(o).forEach(i=>{const g=R[i.g]=R[i.g]||{q:0,v:0,n:{},O:new Set()};g.q+=i.q;g.v+=i.v;g.O.add(o);const x=g.n[i.n]=g.n[i.n]||{q:0,v:0,O:new Set()};x.q+=i.q;x.v+=i.v;x.O.add(o)}));
 const Rv=Object.entries(R).sort((a,b)=>b[1].v-a[1].v),totV=Rv.reduce((a,[,g])=>a+g.v,0),mxG=Math.max(1,...Rv.map(([,g])=>g.v));
 h+=`<h3 style="margin:20px 0 4px">Kokie darbai pagaminti</h3><p class="note">Pagal kainyno grupes, po kiekviena grupe – atskiri darbai: kiekis, suma, vidutinė kaina, gamybos trukmė. Paspauskite skaičių – matysite užsakymus.</p>
 <div class="wrap"><table><tr><th>Darbų rūšis</th><th class="r">Vnt.</th><th class="r">Užsakymų</th><th class="r">Vid. trukmė</th><th style="width:26%"></th><th class="r">Suma</th><th class="r">Dalis</th></tr>${Rv.map(([g,x])=>{const O=T([...x.O],g);const k='w-'+g;
  return `<tr class="grp"><td><b>${esc(g)}</b></td><td class="r"><b>${x.q}</b></td><td class="r">${gLink(k,O,O.length)}</td><td class="r">${lead(O)??'—'} d.</td><td>${gBar(x.v,mxG,'var(--c-in)')}</td><td class="r nw"><b>${eur(x.v)}</b></td><td class="r">${totV?Math.round(x.v/totV*100):0} %</td></tr>`
  +Object.entries(x.n).sort((a,b)=>b[1].v-a[1].v).map(([n,y])=>{const O2=T([...y.O],n);return `<tr class="gsub"><td class="w" style="padding-left:24px">${gLink('w-'+g+'-'+n,O2,esc(n))}</td><td class="r">${y.q}</td><td class="r">${O2.length}</td><td class="r mu">${lead(O2)??'—'} d.</td><td><small class="mu">vid. ${eur(y.q?y.v/y.q:0)}/vnt.</small></td><td class="r nw">${eur(y.v)}</td><td class="r mu">${totV?Math.round(y.v/totV*100):0} %</td></tr>`}).join('')}).join('')}</table></div>`;
 /* Technikai */
 const TT={};D.forEach(o=>{const k=o.techId||'';(TT[k]=TT[k]||[]).push(o)});const grpN=Rv.slice(0,4).map(([g])=>g);
 h+=`<h3 style="margin:22px 0 4px">Kas pagamino</h3><p class="note">Kiekvienas technikas atskirai (Rima ir Klaudijus – atskirai nuo Mato). Vienetai pagal pagrindines darbų rūšis.</p>
 <div class="wrap"><table><tr><th>Technikas</th><th class="r">Užsakymų</th>${grpN.map(g=>`<th class="r">${esc(g)}, vnt.</th>`).join('')}<th class="r">Vid. trukmė</th><th class="r">Korekcijos</th><th class="r">Suma</th></tr>${Object.entries(TT).sort((a,b)=>S(b[1])-S(a[1])).map(([t,L])=>{T(L,tn(t)+' · '+P.l);const c=T(L.filter(gCorr),tn(t)+' · su korekcija');
  return `<tr><td class="nw">${gLink('t-'+t,L,esc(tn(t)))}</td><td class="r">${L.length}</td>${grpN.map(g=>{const q=L.reduce((a,o)=>a+gItems(o).filter(i=>i.g==g).reduce((s,i)=>s+i.q,0),0);return `<td class="r">${q||'—'}</td>`}).join('')}<td class="r">${lead(L)??'—'} d.</td><td class="r">${c.length?gLink('tc-'+t,c,c.length):'—'}</td><td class="r nw"><b>${eur(S(L))}</b></td></tr>`}).join('')}
 <tr class="tot"><th>Iš viso</th><th class="r">${D.length}</th>${grpN.map(g=>`<th class="r">${R[g].q}</th>`).join('')}<th class="r">${dur??'—'} d.</th><th class="r">${cor.length||'—'}</th><th class="r">${eur(S(D))}</th></tr></table></div>`;
 /* Klinikos */
 const CC={};D.forEach(o=>{const k=o.clientId+'|'+(o.subK||'');(CC[k]=CC[k]||[]).push(o)});const mxC=Math.max(1,...Object.values(CC).map(S));
 h+=`<h3 style="margin:22px 0 4px">Kam pagaminta</h3><div class="wrap"><table><tr><th>Klinika</th><th class="r">Užsakymų</th><th class="r">Vid. trukmė</th><th style="width:30%"></th><th class="r">Suma</th><th class="r">Dalis</th></tr>${Object.entries(CC).sort((a,b)=>S(b[1])-S(a[1])).map(([k,L])=>{const [c,sb]=k.split('|'),n=clShort(cn(c))+(sb&&subName(c,sb)?' ('+subName(c,sb)+')':'');T(L,n+' · '+P.l);
  return `<tr><td class="w">${gLink('c-'+k,L,esc(n))}</td><td class="r">${L.length}</td><td class="r">${lead(L)??'—'} d.</td><td>${gBar(S(L),mxC,'var(--c-in)')}</td><td class="r nw">${eur(S(L))}</td><td class="r">${Math.round(S(L)/Math.max(1,S(D))*100)} %</td></tr>`}).join('')}</table></div>`;
 /* Plokštelinių protezų etapų trukmė */
 const PL=D.filter(o=>(o.hist||[]).length>=2),seg={};PL.forEach(o=>{let prev=o.date,ps='Gavimas';(o.hist||[]).forEach(hh=>{const k=ps+' → '+hh.s,d=gDays(prev,hh.d);if(d!=null&&d>=0){(seg[k]=seg[k]||[]).push(d)}prev=hh.d;ps=hh.s})});
 const SG=Object.entries(seg).filter(([,v])=>v.length>=3).sort((a,b)=>b[1].length-a[1].length).slice(0,8);
 if(SG.length){const mx=Math.max(1,...SG.map(([,v])=>v.reduce((a,x)=>a+x,0)/v.length));
  h+=`<h3 style="margin:22px 0 4px">Kiek užtrunka tarp etapų</h3><p class="note">Vidutinis dienų skaičius nuo vieno atidavimo iki kito (įskaitant laiką pas kliniką). Rodomi etapų perėjimai, kurių buvo bent 3.</p>
  <div class="mmbars">${SG.map(([k,v])=>{const a=v.reduce((s,x)=>s+x,0)/v.length;return `<div><span>${esc(k)} <small class="mu">(${v.length})</small></span><i style="width:${a/mx*100}%;background:var(--c-info)"></i><b>${a.toFixed(1)} d.</b></div>`}).join('')}</div>`}
 /* 12 mėnesių tendencija pagal išrašytus darbus (yra ir istoriniai duomenys) */
 const cm=today().slice(0,7),MS=[];for(let i=11;i>=0;i--)MS.push(mAdd(cm,-i));
 const val=m=>{try{const PD=planData(m)||[],f=x=>x.inv+(m==cm?(x.mem?x.mem.reduce((a,r)=>a+(r.dn||0),0):(x.dn||0)):0);if(!gT)return PD.reduce((a,x)=>a+f(x),0);const k=gT.slice(2);if(gT[0]=='p'){const x=PD.find(x=>x.M.id==k);return x?f(x):0}const x=PD.flatMap(x=>x.mem).find(r=>r.t.id==k);return x?f(x):0}catch(e){return 0}};
 const V=MS.map(val),mxV=Math.max(1,...V),avg=V.slice(0,-1).filter(x=>x>0);
 h+=`<h3 style="margin:22px 0 4px">12 mėnesių tendencija${gT?' – '+esc(gT[0]=='p'?mmWho([{n:tn(gT.slice(2))},...db.techs.filter(x=>x.masterId==gT.slice(2)).map(x=>({n:x.name}))],''):tn(gT.slice(2))):''}</h3><p class="note">Išrašyta klinikoms darbų pagal darbų mėnesį; šis mėnuo (šviesesnis) – išrašyta ir jau atlikta, bet dar neišrašyta${gC?' (visų klinikų – klinikos filtras čia netaikomas)':''}. Brūkšnys – užbaigtų mėnesių vidurkis ${eur(avg.length?avg.reduce((a,x)=>a+x,0)/avg.length:0)}.</p>
 <div class="gtrend">${MS.map((m,i)=>`<div title="${esc(mLabel(m))}: ${eur(V[i])}"><b>${V[i]?Math.round(V[i]/100)/10+'k':''}</b><i style="height:${V[i]/mxV*100}%;${m==cm?'opacity:.55':''}"></i><span>${m.slice(5)}</span></div>`).join('')}<em style="bottom:${(avg.length?avg.reduce((a,x)=>a+x,0)/avg.length:0)/mxV*140+22}px"></em></div>`;
 return h}

/* ---- Visa ataskaita ---- */
function vRep(){GL={};const secs=[['now','🔧 Dabar gamyboje'],['done','✅ Pagaminta'],['pay','👩‍🔧 Atlyginimai'],['bill','🧾 Išrašymas klinikoms']];
 const cls=db.clients.filter(c=>db.orders.some(o=>o.clientId==c.id)).sort((a,b)=>clShort(a.name).localeCompare(clShort(b.name),'lt'));
 const filt=gsec=='now'||gsec=='done'?`<div class="bar"><select onchange="gT=this.value;gOpen='';render()">${gTechOpts()}</select><select onchange="gC=this.value;gOpen='';render()"><option value="">Visos klinikos</option>${cls.map(c=>`<option value="${c.id}" ${gC==c.id?'selected':''}>${esc(clShort(c.name))}</option>`).join('')}</select>${gT||gC?`<button class="g" onclick="gT='';gC='';gOpen='';render()">Išvalyti filtrus</button>`:''}</div>`:'';
 /* sąrašas įterpiamas po kortelėmis, kai jau žinomi visi paspaudžiami raktai (ir lentelių eilučių) */
 let body=gsec=='now'?gNow():gsec=='done'?gDone():gsec=='pay'?payHtml():vRep0();body=body.replace('<!--GLIST-->',gList());
 return `<div class="mmseg" style="margin-bottom:12px">${secs.map(([k,l])=>`<button class="${gsec==k?'on':''}" onclick="gsec='${k}';gOpen='';render()">${l}</button>`).join('')}</div>${filt}${body}`}
