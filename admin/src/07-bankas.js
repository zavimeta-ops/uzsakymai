/* ---- Bankas: Artea išrašo (ISO 20022 camt.053) įkėlimas, išlaidų rūšys ir paskirstymas dalims ----
   Taisyklės parenka rūšį ir kaip dalinti; jas galima keisti. Bendros dalys: iš 5 (Matui 2, kitiems po 1), trims (Matas, Tadas, Mečislovas);
   abi turi galiojimo datą, kad pasikeitus struktūrai praeitis nesikeistų. */
const BK_KIND={exp:'Išlaida',pay:'Išmoka dalininkui',inc:'Pajamos',int:'Vidinis pervedimas'};
const BK_SPLIT={eq4:'Lygiai keturiems (Matas, Tadas, Vitoldas, Mečislovas)',fuel:'Pagal kuro korteles (Rotada)',tel:'Pagal Telia numerius',who:'Vienam asmeniui',by5:'Iš 5 (Matui 2, kitiems po 1)',eq3:'Lygiai trims (staklių lizingas)',sal:'Pagal tą mėnesį mokėtas algas',zan:'Žanetos išlaidos',man:'Rankomis, pagal sąskaitą',none:'Nedalijama'};
const BK_DEF=[
 {dir:'',f:'cp',p:'Žavimeta',cat:'Vidiniai pervedimai',kind:'int',sp:'none'},
 {dir:'in',f:'rmt',p:'įnešimas',cat:'Grynųjų įnešimas į banką',kind:'int',sp:'none'},
 {dir:'out',f:'cp',p:'^(Matas Šukys|Tadas Šukys|Mečislovas Petryla|Vitoldas Šukys)',cat:'Išmokos dalininkams',kind:'pay',sp:'who',who:'*'},
 {dir:'in',f:'cp',p:'^(Matas Šukys|Tadas Šukys|Mečislovas Petryla|Vitoldas Šukys)',cat:'Dalininkų įnešimai',kind:'pay',sp:'who',who:'*'},
 {dir:'out',f:'all',p:'Žaneta.*atlyg',cat:'Žanetos alga',kind:'exp',sp:'zan'},
 {dir:'out',f:'cp',p:'^(Rima|Klaudijus)',cat:'Darbuotojų algos',kind:'exp',sp:'who',who:'*'},
 {dir:'out',f:'cp',p:'VMI|Valstybinė mokesčių',cat:'Mokesčiai (VMI)',kind:'exp',sp:'sal'},
 {dir:'out',f:'cp',p:'VSDFV|socialinio draudimo|ligonių kas',cat:'Sodra ir PSD',kind:'exp',sp:'sal'},
 {dir:'out',f:'rmt',p:'FC-241-22148',cat:'Lizingas: staklės Roland',kind:'exp',sp:'eq3'},
 {dir:'out',f:'rmt',p:'FN-22-320026',cat:'Lizingas: Audi A6',kind:'exp',sp:'who',who:'Matas'},
 {dir:'out',f:'rmt',p:'FN-25-671946',cat:'Lizingas: Volvo XC60',kind:'exp',sp:'zan'},
 {dir:'out',f:'cp',p:'Dabrika',cat:'Paskola Dabrika',kind:'exp',sp:'eq4'},
 {dir:'out',f:'cp',p:'EBITUM',cat:'Paskola Ebitum',kind:'exp',sp:'man'},
 {dir:'out',f:'cp',p:'Rotada',cat:'Kuras',kind:'exp',sp:'fuel'},
 {dir:'out',f:'cp',p:'žemės ūkio technika',cat:'Nuoma ir komunaliniai',kind:'exp',sp:'by5'},
 {dir:'out',f:'cp',p:'Techdentika|MP Dental|Medavita|Megagen|Implantpro|Vilniaus medicinos|Valumina',cat:'Medžiagos',kind:'exp',sp:'man'},
 {dir:'out',f:'cp',p:'Maistas dabar',cat:'Maitinimas',kind:'exp',sp:'man'},
 {dir:'out',f:'cp',p:'Telia',cat:'Telia',kind:'exp',sp:'tel'},
 {dir:'out',f:'cp',p:'Monkuvien',cat:'Išmokos dalininkams',kind:'pay',sp:'who',who:'Matas'}, /* Mato asmeninė valytoja (2026-12-15) – ne įmonės išlaida */
 {dir:'out',f:'cp',p:'Allianz',cat:'Draudimas',kind:'exp',sp:'who',who:'Vitoldas'},
 {dir:'out',f:'cp',p:'Compensa',cat:'Draudimas',kind:'exp',sp:'who',who:'Matas'},
 {dir:'out',f:'cp',p:'Aon|ERGO',cat:'Draudimas',kind:'exp',sp:'man'},
 {dir:'out',f:'cp',p:'Autožentai|Car clinic',cat:'Automobilių remontas',kind:'exp',sp:'man'},
 {dir:'out',f:'cp',p:'Pocevi',cat:'Kita',kind:'exp',sp:'who',who:'Matas'},
 {dir:'out',f:'cp',p:'SMILEFACTOR',cat:'MB Smilefactor Lab',kind:'exp',sp:'man'},
 {dir:'out',f:'fam',p:'^CCRD$',cat:'Mokėjimo kortelė (Matas)',kind:'exp',sp:'who',who:'Matas'},
 {dir:'out',f:'fam',p:'^(MDOP|NTAV)$',cat:'Banko mokesčiai',kind:'exp',sp:'by5'},
 {dir:'in',f:'cp',p:'ERGO|COMPENSA',cat:'Draudimo išmokos',kind:'inc',sp:'man'},
 {dir:'in',f:'cp',p:'finansų ministerija|užimtumo tarnyba',cat:'Subsidija (UŽT)',kind:'inc',sp:'who',who:'Matas'},
 {dir:'in',f:'all',p:'.',cat:'Klinikų apmokėjimai',kind:'inc',sp:'none'}];
/* ---- Laboratorijos duomenys, kurių negalima laikyti viešame kode (Žanetos lentelės, žiniaraštis, dividendai, istorija, vienkartiniai sutvarkymai).
   Saugomi debesyje (db.ref → meta/main, mato tik administratorius ir peržiūra). Įkeliami vieną kartą failu „zavimeta-duomenys.json“. ---- */
const REF_KEYS=["HIST_INV", "ZAN_BAL", "PLANNED", "DIV", "FUEL_SEED", "TEL_SEED", "SUP0", "AP_OPEN", "AP_SEED1", "AP_SEED2", "AP_SEED3", "AP_SEED4", "AP_SEED5", "AP_SEED6", "AP_SEED7", "AP_SEED8", "AP_SEED9", "ZAN_OLD", "ZAN_IN", "ZAN_SPLITS"];
let REFOK=false,REFV;
/* Programos versija: atidarius iš interneto, kas 30 min. ir grįžus į langą tikrinama, ar nėra naujesnės; jei yra – siūloma atnaujinti (be automatinio perkrovimo, kad nedingtų neišsaugoti įvedimai) */
const ADMV='2026-12-22k';
/* Įdiegimas kaip programa (atskiras langas, danties piktograma darbalaukyje): Chrome / Edge pasiūlo, kai puslapis atidarytas iš interneto */
let instEv=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();instEv=e;if(document.getElementById('instb'))return;const b=document.createElement('button');b.id='instb';b.className='g';b.textContent='⬇ Įdiegti kaip programą';b.title='Atsidarys atskirame lange su danties piktograma darbalaukyje';b.style.cssText='position:fixed;left:16px;bottom:16px;z-index:9998;box-shadow:0 2px 10px rgba(0,0,0,.2)';b.onclick=()=>{instEv.prompt();instEv.userChoice.finally(()=>{b.remove();instEv=null})};document.body.appendChild(b)});
window.addEventListener('appinstalled',()=>{const b=document.getElementById('instb');if(b)b.remove()});
function admUpd(){if(!/^https?:/.test(location.protocol)||!navigator.onLine||document.hidden)return;fetch(location.pathname+'?v='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.text():'').then(t=>{const m=t&&t.match(/const ADMV='([^']+)'/);if(m&&m[1]!=ADMV&&!document.getElementById('updb')){const b=document.createElement('button');b.id='updb';b.textContent='Yra nauja programos versija – atnaujinti';b.style.cssText='position:fixed;right:16px;bottom:16px;z-index:9999;box-shadow:0 2px 10px rgba(0,0,0,.25)';b.onclick=()=>location.reload();document.body.appendChild(b)}}).catch(()=>{})}
if(/github\.io$/.test(location.hostname)){setInterval(admUpd,30*60*1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)admUpd()})}
function refLoad(){const r=db&&db.ref;if(r===REFV)return REFOK;REFV=r;REFOK=!!(r&&r.v);if(!REFOK)return false;
 HIST_INV=r.HIST_INV||{};ZAN_BAL=r.ZAN_BAL||{};PLANNED=r.PLANNED||[];if(r.DIV)DIV=r.DIV;if(r.FUEL_SEED)FUEL_SEED=r.FUEL_SEED;if(r.TEL_SEED)TEL_SEED=r.TEL_SEED;SUP0=r.SUP0||[];AP_OPEN=r.AP_OPEN||[];
 AP_SEED1=r.AP_SEED1||[];AP_SEED2=r.AP_SEED2||[];AP_SEED3=r.AP_SEED3||[];AP_SEED4=r.AP_SEED4||[];AP_SEED5=r.AP_SEED5||[];AP_SEED6=r.AP_SEED6||[];AP_SEED7=r.AP_SEED7||[];AP_SEED8=r.AP_SEED8||[];AP_SEED9=r.AP_SEED9||[];
 ZAN_OLD=r.ZAN_OLD||{};ZAN_IN=r.ZAN_IN||{};ZAN_SPLITS=r.ZAN_SPLITS||{};return true}
