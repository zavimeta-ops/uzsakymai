/* ---- Debesis (Firebase): prisijungimas ir sinchronizavimas ----
   Duomenys laikomi Firestore: meta/main (nustatymai, klientai, technikai, kainynas, finansai), orders/*, invoices/*, banktx/*.
   Kiekvienas dokumentas saugo JSON tekstą (lauke j), todėl programos duomenų struktūra nesikeičia.
   Vaidmenys: administratorius (Matas) – visi duomenys; peržiūra (pvz. Žaneta) – viskas, bet nieko nekeičia;
   technikas – kainynas ir klientai (pub/catalog), tik savo užsakymai ir savo suvestinė (summaries/<technikas>).
   Prieigas (users/<el. paštas>), katalogą ir suvestines skelbia administratoriaus programa.
   Be interneto programa dirba kaip anksčiau, o pakeitimai išsiunčiami prisijungus. */
var CL={user:null,mode:'',on:false,first:true,R:{},synced:{},loaded:{},need:[],unsub:[],unsubU:[],pend:0,err:'',later:false,me:null,sum:{}};
const CL_ADMINS=['matas_sukys@yahoo.com'];
const canon=v=>JSON.stringify(Object.keys(v).sort().map(k=>[k,v[k]]));
const sid=k=>encodeURIComponent(String(k)).replace(/\./g,'%2E')||'_';
const mail=e=>String(e||'').trim().toLowerCase();
const oDoc=x=>({j:JSON.stringify(x),techId:x.techId||'',inv:!!x.invoiceId});
const myTechs=()=>CL.mode=='tech'&&CL.me?CL.me.techs||[]:null;
/* Kataloge technikams: klientai (be rekvizitų), kainynas, technikų vardai ir paskutiniai užsakymų numeriai pagal raidę. Atlyginimo sąlygos čia nededamos: kiekvienas technikas jas mato tik savo suvestinėje */
function catalog(){const nx={};db.orders.forEach(o=>{const r=String(o.num).match(/^(.+?)-(\d+)/);if(r)nx[r[1]]=Math.max(nx[r[1]]||0,+r[2])});
 return {clients:db.clients.map(c=>({id:c.id,name:c.name,letter:c.letter,dueMode:c.dueMode||'',dueOff:c.dueOff||0,dueTime:c.dueTime||'',subs:c.subs||[],payChoice:c.payChoice||'',extPfx:c.extPfx||'',brs:c.brs||[]})),
  prices:db.prices,implants:db.implants,techs:db.techs.map(t=>({id:t.id,name:t.name,lim:t.lim,masterId:t.masterId||''})),lab:{name:db.lab.name||''},next:nx}}
