/* ---------- автодополнение ---------- */
function edWs(name){let w=SE.wsC.get(name);if(w)return w;const parts=String(name).replace(/([a-zа-яё0-9])([A-ZА-ЯЁ])/g,'$1 $2').replace(/([A-ZА-ЯЁ]+)([A-ZА-ЯЁ][a-zа-яё])/g,'$1 $2').split(/[\s_\-.]+/).filter(Boolean).map(normS);
  w={n:normS(name),w:parts,ini:parts.map(p=>p[0]).join('')};if(SE.wsC.size>60000)SE.wsC.clear();SE.wsC.set(name,w);return w}
function edScore(name,q,desc){if(!q)return 5;const W=edWs(name);
  if(W.n===q)return 0;if(W.n.startsWith(q))return 1;if(W.w.some(w=>w.startsWith(q)))return 2;if(q.length>=2&&W.ini.startsWith(q))return 2.5;if(W.n.includes(q))return 3;
  if(desc&&q.length>=2&&normS(desc).includes(q))return 4;return -1}
function edMkAlias(n,g,extra){const used=new Set(extra||[]);if(g){for(const k of g.als.keys())used.add(k)}
  let a=edWs(n.t).w.map(p=>p[0]).join('').replace(/[^\p{L}\p{N}_]/gu,'')||'t';if(!/^[\p{L}_]/u.test(a))a='t'+a;a=a.slice(0,4);
  const bad=x=>used.has(x)||QB_ALIAS_BAD.has(x)||QB_RES.has(x)||ED_KW.has(x.toUpperCase());
  if(bad(a)){const w0=edWs(n.t).w[0]||'t';for(const c of [w0.slice(0,2),w0.slice(0,3)])if(c.length>a.length&&!bad(c)){a=c;break}}
  if(bad(a)){let i=2;while(bad(a+i))i++;a=a+i}return a}
function edAliasOf(i,g){if(!g)return '';for(const r of g.refs)if(r.n===i)return r.alias||(g.refs.filter(x=>x.n!=null).length>1?(r.parts?r.parts[r.parts.length-1]:''):'');return ''}
function edEdgeConds(tI,newAl,r){const out=[],a=S.nodes[r.n],ra=r.alias||a.t,t=S.nodes[tI];
  for(const x of (S.adj&&S.adj[r.n])||[]){if(x.o!==tI)continue;const E=S.edges[x.e],by=new Map();for(const f of E.fks)(by.get(f.name)||by.set(f.name,[]).get(f.name)).push(f);
    for(const [nm,fs] of by){const self=tI===r.n;
      const cond=fs.map(f=>{const tChild=f.cs+'.'+f.ct===t.key;return self||tChild?`${newAl}.${qbQ(f.cc)} = ${ra}.${qbQ(f.pc)}`:`${newAl}.${qbQ(f.pc)} = ${ra}.${qbQ(f.cc)}`}).join(' AND ');
      out.push({cond,name:nm,virt:fs.every(f=>f.virt),via:ra,child:self||fs[0].cs+'.'+fs[0].ct===t.key})}}
  return out}
