/* ---- отчёты и модули ---- */
function sccs(){const N=S.nodes.length,idx=new Int32Array(N).fill(-1),low=new Int32Array(N),on=new Uint8Array(N),st=[],out=[];let c=0;
  for(let s0=0;s0<N;s0++){if(idx[s0]>=0)continue;const stack=[[s0,0]];idx[s0]=low[s0]=c++;st.push(s0);on[s0]=1;
    while(stack.length){const f=stack[stack.length-1],u=f[0];
      if(f[1]<S.up[u].length){const v=S.up[u][f[1]++];if(idx[v]<0){idx[v]=low[v]=c++;st.push(v);on[v]=1;stack.push([v,0])}else if(on[v])low[u]=Math.min(low[u],idx[v])}
      else{if(low[u]===idx[u]){const comp=[];let w;do{w=st.pop();on[w]=0;comp.push(w)}while(w!==u);if(comp.length>1)out.push(comp)}
        stack.pop();if(stack.length){const p=stack[stack.length-1][0];low[p]=Math.min(low[p],low[u])}}}}
  return out}
const dupBase=t=>t.toLowerCase().replace(/[_\-]?(old|bak|backup|copy|tmp|temp|new|arch|archive|test|v\d+|\d{4,8}|\d{1,2})$/,'').replace(/[_\-]+$/,'');
const REPS=[
 ['Без первичного ключа',()=>S.nodes.filter(n=>n.type!=='V'&&!n.cols.some(c=>c.pk)).map(n=>n.i)],
 ['Сироты (нет связей)',()=>S.nodes.filter(n=>n.type!=='V'&&S.deg[n.i]===0).map(n=>n.i)],
 ['Пустые таблицы',()=>!S.db.tables.some(t=>t.rows!=null)?null:S.nodes.filter(n=>n.type!=='V'&&n.rows===0).map(n=>n.i)],
 ['Хабы (топ-40)',()=>[...S.nodes.keys()].filter(i=>S.deg[i]>0).sort((a,b)=>S.deg[b]-S.deg[a]).slice(0,40)],
 ['Давно не использовались',()=>{if(!S.db.tables.some(t=>t.lu))return null;const lim=Date.now()-180*864e5;return S.nodes.filter(n=>n.type!=='V'&&(!n.lu||new Date(n.lu)<lim)).map(n=>n.i)}],
 ['Не используются в процедурах/функциях',()=>S.mods.length||(S.db.deps&&S.db.deps.length)?S.nodes.filter(n=>n.type!=='V'&&!S.depBy.has(n.key)&&!S.tabTrg.has(n.i)).map(n=>n.i):null],
 ['Пишут ≥3 модулей',()=>S.mods.length?[...S.tabMods].map(([i,a])=>[i,a.filter(x=>/w/.test(x.rw)).length]).filter(x=>x[1]>=3).sort((a,b)=>b[1]-a[1]).map(x=>x[0]):null],
 ['Таблицы с триггерами',()=>S.mods.length?[...S.tabTrg.keys()]:null],
 ['Циклы FK',()=>sccs().map(c=>({label:'цикл из '+c.length+': '+c.slice(0,3).map(i=>S.nodes[i].t).join(', ')+(c.length>3?'…':''),ids:c}))],
 ['Возможные дубли имён',()=>{const names=new Map();for(const n of S.nodes)if(n.type!=='V')names.set(n.t.toLowerCase(),(names.get(n.t.toLowerCase())||[]).concat(n.i));
   const m=new Map();for(const n of S.nodes){if(n.type==='V')continue;const b=dupBase(n.t);if(b===n.t.toLowerCase()||b.length<3||!names.has(b))continue;const g=m.get(b)||(m.set(b,[...names.get(b)]),m.get(b));g.push(n.i)}
   return [...m].map(([k,a])=>({label:k+' ×'+a.length+': '+a.slice(0,4).map(i=>S.nodes[i].t).join(', '),ids:a}))}]
];
$('#repBtns').innerHTML=REPS.map((r,i)=>`<span class="pchip" data-r="${i}">${r[0]}</span>`).join('');
function showRep(title,res){
  const H=$('#repHead'),L=$('#repList');
  if(res==null){H.innerHTML='';L.innerHTML='<div class="m2" style="padding:6px 12px">В выгрузке нет этих данных. Пересоберите SQL-скрипт с нужной опцией: «Число строк», «Последнее обращение» или «Процедуры».</div>';return}
  const grp=res.length&&typeof res[0]==='object';
  const ids=grp?[...new Set(res.flatMap(g=>g.ids))]:res;
  H.innerHTML=`<b>${esc2(title)}</b> · ${res.length}${ids.length?'<button class="miniBtn" data-x="list">в список</button><button class="miniBtn" data-x="graph">на графе</button>':''}`;
  L._ids=ids;L._t=title;
  L.innerHTML=grp?res.slice(0,200).map((g,k)=>`<div class="rr" data-g="${k}">${esc2(g.label)}</div>`).join(''):res.slice(0,300).map(i=>`<div class="rr" data-i="${i}">${esc2(S.nodes[i].key)}<small>${fmtN(S.nodes[i].rows)} стр · ${S.deg[i]|0} связ</small></div>`).join('');
  L._res=res}
