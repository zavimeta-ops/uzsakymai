/* ---- Mokėtinos: tiekėjų sąskaitos ----
   Įvedama gavus sąskaitą: matosi, kiek ir kada mokėti. Įkėlus banko išrašą, apmokėjimas randamas pagal sumą ir tiekėją,
   o banko operacijai priskiriama sąskaitos rūšis ir paskirstymas dalims. Eksportas Žanetai – į Rivilę. */
let SUP0=[];
let AP_OPEN=[];
/* Rivilės tiekėjų skolos 2026-11-26 (ataskaita „Suminės skolos“): įkeliamos vieną kartą kaip neapmokėti likučiai.
   Žanetai neeksportuojamos – Rivilėje jos jau yra */
function apOpenLoad(){const D='2026-11-26',tot=AP_OPEN.reduce((x,r)=>x+r[1],0);
 ask(`Bus PRIDĖTA ${AP_OPEN.length} tiekėjų skolų iš Rivilės (${D}), iš viso ${eur(tot)}.\nKiekviena įvedama kaip vienas neapmokėtas likutis. Jos nebus eksportuojamos Žanetai, nes Rivilėje jau yra.\nApmokėjimai po ${D} bus surasti banke, jei suma sutaps; kitus pažymėsite „Apmokėta“ patys.\n\nEsami duomenys nekeičiami.`,()=>{
  AP_OPEN.forEach(([code,amt,cat,sp])=>{const s=db.sup.find(x=>x.code==code)||{name:code};if(db.ap.some(a=>a.open&&a.code==code))return;if(code=='165812922'&&db.ap.some(a=>a.code==code&&!a.open&&!a.paid))return;
   db.ap.push({id:uid(),sup:s.name,code,no:'Likutis '+D,date:D,due:'',net:amt,rate:'ne',vat:0,total:amt,cat,sp,who:'',split:{},note:'Rivilės skola tiekėjui '+D,open:true,exp:'Rivilėje jau yra'})});
  db.flags.apOpen=1;logAct('Įkeltos tiekėjų skolos iš Rivilės',`${AP_OPEN.length} tiekėjų, ${eur(tot)} (${D})`);save();render();toast('Įkelta '+AP_OPEN.length+' tiekėjų skolų, '+eur(tot)+'.')},'Pridėti')}
function seedFuel(){db.fuel=db.fuel||{cards:{},rows:[],at:''};db.flags=db.flags||{};
 if((db.fuel.ver||0)<FUEL_SEED.ver){Object.assign(db.fuel.cards,FUEL_SEED.cards);const keep=db.fuel.rows.filter(r=>!FUEL_SEED.rows.some(x=>x[0]==r[0]&&x[1]==r[1]));db.fuel.rows=keep.concat(FUEL_SEED.rows);db.fuel.at=FUEL_SEED.at;db.fuel.ver=FUEL_SEED.ver}
 if(!db.flags.allianzV){(db.bank&&db.bank.rules||[]).forEach(r=>{if(r.p=='Allianz'&&r.sp=='zan'){r.sp='who';r.who='Vitoldas'}});db.flags.allianzV=1}
 if(!db.flags.rotInv1&&db.ap){const o=db.ap.find(a=>a.open&&a.code=='165812922'&&!a.paid&&+a.total==778.2);if(o)db.ap=db.ap.filter(a=>a!==o);
  [{no:'ROA260959',date:'2026-11-15',due:'2026-12-15',total:481.89,since:'2026-12-03',note:'Likutis iš 653,69 € (Rotados savitarna 2026-12-03)',fper:'2026-11a'},{no:'ROA262524',date:'2026-11-30',due:'2026-12-30',total:413.65,since:'2026-12-03',note:'Rotados savitarna 2026-12-03',fper:'2026-11b'}].forEach(x=>{if(!db.ap.some(a=>a.no==x.no))db.ap.push({id:uid(),sup:'UAB "ROTADA"',code:'165812922',net:x.total,vat:0,rate:'ne',cat:'Kuras',sp:'fuel',who:'',split:{},exp:'Rivilėje jau yra',...x})});db.flags.rotInv1=1}
 if(!db.flags.fuelRule){(db.bank&&db.bank.rules||[]).forEach(r=>{if(r.p=='Rotada'&&r.sp=='man')r.sp='fuel'});(db.ap||[]).forEach(a=>{if(a.code=='165812922'&&a.sp=='man')a.sp='fuel'});db.flags.fuelRule=1}}