function edPrevSig(off){const A=SE.ana,T=A.T;let k=edTokAt(off-1,false);if(k<0&&off>0)k=T.findIndex(t=>t.s<off&&off<=t.e);while(k>=0&&(T[k].t==='ws'||T[k].t==='cm'))k--;return k}
function edAcCtx(force){
  const s=edTa.value,pos=edTa.selectionStart;if(edTa.selectionEnd!==pos||!SE.ana)return null;const A=SE.ana,T=A.T;
  const tk=edTokAt(pos,true);if(tk>=0){const t=T[tk],raw=s.slice(t.s,t.e);if((t.t==='str'||t.t==='cm')&&pos>t.s&&(pos<t.e||(t.t==='cm'&&raw.startsWith('--'))||T.uns===t.s||T.unc===t.s))return null}
  let a=pos;while(a>0&&ED_WORD.test(s[a-1]))a--;let from=a;if(a>0&&s[a-1]==='[')from=a-1;
  const pre=s.slice(a,pos);if(/^\d/.test(pre))return null;let to=pos;if(from<a&&s[pos]===']')to=pos+1;
  let parts=null,start=from;
  if(s[from-1]==='.'){parts=[];let j=from-1;
    while(j>=0&&s[j]==='.'){j--;let part;if(s[j]===']'){const o=s.lastIndexOf('[',j);if(o<0)break;part=s.slice(o+1,j).replace(/]]/g,']');j=o-1}else{const e2=j+1;while(j>=0&&ED_WORD.test(s[j]))j--;part=s.slice(j+1,e2)}parts.unshift(part)}
    start=j+1}
  const g=edSegAt(pos),pk=edPrevSig(start),pv=pk>=0?s.slice(T[pk].s,T[pk].e):'',pu=pk>=0&&T[pk].t==='id'?pv.toUpperCase():'';
  let d=0,clause='';for(let k=pk;k>=0&&g&&k>=g.t0;k--){const t=T[k];if(t.t==='ws'||t.t==='cm')continue;const v=s.slice(t.s,t.e);
    if(t.t==='op'){if(v===')')d++;else if(v==='('){if(d===0)break;d--}continue}
    if(d>0||t.t!=='id'||!(A.info[k]&&A.info[k].c==='sk'))continue;const u=v.toUpperCase();
    if(['FROM','JOIN','APPLY','WHERE','SELECT','SET','ON','GROUP','ORDER','HAVING','VALUES','INTO','UPDATE','EXEC','EXECUTE','USING','BY'].includes(u)){clause=u;break}}
  let mode='gen',join=false;
  if(parts)mode='dot';
  else if(['FROM','JOIN','APPLY','INTO','UPDATE','USING','TABLE','MERGE'].includes(pu)){mode='tab';join=pu==='JOIN'}
  else if(pv===','&&clause==='FROM')mode='tab';
  else if(pu==='EXEC'||pu==='EXECUTE')mode='exec';
  else if(pu==='ON'||((pu==='AND'||pu==='OR')&&clause==='ON'))mode='on';
  const tabCtx=parts?(['FROM','JOIN','APPLY','INTO','UPDATE','USING','TABLE','MERGE'].includes(pu)||(pv===','&&clause==='FROM')):mode==='tab';
  if(!force&&mode==='gen'){const I=pk>=0?A.info[pk]:null;if(pu==='AS'||(I&&(I.c==='tb'||I.c==='md')&&!pre.startsWith('@'))||(pk>=0&&T[pk].t==='op'&&pv===')'&&clause==='FROM'))return null;if(pre.length<2)return null}
  return {mode,join,pre,from,to,parts,g,pos,clause,tabCtx,pk,pu}}