/* Techniko suvestinė: plokštelės, norma ir priedas paskutiniams 4 mėnesiams (pagal ataskaitų klinikoms darbų mėnesį) */
function techSummary(t){const o={pay:[]};if(+t.payQuota>0)for(let k=-3;k<=0;k++){const m=mAdd(today().slice(0,7),k),c=payCalc(t,payRows(t.id,m),m);o.pay.push({m,n:c.tot,q:c.q,own:c.n,use:c.use,keep:c.keep,res:c.after,over:c.paidOver,left:c.left,bonus:Math.round(c.bonus*100)/100,base:+t.payBase||0,pct:+t.payPct||0})}
 /* Pinigai technikui (ne plokštelių darbuotojams): išrašyta pagal darbų mėnesį, apmokėta pagal apmokėjimo mėnesį, laukiama apmokėjimo */
 else{const M={inv:{},paidM:{},un:0,unM:{},at:today()},r=rnd;
  db.orders.filter(o=>o.techId==t.id&&o.invoiceId).forEach(o=>{const iv=inv(o.invoiceId);if(!iv)return;const v=total(o),pm=periodOf(iv);
   const I=M.inv[pm]=M.inv[pm]||{t:0,p:0};I.t+=v;if(iv.paid){I.p+=v;const k=String(iv.paidAt||iv.date||'').slice(0,7);if(k)M.paidM[k]=(M.paidM[k]||0)+v}else{M.un+=v;M.unM[pm]=(M.unM[pm]||0)+v}});
  /* Dalininko finansai (Žanetos dalių balansas): tik jam pačiam */
  try{const nm=BAL_P.find(n=>bkWho(n)==t.id);if(nm){const F=[],cm=today().slice(0,7);for(let k=-1;k<=0;k++){const m=mAdd(cm,k);if(m<balStart)continue;const B=balCalc(m),Z=ZAN_BAL[m];
   const g=f=>Z&&Z[f]&&Z[f][nm]!=null?Z[f][nm]:B[f][nm];F.push({m,open:g('open'),sub:g('sub'),inc:g('inc'),exp:g('exp'),mat:g('mat'),vis:g('vis'),pm:B.pm?B.pm[nm]||0:0,bal:g('bal'),isimta:g('isimta'),pct:g('pct'),lik:Z?Math.round((g('bal')-g('pct'))*100)/100:B.lik[nm],zan:!!Z})}
   const un=plannedRows().filter(x=>!x.paid),pl=Math.round(un.reduce((a,x)=>a+(x.sp[nm]||0),0)*100)/100,D=divCalc()[nm];
   const RC=recCalc()[nm],AD=apDue();BKSAL=null;const _I=apInd(),apL=(db.ap||[]).filter(x=>!x.paid&&!x.inst&&!x.noDebt&&(!x.open||apOpenOk(x,_I))).map(x=>{const v=zanFix(bkAlloc(apT(x)))[bkWho(nm)]||0;return v>0.004?[String(x.sup||'').replace(/^(UAB|AB|MB)\s+|,?\s+(UAB|AB)$/g,'').replace(/["„“]/g,'')+(x.open?'':' '+(x.no||'')),x.due||x.date||'',Math.round(v*100)/100]:null}).filter(Boolean);
   let MS=null;try{MS=mmSum()}catch(e){}
   if(F.length)o.fin={mm:MS&&MS.h[nm]?{at:MS.at,h:MS.h[nm]}:null,mmAll:MS&&nm=='Matas'?{at:MS.at,h:MS.h,co:MS.co}:null,ap:AD[nm]||0,apL,at:today(),m:F,plan:pl,planL:un.filter(x=>x.sp[nm]).map(x=>[x.l,x.sp[nm]]),div:D,rec:{bank:RC.bank,cash:RC.cash,n:RC.n,L:db.invoices.filter(i=>!i.paid).map(i=>{const v=Math.round((invSplit(i)[bkWho(nm)]||0)*100)/100;return v>0?[i.rivNo||i.no,i.date||'',v,isCashInv(i)?1:0]:null}).filter(Boolean)}}}}catch(e){}
  Object.values(M.inv).forEach(I=>{I.t=r(I.t);I.p=r(I.p)});Object.keys(M.paidM).forEach(k=>M.paidM[k]=r(M.paidM[k]));Object.keys(M.unM).forEach(k=>M.unM[k]=r(M.unM[k]));M.un=r(M.un);o.money=M}
 return o}
function clDocs(){const o={};
 if(CL.mode=='tech'){const T=myTechs();db.orders.filter(x=>T.includes(x.techId)).forEach(x=>o['orders/'+sid(x.id)]=oDoc(x));return o}
 const m={...db};delete m.orders;delete m.invoices;m.bank={...(db.bank||{})};delete m.bank.tx;
 o['meta/main']={j:JSON.stringify(m)};
 db.orders.forEach(x=>o['orders/'+sid(x.id)]=oDoc(x));
 db.invoices.forEach(x=>o['invoices/'+sid(x.id)]={j:JSON.stringify(x)});
 ((db.bank||{}).tx||[]).forEach(x=>o['banktx/'+sid(x.k)]={j:JSON.stringify(x)});
 /* Ir administratoriui (jo prieigai pagrindinėje programoje tai nieko nekeičia). Meistras programėlėje mato ir savo darbuotojų užsakymus */
 db.techs.forEach(t=>{const e=mail(t.email);if(e)o['users/'+e]={role:'tech',techs:[t.id,...db.techs.filter(x=>x.masterId==t.id&&x.id!=t.id).map(x=>x.id)],name:t.name}});
 String(db.lab.viewers||'').split(/[\s,;]+/).map(mail).filter(e=>e.includes('@')&&!CL_ADMINS.includes(e)).forEach(e=>o['users/'+e]={role:'view',techs:[],name:e});
 o['pub/catalog']={j:JSON.stringify(catalog())};
 if(refLoad())db.techs.filter(t=>mail(t.email)||t.masterId).forEach(t=>o['summaries/'+sid(t.id)]={j:JSON.stringify(techSummary(t))}); /* be laboratorijos duomenų suvestinių neperrašome nuliais */
 return o}
let clT=null;
function clPush(){if(HL)return;if(!CL||!CL.on||CL.mode=='view')return;clearTimeout(clT);clT=setTimeout(clFlush,500)}
/* Kelių įrenginių apsauga: jei dokumentą debesyje kitas įrenginys pakeitė po to, kai šis jį matė paskutinį kartą,
   senesnė kopija nebeperrašo naujesnės – sujungiama laukas po lauko (bazė / šis įrenginys / debesis) */
function m3(b,l,r){const J=x=>JSON.stringify(x),isO=x=>x&&typeof x=='object'&&!Array.isArray(x);
 if(J(l)===J(b))return r;if(J(r)===J(b)||J(l)===J(r))return l;
 if(isO(l)&&isO(r)){const B=isO(b)?b:{},o={};new Set([...Object.keys(B),...Object.keys(l),...Object.keys(r)]).forEach(k=>{const v=m3(B[k],l[k],r[k]);if(v!==undefined)o[k]=v});return o}
 if(Array.isArray(l)&&Array.isArray(r)){const B=Array.isArray(b)?b:[],key=x=>isO(x)?(x.id!=null?'i'+x.id:x.k!=null?'k'+x.k:null):null;
  if([...B,...l,...r].every(x=>key(x)!=null)){const MB=new Map(B.map(x=>[key(x),x])),ML=new Map(l.map(x=>[key(x),x])),MR=new Map(r.map(x=>[key(x),x])),out=[],seen=new Set();
   [...r,...l].forEach(x=>{const k=key(x);if(seen.has(k))return;seen.add(k);const v=m3(MB.get(k),ML.get(k),MR.get(k));if(v!==undefined)out.push(v)});return out}
  const S=new Set(B.map(J)),LS=new Set(l.map(J)),RS=new Set(r.map(J)),del=new Set([...S].filter(s=>!LS.has(s)));
  return [...r.filter(x=>!del.has(J(x))),...l.filter(x=>!S.has(J(x))&&!RS.has(J(x)))]}
 return l}
function docMerge(base,loc,rem,mk){const B=Object.fromEntries(JSON.parse(base)),pj=v=>{try{return JSON.parse(v.j)}catch(e){return {}}};if(typeof loc.j!='string')return m3(B,loc,rem);
 const m=m3(pj(B),pj(loc),pj(rem));return mk?mk(m):{...loc,j:JSON.stringify(m)}}
/* Įrašo dokumentus: nauji – iš karto, jau buvę – per transakciją su patikra (be interneto – įprastai, kad laukimas telefone veiktų) */
function safeWrite(ops,synced,mkFor,onDone,onErr){const plain=[],safe=[];ops.forEach(op=>(navigator.onLine&&FB.runTransaction&&(op[0] in synced)?safe:plain).push(op));
 if(plain.length)for(let i=0;i<plain.length;i+=400){const b=FB.writeBatch(FB.fs);plain.slice(i,i+400).forEach(([p,v,s])=>{const r=FB.doc(FB.fs,...p.split('/'));if(v){b.set(r,v);synced[p]=s}else{b.delete(r);delete synced[p]}});
  onDone(1,0);b.commit().then(()=>onDone(-1,0),e=>onDone(-1,0,e))}
 safe.forEach(([p,v,s])=>{const ref=FB.doc(FB.fs,...p.split('/')),base=synced[p];if(v)synced[p]=s;else delete synced[p];onDone(1,0);
  FB.runTransaction(FB.fs,async tx=>{const c=await tx.get(ref),cv=c.exists()?c.data():null;
   if(!cv)return {skip:1};
   if(canon(cv)===base){if(v)tx.set(ref,v);else tx.delete(ref);return {w:v}}
   if(!v)return {skip:1,keep:cv};
   const m=docMerge(base,v,cv,mkFor(p));tx.set(ref,m);return {w:m,merged:1}})
  .then(r=>{if(r.w)synced[p]=canon(r.w);else if(r.keep)synced[p]=canon(r.keep);onDone(-1,r.merged?1:0)},e=>{if(base!=null)synced[p]=base;onDone(-1,0,e)})})}
function clFlush(){if(!CL.on||!window.FB||CL.mode=='view')return;const D=clDocs(),ops=[];
 if(HL&&!REFOK)return 0;
 Object.entries(D).forEach(([p,v])=>{if(HL&&!p.startsWith('summaries/'))return;const s=canon(v);if(CL.synced[p]!==s)ops.push([p,v,s])});
 if(!HL)Object.keys(CL.synced).forEach(p=>{if(!(p in D)&&!(CL.bad&&CL.bad.has(p))&&!(p.startsWith('summaries/')&&!REFOK))ops.push([p,null])});
 if(!ops.length)return 0;
 safeWrite(ops,CL.synced,p=>p.startsWith('orders/')?oDoc:null,(d,mg,e)=>{CL.pend+=d;if(mg)CL.merged=(CL.merged||0)+mg;
  if(e){clWriteErr(e);if((e.code||'')!='permission-denied')setTimeout(()=>{if(CL.on)clFlush()},15000)}else if(d<0)CL.err='';clStat()});
 return ops.length}
/* Įrašyti nepavyko (pvz. nėra teisių): grąžinami debesies duomenys, kad ekranas atitiktų tikrovę */
function clWriteErr(e){const c=(e&&e.code)||'klaida';toast(c=='permission-denied'?'Šio pakeitimo išsaugoti negalima: nėra teisių. Grąžinta paskutinė išsaugota būsena.':'Nepavyko išsaugoti debesyje ('+c+'). Bandysiu vėliau.');
 if(c=='permission-denied'){Object.keys(CL.synced).forEach(p=>{const[col,id]=p.split('/');const v=p=='meta/main'?CL.R.meta:(CL.R[col]||{})[id];if(v)CL.synced[p]=canon(v);else delete CL.synced[p]});clRebuild()}clStat()}
/* Užsakymas priskiriamas sąskaitai tik tada, kai tai pažymėjo administratorius (inv). Technikas pats užsakymo į sąskaitą įtraukti negali */
const pj=(v,col)=>{const x=JSON.parse(v.j);if(col=='orders'){if(v.techId!==undefined)x.techId=v.techId;if(v.inv!==true)delete x.invoiceId;ordClean(x)}return x};
/* Užsakymus rašo ir technikai, todėl laukai, kurie rodomi be apdorojimo (datos, būsena, ID, skaičiai), priimami tik tinkamo pavidalo */
function ordClean(x){const D=/^\d{4}-\d\d-\d\d$/,I=/^[\w-]{1,60}$/,str=(k,re)=>{if(x[k]!=null&&x[k]!==''&&!re.test(String(x[k])))x[k]=''};
 ['date','due','doneAt','appt'].forEach(k=>str(k,D));['techId','clientId','invoiceId'].forEach(k=>str(k,I));['subK','pay'].forEach(k=>str(k,/^[^<>"'`]{0,20}$/));str('dueTime',/^[^<>"'`]{0,40}$/);str('stage',/^[^<>"'`]{0,80}$/);
 if(!ST.includes(x.status))x.status=x.doneAt?'Baigta':'Gauta';
 x.items=(Array.isArray(x.items)?x.items:[]).filter(i=>i&&typeof i=='object');x.items.forEach(i=>{if(typeof i.qty!='number')i.qty=+i.qty||0;if(typeof i.price!='number')i.price=+i.price||0});
 x.hist=(Array.isArray(x.hist)?x.hist:[]).filter(h=>h&&typeof h=='object')}
/* Atmetami užsakymai su netinkamu ID (galėtų būti kenkėjiškas kodas) arba ID, nesutampančiu su dokumento pavadinimu */
const okOrd=(id,v)=>{let ok=false;try{const x=JSON.parse(v.j);ok=typeof x.id=='string'&&x.id.length<=60&&!/['"<>\\`\s]/.test(x.id)&&sid(x.id)==id}catch(e){}
 if(!ok){CL.bad=CL.bad||new Set();if(!CL.bad.has('orders/'+id)){CL.bad.add('orders/'+id);console.warn('Praleistas netinkamas užsakymas',id);setTimeout(()=>toast('Debesyje rastas netinkamas užsakymo įrašas („'+String(id).slice(0,20)+'“). Jis nerodomas ir neištrinamas – praneškite Claude.'),500)}}
 return ok};
function clBuild(){const x=JSON.parse(CL.R.meta.j);x.orders=Object.entries(CL.R.orders).filter(([id,v])=>okOrd(id,v)).map(([id,v])=>pj(v,'orders'));x.invoices=Object.values(CL.R.invoices).map(v=>pj(v));
 x.bank=x.bank||{};x.bank.tx=Object.values(CL.R.banktx).map(v=>pj(v)).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);return x}
function clBuildTech(){const c=CL.R.cat||{clients:[],prices:[],implants:[],techs:[],lab:{name:''},next:{}};
 return {clients:c.clients,prices:c.prices,implants:c.implants,techs:c.techs,lab:{name:c.lab.name,info:''},next:c.next,invoices:[],bank:{tx:[],stmts:[]},fin:{extra:{}},iseq:1,seeded:true,flags:{egisPay:1},
  orders:Object.values(CL.R.orders).map(v=>pj(v,'orders'))}}
/* Debesies duomenys sujungiami į esamus objektus (ne pakeičiami naujais), kad atidarytas langas (apmokėjimas, sąskaita, etapas) keistų tikrus duomenis ir pakeitimas nedingtų */
function adopt(a,b){const isO=x=>x&&typeof x=='object'&&!Array.isArray(x);if(a===b)return b;
 if(Array.isArray(a)&&Array.isArray(b)){const key=x=>isO(x)?(x.id!=null?'i'+x.id:x.k!=null?'k'+x.k:null):null;if(!b.length||!b.every(x=>key(x)!=null))return b;
  const M=new Map();a.forEach(x=>{const k=key(x);if(k!=null)M.set(k,x)});return b.map(x=>{const o=M.get(key(x));return o?adopt(o,x):x})}
 if(isO(a)&&isO(b)){Object.keys(a).forEach(k=>{if(!(k in b))delete a[k]});Object.keys(b).forEach(k=>{a[k]=adopt(a[k],b[k])});return a}
 return b}
/* Technikų (ne šio kompiuterio) ištrinti užsakymai įrašomi į žurnalą ir laikomi šiukšlinėje (100 paskutinių), iš kurios juos galima grąžinti: ☰ Meniu → Nustatymai */
function trashOrd(o){db.trash=db.trash||[];if(db.trash.some(x=>x.o.id==o.id))return;db.trash.push({t:new Date().toISOString(),o});if(db.trash.length>100)db.trash=db.trash.slice(-100);
 logAct('Ištrintas užsakymas (programėlėje ar kitame kompiuteryje)',`${o.num} · ${cno(o)} · ${o.patient} · ${eur(total(o))} · ${tn(o.techId)}`)}
function trashBack(id){const k=(db.trash||[]).findIndex(x=>x.o.id==id);if(k<0)return;const o=db.trash[k].o;
 if(db.orders.some(x=>x.id==id))return alert('Šis užsakymas jau yra sąraše.');ask(`Grąžinti užsakymą ${o.num} (${o.patient}, ${eur(total(o))}) į sąrašą?`,()=>{delete o.invoiceId;db.orders.push(o);db.trash.splice(k,1);logAct('Grąžintas ištrintas užsakymas',`${o.num} · ${o.patient}`);save();$('#dlg').close();render();toast('Užsakymas '+o.num+' grąžintas.')},'Grąžinti')}
function clRebuild(){let n;if(CL.mode=='tech')n=clBuildTech();else if(CL.R.meta)n=clBuild();else return;db=db&&typeof db=='object'?adopt(db,n):n;migrate();seedBank();if(CL.mode=='admin')clLocalSave();if(CL.trashQ&&CL.trashQ.length&&CL.mode=='admin'){const Q=CL.trashQ;CL.trashQ=[];Q.forEach(trashOrd);save()}clRedraw()}
function clLocalSave(){if(HL||WIPED)return;try{localStorage.setItem(K,JSON.stringify(db))}catch(e){}}
/* Nuotolinis pakeitimas: perpiešiama, nebent atidarytas langas (kad neprarastumėte įvedamų duomenų) */
function clRedraw(){if($('#dlg').open||document.getElementById('askd')){CL.later=true;return}CL.later=false;render()}
document.addEventListener('close',e=>{if(e.target&&e.target.id=='dlg'&&CL.later)setTimeout(clRedraw,50)},true);
function clApply(remote){if(!CL.need.every(c=>CL.loaded[c]))return;if(HL)return hlRun();if(CL.on&&CL.mode=='admin'){setTimeout(autoBackupQuiet,1500);if(!CL.imDone){CL.imDone=1;setTimeout(()=>{try{const b=JSON.stringify([db.invoices,db.ap]);apMatch();invMatch();if(JSON.stringify([db.invoices,db.ap])!=b){save();render()}}catch(e){}},2000)}}
 if(CL.first){CL.first=false;if(CL.mode=='admin')return clFirst();CL.on=true;clRebuild();return clStat()}
 if(!remote||!CL.on)return;clRebuild()}
/* Prieigos el. paštai pagal vardus (vieną kartą; vėliau keičiama skiltyje „Gamyba ir kalendorius“ ir Nustatymuose) */
function seedEmails(){db.flags=db.flags||{};if(db.flags.emails)return false;const E={};
 db.techs.forEach(t=>{const n=nz(t.name).split(/\s+/)[0];if(!t.email&&E[n])t.email=E[n]});db.flags.emails=1;return true}
/* Pirmas įkėlimas po prisijungimo (administratorius): tuščias debesis → pasiūloma įkelti; kitaip naudojami debesies duomenys (šio kompiuterio išsaugomi kopijoje) */
function clFirst(){const n=(o)=>`${o.orders.length} užsakymų, ${o.invoices.length} sąskaitų, ${((o.bank||{}).tx||[]).length} banko operacijų`;
 const has=db.orders.length||db.invoices.length||((db.bank||{}).tx||[]).length||db.clients.length;
 if(!CL.R.meta){if(!has){CL.on=true;clFlush();return clStat()}
  return ask(`Debesyje duomenų dar nėra.\n\nĮkelti šio kompiuterio duomenis į debesį?\n${n(db)}, ${db.clients.length} klientų.\n\nPrieš įkeliant bus padaryta atsarginė kopija. Šio kompiuterio duomenys nepasikeis.`,()=>{backup();CL.on=true;seedEmails();const c=clFlush();logAct('Duomenys įkelti į debesį',`${c} dokumentų`);save();toast('Duomenys keliami į debesį. Kai būsena viršuje rodys „Sinchronizuota“, viskas išsaugota.')},'Įkelti į debesį')}
 const C=clBuild(),L=clDocs(),core=p=>/^(meta|orders|invoices|banktx)\//.test(p),nm=v=>{const o=JSON.parse(v.j);delete o.meta;return JSON.stringify(o)},
  same=JSON.stringify(Object.keys(L).filter(core).sort())==JSON.stringify(Object.keys(CL.synced).filter(core).sort())&&Object.entries(L).filter(([p])=>core(p)).every(([p,v])=>p=='meta/main'?nm(v)==nm(CL.R.meta):CL.synced[p]==canon(v));
 const use=()=>{db=clBuild();migrate();seedBank();CL.on=true;setTimeout(autoBackupQuiet,1500);if(seedEmails()||window.SEEDED){window.SEEDED=0;save()}clLocalSave();render();clFlush();clStat()};
 if(!has||same)return use();
 ask(`Debesyje: ${n(C)}.\nŠiame kompiuteryje: ${n(db)}.\n\nBus naudojami DEBESIES duomenys. Šio kompiuterio duomenys prieš tai bus išsaugoti atsarginėje kopijoje, todėl, jei reikės, juos galėsite atkurti: ☰ Meniu → Atkurti iš atsarginės kopijos.`,()=>{backup();use();toast('Naudojami debesies duomenys.')},'Naudoti debesies duomenis')}
/* Vieną kartą perskaičiuoja suvestines ir praneša programėlei */
function hlEnd(ok){try{window.parent.postMessage({t:'tsync',ok},location.origin)}catch(e){}}
function hlRun(){if(CL.hl||CL.mode!='admin'||!CL.R.meta)return;CL.hl=1;try{db=clBuild();migrate();seedBank();CL.on=true;CL.first=false;if(!REFOK)return hlEnd(false);clFlush();
  const w=setInterval(()=>{if(CL.pend)return;clearInterval(w);CL.on=false;hlEnd(!CL.err)},300)}catch(e){console.error(e);hlEnd(false)}}
function colL(c,ref){CL.R[c]=CL.R[c]||{};return FB.onSnapshot(ref,s=>{if(HL&&s.metadata.fromCache)return;let remote=false;
 s.docChanges().forEach(ch=>{const p=c+'/'+ch.doc.id;if(!ch.doc.metadata.hasPendingWrites)remote=true;
  if(ch.type=='removed'){if(c=='orders'&&CL.mode=='admin'&&CL.on){const o=(db.orders||[]).find(x=>sid(x.id)==ch.doc.id);if(o)(CL.trashQ=CL.trashQ||[]).push(JSON.parse(JSON.stringify(o)))}delete CL.R[c][ch.doc.id];delete CL.synced[p]}else{const v=ch.doc.data();CL.R[c][ch.doc.id]=v;CL.synced[p]=canon(v)}});
 CL.loaded[c]=true;clApply(remote)},clErr)}
function clListenAll(){const cols=CL.mode=='admin'?['orders','invoices','banktx','users','pub','summaries']:['orders','invoices','banktx'];CL.need=['meta',...cols];
 CL.unsub.push(FB.onSnapshot(FB.doc(FB.fs,'meta','main'),s=>{if(HL&&s.metadata.fromCache)return;const loc=s.metadata.hasPendingWrites;
  if(s.exists()){const v=s.data();CL.R.meta=v;CL.synced['meta/main']=canon(v)}else{CL.R.meta=null;delete CL.synced['meta/main']}
  CL.loaded.meta=true;CL.err='';clStat();clApply(!loc)},clErr));
 cols.forEach(c=>CL.unsub.push(colL(c,FB.collection(FB.fs,c))))}
function clListenTech(){const T=CL.me.techs||[];CL.need=['pub','orders','summ'];if(!T.length){CL.err='denied';return clStat()}
 CL.unsub.push(FB.onSnapshot(FB.doc(FB.fs,'pub','catalog'),s=>{CL.R.cat=s.exists()?JSON.parse(s.data().j):null;CL.loaded.pub=true;CL.err='';clStat();clApply(true)},clErr));
 CL.unsub.push(colL('orders',FB.query(FB.collection(FB.fs,'orders'),FB.where('techId','==',T[0]))));
 CL.unsub.push(FB.onSnapshot(FB.doc(FB.fs,'summaries',sid(T[0])),s=>{CL.sum=s.exists()?JSON.parse(s.data().j):{};CL.loaded.summ=true;clApply(true)},clErr))}
function clListen(){clUnsub();const em=mail(CL.user.email);
 const start=mode=>{clUnsubData();CL.mode=mode;CL.first=true;CL.loaded={};CL.R={meta:null};CL.synced={};if(mode=='tech')clListenTech();else clListenAll();render()};
 if(CL_ADMINS.includes(em))return start('admin');
 CL.unsubU.push(FB.onSnapshot(FB.doc(FB.fs,'users',em),s=>{if(!s.exists()){clUnsubData();CL.mode='';CL.err='denied';return clStat()}
  const me=s.data(),ch=JSON.stringify(me)!==JSON.stringify(CL.me);CL.me=me;if(ch)start(me.role=='view'?'view':'tech')},clErr))}
function clUnsubData(){CL.unsub.forEach(f=>{try{f()}catch(e){}});CL.unsub=[];CL.on=false}
function clUnsub(){clUnsubData();CL.unsubU.forEach(f=>{try{f()}catch(e){}});CL.unsubU=[];CL.me=null;CL.mode=''}
function clErr(e){const c=(e&&e.code)||'';CL.err=c=='permission-denied'?'denied':(c||'klaida');
 if(c=='permission-denied')clUnsubData();clStat()}
function clStat(){const b=$('#cloudb');if(!b)return;let t,c='';
 if(!window.FB)t=CL.loadErr?'☁ nepasiekiama':'☁ …';
 else if(!CL.user)t='☁ Prisijungti';
 else if(CL.err=='denied'){t='☁ Prieiga nesuteikta';c='red'}
 else if(CL.err){t='☁ Klaida';c='red'}
 else if(!CL.on)t='☁ Laukiama';
 else if(!navigator.onLine)t='☁ Be interneto';
 else if(CL.pend)t='☁ Siunčiama…';
 else{t=CL.mode=='view'?'☁ Peržiūra':'☁ Sinchronizuota';CL.okAt=new Date()}
 b.textContent=t;b.className='g '+c;b.title=CL.user?'Prisijungta: '+CL.user.email:'Prisijungti prie debesies'}
addEventListener('online',clStat);addEventListener('offline',clStat);
function clInit(){if(!window.FB||CL.inited)return;CL.inited=true;
 FB.onAuthStateChanged(FB.auth,u=>{CL.user=u;CL.err='';clUnsub();if(HL&&!(u&&CL_ADMINS.includes(mail(u.email))))return hlEnd(false);if(u)clListen();else render();clStat()});clStat()}
addEventListener('fbready',clInit);addEventListener('fbfail',()=>{CL.loadErr=true;clStat()});
/* Techniko skiltis „Mano darbai“: atlikti darbai pagal mėnesį ir (jei mokama pagal plokšteles) norma bei priedas */
let mym=today().slice(0,7),myf='';
function vMine(){const T=myTechs()||[],me=db.techs.find(t=>t.id==T[0])||{},L=db.orders.filter(o=>T.includes(o.techId));
 const D=L.filter(o=>done(o.status)&&(o.doneAt||'').slice(0,7)==mym).sort((a,b)=>(a.doneAt||'')<(b.doneAt||'')?-1:1),W=L.filter(o=>!done(o.status));
 const P=((CL.sum||{}).pay||[]).find(x=>x.m==mym),plate=((CL.sum||{}).pay||[]).length>0;
 return `<div class="bar"><label>Mėnuo <input type="month" value="${mym}" onchange="mym=this.value||mym;render()"></label></div>
 <div class="cards"><div class="clk ${myf=='d'?'on':''}" onclick="myf=myf=='d'?'':'d';render()"><b>${D.length}</b><span>Atlikta užsakymų</span></div><div class="clk ${myf=='d'?'on':''}" onclick="myf=myf=='d'?'':'d';render()"><b>${eur(sum(D))}</b><span>Atliktų darbų suma</span></div><div class="clk ${myf=='w'?'on':''}" onclick="myf=myf=='w'?'':'w';render()"><b>${W.length}</b><span>Dabar gaminama (${eur(sum(W))})</span></div>
 ${plate?(P?`<div><b>${P.n} / ${P.q}</b><span>Plokštelės / norma</span></div><div><b class="${P.over?'':'mu'}">${P.over?'+'+P.over:'trūksta '+P.left}</b><span>${P.over?'Virš normos':'Iki normos'}</span></div><div><b>${eur(P.bonus)}</b><span>Priedas (${P.pct} %, prieš mokesčius)</span></div>`:`<div><b>—</b><span>Plokštelės: dar nėra ataskaitų klinikoms</span></div>`):''}</div>
 ${myf?ordList(myf=='d'?D:W,myf=='d'?'Atlikta '+esc(mLabel(mym)):'Dabar gaminama',"myf=''"):''}${plate?'<p class="note">Plokštelės skaičiuojamos pagal ataskaitas klinikoms (darbų mėnesį). Atnaujinama, kai Matas išrašo ataskaitas.</p>':''}
 <div class="wrap big">${D.length?`<table><tr><th>Nr.</th><th>Klinika</th><th>Pacientas</th><th>Darbai</th><th>Atlikta</th><th>Ataskaitoje</th><th class="r">Suma</th></tr>${D.map(o=>`<tr><td class="nw">${esc(o.num)}</td><td class="w">${esc(cno(o))}</td><td class="w">${esc(o.patient)}</td><td class="tx">${esc(worksTxt(o))}</td><td class="nw">${o.doneAt||''}</td><td>${o.invoiceId?'✓':'<span class="mu">dar ne</span>'}</td><td class="r nw">${eur(total(o))}</td></tr>`).join('')}<tr class="tot"><th colspan="6">Iš viso</th><th class="r">${eur(sum(D))}</th></tr></table>`:'<div class="empty">Šį mėnesį atliktų darbų nėra.</div>'}</div>`}
/* Atsijungiant šio kompiuterio duomenų kopija ištrinama (pacientai, finansai), bet tik įsitikinus, kad viskas jau debesyje */
function clOut(){const own=CL.mode!='view'&&!CL.err&&CL.on;
 if(own){if(!navigator.onLine)return alert('Nėra interneto. Atsijungti galima tik prisijungus prie interneto, kad neišsiųsti pakeitimai nedingtų.');
  if(clFlush()||CL.pend)return alert('Pakeitimai dar siunčiami į debesį. Palaukite, kol viršuje rodys „Sinchronizuota“, ir atsijunkite dar kartą.')}
 else if(CL.mode!='view'&&CL.err!='denied')return alert('Debesis dabar neatsako, todėl negaliu patikrinti, ar viskas išsaugota. Bandykite atsijungti vėliau.');
 ask('Atsijungti?\n\nŠiame kompiuteryje esanti duomenų kopija bus ištrinta. Debesyje viskas lieka: prisijungus duomenys grįš patys. Atsarginės kopijos G diske neliečiamos.',async()=>{
  if(own&&(CL.pend||!CL.on||clFlush()))return alert('Ką tik atsirado neišsiųstų pakeitimų. Palaukite, kol rodys „Sinchronizuota“.');
  WIPED=true;clearTimeout(clT);clUnsub();let ok=true;try{localStorage.removeItem(K)}catch(e){ok=false}
  try{await FB.signOut(FB.auth);await FB.terminate(FB.fs);await FB.clearIndexedDbPersistence(FB.fs)}catch(e){ok=false}
  if(!ok)alert('Atsijungta, bet dalies kopijos ištrinti nepavyko: greičiausiai programa atidaryta ir kitame lange. Uždarykite kitus langus, prisijunkite ir atsijunkite dar kartą.');
  location.reload()},'Atsijungti ir ištrinti kopiją')}
const AUTHMSG={'auth/invalid-credential':'Neteisingas el. paštas arba slaptažodis.','auth/wrong-password':'Neteisingas slaptažodis.','auth/user-not-found':'Tokios paskyros nėra. Spauskite „Pirmą kartą: sukurti paskyrą“.','auth/email-already-in-use':'Paskyra su šiuo el. paštu jau yra. Spauskite „Prisijungti“.','auth/weak-password':'Slaptažodis per trumpas: bent 6 simboliai.','auth/invalid-email':'Neteisingas el. pašto adresas.','auth/network-request-failed':'Nėra interneto ryšio.','auth/too-many-requests':'Per daug bandymų. Palaukite kelias minutes.'};
const authMsg=e=>AUTHMSG[(e&&e.code)||'']||('Klaida: '+((e&&e.code)||e));
function cloudDlg(){const d=$('#dlg');
 if(!window.FB){alert(CL.loadErr?'Nepavyko pasiekti debesies (nėra interneto arba blokuojama). Programa veikia šiame kompiuteryje kaip anksčiau.':'Debesis dar kraunasi, pabandykite po kelių sekundžių.');return}
 if(CL.user){const u=CL.user;
  d.innerHTML=`<h3>Debesis</h3><p>Prisijungta: <b>${esc(u.email)}</b></p>
  ${CL.err=='denied'?`<p class="red">Šiai paskyrai prieiga prie duomenų nesuteikta. Kreipkitės į Matą.</p>`:`<p class="note">Būsena: <b>${esc($('#cloudb').textContent.replace('☁ ',''))}</b>${CL.okAt?' · paskutinį kartą '+CL.okAt.toLocaleTimeString('lt-LT',{hour:'2-digit',minute:'2-digit'}):''}. Programos pakeitimai (užsakymai, sąskaitos, banko operacijos) išsaugomi debesyje automatiškai ir matomi kituose kompiuteriuose. Be interneto galite dirbti toliau: pakeitimai bus išsiųsti prisijungus.</p>`}
  ${CL.mode=='view'||CL.err?'':(()=>{const B=bankBalAt(today()),L=(db.bank&&db.bank.tx||[]).slice(-1)[0];return `<div class="pk"><b>Banko duomenys</b><p style="margin:6px 0">Paskutinė įkelta operacija: <b>${L?esc(L.d):'—'}</b> · likutis <b>${B?eur(B.v):'—'}</b></p><p class="note" style="margin:0 0 8px">Banko likutis atsinaujina tik įkėlus naują banko išrašą (Artea → išrašas XML formatu, CAMT053 arba CAMT052). Sinchronizacija iš banko duomenų nesiunčia.</p><button id="cl_bk">Įkelti banko išrašą</button></div>`})()}
  <p class="note">Programos versija ${esc(typeof ADMV!='undefined'?ADMV:'')}.</p>
  <div class="bt" style="flex-wrap:wrap"><button class="g" id="cl_out">Atsijungti</button><span style="flex:1"></span>${CL.mode=='view'?'':'<button class="g" id="cl_bu">Atsarginė kopija</button>'}<button class="g" onclick="location.reload()" title="Perkrauna programą: įkeliama naujausia versija ir duomenys iš debesies">Perkrauti</button><button onclick="$('#dlg').close()">Uždaryti</button></div>`;
  d.onclose=null;d.showModal();
  {const b=$('#cl_bk');if(b)b.onclick=()=>{d.close();tab='bank';render();const f=$('#bkf');if(f)f.click()};const u=$('#cl_bu');if(u)u.onclick=()=>{d.close();backup(true)}}
  $('#cl_out').onclick=()=>{d.close();clOut()};
  return}
 let mode='in';const d2=()=>{const reg=mode=='reg';
 d.innerHTML=`<h3>${reg?'Naujos paskyros sukūrimas':'Prisijungimas prie debesies'}</h3><p class="note" style="margin-top:-6px">${reg?'Įrašykite savo el. paštą ir du kartus tą patį slaptažodį (bent 6 simboliai). Duomenis matys tik tie, kuriems suteikta prieiga.':'Prisijunkite savo el. paštu ir slaptažodžiu. Pirmą kartą spauskite „Pirmą kartą: sukurti paskyrą“.'}</p>
 <label>El. paštas<input id="cl_e" type="email" autocomplete="username"></label><label>Slaptažodis<input id="cl_p" type="password" autocomplete="${reg?'new-password':'current-password'}"></label>${reg?'<label>Pakartokite slaptažodį<input id="cl_p2" type="password" autocomplete="new-password"></label>':''}<p class="red" id="cl_m" style="margin:0;min-height:20px"></p>
 <div class="bt">${reg?'<button class="g" id="cl_b">‹ Atgal į prisijungimą</button>':'<button class="g" id="cl_f">Pamiršau slaptažodį</button><button class="g" id="cl_n">Pirmą kartą: sukurti paskyrą</button>'}<span style="flex:1"></span><button class="g" onclick="$('#dlg').close()">Atšaukti</button><button id="cl_i">${reg?'Sukurti paskyrą':'Prisijungti'}</button></div>`;
 const E=()=>$('#cl_e').value.trim().toLowerCase(),P=()=>$('#cl_p').value,M=t=>{$('#cl_m').textContent=t};
 $('#cl_i').onclick=()=>{if(!E())return M('Įrašykite el. paštą.');
  if(reg){if(P().length<6)return M('Slaptažodis per trumpas: bent 6 simboliai.');if(P()!==$('#cl_p2').value)return M('Slaptažodžiai nesutampa. Įrašykite tą patį du kartus.');
   return FB.createUserWithEmailAndPassword(FB.auth,E(),P()).then(()=>{d.close();toast('Paskyra sukurta, esate prisijungę.')},e=>M(authMsg(e)))}
  FB.signInWithEmailAndPassword(FB.auth,E(),P()).then(()=>{d.close();toast('Prisijungta.')},e=>M(authMsg(e)))};
 d.querySelectorAll('input').forEach(x=>x.onkeydown=e=>{if(e.key=='Enter')$('#cl_i').click()});
 const n=$('#cl_n');if(n)n.onclick=()=>{mode='reg';d2()};const bk=$('#cl_b');if(bk)bk.onclick=()=>{mode='in';d2()};
 const f=$('#cl_f');if(f)f.onclick=()=>{if(!E())return M('Įrašykite el. paštą ir spauskite dar kartą.');FB.sendPasswordResetEmail(FB.auth,E()).then(()=>M('Laiškas slaptažodžiui pakeisti išsiųstas į '+E()+'. Jei per 10 min. neateina (patikrinkite ir šlamštą), kreipkitės į Matą: jis ištrins paskyrą, ir susikursite ją iš naujo su tuo pačiu el. paštu.'),e=>M(authMsg(e)))}};
 d.onclose=null;d2();d.showModal()}