function refImport(f){if(!f)return;const rd=new FileReader();rd.onload=()=>{let x;try{x=JSON.parse(rd.result)}catch(e){return alert('Failas neatpažintas – tai ne laboratorijos duomenų failas.')}
 if(!x||!x.v||!REF_KEYS.every(k=>k in x))return alert('Failas neatpažintas – tai ne „zavimeta-duomenys.json“.');
 if(db.ref&&db.ref.v&&!confirm('Laboratorijos duomenys jau įkelti. Pakeisti juos šiuo failu?'))return;
 db.ref=x;REFV=undefined;refLoad();seedBank();logAct('Įkelti laboratorijos duomenys','zavimeta-duomenys.json ('+(x.made||'')+')');save();render();toast('Laboratorijos duomenys įkelti ir išsaugoti debesyje.')};rd.readAsText(f)}
function refBanner(){if(REFOK||typeof CL=='undefined'||CL.mode!='admin'||!CL.on)return '';return `<div class="note red" style="margin:0 0 12px"><b>Trūksta laboratorijos duomenų</b> (Žanetos lentelės, žiniaraštis, dividendai, istorija). Įkelkite failą „zavimeta-duomenys.json“ – tai daroma vieną kartą, po to jie saugomi debesyje. <label class="btn" style="display:inline-block;margin-left:8px;cursor:pointer">Įkelti failą<input type="file" accept=".json" style="display:none" onchange="refImport(this.files[0])"></label></div>`}
function seedBank(){const ok=refLoad();db.sup=db.sup||[];db.ap=db.ap||[];db.flags=db.flags||{};if(ok)seedSup();seedRes1();db.bank=db.bank||{};db.bank.tx=db.bank.tx||[];db.bank.stmts=db.bank.stmts||[];
 if(!db.bank.rules)db.bank.rules=BK_DEF.map((r,i)=>({id:'r'+(i+1),...r}));
 db.fin=db.fin||{};if(!db.fin.w5)db.fin.w5=[{from:'2026-01',w:{Matas:2,Tadas:1,'Mečislovas':1,Vitoldas:1}}];
 if(ok){seedFuel();seedTel();apSeed1();zanApply('2026-11');}if(!db.flags.zan4){if(db.fin&&db.fin.zanMode=='by5')db.fin.zanMode='by4';db.flags.zan4=1}if(ok){apSeedB('apSeed2',AP_SEED2,'Varžtų pasaulis');apSeedB('apSeed3',AP_SEED3,'Žanetos neapmokėtos, rugpjūtis');apSeedB('apSeed4',AP_SEED4,'Žanetos neapmokėtos, rugsėjis');apSeedB('apSeed5',AP_SEED5,'Žanetos neapmokėtos, spalis');apSeedB('apSeed6',AP_SEED6,'Žanetos neapmokėtos, lapkritis');apSeedB('apSeed7',AP_SEED7,'Maistas dabar, rugsėjis–spalis');mdbFix();apSeedB('apSeed8',AP_SEED8,'Balcia KASKO likusios įmokos per Aon');balciaFix();apSeedB('apSeed9',AP_SEED9,'ERGO KASKO Audi Q5 likusios įmokos');ergoFix();postFix();signedaFix();gsFix();zanOldFix();ebSmallFix();pmFix();avpmFix();}if(!db.fin.eq3)db.fin.eq3=[{from:'2026-01',n:['Matas','Tadas','Mečislovas']}];if(!db.fin.zanMode)db.fin.zanMode='by4';
 if(!db.flags.rulesZ1){const R=db.bank.rules,i=R.findIndex(r=>r.cat=='Medžiagos');if(i>=0)R[i].p=R[i].p.replace(/\|Dabrika|\|Ertona/g,'');
  if(!R.some(r=>/Dabrika/.test(r.p)))R.splice(Math.max(0,i),0,{id:'rz1',dir:'out',f:'cp',p:'Dabrika',cat:'Paskola Dabrika',kind:'exp',sp:'eq4'});db.flags.rulesZ1=1}
 seedUzt()}
function seedUzt(){if(db.flags.uzt1)return;const R=db.bank.rules,u=R.find(r=>r.dir=='in'&&/finansų ministerija/i.test(r.p));if(u&&!/užimtumo/i.test(u.p))u.p+='|užimtumo tarnyba';
 /* Žanetos ar kito ne kliento lėšų papildymas – ne pajamos ir ne klinikos apmokėjimas */
 if(!R.some(r=>r.id=='rpap'))R.splice(Math.max(0,R.findIndex(r=>r.dir=='in'&&r.p=='.')),0,{id:'rpap',dir:'in',f:'rmt',p:'^(sąskaitos )?papildymas$',cat:'Lėšų papildymas (ne pajamos)',kind:'int',sp:'none'});db.flags.uzt1=1}
const BKRE=new Map();const bkRe=p=>{if(!BKRE.has(p)){let r;try{r=new RegExp(p,'i')}catch(e){r=/$^/}BKRE.set(p,r)}return BKRE.get(p)};
const bkField=(r,t)=>r.f=='cp'?t.cp:r.f=='rmt'?t.r:r.f=='fam'?t.fam:t.cp+' '+t.r;
const bkMatch=t=>db.bank.rules.find(r=>(!r.dir||(r.dir=='in')==(t.a>0))&&(!r.max||Math.abs(t.a)<=r.max)&&bkRe(r.p).test(bkField(r,t)))||null;
const bkRule=t=>t.ov||bkMatch(t);
/* Asmuo → dalis: pagal vardą; darbuotojai (Rima, Klaudijus) – jų meistrui; Žaneta – atskiras raktas */
function bkWho(name){const n=nz(String(name||'')).trim().split(/\s+/)[0];if(!n)return '';if(n=='zaneta')return 'zan';
 const t=db.techs.find(x=>nz(x.name).split(/\s+/)[0]==n);return t?mOf(t.id):''}
const effAt=(L,m)=>(L||[]).filter(x=>x.from<=m).sort((a,b)=>a.from<b.from?1:-1)[0]||(L||[])[0];
function spreadW(W,v){const ks=Object.keys(W).filter(k=>W[k]>0),tot=ks.reduce((a,k)=>a+W[k],0),o={};if(!tot)return {'':v};let left=v;
 ks.forEach((k,i)=>{const x=i==ks.length-1?Math.round(left*100)/100:Math.round(v*W[k]/tot*100)/100;o[k]=(o[k]||0)+x;left=Math.round((left-x)*100)/100});return o}
const namesW=(o)=>{const W={};Object.entries(o).forEach(([n,w])=>{const k=bkWho(n)||'';W[k]=(W[k]||0)+w});return W};
const w5=m=>namesW((effAt(db.fin.w5,m)||{}).w||{});
const w3=m=>namesW(Object.fromEntries(((effAt(db.fin.eq3,m)||{}).n||[]).map(n=>[n,1])));
/* Algų svoriai mėnesiui: algos, išmokėtos per tą mėnesį (VMI ir Sodra mokami kitą mėnesį, todėl imamas ankstesnis mėnuo) */
let BKSAL=null;
function bkSal(m){if(!BKSAL){BKSAL={};db.bank.tx.forEach(t=>{if(t.a>=0||!/atlyg/i.test(t.r))return;const k=bkWho(t.cp);if(!k)return;const mm=t.d.slice(0,7);const o=BKSAL[mm]=BKSAL[mm]||{};o[k]=(o[k]||0)-t.a})}
 for(const x of [mAdd(m,-1),m,mAdd(m,1)]){const p=BKSAL[x];if(p&&Object.keys(p).length)return p}return {}}
const w4=()=>namesW({'Matas':1,'Tadas':1,'Vitoldas':1,'Mečislovas':1});
const zanFix=o=>{if(!o.zan||db.fin.zanMode=='sep')return o;const z=o.zan;delete o.zan;Object.entries(spreadW(db.fin.zanMode=='by5'?w5(BKM):w4(),z)).forEach(([k,v])=>o[k]=Math.round(((o[k]||0)+v)*100)/100);return o};
let BKM='';
/* Kiek kuriai daliai tenka operacijos suma (teigiamais skaičiais) */
function bkAlloc(t){const R=bkRule(t),v=Math.abs(t.a),m=t.d.slice(0,7);BKM=m;if(!R)return {'':v};
 let o;switch(R.sp){case 'none':return {};
  case 'who':o={[bkWho(R.who=='*'?t.cp:R.who)||'']:v};break;
  case 'by5':o=spreadW(w5(m),v);break;
  case 'eq3':o=spreadW(w3(m),v);break;
  case 'eq4':o=spreadW(w4(),v);break;
  case 'zan':o={zan:v};break;
  case 'sal':o=spreadW(bkSal(m),v);break;
  case 'fuel':o=fuelAlloc(t.d,v,t.fper);break;
  case 'tel':o=telAlloc(t.d,v,t.tper);break;
  case 'man':o=t.split&&Object.keys(t.split).length?{...t.split}:{'':v};break;
  default:o={'':v}}
 o=zanFix(o);Object.keys(o).forEach(k=>{if(!o[k])delete o[k]});return Object.keys(o).length?o:{'':v}}
