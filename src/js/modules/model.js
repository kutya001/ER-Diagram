/* ================= МОДУЛИ: процедуры, функции, триггеры, view ================= */
const MT={P:{l:'процедура',s:'PROC',c:'#3f6fd8'},PC:{l:'CLR-процедура',s:'PROC',c:'#3f6fd8'},FN:{l:'скалярная функция',s:'FN',c:'#7a4fd0'},FS:{l:'CLR-функция',s:'FN',c:'#7a4fd0'},
  IF:{l:'табличная функция (inline)',s:'IF',c:'#9a5bd6'},TF:{l:'табличная функция',s:'TF',c:'#9a5bd6'},FT:{l:'CLR табличная функция',s:'TF',c:'#9a5bd6'},
  TR:{l:'триггер',s:'TRG',c:'#c8316e'},V:{l:'представление',s:'VIEW',c:'#0f8b8d'}};
const mtOf=m=>MT[m.y]||{l:m.y,s:m.y,c:'#5b6b7b'};
const mGroup=y=>y==='P'||y==='PC'?'P':y==='TR'?'TR':y==='V'?'V':'F';
const RW_L={r:'чтение',w:'запись',rw:'чтение+запись','?':'ссылка'},RW_C={r:'#0f8b8d',w:'#e0452c',rw:'#d97a12','?':'#7d8a98'};
Object.assign(S,{mods:[],modByKey:new Map(),tabMods:new Map(),tabTrg:new Map(),modSel:null,modHL:null,modBusy:false});
const mnote=k=>{S.notes.mods=S.notes.mods||{};let t=S.notes.mods[k];if(!t){t={};S.notes.mods[k]=t}return t};
const mDesc=m=>((S.notes.mods||{})[m.key]||{}).d||m.d||'';
const mNote=m=>((S.notes.mods||{})[m.key]||{}).n||'';