function edAcItems(c){const q=normS(c.pre),it=[],X=edIx(),g=c.g,refs=g?g.refs:[],nodes=S.nodes||[];
  const hid=n=>S.hiddenNodes&&S.hiddenNodes.has(n.key);
  const tabItem=(n,sc,nameOnly)=>({k:'tbl',l:nameOnly?n.t:n.key,ins:nameOnly?qbQ(n.t):edQN(n),r:descOf(n)||fmtN(n.rows)+' стр',sc,n:n.i,tab:c.tabCtx});
  const modItem=(m,sc,nameOnly)=>{const y=m.y,k=y==='P'||y==='PC'?'proc':y==='V'?'view':(y==='IF'||y==='TF'||y==='FT')?'tvf':'sfn';
    let ins=nameOnly?qbQ(m.n):qbQ(m.s)+'.'+qbQ(m.n);if(k==='proc'&&c.mode==='exec'&&m.prm&&m.prm.length)ins+=' '+m.prm.filter(p=>p.n).map(p=>p.n+' = '+(p.out?p.n+' OUTPUT':'NULL')).join(', ');
    else if(k==='tvf'||k==='sfn')ins+='(\u0001)';return {k,l:nameOnly?m.n:m.key,ins,r:mDesc(m)||mtOf(m).l,sc,m}};
  if(c.mode==='dot'){const p=c.parts;let ref=null,n=null;
    if(p.length===1&&g){const l=normS(p[0]);ref=g.als.get(l)||g.impl.get(l)||null;if(ref&&ref.n!=null)n=nodes[ref.n]}
    if(!n&&!(ref&&(ref.derived||ref.cte||ref.tmp||ref.tvar))&&!(p.length===1&&X.sch.has(normS(p[0])))){const r=edResolve(p);if(r&&r.n)n=r.n}
    if(n){if(!q)it.push({k:'star',l:'*',ins:'*',r:'все колонки',sc:-1});
      n.cols.forEach((col,j)=>{const sc=edScore(col.n,q,qbDesc(n,col));if(sc<0)return;it.push({k:'col',l:col.n,ins:qbQ(col.n),r:eFmt(col)+(col.pk?' · PK':col.fk?' · FK':''),sc:sc+j/1e4,n:n.i,col:col.n})});return it}
    if(p.length===1&&X.sch.has(normS(p[0]))){const sl=normS(p[0]);
      for(const t of nodes){if(normS(t.s)!==sl||hid(t))continue;const sc=edScore(t.t,q,descOf(t));if(sc>=0)it.push(tabItem(t,sc,true))}
      for(const m of S.mods||[]){if(normS(m.s)!==sl||m.node>=0)continue;if(c.tabCtx&&!(m.y==='V'||m.y==='IF'||m.y==='TF'||m.y==='FT'))continue;const sc=edScore(m.n,q,mDesc(m));if(sc>=0)it.push(modItem(m,sc+.2,true))}}
    return it}
  if(c.mode==='tab'||c.mode==='exec'){
    if(c.mode==='tab'){
      if(c.join&&g){const seen=new Set(),used=[];refs.forEach((r,ri)=>{if(r.n==null||!S.adj)return;
        for(const x of S.adj[r.n]||[]){const t=nodes[x.o];if(!t||hid(t))continue;const sc=edScore(t.t,q,descOf(t));if(sc<0)continue;
          const al=edMkAlias(t,g,used);for(const cd of edEdgeConds(t.i,al,r)){const key=t.i+'|'+cd.cond;if(seen.has(key))continue;seen.add(key);
            it.push({k:'join',l:`${t.t} ${al} ON ${cd.cond}`,ins:`${edQN(t)} ${al} ON ${cd.cond}`,r:(cd.child?'← ':'→ ')+cd.via+(cd.virt?' · догадка':''),sc:sc-.6-(ri/(refs.length+1))*.3,n:t.i,cond:cd,noAl:true})}}});}
      const pool=q?nodes:(S.rankArr||[]).slice(0,60).map(i=>nodes[i]);
      for(const n of pool){if(hid(n))continue;const sc=edScore(n.t,q,descOf(n));if(sc>=0)it.push(tabItem(n,sc+(q?0:n.rows?0:.5)))}
      for(const m of S.mods||[]){if(m.node>=0||!(m.y==='V'||m.y==='IF'||m.y==='TF'||m.y==='FT'))continue;const sc=edScore(m.n,q,mDesc(m));if(sc>=0&&(q||it.length<80))it.push(modItem(m,sc+.3))}
      if(g)for(const ct of g.ctes){const sc=edScore(ct,q);if(sc>=0)it.push({k:'cte',l:ct,ins:ct,r:'CTE',sc:sc-.2})}}
    else for(const m of S.mods||[]){if(!(m.y==='P'||m.y==='PC'))continue;const sc=edScore(m.n,q,mDesc(m));if(sc>=0)it.push(modItem(m,sc))}
    for(const [l,s] of X.sch){if(q&&l.startsWith(q))it.push({k:'sch',l:s+'.',ins:qbQ(s)+'.',r:'схема',sc:1.2,again:true})}
    return it}
  if(c.mode==='on'&&g){const before=refs.filter(r=>r.n!=null&&SE.ana.T[r.k0]&&SE.ana.T[r.k0].s<c.pos),jr=before[before.length-1];
    if(jr){const jal=jr.alias||nodes[jr.n].t;for(const r of before){if(r===jr)continue;for(const cd of edEdgeConds(jr.n,jal,r)){const sc=edScore(cd.cond,q);if(sc>=0||!q)it.push({k:'on',l:cd.cond,ins:cd.cond,r:cd.name+(cd.virt?' · догадка':''),sc:-.5})}}}}
  // общий режим: колонки запроса, псевдонимы, переменные, функции, ключевые слова, шаблоны, таблицы
  const tabsIn=refs.filter(r=>r.n!=null&&nodes[r.n]),multi=tabsIn.length>1;
  for(const r of tabsIn){const n=nodes[r.n],al=r.alias||(multi?(r.parts?r.parts[r.parts.length-1]:n.t):'');
    n.cols.forEach((col,j)=>{const sc=edScore(col.n,q,qbDesc(n,col));if(sc<0||(!q&&!c.force))return;const lab=al?al+'.'+col.n:col.n;
      it.push({k:'col',l:lab,ins:al?(r.alias?r.alias:qbQ(al))+'.'+qbQ(col.n):qbQ(col.n),r:eFmt(col)+(col.pk?' · PK':col.fk?' · FK':''),sc:sc-.4+j/1e4,n:n.i,col:col.n})})}
  if(g)for(const [l,r] of g.als){if(!r.alias)continue;const sc=edScore(r.alias,q);if(sc>=0&&q)it.push({k:'alias',l:r.alias+'.',ins:r.alias+'.',r:r.n!=null?nodes[r.n].key:r.derived?'подзапрос':'',sc:sc-.3,n:r.n,again:true})}
  if(c.pre.startsWith('@')){const seen=new Set();for(const t of SE.ana.T){if(t.t!=='var')continue;const v=SE.ana.text.slice(t.s,t.e);if(seen.has(v)||t.e===c.pos)continue;seen.add(v);if(normS(v).startsWith(q))it.push({k:'var',l:v,ins:v,r:'переменная',sc:.5})}}
  if(q){for(const nm in ED_FNS){const sc=edScore(nm,q);if(sc>=0&&sc<3)it.push({k:'fn',l:nm,ins:nm==='EXISTS'?'EXISTS (SELECT 1 FROM \u0001 WHERE )':nm+'(\u0001)',r:ED_FNS[nm][1],sc:sc+.2,fn:nm})}
    for(const kw of ED_KW){const l=kw.toLowerCase();if(l.startsWith(q)&&!ED_FNS[kw])it.push({k:'kw',l:kw,ins:kw,r:'',sc:l===q?.6:1.3})}
    for(const sn of ED_SNIP)if(sn[0].startsWith(q))it.push({k:'snip',l:sn[0],ins:sn[1],r:sn[2],sc:sn[0]===q?.1:1.1,snip:sn})}
  if(q.length>=2){let n2=0;for(const n of nodes){if(hid(n))continue;const sc=edScore(n.t,q,descOf(n));if(sc>=0&&sc<4){it.push(tabItem(n,sc+.9));if(++n2>=40)break}}
    for(const m of S.mods||[]){if(m.node>=0)continue;const sc=edScore(m.n,q,mDesc(m));if(sc>=0&&sc<4)it.push(modItem(m,sc+1))}}
  return it}
