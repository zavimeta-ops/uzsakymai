/* Surenka admin/index.html iš admin/src/ dalių ir patikrina JavaScript sintaksę.
   Naudojimas: node tools/build.js            – surinkti
               node tools/build.js --check    – tik patikrinti, ar index.html sutampa su src */
const fs=require('fs'),path=require('path'),cp=require('child_process'),os=require('os');
const R=path.join(__dirname,'..'),S=path.join(R,'admin','src'),OUT=path.join(R,'admin','index.html');
const F=fs.readdirSync(S).filter(f=>/^\d\d-.*\.(html|js)$/.test(f)).sort();
const html=F.map(f=>fs.readFileSync(path.join(S,f),'utf8')).join('');
/* Sintaksės patikra: pagrindinis <script> (be type="module") */
const js=F.filter(f=>f.endsWith('.js')).map(f=>fs.readFileSync(path.join(S,f),'utf8')).join('');
const tmp=path.join(os.tmpdir(),'zv-check.js');fs.writeFileSync(tmp,js);
try{cp.execFileSync(process.execPath,['--check',tmp],{stdio:'pipe'})}catch(e){
  const m=String(e.stderr).match(/zv-check\.js:(\d+)/);let where='';
  if(m){let n=+m[1];for(const f of F.filter(f=>f.endsWith('.js'))){const c=fs.readFileSync(path.join(S,f),'utf8').split('\n').length-1;if(n<=c){where=` (${f}, ${n} eilutė)`;break}n-=c}}
  console.error('SINTAKSĖS KLAIDA'+where+'\n'+String(e.stderr).split('\n').slice(0,6).join('\n'));process.exit(1)}
const v=(html.match(/const ADMV='([^']+)'/)||[])[1];
if(process.argv.includes('--check')){const cur=fs.readFileSync(OUT,'utf8');if(cur!==html){console.error('admin/index.html nesutampa su admin/src – paleiskite node tools/build.js');process.exit(1)}console.log('OK, sutampa. Versija',v);process.exit(0)}
fs.writeFileSync(OUT,html);console.log(`Surinkta admin/index.html (${F.length} dalys, ${(html.length/1024).toFixed(0)} KB), versija ${v}`);