function buildMods(){
  const raw=Array.isArray(S.db.mods)?S.db.mods:[];
  S.mods=[];S.modByKey=new Map();S.tabMods=new Map();S.tabTrg=new Map();S.modSel=null;S.modHL=null;
  raw.forEach(r=>{if(!r||!r.n)return;const m={mi:S.mods.length,s:r.s||'dbo',n:r.n,y:String(r.y||'').trim(),d:r.d||'',cr:r.cr||'',md:r.md||'',enc:!!r.enc,
    pt:r.pt||null,ev:r.ev||'',io:!!r.io,dis:!!r.dis,ln:r.ln||0,z:r.z||null,def:r.def||null,prm:Array.isArray(r.prm)?r.prm:[],
    rr:Array.isArray(r.r)?r.r:String(r.r||'').split('|').filter(Boolean),refs:[],calls:[],by:[],ext:[],miss:[],node:-1,ptI:-1,fl:{},an:false};
    m.key=m.s+'.'+m.n;S.mods.push(m);S.modByKey.set(m.key,m)});
  if(!S.mods.length){modFinish();return}
  const curDb=normS(S.db.meta.db||''),tBy=new Map(),mBy=new Map();
  for(const n of S.nodes){const k=normS(n.t);(tBy.get(k)||tBy.set(k,[]).get(k)).push(n)}
  for(const m of S.mods){const k=normS(m.n);(mBy.get(k)||mBy.set(k,[]).get(k)).push(m)}
  const pick=(arr,sc,own)=>{if(!arr||!arr.length)return null;if(sc&&sc!=='?')return arr.find(x=>normS(x.s)===normS(sc))||null;
    return arr.find(x=>x.s==='dbo')||arr.find(x=>x.s===own)||(arr.length===1?arr[0]:null)};
  S.modResolve=(sc,nm,own)=>{let t=null,mo=null;
    if(sc&&sc!=='?'){t=S.nodeByKey.get(sc+'.'+nm)||null;mo=S.modByKey.get(sc+'.'+nm)||null}
    if(!t)t=pick(tBy.get(normS(nm)),sc,own);if(!mo)mo=pick(mBy.get(normS(nm)),sc,own);
    if(t&&mo&&normS(t.s)!==normS(mo.s)){if(t.s===(sc&&sc!=='?'?sc:own))mo=null;else t=null}
    return {t,mo}};
  for(const m of S.mods){
    const nd=S.nodeByKey.get(m.key);if(nd)m.node=nd.i;
    if(m.pt){const p=S.nodeByKey.get(m.pt);if(p){m.ptI=p.i;(S.tabTrg.get(p.i)||S.tabTrg.set(p.i,[]).get(p.i)).push(m)}}
    const seen=new Set();
    for(const x of m.rr){
      let p=x.split('.');let db=null;if(p.length>=3){db=p.slice(0,p.length-2).join('.');p=p.slice(-2)}
      if(db&&normS(db)!==curDb){m.ext.push(x);continue}
      const [sc,nm]=p.length===2?p:['?',p[0]];
      if(/^(sys|information_schema)$/i.test(sc)||/^(sp_|xp_|fn_listextendedproperty$)/i.test(nm)&&!S.modByKey.has('dbo.'+nm)){continue}
      const {t,mo}=S.modResolve(sc,nm,m.s);
      if(!t&&!mo){m.miss.push(sc==='?'?nm:sc+'.'+nm);continue}
      const key=t?t.key:mo.key;if(seen.has(key))continue;seen.add(key);
      if(mo===m)continue;
      m.refs.push({k:key,ti:t?t.i:-1,mo:mo||null,rw:'?'});
      if(mo){m.calls.push(mo);mo.by.push(m)}}
  }
  modFinish();
  if(S.mods.some(m=>m.z||m.def))modAnalyzeAll();
}
/* итоговые индексы: таблица → модули */
function modFinish(){
  S.tabMods=new Map();
  for(const m of S.mods)for(const r of m.refs)if(r.ti>=0){(S.tabMods.get(r.ti)||S.tabMods.set(r.ti,[]).get(r.ti)).push({m,rw:r.rw})}
  if(S.mods.length){S.depBy=new Map();
    for(const [ti,a] of S.tabMods){const n=S.nodes[ti];S.depBy.set(n.key,{s:n.s,t:n.t,m:a.length,n:a.slice(0,12).map(x=>x.m.key+' ('+x.m.y+')').join(',')})}}
  for(const m of S.mods){const w=m.refs.filter(r=>r.ti>=0&&/w/.test(r.rw)).length;m.nT=m.refs.filter(r=>r.ti>=0).length;m.nW=w}
  S.modVer=(S.modVer||0)+1;
}
/* --- распаковка COMPRESS (gzip, UTF-16LE) --- */
async function gunzipB64(b64){
  const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
  const st=new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'));
  const buf=await new Response(st).arrayBuffer();return new TextDecoder('utf-16le').decode(buf)}
async function modAnalyzeAll(){
  const ver=S.dbVer;S.modBusy=true;modInfo();
  const zs=S.mods.filter(m=>m.z&&!m.def);let bad=0;
  if(zs.length&&typeof DecompressionStream==='undefined'){toast('Браузер не умеет распаковывать код (нужен Chrome/Edge/Firefox 2023+)','err');zs.length=0}
  for(let i=0;i<zs.length;i+=40){
    await Promise.all(zs.slice(i,i+40).map(async m=>{try{m.def=await gunzipB64(m.z)}catch(e){bad++}m.z=null}));
    if(ver!==S.dbVer)return}
  let k=0;
  for(const m of S.mods){if(m.def)try{modAnalyze(m)}catch(e){console.warn('анализ',m.key,e)}
    if(++k%150===0){await new Promise(r=>setTimeout(r,0));if(ver!==S.dbVer)return}}
  S.modBusy=false;modFinish();modRefreshUI();
  const n=S.mods.filter(m=>m.def).length;if(n)toast(`Код модулей разобран: ${fmtN(n)}${bad?' · ошибок распаковки '+bad:''}`,'ok')}

