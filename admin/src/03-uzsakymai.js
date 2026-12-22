/* ---- Užsakymai (tik neišrašyti sąskaitoje) ---- */
/* ---- Etapai (taisyklės pagal darbo rūšį) ---- */
const STG={TRAY:'Individualūs šaukštai',TRAYCO:'Individualūs šaukštai + CO',CO:'CO',CO2:'CO2',CO2K:'Korekcija',DEL:'Atidavimas',FR:'Karkaso taikymas',FR2:'Karkaso taikymas',KOR:'Korekcija'};
/* Visada rodomas vienodas etapų sąrašas; taisyklės tik parenka numatytąjį variantą */
const STAGES=[STG.TRAY,STG.CO,STG.TRAYCO,STG.CO2,STG.DEL,STG.KOR,STG.FR];
const RULES={
 plate:{'':[STG.CO,STG.CO2],[STG.TRAY]:[STG.CO,STG.CO2],[STG.TRAYCO]:[STG.CO2,STG.DEL],[STG.CO]:[STG.CO2,STG.DEL],[STG.CO2]:[STG.DEL,STG.CO2K],[STG.CO2K]:[STG.DEL,STG.CO2K]},
 tray:{'':[STG.TRAY,STG.TRAYCO],[STG.TRAY]:[STG.CO,STG.CO2],[STG.CO]:[STG.CO2,STG.DEL],[STG.TRAYCO]:[STG.CO2,STG.DEL],[STG.CO2]:[STG.DEL,STG.CO2K],[STG.CO2K]:[STG.DEL,STG.CO2K]},
 mk:{'':[STG.FR,STG.DEL,STG.CO],[STG.FR]:[STG.DEL,STG.FR2],[STG.FR2]:[STG.DEL,STG.FR2],[STG.CO]:[STG.FR,STG.DEL],[STG.KOR]:[STG.DEL,STG.KOR]},
 zr:{'':[STG.DEL,STG.CO],[STG.CO]:[STG.DEL],[STG.KOR]:[STG.DEL,STG.KOR]},
 single:{'':[STG.DEL]},repair:{'':[STG.DEL]},other:{'':[STG.DEL]}
};
function catOf(name){const n=nz(name);
 if(/sauk/.test(n))return 'tray';
 if(/hibrid/.test(n))return 'other';
 if(/istatymas|perbazavimas|luzis|naujinimas|pataisa/.test(n))return 'repair';
 if(/keramik/.test(n))return 'mk';
 if(/cirkon/.test(n))return 'zr';
 if(/kultin|lietas/.test(n))return 'single';
 if(/plok\w*el|akrilin|termoplast|protez/.test(n))return 'plate';
 return 'other';
}
const lastStage=o=>(o.hist||[]).length?o.hist[o.hist.length-1].s:'';
/* Kokie užsakymo darbai priklauso etapui. Pvz. cirkonio vainikėliai atiduodami, o plokštelės tęsiasi: CO (voleliai), CO2 (dantų sustatymas) */
const STDESC={[STG.TRAY]:'individualūs šaukštai',[STG.TRAYCO]:'individualūs šaukštai ir sąkandžio voleliai',[STG.CO]:'sąkandžio voleliai',[STG.CO2]:'dantų sustatymas',[STG.DEL]:'atidavimas',[STG.FR]:'karkaso taikymas',[STG.KOR]:'korekcija'};
const stDesc=s=>STDESC[s]||'';
const stDesc2=s=>stDesc(s)&&nz(stDesc(s))!=nz(s)?stDesc(s):'';
/* Individualus šaukštas yra plokštelinio protezo gamybos dalis, ne atskiras darbas: etapuose rodomas tik pats protezas */
const actAll=o=>o.items.map((i,k)=>({i,k})).filter(x=>!x.i.base&&String(x.i.name).trim()&&!x.i.out);
const actItems=o=>{const A=actAll(o),P=A.filter(x=>catOf(x.i.name)!='tray');return P.length?P:A};
const PLATE_ST=[STG.TRAY,STG.TRAYCO,STG.CO,STG.CO2];
function stageDefault(o,s){const A=actItems(o),c=x=>catOf(x.i.name),H=(o.hist||[]).map(h=>h.s),pl=A.filter(x=>c(x)=='plate'||c(x)=='tray');let L;
 if(PLATE_ST.includes(s))L=pl;
 else if(s==STG.KOR){L=pl.filter(()=>H.includes(STG.CO2)||H.includes(STG.KOR));if(!L.length)L=A}
 else if(s==STG.FR)L=A.filter(x=>c(x)=='mk');
 else if(s==STG.DEL)L=A.filter(x=>c(x)!='plate'||H.includes(STG.CO2)||H.includes(STG.KOR)||A.every(y=>c(y)=='plate'));
 else L=A;
 if(!L||!L.length)L=A;return L}
function stageItems(o,s){s=s===undefined?o.stage:s;const A=actItems(o);
 if(Array.isArray(o.stSel)&&o.stSel.length&&s==o.stage){const L=A.filter(x=>o.stSel.includes(x.k));if(L.length)return L}
 return stageDefault(o,s)}
const itShort=i=>String(i.name).replace(/\s*\(.*?\)\s*/g,' ').replace(/\s+,/g,',').trim()+(i.qty>1?' ×'+i.qty:'');
/* Etapo darbas žodžiais: pvz. „sąkandžio voleliai: Plokštelinis protezas, VŽ + AŽ ×2“ */
const stItemsTxt=o=>stageItems(o).map(x=>itShort(x.i)).join(', ');
const stWork=(o,s)=>{const t=stageItems(o,s).map(x=>itShort(x.i)).join(', ');return (stDesc(s)?stDesc(s)+' – ':'')+t};
/* Varnelės rodomos tik kai užsakyme yra keli skirtingi darbai (pvz. vainikėliai ir plokštelės) */
function stItemsHtml(o,s,pre){const A=actItems(o),cur=stageItems(o,s).map(x=>x.k),out=o.items.filter(i=>!i.base&&i.out);
 if(!A.length)return '';
 const outTxt=out.length?`<small class="mu">Jau atiduota: ${esc(out.map(i=>itShort(i)+' ('+i.out+')').join(', '))}</small>`:'';
 if(A.length==1)return `<div class="stit"><small class="mu">Šiame etape gaminama: <b>${esc(stWork(o,s))}</b></small>${outTxt}</div>`;
 return `<div class="stit"><small class="mu">Šiame etape gaminama${stDesc(s)?' ('+esc(stDesc(s))+')':''}. Pažymėkite, kurie darbai:</small>${A.map(x=>`<label class="ck"><input type="checkbox" data-sti="${x.k}" ${cur.includes(x.k)?'checked':''} onchange="${pre}"> ${esc(itShort(x.i))}</label>`).join('')}${outTxt}</div>`}