const bkKey=k=>k==''?'Niekam nepriskirta':k=='zan'?'Žaneta':pName(k);
const bkUn=t=>{const R=bkRule(t);if(!R)return true;if(R.sp=='none')return false;return ''in bkAlloc(t)};
const bkSpTxt=t=>{const R=bkRule(t);if(!R)return '<span class="red">nepriskirta</span>';if(R.sp=='none')return '<span class="mu">nedalijama</span>';const o=bkAlloc(t);
 return Object.entries(o).map(([k,v])=>`<span class="${k==''?'red':''}">${esc(bkKey(k))}${Object.keys(o).length>1?' '+eur(v):''}</span>`).join(', ')};
let bper='',bq='',bf='',bcat='',bdir='';
const bkPer=t=>bper.length==4?t.d.slice(0,4)==bper:t.d.slice(0,7)==bper;
function vBank(){BKSAL=null;const T=db.bank.tx;
 const head=`<div class="bar"><button onclick="$('#bkf').click()">Įkelti banko išrašą (XML)</button><input id="bkf" type="file" accept=".xml" hidden onchange="bkImport(this.files[0]);this.value=''">`;
 if(!T.length)return head+`</div><div class="wrap"><div class="empty">Banko operacijų dar nėra.<br>Artea internetinėje bankininkystėje parsisiųskite sąskaitos išrašą formatu <b>ISO20022 CAMT053</b> (laikotarpis iki vakar dienos) ir įkelkite jį čia. Įkeliant tas pats laikotarpis du kartus nepasikartoja.</div></div>`;
 const ms=[...new Set(T.map(t=>t.d.slice(0,7)))].sort();if(!bper)bper=ms[ms.length-1];const ys=[...new Set(ms.map(m=>m.slice(0,4)))];
 const P=T.filter(bkPer),R=t=>bkRule(t)||{},sumK=(L,k)=>L.filter(t=>R(t).kind==k).reduce((s,t)=>s+t.a,0);
 const St=[...db.bank.stmts].sort((a,b)=>(a.closeD||a.to)<(b.closeD||b.to)?1:-1)[0]||{},Un=P.filter(t=>R(t).kind!='int'&&R(t).kind!='inc'&&bkUn(t));
 /* Operacijų sąrašas */
 const k=nz(bq),L=P.filter(t=>(!bdir||(bdir=='exp'?(R(t).kind=='exp'||!bkRule(t)):R(t).kind==bdir))&&(!bf||bkUn(t)&&R(t).kind!='int'&&R(t).kind!='inc')&&(!bcat||(bkRule(t)||{cat:'Nepriskirta'}).cat==bcat)&&(!k||nz(t.cp+' '+t.r).includes(k))).sort((a,b)=>a.d<b.d?1:-1);
 const cats=[...new Set(db.bank.rules.map(r=>r.cat).concat(T.filter(t=>t.ov).map(t=>t.ov.cat)))].sort((a,b)=>a.localeCompare(b,'lt'));
 const lT=L.length?`<table><tr><th>Data</th><th>Kam / iš ko</th><th>Paskirtis</th><th class="r">Suma</th><th>Rūšis</th><th>Kam tenka</th><th></th></tr>${L.slice(0,400).map(t=>`<tr><td class="nw">${t.d}</td><td class="w"><span title="${esc(t.cp||'')}">${esc(supShort(t.cp||'—'))}</span></td><td class="tx"><div class="clamp" title="${esc(t.r)}"><small>${esc(t.r)}</small></div>${t.note?`<br><small class="mu">✎ ${esc(t.note)}</small>`:''}${t.src?`<br><small class="mu">${esc(t.src)}</small>`:''}${t.doc?` <a href="${esc(t.doc)}" target="_blank" rel="noopener" title="Dokumentas">📎</a>`:''}</td><td class="r nw" style="color:${t.a>0?'var(--c-in)':'inherit'}">${t.a>0?'+':''}${eur(t.a)}</td><td class="w">${esc((bkRule(t)||{cat:'—'}).cat)}${t.ov?' <small class="mu">(ranka)</small>':''}</td><td class="w"><small>${nmShort(bkSpTxt(t))}</small></td><td class="r"><button class="g" onclick="bkEdit('${esc(t.k)}')">Keisti</button></td></tr>`).join('')}</table>${L.length>400?`<p class="note" style="margin:8px 12px">Rodoma 400 iš ${L.length}. Susiaurinkite paieška arba pasirinkite mėnesį.</p>`:''}`:'<div class="empty">Operacijų nerasta.</div>';
 return head+`<label>Laikotarpis <select onchange="bper=this.value;render()">${ys.map(y=>`<option value="${y}" ${bper==y?'selected':''}>${y} m. (visi)</option>`).join('')}${ms.slice().reverse().map(m=>`<option value="${m}" ${bper==m?'selected':''}>${esc(mLabel(m))}</option>`).join('')}</select></label></div>
 <div class="cards">${(()=>{const L=(db.bank.tx||[]).reduce((m,t)=>t.d>m?t.d:m,''),Bx=L&&L>=(St.closeD||St.to||'')?bankBalAt(L):null,mn=Bx&&(db.bank.tx||[]).some(t=>t.man&&t.d>(St.closeD||St.to||''));return Bx?`<div><b>${eur(Bx.v)}</b><span>Banko likutis ${esc(Bx.d)}${mn?' (su rankiniu būdu įvestomis operacijomis)':''}</span></div>`:`<div><b>${St.close!=null?eur(St.close):'—'}</b><span>Banko likutis${St.closeD?' '+esc(St.closeD):''}</span></div>`})()}${[['inc',eur(sumK(P,'inc')),'Pajamos'],['exp',eur(-sumK(P,'exp')-P.filter(t=>!bkRule(t)).reduce((s,t)=>s+t.a,0)),'Išlaidos'],['pay',eur(-sumK(P,'pay')),'Išmokos dalininkams']].map(([k,v,l])=>`<div class="clk ${bdir==k?'on':''}" onclick="bdir=bdir=='${k}'?'':'${k}';bf='';render()"><b>${v}</b><span>${l}${bdir==k?' – rodoma žemiau':''}</span></div>`).join('')}
 <div class="clk ${bf?'on':''}" onclick="bf=bf?'':'1';bcat='';render()"><b class="${Un.length?'red':''}">${Un.length}</b><span>Niekam nepriskirta (${eur(Un.reduce((s,t)=>s+Math.abs(t.a),0))}) – spauskite</span></div></div>
 <p class="cap" style="margin:0 0 4px">Išlaidų ataskaitos (pagal rūšis, dalininkus, kuras, Telia, maitinimas) – skiltyje <a href="#" onclick="tab='exp';render();return false">„Išlaidos“</a>, išmokos dalininkams – skiltyje <a href="#" onclick="tab='fin';render();return false">„Dalininkai“</a>.</p>
 <h3 style="margin:20px 0 8px">Operacijos</h3>
 <div class="bar"><input placeholder="Paieška: gavėjas, paskirtis" value="${esc(bq)}" oninput="bq=this.value;render();const e=document.querySelector('[data-bq]');if(e){e.focus();e.setSelectionRange(e.value.length,e.value.length)}" data-bq="1">
 <select onchange="bcat=this.value;render()"><option value="">Visos rūšys</option>${cats.concat(['Nepriskirta']).map(c=>`<option ${bcat==c?'selected':''}>${esc(c)}</option>`).join('')}</select>
 <label style="display:flex;gap:6px;align-items:center"><input type="checkbox" style="width:auto" ${bf?'checked':''} onchange="bf=this.checked?'1':'';render()"> tik nepriskirtos</label>
 ${bq||bf||bcat||bdir?`<button class="g" onclick="bq='';bf='';bcat='';bdir='';render()">Rodyti viską</button>`:''}</div>
 <div class="wrap big">${lT}</div>
 ${bkRulesHtml()}`}
function bkRulesHtml(){const W=effAt(db.fin.w5,today().slice(0,7))||{w:{}},E3=effAt(db.fin.eq3,today().slice(0,7))||{n:[]};
 return `<details style="margin-top:20px"><summary>Taisyklės ir nustatymai (${db.bank.rules.length})</summary>
 <div class="bar"><label>Žanetos išlaidos (alga, Volvo lizingas, Allianz) <select onchange="db.fin.zanMode=this.value;save();render()"><option value="by4" ${!db.fin.zanMode||db.fin.zanMode=='by4'?'selected':''}>dalinamos lygiai keturiems (kaip Žaneta)</option><option value="by5" ${db.fin.zanMode=='by5'?'selected':''}>dalinamos iš 5</option><option value="sep" ${db.fin.zanMode=='sep'?'selected':''}>rodomos atskirai</option></select></label></div>
 <p class="note">Iš 5: ${esc(Object.entries(W.w).map(([n,w])=>n+' '+w).join(', '))} (nuo ${esc(W.from)}). Lygiai trims: ${esc(E3.n.join(', '))} (nuo ${esc(E3.from)}). Nuo sausio, kai Tado dalį perims Vitoldas, pridėsime naują eilutę su nauja data, o ankstesni mėnesiai nepasikeis.</p>
 <div class="wrap"><table><tr><th>#</th><th>Kai</th><th>Rūšis</th><th>Kaip dalinti</th><th></th></tr>${db.bank.rules.map((r,i)=>`<tr><td>${i+1}</td><td class="tx"><small>${r.dir=='in'?'gauta':r.dir=='out'?'išmokėta':'bet kuri'}, ${{cp:'gavėjas',rmt:'paskirtis',fam:'operacijos tipas',all:'gavėjas ar paskirtis'}[r.f]} atitinka: <code>${esc(r.p)}</code></small></td><td class="w">${esc(r.cat)} <small class="mu">${esc(BK_KIND[r.kind]||'')}</small></td><td class="w">${esc(BK_SPLIT[r.sp]||'')}${r.sp=='who'?': '+esc(r.who=='*'?'pagal gavėją':r.who):''}</td><td class="r">${r.user?`<button class="d" onclick="bkRuleDel('${r.id}')" title="Ištrinti taisyklę">×</button>`:''}</td></tr>`).join('')}</table></div>
 <p class="note" style="margin-top:6px">Taisyklės tikrinamos iš viršaus į apačią, taikoma pirmoji tinkanti. Jūsų sukurtos taisyklės (operacijoje pažymėjus „visada taip šiam gavėjui“) atsiduria viršuje.</p></details>`}
