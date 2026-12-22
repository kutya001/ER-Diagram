/* ---- экспорт ERD ---- */
/* Mermaid надёжно понимает только латиницу: имена транслитерируем и делаем уникальными, исходное имя — в кавычках */
const TRL={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'kh',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya',ө:'o',ү:'u',ң:'n',і:'i',ї:'yi',є:'ye',ґ:'g'};
const translit=s=>[...String(s)].map(c=>{const l=c.toLowerCase(),r=TRL[l];return r==null?c:c===l?r:r.charAt(0).toUpperCase()+r.slice(1)}).join('');
const mId=(s,used)=>{let b=translit(s).replace(/[^A-Za-z0-9_]/g,'_');if(!/^[A-Za-z]/.test(b))b='x'+b;let r=b,k=2;while(used.has(r.toLowerCase()))r=b+'_'+k++;used.add(r.toLowerCase());return r};
const mTx=s=>String(s).replace(/"/g,"'").replace(/\s+/g,' ').trim();
function toMermaid(){let o='erDiagram\n';const L=S.eList.map(i=>S.nodes[i]),used=new Set(),ids=new Map(L.map(n=>[n.i,mId(n.s+'_'+n.t,used)])),mid=n=>ids.get(n.i);
  for(const n of L){const cu=new Set(),plain=mid(n)===n.s+'_'+n.t;o+=`  ${mid(n)}${plain?'':`["${mTx(n.key)}"]`} {\n`;
    for(const c of n.cols){const id=mId(c.n,cu),d=[id===c.n?'':c.n,S.notes.cols[n.key+'|'+c.n]||c.d||''].filter(Boolean).join(' — ');o+=`    ${mId(c.y||'unknown',new Set())} ${id}${c.pk?' PK':c.fk?' FK':''}${d?` "${mTx(d)}"`:''}\n`}o+='  }\n'}
  const seen=new Set();for(const e of S.eEdges){const k=e.c+'>'+e.p+'>'+e.fk.cc;if(seen.has(k))continue;seen.add(k);o+=`  ${mid(S.nodes[e.p])} ||--o{ ${mid(S.nodes[e.c])} : "${mTx(e.fk.cc)}${e.fk.virt?' (?)':''}"\n`}return o}
/* строка DBML в одинарных кавычках: без переносов, спецсимволы экранированы */
const dbTx=s=>String(s).replace(/\s+/g,' ').trim().replace(/\\/g,'\\\\').replace(/'/g,"\\'"),dbId=s=>'"'+String(s).replace(/"/g,"'")+'"';
function toDbml(){let o='';for(const i of S.eList){const n=S.nodes[i];o+=`Table ${dbId(n.s)}.${dbId(n.t)} {\n`;for(const c of n.cols){const a=[];if(c.pk)a.push('pk');if(!c.nul)a.push('not null');if(c.idn)a.push('increment');const nn=S.notes.cols[n.key+'|'+c.n]||c.d;if(nn)a.push(`note: '${dbTx(nn)}'`);o+=`  ${dbId(c.n)} ${eFmt(c).replace(/\s/g,'')||'unknown'}${a.length?' ['+a.join(', ')+']':''}\n`}const td=descOf(n);if(td)o+=`\n  Note: '${dbTx(td)}'\n`;o+='}\n\n'}
  const seen=new Set();for(const e of S.eEdges){const C=S.nodes[e.c],P=S.nodes[e.p],k=e.c+e.fk.cc+e.p+e.fk.pc;if(seen.has(k))continue;seen.add(k);o+=`Ref: ${dbId(C.s)}.${dbId(C.t)}.${dbId(e.fk.cc)} > ${dbId(P.s)}.${dbId(P.t)}.${dbId(e.fk.pc)}\n`}return o}
function mkSvg(){const o=[],st={fillStyle:'#000',strokeStyle:'#000',lineWidth:1,font:'10px sans-serif',textAlign:'left',textBaseline:'alphabetic',globalAlpha:1,lineJoin:'miter'};let path='',dash='';
  const X=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;'),f1=v=>(+v).toFixed(1);
  const fnt=()=>{const m=/(\d+(?:\.\d+)?)px/.exec(st.font),w=/\b(700|bold)\b/.test(st.font)?700:/\b500\b/.test(st.font)?500:400;return `font-size="${m?m[1]:10}" font-weight="${w}"${/italic/.test(st.font)?' font-style="italic"':''} font-family="JetBrains Mono,IBM Plex Sans,monospace"`};
  const op=()=>st.globalAlpha<1?` opacity="${st.globalAlpha}"`:'';
  const c=Object.assign(st,{beginPath(){path=''},moveTo(x,y){path+=`M${f1(x)} ${f1(y)}`},lineTo(x,y){path+=`L${f1(x)} ${f1(y)}`},bezierCurveTo(a,b,c2,d,e,f){path+=`C${f1(a)} ${f1(b)} ${f1(c2)} ${f1(d)} ${f1(e)} ${f1(f)}`},closePath(){path+='Z'},
    arc(x,y,r){path+=`M${f1(x-r)} ${f1(y)}A${r} ${r} 0 1 0 ${f1(x+r)} ${f1(y)}A${r} ${r} 0 1 0 ${f1(x-r)} ${f1(y)}`},setLineDash(a){dash=a.length?a.join(','):''},
    stroke(){o.push(`<path d="${path}" fill="none" stroke="${st.strokeStyle}" stroke-width="${st.lineWidth}"${dash?` stroke-dasharray="${dash}"`:''}${op()}/>`)},fill(){o.push(`<path d="${path}" fill="${st.fillStyle}"${op()}/>`)},
    fillRect(x,y,w,h){o.push(`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${st.fillStyle}"${op()}/>`)},strokeRect(x,y,w,h){o.push(`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="none" stroke="${st.strokeStyle}" stroke-width="${st.lineWidth}"${op()}/>`)},
    fillText(t,x,y){o.push(`<text x="${f1(x)}" y="${f1(y)}" ${fnt()} fill="${st.fillStyle}" text-anchor="${st.textAlign==='right'?'end':'start'}"${op()}>${X(t)}</text>`)},
    save(){},restore(){},clearRect(){},setTransform(){},scale(){},translate(){}});
  return {c,out:()=>o.join('\n')}}
function toSvg(){
  const L=S.eList;if(!L.length)return '';let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const v of L){x0=Math.min(x0,S.ex[v]-S.eW[v]/2);x1=Math.max(x1,S.ex[v]+S.eW[v]/2);y0=Math.min(y0,S.ey[v]-S.eH[v]/2);y1=Math.max(y1,S.ey[v]+S.eH[v]/2)}
  const W=x1-x0+80,H=y1-y0+80,sv=mkSvg(),ov={...S.view},ow=vw,oh=vh;
  S.view={x:-x0+40,y:-y0+40,k:1};vw=W;vh=H;drawERD(sv.c);S.view=ov;vw=ow;vh=oh;S.needDraw=true;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f0(x0-40)} ${f0(y0-40)} ${f0(W)} ${f0(H)}" width="${f0(W)}" height="${f0(H)}"><rect x="${f0(x0-40)}" y="${f0(y0-40)}" width="${f0(W)}" height="${f0(H)}" fill="#e9edf2"/>\n${sv.out()}\n</svg>`}
const f0=v=>Math.round(v);
function expRender(){const f=$('#expFmt').value,ta=$('#expTa');$('#expInfo').textContent=S.eList.length+' табл';
  if(f==='png'){ta.value='PNG сохраняется с текущего вида ERD (кнопка «Скачать»).';return}
  ta.value=f==='mermaid'?toMermaid():f==='dbml'?toDbml():toSvg()}
function openExport(){if(!S.eList.length)return toast('В ERD нет таблиц: выберите таблицу и нажмите «▦ ERD»');if(S.vm!=='erd')setVM('erd');$('#expDlg').classList.add('on');expRender()}
$('#eExp').onclick=openExport;$('#expFmt').onchange=expRender;$('#expClose').onclick=()=>$('#expDlg').classList.remove('on');
$('#expDlg').addEventListener('mousedown',e=>{if(e.target.id==='expDlg')$('#expDlg').classList.remove('on')});
$('#expCopy').onclick=()=>copyTxt($('#expTa').value);
$('#expDl').onclick=()=>{const f=$('#expFmt').value;if(f==='png'){$('#expDlg').classList.remove('on');draw();setTimeout(()=>$('#btnPng').click(),60);return}
  download('erd.'+(f==='mermaid'?'mmd':f==='dbml'?'dbml':'svg'),$('#expTa').value,f==='svg'?'image/svg+xml':'text/plain')};
$('#eLine').onchange=e=>{S.eOrtho=e.target.value==='1';S.needDraw=true};
