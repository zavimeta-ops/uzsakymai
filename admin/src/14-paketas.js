/* ---- Mėnesio paketas Žanetai: vienas Excel failas su sąskaitomis, mokėjimais, banku ir likučiais palyginimui su Rivile ----
   Nieko nekeičia, todėl veikia ir peržiūros teisėmis. xlsx sudaromas be bibliotekų (nesuspaustas ZIP). */
const CRC_T=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function zipStore(F){const E=new TextEncoder(),P=[],C=[];let off=0;const u=(n,b)=>{const a=[];for(let i=0;i<b;i++)a.push(n>>>(8*i)&255);return a};
 F.forEach(([n,s])=>{const N=E.encode(n),D=E.encode(s);let c=0xFFFFFFFF;for(const x of D)c=CRC_T[(c^x)&255]^(c>>>8);c=(c^0xFFFFFFFF)>>>0;
  const h=[...u(20,2),...u(0x800,2),...u(0,2),...u(0,2),...u(0x21,2),...u(c,4),...u(D.length,4),...u(D.length,4),...u(N.length,2),...u(0,2)];
  P.push(new Uint8Array([80,75,3,4,...h]),N,D);C.push(new Uint8Array([80,75,1,2,...u(20,2),...h,...u(0,2),...u(0,2),...u(0,2),...u(0,4),...u(off,4)]),N);off+=30+N.length+D.length});
 const cl=C.reduce((a,x)=>a+x.length,0);return new Blob([...P,...C,new Uint8Array([80,75,5,6,0,0,0,0,...u(F.length,2),...u(F.length,2),...u(cl,4),...u(off,4),0,0])],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
/* S: [{n:pavadinimas, w:[pločiai], rows:[[…]]}]. Langelis: tekstas, skaičius (2 skaitmenys po kablelio) arba {v,b,f,i} – paryškintas, formulė, sveikas skaičius */
function xlsxBlob(S){const X=s=>String(s??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),L=i=>String.fromCharCode(65+i),H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',R='http://schemas.openxmlformats.org/',M=R+'spreadsheetml/2006/main';
 const cell=(c,r,i)=>{const o=c&&typeof c=='object'?c:{v:c},ref=L(i)+(r+1);if(o.v==null&&!o.f)return '';if(o.v===''&&!o.f)return `<c r="${ref}" s="${o.b?1:0}"/>`;
  if(o.f)return `<c r="${ref}" s="${o.b?3:2}"><f>${X(o.f)}</f></c>`;if(typeof o.v=='number')return `<c r="${ref}" s="${o.i?0:o.b?3:2}"><v>${o.i?o.v:rnd(o.v)}</v></c>`;
  return `<c r="${ref}" s="${o.b?1:0}" t="inlineStr"><is><t xml:space="preserve">${X(o.v)}</t></is></c>`};
 const sh=s=>H+`<worksheet xmlns="${M}">${s.fz?`<sheetViews><sheetView workbookViewId="0"><pane ySplit="${s.fz}" topLeftCell="A${s.fz+1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`:''}<cols>${s.w.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${s.rows.map((r,k)=>`<row r="${k+1}">${r.map((c,i)=>cell(c,k,i)).join('')}</row>`).join('')}</sheetData><pageSetup paperSize="9" orientation="landscape"/></worksheet>`;
 return zipStore([['[Content_Types].xml',H+`<Types xmlns="${R}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${S.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
  ['_rels/.rels',H+`<Relationships xmlns="${R}package/2006/relationships"><Relationship Id="rId1" Type="${R}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
  ['xl/workbook.xml',H+`<workbook xmlns="${M}" xmlns:r="${R}officeDocument/2006/relationships"><sheets>${S.map((s,i)=>`<sheet name="${X(s.n)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets><calcPr fullCalcOnLoad="1"/></workbook>`],
  ['xl/_rels/workbook.xml.rels',H+`<Relationships xmlns="${R}package/2006/relationships">${S.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${R}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${S.length+1}" Type="${R}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
  ['xl/styles.xml',H+`<styleSheet xmlns="${M}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="4" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/></cellXfs></styleSheet>`],
  ...S.map((s,i)=>['xl/worksheets/sheet'+(i+1)+'.xml',sh(s)])])}
/* Mėnesio duomenys. Skolos skaičiuojamos mėnesio pabaigai: apmokėta vėliau – tą dieną dar buvo skola */
function zanData(m){const E=m+'-31',P=mAdd(m,-1)+'-31',inM=d=>(d||'').slice(0,7)==m,S=(L,f)=>rnd(L.reduce((a,x)=>a+(+f(x)||0),0)),by=k=>(a,b)=>String(a[k]||'')<String(b[k]||'')?-1:1;
 const inv=db.invoices.filter(i=>inM(i.date)).sort(by('date')),pay=db.invoices.filter(i=>i.paid&&inM(i.paidAt)).sort(by('paidAt')),opn=db.invoices.filter(i=>i.date&&i.date<=E&&!(i.paid&&(i.paidAt||'')<=E)).sort(by('date'));
 const I=apInd(),ap=(db.ap||[]).filter(a=>!a.open&&inM(a.date)).sort(by('date')),apO=(db.ap||[]).filter(a=>!a.inst&&!a.noDebt&&(a.date||'')<=E&&!(a.paid&&(a.paidAt||'')<=E)&&(!a.open||a.paid||apOpenOk(a,I))).sort(by('sup'));
 const tx=(db.bank.tx||[]).filter(t=>inM(t.d)),cov=(db.bank.stmts||[]).reduce((x,s)=>s.to>x?s.to:x,'');
 const late=db.invoices.filter(i=>(i.date||'')>E).map(i=>({i,v:S(invOrders(i.id).filter(o=>inM(o.doneAt)),total)})).filter(x=>x.v>0),nis=db.orders.filter(o=>!o.invoiceId&&done(o.status)&&inM(o.doneAt));
 return {m,E,inv,pay,opn,ap,apO,tx,cov,late,nis,S,b0:bankBalAt(P),b1:bankBalAt(E)}}
function zanSheets(m){const D=zanData(m),S=D.S,B=v=>({v,b:1}),cash=i=>isCashInv(i),r=[],F=(t,v)=>{const k=r.length+1;r.push([t,v,'',{f:`IF(C${k}="","",ROUND(B${k}-C${k},2))`}])},H=t=>r.push([],[B(t)]);
 r.push([B('UAB „Žavimeta“, '+mLabel(m))],['Sudaryta '+today()+' iš laboratorijos programos. Įrašykite Rivilės sumą – skirtumas suskaičiuojamas pats.'],[],[B('Rodiklis'),B('Programa, €'),B('Rivilė, €'),B('Skirtumas')]);
 r.push([B('Klientai')]);F('Išrašyta sąskaitų – pavedimu',S(D.inv.filter(i=>!cash(i)),invTot));F('Išrašyta sąskaitų – grynaisiais',S(D.inv.filter(cash),invTot));
 F('Gauta iš klinikų į banką',S(D.pay.filter(i=>pmK(i)!='cash'),invTot));F('Gauta iš klinikų grynaisiais',S(D.pay.filter(i=>pmK(i)=='cash'),invTot));F('Klinikų skola mėnesio pabaigoje',S(D.opn,invTot));
 H('Tiekėjai');F('Gauta sąskaitų be PVM',S(D.ap,a=>a.net));F('PVM',S(D.ap,a=>a.vat));F('Iš viso su PVM',S(D.ap,a=>a.total));F('Skola tiekėjams mėnesio pabaigoje',S(D.apO,a=>a.total));
 H('Bankas (Artea)');if(D.b0)F('Likutis mėnesio pradžioje',D.b0.v);F('Įplaukos',S(D.tx.filter(t=>t.a>0),t=>t.a));F('Išmokos',S(D.tx.filter(t=>t.a<0),t=>-t.a));if(D.b1)F('Likutis mėnesio pabaigoje',D.b1.v);
 H('Metų pajamos');F(m.slice(0,4)+' m. išrašyta nuo metų pradžios iki šiandien (sąskaitos)',limData(m.slice(0,4)).now);
 const W=[];if(D.cov<D.E.slice(0,8)+String(new Date(+m.slice(0,4),+m.slice(5),0).getDate()).padStart(2,'0'))W.push('Banko išrašai įkelti tik iki '+(D.cov||'—')+', todėl banko ir apmokėjimų skaičiai nepilni.');
 D.late.forEach(x=>W.push(`Šį mėnesį atlikti darbai, ${x.v.toFixed(2)} €, išrašyti vėlesne data (${x.i.date}): ${cni(x.i)}. Patikrinkite, kuriam laikotarpiui priklauso pajamos.`));
 if(D.nis.length)W.push(`Šį mėnesį atlikti, bet dar neišrašyti darbai: ${sum(D.nis).toFixed(2)} €.`);
 const nr=D.inv.filter(i=>!i.rivNo&&!/LAB\d/.test(i.no||''));if(nr.length)W.push(`Sąskaitų be Rivilės numerio: ${nr.length}.`);
 const un=unmTx().filter(t=>t.d.slice(0,7)==m);if(un.length)W.push(`Įplaukų, nesusietų su sąskaita: ${un.length} (${S(un,t=>t.a).toFixed(2)} €).`);
 D.tx.filter(t=>t.note&&(bkRule(t)||{}).cat=='Lėšų papildymas (ne pajamos)').forEach(t=>W.push(`${t.d}, ${t.cp}, ${t.a.toFixed(2)} €: ${t.note}`));
 if(W.length){H('Atkreipkite dėmesį');W.forEach(t=>r.push([t]))}
 const tot=(n,v,k)=>{const a=Array(n).fill('');a[0]=B('Iš viso');a[k]=B(v);return a},hd=a=>a.map(B);
 const iv=i=>[i.date||'',i.rivNo||'',cni(i),i.no||'',cash(i)?'Grynaisiais':'Pavedimu',invTot(i),i.paid?i.paidAt||'taip':''],ivH=hd(['Data','Rivilės Nr.','Klinika','Pavadinimas programoje','Būdas','Suma','Apmokėta']),ivW=[12,14,38,52,13,13,13];
 const ax=a=>[a.date||'',a.sup||'',a.code||'',a.no||'',a.due||'',+a.net||0,+a.vat||0,+a.total||0,a.cat||'',a.paid?a.paidAt||'taip':''],axH=hd(['Data','Tiekėjas','Kodas','Sąskaitos Nr.','Apmokėti iki','Be PVM','PVM','Iš viso','Rūšis','Apmokėta']),axW=[12,34,13,24,13,12,12,12,22,13];
 const out=[{n:'Palyginimas',w:[62,16,16,14],rows:r,fz:4},
  {n:'Klientų sąskaitos',w:ivW,fz:1,rows:[ivH,...D.inv.map(iv),tot(7,S(D.inv,invTot),5)]},
  {n:'Gauti apmokėjimai',w:[12,14,38,52,13,13],fz:1,rows:[hd(['Gauta','Rivilės Nr.','Klinika','Pavadinimas programoje','Būdas','Suma']),...D.pay.map(i=>[i.paidAt,i.rivNo||'',cni(i),i.no||'',pmK(i)=='cash'?'Grynaisiais':'Pavedimu',invTot(i)]),tot(6,S(D.pay,invTot),5)]},
  {n:'Klinikų skolos',w:ivW,fz:1,rows:[ivH,...D.opn.map(iv),tot(7,S(D.opn,invTot),5)]},
  {n:'Tiekėjų sąskaitos',w:axW,fz:1,rows:[axH,...D.ap.map(ax),tot(10,S(D.ap,a=>a.total),7)]},
  {n:'Skolos tiekėjams',w:axW,fz:1,rows:[axH,...D.apO.map(ax),tot(10,S(D.apO,a=>a.total),7)]},
  {n:'Bankas',w:[12,13,40,30,70,60],fz:1,rows:[hd(['Data','Suma','Gavėjas / mokėtojas','Rūšis','Paskirtis','Pastaba']),...D.tx.map(t=>[t.d,t.a,t.cp||'',(bkRule(t)||{}).cat||'Nepriskirta',t.r||'',t.note||'']),[B('Iš viso'),B(S(D.tx,t=>t.a))]]}];
 if(m>=balStart){const b=balCalc(m),Z=ZAN_BAL[m],C=[['open','Pradžioje'],['sub','Įnešta'],['inc','Gauta'],['exp','Išlaidos'],['mat','Medžiagos'],['vis','Bendros'],['bal','Balansas'],['isimta','Išimta'],['pct','Mokesčiai 32 %'],['lik','Po mokesčių']];
  out.push({n:'Dalininkų balansas',w:[18,...C.map(()=>14)],fz:1,rows:[hd(['Dalininkas',...C.map(c=>c[1])]),...BAL_P.map(n=>[n,...C.map(c=>+((b[c[0]]||{})[n])||0)]),[B('Iš viso'),...C.map(c=>B(S(BAL_P,n=>(b[c[0]]||{})[n])))],[],[Z?'Šį mėnesį Žaneta jau patvirtino – čia rodomas programos skaičiavimas.':'Programos skaičiavimas, Žaneta dar netvirtino.']]})}
 return out}
function zanDlg(){const cm=today().slice(0,7),d=$('#dlg'),L=[0,-1,-2,-3].map(k=>mAdd(cm,k)).filter(m=>m>='2026-11'),def=+today().slice(8)<=15&&L[1]?L[1]:cm;
 d.innerHTML=`<h3>Mėnesio paketas Žanetai</h3><p class="note" style="margin-top:-6px">Vienas Excel failas: palyginimas su Rivile, klientų sąskaitos ir skolos, tiekėjų sąskaitos ir skolos, bankas, dalininkų balansas. Programos duomenys nekeičiami.</p>
 <label>Mėnuo<select id="zp_m">${L.map(m=>`<option value="${m}" ${m==def?'selected':''}>${esc(mLabel(m))}</option>`).join('')}</select></label><div id="zp_w"></div>
 <div class="bt"><button class="g" onclick="$('#dlg').close()">Uždaryti</button><span style="flex:1"></span><button id="zp_ok">Atsisiųsti Excel</button></div>`;
 const w=()=>{const R=zanSheets($('#zp_m').value)[0].rows,k=R.findIndex(x=>x[0]&&x[0].v=='Atkreipkite dėmesį');$('#zp_w').innerHTML=k<0?'<p class="note">Pastabų nėra.</p>':'<p style="margin:8px 0 4px"><b>Prieš siunčiant atkreipkite dėmesį</b></p><ul style="margin:0 0 10px;padding-left:20px">'+R.slice(k+1).map(x=>`<li>${esc(x[0])}</li>`).join('')+'</ul>'};
 $('#zp_m').onchange=w;w();$('#zp_ok').onclick=()=>{const m=$('#zp_m').value;download('zavimeta-paketas-'+m+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',xlsxBlob(zanSheets(m)));toast('Paketas atsisiųstas.')};
 d.onclose=null;d.showModal()}