function seedSup(){db.sup=db.sup||[];db.ap=db.ap||[];db.flags=db.flags||{};if(db.flags.sup)return;SUP0.forEach(([code,name])=>{if(!db.sup.some(x=>x.code==code))db.sup.push({code,name})});db.flags.sup=1}
/* Tiekėjas be teisinės formos, kabučių ir raidžių dydžio: „UAB Busturas“ ir UAB "BUSTURAS" – tas pats */
const supN=n=>nz(String(n||'').replace(/[„“”"']/g,' ')).split(/[^a-z0-9]+/).filter(w=>w&&!['uab','ab','mb','vsi','uadbb'].includes(w)).sort().join(' ');
const apKey=n=>nz(String(n||'').replace(/\b(uab|ab|mb|vsi|vši|uadbb|se|lietuvos|filialas|fil)\b/gi,' ').replace(/[„“"']/g,' ')).split(/[^a-z0-9]+/).filter(w=>w.length>2)[0]||'';
/* Ar mokėjimas skirtas šiam tiekėjui. Pirkinio kortele tikrinamas tik parduotuvės pavadinimas (ne miestas ar adresas);
   parduotuvės pavadinimas gali skirtis nuo sąskaitos tiekėjo (CARD_ALIAS) */
const CARD_ALIAS={sanitex:'promo cash'};
const apPaidBy=(k,t)=>{if(/^\s*pirkinys\b/i.test(t.r||'')){const s=nz(String(t.r).split('/')[1]||'');return s.includes(k.slice(0,5))||!!CARD_ALIAS[k]&&s.includes(CARD_ALIAS[k])}return nz(t.cp).includes(k)||nz(t.r).includes(k)};
const supByName=n=>db.sup.find(x=>nz(x.name)==nz(n))||db.sup.find(x=>apKey(x.name)&&apKey(x.name)==apKey(n));
const apLate=a=>!a.paid&&a.due&&a.due<today();
const apDays=a=>a.due?Math.round((new Date(a.due)-new Date(today()))/864e5):null;
/* Paskirstymas dalims – tas pats kaip banke (iš 5, trims, pagal algas, rankomis…) */
const apFper=a=>a.fper||(a.date?a.date.slice(0,7)+(+a.date.slice(8,10)<=15?'a':'b'):'');
const apT=a=>({a:-(+a.total||0),d:a.date||today(),fper:a.sp=='fuel'&&!a.open?apFper(a):'',cp:a.sup||'',r:a.no||'',ov:{cat:a.cat||'Kita',kind:'exp',sp:a.sp||'man',...(a.sp=='who'?{who:a.who}:{})},...(a.sp=='man'&&a.split?{split:a.split}:{})});
/* Apmokėjimo paieška banke: ta pati suma, ne anksčiau kaip 5 d. iki sąskaitos datos, gavėjas panašus į tiekėją arba paskirtyje sąskaitos nr. */
/* Ant sąskaitos užrašytas padalijimas ir apmokėjimas, pvz.:
   „IŠ 5“ – Matas 2 dalys, kiti po 1; „MŠ VŠ“ – po lygiai; „MŠ 271,70; TŠ 134,30“ – sumos;
   „Matas AP“ – apmokėta įmonės kortele, Mato dalis; „IŠ 5 Matas savi“ – Matas sumokėjo savo lėšomis (atskaitingi), dalijama iš 5 */
function apAliases(){const A=[];parts().forEach(p=>{const w=String(p.name).trim().split(/\s+/),f=nz(w[0]);A.push([f,p.id]);if(f.length>4)A.push([f.slice(0,-2),p.id,1]);const i=nz(initials(p.id));if(i.length==2)A.push([i,p.id])});
 const me=parts().find(p=>/^mec/.test(nz(p.name)));if(me)A.push(['mecius',me.id],['mecka',me.id]);A.push(['zaneta','zan']);return A}
function apPerson(tok,A){const t=nz(tok);for(const [a,id,stem] of A){if(stem?t.startsWith(a):t==a)return id}return ''}
function apParse(txt,total){const A=apAliases(),T=(nz(txt).match(/[a-z]+|\d+(?:[.,]\d+)?/g)||[]),r={persons:[],amt:{},sp:'',pay:'',payer:'',err:''};
 for(let i=0;i<T.length;i++){const t=T[i];
  if((t=='is'||t=='iš')&&T[i+1]=='5'){r.sp='by5';i++;continue}
  if((t=='is'&&T[i+1]=='3')||t=='trims'){r.sp='eq3';if(t=='is')i++;continue}
  if(t=='ap'){r.pay='card';r.payIdx=i;continue}
  if(/^sav(i|ie|iems|o)$/.test(t)){r.pay='own';r.payIdx=i;continue}
  const id=apPerson(t,A);if(id){const n=T[i+1];if(n&&/^\d/.test(n)){r.amt[id]=(r.amt[id]||0)+Math.round(+n.replace(',','.')*100)/100;i++}r.persons.push([id,i]);continue}}
 if(r.pay){let best='',bd=99;r.persons.forEach(([id,i])=>{const dd=Math.abs(i-r.payIdx);if(dd<bd){bd=dd;best=id}});r.payer=best;if(!best)r.err='Nenurodyta, kas apmokėjo ('+(r.pay=='card'?'AP':'savi')+' + vardas).'}
 const ids=[...new Set(r.persons.map(x=>x[0]))],withAmt=Object.keys(r.amt);
 if(!r.sp){if(withAmt.length){if(withAmt.length<ids.filter(x=>x!=r.payer||withAmt.includes(x)).length)r.err=r.err||'Ne visiems nurodytos sumos.';r.sp='man';r.split={...r.amt};const s=Object.values(r.amt).reduce((a,b)=>a+b,0);if(total&&Math.abs(s-total)>0.011)r.err=r.err||`Sumų suma ${eur(s)} nesutampa su sąskaita ${eur(total)}.`}
  else if(ids.length==1){r.sp='who';r.whoId=ids[0]}
  else if(ids.length>1){r.sp='man';r.split=spreadW(Object.fromEntries(ids.map(k=>[k,1])),+total||0)}}
 return r}
const apWhoName=id=>id=='zan'?'Žaneta':(String((db.techs.find(t=>t.id==id)||{}).name||'').split(/\s+/)[0]);
function apParseTxt(r){const P=[];if(r.sp=='by5')P.push('iš 5 (Matas 2, kiti po 1)');else if(r.sp=='eq3')P.push('lygiai trims');else if(r.sp=='who')P.push('visa: '+apWhoName(r.whoId));else if(r.sp=='man')P.push(Object.entries(r.split).map(([k,v])=>apWhoName(k)+' '+eur(v)).join(', '));
 if(r.pay=='card')P.push('apmokėta įmonės kortele ('+apWhoName(r.payer)+')');if(r.pay=='own')P.push('sumokėjo '+apWhoName(r.payer)+' savo lėšomis (atskaitingi)');return P.join(' · ')||'nieko neatpažinta'}
/* Sąskaitos iš 2026-12-03 pokalbio (nuotraukos): įkeliamos vieną kartą */
let AP_SEED1=[];
/* Vėliau atsiųstos (nufotografuotos) sąskaitos: kiekviena partija įkeliama vieną kartą, pasikartojančios nededamos */
let AP_SEED2=[];
/* Žanetos perduotos neapmokėtos sąskaitos (įvestos į Rivilę), sugrupuotos mėnesiais */
/* Maistas dabar: rugsėjo ir spalio sąskaitos su paskirstymu pagal Matos pateiktus maisto lapus (2026-12-07). Bankas iki 12-01 jų apmokėjimo nerodo */
let AP_SEED7=[];
/* Vienkartinis duomenų sutvarkymas (aprašymas – projekto dokumentuose) */
function mdbFix(){db.flags=db.flags||{};if(db.flags.mdbfix1||!db.bank||!(db.bank.tx||[]).length)return;const W=n=>bkWho(n);
 const o=(db.ap||[]).find(a=>a.open&&!a.paid&&/maistas dabar/.test(nz(a.sup))&&Math.abs(a.total-257.4)<0.01),t52=db.bank.tx.find(t=>/MDB0152/.test(t.r||'')&&Math.abs(t.a+257.4)<0.01);
 if(o&&t52){o.paid=true;o.paidAt=t52.d;o.bk=t52.k;o.note='MDB0152, sumokėta '+t52.d;logAct('Rivilės likutis pažymėtas apmokėtu','Maistas dabar 257,40 € = MDB0152, sumokėta '+t52.d)}
 const t49=db.bank.tx.find(t=>/MDB0149/.test(t.r||'')&&Math.abs(t.a+649.1)<0.01);
 if(t49&&!(t49.split&&Object.keys(t49.split).length)&&W('Tadas')&&W('Matas')){t49.split={[W('Tadas')]:167,[W('Mečislovas')]:216.9,[W('Matas')]:164.2,[W('Vitoldas')]:101};logAct('Paskirstytas banko mokėjimas','Maistas dabar MDB0149 649,10 € pagal rugpjūčio maisto lapą')}
 db.flags.mdbfix1=1}
/* Vienkartinis duomenų sutvarkymas (aprašymas – projekto dokumentuose) */
let AP_SEED8=[];
/* Vienkartinis duomenų sutvarkymas (aprašymas – projekto dokumentuose) */
let AP_SEED9=[];
function ergoFix(){db.flags=db.flags||{};if(db.flags.ergo1)return;const o=(db.ap||[]).find(a=>a.open&&!a.paid&&/ergo/.test(nz(a.sup))&&Math.abs(a.total-330.54)<0.01);
 if(o&&!o.inst){o.inst={who:'Vitoldas',note:'Audi Q5 KASKO: tai 3 likusios ERGO įmokos po 110,18 € (2027-01-26, 04-26, 07-26), įvestos atskirai'};logAct('ERGO likutis pakeistas įmokomis','330,54 € = 3 × 110,18 € (Audi Q5 KASKO), Vitoldo dalis')}
 db.flags.ergo1=1}
/* Vienkartinis duomenų sutvarkymas (aprašymas – projekto dokumentuose) */
function postFix(){db.flags=db.flags||{};if(db.flags.post1)return;const o=(db.ap||[]).find(a=>a.open&&!a.paid&&/lietuvos pastas/.test(nz(a.sup))&&Math.abs(a.total-79.3)<0.01);
 if(o){o.noDebt='2026 m. nėra nė vienos Lietuvos pašto sąskaitos ar mokėjimo; tokia pat suma kaip Busturas BSP5023664 (79,30 €, sumokėta 2026-03-15) – greičiausiai klaidingai įrašyta kitam tiekėjui';logAct('Rivilės likutis pažymėtas „ne skola“','Lietuvos paštas 79,30 € – greičiausiai klaidingas įrašas (Busturas BSP5023664)')}
 db.flags.post1=1}
/* Signeda 35 €: sąskaita SIG01160363 (2026-08-06) sumokėta 2026-11-04 – Rivilė mokėjimo dar neįskaitė */
function signedaFix(){db.flags=db.flags||{};if(db.flags.sig1||!db.bank||!(db.bank.tx||[]).length)return;const o=(db.ap||[]).find(a=>a.open&&!a.paid&&/signeda/.test(nz(a.sup))&&Math.abs(a.total-35)<0.01),t=db.bank.tx.find(t=>/SIG01160363/.test(t.r||'')&&Math.abs(t.a+35)<0.01);
 if(o&&t){o.paid=true;o.paidAt=t.d;o.bk=t.k;o.note='SIG01160363, sumokėta '+t.d+' (Rivilė dar neįskaitė)';logAct('Rivilės likutis pažymėtas apmokėtu','Signeda 35 € = SIG01160363, sumokėta '+t.d)}
 db.flags.sig1=1}
/* Vienkartinis duomenų sutvarkymas (aprašymas – projekto dokumentuose) */
/* Senos (2026-01–10) banko išlaidos be rūšies ar dalininko – pagal Žanetos mėnesių lenteles (ISLAIDOS.xls 26-01…26-10) ir Mato sprendimus 2026-12-08.
   Formatas: operacijos raktas → [rūšis, kam kiek, šaltinis]. Įrašoma vieną kartą; balanso nuo 2026-11 nekeičia (visos operacijos iki 2026-11). */
let ZAN_OLD={};
/* Kredito unijos EBITUM smulkūs mokėjimai (ne grafiko įmokos, iki 100 €) – visada dalinami lygiai keturiems (Mato sprendimas 2026-12-08). Didelės grafiko įmokos – kaip anksčiau. */
/* 2026-04-17 VMI 5 000 € (įmokos kodas 1001) – pelno mokestis už 2025 m., sumokėtas iš įmonės; dalininkams po lygiai (išskaičiuojama iš dividendų) */
/* Avansinis pelno mokestis: įmonės mokėjimas, Žaneta jo dalininkams neskirsto (jos lentelėje eilutė „AV.P.M“). 
   2026-12-15 mokėtina 3 306 € įrašoma į numatomus mokėjimus; banke radus VMI mokėjimą 3 306 € (ar 2026-06-02 1 655,96 €) – rūšis „Pelno mokestis“, nedalijama. */
function avpmFix(){db.flags=db.flags||{};const R=db.ref;
 if(R&&Array.isArray(R.PLANNED)&&!R.PLANNED.some(P=>/avansinis pelno/i.test(P.src))){R.PLANNED.push({src:'Avansinis pelno mokestis (VMI)',from:'2026-12-01',due:'2026-12-15',items:[['Avansinis pelno mokestis (įmonės, nedalijamas)','-',3306,'VMI']]});REFV=null;refLoad();if(!db.flags.avpm1)logAct('Įrašytas numatomas mokėjimas','Avansinis pelno mokestis 3 306 € VMI iki 2026-12-15');db.flags.avpm1=1}
 (db.bank.tx||[]).forEach(t=>{if(t.ov&&t.ov.cat=='Pelno mokestis'&&t.ov.sp=='none'&&!t.ov.av&&t.d!='2026-04-17')t.ov.av=1;if(t.ov||!/VMI/.test(t.cp))return;if((t.d>='2026-12-01'&&Math.abs(t.a+3306)<0.01)||(t.d=='2026-06-02'&&Math.abs(t.a+1655.96)<0.01)||(t.d=='2026-09-19'&&Math.abs(t.a+1500)<0.01)||(t.d=='2026-09-21'&&Math.abs(t.a+1806)<0.01)){t.ov={cat:'Pelno mokestis',kind:'exp',sp:'none',av:1};delete t.split;t.note='Avansinis pelno mokestis: dalininkams paskirstomas pagal jų 32 % mokesčių atidėjimą (sumažina ir balansą, ir atidėjimą)';logAct('Pelno mokestis pažymėtas',t.d+' VMI '+eur(-t.a)+' → avansinis, nedalijamas')}})}
function pmFix(){db.flags=db.flags||{};if(db.flags.pm1)return;const t=(db.bank.tx||[]).find(t=>t.d=='2026-04-17'&&Math.abs(t.a+5000)<0.01&&/VMI/.test(t.cp));
 if(t){t.ov={cat:'Pelno mokestis',kind:'exp',sp:'eq4'};delete t.split;t.note='Pelno mokestis už 2025 m. (VMI kodas 1001), išskaičiuojamas iš dividendų po 1 250 €';logAct('Pelno mokestis pažymėtas','2026-04-17 VMI 5 000 € → po 1 250 € keturiems')}
 db.flags.pm1=1}
function ebSmallFix(){db.flags=db.flags||{};if(db.flags.eb4)return;if(!db.bank.rules.some(r=>r.id=='uEB4'))db.bank.rules.unshift({id:'uEB4',user:1,dir:'out',f:'cp',p:'EBITUM',max:100,cat:'Paskola Ebitum',kind:'exp',sp:'eq4'});
 logAct('Nauja banko taisyklė','EBITUM mokėjimai iki 100 € → lygiai keturiems');db.flags.eb4=1}
function zanOldFix(){db.flags=db.flags||{};if(db.flags.zold1)return;BKSAL=null;let n=0,sum=0;
 if(!db.bank.rules.some(r=>r.id=='uRC'))db.bank.rules.unshift({id:'uRC',user:1,dir:'out',f:'cp',p:'registr.{0,3} centr',cat:'Kita',kind:'exp',sp:'eq4'});
 (db.bank.tx||[]).forEach(t=>{const z=ZAN_OLD[t.k];if(!z||t.d>='2026-11')return;if(/registr.{0,3} centr/i.test(t.cp)){if(t.ov){delete t.ov;delete t.split}n++;sum+=-t.a;return}
  const R=bkRule(t);if(!(R&&R.kind=='exp'&&R.sp=='man'&&R.cat==z[0]&&!t.ov))t.ov={cat:z[0],kind:'exp',sp:'man'};t.split={...z[1]};t.src=z[2];n++;sum+=-t.a});
 if(n)logAct('Senos išlaidos priskirtos pagal Žanetos lenteles',`${n} mokėjimų, ${eur(sum)} (2026 m. sausis–spalis)`);db.flags.zold1=1}
function gsFix(){db.flags=db.flags||{};if(db.flags.gs1)return;const o=(db.ap||[]).find(a=>a.open&&!a.paid&&/geras sportas/.test(nz(a.sup))&&Math.abs(a.total-50.28)<0.01);
 if(o){o.noDebt='sena Rivilės skola (iki 2023-11), per 3 metus banke jokio mokėjimo – Matas nusprendė nebeskaičiuoti (2026-12-07)';logAct('Rivilės likutis pažymėtas „ne skola“','Geras sportas 50,28 € – sena skola, Mato sprendimas')}
 db.flags.gs1=1}
function balciaFix(){db.flags=db.flags||{};if(db.flags.balcia1)return;const o=(db.ap||[]).find(a=>a.open&&!a.paid&&/balcia/.test(nz(a.sup)));
 if(o&&!o.inst){o.inst={who:'Vitoldas',note:'Volvo XC60 KASKO+TPVCA per Aon. Rivilės likutis netikslus (mokėjimai Rivilėje eina Aon, ne Balcia); tikra likusi skola 261,33 € – 3 įmokos įvestos atskirai'};logAct('Balcia likutis pažymėtas kaip išsimokėjimas','Rivilės 1 715,01 € netikslus; tikra skola 3 × 87,11 € (įmokos 10–12/12) įvesta kaip Aon sąskaitos')}
 db.flags.balcia1=1}
let AP_SEED6=[];
let AP_SEED5=[];
let AP_SEED4=[];
let AP_SEED3=[];
function apSeedB(flag,L,lbl){db.flags=db.flags||{};if(db.flags[flag])return;db.ap=db.ap||[];let n=0;
 const nk=v=>nz(v).replace(/[^a-z0-9]/g,'');L.forEach(x=>{if(db.ap.some(a=>nk(a.no)==nk(x.no)))return;const a={id:uid(),due:'',who:'',split:{},sp:'man',...x};apApplyMark(a);if(a.code&&!db.sup.some(s=>s.code==a.code))db.sup.push({code:a.code,name:a.sup});db.ap.push(a);n++});
 db.flags[flag]=1;if(n)logAct('Įvestos tiekėjų sąskaitos',n+' sąsk. ('+lbl+')')}
/* Žanetos (buhalterės) mėnesio paskirstymas pagal asmenis: kiekviena banko operacija gauna jos nurodytą paskirstymą.
   '*' – „Visų“, dalinama lygiai keturiems (Matas, Tadas, Vitoldas, Mečislovas). Kategorija paliekama pagal taisyklę. */
const ZAN_MAT=['Medavita','Techdentika','Megagen','Implantpro','Vilniaus medicinos','MP Dental'];
let ZAN_IN={};
let ZAN_SPLITS={};
function zanApply(m){const L=ZAN_SPLITS[m];db.flags=db.flags||{};const fk='zanv2'+m;if(!L||db.flags[fk]||!db.bank||!(db.bank.tx||[]).some(t=>t.d.startsWith(m)))return;
 const P=['Matas','Tadas','Mečislovas','Vitoldas'].map(n=>bkWho(n)),used=new Set();let n=0,miss=[],rot=0;
 L.forEach(([dd,a,h,sp])=>{const d=m+'-'+dd,C=db.bank.tx.filter(t=>!used.has(t.k)&&t.d==d&&t.a<0&&Math.abs(-t.a-a)<0.005);
  const hit=C.find(t=>h=='FEE'?/artea|žavimeta|zavimeta/i.test(t.cp)&&!/lizing/i.test(t.r||''):nz(t.cp+' '+(t.r||'')).includes(nz(h)))||(C.length==1?C[0]:null);
  if(!hit){miss.push(d+' '+a+' '+h);return}used.add(hit.k);
  const o={},vs={};Object.entries(sp).forEach(([who,v])=>{if(who=='*'){const c=Math.round(v*100),q=Math.floor(c/4);let r=c-4*q;P.forEach(()=>{});for(let i=0;i<4;i++){const k=P[(rot+i)%4],x=q+(r>0?1:0);o[k]=Math.round(((o[k]||0)*100+x))/100;vs[k]=Math.round(((vs[k]||0)*100+x))/100;if(r>0)r--}rot=(rot+c-4*q)%4}else{const k=bkWho(who);o[k]=Math.round(((o[k]||0)+v)*100)/100}});
  const R=bkMatch(hit)||{cat:'Kita',kind:'exp'};hit.ov={cat:R.cat,kind:R.kind||'exp',sp:'man',who:'',zan:m};hit.split=o;if(ZAN_MAT.includes(h))hit.zmat=1;else delete hit.zmat;if(Object.keys(vs).length)hit.vis=vs;n++});
 /* įnešimai (grynieji į banką) – kam priskyrė Žaneta */
 (ZAN_IN[m]||[]).forEach(([dd,a,who])=>{const t=db.bank.tx.find(t=>t.d==m+'-'+dd&&Math.abs(t.a-a)<0.005);if(t){t.ov={cat:'Grynųjų įnešimas į banką',kind:'pay',sp:'who',who,zan:m};n++}});
 db.flags[fk]=1;logAct('Įkeltas Žanetos paskirstymas',m+': '+n+' operacijų'+(miss.length?', nerasta: '+miss.join('; '):''))}
function apApplyMark(a){const r=apParse(a.mark||'',+a.total||0);if(r.err)return r.err;
 if(r.sp){a.sp=r.sp;a.split=r.sp=='man'?{...r.split}:{};a.who=r.sp=='who'?apWhoName(r.whoId):''}
 if(r.pay){a.pay=r.pay;a.payer=apWhoName(r.payer);a.paid=true;a.paidAt=a.paidAt||a.date}return ''}
function apSeed1(){db.flags=db.flags||{};if(db.flags.apSeed1)return;db.ap=db.ap||[];let n=0;
 AP_SEED1.forEach(x=>{if(db.ap.some(a=>nz(a.no).replace(/\s+/g,'')==nz(x.no).replace(/\s+/g,'')))return;const a={id:uid(),due:'',who:'',split:{},sp:'man',...x};apApplyMark(a);if(a.code&&!db.sup.some(s=>s.code==a.code))db.sup.push({code:a.code,name:a.sup});db.ap.push(a);n++});
 db.flags.apSeed1=1;if(n)logAct('Įvestos tiekėjų sąskaitos',n+' sąsk. (Maistas dabar, kėdė, DEPO, Jupojos)')}
/* Jei mokėjimo paskirtyje nurodyti kiti sąskaitų numeriai, sąskaita su mokėjimu nesiejama vien pagal sumą */
function apRefBad(a,t){if(!t||a.open||a.anyRef||a.pay=='card'||a.sp=='fuel')return false;/* mokėjimas kortele: paskirtyje – parduotuvė, ne sąskaitos Nr. */if(/^\s*pirkinys\b/i.test(t.r||''))return false;const r=nz(t.r||'').replace(/\s+/g,''),no=nz(a.no||'').replace(/\s+/g,'');if(!no||r.includes(no))return false;
 if(!(/[a-z]{2,}\d{2}/.test(r)||/\d{5,}/.test(r)))return false;const nd=no.replace(/\D/g,''),G=r.match(/\d{4,}/g)||[];if(nd.length>=4&&G.some(g=>nd.endsWith(g)||(g.length>=6&&g.endsWith(nd.slice(-6)))))return false;return true}
function apMatch(){let n=0;
 /* Anksčiau neteisingai (tik pagal sumą) susietos sąskaitos vėl pažymimos neapmokėtomis */
 db.ap.filter(a=>a.paid&&a.bk&&!a.fifo).forEach(a=>{const t=(db.bank.tx||[]).find(x=>x.k==a.bk);if(apRefBad(a,t)){logAct('Atšauktas klaidingas susiejimas',`${a.sup} ${a.no} ${eur(a.total)}: banko mokėjimas ${t.d} buvo už ${t.r}`);a.paid=false;delete a.paidAt;delete a.bk;n++}});
 const used=new Set(db.ap.filter(a=>a.bk).map(a=>a.bk));
/* Rotada (kuro kortelės): sąskaita papildoma apvaliomis sumomis, todėl mokėjimai banke paskirstomi sąskaitoms iš eilės (seniausia pirmiau).
   Skaičiuojami mokėjimai po sąskaitos datos (arba po „since“, kai įvestas jau iš dalies apmokėtos sąskaitos likutis) */
 {const RA=db.ap.filter(a=>a.sp=='fuel'&&!a.open&&(!a.paid||a.fifo)).sort((x,y)=>(x.date||'').localeCompare(y.date||''));
  if(RA.length){const P=(db.bank.tx||[]).filter(t=>t.a<0&&/rotada/i.test(t.cp)).sort((x,y)=>x.d<y.d?-1:1).map(t=>({d:t.d,v:-t.a}));
   RA.forEach(a=>{let rem=+a.total||0,last='';const since=a.since||a.date||'';for(const p of P){if(rem<0.011)break;if(p.d<=since||p.v<0.011)continue;const u=Math.min(rem,p.v);p.v-=u;rem-=u;last=p.d}
    const cov=Math.round(((+a.total||0)-rem)*100)/100,was=!!a.paid;a.cov=cov;if(rem<0.011){if(!was){a.paid=true;a.paidAt=last;a.fifo=1;n++}}else if(a.fifo){a.paid=false;delete a.paidAt;delete a.fifo;n++}})}}
 /* Kortele (AP) apmokėtos sąskaitos susiejamos su kortelės operacija banke, kad išlaidos nebūtų skaičiuojamos du kartus */
 db.ap.filter(a=>a.pay=='card'&&!a.bk).forEach(a=>{const to=shiftD(a.date||today(),-7),from=shiftD(a.date||today(),3);
  const t=(db.bank.tx||[]).filter(t=>t.a<0&&!used.has(t.k)&&Math.abs(Math.abs(t.a)-(+a.total||0))<0.011&&t.d>=from&&t.d<=to).sort((x,y)=>x.d<y.d?-1:1)[0];
  if(!t)return;a.bk=t.k;used.add(t.k);n++;t.ov={cat:a.cat||'Kita',kind:'exp',sp:a.sp||'man',...(a.sp=='who'?{who:a.who}:{})};if(a.sp=='man'&&a.split)t.split={...a.split}});
 /* Ranka pažymėtos apmokėtomis (pvz. kortele), bet nesusietos su banku: susiejama pagal sumą ir tiekėjo vardą mokėjimo paskirtyje – kitaip išlaida skaičiuojama du kartus */
 db.ap.filter(a=>a.paid&&!a.bk&&!a.open&&a.sp!='fuel'&&a.pay!='own'&&!a.cash).forEach(a=>{const k=apKey(a.sup);if(!k)return;const d0=a.paidAt||a.date||today();
  const t=(db.bank.tx||[]).filter(t=>t.a<0&&!used.has(t.k)&&Math.abs(Math.abs(t.a)-(+a.total||0))<0.011&&t.d>=shiftD(d0,7)&&t.d<=shiftD(d0,-10)&&apPaidBy(k,t)).sort((x,y)=>x.d<y.d?-1:1)[0];
  if(!t)return;a.bk=t.k;used.add(t.k);n++;if(!t.ov){t.ov={cat:a.cat||'Kita',kind:'exp',sp:a.sp||'man',...(a.sp=='who'?{who:a.who}:{})};if(a.sp=='man'&&a.split)t.split={...a.split}}});
 db.ap.filter(a=>!a.paid&&a.sp!='fuel').sort((x,y)=>(x.date||'').localeCompare(y.date||'')).forEach(a=>{const k=apKey(a.sup),no=nz(a.no||'').replace(/\s+/g,''),from=shiftD(a.date||today(),5);
  const t=(db.bank.tx||[]).filter(t=>t.a<0&&!used.has(t.k)&&Math.abs(Math.abs(t.a)-(+a.total||0))<0.011&&t.d>=from&&((k&&nz(t.cp).includes(k))||(no.length>3&&nz(t.r).replace(/\s+/g,'').includes(no)))&&!apRefBad(a,t)).sort((x,y)=>x.d<y.d?-1:1)[0];
  if(!t)return;a.paid=true;a.paidAt=t.d;a.bk=t.k;used.add(t.k);n++;
  if(!t.ov){t.ov={cat:a.cat||'Kita',kind:'exp',sp:a.sp||'man',...(a.sp=='who'?{who:a.who}:{})};if(a.sp=='man'&&a.split)t.split={...a.split}}});
 return n}
let apf={st:'open',per:'',c:'',q:''},apSel=new Set();
function vAp(){BKSAL=null;if(apMatch())save();
 const I0=apInd(),AP=db.ap.filter(a=>!a.noDebt&&!(a.open&&!a.paid&&!apOpenOk(a,I0)));
 const td=today(),U=AP.filter(a=>!a.paid),wk=shiftD(td,7),m=td.slice(0,7);
 const S=L=>L.reduce((x,a)=>x+(+a.total||0),0),late=U.filter(apLate),soon=U.filter(a=>!apLate(a)&&a.due&&a.due<=dstr(new Date(Date.now()+7*864e5))),paidM=db.ap.filter(a=>a.paid&&(a.paidAt||'').slice(0,7)==m);
 const cd=(k,v,l,cls)=>card(apf.st==k,`apf.st=apf.st=='${k}'?'all':'${k}';render()`,eur(v),l,cls);
 const [F,T]=perRange(apf.per);
 const k=nz(apf.q).trim();
 const L=AP.filter(a=>(apf.st=='open'?!a.paid:apf.st=='late'?apLate(a):apf.st=='soon'?soon.includes(a):apf.st=='paid'?a.paid&&(a.paidAt||'').slice(0,7)==m:apf.st=='paidall'?a.paid:apf.st=='own'?a.pay=='own'&&!a.ownDone:true)
  &&(!F||(a.date||'')>=F)&&(!T||(a.date||'')<=T)&&(!apf.c||supN(a.sup)==supN(apf.c))&&(!k||nz(a.sup+' '+a.no+' '+(a.cat||'')+' '+(a.note||'')).includes(k)))
  .sort((x,y)=>x.paid-y.paid||(x.paid?(y.paidAt||'').localeCompare(x.paidAt||''):(x.due||'9').localeCompare(y.due||'9')));
 apSel=new Set([...apSel].filter(id=>L.some(a=>a.id==id)));window.apIds=L.map(a=>a.id);
 const sups=[...new Map(db.ap.map(a=>[supN(a.sup),a.sup])).values()].sort((a,b)=>supShort(a).localeCompare(supShort(b),'lt'));
 const st=a=>a.pay=='own'?`<span style="color:var(--ac)">✓ sumokėjo ${esc(a.payer||'')}</span><br><small class="${a.ownDone?'mu':'red'}">savo lėšomis${a.ownDone?', įskaityta '+esc(a.ownDone):' (atskaitingi)'}</small>`:a.pay=='card'?`<span style="color:var(--ac)">✓ įmonės kortele</span><br><small class="mu">${esc(a.payer||'')}${a.bk?' · rasta banke':''}</small>`:a.paid?`<span style="color:var(--ac)">✓ apmokėta ${esc(a.paidAt||'')}</span>${a.bk?'<br><small class="mu">pagal banką</small>':''}`:(a.cov>0.004?`<small class="mu">sumokėta ${eur(a.cov)} iš ${eur(a.total)}</small><br>`:'')+(apLate(a)?`<b class="red">vėluoja ${-apDays(a)} d.</b>`:a.due?`<span>liko ${apDays(a)} d.</span>`:'<span class="mu">be termino</span>');
 const rows=L.map(a=>`<tr class="${apLate(a)?'late':''}"><td><input type="checkbox" ${apSel.has(a.id)?'checked':''} onchange="apSel.has('${a.id}')?apSel.delete('${a.id}'):apSel.add('${a.id}');render()"></td><td class="w"><b title="${esc(a.sup+(a.code?' · '+a.code:''))}">${esc(supShort(a.sup))}</b></td><td class="nw">${esc(a.no)}</td><td class="nw">${esc(a.date||'')}</td><td class="nw due">${esc(a.due||'—')}</td><td class="r nw">${eur(a.net)}</td><td class="r nw">${eur(a.vat)}</td><td class="r nw"><b>${eur(a.total)}</b></td><td class="w">${esc(a.cat||'')}<br><small class="mu">${nmShort(bkSpTxt(apT(a)))}</small></td><td class="w">${st(a)}</td><td class="nw">${a.exp?'<small class="mu">✓ '+esc(a.exp)+'</small>':'<small class="mu">—</small>'}</td><td class="r nw">${a.pay=='own'&&!a.ownDone?`<button class="g" onclick="apOwnDone('${a.id}')" title="Žaneta įskaitė į atskaitingus">Įskaityta</button> `:''}${a.paid?'':`<button class="g" onclick="apPay('${a.id}')">Apmokėta</button> `}<button class="g" onclick="apEdit('${a.id}')">Keisti</button></td></tr>`).join('');
 return `${db.flags.apOpen||!AP_OPEN.length?'':`<div class="lateb" style="border-color:var(--ac)"><b>Rivilės skolos tiekėjams (2026-11-26): ${AP_OPEN.length} tiekėjų, ${eur(AP_OPEN.reduce((x,r)=>x+r[1],0))}</b><p class="note" style="margin:4px 0 8px">Įkėlus jas, čia iš karto matysite visas neapmokėtas sumas. Rivilėje jos jau yra, todėl Žanetai neeksportuojamos.</p><button onclick="apOpenLoad()">Įkelti skolas</button> <button class="g" onclick="db.flags.apOpen=1;save();render()">Nereikia</button></div>`}<div class="cards">${cd('open',S(U),'Neapmokėta iš viso ('+U.length+')')}${cd('late',S(late),'Vėluoja ('+late.length+')',late.length?'red':'')}${cd('soon',S(soon),'Mokėti per 7 dienas ('+soon.length+')')}${cd('paid',S(paidM),'Apmokėta šį mėnesį')}${(()=>{const O=db.ap.filter(a=>a.pay=='own'&&!a.ownDone);return O.length?cd('own',S(O),'Sumokėta savo lėšomis: '+[...new Set(O.map(a=>a.payer))].map(p=>p+' '+eur(S(O.filter(a=>a.payer==p)))).join(', ')):''})()}</div>
 ${apf.st=='own'?`<p class="note">Šias sumas žmonės sumokėjo savo lėšomis įmonės naudai. Žaneta jas atima iš jų atskaitingų sumų. Kai įskaitys, spauskite „Įskaityta“.</p>`:''}
 <div class="bar"><select onchange="apf.st=this.value;render()">${[['open','Neapmokėtos'],['late','Vėluojančios'],['soon','Mokėti per 7 d.'],['own','Sumokėta savo lėšomis (atskaitingi)'],['paidall','Apmokėtos'],['all','Visos']].map(([v,l])=>`<option value="${v}" ${apf.st==v||(apf.st=='paid'&&v=='paidall')?'selected':''}>${l}</option>`).join('')}</select>
 <select onchange="apf.per=this.value;render()" title="Pagal sąskaitos datą">${SPER.filter(x=>x[0]!='cu').map(([v,l])=>`<option value="${v}" ${apf.per==v?'selected':''}>${l}</option>`).join('')}</select>
 <select onchange="apf.c=this.value;render()"><option value="">Visi tiekėjai</option>${sups.map(x=>`<option value="${esc(x)}" ${supN(apf.c)==supN(x)?'selected':''}>${esc(supShort(x))}</option>`).join('')}</select>
 <input placeholder="Paieška: tiekėjas, sąskaitos nr., rūšis" value="${esc(apf.q)}" oninput="apf.q=this.value;clearTimeout(window.apT2);apT2=setTimeout(()=>{render();const e=document.querySelector('[data-apq]');if(e){e.focus();e.setSelectionRange(e.value.length,e.value.length)}},300)" data-apq="1">
 <span class="sp"></span><button class="g" ${L.length?'':'disabled'} onclick="apExport()" title="Failas Žanetai, kad sąskaitų nereikėtų vesti į Rivilę ranka">Eksportas Žanetai${apSel.size?' ('+apSel.size+')':''}</button><button class="g" onclick="$('#impa').click()" title="Failas, kurį Claude paruošia iš sąskaitų nuotraukų. Tik prideda, pasikartojančių nededa">🧾 Pridėti iš failo</button><button onclick="apEdit()">+ Nauja tiekėjo sąskaita</button></div>
 <div class="wrap big">${L.length?`<table><tr><th>${allCk(L,a=>apSel.has(a.id),'apSelAll()')}</th><th>Tiekėjas</th><th>Sąskaita</th><th>Data</th><th>Apmokėti iki</th><th class="r">Be PVM</th><th class="r">PVM</th><th class="r">Iš viso</th><th>Rūšis, kam tenka</th><th>Būsena</th><th>Žanetai</th><th></th></tr>${rows}<tr class="tot"><th colspan="5">Iš viso: ${L.length}</th><th class="r nw">${eur(L.reduce((x,a)=>x+(+a.net||0),0))}</th><th class="r nw">${eur(L.reduce((x,a)=>x+(+a.vat||0),0))}</th><th class="r nw">${eur(S(L))}</th><th colspan="4"></th></tr></table>`:`<div class="empty">${db.ap.length?'Pagal pasirinktus filtrus sąskaitų nėra.':'Tiekėjų sąskaitų dar nėra. Spauskite „+ Nauja tiekėjo sąskaita“.'}</div>`}</div>
 <p class="note" style="margin-top:8px">Įkėlus banko išrašą (skiltis „Bankas“), apmokėjimas randamas automatiškai pagal sumą ir tiekėją, o banko operacija paskirstoma dalims taip, kaip nurodyta sąskaitoje. Apskaitą Rivilėje ir toliau tvarko Žaneta: eksportas tik sutaupo suvedimą.</p>`}
function apOwnDone(id){const a=db.ap.find(x=>x.id==id);if(!a)return;ask(`${a.payer} sumokėjo ${eur(a.total)} (${a.sup} ${a.no}). Pažymėti, kad Žaneta įskaitė į atskaitingus?`,()=>{a.ownDone=today();logAct('Įskaityta į atskaitingus',`${a.payer}: ${a.sup} ${a.no}, ${eur(a.total)}`);save();render()},'Įskaityta')}
function apSelAll(){const ids=window.apIds||[];if(ids.length&&ids.every(id=>apSel.has(id)))ids.forEach(id=>apSel.delete(id));else ids.forEach(id=>apSel.add(id));render()}
function apPay(id){const a=db.ap.find(x=>x.id==id);if(!a)return;
 form('Apmokėta: '+esc(a.sup)+' '+esc(a.no),[['paidAt','Apmokėjimo data','date']],{paidAt:today()},w=>{if(!w.paidAt)return 'Nurodykite datą.';a.paid=true;a.paidAt=w.paidAt;delete a.bk;logAct('Tiekėjo sąskaita pažymėta apmokėta',`${a.sup} ${a.no}: ${eur(a.total)}, ${w.paidAt}`)})}
/* Sąskaitos įvedimas: tiekėją pasirinkus, užpildoma, kaip buvo paskutinį kartą (rūšis, dalinimas, PVM, mokėjimo terminas) */
function apEdit(id){const E=id?db.ap.find(x=>x.id==id):null,d=$('#dlg'),r2=v=>Math.round((+v||0)*100)/100;
 const a=E?JSON.parse(JSON.stringify(E)):{id:uid(),sup:'',code:'',no:'',date:today(),due:'',net:'',rate:21,vat:'',total:'',cat:'',sp:'by5',who:'',split:{},note:''};
 const cats=[...new Set(db.bank.rules.map(r=>r.cat).concat(db.ap.map(x=>x.cat)).filter(c=>c&&!/Klinikų|Vidiniai|Išmokos|įnešimai|Subsidija|Draudimo išmokos|Grynųjų/.test(c)))].sort((x,y)=>x.localeCompare(y,'lt'));
 const sups=[...new Set(db.sup.map(x=>x.name).concat(db.ap.map(x=>x.sup)))].sort((x,y)=>x.localeCompare(y,'lt'));
 const PK=[...parts().map(p=>p.id),'zan'],who=[...parts().map(p=>p.name.split(/\s+/)[0]),'Žaneta'];
 const grab=()=>{d.querySelectorAll('[data-a]').forEach(e=>{a[e.dataset.a]=e.value});a.split={};d.querySelectorAll('[data-as]').forEach(e=>{const v=r2(String(e.value).replace(',','.'));if(v)a.split[e.dataset.as]=v})};
 const ssum=()=>r2(Object.values(a.split||{}).reduce((x,y)=>x+y,0));
 const prefill=()=>{const s=supByName(a.sup);if(s&&!a.code)a.code=s.code;const P=db.ap.filter(x=>x.id!=a.id&&nz(x.sup)==nz(a.sup)).sort((x,y)=>(y.date||'').localeCompare(x.date||''))[0];
  if(P&&!E){a.cat=P.cat;a.sp=P.sp;a.who=P.who||'';a.rate=P.rate;if(P.due&&P.date&&a.date){const dd=Math.round((new Date(P.due)-new Date(P.date))/864e5);if(dd>=0&&dd<120)a.due=dstr(new Date(new Date(a.date).getTime()+dd*864e5))}}};
 const calc=src=>{const rt=a.rate===''||a.rate=='ne'?0:+a.rate;
  if(src=='total'){const t=r2(String(a.total).replace(',','.'));a.total=t;a.net=r2(t/(1+rt/100));a.vat=r2(t-a.net)}
  else if(src=='vat'){a.net=r2(String(a.net).replace(',','.'));a.vat=r2(String(a.vat).replace(',','.'));a.total=r2(a.net+a.vat)}
  else{a.net=r2(String(a.net).replace(',','.'));a.vat=r2(a.net*rt/100);a.total=r2(a.net+a.vat)}};
 const draw=()=>{const sp=a.sp||'man';
  d.innerHTML=`<h3>${E?'Tiekėjo sąskaita':'Nauja tiekėjo sąskaita'}</h3>
  <div class="g2"><label>Tiekėjas *<input data-a="sup" list="ap_sl" value="${esc(a.sup)}" autocomplete="off" placeholder="pradėkite rašyti"><datalist id="ap_sl">${sups.map(x=>`<option value="${esc(x)}">`).join('')}</datalist></label>
  <label>Tiekėjo įmonės kodas<input data-a="code" value="${esc(a.code)}" inputmode="numeric" placeholder="Rivilės kliento kodas"></label>
  <label>Sąskaitos serija ir nr. *<input data-a="no" value="${esc(a.no)}"></label>
  <label>Sąskaitos data *<input data-a="date" type="date" value="${esc(a.date)}"></label>
  <label>Apmokėti iki<input data-a="due" type="date" value="${esc(a.due)}"></label>
  <label>PVM tarifas<select data-a="rate">${[['21','21 %'],['9','9 %'],['5','5 %'],['0','0 %'],['ne','Ne PVM sąskaita']].map(([v,l])=>`<option value="${v}" ${String(a.rate)==v?'selected':''}>${l}</option>`).join('')}</select></label>
  <label>Suma be PVM, €<input data-a="net" data-c="net" type="number" step="0.01" inputmode="decimal" value="${esc(a.net)}"></label>
  <label>PVM, €<input data-a="vat" data-c="vat" type="number" step="0.01" inputmode="decimal" value="${esc(a.vat)}"></label>
  <label>Iš viso mokėti, € *<input data-a="total" data-c="total" type="number" step="0.01" inputmode="decimal" value="${esc(a.total)}"></label></div>
  <div class="pk"><label style="margin:0">Užrašas ant sąskaitos (nebūtina) <small class="mu">– pvz. „IŠ 5“, „MŠ VŠ“, „MŠ 271,70; TŠ 134,30“, „Matas AP“, „IŠ 5 Matas savi“</small><input data-a="mark" value="${esc(a.mark||'')}" autocomplete="off" placeholder="kaip užrašyta ranka ant sąskaitos"></label>
  <p class="note" id="ap_mk" style="margin:6px 0 0">${a.mark?'Supratau: <b>'+esc(apParseTxt(apParse(a.mark,+a.total||0)))+'</b>'+(apParse(a.mark,+a.total||0).err?' <span class="red">'+esc(apParse(a.mark,+a.total||0).err)+'</span>':''):'Įrašius užrašą, padalijimas ir apmokėjimas užsipildys patys. Juos galite pakeisti ir žemiau.'}</p></div>
  <div class="g2"><label>Išlaidų rūšis *<input data-a="cat" list="ap_cl" value="${esc(a.cat)}" autocomplete="off" placeholder="pvz. Nuoma ir komunaliniai"><datalist id="ap_cl">${cats.map(x=>`<option value="${esc(x)}">`).join('')}</datalist></label>
  <label>Kaip dalinti<select data-a="sp" data-r="1">${Object.entries(BK_SPLIT).map(([k,l])=>`<option value="${k}" ${k==sp?'selected':''}>${l}</option>`).join('')}</select></label>
  ${sp=='who'?`<label>Kam<select data-a="who">${who.map(n=>`<option ${nz(n)==nz(a.who)?'selected':''}>${esc(n)}</option>`).join('')}</select></label>`:''}
  <label>Kaip apmokėta<select data-a="pay" data-r="1"><option value="" ${!a.pay?'selected':''}>Bus mokama pavedimu</option><option value="card" ${a.pay=='card'?'selected':''}>AP – įmonės kortele</option><option value="own" ${a.pay=='own'?'selected':''}>Savi – savo lėšomis (atskaitingi)</option></select></label>
  ${a.pay?`<label>Kas mokėjo<select data-a="payer">${who.map(n=>`<option ${nz(n)==nz(a.payer)?'selected':''}>${esc(n)}</option>`).join('')}</select></label>`:''}</div>
  ${sp=='man'?`<div class="pk"><b>Kiek kuriam</b> <small class="mu">(galima palikti tuščia ir paskirstyti vėliau)</small><div class="g2" style="margin-top:8px">${PK.map(k=>`<label>${esc(bkKey(k))}<input data-as="${k}" type="number" step="0.01" min="0" value="${(a.split||{})[k]||''}"></label>`).join('')}</div><span class="note" id="ap_ss" style="margin:0">Paskirstyta ${eur(ssum())} iš ${eur(a.total)}</span></div>`:''}
  <div class="g2"><label>Pastaba<input data-a="note" value="${esc(a.note)}"></label><label>Dokumentas (nuoroda)<input data-a="doc" value="${esc(a.doc||'')}" placeholder="Google Drive nuoroda į sąskaitą"></label>
  <label>Už laikotarpį nuo <small class="mu">(nebūtina)</small><input data-a="perFrom" type="month" value="${esc(a.perFrom||'')}"></label><label>mėnesių<select data-a="perN">${[['','1 (sąskaitos mėnuo)'],['2','2'],['3','3 (ketvirtis)'],['6','6 (pusmetis)'],['12','12 (metai)']].map(([k,l])=>`<option value="${k}" ${String(a.perN||'')==k?'selected':''}>${l}</option>`).join('')}</select></label></div>
  <div class="bt">${E?'<button class="d" id="ap_del">Ištrinti</button><span style="flex:1"></span>':''}<button class="g" onclick="$('#dlg').close()">Atšaukti</button><button id="ap_ok">Išsaugoti</button></div>`;
  const su=d.querySelector('[data-a=sup]');su.onchange=()=>{grab();a.code='';prefill();draw()};
  d.querySelector('[data-a=date]').addEventListener('change',()=>{grab();if(!E&&!a.due)prefill();draw()});
  d.querySelectorAll('[data-c]').forEach(e=>e.onchange=()=>{grab();calc(e.dataset.c);draw()});
  d.querySelector('[data-a=rate]').onchange=()=>{grab();calc(+a.total&&!+a.net?'total':'net');draw()};
  d.querySelectorAll('[data-r]').forEach(e=>e.onchange=()=>{grab();draw()});
  d.querySelector('[data-a=mark]').onchange=()=>{grab();const r=apParse(a.mark,+a.total||0);if(!r.err){if(r.sp){a.sp=r.sp;a.split=r.sp=='man'?{...r.split}:{};a.who=r.sp=='who'?apWhoName(r.whoId):''}if(r.pay){a.pay=r.pay;a.payer=apWhoName(r.payer)}}draw()};
  d.querySelectorAll('[data-as]').forEach(e=>e.oninput=()=>{grab();$('#ap_ss').textContent=`Paskirstyta ${eur(ssum())} iš ${eur(a.total)}`});
  const del=$('#ap_del');if(del)del.onclick=()=>ask(`Ištrinti tiekėjo sąskaitą ${a.sup} ${a.no} (${eur(a.total)})?`,()=>{db.ap=db.ap.filter(x=>x.id!=a.id);logAct('Ištrinta tiekėjo sąskaita',`${a.sup} ${a.no}: ${eur(a.total)}`);save();d.close();render()},'Ištrinti');
  $('#ap_ok').onclick=()=>{grab();a.sup=String(a.sup||'').trim();a.no=String(a.no||'').trim();a.cat=String(a.cat||'').trim();a.code=String(a.code||'').trim();
   ['net','vat','total'].forEach(k=>a[k]=r2(String(a[k]).replace(',','.')));
   if(!a.sup)return alert('Įrašykite tiekėją.');if(!a.no)return alert('Įrašykite sąskaitos numerį.');if(!a.date)return alert('Nurodykite sąskaitos datą.');if(!(a.total>0))return alert('Įrašykite sumą.');if(!a.cat)return alert('Pasirinkite arba įrašykite išlaidų rūšį.');a.doc=String(a.doc||'').trim();if(a.doc&&!/^https?:\/\//i.test(a.doc))return alert('Dokumento nuoroda turi prasidėti http:// arba https://');['doc','perFrom','perN'].forEach(k=>{if(!a[k])delete a[k]});
   if(Math.abs(a.net+a.vat-a.total)>0.011)return alert(`Be PVM ${eur(a.net)} + PVM ${eur(a.vat)} nesutampa su suma ${eur(a.total)}.`);
   if(a.sp=='who'&&!bkWho(a.who))return alert('Pasirinkite, kam tenka.');
   if(a.mark){const r=apParse(a.mark,a.total);if(r.err)return alert('Užrašas: '+r.err+'\nPataisykite užrašą arba jį ištrinkite ir pasirinkite padalijimą žemiau.')}
   if(a.pay){if(!bkWho(a.payer))return alert('Pasirinkite, kas mokėjo.');a.paid=true;a.paidAt=a.paidAt&&E&&E.pay?a.paidAt:a.date}else if(E&&E.pay&&!E.bk){a.paid=false;delete a.paidAt;delete a.payer;delete a.ownDone}
   {const sim=db.ap.find(x=>x.id!=a.id&&Math.abs((+x.total||0)-a.total)<0.011&&x.date&&Math.abs((new Date(x.date)-new Date(a.date))/864e5)<=3&&apKey(x.sup)&&apKey(x.sup)==apKey(a.sup));if(sim&&!a.dupOk){a.dupOk=1;return alert(`Panaši sąskaita jau įvesta: ${sim.sup} ${sim.no}, ${sim.date}, ${eur(sim.total)}.\nJei tai tas pats pirkinys (pvz. čekis ir sąskaita), įveskite tik vieną. Jei tai kitas pirkinys, spauskite „Išsaugoti“ dar kartą.`)}}
   if(a.sp=='man'&&Object.keys(a.split).length&&Math.abs(ssum()-a.total)>0.011)return alert(`Paskirstyta ${eur(ssum())}, o sąskaita ${eur(a.total)}. Sumos turi sutapti (arba palikite tuščia).`);
   const dup=db.ap.find(x=>x.id!=a.id&&nz(x.sup)==nz(a.sup)&&nz(x.no).replace(/\s+/g,'')==nz(a.no).replace(/\s+/g,''));if(dup)return alert('Ši sąskaita jau įvesta ('+dup.date+', '+eur(dup.total)+').');
   delete a.dupOk;
   if(a.code&&!db.sup.some(x=>x.code==a.code))db.sup.push({code:a.code,name:a.sup});
   if(E){Object.keys(E).forEach(k=>delete E[k]);Object.assign(E,a)}else db.ap.push(a);
   if(E&&E.bk&&!a.paid)delete E.bk;
   save();d.close();apf.st=apf.st||'open';render();toast((E?'Išsaugota: ':'Įvesta: ')+a.sup+' '+a.no+', '+eur(a.total)+'.')}};
 d.onclose=null;draw();d.showModal();setTimeout(()=>{const e=d.querySelector('[data-a=sup]');if(e&&!E)e.focus()},50)}
/* Eksportas Žanetai: CSV (Excel), kol nėra Rivilės importo pavyzdžio. Pažymima, kas jau eksportuota, kad nesikartotų */
function apExport(){
 const L=(apSel.size?db.ap.filter(a=>apSel.has(a.id)):db.ap.filter(a=>!a.exp)).filter(a=>!a.open).sort((x,y)=>(x.date||'').localeCompare(y.date||''));
 if(!L.length)return alert('Neeksportuotų sąskaitų nėra (Rivilės likučiai neeksportuojami). Norėdami eksportuoti dar kartą, pažymėkite sąskaitas varnelėmis.');
 ask(`Bus eksportuota ${L.length} tiekėjų sąskaitų (${eur(L.reduce((x,a)=>x+(+a.total||0),0))})${apSel.size?' – pažymėtos':' – dar neeksportuotos'}.\nJos bus pažymėtos „eksportuota Žanetai“.`,()=>{
  const n=v=>(+v||0).toFixed(2).replace('.',','),rows=[['Tiekėjo kodas','Tiekėjas','Sąskaitos nr.','Sąskaitos data','Apmokėti iki','Suma be PVM','PVM tarifas','PVM','Iš viso','Išlaidų rūšis','Apmokėta','Pastaba']]
   .concat(L.map(a=>[a.code||'',a.sup,a.no,a.date,a.due||'',n(a.net),a.rate=='ne'?'ne PVM':a.rate+' %',n(a.vat),n(a.total),a.cat||'',a.paid?a.paidAt||'taip':'',a.note||'']));
  download('tiekeju-saskaitos-'+today()+'.csv','text/csv;charset=utf-8','﻿'+rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(';')).join('\n'));
  L.forEach(a=>a.exp=today());logAct('Tiekėjų sąskaitos eksportuotos Žanetai',`${L.length} sąsk., ${eur(L.reduce((x,a)=>x+(+a.total||0),0))}`);apSel.clear();save();render()},'Eksportuoti')}