function bkRuleDel(id){const r=db.bank.rules.find(x=>x.id==id);if(!r)return;ask(`Ištrinti taisyklę „${r.cat}“ (${r.p})? Operacijos bus perskirstytos pagal kitas taisykles.`,()=>{db.bank.rules=db.bank.rules.filter(x=>x.id!=id);logAct('Ištrinta banko taisyklė',r.cat+': '+r.p);save();render()},'Ištrinti')}
/* Operacijos rūšis ir paskirstymas: vienai operacijai arba visiems to gavėjo mokėjimams */
function bkEdit(key){const t=db.bank.tx.find(x=>x.k==key);if(!t)return;BKSAL=null;const R0=bkRule(t)||{cat:'',kind:t.a>0?'inc':'exp',sp:'man',who:''},d=$('#dlg');
 const st={cat:R0.cat,kind:R0.kind,sp:R0.sp,who:R0.who=='*'?(t.cp.split(/\s+/)[0]||''):R0.who||'',newCat:'',rule:false,split:{...(t.split||{})},note:t.note||'',doc:t.doc||'',perFrom:t.perFrom||'',perN:t.perN||''};
 const cats=[...new Set(db.bank.rules.map(r=>r.cat).concat(db.bank.tx.filter(x=>x.ov).map(x=>x.ov.cat)))].sort((a,b)=>a.localeCompare(b,'lt'));
 const PK=[...parts().map(p=>p.id),'zan'],who=[...parts().map(p=>p.name.split(/\s+/)[0]),'Žaneta'],v=Math.abs(t.a);
 const grab=()=>{const g=s=>$(s);if(g('#bk_c'))st.cat=g('#bk_c').value;if(g('#bk_nc'))st.newCat=g('#bk_nc').value;if(g('#bk_k'))st.kind=g('#bk_k').value;if(g('#bk_s'))st.sp=g('#bk_s').value;if(g('#bk_w'))st.who=g('#bk_w').value;if(g('#bk_r'))st.rule=g('#bk_r').checked;['note','doc','perFrom','perN'].forEach(k=>{const e=g('#bk_'+k);if(e)st[k]=e.value});
  d.querySelectorAll('[data-bs]').forEach(e=>{const x=Math.round((+String(e.value).replace(',','.')||0)*100)/100;if(x)st.split[e.dataset.bs]=x;else delete st.split[e.dataset.bs]})};
 const ssum=()=>Math.round(Object.values(st.split).reduce((a,b)=>a+b,0)*100)/100;
 const draw=()=>{d.innerHTML=`<h3>${t.a>0?'Gauta':'Išmokėta'} ${eur(v)} · ${esc(t.d)}</h3><p class="note" style="margin-top:-6px"><b>${esc(t.cp||'—')}</b><br>${esc(t.r)}</p>
  <div class="g2"><label>Rūšis<select id="bk_c">${st.cat&&!cats.includes(st.cat)&&st.cat!='__n'?`<option selected>${esc(st.cat)}</option>`:''}${catOpts(cats,st.cat)}<option value="__n" ${st.cat=='__n'?'selected':''}>Nauja rūšis…</option></select></label>
  ${st.cat=='__n'?`<label>Naujos rūšies pavadinimas<input id="bk_nc" value="${esc(st.newCat)}"></label>`:''}
  <label>Kas tai<select id="bk_k">${Object.entries(BK_KIND).map(([k,l])=>`<option value="${k}" ${k==st.kind?'selected':''}>${l}</option>`).join('')}</select></label>
  <label>Kaip dalinti<select id="bk_s">${Object.entries(BK_SPLIT).map(([k,l])=>`<option value="${k}" ${k==st.sp?'selected':''}>${l}</option>`).join('')}</select></label>
  ${st.sp=='who'?`<label>Kam<select id="bk_w">${who.map(n=>`<option ${nz(n)==nz(st.who)?'selected':''}>${esc(n)}</option>`).join('')}</select></label>`:''}</div>
  ${st.sp=='man'?`<div class="pk"><b>Kiek kuriam (pagal sąskaitą)</b><div class="g2" style="margin-top:8px">${PK.map(k=>`<label>${esc(bkKey(k))}<input data-bs="${k}" type="number" step="0.01" min="0" value="${st.split[k]||''}" placeholder="0,00"></label>`).join('')}</div>
   <div class="bar" style="margin:4px 0 0"><span class="note" style="margin:0">Paskirstyta ${eur(ssum())} iš ${eur(v)}${Math.abs(ssum()-v)>0.004?` · <span class="red">liko ${eur(v-ssum())}</span>`:' ✓'}</span><span class="sp"></span>${PK.map(k=>`<button type="button" class="g" onclick="bkAllTo('${k}')">Visa: ${esc(bkKey(k))}</button>`).join('')}<button type="button" class="g" onclick="bkBy5()">Iš 5</button></div></div>`:''}
  ${t.cp?`<label style="display:flex;gap:8px;align-items:center;color:var(--tx)"><input type="checkbox" id="bk_r" style="width:auto;margin:0" ${st.rule?'checked':''} ${st.sp=='man'?'':''}> Visada taip visiems „${esc(t.cp)}“ ${t.a>0?'įplaukoms':'mokėjimams'}${st.sp=='man'?' <small class="mu">(rūšis ir būdas; sumas kiekvienai sąskaitai įvesite atskirai)</small>':''}</label>`:''}
  <div class="g2"><label>Pastaba<input id="bk_note" value="${esc(st.note)}" placeholder="pvz. kam pirkta"></label><label>Dokumentas (nuoroda)<input id="bk_doc" value="${esc(st.doc)}" placeholder="Google Drive nuoroda į sąskaitą"></label>
  ${t.a<0?`<label>Už laikotarpį nuo<input id="bk_perFrom" type="month" value="${esc(st.perFrom)}"></label><label>mėnesių<select id="bk_perN">${[['','1 (šis mėnuo)'],['2','2'],['3','3 (ketvirtis)'],['6','6 (pusmetis)'],['12','12 (metai)']].map(([k,l])=>`<option value="${k}" ${String(st.perN)==k?'selected':''}>${l}</option>`).join('')}</select></label>`:''}</div>
  <div class="bt">${t.ov?'<button class="g" id="bk_x">Grąžinti pagal taisyklę</button><span style="flex:1"></span>':''}<button class="g" onclick="$('#dlg').close()">Atšaukti</button><button id="bk_ok">Išsaugoti</button></div>`;
  ['#bk_c','#bk_s','#bk_k','#bk_w'].forEach(s=>{const e=$(s);if(e)e.onchange=()=>{grab();if(s=='#bk_c'&&st.cat!='__n'){const r=db.bank.rules.find(x=>x.cat==st.cat);if(r){st.kind=r.kind;st.sp=r.sp;st.who=r.who=='*'?'':r.who||''}}draw()}});
  d.querySelectorAll('[data-bs]').forEach(e=>e.oninput=()=>{grab();const n=d.querySelector('.pk .note');if(n)n.innerHTML=`Paskirstyta ${eur(ssum())} iš ${eur(v)}${Math.abs(ssum()-v)>0.004?` · <span class="red">liko ${eur(v-ssum())}</span>`:' ✓'}`});
  window.bkAllTo=k=>{grab();st.split={[k]:v};draw()};window.bkBy5=()=>{grab();const o=spreadW(w5(t.d.slice(0,7)),v);st.split=o;draw()};
  const x=$('#bk_x');if(x)x.onclick=()=>{delete t.ov;delete t.split;save();d.close();render()};
  $('#bk_ok').onclick=()=>{grab();if(st.doc&&!/^https?:\/\//i.test(String(st.doc).trim()))return alert('Dokumento nuoroda turi prasidėti http:// arba https://');const cat=st.cat=='__n'?String(st.newCat||'').trim():st.cat;if(!cat)return alert('Pasirinkite arba įrašykite rūšį.');
   if(st.sp=='man'&&Object.keys(st.split).length&&Math.abs(ssum()-v)>0.004)return alert(`Paskirstyta ${eur(ssum())}, o operacija ${eur(v)}. Sumos turi sutapti (arba palikite visus laukus tuščius).`);
   if(st.sp=='who'&&!bkWho(st.who))return alert('Pasirinkite, kam.');
   const R={cat,kind:st.kind,sp:st.sp,...(st.sp=='who'?{who:st.who}:{})};
   if(st.sp=='man'&&Object.keys(st.split).length)t.split={...st.split};else delete t.split;
   ['note','doc','perFrom','perN'].forEach(k=>{const v=String(st[k]||'').trim();if(v&&!(k=='perN'&&v=='1'))t[k]=v;else delete t[k]});
   if(st.rule&&t.cp){db.bank.rules.unshift({id:'u'+uid(),user:1,dir:t.a>0?'in':'out',f:'cp',p:'^'+t.cp.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$',...R});delete t.ov;logAct('Nauja banko taisyklė',`${t.cp} → ${cat}, ${BK_SPLIT[st.sp]}`)}
   else t.ov=R;
   save();d.close();render();toast(st.rule?`Taisyklė sukurta: visi „${t.cp}“ → ${cat}.`:'Išsaugota.')}};
 d.onclose=null;draw();d.showModal()}
/* CAMT053 failo skaitymas */
function bkParse(txt){const x=new DOMParser().parseFromString(txt,'application/xml');if(x.getElementsByTagName('parsererror').length)throw new Error('xml');
 const g=(e,n)=>{const r=e&&e.getElementsByTagName(n)[0];return r?r.textContent.trim():''};
 /* CAMT053 (Stmt – dienos/laikotarpio išrašas) ir CAMT052 (Rpt – išrašas iki šios akimirkos, be galutinio likučio) */
 const S=[...x.getElementsByTagName('Stmt'),...x.getElementsByTagName('Rpt')];if(!S.length)throw new Error('stmt');const out={tx:[],stmts:[]};
 S.forEach(s=>{const bal={};[...s.getElementsByTagName('Bal')].forEach(b=>{let v=+g(b,'Amt');if(g(b,'CdtDbtInd')=='DBIT')v=-v;bal[g(b,'Cd')]={v,d:g(b,'Dt')}});
  const op=bal.OPBD||bal.OPAV||{},cl=bal.CLBD||bal.CLAV||{};
  const st={iban:g(s,'IBAN'),from:g(s,'FrDtTm').slice(0,10),to:g(s,'ToDtTm').slice(0,10),open:op.v,close:cl.v,closeD:cl.d,n:0,sum:0};
  [...s.getElementsByTagName('Ntry')].forEach(n=>{const cr=g(n,'CdtDbtInd')=='CRDT';let a=+g(n,'Amt');if(!cr)a=-a;a=Math.round(a*100)/100;
   const rp=n.getElementsByTagName('RltdPties')[0],p=rp&&rp.getElementsByTagName(cr?'Dbtr':'Cdtr')[0],cp=p?g(p,'Nm'):'';
   const r=([...n.getElementsByTagName('Ustrd')].map(u=>u.textContent.trim()).join(' ')||(g(n,'Ref')?'Įmokos kodas '+g(n,'Ref'):'')).replace(/\s+/g,' ');
   const d=g(n.getElementsByTagName('BookgDt')[0],'Dt'),id=g(n,'TxId')||g(n,'AcctSvcrRef');
   out.tx.push({k:id||(d+'|'+a+'|'+r.slice(0,60)),d,a,cp,fam:g(n.getElementsByTagName('Fmly')[0],'Cd'),r:r.slice(0,220)});st.n++;st.sum=Math.round((st.sum+a)*100)/100});
  if(st.close==null&&st.open!=null){st.close=Math.round((st.open+st.sum)*100)/100;st.closeD=st.to;st.est=1}
  out.stmts.push(st)});
 return out}
function bkImport(f){if(!f)return;const rd=new FileReader();rd.onload=()=>{let X;try{X=bkParse(rd.result)}catch(e){return alert('Nepavyko perskaityti failo. Įkelkite Artea išrašą formatu ISO20022 CAMT053 arba CAMT052 (.xml).')}
 const have=new Set(db.bank.tx.map(t=>t.k)),N=X.tx.filter(t=>!have.has(t.k)),bad=X.stmts.filter(s=>s.open!=null&&s.close!=null&&Math.abs(s.open+s.sum-s.close)>0.01);
 const s0=X.stmts[0]||{};if(!N.length)return alert(`Visos šio išrašo operacijos (${X.tx.length}) jau įkeltos. Nieko nepridėta.`);
 ask(`Išrašas ${s0.from} – ${s0.to}${s0.iban?' ('+s0.iban+')':''}.\nBus PRIDĖTA ${N.length} naujų operacijų${X.tx.length>N.length?`, ${X.tx.length-N.length} jau buvo įkeltos ir bus praleistos`:''}.\nLikutis išrašo pabaigoje: ${eur(s0.close)}.${bad.length?'\n\n⚠ Išrašo likučiai nesutampa su operacijų suma. Patikrinkite, ar failas pilnas.':''}\n\nEsami duomenys nekeičiami. Prieš pridedant bus išsaugota atsarginė kopija.`,()=>{
  backup();const RK={};db.bank.tx=db.bank.tx.filter(t=>{if(!t.man)return true;const n=N.find(n=>!n.from_man&&n.d==t.d&&Math.abs(n.a-t.a)<0.005);if(!n)return true;n.from_man=1;RK[t.k]=n.k;['ov','split','note','zmat','vis','sug'].forEach(f=>{if(t[f]!=null&&n[f]==null)n[f]=t[f]});return false});N.forEach(n=>delete n.from_man);
  /* Ranka įvestą operaciją pakeitus tikra, su ja susietos sąskaitos perkeliamos ant tikrosios operacijos */
  db.invoices.forEach(i=>{if(i.bk&&i.bk.some(k=>RK[k]))i.bk=i.bk.map(k=>RK[k]||k)});db.ap.forEach(a=>{if(a.bk&&RK[a.bk])a.bk=RK[a.bk]});db.bank.tx.push(...N);setTimeout(()=>{const n=apMatch(),c=invMatch();if(n||c){save();render();toast([c?c+' klientų sąsk. pažymėta apmokėta':'',n?n+' tiekėjų sąsk. pažymėta apmokėta':''].filter(Boolean).join(', ')+' pagal banko išrašą.')}},50);X.stmts.forEach(s=>{/* tas pats laikotarpis (pvz. tos pačios dienos išrašas iki šios akimirkos) – senesnis įrašas pakeičiamas naujesniu */const i=db.bank.stmts.findIndex(o=>o.iban==s.iban&&o.from==s.from&&o.to==s.to);if(i<0)db.bank.stmts.push(s);else if((s.n||0)>=(db.bank.stmts[i].n||0))db.bank.stmts[i]=s});
  db.bank.tx.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);logAct('Įkeltas banko išrašas',`${s0.from} – ${s0.to}: pridėta ${N.length} operacijų`);bper='';save();render();toast(`Pridėta ${N.length} banko operacijų.`)},'Pridėti')};rd.readAsText(f)}

/* ---- Kuras pagal korteles (Rotada savitarna) ----
   Duomenys: kortelė (paskutiniai 5 skaitmenys), pusmėnesis (a – 1–15 d., b – 16–pabaiga), litrai, suma be PVM, su PVM, pylimų sk.
   Rotados sąskaitos išrašomos du kartus per mėnesį, todėl banko mokėjimas dalinamas pagal pusmėnesį prieš mokėjimo datą */
let FUEL_SEED={ver:0,at:"",cards:{},rows:[]};
const fuelWho=c=>db.fuel.cards[c]||'';
function fuelPer(d){const day=+d.slice(8,10),m=d.slice(0,7);return day<=15?mAdd(m,-1)+'b':m+'a'}
function fuelAlloc(d,v,fp){const per=fp||fuelPer(d),L=(db.fuel&&db.fuel.rows||[]).filter(r=>r[1]==per);if(!L.length)return {'':v};
 const W={};L.forEach(r=>{const k=bkWho(fuelWho(r[0]))||'';W[k]=(W[k]||0)+r[4]});return spreadW(W,v)}
/* ---- Telia: sąskaita dalinama pagal numerius ----
   who: numeris → asmuo; '*4' – lygiai Matui, Tadui, Vitoldui ir Mečislovui. Mokėjimas priskiriamas sąskaitai su ta pačia suma,
   kitaip – praėjusio mėnesio sąskaitai; dalys proporcingos sąskaitos eilutėms. */
let TEL_SEED={ver:0,at:"",who:{},lbl:{},rows:[]};
const TEL4=['Matas','Tadas','Vitoldas','Mečislovas'];
function telInv(d,v,tp){const R=(db.tel&&db.tel.rows)||[];if(tp)return R.find(r=>r[0]==tp);
 const prev=R.filter(r=>r[0]<d.slice(0,7)).sort((a,b)=>a[0]<b[0]?1:-1);return prev.find(r=>Math.abs(r[2]-v)<0.011)||prev.find(r=>r[0]==mAdd(d.slice(0,7),-1))}
function telW(r){const W={},add=(k,x)=>{W[k]=(W[k]||0)+x};Object.entries(r[4]).forEach(([n,x])=>{const w=(db.tel.who||{})[n];
  if(w=='*4')TEL4.forEach(p=>add(bkWho(p)||'',x/4));else add(bkWho(w||'')||'',x)});return W}
function telAlloc(d,v,tp){const r=telInv(d,v,tp);return r?spreadW(telW(r),v):{'':v}}
function seedTel(){db.tel=db.tel||{who:{},lbl:{},rows:[]};db.flags=db.flags||{};
 if((db.tel.ver||0)<TEL_SEED.ver){Object.assign(db.tel.who,TEL_SEED.who);Object.assign(db.tel.lbl,TEL_SEED.lbl);db.tel.rows=db.tel.rows.filter(r=>!TEL_SEED.rows.some(x=>x[0]==r[0])).concat(TEL_SEED.rows).sort((a,b)=>a[0]<b[0]?-1:1);db.tel.at=TEL_SEED.at;db.tel.ver=TEL_SEED.ver}
 if(!db.flags.telRule){(db.bank&&db.bank.rules||[]).forEach(r=>{if(r.p=='Telia'&&r.sp=='man')r.sp='tel'});db.flags.telRule=1}}
function telHtml(){const R=((db.tel&&db.tel.rows)||[]).filter(r=>r[0].startsWith(fuelY));if(!R.length)return '';
 const M=[...Array(12)].map((_,i)=>fuelY+'-'+String(i+1).padStart(2,'0')),P={};
 R.forEach(r=>{const W=telW(r);Object.entries(W).forEach(([k,x])=>{P[k]=P[k]||{};P[k][r[0]]=(P[k][r[0]]||0)+x})});
 const tot=k=>Object.values(P[k]).reduce((a,b)=>a+b,0),all=R.reduce((a,r)=>a+r[2],0),ks=Object.keys(P).sort((a,b)=>tot(b)-tot(a));
 const nums=Object.keys(db.tel.lbl||{}),nv=(n,m)=>{const r=R.find(r=>r[0]==m);return r&&r[4][n]||0};
 return `<h3 style="margin:20px 0 8px">Telia pagal numerius, ${fuelY} m.</h3><div class="wrap"><table><tr><th>Kam tenka</th>${M.map(m=>`<th class="r">${MS[+m.slice(5)-1]}</th>`).join('')}<th class="r">Iš viso</th><th class="r">Dalis</th></tr>
 ${ks.map(k=>`<tr><td>${esc(bkKey(k))}</td>${M.map(m=>`<td class="r nw">${P[k][m]?Math.round(P[k][m]):''}</td>`).join('')}<td class="r nw"><b>${eur(tot(k))}</b></td><td class="r">${(tot(k)/all*100).toFixed(1).replace('.',',')} %</td></tr>`).join('')}
 <tr><td><b>Sąskaitos</b></td>${M.map(m=>{const r=R.find(r=>r[0]==m);return `<td class="r nw"><b>${r?Math.round(r[2]):''}</b></td>`}).join('')}<td class="r nw"><b>${eur(all)}</b></td><td></td></tr>
 <tr><td colspan="15" class="mu" style="padding-top:10px">Pagal numerius:</td></tr>
 ${nums.filter(n=>R.some(r=>r[4][n])).map(n=>`<tr><td><small>${esc(db.tel.lbl[n])}</small></td>${M.map(m=>{const x=nv(n,m);return `<td class="r nw"><small>${x?x.toFixed(2).replace('.',','):''}</small></td>`}).join('')}<td class="r nw"><small>${eur(R.reduce((a,r)=>a+(r[4][n]||0),0))}</small></td><td></td></tr>`).join('')}
 </table></div><p class="note">Duomenys iš Telia savitarnos (verslo sutartis 541452), atnaujinta ${esc(db.tel.at||'')}. Telia mokėjimai banke dalinami pagal tai automatiškai: mokėjimas priskiriamas tos pačios sumos sąskaitai, kitaip – praėjusio mėnesio sąskaitai.</p>`}
let fuelY='',fuelVat='g';
function fuelHtml(){const R=(db.fuel&&db.fuel.rows)||[];if(!R.length)return '';
 const ys=[...new Set(R.map(r=>r[1].slice(0,4)))].sort();if(!ys.includes(fuelY))fuelY=ys[ys.length-1];
 const L=R.filter(r=>r[1].startsWith(fuelY)),ix=fuelVat=='g'?4:3,P=[...new Set(Object.values(db.fuel.cards))],M=[...Array(12)].map((_,i)=>fuelY+'-'+String(i+1).padStart(2,'0'));
 const v=(p,m)=>L.filter(r=>fuelWho(r[0])==p&&(!m||r[1].startsWith(m))).reduce((x,r)=>x+r[ix],0),lt=p=>L.filter(r=>fuelWho(r[0])==p).reduce((x,r)=>x+r[2],0),tot=L.reduce((x,r)=>x+r[ix],0);
 const ul=L.filter(r=>!fuelWho(r[0]));
 return `<h3 style="margin:20px 0 8px">Kuras pagal korteles (Rotada)</h3>
 <div class="bar"><select onchange="fuelY=this.value;render()">${ys.map(y=>`<option ${y==fuelY?'selected':''}>${y}</option>`).join('')}</select><select onchange="fuelVat=this.value;render()"><option value="g" ${fuelVat=='g'?'selected':''}>Su PVM</option><option value="n" ${fuelVat=='n'?'selected':''}>Be PVM</option></select><span class="note" style="margin:0">Duomenys iš Rotados savitarnos, atnaujinta ${esc(db.fuel.at||'')}. Rotados mokėjimai banke dalinami pagal tai automatiškai.</span></div>
 <div class="wrap"><table><tr><th>Kas</th>${M.map(m=>`<th class="r">${MS[+m.slice(5)-1]}</th>`).join('')}<th class="r">Iš viso</th><th class="r">Litrų</th><th class="r">Dalis</th></tr>
 ${P.map(p=>`<tr><td>${esc(p)} <small class="mu">${Object.entries(db.fuel.cards).filter(([c,w])=>w==p).map(([c])=>c).join(', ')}</small></td>${M.map(m=>{const x=v(p,m);return `<td class="r nw">${x?Math.round(x):''}</td>`}).join('')}<td class="r nw"><b>${eur(v(p))}</b></td><td class="r nw">${Math.round(lt(p))}</td><td class="r nw">${tot?(v(p)/tot*100).toFixed(1).replace('.',',')+' %':''}</td></tr>`).join('')}
 <tr class="tot"><th>Iš viso</th>${M.map(m=>{const x=L.filter(r=>r[1].startsWith(m)).reduce((a,r)=>a+r[ix],0);return `<th class="r nw">${x?Math.round(x):''}</th>`}).join('')}<th class="r nw">${eur(tot)}</th><th class="r nw">${Math.round(L.reduce((a,r)=>a+r[2],0))}</th><th></th></tr></table></div>
 ${ul.length?`<p class="note red">Nepriskirtos kortelės: ${[...new Set(ul.map(r=>r[0]))].join(', ')}</p>`:''}
 ${telHtml()}
 ${foodHtml()}`}
/* Maitinimas (Maistas dabar ir kt.): pagal banko mokėjimus, rūšis „Maitinimas“ */
function foodHtml(){const T=(db.bank&&db.bank.tx||[]).filter(t=>t.a<0&&t.d.startsWith(fuelY)&&(bkRule(t)||{}).cat=='Maitinimas');if(!T.length)return '';
 const M=[...Array(12)].map((_,i)=>fuelY+'-'+String(i+1).padStart(2,'0')),s=m=>T.filter(t=>t.d.startsWith(m)).reduce((x,t)=>x-t.a,0),tot=T.reduce((x,t)=>x-t.a,0);
 return `<h3 style="margin:20px 0 8px">Maitinimas, ${fuelY} m. (pagal banko mokėjimus)</h3><div class="wrap"><table><tr><th></th>${M.map(m=>`<th class="r">${MS[+m.slice(5)-1]}</th>`).join('')}<th class="r">Iš viso</th><th class="r">Vid. per mėn.</th></tr>
 <tr><td>Sumokėta</td>${M.map(m=>{const x=s(m);return `<td class="r nw">${x?Math.round(x):''}</td>`}).join('')}<td class="r nw"><b>${eur(tot)}</b></td><td class="r nw">${eur(tot/Math.max(1,new Set(T.map(t=>t.d.slice(0,7))).size))}</td></tr></table></div>
 <p class="note">Kam tenka maitinimo išlaidos, žr. lentelėje „Išlaidos pagal dalis“ (rūšis „Maitinimas“). Jei Maistas dabar sąskaitose nurodo, kas valgė, tą galime įvesti tiksliau.</p>`}
/* ---- Išlaidos: kiek kainuoja mėnuo ir metai ----
   Šaltiniai: tiekėjų sąskaitos (pagal sąskaitos datą) ir banko išlaidos, kurioms sąskaitos neįvestos (pagal mokėjimo datą).
   Banko mokėjimas, susietas su įvesta sąskaita, antrą kartą neskaičiuojamas. Rivilės skolų likučiai neskaičiuojami (jų mokėjimai – iš banko). */
let exY='',exBy='grp',exCat='',exFix=false,exSel=null,exM='';
/* ---- Išlaidų grupės: rūšys sugrupuotos ataskaitoms (saugomi rūšių pavadinimai nekeičiami) ---- */
const CAT_GROUPS=[['Gamyba',['Medžiagos','Laboratorijos įranga ir remontas','Atliekų tvarkymas']],['Patalpos',['Nuoma ir komunaliniai','Valymas','Ūkio prekės','Baldai ir įranga']],
 ['Darbuotojai',['Darbuotojų algos','Žanetos alga','Maitinimas']],['Mokesčiai',['Mokesčiai (VMI)','Sodra ir PSD','Pelno mokestis']],
 ['Transportas',['Kuras','Lizingas: Audi A6','Lizingas: Volvo XC60','Automobilių remontas','Draudimas']],['Ryšys ir programos',['Telia','Programos']],
 ['Paskolos ir bankas',['Paskola Ebitum','Paskola Dabrika','Lizingas: staklės Roland','Banko mokesčiai']],['Kita',['Kita','MB Smilefactor Lab','Mokėjimo kortelė (Matas)']]];
const catGroup=c=>c=='Nepriskirta'?'Nepriskirta':(CAT_GROUPS.find(g=>g[1].includes(c))||['Kita'])[0];
/* rūšių sąrašas su grupėmis (<optgroup>) pasirinkimui */
function catOpts(cats,sel){const G={};cats.forEach(c=>{const g=catGroup(c);(G[g]=G[g]||[]).push(c)});const O=CAT_GROUPS.map(g=>g[0]).concat(Object.keys(G).filter(g=>!CAT_GROUPS.some(x=>x[0]==g)));
 return O.filter(g=>G[g]).map(g=>`<optgroup label="${esc(g)}">${G[g].map(c=>`<option ${c==sel?'selected':''}>${esc(c)}</option>`).join('')}</optgroup>`).join('')}
/* „Už laikotarpį“: išlaida išskaidoma per n mėnesių nuo pf (tik ataskaitoms ir vidurkiams; balansas lieka pagal mokėjimo datą) */
function perMonths(d,pf,n){n=Math.max(1,Math.min(24,+n||1));const f=/^\d{4}-\d{2}$/.test(pf||'')?pf:d.slice(0,7);return [...Array(n)].map((_,i)=>mAdd(f,i))}
function perPush(out,r,pf,n){const M=perMonths(r.d,pf,n);if(M.length==1&&M[0]==r.d.slice(0,7)){r.m=M[0];out.push(r);return}
 M.forEach((m,i)=>{const k=1/M.length;out.push({...r,m,v:r.v*k,al:Object.fromEntries(Object.entries(r.al).map(([a,b])=>[a,b*k])),part:(i+1)+'/'+M.length})})}
function expRows(){BKSAL=null;const out=[],linked=new Set((db.ap||[]).filter(a=>a.bk&&!a.open).map(a=>a.bk));
 (db.bank&&db.bank.tx||[]).forEach(t=>{if(t.a>=0||linked.has(t.k))return;const R=bkRule(t);if(R&&R.kind!='exp')return;perPush(out,{d:t.d,cat:R?R.cat:'Nepriskirta',v:-t.a,al:bkAlloc(t),src:'bankas',txt:t.cp,note:t.note||'',doc:t.doc||'',k:t.k},t.perFrom,t.perN)});
 (db.ap||[]).forEach(a=>{if(a.open||a.sp=='fuel')return;perPush(out,{d:a.date,cat:a.cat||'Kita',v:+a.total||0,al:bkAlloc(apT(a)),src:'sąskaita',txt:a.sup+' '+a.no,note:a.note||'',doc:a.doc||'',ap:a.id},a.perFrom,a.perN)});
 return out}
/* ---- Senų (iki Žanetos balanso) nepriskirtų mokėjimų pasiūlymai: pagal to paties gavėjo/tiekėjo naujausią priskirtą mokėjimą ar sąskaitą ---- */
const SUG_TO='2026-11';
function expSug(){BKSAL=null;const nk=x=>nz(x).replace(/\b(uab|ab|mb|vsi|vi|ii|ua|uzdaroji akcine bendrove)\b/g,'').replace(/[^a-z0-9ąčęėįšųūž ]/g,' ').replace(/\s+/g,' ').trim();
 const fw=x=>(nk(x).split(' ').find(w=>w.length>=4)||''),lev=(a,b)=>{if(Math.abs(a.length-b.length)>2)return 9;const D=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=D[0];D[0]=i;for(let j=1;j<=b.length;j++){const t=D[j];D[j]=Math.min(D[j]+1,D[j-1]+1,p+(a[i-1]==b[j-1]?0:1));p=t}}return D[b.length]};
 const H=[];(db.bank&&db.bank.tx||[]).forEach(t=>{if(t.a>=0||bkUn(t))return;const R=bkRule(t);if(!R||R.kind!='exp')return;H.push({n:nk(t.cp),w:fw(t.cp),d:t.d,cat:R.cat,al:bkAlloc(t),src:'banko mokėjimą'})});
 (db.ap||[]).forEach(a=>{if(a.open)return;const al=bkAlloc(apT(a));if(al[''])return;H.push({n:nk(a.sup),w:fw(a.sup),d:a.date,cat:a.cat,al,src:'sąskaitą '+(a.no||'')})});
 const L=(db.bank&&db.bank.tx||[]).filter(t=>t.a<0&&t.d<SUG_TO&&bkUn(t)&&!['int','pay','inc'].includes((bkRule(t)||{}).kind)&&!['fuel','tel'].includes((bkRule(t)||{}).sp));
 return L.map(t=>{const R=bkRule(t),n=nk(t.cp),w=fw(t.cp),v=-t.a;let C=H.filter(h=>h.n==n);if(!C.length&&w.length>=5)C=H.filter(h=>h.w.length>=5&&lev(h.w,w)<=2);
  C.sort((a,b)=>Math.abs(new Date(a.d)-new Date(t.d))-Math.abs(new Date(b.d)-new Date(t.d)));const h=C[0];
  const cat=R?R.cat:h?h.cat:'';let split=null;
  /* EBITUM paskola: įmoką moka dalininkai paeiliui (Žanetos grafikas), o ne kaip artimiausia įmoka */
  if(/ebitum/i.test(t.cp)&&v>1000){const L=loanRows().find(r=>r.paid==t.d);if(L&&bkWho(L.who))return {t,v,cat:cat||'Paskola Ebitum',split:{[bkWho(L.who)]:v},src:`EBITUM grafikas: ${L.n}-a įmoka – ${L.who}`,full:true}}
  if(h){const s=Object.entries(h.al).filter(([k,x])=>k&&x>0),S=s.reduce((a,[,x])=>a+x,0);if(S>0){split={};s.forEach(([k,x])=>split[k]=Math.round(v*x/S*100)/100);const d=Math.round((v-Object.values(split).reduce((a,b)=>a+b,0))*100)/100;if(d){const big=Object.keys(split).sort((a,b)=>split[b]-split[a])[0];split[big]=Math.round((split[big]+d)*100)/100}}}
  return {t,v,cat,split,src:h?`kaip ${h.d} ${h.src}`:'',full:!!(cat&&split)}}).sort((a,b)=>a.t.d<b.t.d?1:-1)}
function vExpFix(){const L=expSug();if(!exSel)exSel=new Set(L.filter(x=>x.full).map(x=>x.t.k));const sel=L.filter(x=>x.full&&exSel.has(x.t.k)),nf=L.filter(x=>!x.full);
 return `<div class="bar"><button class="g" onclick="exFix=false;render()">← Atgal į išlaidas</button><span class="sp"></span><button ${sel.length?'':'disabled'} onclick="expSugApply()">Patvirtinti pažymėtus (${sel.length}, ${eur(sel.reduce((a,x)=>a+x.v,0))})</button></div>
 <p class="note">Tai mokėjimai iki ${SUG_TO} (iki Žanetos balanso pradžios), kuriems trūksta išlaidų rūšies arba nenurodyta, kieno išlaida. Programa pasiūlė pagal tą patį gavėją: kaip buvo priskirtas artimiausias jo mokėjimas ar sąskaita. Peržiūrėkite, nuimkite varnelę nuo netinkamų ir spauskite „Patvirtinti“. Kas be pasiūlymo – priskirkite mygtuku „Keisti“. Balanso nuo ${SUG_TO} tai nekeičia.</p>
 <div class="wrap big"><table><tr><th>${allCk(L.filter(x=>x.full),x=>exSel.has(x.t.k),'expSelAll()')}</th><th>Data</th><th>Gavėjas</th><th>Paskirtis</th><th class="r">Suma</th><th>Siūloma rūšis</th><th>Siūloma: kieno</th><th>Pagal ką</th><th></th></tr>
 ${L.map(x=>`<tr class="${x.full?'':'mu'}"><td>${x.full?`<input type="checkbox" style="width:auto" ${exSel.has(x.t.k)?'checked':''} onchange="exSel[this.checked?'add':'delete']('${esc(x.t.k)}');render()">`:''}</td><td class="nw">${x.t.d}</td><td class="w">${esc(x.t.cp||'—')}</td><td class="tx"><small>${esc((x.t.r||'').slice(0,70))}</small></td><td class="r nw">${eur(x.v)}</td>
  <td class="w">${x.cat?esc(x.cat)+`<br><small class="mu">${esc(catGroup(x.cat))}</small>`:'<span class="red">nėra pasiūlymo</span>'}</td><td class="w"><small>${x.split?Object.entries(x.split).map(([k,v])=>esc(bkKey(k))+' '+eur(v)).join(', '):'<span class="red">nėra pasiūlymo</span>'}</small></td><td><small class="mu">${esc(x.src)}</small></td><td class="r"><button class="g" onclick="bkEdit('${esc(x.t.k)}')">Keisti</button></td></tr>`).join('')}</table></div>
 <p class="cap">Iš viso ${L.length}: su pilnu pasiūlymu ${L.length-nf.length}, be pasiūlymo ${nf.length} (${eur(nf.reduce((a,x)=>a+x.v,0))}) – tai dažniausiai vienkartiniai ar asmeniniai pirkiniai, juos reikia priskirti ranka.</p>`}
function expSelAll(){const L=expSug().filter(x=>x.full);if(L.every(x=>exSel.has(x.t.k)))exSel.clear();else L.forEach(x=>exSel.add(x.t.k));render()}
function expSugApply(){const L=expSug().filter(x=>x.full&&exSel.has(x.t.k));if(!L.length)return;
 ask(`Patvirtinti ${L.length} pasiūlymų (${eur(L.reduce((a,x)=>a+x.v,0))})?\n\nKiekvienam mokėjimui bus įrašyta rūšis ir kieno išlaida. Bet kurį vėliau galėsite pakeisti mygtuku „Keisti“ arba grąžinti „Grąžinti pagal taisyklę“. Jei dar nepasidarėte – pirmiausia ☰ Meniu → „Atsarginė kopija“.`,()=>{
  L.forEach(x=>{const R=bkRule(x.t);if(!(R&&R.kind=='exp'&&R.sp=='man'&&R.cat==x.cat&&!x.t.ov))x.t.ov={cat:x.cat,kind:'exp',sp:'man'};x.t.split={...x.split};x.t.sug=today()});
  logAct('Patvirtinti senų išlaidų pasiūlymai',`${L.length} mokėjimų, ${eur(L.reduce((a,x)=>a+x.v,0))}`);exSel=null;save();render();toast(`Priskirta ${L.length} mokėjimų.`)},'Patvirtinti')}
function vExp(){const A=expRows(),ys=[...new Set(A.map(x=>x.d.slice(0,4)))].sort();if(!ys.length)return '<div class="wrap"><div class="empty">Išlaidų dar nėra. Įkelkite banko išrašą (skiltis „Bankas“) arba įveskite tiekėjų sąskaitas (skiltis „Mokėti tiekėjams“).</div></div>';
 if(!ys.includes(exY))exY=ys.includes(today().slice(0,4))?today().slice(0,4):ys[ys.length-1];if(exFix)return vExpFix();const Y=A.filter(x=>x.m.startsWith(exY)),M=[...Array(12)].map((_,i)=>exY+'-'+String(i+1).padStart(2,'0'));
 const cm=today().slice(0,7),last=exY==today().slice(0,4)?cm:exY+'-12',full=M.filter(m=>m<last&&Y.some(x=>x.m==m)),nFull=Math.max(1,full.length);
 const tot=L=>L.reduce((a,x)=>a+x.v,0),Ym=m=>Y.filter(x=>x.m==m);
 /* eilutės: rūšys arba dalys */
 let rows;if(exBy=='cat'||exBy=='grp'){const C={},key=x=>exBy=='grp'?catGroup(x.cat):x.cat;Y.forEach(x=>{(C[key(x)]=C[key(x)]||[]).push(x)});rows=Object.entries(C).map(([k,L])=>({k,lab:k,sub:exBy=='cat'?catGroup(k):[...new Set(L.map(x=>x.cat))].join(', '),f:m=>tot(L.filter(x=>!m||x.m==m)),fa:m=>tot(L.filter(x=>full.includes(x.m)))}))}
 else{const K={};Y.forEach(x=>Object.keys(x.al).forEach(k=>K[k]=1));rows=Object.keys(K).map(k=>({k,lab:bkKey(k),f:m=>Y.filter(x=>!m||x.m==m).reduce((a,x)=>a+(x.al[k]||0),0),fa:()=>Y.filter(x=>full.includes(x.m)).reduce((a,x)=>a+(x.al[k]||0),0)}))}
 rows.sort((a,b)=>b.f()-a.f());
 const yt=tot(Y),avg=tot(Y.filter(x=>full.includes(x.d.slice(0,7))))/nFull,thisM=tot(Ym(cm)),prevM=tot(Ym(mAdd(cm,-1)));
 const cell=v=>v?Math.round(v).toLocaleString('lt-LT'):'';
 const det=exM?Ym(exM).sort((a,b)=>b.v-a.v):exCat?Y.filter(x=>exBy=='cat'?x.cat==exCat:exBy=='grp'?catGroup(x.cat)==exCat:(x.al[exCat]||0)>0).sort((a,b)=>a.d<b.d?1:-1):[];
 return `<div class="bar"><select onchange="exY=this.value;exCat='';render()">${ys.map(y=>`<option ${y==exY?'selected':''}>${y}</option>`).join('')}</select>
 <span class="chips"><button class="chip ${exBy=='grp'?'on':''}" onclick="exBy='grp';exCat='';render()">Pagal grupes</button><button class="chip ${exBy=='cat'?'on':''}" onclick="exBy='cat';exCat='';render()">Pagal išlaidų rūšis</button><button class="chip ${exBy=='part'?'on':''}" onclick="exBy='part';exCat='';render()">Pagal dalininkus (kieno išlaida)</button></span></div>
 ${(()=>{const U=Y.filter(x=>x.cat=='Nepriskirta'),N=Y.filter(x=>x.cat!='Nepriskirta'&&x.al['']);return U.length||N.length?`<p class="note red" style="margin:0 0 10px">${exY} m. neužbaigta: ${U.length?`<b>${U.length}</b> mokėjimų (${eur(tot(U))}) be išlaidų rūšies`:''}${U.length&&N.length?', ':''}${N.length?`<b>${N.length}</b> mokėjimų (${eur(N.reduce((a,x)=>a+x.al[''],0))}) niekam nepriskirta`:''}. Kol nesutvarkyta, sumos ir vidurkiai netikslūs. ${expSug().length?`<button class="g" onclick="exFix=true;exSel=null;render()">Peržiūrėti programos pasiūlymus (${expSug().length})</button>`:`<a href="#" onclick="tab='bank';bper='${exY}';bf='1';bcat='';render();return false">Sutvarkyti skiltyje „Bankas“ →</a>`}</p>`:''})()}
 <div class="cards"><div><b>${eur(yt)}</b><span>${exY} m. išlaidos iš viso</span></div><div><b>${eur(avg)}</b><span>Vidutiniškai per mėnesį (${full.length} pilni mėn.)</span></div>${exY==today().slice(0,4)?`<div class="clk ${exM==mAdd(cm,-1)?'on':''}" onclick="exM=exM=='${mAdd(cm,-1)}'?'':'${mAdd(cm,-1)}';exCat='';render()"><b>${eur(prevM)}</b><span>Praėjęs mėnuo</span></div><div class="clk ${exM==cm?'on':''}" onclick="exM=exM=='${cm}'?'':'${cm}';exCat='';render()"><b>${eur(thisM)}</b><span>Šis mėnuo (iki šiandien)</span></div>`:''}</div>
 <div class="wrap"><table><tr><th>${exBy=='grp'?'Išlaidų grupė':exBy=='cat'?'Išlaidų rūšis':'Kieno išlaida'}</th>${M.map(m=>`<th class="r">${MS[+m.slice(5)-1]}</th>`).join('')}<th class="r">Iš viso</th><th class="r">Vid. / mėn.</th><th class="r">Dalis</th></tr>
 ${rows.map(r=>`<tr class="${exCat==r.k?'on':''}"><td class="w"><a href="#" onclick="exM='';exCat=exCat==${esc(JSON.stringify(r.k))}?'':${esc(JSON.stringify(r.k))};render();return false" class="${r.k==''||r.k=='Nepriskirta'?'red':''}">${esc(r.lab)}</a>${r.sub?`<br><small class="mu">${esc(r.sub)}</small>`:''}</td>${M.map(m=>`<td class="r nw">${cell(r.f(m))}</td>`).join('')}<td class="r nw"><b>${eur(r.f())}</b></td><td class="r nw">${eur(r.fa()/nFull)}</td><td class="r nw">${yt?(r.f()/yt*100).toFixed(1).replace('.',',')+' %':''}</td></tr>`).join('')}
 <tr class="tot"><th>Iš viso</th>${M.map(m=>`<th class="r nw">${cell(tot(Ym(m)))}</th>`).join('')}<th class="r nw">${eur(yt)}</th><th class="r nw">${eur(avg)}</th><th></th></tr></table></div>
 <p class="note" style="margin-top:6px">Spauskite eilutę, kad pamatytumėte jos įrašus. Vidurkis skaičiuojamas iš pilnų mėnesių, kuriuose yra duomenų. Šaltiniai: įvestos tiekėjų sąskaitos (pagal sąskaitos datą) ir banko išlaidos, kurioms sąskaitos neįvestos (pagal mokėjimo datą); susieti mokėjimai antrą kartą neskaičiuojami. Išmokos dalininkams ir vidiniai pervedimai čia neįeina. Jei prie išlaidos nurodytas laikotarpis „Už laikotarpį“, ji išskaidoma per tuos mėnesius (balansas – vis tiek pagal mokėjimo datą).</p>
 ${exCat?'':fuelHtml()}
 ${exCat||exM?`<h3 style="margin:16px 0 8px">${exM?esc(mLabel(exM))+' – visos išlaidos':esc(exBy=='part'?bkKey(exCat):exCat)}: ${det.length} įraš., ${eur(det.reduce((a,x)=>a+x.v,0))} <button class="g" onclick="exM='';exCat='';render()">Uždaryti ✕</button></h3><div class="wrap"><table><tr><th>Data</th><th>Tiekėjas / gavėjas</th><th>Šaltinis</th>${exBy!='cat'||exM?'<th>Išlaidų rūšis</th>':''}<th class="r">Suma</th><th>Kieno išlaida</th><th></th></tr>${det.slice(0,300).map(x=>`<tr><td class="nw">${x.d}${x.part?`<br><small class="mu">${x.m} (${x.part})</small>`:''}</td><td class="w">${esc(x.txt||'')}${x.note?`<br><small class="mu">${esc(x.note)}</small>`:''}${x.doc?` <a href="${esc(x.doc)}" target="_blank" rel="noopener" title="Dokumentas">📎</a>`:''}</td><td>${x.src}</td>${exBy!='cat'||exM?`<td>${esc(x.cat)}</td>`:''}<td class="r nw">${eur(exBy=='part'&&!exM?x.al[exCat]:x.v)}</td><td class="w"><small>${Object.entries(x.al).map(([k,v])=>esc(bkKey(k))+' '+eur(v)).join(', ')}</small></td><td class="r"><button class="g" onclick="${x.ap?`apEdit('${x.ap}')`:`bkEdit('${esc(x.k)}')`}">Keisti</button></td></tr>`).join('')}</table></div>`:''}`}
