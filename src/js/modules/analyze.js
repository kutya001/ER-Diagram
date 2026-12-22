/* --- разбор текста: комментарии/строки, цели записи, флаги --- */
function sqlStrip(t,keepStr){
  let o='',i=0;const L=t.length;
  while(i<L){const c=t[i],d=t[i+1];
    if(c==='-'&&d==='-'){const j=t.indexOf('\n',i);i=j<0?L:j;continue}
    if(c==='/'&&d==='*'){let dep=1,j=i+2;while(j<L&&dep){if(t[j]==='/'&&t[j+1]==='*'){dep++;j+=2}else if(t[j]==='*'&&t[j+1]==='/'){dep--;j+=2}else j++}o+=' ';i=j;continue}
    if(c==="'"){let j=i+1;while(j<L){if(t[j]==="'"){if(t[j+1]==="'"){j+=2;continue}break}j++}o+=keepStr?t.slice(i,j+1):"''";i=j+1;continue}
    if(c==='['){const j=t.indexOf(']',i);if(j<0){o+=t.slice(i);break}o+=t.slice(i,j+1);i=j+1;continue}
    o+=c;i++}
  return o}
const QN_PART=String.raw`(?:\[[^\]]+\]|"[^"]+"|[\p{L}_@#][\p{L}\p{N}_@#$]*)`;
const QN=String.raw`(${QN_PART}(?:\s*\.\s*${QN_PART}){0,3})`;
const TOPX=String.raw`(?:TOP\s*\(?[^)]*?\)?\s*(?:PERCENT\s+)?)?`;
const WR_RX=[
  new RegExp(String.raw`\bINSERT\s+${TOPX}(?:INTO\s+)?${QN}`,'giu'),
  new RegExp(String.raw`\bUPDATE\s+${TOPX}${QN}(?=\s*(?:WITH\s*\([^)]*\)\s*)?SET\b)`,'giu'),
  new RegExp(String.raw`\bDELETE\s+${TOPX}(?:FROM\s+)?${QN}`,'giu'),
  new RegExp(String.raw`\bMERGE\s+${TOPX}(?:INTO\s+)?${QN}`,'giu'),
  new RegExp(String.raw`\bTRUNCATE\s+TABLE\s+${QN}`,'giu'),
  new RegExp(String.raw`\bINTO\s+${QN}`,'giu')];
const KW_NOT_OBJ=new Set(['set','select','from','where','values','default','output','with','top','table','exec','execute','into','as','on','using','when','then','begin','end']);
const qnParts=s=>{const out=[],re=/\[([^\]]+)\]|"([^"]+)"|([^\s.\[\]"]+)/g;let m;while((m=re.exec(s)))out.push(m[1]||m[2]||m[3]);return out};
function modAnalyze(m){
  const raw=m.def,t=sqlStrip(raw,false),own=m.s;
  /* частоты идентификаторов (последняя часть имени) */
  const freq=new Map(),idRe=/\[([^\]]+)\]|([\p{L}_@#][\p{L}\p{N}_@#$]*)/gu;let x;
  while((x=idRe.exec(t))){const v=normS(x[1]||x[2]);freq.set(v,(freq.get(v)||0)+1)}
  const byName=new Map();for(const r of m.refs){const nm=normS(r.k.slice(r.k.indexOf('.')+1));(byName.get(nm)||byName.set(nm,[]).get(nm)).push(r)}
  const resolveRef=(parts)=>{const nm=normS(parts[parts.length-1]),sc=parts.length>1?normS(parts[parts.length-2]):null;
    const c=byName.get(nm);if(c){if(!sc||c.length===1)return c[0];return c.find(r=>normS(r.k.split('.')[0])===sc)||c[0]}return null};
  const aliasCache=new Map();
  const resolveAlias=a=>{const k=normS(a);if(aliasCache.has(k))return aliasCache.get(k);let res=null;
    const re=new RegExp(QN+String.raw`\s+(?:AS\s+)?`+a.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+String.raw`(?![\p{L}\p{N}_$])`,'giu');let mm;
    while((mm=re.exec(t))){const p=qnParts(mm[1]);if(p.length&&KW_NOT_OBJ.has(normS(p[p.length-1])))continue;const r=resolveRef(p);if(r){res=r;break}}
    aliasCache.set(k,res);return res};
  const wDirect=new Map(),wAlias=new Map(),wPos=new Set();
  for(const rx of WR_RX){rx.lastIndex=0;let mm;
    while((mm=rx.exec(t))){const pos=mm.index+mm[0].lastIndexOf(mm[1]);if(wPos.has(pos))continue;wPos.add(pos);
      const p=qnParts(mm[1]);if(!p.length)continue;const last=p[p.length-1];
      if(/^[@#]/.test(last)||KW_NOT_OBJ.has(normS(last))||/^(inserted|deleted)$/i.test(last))continue;
      let r=resolveRef(p),viaAlias=false;
      if(!r&&p.length===1){r=resolveAlias(last);viaAlias=!!r}
      if(!r)continue;
      const mp=viaAlias?wAlias:wDirect;mp.set(r,(mp.get(r)||0)+1)}}
  for(const r of m.refs){if(r.ti<0)continue;const nm=normS(r.k.slice(r.k.indexOf('.')+1));
    const occ=freq.get(nm)||0,wd=wDirect.get(r)||0,wa=wAlias.has(r)?1:0,w=wd+(wAlias.get(r)||0)>0;
    const rd=occ-wd-wa>0||(!w&&occ===0);r.rw=w?(rd?'rw':'w'):'r'}
  /* флаги */
  const F=m.fl={};
  F.dyn=/\bsp_executesql\b|\bEXEC(?:UTE)?\s*\(/i.test(t)||/\bEXEC(?:UTE)?\s+@[\w]+\b(?!\s*=)/i.test(t);
  F.cur=/\bCURSOR\b/i.test(t);F.nolock=/\bNOLOCK\b|\bREADUNCOMMITTED\b/i.test(t);
  F.star=/\bSELECT\s+(?:DISTINCT\s+)?(?:TOP\s*\(?\s*\d+\s*\)?\s*(?:PERCENT\s+)?)?\*/i.test(t);
  F.tran=/\bBEGIN\s+TRAN/i.test(t);F.tryc=/\bBEGIN\s+TRY\b/i.test(t);
  F.nocount=(m.y==='P')&&!/\bSET\s+NOCOUNT\s+ON\b/i.test(t);
  F.tmp=new Set((t.match(/#[\p{L}\p{N}_]+/gu)||[]).map(s=>s.toLowerCase())).size;
  m.lines=raw.split('\n').length;
  /* значения параметров по умолчанию (в каталоге для T-SQL их нет) */
  const tc=sqlStrip(raw,true),cp=tc.search(/\bCREATE\b|\bALTER\b/i);
  for(const p of m.prm){if(!p.n||p.i===0)continue;
    const re=new RegExp(p.n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+String.raw`(?![\p{L}\p{N}_@#$])`,'iu');const pos=tc.slice(Math.max(0,cp)).search(re);if(pos<0)continue;
    const st=Math.max(0,cp)+pos+p.n.length,seg=tc.slice(st,st+400);
    const dm=/^[^,@=;]*?=\s*(N?'(?:[^']|'')*'|[-+]?[\d.]+|NULL|[\p{L}_][\p{L}\p{N}_.]*(?:\(\))?)/iu.exec(seg);
    if(dm&&!/^(OUTPUT|OUT|READONLY|AS)$/i.test(dm[1]))p.dv=dm[1]}
  m.an=true}