/* Viršutinė varnelė: pažymi arba nuima visas rodomas; kai pažymėta dalis, rodoma brūkšneliu */
const allCk=(L,has,fn)=>{const n=L.filter(has).length;return `<input type="checkbox" title="Pažymėti visus / nuimti" ${L.length&&n==L.length?'checked':''} ${n&&n<L.length?'data-ind="1"':''} ${L.length?'':'disabled'} onchange="${fn}">`};
const readSti=()=>[...document.querySelectorAll('#dlg [data-sti]')].filter(e=>e.checked).map(e=>+e.dataset.sti);
/* Etapas atliktas: atidavimo etape pažymimi atiduoti darbai; jei liko negamintų, darbas laukia grįžtant iš klinikos */
function finishStage(o,d){const st=o.stage,fin=st==STG.DEL;let left=[];
 if(fin){stageItems(o).forEach(x=>{x.i.out=d});left=actItems(o).filter(x=>catOf(x.i.name)!='tray');if(!left.length||!actAll(o).some(x=>catOf(x.i.name)=='plate'))actAll(o).filter(x=>catOf(x.i.name)=='tray').forEach(x=>{x.i.out=d});if(!left.length)o.items.forEach(i=>{if(!i.base&&!i.out&&String(i.name).trim())i.out=d})}
 o.hist=o.hist||[];o.hist.push({s:st,d,...(o.due?{due:o.due}:{})});o.stage='';o.stSel=null;delete o.appt;o.dueTime='';o.due='';
 if(fin&&!left.length){applySt(o,'Baigta');o.doneAt=d}else applySt(o,'Pas kliniką');return left}
const labSt=s=>s=='Gauta'||s=='Gamyboje';
function stageOptions(o,cur){
 const cats=new Set(o.items.filter(i=>!i.base&&!i.out&&String(i.name).trim()).map(i=>catOf(i.name)));
 if(!cats.size)cats.add('other');
 const out=[],add=a=>a.forEach(x=>{if(!out.includes(x))out.push(x)});
 /* Kiekvienai darbų rūšiai paskutinis jai svarbus etapas (pvz. cirkonio atidavimas plokštelių eigos nekeičia) */
 const H=(o.hist||[]).map(h=>h.s),curOf=c=>{const R=RULES[c]||{};for(let k=H.length-1;k>=0;k--)if(H[k]!=STG.DEL&&R[H[k]])return H[k];return ''};
 if(!H.length&&cats.has('tray'))add(RULES.tray['']);else cats.forEach(c=>add((RULES[c]||{})[curOf(c)]||[]));
 if(!out.length)add(cur==STG.KOR?[STG.DEL,STG.KOR]:[STG.DEL]);
 return out;
}
const histHtml=o=>(o.hist||[]).length?`<p class="note" style="margin:8px 0 0">Atlikti etapai: ${o.hist.map(h=>esc(h.s)+' ('+h.d+')').join(' → ')}</p>`:'';

/* ---- Užsakymai (tik neišrašyti sąskaitoje) ---- */
let otf='',ocf='',opf='';
let osel=new Set(),ocard='';
/* Apmokėjimo filtras: per sąskaitą / grynieji / nepasirinkta (tik klientams, kuriems apmokėjimas renkamas) */
const anyPay=()=>db.clients.some(c=>c.payChoice);
const payF=(o,f)=>!f||(payOpt(o.clientId)&&(f=='none'?!PAYT[o.pay]:o.pay==f));
const PAYF=[['inv','Per sąskaitą (kompensuojami)'],['cash','Grynieji'],['none','Apmokėjimas nepasirinktas']];
function vOrders(){
 osel=new Set([...osel].filter(id=>db.orders.some(o=>o.id==id&&!o.invoiceId)));
 const A=db.orders.filter(o=>!o.invoiceId&&(!otf||o.techId==otf)&&(!ocf||o.clientId==ocf)&&payF(o,opf));
 const ck=(k,n,l)=>`<div class="clk ${ocard==k?'on':''}" onclick="ocard=ocard=='${k}'?'':'${k}';render()"><b>${n}</b><span>${l}</span></div>`;
 const AC=autoDone();
 return `<div class="cards">${ck('lab',A.filter(o=>labSt(o.status)).length,'Gaminama laboratorijoje')}${ck('late',A.filter(late).length,'Vėluoja'+(n=>n?' (iš jų '+n+' – patvirtinti, ar atiduota)':'')(A.filter(o=>late(o)&&needConf(o)).length))}${ck('cl',A.filter(o=>o.status=='Pas kliniką').length,'Pas kliniką, laukiama grįžtant')}${ck('today',A.filter(o=>labSt(o.status)&&o.due==today()).length,'Šiandien atiduoti')}${ck('done',A.filter(o=>done(o.status)).length,'Atlikta, be sąskaitos')}</div>
 ${AC.length?`<details class="lateb" open><summary>Patvirtinkite: programa pati pažymėjo atiduotais (${AC.length})</summary><p class="note" style="margin:0 0 6px">Ankstesnė programos versija pasibaigus terminui pati užbaigdavo ir atidavimo etapą. Patikrinkite, ar šie darbai tikrai atiduoti, kad nebaigti darbai nepatektų į ataskaitas klinikoms ir į plokštelių skaičių.</p><div class="wrap"><table><tr><th>Nr.</th><th>Klientas</th><th>Pacientas</th><th>Darbai</th><th>Pažymėta</th><th></th></tr>${AC.map(o=>`<tr><td class="nw">${esc(o.num)}</td><td class="w">${cnoH(o)}</td><td class="w">${esc(o.patient)}</td><td class="tx">${worksH(o)}</td><td class="nw">${esc(lastH(o).d||'')}</td><td class="r nw"><button onclick="autoOk('${o.id}')">✓ Taip, atiduota</button> <button class="g" onclick="autoUndo('${o.id}')">Dar neatiduota</button></td></tr>`).join('')}</table></div></details>`:''}
 ${ocard?`<p class="note">Rodoma tik: <b>${{lab:'gaminama laboratorijoje',late:'vėluojantys',cl:'pas kliniką',today:'šiandien atiduoti',done:'atlikti, be sąskaitos'}[ocard]}</b>. Spauskite kortelę dar kartą, kad matytumėte visus.</p>`:''}
 <div class="bar"><input placeholder="Paieška: klientas, pacientas, technikas, nr." value="${esc(q)}" oninput="q=this.value;$('#tbl').innerHTML=tbl()">
 <select onchange="otf=this.value;render()"><option value="">Visi technikai</option>${db.techs.map(t=>`<option value="${t.id}" ${t.id==otf?'selected':''}>${esc(t.name)}</option>`).join('')}</select>
 <select onchange="ocf=this.value;render()"><option value="">Visi klientai</option>${db.clients.map(c=>`<option value="${c.id}" ${c.id==ocf?'selected':''}>${esc(c.name)}</option>`).join('')}</select>
 <select onchange="fs=this.value;render()"><option value="">Visos būsenos</option>${ST.map(s=>`<option ${s==fs?'selected':''}>${s}</option>`).join('')}</select>
 ${anyPay()?`<select onchange="opf=this.value;render()" title="Klinikoms, kurioms renkamas apmokėjimo būdas (pvz. Imagyta, Egisima)"><option value="">Visi apmokėjimai</option>${PAYF.map(([k,l])=>`<option value="${k}" ${opf==k?'selected':''}>${l}</option>`).join('')}</select>`:''}
 ${otf||ocf||fs||q||ocard||opf?`<button class="g" onclick="otf='';ocf='';fs='';q='';ocard='';opf='';render()">Rodyti viską</button>`:''}
 <span class="sp"></span>${osel.size&&anyPay()?`<button class="g" onclick="setPaySel('inv')" title="Pažymėtiems užsakymams nustatyti apmokėjimą per sąskaitą (kompensuojami)">Pažymėtiems: per sąskaitą</button><button class="g" onclick="setPaySel('cash')" title="Pažymėtiems užsakymams nustatyti apmokėjimą grynaisiais">Pažymėtiems: grynieji</button>`:''}<button class="d" ${osel.size?'':'disabled'} onclick="delSel()">Ištrinti pažymėtus${osel.size?' ('+osel.size+')':''}</button><button class="g" onclick="csv()">Eksportuoti CSV</button><button onclick="editOrder()">Naujas užsakymas</button></div>
 <div class="wrap big" id="tbl">${tbl()}</div>`;
}
/* Pažymėtiems užsakymams nustatomas apmokėjimo būdas (galima atšaukti) */
function setPaySel(k){const L=db.orders.filter(o=>osel.has(o.id)&&!o.invoiceId),ok=L.filter(o=>payOpt(o.clientId)),skip=L.length-ok.length;
 if(!ok.length)return alert('Pažymėtų užsakymų klinikoms apmokėjimo būdas nerenkamas (tai įjungiama skiltyje „Klientai“).');
 const prev=ok.map(o=>[o.id,o.pay]);ok.forEach(o=>o.pay=k);osel.clear();save();render();
 toast(`${ok.length} užsakym. pažymėta: ${k=='cash'?'grynieji':'per sąskaitą'}.${skip?' Praleista kitų klinikų: '+skip+'.':''}`,()=>{prev.forEach(([id,p])=>{const o=db.orders.find(x=>x.id==id);if(o)o.pay=p});save();render()})}
