/* ---- Sąskaitų išrašymas ---- */
const billBase=o=>!o.invoiceId&&o.clientId==ic&&(!subsOf(ic).length||o.subK==isub)&&(!im||(o.doneAt||o.date).slice(0,7)==im);
/* Filtrai sąskaitų lange: būsena ir technikas. Pažymėti darbai rodomi visada, nepriklausomai nuo filtrų */
let ibs='',ibt='';const IBS=[['','Visi'],['done','Baigti'],['lab','Gamyboje'],['cl','Pas kliniką']];
const ibsK=o=>done(o.status)?'done':o.status=='Pas kliniką'?'cl':'lab';
/* Klinikos užsakymo nr.: iš savo laukelio, o jei tuščias – iš mūsų nr. ar paciento laukelio (pvz. „Rimantas KUR26/171“) */
function clinNo(o){if(o.extNo)return o.extNo;const p=String(cl(o.clientId).extPfx||'').match(/^[^\W\d_]+/u);if(!p||o.br)return '';
 const re=new RegExp('(?:^|\\s)'+p[0]+'\\s*/?\\s*(\\d{2})\\s*[-/]\\s*(\\d+)','i'),m=String(o.num||'').match(re)||String(o.patient||'').match(re);return m?p[0]+'/'+m[1]+'-'+m[2]:''}
/* Paieška ir rikiavimas: ibq – tekstas, ibo – [stulpelis, kryptis]; numatyta – pagal klinikos nr. (jei klinika juos naudoja), kitaip pagal datą */
let ibq='',ibo=null;
const ibReset=()=>{ibs='';ibt='';ibq='';ibo=null};
const worksT=o=>o.items.filter(i=>!i.base).map(i=>(i.qty>1?i.qty+'× ':'')+i.name).join(', ')||o.items.map(i=>i.name).join(', ');
const ibHitQ=o=>{const W=nz(ibq).split(/\s+/).filter(Boolean);if(!W.length)return true;const t=nz([clinNo(o),o.num,o.patient,tn(o.techId),worksT(o),o.br||''].join(' '));return W.every(w=>t.includes(w))};
const ibHit=o=>(!ibs||ibsK(o)==ibs)&&(!ibt||o.techId==ibt)&&ibHitQ(o);
const ibOrd=()=>ibo||[cl(ic).extPfx?'ext':'date',1];
const IBV={ext:o=>clinNo(o),num:o=>o.num,pat:o=>o.patient,tech:o=>tn(o.techId),work:o=>worksT(o),date:o=>o.doneAt||'',st:o=>o.status,sum:o=>total(o)};
function ibSort(k){const [c,d]=ibOrd();ibo=c==k?[k,-d]:[k,1];render()}
function invView(L){const [k,d]=ibOrd(),f=IBV[k],B=brsOf(ic),bi=o=>k=='ext'&&B.length?Math.max(0,B.indexOf(o.br||B[0])):0;
 return L.filter(o=>sel.has(o.id)||ibHit(o)).sort((a,b)=>{if(ibq.trim()){const h=ibHit(b)-ibHit(a);if(h)return h}
  const x=f(a),y=f(b);if(k!='sum'&&!x!=!y)return x?-1:1;return (bi(a)-bi(b)||(k=='sum'?x-y:String(x).localeCompare(String(y),'lt',{numeric:true,sensitivity:'base'})))*d})}
/* Enter paieškoje: pažymi darbą, kurio klinikos (arba mūsų) numeris tiksliai toks, arba vienintelį rastą */
function ibEnter(){const t=ibq.trim();if(!t)return;const L=invList().filter(ibHit),tail=x=>(String(x).match(/(\d+)\s*$/)||[])[1],
  num=/^\d+$/.test(t),ex=L.filter(o=>num?tail(clinNo(o))==String(+t):extNorm(clinNo(o))==extNorm(t)),H=ex.length?ex:L;
 if(H.length!=1){ibMsg=H.length?`Rasta ${H.length} – patikslinkite arba pažymėkite ranka`:'Tokio darbo sąraše nėra';ibTbl();return}
 const o=H[0],was=sel.has(o.id);sel.add(o.id);ibq='';ibMsg=(was?'Jau buvo pažymėtas: ':'Pažymėta: ')+(clinNo(o)||o.num)+' '+o.patient;render();const i=$('#ib_q');if(i)i.focus()}
let ibMsg='';
function ibTbl(){const e=$('#ib_t');if(e)e.innerHTML=billTbl()}
function billTbl(){const L=invList(),V=invView(L),S=L.filter(o=>sel.has(o.id)),X=!!cl(ic).extPfx,[k,d]=ibOrd(),
  th=(c,t,r)=>`<th class="${r?'r ':''}srt" onclick="ibSort('${c}')" title="Rikiuoti pagal šį stulpelį">${t}${k==c?(d>0?' ▲':' ▼'):''}</th>`,on=ibs||ibt||ibq.trim();
 return `<p class="mu" style="margin:0 0 8px;min-height:1.4em">${ibMsg?`<b>${esc(ibMsg)}</b> `:''}${on?`Rodoma ${V.length} iš ${L.length}. Pažymėti darbai rodomi visada. <a href="#" onclick="ibs='';ibt='';ibq='';ibMsg='';render();return false">Rodyti visus</a>`:''}</p>
 <div class="wrap">${V.length?`<table><tr><th>${allCk(V,o=>sel.has(o.id),'selAll()')}</th>${X?th('ext','Klinikos nr.'):''}${th('num',X?'Mūsų nr.':'Nr.')}${th('pat','Pacientas')}${th('tech','Technikas')}${th('work','Darbai')}${th('date','Atlikta')}${th('st','Būsena')}${th('sum','Suma',1)}</tr>`+V.map(o=>{const n=clinNo(o);return `<tr class="clk ${on&&sel.has(o.id)&&!ibHit(o)?'mu':''}" onclick="editOrder('${o.id}')" title="Spauskite, kad pakoreguotumėte arba ištrintumėte"><td onclick="event.stopPropagation()"><input type="checkbox" ${sel.has(o.id)?'checked':''} onchange="tog('${o.id}')"></td>${X?`<td class="nw">${n?`<b>${esc(n)}</b>`:o.br?'—':'<span class="red">nėra</span>'}${o.br?`<br><small class="mu">${esc(o.br)}</small>`:''}${n&&!o.extNo?'<br><small class="mu" title="Klinikos nr. laukelis tuščias, numeris paimtas iš mūsų nr. arba paciento laukelio">laukelis tuščias</small>':''}</td>`:''}<td class="nw">${esc(o.num)}${!X&&o.extNo?'<br><small class="mu">'+esc(o.extNo)+'</small>':''}</td><td>${esc(o.patient)}</td><td>${tnH(o.techId)}</td><td class="tx">${esc(worksT(o))}</td><td>${o.doneAt||'—'}</td><td>${o.status}</td><td class="r">${eur(total(o))}</td></tr>`}).join('')+`<tr><th colspan="${X?8:7}">Pažymėta: ${S.length}</th><th class="r">${eur(sum(S))}</th></tr></table>`:`<div class="empty">${L.length?'Pagal pasirinktus filtrus darbų nėra.':'Šiam klientui neišrašytų darbų nėra.'}</div>`}</div>`}