$('#repBtns').addEventListener('click',e=>{const c=e.target.closest('.pchip');if(!c)return;const r=REPS[+c.dataset.r];showRep(r[0],r[1]())});
$('#repHead').addEventListener('click',e=>{const x=e.target.dataset.x,L=$('#repList');if(!x)return;
  if(x==='list'){S.cust=new Set(L._ids);S.custLabel=L._t;refreshTableList();computeVis();setSideTab('paneTables','tabTables')}else setLocalCustom(L._ids,L._t)});
function repClick(e){const L=e.currentTarget,r=e.target.closest('.rr');if(!r)return;if(r.dataset.g!=null){const g=L._res[+r.dataset.g];setLocalCustom(g.ids,g.label)}else gotoTable(+r.dataset.i)}
$('#repList').addEventListener('click',repClick);$('#grList').addEventListener('click',repClick);
const prefOf=n=>{const m=/^([A-Za-z0-9]+)_/.exec(n.t)||/^([a-z]{2,}|[A-Z]{2,}(?![a-z])|[A-Z][a-z]+)(?=[A-Z0-9_]|$)/.exec(n.t);return m?m[1].toLowerCase():null};
function showGroups(groups){const L=$('#grList');L._res=groups;L.innerHTML=groups.slice(0,80).map((g,k)=>`<div class="rr" data-g="${k}">${esc2(g.label)}<small>${g.ids.length}</small></div>`).join('')||'<div class="m2" style="padding:6px 12px">Групп не найдено</div>'}
$('#grPre').onclick=()=>{const m=new Map();for(const n of S.nodes){const p=prefOf(n);if(p)(m.get(p)||m.set(p,[]).get(p)).push(n.i)}
  showGroups([...m].filter(([k,a])=>a.length>=3&&a.length<S.nodes.length*.5).sort((a,b)=>b[1].length-a[1].length).map(([k,a])=>({label:'префикс «'+k+'»',ids:a})))};
$('#grCmp').onclick=()=>{const seen=new Uint8Array(S.nodes.length),out=[];
  for(let s0=0;s0<S.nodes.length;s0++){if(seen[s0])continue;const c=[s0];seen[s0]=1;for(let h=0;h<c.length;h++)for(const {o} of S.adj[c[h]])if(!seen[o]){seen[o]=1;c.push(o)}
    if(c.length>=2)out.push({label:'группа вокруг '+S.nodes[c.sort((a,b)=>S.deg[b]-S.deg[a])[0]].t,ids:c})}
  showGroups(out.sort((a,b)=>b.ids.length-a.ids.length).slice(0,80))};