function stCell(o){const l=(o.hist||[]).slice(-1)[0];
 if(o.status=='Pas kliniką')return `<b class="nw">Pas kliniką</b><br><small class="mu" title="${l?(l.auto?'Pagal terminą atiduota: ':'Atiduota: ')+esc(l.s)+' ('+l.d+'), ':''}laukiama kito etapo">${l?'atiduota '+esc(l.s)+' '+String(l.d||'').slice(5):'laukiama kito etapo'}</small>`;
 if(done(o.status))return `<b>✓ ${o.status}</b>${o.doneAt?`<br><small class="mu">${o.doneAt}</small>`:''}`;
 return o.stage?`<b class="nw">${esc(o.stage)}</b><br><small class="mu">gaminama${l?' · po '+esc(l.s):''}</small>`:`<span class="red">Etapas nenustatytas</span>`;
}
function actBtn(o){
 if(labSt(o.status))return o.stage?`<button class="g" onclick="stageDone('${o.id}')" title="${o.stage==STG.DEL?'Atidavimą pažymėkite patys: jis automatiškai neužbaigiamas, o praėjus terminui darbas rodomas kaip vėluojantis.':'Nebūtina: praėjus terminui tarpinis etapas pažymimas atiduotu automatiškai. Spauskite, jei atidavėte anksčiau.'}">${o.stage==STG.DEL?'✓ Baigta':'✓ Atiduota'}</button>`:`<button class="g" onclick="editOrder('${o.id}')">Nustatyti etapą</button>`;
 if(o.status=='Pas kliniką')return `<button onclick="pickStage('${o.id}','ret')" title="Darbas grįžo iš klinikos: pasirinkite kitą etapą ir terminą">↩ Grįžo</button>`;
 return `<button class="g" onclick="pickStage('${o.id}','corr')">Korekcija</button>`;
}
let lastNew='';const toTop=()=>{if(tab!='orders')return;const w=$('#tbl');if(w)w.scrollTop=0;window.scrollTo(0,0)};
const payMiss=o=>payOpt(o.clientId)&&!PAYT[o.pay]?'<br><small class="red">apmokėjimas nepasirinktas</small>':'';
/* Užsakymų sąrašas: viršuje paskutiniai įvesti (greitai rasti, ką ką tik įvedėte), žemiau grupės pagal tai, ką reikia daryti:
   gaminama → pas kliniką → atlikta, laukia sąskaitos. Grupėse – pagal terminą (artimiausias viršuje). */
const OGRP=[['Gaminama laboratorijoje',o=>labSt(o.status)],['Pas kliniką, laukiama grįžtant',o=>o.status=='Pas kliniką'],['Atlikta, laukia sąskaitos',o=>done(o.status)]];
const ordRow=o=>`<tr class="${late(o)?'late':''}${o.id==lastNew?' newo':''}"><td><input type="checkbox" data-oid="${o.id}" ${osel.has(o.id)?'checked':''} onchange="otog('${o.id}')"></td><td class="nw">${esc(o.num)}${o.extNo?'<br><small class="mu">'+esc(o.extNo)+'</small>':''}</td><td class="w">${cnoH(o)}${payMiss(o)}</td><td class="w">${esc(o.patient)}</td><td class="w">${tnH(o.techId)}</td><td class="tx"><div class="clamp" title="${esc(worksTxt(o))}">${o.items.filter(i=>!i.base).map(i=>(i.out&&!done(o.status)?'<s class="mu" title="Jau atiduota '+esc(i.out)+'">':'')+esc((i.qty>1?i.qty+'× ':'')+wShort(i.name))+(i.out&&!done(o.status)?'</s>':'')).join(', ')||esc(o.items.map(i=>wShort(i.name)).join(', '))}</div></td><td class="w">${stCell(o)}</td>
 <td class="due nw">${done(o.status)?'—':o.status=='Pas kliniką'?(o.due?'grįžta apie '+o.due:'<span class="mu">grįžimas nežinomas</span>'):o.due?'atiduoti '+o.due+(o.dueTime?' '+esc(o.dueTime):''):'<span class="mu">be termino</span>'}</td><td class="r nw">${eur(total(o))}</td><td class="r act">${actBtn(o)} <button class="g" onclick="editOrder('${o.id}')">Keisti</button></td></tr>`;