function invList(){return db.orders.filter(o=>billBase(o)&&(!payOpt(ic)||(ipay=='none'?!PAYT[o.pay]:o.pay==ipay))).sort((a,b)=>(a.doneAt||a.date)>(b.doneAt||b.date)?1:(a.doneAt||a.date)<(b.doneAt||b.date)?-1:0)}
function vBill(){
 if(!db.clients.length)return '<div class="wrap"><div class="empty">Pirmiausia pridėkite klientą.</div></div>';
 if(!cl(ic).id)ic=db.clients[0].id;{const SB=subsOf(ic);if(SB.length&&!SB.some(s=>s.k==isub))isub=SB[0].k}
 if(payOpt(ic)&&!['inv','cash','none'].includes(ipay))ipay='inv';
 const L=invList();sel=new Set([...sel].filter(id=>L.some(o=>o.id==id)));
 const TL=[...new Set(L.map(o=>o.techId))].map(id=>[id,tn(id)]).sort((a,b)=>a[1].localeCompare(b[1])),S=L.filter(o=>sel.has(o.id)),po=payOpt(ic),nNone=po?db.orders.filter(o=>billBase(o)&&!PAYT[o.pay]).length:0,blk=po&&ipay=='none';
 return `<div class="bar"><label>Klientas <select onchange="ic=this.value;sel.clear();ibReset();ibMsg='';render()">${db.clients.map(c=>`<option value="${c.id}" ${c.id==ic?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>${subsOf(ic).length?`<label>Kam <select onchange="isub=this.value;sel.clear();render()">${subsOf(ic).map(s=>`<option value="${esc(s.k)}" ${s.k==isub?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label>`:''}
 <label>Atlikimo mėnuo <input type="month" value="${im}" onchange="im=this.value;render()"></label><button class="g" onclick="im='';render()">Visi mėnesiai</button>${po?`<label>Apmokėjimas <select onchange="ipay=this.value;sel.clear();render()">${payOptsHtml(ic,ipay)}<option value="none" ${ipay=='none'?'selected':''}>Nepasirinktas (${nNone})</option></select></label>`:''}
 <span class="sp"></span>${po?`<button class="g" ${S.length?'':'disabled'} onclick="billSetPay('inv')" title="Pažymėtiems darbams nustatyti apmokėjimą: ${esc(payLbl(ic,'inv'))}">Pažymėtus → ${esc(payShort(ic,'inv'))}</button><button class="g" ${S.length?'':'disabled'} onclick="billSetPay('cash')" title="Pažymėtiems darbams nustatyti apmokėjimą grynaisiais">Pažymėtus → grynieji</button>`:''}<button class="g" onclick="selByList()" title="Įklijuokite klinikos atsiųstą sąrašą: programa pažymės darbus pagal užsakymo numerius arba pacientus">Pažymėti pagal klinikos sąrašą</button><button ${S.length?'':'disabled'} onclick="showRep('c')">Darbų sąrašas klinikai</button><button ${S.length?'':'disabled'} onclick="showRep('t')">Technikų ataskaita</button><button ${S.length?'':'disabled'} onclick="showRep('m')">Meistro ataskaita</button><button class="g" ${S.length&&!blk?'':'disabled'} onclick="issue()" title="${blk?'Pirmiausia pažymėkite apmokėjimo būdą':'Darbai paslepiami iš užsakymų ir pereina į skiltį „Sąskaitos“'}">Užfiksuoti sąskaitą</button></div>
 ${po&&ipay!='none'&&nNone?`<p class="note red">Yra ${nNone} šios klinikos darb. be pasirinkto apmokėjimo: jie čia nerodomi ir į ataskaitą nepateks. <a href="#" onclick="ipay='none';sel.clear();render();return false">Rodyti juos ir pažymėti</a></p>`:''}
 ${blk&&L.length?`<p class="note">Pažymėkite darbus ir spauskite „Pažymėtus → ${esc(payShort(ic,'inv'))}“ arba „Pažymėtus → grynieji“. Tada jie atsiras atitinkamame sąraše.</p>`:''}
 ${L.length?`<div class="bar"><span class="chips">${IBS.map(([k,t])=>`<button class="chip ${ibs==k?'on':''}" onclick="ibs='${k}';render()">${t}<small>${k?L.filter(o=>ibsK(o)==k).length:L.length}</small></button>`).join('')}</span><label>Technikas <select onchange="ibt=this.value;render()"><option value="">Visi</option>${TL.map(([id,n])=>`<option value="${id}" ${id==ibt?'selected':''}>${esc(n)} (${L.filter(o=>o.techId==id).length})</option>`).join('')}</select></label><input id="ib_q" type="search" autocomplete="off" style="min-width:270px" placeholder="${cl(ic).extPfx?'Nr. (pvz. 183) + Enter pažymi':'Paieška: nr., pacientas, darbas'}" title="Ieško pagal numerį, pacientą, techniką ir darbą. Enter pažymi rastą darbą." value="${esc(ibq)}" oninput="ibq=this.value;ibMsg='';ibTbl()" onkeydown="if(event.key=='Enter'){event.preventDefault();ibEnter()}"></div>`:''}
 <div id="ib_t">${billTbl()}</div>
 <h3 style="margin:20px 0 8px">Technikų ataskaita</h3><div class="wrap">${S.length?techReport(S):'<div class="empty">Pažymėkite darbus, pagal kuriuos sudaroma ataskaita.</div>'}</div>
 <h3 style="margin:20px 0 8px">Mano (meistro) ataskaita: darbuotojų darbai</h3><div class="wrap">${S.length?masterReport(S):'<div class="empty">Pažymėkite darbus.</div>'}</div>`;
}
/* Mėnesio pabaigos sąrašas iš klinikos: darbai randami pagal jų užsakymo numerį, o likę – pagal pacientą (tai patvirtina žmogus) */
const slRe=()=>/([A-Za-zĄ-Žą-ž]{2,})(?:\s*\/\s*)?(\d{2})\s*[-\/\u2010-\u2015\u001e]\s*(\d+)/g;
const slCanon=x=>{const m=slRe().exec(String(x||''));return m?m[1].toUpperCase()+'/'+m[2]+'-'+(+m[3]):extNorm(x)};
const slWords=x=>nz(String(x||'').replace(slRe(),' ')).split(/[^a-z]+/).filter(w=>w.length>2);
/* Ar tas pats žodis: sutampa, skiriasi galūne (Rimas/Rimo) arba viena raide (tik ilgesni žodžiai) */
function slSame(a,b){if(a==b)return true;const n=Math.min(a.length,b.length),m=Math.max(a.length,b.length);if(n<5||m-n>2)return false;
 let p=0;while(p<n&&a[p]==b[p])p++;if(p>=Math.max(4,m-2))return true;if(n<6||m-n>1)return false;
 let q=0;while(q<n-p&&a[a.length-1-q]==b[b.length-1-q])q++;return p+q>=m-1}
/* 2 – sutampa vardas ir pavardė, 1.5 – programoje įrašytas tik vienas žodis ir jis sutampa tiksliai, 1 – tik pavardė, 0 – nesutampa */
function slScore(o,W){const T=slWords(o.patient);if(!T.length)return 0;const h=T.filter(t=>W.some(w=>slSame(t,w))).length;
 return h>1?2:T.length==1&&W.includes(T[0])?1.5:h&&W.some(w=>slSame(T[T.length-1],w))?1:0}
function slFind(t){const X=!!cl(ic).extPfx,A=db.orders.filter(o=>!o.invoiceId&&o.clientId==ic&&(!subsOf(ic).length||o.subK==isub)),
  R=t.split(/\r?\n/).filter(l=>l.trim()).map(l=>({l,no:[...l.matchAll(slRe())].map(m=>slCanon(m[0])),w:slWords(l),used:false})),
  full=R.some(r=>r.no.length),hit=new Set(),miss=[],by=[];
 if(X)R.forEach(r=>{const K=full?r.no:(r.l.replace(/\d{4}[-.]\d{1,2}[-.]\d{1,2}/g,' ').replace(/\d+[.,]\d+/g,' ').replace(/\d+\s*€/g,' ').match(/\d+/g)||[]);
  K.forEach(k=>{const L=A.filter(o=>{const n=clinNo(o);return n&&(full?slCanon(n)==k:(n.match(/(\d+)\s*$/)||[])[1]==String(+k))});
   if(L.length){r.used=true;L.forEach(o=>{hit.add(o.id);by.push([o,r])})}else miss.push([k,r])})});
 /* Pagal pacientą: tik neatpažinti darbai ir tik dar nepanaudotos eilutės */
 const C=[];A.filter(o=>!hit.has(o.id)).forEach(o=>{const M=R.filter(r=>!r.used).map(r=>[slScore(o,r.w),r]).filter(x=>x[0]);if(!M.length)return;
  const b=Math.max(...M.map(x=>x[0])),B=M.filter(x=>x[0]==b);C.push({o,s:b,r:B[0][1],n:B.length})});
 C.forEach(c=>{const same=C.filter(x=>x.r==c.r);c.best=c.s==Math.max(...same.map(x=>x.s));c.sure=c.s>1&&c.n==1&&same.filter(x=>x.s==c.s).length==1&&c.best;
  const k=c.r.no.length==1?c.r.no[0]:'',own=clinNo(c.o);c.own=own;c.k=k;
  c.fill=k&&!own&&!c.o.br&&k.startsWith(slCanon(extPfxOf(ic,today())+'1').split('/')[0]+'/')&&!A.some(x=>x!=c.o&&slCanon(clinNo(x))==k)?k:''});
 const N=by.filter(([o,r])=>slScore(o,r.w)),odd=N.length*2>by.length?by.filter(([o,r])=>slWords(o.patient).length&&!slScore(o,r.w)):[];
 return {A,hit,miss,odd,C:C.filter(c=>c.best)}}
function selByList(){const d=$('#dlg'),X=!!cl(ic).extPfx,pre=X?extPfxOf(ic,today()):'';
 d.innerHTML=`<h3>Pažymėti pagal klinikos sąrašą</h3><p class="note" style="margin-top:-6px">Nukopijuokite klinikos sąrašą (iš Word, Excel, laiško ar PDF) ir įklijuokite čia. ${X?`Programa ras darbus pagal užsakymo numerius (pvz. ${esc(pre)}123), o neturinčius numerio – pagal pacientą.`:'Programa ras darbus pagal pacientą.'} Rastus pagal pacientą prieš pažymint parodys patikrinti.</p>
 <textarea id="sl_t" rows="10" style="width:100%" placeholder="${X?esc(pre)+'101 Vardas Pavardė':'Vardas Pavardė'}\n…"></textarea><div class="bt"><button class="g" onclick="$('#dlg').close()">Atšaukti</button><button id="sl_ok">Pažymėti</button></div>`;
 $('#sl_ok').onclick=()=>{const t=$('#sl_t').value;if(!t.trim())return alert('Įklijuokite sąrašą.');
  const F=slFind(t);if(!F.hit.size&&!F.C.length)return alert('Sąraše nerasta nė vieno neišrašyto šios klinikos darbo.');
  if(F.C.length)slAsk(F);else slApply(F,[])};
 d.onclose=null;d.showModal();setTimeout(()=>$('#sl_t').focus(),50)}
function slAsk(F){const d=$('#dlg');
 d.innerHTML=`<h3>Rasta pagal pacientą – patikrinkite</h3><p class="note" style="margin-top:-6px">Pagal numerį rasta: ${F.hit.size}. Žemiau – darbai, kurių numeris nerastas, bet sutampa pacientas. Palikite varneles tik prie teisingų.</p>
 <div class="wrap"><table class="slt"><tr><th style="width:44px"></th><th>Darbas programoje</th><th>Eilutė klinikos sąraše</th></tr>${F.C.map((c,i)=>`<tr><td><input type="checkbox" data-c="${i}" ${c.sure?'checked':''}></td><td><b>${esc(c.o.patient)}</b><br><small class="mu">${esc((c.own||c.o.num)+' · '+worksT(c.o))} · ${eur(total(c.o))}</small></td><td class="tx">${esc(c.r.l.replace(/\s+/g,' ').trim().slice(0,160))}${(x=>x?'<br><small>'+x+'</small>':'')([c.s==1?'<span class="red">sutampa tik pavardė</span>':c.s==1.5?'programoje įrašytas tik vienas žodis':'',c.n>1?'<span class="red">tinka kelios eilutės</span>':'',!c.sure&&c.s>1&&c.n==1?'<span class="red">tinka keli darbai</span>':'',c.fill?`bus įrašytas nr. <b>${esc(c.fill)}</b>`:'',c.own&&c.k&&slCanon(c.own)!=c.k?`<span class="red">numeriai skiriasi: pas mus ${esc(c.own)}, sąraše ${esc(c.k)}</span>`:''].filter(Boolean).join('<br>'))}</td></tr>`).join('')}</table></div>
 ${F.C.some(c=>c.fill)?'<label style="display:flex;flex-direction:row;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" id="sl_f" checked style="width:auto"> Įrašyti klinikos numerį į darbus, kurie jo neturi</label>':''}
 <div class="bt"><button class="g" onclick="$('#dlg').close()">Atšaukti</button><button id="sl_go">Pažymėti</button></div>`;
 $('#sl_go').onclick=()=>slApply(F,[...d.querySelectorAll('[data-c]:checked')].map(e=>F.C[+e.dataset.c]),!!($('#sl_f')||{}).checked)}
function slApply(F,Y,fill){const d=$('#dlg'),hit=new Set([...F.hit,...Y.map(c=>c.o.id)]);
 if(!hit.size)return alert('Nepažymėtas nė vienas darbas.');
 const seen=new Set(),W=fill?Y.filter(c=>c.fill&&!seen.has(c.fill)&&seen.add(c.fill)).map(c=>[c.o.id,c.fill]):[];
 if(W.length){W.forEach(([id,k])=>{const o=db.orders.find(x=>x.id==id);if(o)o.extNo=k});save()}
 const H=db.orders.filter(o=>hit.has(o.id)),nd=H.filter(o=>!done(o.status)),pays=[...new Set(H.map(o=>payOpt(ic)?(PAYT[o.pay]?o.pay:'none'):''))],nm=o=>(clinNo(o)||o.num)+' '+o.patient,
  yR=new Set(Y.map(c=>c.r)),miss=F.miss.filter(([k,r])=>!yR.has(r)).map(x=>x[0]);
 im='';ibReset();ibMsg='';if(payOpt(ic)&&pays.length==1)ipay=pays[0];sel=new Set([...hit]);d.close();render();
 const vis=invList().filter(o=>hit.has(o.id)).length,other=F.A.filter(o=>done(o.status)&&!hit.has(o.id)),cut=L=>L.slice(0,30).join(', ')+(L.length>30?' …':'');
 alert(`Pažymėta ${hit.size} darb.`+(Y.length?` (pagal numerį ${F.hit.size}, pagal pacientą ${Y.length})`:'')+(vis<hit.size?` (${hit.size-vis} nematomi dėl apmokėjimo filtro)`:'')
  +(W.length?`\n\nĮrašyti klinikos numeriai: ${W.map(x=>x[1]).join(', ')}`:'')
  +(F.odd.length?`\n\n⚠ Numeris sutampa, bet pacientas sąraše kitas (${F.odd.length}): ${cut(F.odd.map(x=>nm(x[0])))}`:'')
  +(nd.length?`\n\n⚠ Dar nebaigti (${nd.length}): ${nd.map(nm).join(', ')}`:'')
  +(miss.length?`\n\n⚠ Sąraše yra, bet programoje nerasta (${miss.length}): ${cut(miss)}`:'')
  +(other.length?`\n\nAtlikta, bet klinikos sąraše nėra (${other.length}): ${cut(other.map(nm))}`:''))}
function billSetPay(k){const S=invList().filter(o=>sel.has(o.id));if(!S.length)return;const prev=S.map(o=>[o.id,o.pay]);
 S.forEach(o=>o.pay=k);sel.clear();save();render();
 toast(`${S.length} darb. pažymėta: ${payShort(ic,k)}.`,()=>{prev.forEach(([id,p])=>{const o=db.orders.find(x=>x.id==id);if(o)o.pay=p});save();render()})}
const MG=['sausio','vasario','kovo','balandžio','gegužės','birželio','liepos','rugpjūčio','rugsėjo','spalio','lapkričio','gruodžio'];
function repTitle(L){const ds=L.map(o=>o.doneAt||o.date).filter(Boolean).sort(),ms=[...new Set(ds.map(x=>x.slice(0,7)))];
 if(ms.length==1){const[y,m]=ms[0].split('-');return `${y} m. ${MG[+m-1]} mėnesį atlikti darbai:`}
 return ds.length?`${ds[0]} – ${ds[ds.length-1]} atlikti darbai:`:'Atlikti darbai:'}
/* Klinikai rodomas tik jos užsakymo nr.; mūsų – tik jei klinika savo numerių neturi. Rikiuojama pagal klinikos nr. */
function clientReport(L,cid){
 if(L.some(clinNo))L=[...L].sort((a,b)=>{const x=clinNo(a),y=clinNo(b);return !x!=!y?(x?-1:1):x.localeCompare(y,'lt',{numeric:true})});
 const B=brsOf(cid),bk=o=>Math.max(0,B.indexOf(o.br||B[0])),G=B.length?[...new Set(L.map(bk))].sort():[];
 if(G.length>1){L=[...L].sort((a,b)=>bk(a)-bk(b));const nc=4,row=(t,cls)=>`<tr class="grp"><th>${t}</th>${'<td></td>'.repeat(nc-1)}</tr>`;
  let h=clientReport0(L,cid);G.forEach(g=>{const f=L.find(o=>bk(o)==g),k=h.indexOf(`data-o="${f.id}"`),r=h.lastIndexOf('<tr',k);h=h.slice(0,r)+row(esc(B[g]).toUpperCase())+h.slice(r)});
  return h}
 return clientReport0(L,cid)}
/* Pacientas be prie pavardės prirašyto to paties klinikos nr. */
const patOnly=o=>{const n=clinNo(o);return n?String(o.patient||'').replace(slRe(),m=>slCanon(m)==slCanon(n)?'':m).replace(/\s+/g,' ').trim():o.patient};
function clientReport0(L,cid){
 return `<div style="text-align:center"><h3 style="margin:0">${esc(cn(cid)+subTxt(cid,(L[0]||{}).subK))}</h3>${payOpt(cid)&&PAYT[(L[0]||{}).pay]?`<p style="margin:2px 0 0">${esc(payTitle(cid,L[0].pay))}</p>`:''}<p style="margin:2px 0 10px">${repTitle(L)}</p></div><table class="rt"><tr><th>UŽSAKYMO NUMERIS</th><th>PAVARDĖ VARDAS</th><th>ATLIKTI DARBAI</th><th class="r">SUMA</th></tr>${L.map(o=>`<tr data-o="${o.id}"><td class="nw">${esc(L.some(clinNo)?clinNo(o)||'—':o.num)}</td><td class="nw">${esc(patOnly(o))}</td><td>${esc(o.items.map(i=>i.qty+'× '+i.name).join(', '))}</td><td class="r nw">${eur(total(o))}</td></tr>`).join('')}<tr><td></td><td></td><th>VISO</th><th class="r">${eur(sum(L))}</th></tr></table>`}
let repHtml='',repMeta={};
/* Logotipas ataskaitose ir kainyne (spausdinant ir PDF) */
const LOGO=new Image();LOGO.src='../brand/logo-1200.png';const LOGOHDR='<div style="text-align:right;margin:0 0 4mm"><img src="../brand/logo.svg" alt="Žavimeta" style="height:17mm"></div>';
/* Atvaizduoja ataskaitą lange su mygtukais Spausdinti / PDF / Siųsti */
function repDlg(){const d=$('#dlg');d.innerHTML=`<div class="wrap rpv">${LOGOHDR}${repHtml}</div><div class="bt"><button class="g" onclick="$('#dlg').close()">Uždaryti</button><span style="flex:1"></span><button class="g" onclick="repPrint()">Spausdinti</button><button class="g" onclick="repMail()">Siųsti per Gmail</button><button onclick="repPdf()">Atsisiųsti PDF</button></div>`;d.onclose=null;if(!d.open)d.showModal()}
function showRep(mode){const S=invList().filter(o=>sel.has(o.id));if(!S.length)return;repShow(mode,S,ic);
 if(mode=='c'&&cl(ic).extPfx){const N=S.filter(o=>!clinNo(o)&&!o.br);if(N.length)$('#dlg .bt').insertAdjacentHTML('beforebegin',`<p class="note red" id="rp_no">⚠ Be klinikos numerio (${N.length}): ${esc(N.slice(0,8).map(o=>o.patient.trim()).join(', '))}${N.length>8?' …':''}. Sąraše vietoj numerio – brūkšnelis. Ši pastaba nespausdinama.</p>`)}}
function repShow(mode,S,cid){const d=$('#dlg'),per=repTitle(S).replace(/ (mėnesį )?atlikti darbai:$/,m=>m.startsWith(' mėn')?' mėn.':'').replace(/^(\d{4} m\. \S+)$/,'$1'),
  kind=mode=='c'?'Darbų sąrašas':mode=='m'?'Meistro ataskaita':'Technikų ataskaita';
 repHtml=mode=='c'?clientReport(S,cid):`<h3 style="margin:0">${mode=='m'?'Meistro ataskaita: darbuotojų darbai':'Technikų ataskaita'}</h3><p style="margin:2px 0 10px">${esc(cn(cid)+subTxt(cid,(S[0]||{}).subK))}, ${repTitle(S)}</p>`+(mode=='m'?masterReport(S):techReport(S));
 const tmp=document.createElement('div');tmp.innerHTML=repHtml;
 const txt=[...tmp.querySelectorAll('tr')].map(r=>[...r.children].map(c=>c.textContent.trim()).filter(Boolean).join(' | ')).join('\n');
 const stx=subTxt(cid,(S[0]||{}).subK);repMeta={title:`${cn(cid)}${stx} ${mode=='c'?'':kind+' '}${per}`.replace(/[\\/:*?"<>|]/g,''),email:(cl(cid).email||'').trim(),subj:`${kind}: ${cn(cid)}${stx}, ${per}`,txt};
 d.innerHTML=`<div class="wrap rpv">${LOGOHDR}${repHtml}</div><div class="bt"><button class="g" onclick="$('#dlg').close()">Uždaryti</button><span style="flex:1"></span><button class="g" onclick="repPrint()">Spausdinti</button><button class="g" onclick="repMail()">Siųsti per Gmail</button><button onclick="repPdf()">Atsisiųsti PDF</button></div>
 <p style="margin:8px 0 0;font-size:12px;color:var(--mu);text-align:right">PDF failas bus pavadintas pagal kliniką ir laikotarpį. „Siųsti per Gmail“ atveria naują laišką ir atsisiunčia PDF: įtempkite jį į laišką (telefone PDF pridedamas automatiškai).</p>`;
 d.onclose=null;if(!d.open)d.showModal()}
function repPrint(){const t=document.title;$('#inv').innerHTML=LOGOHDR+repHtml;document.title=repMeta.title;const back=()=>{document.title=t;window.removeEventListener('afterprint',back)};window.addEventListener('afterprint',back);window.print()}
/* PDF be bibliotekų: ataskaita nupiešiama ant drobės ir įdedama į PDF kaip vaizdas */
function repBlocks(){const t=document.createElement('div');t.innerHTML=repHtml;
 return [...t.querySelectorAll('h3,h4,p,table,.empty')].map(e=>e.tagName=='TABLE'?{t:'tb',rows:[...e.rows].map(r=>({g:r.classList.contains('grp'),c:[...r.cells].map((c,i)=>({x:c.textContent.replace(/ /g,' ').replace(/\s+/g,' ').trim(),r:c.classList.contains('r'),h:c.tagName=='TH',i:i==0?(parseInt(c.style.paddingLeft)||0):0}))}))}:{t:'tx',x:e.textContent.replace(/\s+/g,' ').trim(),h:e.tagName=='H3'||e.tagName=='H4',cen:!!(e.parentElement&&e.parentElement.style.textAlign=='center')})}
function repPages(){
 const S=3,W=595*S,H=842*S,M=40*S,F='Arial, Helvetica, sans-serif',pages=[];let cv,cx,y;
 const np=()=>{cv=document.createElement('canvas');cv.width=W;cv.height=H;cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,W,H);cx.fillStyle='#000';y=M;if(!pages.length&&LOGO.complete&&LOGO.naturalWidth){const lw=150*S,lh=lw*LOGO.naturalHeight/LOGO.naturalWidth;cx.drawImage(LOGO,W-M-lw,M-14*S,lw,lh);y=M+lh}pages.push(cv)};
 const font=(sz,b)=>{cx.font=`${b?'bold ':''}${sz*S}px ${F}`};
 const wrap=(txt,w)=>{const o=[];let l='';for(const wd of txt.split(' ')){const tr=l?l+' '+wd:wd;if(cx.measureText(tr).width>w&&l){o.push(l);l=wd}else l=tr}o.push(l);return o};
 np();
 for(const b of repBlocks()){
  if(b.t=='tx'){const sz=b.h?14:10.5,lh=sz*1.35*S;font(sz,b.h);const ls=wrap(b.x,W-2*M);if(y+ls.length*lh>H-M){np();font(sz,b.h)}
   cx.textAlign=b.cen?'center':'left';ls.forEach(l=>{cx.fillText(l,b.cen?W/2:M,y+lh*.75);y+=lh});y+=5*S;continue}
  const sz=9.5,lh=sz*1.35*S,pad=5*S,nc=Math.max(...b.rows.map(r=>r.c.length)),avail=W-2*M,wd=Array(nc).fill(0);
  b.rows.forEach(r=>r.c.forEach((c,i)=>{font(sz,true);wd[i]=Math.max(wd[i],cx.measureText(c.x).width+2*pad+c.i*S)}));
  let tot=wd.reduce((a,v)=>a+v,0),g=0;
  while(tot>avail&&g++<20){const m=wd.indexOf(Math.max(...wd));wd[m]=Math.max(60*S,wd[m]-(tot-avail));tot=wd.reduce((a,v)=>a+v,0)}
  if(tot<avail){const k=avail/tot;for(let i=0;i<nc;i++)wd[i]*=k}
  const hdr=b.rows.length&&b.rows[0].c.every(c=>c.h)?b.rows[0]:null;
  const drawRow=r=>{const bold=r.g;const cells=r.c.map((c,i)=>{font(sz,c.h||bold);return wrap(c.x,wd[i]-2*pad-c.i*S)});
   const rh=Math.max(...cells.map(l=>l.length))*lh+2*pad*.7;
   if(y+rh>H-M){np();if(hdr&&r!==hdr)drawRow(hdr)}
   let x=M;cx.lineWidth=S*.6;
   r.c.forEach((c,i)=>{const hd=c.h||r.g;if(hd){cx.fillStyle='#eee';cx.fillRect(x,y,wd[i],rh)}cx.strokeStyle='#888';cx.strokeRect(x,y,wd[i],rh);cx.fillStyle='#000';font(sz,hd);
    cx.textAlign=c.r?'right':'left';cells[i].forEach((l,k)=>cx.fillText(l,c.r?x+wd[i]-pad:x+pad+c.i*S,y+pad*.7+lh*(k+.75)));x+=wd[i]});
   y+=rh};
  b.rows.forEach(drawRow);y+=10*S}
 return pages}
function makePdf(imgs){const enc=new TextEncoder(),parts=[],offs=[];let len=0;
 const add=x=>{const u=typeof x=='string'?enc.encode(x):x;parts.push(u);len+=u.length};
 const obj=(n,f)=>{offs[n]=len;add(n+' 0 obj\n');f();add('\nendobj\n')};
 add('%PDF-1.4\n');const N=imgs.length;
 obj(1,()=>add('<< /Type /Catalog /Pages 2 0 R >>'));
 obj(2,()=>add(`<< /Type /Pages /Count ${N} /Kids [${imgs.map((_,i)=>(3+3*i)+' 0 R').join(' ')}] >>`));
 imgs.forEach((im,i)=>{const p=3+3*i,c=p+1,x=p+2,cs='q 595 0 0 842 0 0 cm /Im0 Do Q';
  obj(p,()=>add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 ${x} 0 R >> >> /Contents ${c} 0 R >>`));
  obj(c,()=>add(`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`));
  obj(x,()=>{add(`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.d.length} >>\nstream\n`);add(im.d);add('\nendstream')})});
 const xr=len,T=3*N+3;add(`xref\n0 ${T}\n0000000000 65535 f \n`);for(let n=1;n<T;n++)add(String(offs[n]).padStart(10,'0')+' 00000 n \n');
 add(`trailer\n<< /Size ${T} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`);
 return new Blob(parts,{type:'application/pdf'})}
function repBlob(){const imgs=repPages().map(cv=>{const b=atob(cv.toDataURL('image/jpeg',.92).split(',')[1]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return{d:u,w:cv.width,h:cv.height}});return makePdf(imgs)}
function repPdf(){download(repMeta.title.replace(/\.+$/,'')+'.pdf','application/pdf',repBlob())}
/* Kompiuteryje – naujas Gmail laiškas (naršyklė failo į laišką pati įdėti neleidžia, todėl PDF atsisiunčiamas ir įtempiamas); telefone – dalijimosi langas su PDF */
const gmailUrl=(to,su,body)=>{const p=new URLSearchParams({view:'cm',fs:'1',to,su,body}),me='zavimeta'+'@gmail.com';return 'https://mail.google.com/mail/?'+'authuser='+encodeURIComponent(me)+'&'+p.toString().replace(/\+/g,'%20')};
async function repMail(){const m=repMeta,name=m.title.replace(/\.+$/,'')+'.pdf',mob=/Android|iPhone|iPad/i.test(navigator.userAgent);
 const url=gmailUrl(m.email,m.subj,`Laba diena,\n\nsiunčiame: ${m.subj.replace(/\.+$/,'')}. Ataskaita pridedama PDF formatu.\n\nPagarbiai\n${db.lab.name||''}`);
 if(mob){const file=new File([repBlob()],name,{type:'application/pdf'});if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:m.subj,text:m.subj});return}catch(e){if(e&&e.name=='AbortError')return}}}
 const w=window.open(url,'_blank');download(name,'application/pdf',repBlob());
 if(!w)alert('Naršyklė neleido atidaryti Gmail lango. Leiskite iššokančius langus šiai svetainei (piktograma adreso juostos dešinėje) ir bandykite dar kartą.');
 else{const b=$('#dlg .bt');if(b&&!$('#rp_ml'))b.insertAdjacentHTML('beforebegin',`<p class="note" id="rp_ml"><b>Gmail atidarytas naujoje kortelėje, PDF atsisiųstas.</b> Įtempkite „${esc(name)}“ į laišką iš atsisiuntimų.${m.email?'':' Klinikos el. pašto adresas neįrašytas – įrašykite skiltyje Klientai, ir kitą kartą gavėjas bus užpildytas.'}</p>`)}}
function tog(id){ibMsg='';sel.has(id)?sel.delete(id):sel.add(id);render()}
function selAll(){const L=invView(invList());if(L.every(o=>sel.has(o.id)))sel.clear();else L.forEach(o=>sel.add(o.id));render()}
function issue(){
 const S=invList().filter(o=>sel.has(o.id));if(!S.length)return;
 if(payOpt(ic)&&ipay=='none')return alert('Pirmiausia pažymėkite šių darbų apmokėjimo būdą.');
 const pdef=/^\d{4}-\d\d$/.test(im)?im:(S.map(o=>(o.doneAt||o.date||'').slice(0,7)).filter(Boolean).sort().pop()||today().slice(0,7));
 form('Užfiksuoti sąskaitą',[['no','Dokumento pavadinimas'],['date','Data','date'],['rivNo','Rivilės sąskaitos Nr. (pvz. LAB26/108). Pagal jį banko apmokėjimas susiejamas automatiškai; galima įrašyti ir vėliau'],['period','Už kurio mėnesio darbus','sel',monthOpts(pdef)],['payPlan','Kaip bus apmokėta','sel',[['bank','Pavedimu (į banką)'],['cash','Grynaisiais (į kasą)']]]],{rivNo:'',period:pdef,payPlan:payOpt(ic)&&ipay=='cash'?'cash':'bank',no:cn(ic)+subTxt(ic,subsOf(ic).length?isub:'')+(payOpt(ic)?' ('+payShort(ic,ipay)+')':'')+', '+repTitle(S).replace(/ mėnesį atlikti darbai:$/,' mėn. darbai').replace(/ atlikti darbai:$/,' darbai'),date:today()},w=>{
  const no=w.no.trim();if(!no)return 'Įveskite dokumento pavadinimą.';
  if(db.invoices.some(i=>i.no==no))return 'Toks dokumento pavadinimas jau yra (pridėkite pastabą, pvz. „2 dalis“).';
  const rv=rivKey(w.rivNo);if(String(w.rivNo||'').trim()&&!rv)return 'Rivilės numerį rašykite taip: LAB26/108.';if(rv&&db.invoices.some(i=>rivKey(i.rivNo)==rv))return 'Sąskaita su Rivilės Nr. '+w.rivNo.trim()+' jau yra.';
  const id=uid();db.invoices.push({id,no,rivNo:rv?rivFmt(rv):'',date:w.date||today(),period:w.period||pdef,payPlan:w.payPlan||'bank',clientId:ic,subK:subsOf(ic).length?isub:'',payType:payOpt(ic)?ipay:'',paid:false,vf:!!cl(ic).vitFee});db.iseq++;
  S.forEach(o=>o.invoiceId=id);sel.clear();tab='arch';setTimeout(()=>{const n=invMatch();if(n){save();toast(n+' sąsk. pažymėta apmokėta pagal banko išrašą.')}openInv(id)},0);
 });
}


/* ---- Sąskaita be atskirų darbų: bendra suma ir (iš karto arba vėliau) suma kiekvienam technikui ---- */
const UNALLOC='Nepaskirstyta technikams';
const unalloc=i=>sum(invOrders(i.id).filter(o=>o.manual&&!o.techId));
function manualInv(eid){if(!db.clients.length)return alert('Pirmiausia pridėkite klientą skiltyje „Klientai“.');
 const d=$('#dlg'),T=db.techs.slice().sort((a,b)=>tn(mOf(a.id)).localeCompare(tn(mOf(b.id)),'lt')||(a.masterId?1:0)-(b.masterId?1:0));
 const E=eid?inv(eid):null;
 const st=E?{cid:E.clientId,sub:E.subK||'',pay:E.payType||'inv',date:E.date,no:E.no,noEd:true,paid:!!E.paid,paidAt:E.paidAt||today(),pl:E.payPlan||(E.payType=='cash'?'cash':'bank'),total:String(invTot(E)),v:{}}
  :{cid:cl(ic).id?ic:db.clients[0].id,sub:'',pay:'inv',date:today(),no:'',noEd:false,paid:false,paidAt:today(),pl:'',total:'',v:{}};
 if(E)invOrders(eid).filter(o=>o.manual&&o.techId).forEach(o=>{const v=st.v[o.techId]=st.v[o.techId]||{s:0,n:0,ps:0};v.s+=total(o);o.items.filter(isPlate).forEach(i=>{v.n+=i.qty;v.ps+=i.qty*i.price})});
 Object.values(st.v).forEach(v=>{v.s=v.s?String(Math.round(v.s*100)/100):'';v.n=v.n?String(v.n):'';v.ps=v.ps?String(Math.round(v.ps*100)/100):''});
 const defNo=()=>{const[y,m]=st.date.split('-');return cn(st.cid)+subTxt(st.cid,subsOf(st.cid).length?st.sub:'')+(payOpt(st.cid)?' ('+payShort(st.cid,st.pay)+')':'')+`, ${y} m. ${MG[+m-1]} mėn. darbai`};
 const num=v=>Math.max(0,+String(v||'').replace(',','.')||0);
 const grab=()=>{const g=s=>$(s);if(g('#m_c'))st.cid=g('#m_c').value;if(g('#m_s'))st.sub=g('#m_s').value;if(g('#m_p'))st.pay=g('#m_p').value;if(g('#m_d'))st.date=g('#m_d').value||today();
  if(g('#m_no'))st.no=g('#m_no').value;if(g('#m_t'))st.total=g('#m_t').value;if(g('#m_paid'))st.paid=g('#m_paid').checked;if(g('#m_pd'))st.paidAt=g('#m_pd').value||today();if(g('#m_pl'))st.pl=g('#m_pl').value;
  d.querySelectorAll('[data-t]').forEach(e=>{(st.v[e.dataset.t]=st.v[e.dataset.t]||{})[e.dataset.f]=e.value})};
 const techSum=()=>T.reduce((s,t)=>s+num((st.v[t.id]||{}).s),0);
 const info=()=>{const ts=techSum(),tt=num(st.total)||ts,r=Math.round((tt-ts)*100)/100;
  return `Paskirstyta technikams: <b>${eur(ts)}</b>`+(r>0.004?` · <span class="red">nepaskirstyta: ${eur(r)}</span>`:r<-0.004?` · <span class="red">technikų sumos viršija bendrą sumą ${eur(-r)}</span>`:' · <span style="color:var(--ac)">paskirstyta visa suma</span>')};
 const draw=()=>{const SB=subsOf(st.cid);if(SB.length&&!SB.some(s=>s.k==st.sub))st.sub=SB[0].k;if(!st.noEd)st.no=defNo();if(!st.pl)st.pl=payOpt(st.cid)&&st.pay=='cash'?'cash':'bank';
  d.innerHTML=`<h3>${E?'Keisti sąskaitą be darbų':'Sąskaita be atskirų darbų'}</h3><p class="note" style="margin-top:-6px">Įveskite bendrą sąskaitos sumą. Sumas technikams galite įvesti dabar arba vėliau: atidarykite sąskaitą skiltyje „Išrašytos ir apmokėjimai“ ir spauskite „Keisti sumas“. Nepaskirstyta dalis finansuose rodoma atskirai.</p>
  <div class="g2"><label>Klientas<select id="m_c">${db.clients.map(c=>`<option value="${c.id}" ${c.id==st.cid?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>
  ${SB.length?`<label>Kam<select id="m_s">${SB.map(s=>`<option value="${esc(s.k)}" ${s.k==st.sub?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label>`:''}
  ${payOpt(st.cid)?`<label>Apmokėjimas<select id="m_p">${payOptsHtml(st.cid,st.pay)}</select></label>`:''}
  <label>Sąskaitos data<input id="m_d" type="date" value="${st.date}"></label>
  <label>Kaip bus apmokėta<select id="m_pl"><option value="bank" ${st.pl=='bank'?'selected':''}>Pavedimu (į banką)</option><option value="cash" ${st.pl=='cash'?'selected':''}>Grynaisiais (į kasą)</option></select></label>
  <label>Bendra sąskaitos suma, €<input id="m_t" type="number" inputmode="decimal" min="0" step="0.01" value="${esc(st.total)}" placeholder="0,00"></label></div>
  <label>Dokumento pavadinimas arba sąskaitos nr.<input id="m_no" value="${esc(st.no)}"></label>
  <div class="wrap"><table><tr><th>Technikas</th><th class="r">Suma, €</th><th class="r">Iš jų plokštelių, vnt.</th><th class="r">Plokštelių suma, €</th></tr>
  ${T.map(t=>{const v=st.v[t.id]||{},pq=+t.payQuota>0,inp=(f,w,stp)=>`<input data-t="${t.id}" data-f="${f}" type="number" inputmode="decimal" min="0" step="${stp}" style="width:${w}px;text-align:right" value="${esc(v[f]||'')}">`;
   return `<tr><td>${t.masterId?'<span class="mu">↳ </span>':''}${esc(t.name)}</td><td class="r">${inp('s',110,'0.01')}</td><td class="r">${pq?inp('n',80,'1'):''}</td><td class="r">${pq?inp('ps',110,'0.01'):''}</td></tr>`}).join('')}
  </table></div>
  <p class="note" id="m_info" style="margin:8px 0 0">${info()}</p>
  <p class="note" style="margin:4px 0 0">Plokštelių laukai rodomi darbuotojams, kuriems atlyginimas skaičiuojamas pagal plokšteles (jų suma įeina į techniko sumą).${cl(st.cid).vitFee?' Vitoldo dalis čia skaičiuojama tik nuo plokštelių (kiti darbai be detalių).':''}</p>
  <label style="display:flex;gap:8px;align-items:center;margin:12px 0 8px"><input type="checkbox" id="m_paid" style="width:auto;margin:0" ${st.paid?'checked':''}> Jau apmokėta${st.pl=='cash'&&!st.paid?' <span class="mu">(pažymėkite, kai gausite grynuosius: išsaugojus atsidarys paskirstymas, kiek įnešti į banką ir kiek išmokėti)</span>':''}</label>
  ${st.paid?`<div class="g2"><label>Apmokėjimo data<input id="m_pd" type="date" value="${st.paidAt}"></label></div>`:''}
  <div class="bt"><button class="g" onclick="$('#dlg').close()">Atšaukti</button><button id="m_ok">Išsaugoti sąskaitą</button></div>`;
  ['#m_c','#m_s','#m_p','#m_d','#m_paid','#m_pl'].forEach(s=>{const e=$(s);if(e)e.onchange=()=>{grab();if(s=='#m_p'||s=='#m_c')st.pl='';draw()}});
  $('#m_no').oninput=()=>{st.noEd=true};
  d.querySelectorAll('[data-t],#m_t').forEach(e=>e.oninput=()=>{grab();$('#m_info').innerHTML=info()});
  $('#m_ok').onclick=save1};
 const save1=()=>{grab();const no=st.no.trim();if(!no)return alert('Įveskite dokumento pavadinimą arba sąskaitos numerį.');
  if(db.invoices.some(i=>i.no==no&&i.id!=eid))return alert('Toks dokumento pavadinimas jau yra.');
  const S=T.map(t=>({t,s:num((st.v[t.id]||{}).s),n:Math.round(num((st.v[t.id]||{}).n)),ps:num((st.v[t.id]||{}).ps)})).filter(x=>x.s>0||x.n>0);
  const ts=S.reduce((a,x)=>a+x.s,0),tt=num(st.total)||ts,un=Math.round((tt-ts)*100)/100;
  if(!(tt>0))return alert('Įveskite bendrą sąskaitos sumą arba sumas technikams.');
  if(un<-0.004)return alert('Technikų sumos ('+eur(ts)+') viršija bendrą sąskaitos sumą ('+eur(tt)+').');
  if(E&&E.paid&&!st.paid)return alert('Apmokėjimą nuimkite skiltyje „Išrašytos ir apmokėjimai“ (varnelė „Apmokėta“), nurodydami priežastį.');
  if(E&&E.paid&&Math.abs(tt-invTot(E))>0.004)return alert(`Sąskaita jau apmokėta, todėl bendros sumos (${eur(invTot(E))}) keisti negalima. Galite tik paskirstyti ją technikams.\nJei suma tikrai neteisinga, pirmiausia nuimkite apmokėjimą skiltyje „Išrašytos ir apmokėjimai“.`);
  if(E&&E.paid&&st.paidAt!=E.paidAt)logAct('Pakeistas apmokėjimas',`${E.no}: data ${E.paidAt} → ${st.paidAt}`);
  for(const x of S){if(x.n>0&&!(x.ps>0))return alert(x.t.name+': įveskite plokštelių sumą.');if(x.ps>x.s+0.001)return alert(x.t.name+': plokštelių suma negali būti didesnė už visą techniko sumą.')}
  const id=eid||uid(),sk=subsOf(st.cid).length?st.sub:'',pk=payOpt(st.cid)?st.pay:'';
  const rec={id,no,date:st.date,clientId:st.cid,subK:sk,payType:pk,payPlan:st.pl||'bank',paid:st.paid,manual:true,vf:E?!!E.vf:!!cl(st.cid).vitFee};
  if(st.paid){rec.paidAt=st.paidAt;rec.payMethod=E&&E.paid&&E.payMethod?E.payMethod:(st.pl||'bank')}
  if(E){db.orders=db.orders.filter(o=>!(o.manual&&o.invoiceId==id));Object.keys(E).forEach(k=>delete E[k]);Object.assign(E,rec)}else{db.invoices.push(rec);db.iseq++}
  const mk=(tid,items)=>db.orders.push({id:uid(),num:'SĄSK. '+no.slice(0,40)+' · '+(tid?initials(tid)||'—':'?'),clientId:st.cid,subK:sk,pay:pk,techId:tid,patient:'—',date:st.date,status:'Išduota',doneAt:st.date,stage:'',hist:[],items,notes:'Įvesta pagal sąskaitą be atskirų darbų',invoiceId:id,manual:true});
  S.forEach(x=>{const items=[];let pl=0;if(x.n>0){const pr=Math.round(x.ps/x.n*100)/100;items.push({name:'Plokštelinis protezas (pagal sąskaitą)',qty:x.n,price:pr});pl=pr*x.n}
   const rest=Math.round((x.s-pl)*100)/100;if(rest>0.004||!items.length)items.push({name:'Darbai pagal sąskaitą',qty:1,price:Math.max(0,rest)});mk(x.t.id,items)});
  if(un>0.004)mk('',[{name:UNALLOC,qty:1,price:un}]);
  save();d.close();tab='arch';render();toast('Sąskaita „'+no+'“ išsaugota: '+eur(tt)+(un>0.004?', nepaskirstyta '+eur(un):'')+'.');if(rec.paid&&rec.payMethod=='cash')setTimeout(()=>cashSplit(id),60)};
 d.onclose=null;draw();d.showModal()}

/* ---- Sąskaitos (buvęs „Archyvas“): išrašytos sąskaitos ir balansas ---- */
const invTot=i=>sum(invOrders(i.id));
/* Sąskaitų filtrai: laikotarpis (pagal dokumento datą), klientas, apmokėjimo būdas, paieška. Kortelės skaičiuojamos pagal filtrą */
let sf={per:'',from:'',to:'',c:'',m:''};
const SPER=[['','Visas laikotarpis'],['tm','Šis mėnuo'],['pm','Praėjęs mėnuo'],['ty','Šie metai'],['py','Praėję metai'],['cu','Pasirinkti datas…']];
const sPer=()=>perRange(sf.per,sf.from,sf.to);
function perRange(per,from,to){const t=today(),y=+t.slice(0,4),m=t.slice(0,7),pm=mAdd(m,-1),end=mm=>{const d=new Date(+mm.slice(0,4),+mm.slice(5,7),0);return mm+'-'+String(d.getDate()).padStart(2,'0')};
 return {'':['',''],tm:[m+'-01',end(m)],pm:[pm+'-01',end(pm)],ty:[y+'-01-01',y+'-12-31'],py:[(y-1)+'-01-01',(y-1)+'-12-31'],cu:[from||'',to||'']}[per||'']||['','']}
function sBase(){const [F,T]=sPer(),k=nz(aq).trim();
 return db.invoices.filter(i=>(!F||(i.date||'')>=F)&&(!T||(i.date||'')<=T)&&(!sf.c||i.clientId==sf.c)&&(!sf.m||(isCashInv(i)?'cash':'bank')==sf.m)
  &&(!k||nz(i.no+' '+(i.rivNo||'')+' '+cni(i)+' '+invOrders(i.id).map(o=>o.num+' '+(o.extNo||'')+' '+o.patient).join(' ')).includes(k)))}
const sAny=()=>sf.per||sf.c||sf.m||aq;
function vArch(){
 const B=sBase(),I=B.reduce((a,i)=>a+invTot(i),0),P=B.filter(i=>i.paid).reduce((a,i)=>a+invTot(i),0);
 const [F,T]=sPer(),N=sum(db.orders.filter(o=>!o.invoiceId&&done(o.status)&&(!sf.c||o.clientId==sf.c)&&(!F||(o.doneAt||'')>=F)&&(!T||(o.doneAt||'')<=T)));
 const cd=(k,v,l)=>tglCard('acard',acard,k,eur(v),l);
 return `<div class="cards">${cd('i',I,'Išrašyta sąskaitų'+(sAny()?' (pagal filtrą)':''))}${cd('p',P,'Apmokėta')}${cd('u',I-P,'Laukiama apmokėjimo')}${cd('n',N,'Atlikta, dar neišrašyta')}</div>
 <div class="bar"><select onchange="sf.per=this.value;render()" title="Pagal sąskaitos datą">${SPER.map(([v,l])=>`<option value="${v}" ${sf.per==v?'selected':''}>${l}</option>`).join('')}</select>
 ${sf.per=='cu'?`<label>nuo <input type="date" value="${sf.from}" onchange="sf.from=this.value;render()" style="width:130px"></label><label>iki <input type="date" value="${sf.to}" onchange="sf.to=this.value;render()" style="width:130px"></label>`:''}
 <select onchange="sf.c=this.value;render()"><option value="">Visi klientai</option>${db.clients.map(c=>`<option value="${c.id}" ${sf.c==c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select>
 <select onchange="sf.m=this.value;render()"><option value="">Pavedimu ir grynaisiais</option><option value="bank" ${sf.m=='bank'?'selected':''}>Tik pavedimu</option><option value="cash" ${sf.m=='cash'?'selected':''}>Tik grynaisiais</option></select>
 <input placeholder="Paieška: sąskaita, pacientas, užsakymo nr." value="${esc(aq)}" oninput="aq=this.value;clearTimeout(window.aqT);aqT=setTimeout(()=>{render();const e=document.querySelector('[data-aq]');if(e){e.focus();e.setSelectionRange(e.value.length,e.value.length)}},300)" data-aq="1" style="min-width:220px">
 ${sAny()||acard?`<button class="g" onclick="sf={per:'',from:'',to:'',c:'',m:''};aq='';acard='';render()">Rodyti viską</button>`:''}
 <span class="sp"></span><button onclick="manualInv()">Įvesti sąskaitą be darbų</button></div>
 ${unmHtml()}<div class="wrap big" id="atbl">${atbl()}</div>`;
}
/* Sąskaitos pavadinimas sąrašuose: Rivilės numeris ir už kurį laikotarpį (jei numeris neįrašytas – kaip anksčiau) */
function invDoc(i){const per=i.manual?(i.period||''):periodOf(i);return i.rivNo?`<b>${esc(i.rivNo)}</b>${per?`<br><small class="mu">${esc(per.slice(0,4))} m. ${MG[+per.slice(5,7)-1]} mėn. darbai</small>`:''}`:esc(i.no)}
function atbl(){
 if(acard=='n'){const k=aq.toLowerCase(),[F,T]=sPer(),N=db.orders.filter(o=>!o.invoiceId&&done(o.status)&&(!sf.c||o.clientId==sf.c)&&(!F||(o.doneAt||'')>=F)&&(!T||(o.doneAt||'')<=T)&&(!k||(o.num+' '+cno(o)+' '+o.patient).toLowerCase().includes(k))).sort((x,y)=>(x.doneAt||'')<(y.doneAt||'')?1:-1);
  return N.length?`<table><tr><th>Nr.</th><th>Klientas</th><th>Pacientas</th><th>Technikas</th><th>Darbai</th><th>Atlikta</th><th class="r">Suma</th><th></th></tr>`+N.map(o=>`<tr><td class="nw">${esc(o.num)}</td><td class="w">${cnoH(o)}${payMiss(o)}</td><td class="w">${esc(o.patient)}</td><td class="w">${tnH(o.techId)}</td><td class="tx">${esc(o.items.filter(i=>!i.base).map(i=>(i.qty>1?i.qty+'× ':'')+i.name).join(', '))}</td><td class="nw">${o.doneAt||'—'}</td><td class="r nw">${eur(total(o))}</td><td class="r"><button class="g" onclick="showOrder('${o.id}')">Atidaryti</button></td></tr>`).join('')+`<tr class="tot"><th colspan="6">Iš viso: ${N.length}</th><th class="r">${eur(sum(N))}</th><th></th></tr></table>`+niPartsHtml(N):'<div class="empty">Atliktų, dar neišrašytų darbų nėra.</div>'}
 const L=sBase().filter(i=>acard=='p'?i.paid:acard=='u'?!i.paid:true).sort((a,b)=>(a.date||'')<(b.date||'')?1:(a.date||'')>(b.date||'')?-1:0);
 if(!L.length)return db.invoices.length?'<div class="empty">Pagal pasirinktus filtrus sąskaitų nerasta.</div>':'<div class="empty">Sąskaitų dar nėra. Užfiksavus sąskaitą skiltyje „Išrašyti“, jos darbai atsiranda čia.</div>';
 const S=L.reduce((a,i)=>a+invTot(i),0),Pd=L.filter(i=>i.paid).reduce((a,i)=>a+invTot(i),0);
 return `<table><tr><th>Dokumentas</th><th>Data</th><th>Klientas</th><th class="r">Užsakymų</th><th class="r">Suma</th><th>Apmokėta</th><th></th></tr>`+L.map(i=>`<tr><td class="w">${invDoc(i)}</td><td class="nw">${i.date}</td><td>${esc(cni(i))}</td><td class="r">${invOrders(i.id).length}</td><td class="r">${eur(invTot(i))}${unalloc(i)>0.004?`<br><small class="red">nepaskirstyta ${eur(unalloc(i))}</small>`:''}</td><td class="nw"><input type="checkbox" ${i.paid?'checked':''} onchange="setIPaid('${i.id}',this.checked)"> ${payTxt(i)}</td><td class="r nw">${cashBtn(i)} <button class="g" onclick="openInv('${i.id}')">Atidaryti</button></td></tr>`).join('')
 +`<tr class="tot"><th colspan="4">Iš viso: ${L.length} sąsk.</th><th class="r nw">${eur(S)}</th><th colspan="2" class="nw">apmokėta ${eur(Pd)}, laukiama ${eur(S-Pd)}</th></tr></table>`+invPartsHtml(L);
}
function niPartsHtml(N){const m={},v=vitId();N.forEach(o=>{const p=mOf(o.techId||''),f=vFee(o);m[p]=(m[p]||0)+total(o)-f;if(f)m[v]=(m[v]||0)+f});
 const K=partKeys([m]).filter(p=>(m[p]||0)>0.004);if(!K.length)return '';const T=K.reduce((a,p)=>a+m[p],0);
 return `<div style="padding:14px 12px 4px"><h3 style="margin:0 0 8px">Kam kiek priklauso iš atliktų, dar neišrašytų darbų</h3><table><tr><th>Dalis</th><th class="r">Suma</th><th class="r">Dalis, %</th></tr>${K.map(p=>`<tr><td>${esc(pName(p))}</td><td class="r nw">${eur(m[p])}</td><td class="r">${(m[p]/T*100).toFixed(1)}</td></tr>`).join('')}<tr class="tot"><th>Iš viso</th><th class="r nw">${eur(T)}</th><th></th></tr></table></div>`}
/* Kam kiek priklauso iš rodomų sąskaitų (pagal dalis; Rimos ir Klaudijaus darbai – Matui; Vitoldo dalis nuo kitų darbų – Vitoldui) */
function invPartsHtml(L){const X=L.map(i=>({i,s:invSplit(i)})),K=partKeys(X.map(x=>x.s)),f=(p,F)=>X.filter(F).reduce((a,x)=>a+(x.s[p]||0),0);
 const R=K.map(p=>({p,t:f(p,()=>1),pd:f(p,x=>x.i.paid)})).filter(r=>r.t>0.004);if(!R.length)return '';
 const T=R.reduce((a,r)=>a+r.t,0),TP=R.reduce((a,r)=>a+r.pd,0);
 return `<div style="padding:14px 12px 4px"><h3 style="margin:0 0 4px">Kam kiek priklauso iš šių sąskaitų</h3><p class="note" style="margin:0 0 8px">Pagal rodomas sąskaitas (filtrą). Rimos ir Klaudijaus darbai priskiriami Matui, Vitoldo dalis nuo kitų technikų darbų – Vitoldui.</p>
 <table><tr><th>Dalis</th><th class="r">Išrašyta</th><th class="r">Apmokėta</th><th class="r">Laukiama</th><th class="r">Dalis, %</th></tr>${R.map(r=>`<tr><td>${esc(pName(r.p))}</td><td class="r nw">${eur(r.t)}</td><td class="r nw">${eur(r.pd)}</td><td class="r nw ${r.t-r.pd>0.004?'red':''}">${eur(r.t-r.pd)}</td><td class="r">${(r.t/T*100).toFixed(1)}</td></tr>`).join('')}
 <tr class="tot"><th>Iš viso</th><th class="r nw">${eur(T)}</th><th class="r nw">${eur(TP)}</th><th class="r nw">${eur(T-TP)}</th><th></th></tr></table></div>`}
/* Apmokėjimo nuėmimas: tik patvirtinus ir nurodžius priežastį, įrašoma į žurnalą */
function setIPaid(id,v){const i=inv(id);if(v)return editPay(id);
 const d=$('#dlg');
 form('Nuimti apmokėjimą: '+esc(i.no),[['why','Kodėl nuimamas apmokėjimas? (įrašoma į pakeitimų žurnalą)']],{why:''},w=>{
  if(!String(w.why||'').trim())return 'Įrašykite priežastį.';
  logAct('Nuimtas apmokėjimas',`${i.no}: ${eur(invTot(i))}, buvo apmokėta ${i.paidAt||''} ${i.payMethod=='cash'?'grynaisiais':'pavedimu'}${i.cashSplit?', grynųjų paskirstymas panaikintas':''}. Priežastis: ${w.why.trim()}`);
  i.paid=false;delete i.paidAt;delete i.payMethod;delete i.cashSplit;if(i.bk){i.noAuto=1;delete i.bk;delete i.autoPaid}},render);
 const p=document.createElement('p');p.className='note red';p.style.margin='0 0 10px';p.textContent=`Sąskaita ${eur(invTot(i))} apmokėta ${i.paidAt||''}. Nuėmus apmokėjimą, ši suma dings iš finansų „Gautos pajamos“${i.cashSplit?', o grynųjų paskirstymas bus panaikintas':''}.`;d.insertBefore(p,d.querySelector('label'))}
/* Apmokejimo data ir budas: finansuose pajamos skaiciuojamos pagal sia data */
function editPay(id){const i=inv(id);
 form('Apmokėjimas: '+esc(i.no),[['paidAt','Apmokėjimo data (kada pinigai gauti)','date'],['payMethod','Kaip apmokėta','sel',[['bank','Pavedimu į banką'],['cash','Grynaisiais (kasos pajamų orderis)']]]],
  {paidAt:i.paidAt||today(),payMethod:i.payMethod||i.payPlan||(i.payType=='cash'?'cash':'bank')},w=>{if(!w.paidAt)return 'Nurodykite apmokėjimo datą.';
   if(i.paid&&(i.paidAt!=w.paidAt||(i.payMethod||'bank')!=w.payMethod))logAct('Pakeistas apmokėjimas',`${i.no}: ${i.paidAt} ${i.payMethod=='cash'?'grynaisiais':'pavedimu'} → ${w.paidAt} ${w.payMethod=='cash'?'grynaisiais':'pavedimu'}`);
   else if(!i.paid)logAct('Pažymėta apmokėta',`${i.no}: ${eur(invTot(i))}, ${w.paidAt} ${w.payMethod=='cash'?'grynaisiais':'pavedimu'}`);
   i.paid=true;i.paidAt=w.paidAt;i.payMethod=w.payMethod;if(w.payMethod=='cash'){delete i.bk;setTimeout(()=>cashSplit(i.id),60)}else if(!i.bk)setTimeout(()=>{if(invMatch()){save();render()}},60)},render)}
const payTxt=i=>i.paid?`${i.paidAt||''} ${i.payMethod=='cash'?'grynaisiais':'pavedimu'} <a href="#" onclick="editPay('${i.id}');return false">keisti</a>`:`<span class="mu">laukiama ${(i.payPlan||(i.payType=='cash'?'cash':'bank'))=='cash'?'į kasą':'į banką'}</span> <a href="#" onclick="setPlan('${i.id}');return false">keisti</a>`;
function setPlan(id){const i=inv(id);form('Kaip bus apmokėta: '+esc(i.no),[['payPlan','Būdas','sel',[['bank','Pavedimu (į banką)'],['cash','Grynaisiais (į kasą)']]]],{payPlan:i.payPlan||(i.payType=='cash'?'cash':'bank')},w=>{i.payPlan=w.payPlan},render)}
const vfTot=i=>invOrders(i.id).reduce((s,o)=>s+vFee(o),0);
function openInv(id){
 const i=inv(id),os=invOrders(id),d=$('#dlg');
 d.innerHTML=`<h3>${i.rivNo?esc(i.rivNo)+' · ':''}${esc(i.no)}</h3><p style="color:var(--mu);margin-top:0">${esc(cni(i))}, ${i.date}</p>
 ${i.manual?'':`<label style="display:flex;gap:8px;align-items:center;margin-bottom:12px;font-weight:400">Darbų mėnuo <select style="width:auto" onchange="setPeriod('${id}',this.value);openInv('${id}')">${monthOpts(periodOf(i)).map(([v,n])=>`<option value="${v}" ${v==periodOf(i)?'selected':''}>${n}</option>`).join('')}</select><small class="mu">pagal jį skaičiuojamos darbuotojų plokštelės</small></label>`}
 <label style="display:flex;gap:8px;align-items:center;margin-bottom:12px;font-weight:400">Rivilės Nr. <input style="width:140px" value="${esc(i.rivNo||'')}" placeholder="LAB26/…" onchange="setRiv('${id}',this.value)"><small class="mu">pagal jį banko apmokėjimas susiejamas automatiškai</small></label>
 <label style="display:flex;gap:8px;align-items:center;margin-bottom:12px"><input type="checkbox" style="width:auto;margin:0" ${i.paid?'checked':''} onchange="setIPaid('${id}',this.checked)"> Apmokėta${i.paid?': '+payTxt(i):''}</label>${i.paid&&i.bk?`<p class="note" style="margin:-6px 0 12px">${i.autoPaid?'Pažymėta automatiškai pagal':'Susieta su'} banko operacija: ${esc((bkTx(i.bk[0])||{}).cp||'')}, ${esc((bkTx(i.bk[0])||{}).r||'')}</p>`:''}
 ${i.vf||cl(i.clientId).vitFee?`<label style="display:flex;gap:8px;align-items:center;margin-bottom:12px"><input type="checkbox" style="width:auto;margin:0" ${i.vf?'checked':''} onchange="setVF('${id}',this.checked);this.checked=${!!i.vf}"> Vitoldo dalis nuo kitų technikų darbų${i.vf?': '+eur(vfTot(i)):''}</label>`:''}
 <div class="wrap"><table><tr><th>Nr.</th><th>Pacientas</th><th>Technikas</th><th class="r">Suma</th></tr>${os.map(o=>`<tr><td>${esc(o.num)}</td><td>${esc(o.patient)}</td><td>${tnH(o.techId)}</td><td class="r">${eur(total(o))}</td></tr>`).join('')}<tr><th colspan="3">Iš viso</th><th class="r">${eur(sum(os))}</th></tr></table></div>
 <p style="margin:14px 0 6px;color:var(--mu);font-size:13px">Technikų ataskaita</p><div class="wrap">${techReport(os)}</div>
 <p style="margin:14px 0 6px;color:var(--mu);font-size:13px">Meistro ataskaita: darbuotojų darbai</p><div class="wrap">${masterReport(os)}</div>
 <div class="bt"><button class="d" onclick="unissue('${id}')">${i.manual?'Ištrinti sąskaitą':'Grąžinti į užsakymus'}</button>${i.manual?`<button onclick="manualInv('${id}')">Keisti sumas</button>`:''}${i.manual||i.paid?'':`<button onclick="invAdd('${id}')">Pridėti darbą</button>`}${cashBtn(i)}<span style="flex:1"></span><button class="g" onclick="repShow('t',invOrders('${id}'),inv('${id}').clientId)">Technikų ataskaita</button><button class="g" onclick="repShow('m',invOrders('${id}'),inv('${id}').clientId)">Meistro ataskaita</button><button class="g" onclick="closeRep('${id}')">Darbų sąrašas klinikai</button><button onclick="$('#dlg').close()">Uždaryti</button></div>`;
 d.onclose=()=>{d.onclose=null;render()};if(!d.open)d.showModal();
}
/* Darbo įtraukimas į jau suformuotą sąskaitą: numeris, data ir pavadinimas lieka. Apmokėtoms ir be darbų – negalima */
const invAddList=i=>db.orders.filter(o=>!o.invoiceId&&o.clientId==i.clientId&&(!subsOf(i.clientId).length||o.subK==i.subK)&&(!payOpt(i.clientId)||!i.payType||o.pay==i.payType)).sort((a,b)=>(b.doneAt||b.date)>(a.doneAt||a.date)?1:-1);
function invAdd(id){
 const i=inv(id);if(!i||i.paid||i.manual)return;const L=invAddList(i),d=$('#dlg');
 d.innerHTML=`<h3>Pridėti darbą į sąskaitą</h3><p class="mu" style="margin-top:0">${esc(i.no)}, ${i.date}. Rodomi tik šio kliento neišrašyti darbai.</p>
 ${L.length?`<div class="wrap"><table><tr><th></th><th>Nr.</th><th>Pacientas</th><th>Technikas</th><th>Darbai</th><th>Būsena</th><th class="r">Suma</th></tr>${L.map(o=>`<tr><td><input type="checkbox" class="ia" value="${o.id}" style="width:auto"></td><td class="nw">${esc(clinNo(o)||o.num)}</td><td class="w">${esc(o.patient)}</td><td>${tnH(o.techId)}</td><td class="w">${esc(o.items.map(x=>(x.qty>1?x.qty+'× ':'')+x.name).join(', '))}</td><td>${esc(o.status)}</td><td class="r nw">${eur(total(o))}</td></tr>`).join('')}</table></div>`:'<p>Tinkamų darbų nėra. Pirmiausia įveskite užsakymą šiam klientui (ir tam pačiam gydytojui bei apmokėjimo būdui).</p>'}
 <div class="bt"><button class="g" onclick="openInv('${id}')">Atgal</button>${L.length?`<button onclick="invAddOk('${id}')">Pridėti pažymėtus</button>`:''}</div>`;
}
function invAddOk(id){
 const i=inv(id);if(!i||i.paid||i.manual)return;const k=new Set([...document.querySelectorAll('#dlg .ia:checked')].map(e=>e.value)),S=invAddList(i).filter(o=>k.has(o.id));
 if(!S.length)return alert('Pažymėkite bent vieną darbą.');
 const a=sum(S),was=invTot(i);
 ask(`Pridėti darbų: ${S.length} (${eur(a)}) į sąskaitą „${i.no}“?\n\nSuma: ${eur(was)} → ${eur(was+a)}. Sąskaitos data lieka ${i.date}, todėl tai ${String(i.date).slice(0,4)} m. pajamos.\nJei darbų sąrašą klinikai jau siuntėte, išsiųskite iš naujo.`,()=>{
  S.forEach(o=>{o.invoiceId=id;sel.delete(o.id)});logAct('Į sąskaitą pridėti darbai',`${i.no}: ${S.map(o=>o.num).join(', ')}, +${eur(a)}`);save();const n=invMatch();if(n)save();openInv(id);toast('Pridėta: '+eur(a))},'Pridėti');
}
function closeRep(id){const i=inv(id);$('#dlg').onclose=null;repShow('c',invOrders(id),i.clientId)}
function unissue(id){
 const iv=inv(id);if(iv&&iv.paid)return alert(`Sąskaita „${iv.no}“ jau apmokėta (${iv.paidAt||''}), todėl jos ${iv.manual?'ištrinti':'grąžinti į užsakymus'} negalima: dingtų gautos pajamos.\n\nJei apmokėjimas pažymėtas per klaidą, pirmiausia nuimkite varnelę „Apmokėta“ ir nurodykite priežastį.`);
 ask((inv(id)||{}).manual?'Sąskaita ir jos sumos pagal technikus bus ištrintos. Tęsti?':'Sąskaita bus panaikinta, o darbai grįš į skiltį „Užsakymai“. Tęsti?',()=>{
 logAct(iv.manual?'Ištrinta sąskaita be darbų':'Sąskaita grąžinta į užsakymus',`${iv.no}: ${eur(invTot(iv))}`);db.orders=db.orders.filter(o=>!(o.manual&&o.invoiceId==id));db.orders.forEach(o=>{if(o.invoiceId==id)delete o.invoiceId});db.invoices=db.invoices.filter(i=>i.id!=id);save();$('#dlg').close();render()});
}
const labHtml=()=>`<p><b>${esc(db.lab.name)}</b><br>${esc(db.lab.info).replace(/\n/g,'<br>')}</p>`;

/* ---- Darbų duomenų bazė (visi darbai su filtrais) ---- */
function allList(){
 const k=af.q.toLowerCase();
 return db.orders.filter(o=>(!af.t||o.techId==af.t)&&(!af.c||o.clientId==af.c)&&(!af.m||(o.doneAt||'').slice(0,7)==af.m)
  &&(!af.s||(af.s=='_done'?done(o.status):af.s=='_lab'?inLab(o):o.status==af.s))
  &&(!af.i||(af.i=='ni'?!o.invoiceId:af.i=='i'?!!o.invoiceId:af.i=='up'?!paid(o):paid(o)))
  &&payF(o,af.p)
  &&(!k||(o.num+' '+(o.extNo||'')+' '+o.patient+' '+o.notes+' '+o.items.map(i=>i.name).join(' ')).toLowerCase().includes(k)))
  .sort((a,b)=>(b.doneAt||b.date)>(a.doneAt||a.date)?1:-1);
}
function vAll(){
 const op=(v,l,k)=>`<option value="${v}" ${af[k]==v?'selected':''}>${l}</option>`;
 return `<div class="bar"><select onchange="af.t=this.value;render()"><option value="">Visi technikai</option>${db.techs.map(t=>op(t.id,esc(t.name),'t')).join('')}</select>
 <select onchange="af.c=this.value;render()"><option value="">Visi klientai</option>${db.clients.map(c=>op(c.id,esc(c.name),'c')).join('')}</select>
 <select onchange="af.s=this.value;render()"><option value="">Visos būsenos</option>${op('_done','Atlikti (baigta, išduota)','s')}${op('_lab','Dabar laboratorijoje','s')}${ST.map(s=>op(s,s,'s')).join('')}</select>
 <select onchange="af.i=this.value;render()"><option value="">Sąskaitos: visos</option>${op('ni','Neišrašyta sąskaita','i')}${op('i','Išrašyta sąskaita','i')}${op('up','Neapmokėta','i')}${op('p','Apmokėta','i')}</select>
 ${anyPay()?`<select onchange="af.p=this.value;render()"><option value="">Visi apmokėjimai</option>${PAYF.map(([k,l])=>op(k,l,'p')).join('')}</select>`:''}
 <label>Atlikimo mėnuo <input type="month" value="${af.m}" onchange="af.m=this.value;render()"></label></div>
 <div class="bar"><input placeholder="Paieška: nr., pacientas, darbas, pastaba" value="${esc(af.q)}" oninput="af.q=this.value;$('#atb').innerHTML=atb()"><button class="g" onclick="af={t:'',c:'',s:'',m:'',i:'',q:'',p:''};render()">Išvalyti filtrus</button><span class="sp"></span><button class="g" onclick="csv(allList())">Eksportuoti CSV</button><button class="d" onclick="clearOrders()">Ištrinti visus darbus…</button></div>
 <div class="wrap big" id="atb">${atb()}</div>`;
}
function atb(){
 const L=allList();if(!L.length)return '<div class="empty">Pagal šiuos filtrus darbų nerasta.</div>';
 return `<table><tr><th>Nr.</th><th>Klientas</th><th>Pacientas</th><th>Technikas</th><th>Darbai</th><th>Atlikta</th><th>Būsena</th><th>Sąskaita</th><th class="r">Suma</th><th></th></tr>`+L.map(o=>{const t=o.items.map(i=>(i.qty>1?i.qty+'× ':'')+i.name).join(', ');const iv=o.invoiceId?(inv(o.invoiceId)||{}):null;return `<tr><td class="nw">${esc(o.num)}</td><td class="w">${cnoH(o)}${payMiss(o)}</td><td class="w">${esc(o.patient)}</td><td class="w">${tnH(o.techId)}</td><td class="tx">${worksH(o)}</td><td class="nw">${o.doneAt||'—'}</td><td class="w">${o.status}${o.stage?`<br><small class="mu">${esc(o.stage)}</small>`:''}</td><td class="w">${iv?esc(iv.no)+`<br><small class="mu">${iv.paid?'apmokėta':'neapmokėta'}</small>`:'—'}</td><td class="r nw">${eur(total(o))}</td><td class="r"><button class="g" onclick="showOrder('${o.id}')">Atidaryti</button></td></tr>`}).join('')+`<tr class="tot"><th colspan="8">Rasta: ${L.length}</th><th class="r">${eur(sum(L))}</th><th></th></tr></table>`;
}
function showOrder(id){
 const o=db.orders.find(x=>x.id==id);if(!o.invoiceId)return editOrder(id);
 const d=$('#dlg'),i=inv(o.invoiceId)||{};
 d.innerHTML=`<h3>Užsakymas ${esc(o.num)}</h3><p style="margin-top:0;color:var(--mu)">${esc(cno(o))}, pacientas: ${esc(o.patient)}<br>${o.extNo?'Klinikos užsakymo nr.: <b>'+esc(o.extNo)+'</b><br>':''}Technikas: ${esc(tn(o.techId))}. Gauta ${o.date}, atlikta ${o.doneAt||'—'}.<br>Sąskaita ${esc(i.no)}, ${i.paid?'apmokėta':'neapmokėta'}.</p>${histHtml(o)}
 <div class="wrap"><table><tr><th>Darbas</th><th class="r">Kiekis</th><th class="r">Kaina</th><th class="r">Suma</th></tr>${o.items.map(t=>`<tr><td>${esc(t.name)}</td><td class="r">${t.qty}</td><td class="r">${eur(t.price)}</td><td class="r">${eur(t.qty*t.price)}</td></tr>`).join('')}<tr><th colspan="3">Iš viso</th><th class="r">${eur(total(o))}</th></tr></table></div>
 ${o.notes?`<p>Pastabos: ${esc(o.notes)}</p>`:''}<div class="bt"><button class="g" onclick="openInv('${o.invoiceId}')">Atidaryti sąskaitą</button><button onclick="$('#dlg').close()">Uždaryti</button></div>`;
 d.onclose=null;d.showModal();
}


/* ---- Klinikų terminų taisyklės: pasirenkama paciento vizito data, kalendoriuje rodomas darbo atidavimo terminas ---- */
const DUEM=[['','Pasirinkta data, be laiko'],['fixed','Fiksuotas laikas (pvz. iki 19:00)'],['ampm','Renkamasi: ryte arba po pietų'],['hour','Renkama valanda']];
const hasRule=c=>!!(c.dueMode||+c.dueOff);
const ruleTxt=c=>{if(!hasRule(c))return '—';const off=+c.dueOff||0;return (off?off+' darbo d. anksčiau už vizitą':'vizito dieną')+(c.dueMode=='fixed'?', iki '+(c.dueTime||''):c.dueMode=='ampm'?', ryte / po pietų':c.dueMode=='hour'?', nurodoma valanda':'')};
/* Lietuvos šventinės dienos; Velykų sekmadienis ir pirmadienis skaičiuojami kasmet */
function easter(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=((h+l-7*m+114)%31)+1;return new Date(y,mo-1,da,12)}
const HOLS={};function hols(y){if(HOLS[y])return HOLS[y];const S=new Set(['01-01','02-16','03-11','05-01','06-24','07-06','08-15','11-01','11-02','12-24','12-25','12-26'].map(x=>y+'-'+x));const e=easter(y),m=new Date(e);m.setDate(m.getDate()+1);S.add(dstr(e));S.add(dstr(m));return HOLS[y]=S}
const isHol=d=>hols(+String(d).slice(0,4)).has(d);
const isWork=d=>{const w=new Date(d+'T12:00:00').getDay();return w!=0&&w!=6&&!isHol(d)};
/* Atimama (arba pridedama) n darbo dienų: savaitgaliai ir šventės nesiskaičiuoja */
const shiftD=(d,n)=>{if(!d||!n)return d;const x=new Date(d+'T12:00:00'),st=n>0?-1:1;let k=Math.abs(n);while(k>0){x.setDate(x.getDate()+st);if(isWork(dstr(x)))k--}return dstr(x)};
const apptOf=o=>o.appt||(o.due?shiftD(o.due,-(+cl(o.clientId).dueOff||0)):'');
/* Datos laukelio keitimas atnaujina tik paaiškinimą, o ne visą langą (kitaip telefone užsidaro kalendorius) */
function apptNote(cid,appt){const c=cl(cid),m=c.dueMode||'',off=+c.dueOff||0;return hasRule(c)?`<p class="note apn" style="grid-column:1/-1;margin:0">${esc(c.name)}: ${esc(ruleTxt(c))}.${appt?` Kalendoriuje: <b>${shiftD(appt,off)}</b>${m=='fixed'?' iki '+esc(c.dueTime):''}.`:''}</p>`:''}
function apptWire(root,cid,idD){const i=root.querySelector('#'+idD);if(i)i.addEventListener('change',()=>{const n=root.querySelector('.apn');if(n)n.outerHTML=apptNote(cid,i.value)})}
function apptHtml(cid,appt,tm,idD,idT){const c=cl(cid),m=c.dueMode||'',off=+c.dueOff||0;let t='';
 if(m=='ampm')t=`<label>Kada<select id="${idT}"><option value="">Pasirinkite…</option>${['ryte','po pietų'].map(x=>`<option ${tm==x?'selected':''}>${x}</option>`).join('')}</select></label>`;
 else if(m=='hour'){const H=[];for(let h=7;h<=20;h++)for(const mm of ['00','15','30','45'])if(h<20||mm=='00')H.push(String(h).padStart(2,'0')+':'+mm);if(tm&&!H.includes(tm))H.push(tm);
  t=`<label>Valanda<select id="${idT}"><option value="">Pasirinkite…</option>${H.map(x=>`<option ${x==tm?'selected':''}>${x}</option>`).join('')}</select></label>`}
 return `<label>${hasRule(c)?'Paciento vizito data':'Terminas'}<input id="${idD}" type="date" value="${appt||''}"></label>${t}`
  +apptNote(cid,appt)}
function applyDue(o,appt,tm){const c=cl(o.clientId),m=c.dueMode||'',off=+c.dueOff||0;
 o.appt=appt||'';o.due=appt?shiftD(appt,off):'';
 o.dueTime=m=='fixed'?(c.dueTime?'iki '+c.dueTime:''):m=='ampm'?(tm||''):m=='hour'?(tm||''):''}
function seedRules(){const R=[[/medicinos namai/,{dueMode:'fixed',dueOff:1,dueTime:'19:00'}],[/egisim/,{dueMode:'ampm',dueOff:0}],
 [/densv|monik|redont|kjk|dovident|odontologijos centr/,{dueMode:'hour',dueOff:0}],[/(^|[^a-z])vsi([^a-z]|$)/,{dueMode:'fixed',dueOff:0,dueTime:'16:00'}]];
 db.clients.forEach(c=>{if(c.dueMode!==undefined)return;const n=nz(c.name),r=R.find(([re])=>re.test(n));Object.assign(c,r?r[1]:{dueMode:'',dueOff:0},{dueTime:(r&&r[1].dueTime)||''})})}


/* ---- Užsakovai klinikoje (pvz. ŠOC: Agnė, Gritė): atskiros sąskaitos ir numeris SOC(A) ---- */
const subsOf=cid=>cl(cid).subs||[];
const subName=(cid,k)=>(subsOf(cid).find(s=>s.k==k)||{}).name||'';
const subTxt=(cid,k)=>k&&subName(cid,k)?' ('+subName(cid,k)+')':'';
const cno=o=>cn(o.clientId)+subTxt(o.clientId,o.subK)+payTxt2(o.clientId,o.pay);
/* ---- Kompaktiškas rodymas lentelėse: trumpi pavadinimai, pilnas tekstas – užvedus pelę (title) ---- */
const clShort=n=>String(n||'').replace(/^\s*(UAB|VšĮ|VŠĮ|MB|AB|IĮ)\s+/i,'').replace(/["„“”]/g,'').replace(/\brajono\b/gi,'r.').replace(/\bsavivaldybės\b/gi,'sav.').replace(/\bsveikatos centras\b/gi,'SC').replace(/\bodontologijos centras\b/gi,'OC').replace(/\s+/g,' ').trim();
const cnoH=o=>{const c=cl(o.clientId),f=cno(o),sub=o.subK&&subName(o.clientId,o.subK)?' ('+subName(o.clientId,o.subK)+')':'',pay=payOpt(o.clientId)&&PAYT[o.pay]?payShort(o.clientId,o.pay):'';
 return `<span title="${esc(f)}">${esc(clShort(c.name||'—')+(o.br?' · '+o.br:'')+sub)}</span>${pay?`<br><small class="mu">${esc(pay)}</small>`:''}`};
const tnH=id=>{const n=tn(id);return `<span title="${esc(n)}">${esc(n.split(' ')[0])}</span>`};
const WSHORT=[[/Termoplastiniai lankstūs protezai, 2-3 dantys(\s*\(jei ne pilnas gomurys\))?/i,'Termoplastinis protezas (2–3 d.)'],[/Termoplastiniai lankstūs protezai, 4 ir daugiau dantų/i,'Termoplastinis protezas (4+ d.)'],[/Termoplastinis lankstus protezas, 1 dantis/i,'Termoplastinis protezas (1 d.)'],
 [/Hibridinis protezas 4 implantų sistema su metaline sija(\s*\(All on 4\))?/i,'All on 4 su metaline sija'],[/Hibridinis laikinas dantų protezas ant implantų(\s*\(All on 4\))?/i,'All on 4 laikinas'],[/Plokštelės naujinimas \(apnašų valymas, poliravimas\)/i,'Plokštelės naujinimas'],
 [/Kapa sąkandžio kėlimui \(su ortodontine plastmase\)/i,'Kapa sąkandžio kėlimui'],[/Estetinė 1-2 dantų akrilinė plokštelė be kabliukų/i,'Estetinė plokštelė (1–2 d.)'],[/Plokštelės lūžis \(skilimas\) \+ pastiprinimas/i,'Lūžis + pastiprinimas'],
 [/Pilno kontūro cirkonio vainikėlis/i,'Cirkonio vainikėlis'],[/Metalo keramikos vainikėlis/i,'MK vainikėlis'],[/Kapa nuo bruksizmo \(dviejų sluoksnių\)/i,'Kapa nuo bruksizmo (2 sl.)'],[/Kapa nuo bruksizmo \(vieno sluoksnio\)/i,'Kapa nuo bruksizmo (1 sl.)']];
const wShort=n=>{let t=String(n||'').trim();for(const [r,v] of WSHORT)t=t.replace(r,v);return t};
const worksH=o=>{const L=o.items.filter(i=>!i.base&&String(i.name).trim());return `<div class="clamp" title="${esc(worksTxt(o))}">${esc(L.map(i=>(i.qty>1?i.qty+'× ':'')+wShort(i.name)).join(', '))}</div>`};
const supShort=n=>clShort(String(n||'').replace(/,?\s+(UAB|AB|MB|VšĮ)\s*$/i,''));
const nmShort=h=>String(h).replace(/\b(Matas|Tadas|Vitoldas) Šukys\b/g,'$1').replace(/Mečislovas Petryla/g,'Mečislovas').replace(/Žaneta Šukienė/g,'Žaneta');

/* Klinikos savas užsakymo numeris (pvz. VšĮ: KUR/26-123). Kliento nustatymuose nurodoma pradžia, {yy} – gavimo metų du paskutiniai skaitmenys */
const extPfxOf=(cid,d)=>String(cl(cid).extPfx||'').replace(/\{yy\}/gi,String(d||today()).slice(2,4));
const brsOf=cid=>cl(cid).brs||[];
/* Padalinys: pirmasis (numatytasis) naudoja kliento numerio pradžią (pvz. KUR/26-), kiti – tik numerį */
const brPfx=(cid,br,d)=>br?'':extPfxOf(cid,d);
const extNorm=x=>String(x||'').toUpperCase().replace(/\s+/g,'');
const cni=i=>cn(i.clientId)+subTxt(i.clientId,i.subK)+payTxt2(i.clientId,i.payType);
function seedSubs(){db.clients.forEach(c=>{if(c.subs!==undefined)return;c.subs=/odontologijos centr/.test(nz(c.name))?[{k:'A',name:'Agnė'},{k:'G',name:'Gritė'}]:[]})}


/* ---- Žandikaulis: VŽ, AŽ arba abu (kiekis 2) ---- */
const JAWS=['VŽ','AŽ','VŽ + AŽ'];
const JAW_RE=/,\s*(VŽ \+ AŽ|VŽ|AŽ)\s*$/;
const jawOf=n=>(String(n).match(JAW_RE)||[])[1]||'';
const jawable=n=>/protez|plokst|kapa|sauk|perbazav/.test(nz(String(n).replace(JAW_RE,'')));


/* ---- Apmokėjimo būdas prie užsakymo (pvz. MB Imagyta, Egisima): per sąskaitą (Imagytai – kompensuojami) arba grynaisiais per kasą ---- */
const PAYT={inv:1,cash:1};
const payOpt=cid=>!!cl(cid).payChoice;
const invWord=cid=>/imagyta/.test(nz(cn(cid)))?'kompensuojami':'per sąskaitą';
const payShort=(cid,k)=>k=='cash'?'grynieji':invWord(cid);
const payLbl=(cid,k)=>k=='cash'?'grynieji, per kasą':invWord(cid)=='kompensuojami'?'kompensuojami, per sąskaitą':'per sąskaitą';
const payTitle=(cid,k)=>invWord(cid)=='kompensuojami'?(k=='cash'?'Grynieji darbai':'Kompensuojami darbai'):(k=='cash'?'Darbai, apmokami grynaisiais':'Darbai, apmokami pagal sąskaitą');
const capF=s=>s?s[0].toUpperCase()+s.slice(1):s;
const payOptsHtml=(cid,cur)=>['inv','cash'].map(k=>`<option value="${k}" ${cur==k?'selected':''}>${esc(capF(payLbl(cid,k)))}</option>`).join('');
const payTxt2=(cid,k)=>payOpt(cid)&&PAYT[k]?' · '+payLbl(cid,k):'';
function seedPay(){db.clients.forEach(c=>{if(c.payChoice===undefined)c.payChoice=/imagyta/.test(nz(c.name))?'1':''})}


/* ---- Vainikėlis ant implanto: kaina ta pati, pridedama implantų sistemos Ti bazė ---- */
const IMP_RE=/\s+ant implanto$/i;
const isImp=n=>IMP_RE.test(String(n));
const implantable=n=>/vainikel/.test(nz(String(n).replace(IMP_RE,'')));
function mergeImpPrices(){const R=/\s+ant implanto$/i;db.prices.filter(p=>R.test(p.name)).forEach(p=>{const b=db.prices.find(x=>x.name==p.name.replace(R,''));if(!b)return;if(p.fav)b.fav=true;db.prices=db.prices.filter(x=>x!==p)})}