const ED_KR={join:0,on:0,star:0,col:1,alias:1,var:1,cte:1,tbl:2,view:2,tvf:2,proc:2,sfn:3,sch:2,fn:3,snip:3,kw:4};
function edAcOpen(force,keep){const c=edAcCtx(force);if(!c){edAcHide();return}c.force=force;
  let L=edAcItems(c);if(!L.length){edAcHide();if(force&&!keep)toast('Подсказок нет для этого места');return}
  L.sort((a,b)=>a.sc-b.sc||ED_KR[a.k]-ED_KR[b.k]||a.l.length-b.l.length);
  const seen=new Set();L=L.filter(x=>{const k=x.k+'|'+x.ins;if(seen.has(k))return false;seen.add(k);return true}).slice(0,150);
  if(!force&&L.length===1&&normS(L[0].l)===normS(c.pre)&&L[0].k!=='snip'&&L[0].k!=='tbl'){edAcHide();return}
  SE.acL=L;SE.acSel=0;SE.acFrom=c.from;SE.acTo=c.to;SE.acCtx=c;SE.acOn=true;const q=normS(c.pre);
  $('#edAcL').innerHTML=L.map((x,k)=>{const K=ED_KC[x.k]||['?','#5b6b7b'];let lab=escapeHtml(x.l);const j=q?normS(x.l).indexOf(q):-1;if(j>=0)lab=escapeHtml(x.l.slice(0,j))+'<mark>'+escapeHtml(x.l.slice(j,j+q.length))+'</mark>'+escapeHtml(x.l.slice(j+q.length));
    const col=x.k==='tbl'&&x.n!=null?(S.schemaColor[S.nodes[x.n].s]||K[1]):x.k==='col'&&x.n!=null?typeColor((qbCol(S.nodes[x.n],x.col)||{}).y):K[1];
    return `<div class="ai${k?'':' on'}" data-k="${k}"><span class="k" style="background:${col}">${K[0]}</span><span class="l">${lab}</span><span class="r">${escapeHtml(x.r||'')}</span></div>`}).join('');
  edAcEl.classList.add('on');$('#edAcL').scrollTop=0;edAcDetail();edAcPlace()}
