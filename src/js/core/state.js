/* ================= state ================= */
const S={
  db:null,nodes:[],nodeByKey:new Map(),edges:[],adj:null,
  px:null,py:null,vx:null,vy:null,rad:null,vis:null,visE:null,
  hiddenSch:new Set(),hiddenNodes:new Set(),hideIso:false,search:'',matchSet:null,
  mode:'schema',sel:-1,hover:-1,hlEdge:-1,nbMode:'all',
  schemaIdx:new Map(),schemaColor:{},anchors:null,
  alpha:0,notes:{},noteKey:'',colorCache:null,maxRows:1,rankArr:null,
  view:{x:0,y:0,k:.5},needDraw:true,gridOk:false
};
let CELL=130;
const A_MIN=.004;
/* ===== extended state ===== */
const PH_DEF=[['repel','Отталкивание узлов',0,12000,50,2600],['range','Дальность отталкивания',60,400,5,190],['collide','Жёсткость столкновений',0,2,.05,.55],['pad','Зазор между узлами',0,60,1,9],
['link','Притяжение по связям',0,.4,.005,.075],['dist','Длина связи',0,300,5,80],['linkDeg','Ослабление хабов (÷deg^x)',0,1,.05,0],['schG','Притяжение к своей схеме',0,.2,.002,.03],['cenG','Притяжение к центру',0,.05,.0005,.0025],
['damp','Инерция (сохранение скорости)',.5,.99,.01,.86],['vmax','Макс. скорость',2,60,1,16],['fmax','Лимит силы',2,60,1,16],['cool','Остывание (→1 = дольше)',.98,.9999,.0005,.9935],['jit','Дрожание',0,2,.05,0],['steps','Шагов физики за кадр',1,6,1,2],
['ea','Прозрачность связей',.05,1,.05,.3],['ew','Толщина связей',.3,4,.1,1]];
const PH_PRE={'По умолчанию':{},'Плотный кластер':{repel:1200,range:140,dist:40,link:.12,pad:4,schG:.05},'Разреженный':{repel:6500,range:260,dist:140,link:.05,pad:16},
'Кластеры по схемам':{schG:.09,link:.04,repel:2200,cenG:.003},'Только связи (без схем)':{schG:0,cenG:.004,link:.1},'Хабы в центре':{linkDeg:.8,link:.2,cenG:.01,schG:.01},
'Радиальные звёзды':{linkDeg:.5,link:.15,dist:60,repel:3600,schG:.01,cenG:.001},'Желе':{damp:.97,cool:.9995,jit:.2,link:.15,fmax:30,eternal:true},
'Быстрая укладка':{cool:.985,damp:.8,steps:4,vmax:30},'Спокойный':{damp:.7,vmax:6,fmax:6,cool:.98,steps:1},
'Читаемый (большие БД)':{repel:1800,range:150,pad:14,link:.06,dist:70,schG:.05,ea:.18,ew:.8},'Бледные связи':{ea:.12,ew:.6}};
S.ph={eternal:false,paused:false,preset:''};S.stars=new Set();PH_DEF.forEach(d=>S.ph[d[0]]=d[5]);
try{Object.assign(S.ph,JSON.parse(localStorage.getItem('erdq.phys')||'{}'))}catch(e){}
CELL=Math.max(60,S.ph.range);
Object.assign(S,{vm:'graph',vSave:{},eList:[],eEdges:[],eRoots:[],eHov:null,eDepth:1,eDirN:'all',eLay:'LR',eCols:14,sizeBy:'rows',local:null,localSet:null,notedSet:new Set(),eC:[],eRow:[],
  flt:{rmin:null,rmax:null,cmin:null,cmax:null,lmin:null,lmax:null,sort:'rows',dir:-1,note:false,star:false}});
