/* ---- путь между таблицами ---- */
function pathFind(a,b){
  if(a===b)return[a];const prev=new Map([[a,-1]]),q=[a];let h=0,found=false;
  while(h<q.length&&!found){const u=q[h++];for(const {o} of S.adj[u]){if(prev.has(o)||S.hiddenNodes.has(S.nodes[o].key))continue;prev.set(o,u);if(o===b){found=true;break}q.push(o)}}
  if(!found)return null;const p=[];for(let x=b;x!==-1;x=prev.get(x))p.push(x);return p.reverse()}
function pathSql(p){
  const Q=qbQ,n0=S.nodes[p[0]];let sql=`SELECT *\nFROM ${Q(n0.s)}.${Q(n0.t)} t0`;
  for(let k=1;k<p.length;k++){const A=S.nodes[p[k-1]],B=S.nodes[p[k]],e=S.edges[S.adj[p[k-1]].find(x=>x.o===p[k]).e],nm=e.fks[0].name,rows=e.fks.filter(f=>f.name===nm);
    const cond=rows.map(f=>f.cs+'.'+f.ct===A.key?`t${k-1}.${Q(f.cc)} = t${k}.${Q(f.pc)}`:`t${k-1}.${Q(f.pc)} = t${k}.${Q(f.cc)}`).join(' AND ');
    sql+=`\nJOIN ${Q(B.s)}.${Q(B.t)} t${k} ON ${cond}${rows[0].virt?'  /* предполагаемая связь */':''}`}
  return sql+';'}
function pathRun(a,b){
  if(a<0||b<0)return;setSideTab('paneAn','tabAn');anInit();document.querySelectorAll('#anBox details')[1].open=true;
  $('#pA').value=S.nodes[a].key;$('#pB').value=S.nodes[b].key;const p=pathFind(a,b);S.path=p;
  if(!p){$('#pOut').textContent='Путь не найден: таблицы не связаны';$('#pSql').style.display='none';return}
  $('#pOut').innerHTML=p.map(i=>'<b>'+esc2(S.nodes[i].t)+'</b>').join(' → ')+' · переходов: '+(p.length-1);$('#pSql').style.display='block';$('#pSql').value=pathSql(p)}
const keyToIdx=v=>{v=v.trim();let n=S.nodeByKey.get(v);if(!n){const m=S.nodes.filter(x=>x.t.toLowerCase()===v.toLowerCase());if(m.length===1)n=m[0]}return n?n.i:-1};
$('#pGo').onclick=()=>{const a=keyToIdx($('#pA').value),b=keyToIdx($('#pB').value);if(a<0||b<0)return toast('Укажите обе таблицы (схема.имя)','err');pathRun(a,b)};
$('#pShow').onclick=()=>{if(S.path)setLocalCustom(S.path,'Путь '+S.nodes[S.path[0]].t+' → '+S.nodes[S.path[S.path.length-1]].t)};
$('#pCopy').onclick=()=>copyTxt($('#pSql').value);
$('#pNoBrk').onchange=e=>setBrk(!e.target.checked);
$('#pQb').onclick=()=>{const a=keyToIdx($('#pA').value),b=keyToIdx($('#pB').value);if(a<0||b<0)return toast('Укажите обе таблицы (схема.имя)','err');qbPath(a,b,true)};