const ghRow=(t,n,x)=>`<tr class="gh"><td colspan="10"><b>${t}</b> <span class="mu">(${n})</span>${x?' <small class="mu">'+x+'</small>':''}</td></tr>`;
function tbl(){
 const byDue=(a,b)=>((a.due||'9')>(b.due||'9')?1:(a.due||'9')<(b.due||'9')?-1:0);
 const L=db.orders.filter(o=>!o.invoiceId&&(!ocard||(ocard=='lab'?labSt(o.status):ocard=='late'?late(o):ocard=='cl'?o.status=='Pas kliniką':ocard=='today'?labSt(o.status)&&o.due==today():done(o.status)))&&(!otf||o.techId==otf)&&(!ocf||o.clientId==ocf)&&(!fs||o.status==fs)&&payF(o,opf)&&(!q||(cno(o)+' '+o.patient+' '+o.num+' '+(o.extNo||'')+' '+tn(o.techId)+' '+(o.stage||'')).toLowerCase().includes(q.toLowerCase())));
 if(!L.length)return '<div class="empty">Aktyvių užsakymų nėra. Išrašytų sąskaitų darbai yra skiltyje „Išrašytos ir apmokėjimai“.</div>';
 const flt=otf||ocf||fs||q||ocard||opf,wk=new Date(Date.now()-7*864e5).toISOString();
 let R=flt?[]:L.filter(o=>(o.createdAt||'')>=wk).sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||'')).slice(0,5);
 {const n=L.find(o=>o.id==lastNew);if(n)R=[n,...R.filter(x=>x!==n)].slice(0,5)}
 let h=`<table><tr><th>${allCk(L,o=>osel.has(o.id),'oselAll()')}</th><th>Nr.</th><th>Klientas</th><th>Pacientas</th><th>Technikas</th><th>Darbai</th><th>Būsena</th><th>Terminas</th><th class="r">Suma</th><th></th></tr>`;
 if(R.length)h+=ghRow(flt?'Ką tik įvestas ar pakeistas':'Paskutiniai įvesti',R.length,flt?'jis rodomas ir savo grupėje žemiau':'per 7 dienas; šie užsakymai rodomi ir savo grupėje žemiau')+R.map(ordRow).join('');
 OGRP.forEach(([t,f])=>{const G=L.filter(f).sort(byDue);if(G.length)h+=ghRow(t,G.length)+G.map(ordRow).join('')});
 return h+'</table>'}
/* Darbai, kurių atidavimo etapą programa užbaigė pati (ankstesnėje versijoje), laukia patvirtinimo */
const autoDone=()=>db.orders.filter(o=>!o.invoiceId&&lastH(o).auto&&lastH(o).s==STG.DEL);
function autoOk(id){const o=db.orders.find(x=>x.id==id);if(!o)return;delete lastH(o).auto;save();render();toast(o.num+': patvirtinta, darbas atiduotas.')}
function autoUndo(id){const o=db.orders.find(x=>x.id==id);if(!o)return;
 ask(`${o.num}: darbas grįš į gamybą su atidavimo etapu ir terminu ${lastH(o).d}. Jis bus rodomas kaip vėluojantis, kol pažymėsite „✓ Baigta“. Tęsti?`,()=>{
  const h=o.hist.pop();o.items.forEach(i=>{if(i.out==h.d)delete i.out});o.stage=h.s;o.due=h.d;o.dueTime='';applySt(o,'Gamyboje');save();render();toast(o.num+': grąžinta į gamybą.')},'Grąžinti')}
function otog(id){osel.has(id)?osel.delete(id):osel.add(id);render()}
function oselAll(){const ids=[...document.querySelectorAll('#tbl input[data-oid]')].map(e=>e.dataset.oid);if(ids.length&&ids.every(id=>osel.has(id)))ids.forEach(id=>osel.delete(id));else ids.forEach(id=>osel.add(id));render()}
function delSel(){const L=db.orders.filter(o=>osel.has(o.id)&&!o.invoiceId);if(!L.length)return;
 ask(`Bus ištrinti ${L.length} užsakym${L.length==1?'as':'ai'}:\n${L.slice(0,15).map(o=>o.num+' · '+cno(o)+' · '+o.patient+' · '+eur(total(o))).join('\n')}${L.length>15?'\n… ir dar '+(L.length-15):''}\n\nPrieš ištrinant bus išsaugota atsarginė kopija.\nTęsti?`,
  ()=>{backup();const S=new Set(L.map(o=>o.id));db.orders=db.orders.filter(o=>!S.has(o.id));osel.clear();save();render()},'Ištrinti')}

/* Vienu paspaudimu: etapas atiduotas klinikai (data šiandien). Grįžimo datos klausti nereikia. Galima atšaukti. */
function stageDone(id){lastNew=id;
 const o=db.orders.find(x=>x.id==id),prev=JSON.stringify(o),st=o.stage,fin=st==STG.DEL,gave=stItemsTxt(o);
 const left=finishStage(o,today());
 save();render();toTop();
 toast(fin&&!left.length?`${o.num}: darbas baigtas ir atiduotas.`:fin?`${o.num}: atiduota ${gave}. Liko: ${left.map(x=>itShort(x.i)).join(', ')}. Kai darbas grįš, spauskite „↩ Grįžo“.`:`${o.num}: „${st}“ atiduota klinikai. Kai darbas grįš, spauskite „↩ Grįžo“.`,()=>{const i=db.orders.findIndex(x=>x.id==id);if(i>=0)db.orders[i]=JSON.parse(prev);save();render()});
}
function toast(msg,undo){let t=document.getElementById('toast');if(t)t.remove();t=document.createElement('div');t.id='toast';
 t.style.cssText='position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:var(--tx);color:var(--bg);padding:10px 14px;border-radius:8px;display:flex;gap:12px;align-items:center;z-index:50;max-width:92vw;width:max-content;min-width:min(340px,92vw);box-sizing:border-box;box-shadow:0 4px 16px #0004';
 t.innerHTML=`<span>${esc(msg)}</span>${undo?'<button class="g" style="color:inherit;border-color:currentColor">Atšaukti</button>':''}`;document.body.appendChild(t);
 if(undo)t.querySelector('button').onclick=()=>{t.remove();undo()};setTimeout(()=>{if(t.isConnected)t.remove()},9000)}
function pickStage(id,mode){
 const o=db.orders.find(x=>x.id==id),d=$('#dlg');
 const sug=mode=='corr'?[STG.KOR]:stageOptions(o,lastStage(o)).filter(x=>STAGES.includes(x));
 let sv=sug[0]||STG.DEL;window.psel=null;let tid=o.techId,dv=dstr(new Date(Date.now()+3*864e5)),ot='',pt='';
 const grab=()=>{const a=$('#p_t'),b=$('#p_d'),c=$('#p_o'),e=$('#p_s');if(a)tid=a.value;if(b)dv=b.value;if(c)ot=c.value;if(e)sv=e.value;const f=$('#p_tm');if(f)pt=f.value};
 const draw=()=>{
  d.innerHTML=`<h3>${mode=='corr'?'Darbas grįžo korekcijai':'Darbas grįžo į laboratoriją'}: ${esc(o.num)}</h3>
  <p class="note" style="margin-top:-6px">${esc(cno(o))}, ${esc(o.patient)}. Pasirinkite kitą etapą ir jo terminą.</p>
  <div class="g2"><label>Etapas<select id="p_s">${STAGES.map(x=>`<option ${x==sv?'selected':''}>${esc(x)}</option>`).join('')}<option value="__o" ${sv=='__o'?'selected':''}>Kitas…</option></select></label>
  <label>Technikas<select id="p_t">${tList().map(t=>`<option value="${t.id}" ${t.id==tid?'selected':''}>${esc(t.name)}</option>`).join('')}</select></label>
  ${apptHtml(o.clientId,dv,pt,'p_d','p_tm')}</div>
  ${sv=='__o'?`<label>Etapo pavadinimas<input id="p_o" value="${esc(ot)}" placeholder="Įrašykite etapą"></label>`:''}
  ${stItemsHtml({...o,stage:sv=='__o'?ot:sv,stSel:psel},sv=='__o'?ot:sv,'psel=readSti()')}
  ${histHtml(o)}
  <div class="bt"><button class="g" onclick="$('#dlg').close()">Atšaukti</button><button id="ok">Išsaugoti</button></div>`;
  $('#p_s').onchange=()=>{grab();psel=null;draw()};$('#p_t').onchange=()=>{grab();draw()};apptWire(d,o.clientId,'p_d');$('#p_d').addEventListener('change',grab);
  $('#ok').onclick=()=>{grab();const st=sv=='__o'?ot.trim():sv;if(!st)return alert('Pasirinkite arba įrašykite etapą.');if(!dv)return alert('Pasirinkite etapo terminą.');{const m=cl(o.clientId).dueMode;if((m=='ampm'||m=='hour')&&!pt)return alert(m=='ampm'?'Pasirinkite: ryte ar po pietų.':'Įrašykite valandą.')}
   lastNew=o.id;o.stage=st;o.stSel=psel&&psel.length?psel:null;o.techId=tid;applyDue(o,dv,pt);applySt(o,'Gamyboje');save();d.close();render();toTop()};
 };
 d.onclose=null;draw();d.showModal();
}