const savePh=()=>{try{localStorage.setItem('erdq.phys',JSON.stringify(S.ph))}catch(e){}};
const isStar=n=>S.stars.has(n.key);
Object.assign(S,{lab:'name',scope:'nd',sIdxV:0,toks:[]});
const descOf=n=>(S.notes.tables[n.key]||{}).d||n.d||'';
const lbl=n=>{if(S.lab==='desc'){const d=descOf(n);if(d)return d}return n.t};
const clip=(t,m)=>t.length>m?t.slice(0,Math.max(1,m-1))+'…':t;
const normS=s=>String(s==null?'':s).toLowerCase().replace(/ё/g,'е');
function hlHtml(raw,toks){
  raw=String(raw==null?'':raw);if(!toks||!toks.length)return escapeHtml(raw);
  const re=new RegExp('('+toks.filter(Boolean).map(t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/[её]/g,'[её]')).join('|')+')','gi');let out='',last=0,m;
  while((m=re.exec(raw))){if(!m[0].length){re.lastIndex++;continue}if(m.index>last)out+=escapeHtml(raw.slice(last,m.index));out+='<mark>'+escapeHtml(m[0])+'</mark>';last=m.index+m[0].length}
  return out+escapeHtml(raw.slice(last))}
function hayOf(n,sc){sc=sc||S.scope;
  if(n._hv!==S.sIdxV){const t=S.notes.tables[n.key]||{};
    n._hN=normS(n.key+' '+(t.tg||''));n._hD=normS((t.d||'')+' '+(n.d||'')+' '+(t.n||''));
    let c='';for(const col of n.cols){c+=col.n+' ';const x=S.notes.cols[n.key+'|'+col.n]||col.d;if(x)c+=x+' '}
    n._hC=normS(c);n._hv=S.sIdxV;n._hA=null}
  switch(sc){case 'n':return n._hN;case 'd':return n._hD;case 'all':return n._hA||(n._hA=n._hN+' '+n._hD+' '+n._hC);default:return n._hND||(n._hND=n._hN+' '+n._hD)}}
const hasNote=n=>S.notedSet.has(n.key);
function refreshNoted(){S.sIdxV++;for(const n of S.nodes||[])n._hND=null;const o=new Set(),st=new Set();for(const k in S.notes.tables)if(S.notes.tables[k].s)st.add(k);S.stars=st;for(const k in S.notes.tables){const t=S.notes.tables[k];if(t.d||t.n)o.add(k)}for(const k in S.notes.cols){if(S.notes.cols[k])o.add(k.slice(0,k.lastIndexOf('|')))}S.notedSet=o}
function computeRad(){const sc=S.localSet?.6:1;for(const n of S.nodes){const i=n.i,r=S.sizeBy==='deg'?clamp(5+Math.log2((S.deg[i]|0)+1)*4.4,5,34):clamp(5+Math.log2(n.rows+1)*1.35,5,30);S.rad[i]=5+(r-5)*sc}S.gridOk=false}
function copyTxt(t){
  const done=()=>toast('Скопировано: '+(t.length>40?t.slice(0,40).replace(/\s+/g,' ')+'…':t),'ok');
  const fb=()=>{try{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;left:-9999px;top:0';document.body.appendChild(a);a.select();const ok=document.execCommand('copy');a.remove();ok?done():toast('Не удалось скопировать — выделите текст вручную','err')}catch(e){toast('Не удалось скопировать','err')}};
  try{navigator.clipboard.writeText(t).then(done,fb)}catch(e){fb()}}
function nbSetOf(root,depth,dir,cap){const seen=new Map([[root,0]]),q=[root];
  while(q.length&&seen.size<cap){const u=q.shift(),d=seen.get(u);if(d>=depth)continue;
    const L=dir==='up'?S.up[u]:dir==='dn'?S.dn[u]:S.up[u].concat(S.dn[u]);
    for(const v of L){if(seen.has(v)||S.hiddenSch.has(S.nodes[v].s)||S.hiddenNodes.has(S.nodes[v].key))continue;seen.set(v,d+1);q.push(v);if(seen.size>=cap)break}}
  return seen}