function edAcHide(){if(!SE.acOn)return;SE.acOn=false;edAcEl.classList.remove('on')}
function edAcMove(d){SE.acSel=clamp(SE.acSel+d,0,SE.acL.length-1);[...$('#edAcL').children].forEach((c,k)=>c.classList.toggle('on',k===SE.acSel));const on=$('#edAcL').children[SE.acSel];if(on)on.scrollIntoView({block:'nearest'});edAcDetail()}
function edAcPlace(){const c=edXY(SE.acFrom),wrap=$('#edWrap'),gw=edGut.offsetWidth,W=wrap.clientWidth,H=wrap.clientHeight;
  $('#edAcD').style.display=W<700?'none':'';const w=edAcEl.offsetWidth,h=edAcEl.offsetHeight;
  let x=gw+c.x-edScroll.scrollLeft-30,y=c.y+ED_LH-edScroll.scrollTop+2;if(y+h>H-4&&c.y-edScroll.scrollTop-h-2>=0)y=c.y-edScroll.scrollTop-h-2;
  edAcEl.style.left=clamp(x,4,Math.max(4,W-w-4))+'px';edAcEl.style.top=Math.max(2,y)+'px'}
function edColDet(n,cn){const c=qbCol(n,cn);if(!c)return '';const d=qbDesc(n,c),fk=S.db.fks.find(f=>f.cs+'.'+f.ct===n.key&&f.cc===c.n);
  return `<b>${escapeHtml(n.t+'.'+c.n)}</b><div>${escapeHtml(eFmt(c))}${c.pk?' · PK':''}${c.fk?' · FK':''}${c.nul?' · NULL':' · NOT NULL'}${c.idn?' · IDENTITY':''}</div><div style="margin-top:4px"><i>${escapeHtml(d||'нет описания')}</i></div>${fk?`<div style="margin-top:4px;color:#0f8b8d">→ ${escapeHtml(fk.ps+'.'+fk.pt+'.'+fk.pc)}</div>`:''}`}
function edTabDet(n,extra){const d=descOf(n);return `<b>${escapeHtml(n.key)}</b><div style="color:#5b6b7b;font-size:11px">${n.type==='V'?'VIEW · ':''}${fmtN(n.rows)} стр · ${n.cols.length} кол</div><div style="margin:4px 0"><i>${escapeHtml(d||'нет описания')}</i></div>${extra||''}
  <div style="font:11px var(--mono);color:#46586a">${n.cols.slice(0,16).map(c=>`<div>${c.pk?'🔑':c.fk?'🔗':'·'} ${escapeHtml(c.n)} <span style="color:#8493a2">${escapeHtml(eFmt(c))}</span></div>`).join('')}${n.cols.length>16?'<div>… ещё '+(n.cols.length-16)+'</div>':''}</div>`}