/* Klinikos užsakymo nr. laukelis: pradžia (pvz. KUR/26-) pagal nutylėjimą įrašyta, bet redaguojama. ep – ranka pakeista pradžia arba null */
function extSplit(o,ep){const def=brPfx(o.clientId,o.br,o.date),x=String(o.extNo||'');if(ep!=null)return [def,ep,x.startsWith(ep)?x.slice(ep.length):x];
 if(!x||x.startsWith(def))return [def,def,x.slice(def.length)];if(o.br)return [def,'',x];const m=x.match(/^(.*\D)(\d+)$/);return m?[def,m[1],m[2]]:[def,'',x]}
function extField(o,ep){const [def,p,n]=extSplit(o,ep),two=!o.br;
 return `<label for="f_extn">Klinikos užsakymo nr.${two?' *':''}<span class="extw">${two?`<input id="f_extp" class="extp" data-def="${esc(def)}" autocomplete="off" autocapitalize="characters" title="Numerio pradžia. Jei darbas su kitokiu kodu – pakeiskite" value="${esc(p)}">`:''}<input id="f_extn" ${two?'inputmode="numeric"':''} autocomplete="off" placeholder="${two?'numeris':'numeris (jei yra)'}" value="${esc(n)}"></span></label>`}
/* Grąžina ranka pakeistą pradžią (null – numatyta) ir įrašo o.extNo. Jei visas numeris su kodu įrašytas į antrą laukelį – imamas toks */
function extRead(o,d){const x=$('#f_extn'),e=$('#f_extp');if(!x){if(!cl(o.clientId).extPfx)o.extNo='';return null}
 const v=x.value.trim(),ep=e&&e.value.trim()!=e.dataset.def?e.value.trim():null,p=o.br?'':ep!=null?ep:brPfx(o.clientId,o.br,d);
 o.extNo=v?(/[\/\\]/.test(v)?v:p+v):'';return o.br?null:ep}