function edModDet(m){const T=mtOf(m);return `<b>${escapeHtml(m.key)}</b><div style="color:${T.c};font-size:11px;font-weight:700">${escapeHtml(T.l)}</div><div style="margin:4px 0"><i>${escapeHtml(mDesc(m)||'нет описания')}</i></div>${(m.prm||[]).length?'<div style="font:11px var(--mono)">'+m.prm.map(p=>escapeHtml((p.n||'RETURNS')+' '+(p.y||'')+(p.out?' OUTPUT':'')+(p.ro?' READONLY':''))).join('<br>')+'</div>':''}`}
function edAcDetail(){const x=SE.acL[SE.acSel],D=$('#edAcD');if(!x){D.innerHTML='';return}let h='';
  if((x.k==='tbl'||x.k==='join'||x.k==='alias')&&x.n!=null&&S.nodes[x.n])h=edTabDet(S.nodes[x.n],x.k==='join'?`<div style="margin:6px 0"><code>JOIN ${escapeHtml(x.ins)}</code></div>${x.cond&&x.cond.virt?'<div style="color:#b58900">связь предполагаемая (нет FK)</div>':''}`:'');
  else if(x.k==='col'&&x.n!=null)h=edColDet(S.nodes[x.n],x.col);
  else if(x.m)h=edModDet(x.m);
  else if(x.k==='fn')h=`<b>${escapeHtml(ED_FNS[x.fn][0])}</b><div style="margin-top:4px"><i>${escapeHtml(ED_FNS[x.fn][1])}</i></div>`;
  else if(x.k==='snip')h=`<b>шаблон «${escapeHtml(x.snip[0])}»</b> — ${escapeHtml(x.snip[2])}<div style="margin-top:6px"><code>${escapeHtml(x.snip[1].replace('\u0001','│'))}</code></div>`;
  else if(x.k==='on')h=`<b>Условие соединения</b><div style="margin-top:4px"><code>${escapeHtml(x.ins)}</code></div><div style="margin-top:4px">${escapeHtml(x.r)}</div>`;
  else if(x.k==='kw')h=`<b>${escapeHtml(x.l)}</b><div><i>ключевое слово T-SQL</i></div>`;
  else if(x.k==='sch')h=`<b>схема ${escapeHtml(x.l)}</b><div><i>после точки — таблицы схемы</i></div>`;
  else h=`<b>${escapeHtml(x.l)}</b><div><i>${escapeHtml(x.r||'')}</i></div>`;
  D.innerHTML=h+'<div style="margin-top:8px;color:#8493a2;font-size:10.5px">Enter / Tab — вставить · Esc — закрыть</div>'}
function edAcAccept(k){const x=SE.acL[k],c=SE.acCtx;if(!x)return;edAcHide();const s=edTa.value;let ins=x.ins;
  if(x.k==='tbl'&&x.tab&&!x.noAl&&$('#edAutoAl').checked&&x.n!=null){const rest=s.slice(c.to),m=/^[ \t]*(AS\s+)?([\p{L}_\[][\p{L}\p{N}_\]]*)/iu.exec(rest);
    if(!(m&&(m[1]||!ED_KW.has(m[2].toUpperCase()))))ins+=' '+edMkAlias(S.nodes[x.n],c.g)}
  if(x.k==='join'&&$('#edAutoAl').checked===false){}
  if(ins.includes('\n'))ins=edIndentText(ins,edLineInd(c.from));const ci=ins.indexOf('\u0001');if(ci>=0)ins=ins.replace('\u0001','');
  edReplace(c.from,c.to,ins,ci>=0?c.from+ci:null);
  if(x.again)setTimeout(()=>edAcOpen(true,true),0)}
edAcEl.addEventListener('mousedown',e=>{e.preventDefault();const r=e.target.closest('.ai');if(!r)return;const k=+r.dataset.k;if(k===SE.acSel||e.detail>1)edAcAccept(k);else{SE.acSel=k;edAcMove(0)}});
edAcEl.addEventListener('dblclick',e=>e.preventDefault());