function editOrder(id){
 if(!db.clients.length)return alert('Pirmiausia pridėkite klientą skiltyje „Klientai“.');
 if(!db.techs.length)return alert('Pirmiausia pridėkite dantų techniką skiltyje „Gamyba ir kalendorius“.');
 const o=id?JSON.parse(JSON.stringify(db.orders.find(x=>x.id==id))):{id:uid(),num:'',clientId:db.clients[0].id,techId:(myTechs()||[])[0]||'',patient:'',date:today(),due:'',status:ST[0],stage:'',hist:[],implantId:'',items:[{name:'',qty:1,price:0}],notes:'',paid:false,isNew:true};
 o.hist=o.hist||[];o.stage=o.stage||'';
 const d=$('#dlg');let extP=null,oth=false,touched=false;
 const sync=()=>{o.clientId=$('#f_c').value;{const b=$('#f_br');o.br=b?b.dataset.v:''}{const dd=$('#f_d');extP=extRead(o,dd?dd.value:o.date)}{const x=$('#f_sub');o.subK=x?x.value:''}{const x=$('#f_pay');o.pay=x?x.value:''}o.techId=$('#f_t').value;o.num=$('#f_no').value;o.patient=$('#f_p').value;o.date=$('#f_d').value;o.status=$('#f_s').value;o.notes=$('#f_n').value;
  const fu=$('#f_u');if(fu){if(labSt(o.status)){const ft=$('#f_ut');applyDue(o,fu.value,ft?ft.value:o.dueTime)}else{o.due=fu.value;delete o.appt;o.dueTime=''}}
  const dn=$('#f_dn');if(dn)o.doneAt=dn.value;if(done(o.status)){o.doneAt=o.doneAt||today()}else delete o.doneAt;
  const ss=$('#f_st');if(ss){if(ss.value=='__o'){oth=true;const so=$('#f_so');o.stage=so?so.value:o.stage}else{oth=false;o.stage=ss.value}}
  const im=$('#f_im');if(im)o.implantId=im.value;
  const ob=o.items.find(i=>i.base);o.items=[...d.querySelectorAll('.it')].map(r=>({name:r.querySelector('.n').value,qty:+r.querySelector('.q').value||1,price:+r.querySelector('.p').value||0,...(r.dataset.base?{base:true}:{}),...(r.dataset.out?{out:r.dataset.out}:{})}));
  {const nb=o.items.find(i=>i.base);if(nb&&ob&&(ob.man||nb.qty!=ob.qty))nb.man=1}};
 const fixBase=()=>{
  const ob=o.items.find(i=>i.base);o.items=o.items.filter(i=>!i.base);
  const sy=db.implants.find(x=>x.id==o.implantId);
  const n=o.items.filter(i=>/implant/i.test(i.name)).reduce((s,i)=>s+i.qty*(/all on 4|4 implant/i.test(i.name)?4:1),0);
  /* Ti bazių kiekį galima pakeisti ranka (pvz. 3 narių tiltas ant 2 implantų) */
  if(sy&&n)o.items.push({name:'Ti bazė: '+sy.name,qty:ob&&ob.man?ob.qty:n,price:sy.price,base:true,...(ob&&ob.man?{man:1}:{})});
 };
 const stgBox=()=>{
  const lab=labSt(o.status),opts=STAGES,sug=lab?stageOptions(o,lastStage(o)).filter(x=>STAGES.includes(x)):[];
  if(lab&&!oth&&(!o.stage||(o.isNew&&(!touched||!opts.includes(o.stage)))))o.stage=sug[0]||STG.DEL;
  const isOth=lab&&(oth||(o.stage&&!opts.includes(o.stage)));
  return lab?`<div class="pk"><b>${o.hist.length?'Kitas etapas':'Pirmas etapas'} ir terminas</b>
   <div class="g2" style="margin-top:8px"><label>Etapas<select id="f_st">${opts.map(x=>`<option ${!isOth&&x==o.stage?'selected':''}>${esc(x)}</option>`).join('')}<option value="__o" ${isOth?'selected':''}>Kitas…</option></select></label>${isOth?`<label>Etapo pavadinimas<input id="f_so" value="${esc(o.stage)}"></label>`:'<span></span>'}${apptHtml(o.clientId,apptOf(o),o.dueTime,'f_u','f_ut')}</div>
   ${stItemsHtml(o,o.stage,'eosel()')}
   ${histHtml(o)}</div>`
   :o.status=='Pas kliniką'?`<div class="pk"><label>Numatomas grįžimas iš klinikos<input id="f_u" type="date" value="${o.due}"></label>${histHtml(o)}</div>`
   :`<div class="pk">${histHtml(o)||'<span class="note">Darbas užbaigtas.</span>'}</div>`;
 };
 const impBox=()=>o.items.some(i=>!i.base&&/implant/i.test(i.name))?`<label style="margin-top:10px">Implantų sistema (pridedama Ti bazės kaina)<select id="f_im"><option value="">Nepasirinkta</option>${db.implants.map(x=>`<option value="${x.id}" ${x.id==o.implantId?'selected':''}>${esc(x.name)}, +${eur(x.price)}</option>`).join('')}</select></label>`:'';
 const bindDeps=()=>{
  const st=$('#f_st');if(st)st.onchange=()=>{touched=true;sync();o.stSel=null;drawDeps()};
  window.eosel=()=>{o.stSel=readSti()};
  const fu=$('#f_u');if(fu)fu.onchange=()=>{sync();drawDeps()};
  const fi=$('#f_im');if(fi)fi.onchange=()=>{sync();fixBase();draw()};
 };
 const drawDeps=()=>{$('#impbox').innerHTML=impBox();$('#stgbox').innerHTML=stgBox();bindDeps()};
 const draw=()=>{
  d.innerHTML=`<h3>${id?'Užsakymas '+esc(o.num):'Naujas užsakymas'}</h3>
  <div class="g2"><label>Klientas<select id="f_c">${db.clients.map(c=>`<option value="${c.id}" ${c.id==o.clientId?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>${brsOf(o.clientId).length?`<div class="fbr"><small class="mu">Padalinys</small><span class="chips" id="f_br" data-v="${esc(o.br||'')}">${brsOf(o.clientId).map((b,i)=>`<button type="button" class="chip ${(i?b:'')==(o.br||'')?'on':''}" data-b="${esc(i?b:'')}">${esc(b)}</button>`).join('')}</span></div>`:''}${subsOf(o.clientId).length?`<label>Kam (atskiros sąskaitos)<select id="f_sub"><option value="">Pasirinkite…</option>${subsOf(o.clientId).map(s=>`<option value="${esc(s.k)}" ${s.k==o.subK?'selected':''}>${esc(s.name)} (${esc(s.k)})</option>`).join('')}</select></label>`:''}${payOpt(o.clientId)?`<label>Apmokėjimas<select id="f_pay"><option value="">Pasirinkite…</option>${payOptsHtml(o.clientId,o.pay)}</select></label>`:''}
  <label>Pacientas<input id="f_p" value="${esc(o.patient)}"></label>
  ${cl(o.clientId).extPfx?extField(o,extP):''}
  <label>Mūsų užsakymo nr.<input id="f_no" placeholder="Automatinis" value="${esc(o.num)}"></label>
  <label>Dantų technikas<select id="f_t">${o.techId?'':'<option value="">Pasirinkite…</option>'}${tList().map(t=>`<option value="${t.id}" ${t.id==o.techId?'selected':''}>${esc(t.name)}</option>`).join('')}</select></label>
  <label>Gavimo data<input id="f_d" type="date" value="${o.date}"></label>
  <label>Būsena<select id="f_s">${ST.map(s=>`<option ${s==o.status?'selected':''}>${s}</option>`).join('')}</select></label>
  ${done(o.status)?`<label>Atlikimo data<input id="f_dn" type="date" value="${o.doneAt||''}"></label>`:''}</div>
  <p style="margin:10px 0 6px;color:var(--mu);font-size:13px">Darbai: spauskite paslaugą, kad ji būtų pridėta (dar kartą spaudus kiekis padidėja)</p>${pickerHtml()}
  <datalist id="pl">${db.prices.map(p=>`<option value="${esc(p.name)}">${pLabel(p)}</option>`).join('')}</datalist>
  <div class="ith"><span>Darbas (rašykite pirmas raides arba pasirinkite iš sąrašo)</span><span>Kiekis</span><span>Kaina už vnt.</span><span class="r">Suma</span><span></span></div>
  ${o.items.map((it,i)=>`<div class="it" ${it.base?'data-base="1"':''} ${it.out?`data-out="${esc(it.out)}"`:''}><div class="nc"><input class="n" list="pl" autocomplete="off" placeholder="Darbo pavadinimas" value="${esc(it.name)}">${it.out?`<span class="jaw"><button type="button" class="chip on" onclick="togOut(${i})" title="Spauskite, jei šis darbas dar neatiduotas">✓ Atiduota ${esc(it.out)}</button></span>`:''}${!it.base&&jawable(it.name)?`<span class="jaw" title="Žandikaulis">${JAWS.map(j=>`<button type="button" class="chip ${jawOf(it.name)==j?'on':''}" onclick="setJaw(${i},'${j}')">${j}</button>`).join('')}</span>`:''}${!it.base&&implantable(it.name)?`<span class="jaw"><button type="button" class="chip ${isImp(it.name)?'on':''}" onclick="setImp(${i})" title="Vainikėlio kaina nesikeičia, pridedama pasirinktos implantų sistemos Ti bazė">Ant implanto</button></span>`:''}</div><label><small>Kiekis</small><span class="qs"><button type="button" class="g" onclick="qStep(${i},-1)" aria-label="Mažiau">−</button><input class="q" type="number" inputmode="numeric" min="1" step="1" value="${it.qty}" onfocus="const e=this;setTimeout(()=>e.select(),0)"><button type="button" class="g" onclick="qStep(${i},1)" aria-label="Daugiau">+</button></span></label><label><small>Kaina, €</small><input class="p" type="number" inputmode="decimal" step="0.01" value="${it.price}"></label><span class="ls">${eur(it.qty*it.price)}</span><button class="g" onclick="rmItem(${i})">×</button></div>`).join('')}
  <button class="g" onclick="addItem()">Pridėti darbą</button>
  <div id="impbox">${impBox()}</div>
  <div id="stgbox" style="margin-top:12px">${stgBox()}</div>
  <label style="margin-top:10px">Pastabos (spalva, medžiaga, nurodymai)<textarea id="f_n" rows="2">${esc(o.notes)}</textarea></label>
  <p style="text-align:right;font-weight:650">Iš viso: <span id="f_tot">${eur(total(o))}</span></p>
  <div class="bt">${id?'<button class="d" id="del">Ištrinti</button><span style="flex:1"></span>':''}<button class="g" onclick="$('#dlg').close()">Atšaukti</button><button id="ok">Išsaugoti</button></div>`;
  const live=()=>{let t=0;d.querySelectorAll('.it').forEach(r=>{const a=(+r.querySelector('.q').value||0)*(+r.querySelector('.p').value||0);t+=a;r.querySelector('.ls').textContent=eur(a)});$('#f_tot').textContent=eur(t)};
  d.querySelectorAll('.q,.p').forEach(e=>{e.oninput=live;e.onchange=()=>sync()});
  d.querySelectorAll('.n').forEach(e=>e.onchange=()=>{const r=e.closest('.it'),nm=e.value.trim().replace(JAW_RE,''),pr=db.prices.find(x=>x.name==nm)||db.prices.find(x=>x.name==nm.replace(IMP_RE,''));if(pr&&!r.dataset.base)r.querySelector('.p').value=pr.price;sync();live();const st=d.scrollTop;draw();d.scrollTop=st});
  $('#f_t').onchange=()=>{sync();drawDeps()};$('#f_c').onchange=()=>{sync();draw()};d.querySelectorAll('#f_br .chip').forEach(b=>b.onclick=()=>{$('#f_br').dataset.v=b.dataset.b;sync();const st=d.scrollTop;draw();d.scrollTop=st});
  $('#f_s').onchange=()=>{sync();draw()};{const fd=$('#f_d');if(fd&&$('#f_extn'))fd.addEventListener('change',()=>{sync();const st=d.scrollTop;draw();d.scrollTop=st})}
  bindDeps();
  $('#ok').onclick=()=>{sync();o.items=o.items.filter(i=>String(i.name).trim());
   if(!o.items.length)return alert('Įrašykite bent vieną darbą.');if(o.items.some(i=>!i.base&&/implant/i.test(i.name))&&!db.implants.some(x=>x.id==o.implantId))return alert('Pasirinkite implantų sistemą.');
   if(!o.techId)return alert('Pasirinkite dantų techniką.');
   if(!o.date)o.date=today();
   if(labSt(o.status)){o.stage=String(o.stage||'').trim();if(!o.stage)return alert('Pasirinkite arba įrašykite etapą.');if(!o.due)return alert(hasRule(cl(o.clientId))?'Nurodykite paciento vizito datą – pagal ją apskaičiuojamas etapo terminas.':'Nurodykite etapo terminą (datą).');const m=cl(o.clientId).dueMode;if(o.due&&(m=='ampm'||m=='hour')&&!o.dueTime)return alert(m=='ampm'?'Pasirinkite: ryte ar po pietų.':'Įrašykite valandą.')}else o.stage='';
   if(subsOf(o.clientId).length&&!subsOf(o.clientId).some(s=>s.k==o.subK))return alert('Pasirinkite, kam skirtas užsakymas: '+subsOf(o.clientId).map(s=>s.name).join(' ar ')+'.');if(!subsOf(o.clientId).length)o.subK='';if(payOpt(o.clientId)&&!PAYT[o.pay])return alert('Pasirinkite apmokėjimą: '+payLbl(o.clientId,'inv')+' ar '+payLbl(o.clientId,'cash')+'.');if(!payOpt(o.clientId))o.pay='';
   if(!brsOf(o.clientId).length)o.br='';if(cl(o.clientId).extPfx){if(!o.extNo&&!o.br)return alert('Įveskite klinikos užsakymo numerį ('+extPfxOf(o.clientId,o.date)+'…). Jo reikia, kad mėnesio pabaigoje darbus būtų galima sutikrinti su klinikos sąrašu.');const dup=o.extNo&&db.orders.find(x=>x.id!=o.id&&x.clientId==o.clientId&&(x.br||'')==(o.br||'')&&extNorm(x.extNo)==extNorm(o.extNo));if(dup)return alert('Klinikos užsakymo nr. '+o.extNo+' jau įvestas užsakyme '+dup.num+' ('+dup.patient+').')}
   o.num=o.num.trim()||genNum(o.clientId,o.techId,o.subK);
   {const dn=db.orders.find(x=>x.id!=o.id&&x.clientId==o.clientId&&String(x.num).trim().toUpperCase()==String(o.num).trim().toUpperCase());if(dn)return alert('Numeris '+o.num+' šiai klinikai jau naudojamas (pacientas '+dn.patient+'). Kitų klinikų numeriai gali sutapti.')}
   const wasNew=!!o.isNew;if(o.isNew){delete o.isNew;o.createdAt=new Date().toISOString();db.orders.push(o)}else db.orders[db.orders.findIndex(x=>x.id==o.id)]=o;
   lastNew=o.id;if(wasNew&&typeof ocard!='undefined'&&tab=='orders'){ocard='';otf='';fs='';q='';opf='';ocf=o.clientId}save();d.close();render();toTop();if(wasNew){toast('Įvestas užsakymas '+o.num+'. Rodomas '+cn(o.clientId)+' sąrašas, naujas užsakymas viršuje.');const w=$('#tbl');if(w)w.scrollTop=0;window.scrollTo(0,0)}};
  if(id)$('#del').onclick=()=>{ask('Ištrinti užsakymą '+o.num+' ('+cn(o.clientId)+(o.patient?', '+o.patient.trim():'')+')?',()=>{db.orders=db.orders.filter(x=>x.id!=o.id);save();d.close();render()})};
 };
 window.qpick=pid=>{const p=db.prices.find(x=>x.id==pid);if(!p)return;sync();const st=d.scrollTop;const ex=o.items.find(i=>!i.base&&i.name==p.name&&i.price==p.price);
  if(ex)ex.qty++;else{const e=o.items.find(i=>!i.base&&!String(i.name).trim());if(e){e.name=p.name;e.price=p.price;e.qty=1}else o.items.push({name:p.name,qty:1,price:p.price})}fixBase();draw();d.scrollTop=st};
 window.setJaw=(idx,j)=>{sync();const it=o.items[idx];if(!it)return;const prev=jawOf(it.name);it.name=it.name.replace(JAW_RE,'').trim()+', '+j;if(j=='VŽ + AŽ')it.qty=2;else if(prev=='VŽ + AŽ')it.qty=1;fixBase();const st=d.scrollTop;draw();d.scrollTop=st};
 window.setImp=idx=>{sync();const it=o.items[idx];if(!it)return;it.name=isImp(it.name)?it.name.replace(IMP_RE,''):it.name.trim()+' ant implanto';fixBase();const st=d.scrollTop;draw();d.scrollTop=st};
 window.qStep=(i,k)=>{sync();const it=o.items[i];if(!it)return;it.qty=Math.max(1,(+it.qty||1)+k);if(it.base)it.man=1;fixBase();const st=d.scrollTop;draw();d.scrollTop=st};
 window.addItem=()=>{sync();o.items.push({name:'',qty:1,price:0});draw()};
 window.togOut=i=>{sync();const it=o.items[i];if(it)delete it.out;o.stSel=null;const st=d.scrollTop;draw();d.scrollTop=st};
 window.rmItem=i=>{sync();o.stSel=null;const r=o.items.splice(i,1)[0];if(r&&r.base)o.implantId='';else fixBase();draw()};
 d.onclose=null;draw();d.showModal();
}

/* ---- Vitoldo dalis nuo kitų technikų darbų (pvz. MB Imagyta): priskiriama rašant sąskaitą ----
   Cirkonio ir metalo keramikos vainikėlis 10 €, plokštelinis protezas 10 €, termoplastinis 20 € (kai kaina 250 € ir daugiau) arba 10 €, už vienetą */
const vitId=()=>(db.techs.find(t=>/^vitoldas(\s|$)/i.test(String(t.name).trim()))||{}).id||'';
const isThermo=i=>/termoplast|bredent/.test(nz(i.name));
function vfeeU(i){if(i.base)return 0;if(isThermo(i))return +i.price>=250?20:10;const c=catOf(i.name);return c=='zr'||c=='mk'||c=='plate'?10:0}
/* Ar užsakymui taikoma: išrašytam pagal sąskaitos žymą, neišrašytam pagal kliniką */
const vfOn=o=>o.invoiceId?!!(inv(o.invoiceId)||{}).vf:!!cl(o.clientId).vitFee;
function vFee(o){const v=vitId();if(!v||!o.techId||mOf(o.techId)==v||!vfOn(o))return 0;
 return Math.round(o.items.reduce((s,i)=>s+i.qty*Math.min(vfeeU(i),Math.max(0,+i.price||0)),0)*100)/100}
const VF_NOTE='Vitoldo dalis nuo kitų technikų darbų (už vienetą): cirkonio ir metalo keramikos vainikėlis 10 €, plokštelinis protezas 10 € (VŽ + AŽ = 2), termoplastinis protezas 20 €, kai kaina 250 € ir daugiau, pigesnis 10 €.';
function setVF(id,v){const i=inv(id);if(!i)return;
 const go=()=>{i.vf=v;const had=!!i.cashSplit;if(had)delete i.cashSplit;logAct(v?'Įjungta Vitoldo dalis':'Išjungta Vitoldo dalis',`${i.no}${had?', grynųjų paskirstymas panaikintas':''}`);save();openInv(id);toast(`${i.no}: Vitoldo dalis ${v?'įjungta':'išjungta'}.${had?' Grynuosius paskirstykite iš naujo.':''}`)};
 if(i.paid)ask(`Sąskaita „${i.no}“ jau apmokėta. Pasikeis dalių pajamos finansuose${i.cashSplit?', o grynųjų paskirstymą reikės įvesti iš naujo':''}. Tęsti?`,go,'Tęsti');else go()}

/* ---- Technikų suvestinė (darbai ir sumos) ---- */
function techSum(L){
 const m={};L.forEach(o=>{const k=o.techId||'';const t=m[k]||(m[k]={k,n:0,u:0,s:0,L:[]});t.n++;t.u+=units(o);t.s+=total(o);t.L.push(o)});
 return Object.values(m).map(t=>({...t,name:tn(t.k)})).sort((a,b)=>a.name.localeCompare(b.name,'lt'));
}
const mOf=k=>{const t=db.techs.find(x=>x.id==k);return t&&t.masterId&&db.techs.some(x=>x.id==t.masterId)?t.masterId:k};
function techTable(T,L){
 const G={},F={},v=vitId();T.forEach(t=>{const g=mOf(t.k);G[g]=(G[g]||0)+t.s});
 L.forEach(o=>{const f=vFee(o);if(!f)return;const g=mOf(o.techId);F[g]=(F[g]||0)-f;F[v]=(F[v]||0)+f});
 const hasF=Object.values(F).some(x=>Math.abs(x)>0.004);if(hasF&&!(v in G))G[v]=0;
 const ks=Object.keys(G).sort((x,y)=>tn(x).localeCompare(tn(y),'lt'));
 if(!hasF)return `<table><tr><th>Technikas</th><th class="r">Suma</th></tr>${ks.map(g=>`<tr><td>${esc(tn(g))}</td><td class="r">${eur(G[g])}</td></tr>`).join('')}<tr><th>Iš viso</th><th class="r">${eur(sum(L))}</th></tr></table>`;
 const fv=g=>Math.abs(F[g]||0)>0.004?(F[g]>0?'+':'−')+eur(Math.abs(F[g])):'';
 return `<table><tr><th>Technikas</th><th class="r">Darbų suma</th><th class="r">Vitoldo dalis</th><th class="r">Priskiriama</th></tr>${ks.map(g=>`<tr><td>${esc(tn(g))}</td><td class="r">${eur(G[g])}</td><td class="r">${fv(g)}</td><td class="r"><b>${eur(G[g]+(F[g]||0))}</b></td></tr>`).join('')}<tr><th>Iš viso</th><th class="r">${eur(sum(L))}</th><th></th><th class="r">${eur(sum(L))}</th></tr></table><p class="note" style="margin:6px 12px">${VF_NOTE}</p>`}
function techReport(L){
 if(!L.length)return '<div class="empty">Nėra darbų.</div>';
 const T=techSum(L),M={};
 T.filter(t=>mOf(t.k)!=t.k).forEach(t=>(M[mOf(t.k)]=M[mOf(t.k)]||[]).push(t));
 return techTable(T,L)
}
/* Meistro ataskaita: darbuotojams, kuriems mokama pagal plokšteles (pvz. Rima), rodomas tik plokštelių kiekis;
   kitiems (pvz. Klaudijus) – visi darbai ir sumos */
function masterReport(L){
 if(!L.length)return '<div class="empty">Nėra darbų.</div>';
 const T=techSum(L),M={};
 T.filter(t=>mOf(t.k)!=t.k).forEach(t=>(M[mOf(t.k)]=M[mOf(t.k)]||[]).push(t));
 if(!Object.keys(M).length)return '<div class="empty">Darbuotojų darbų nėra.</div>';
 const pc=o=>o.items.filter(isPlate).reduce((a,i)=>a+i.qty,0);
 const byPlate=k=>+((db.techs.find(x=>x.id==k)||{}).payQuota)>0;
 return Object.keys(M).sort((x,y)=>tn(x).localeCompare(tn(y),'lt')).map(g=>`<h4 style="margin:0 0 6px">${esc(tn(g))}: darbuotojų atlikti darbai</h4>`+M[g].sort((x,y)=>x.name.localeCompare(y.name,'lt')).map(t=>{
  if(byPlate(t.k)){const P=t.L.reduce((a,o)=>a+pc(o),0);
   return `<table><tr><th>Užsakymo nr.</th><th>Pacientas</th><th class="r">Plokštelių</th></tr><tr class="grp"><td><b>${esc(t.name)}</b></td><td></td><td class="r"><b>${P}</b></td></tr>${t.L.map(o=>`<tr><td class="nw">${esc(o.num)}</td><td>${esc(o.patient)}</td><td class="r">${pc(o)}</td></tr>`).join('')}<tr><th>Iš viso plokštelių</th><th></th><th class="r">${P}</th></tr></table>`}
  const S=sum(t.L);
  return `<table><tr><th>Užsakymo nr.</th><th>Pacientas</th><th>Atlikti darbai</th><th class="r">Suma</th></tr><tr class="grp"><td class="nw"><b>${esc(t.name)}</b></td><td></td><td></td><td class="r nw"><b>${eur(S)}</b></td></tr>${t.L.map(o=>`<tr><td class="nw">${esc(o.num)}</td><td>${esc(o.patient)}</td><td class="tx">${worksH(o)}</td><td class="r nw">${eur(total(o))}</td></tr>`).join('')}<tr><th>Iš viso: ${t.L.length} užsakym${t.L.length==1?'as':'ai'}</th><th></th><th></th><th class="r">${eur(S)}</th></tr></table>`}).join('<div style="height:14px"></div>')).join('');
}

