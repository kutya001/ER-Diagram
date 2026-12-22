/* ---- рабочие наборы ---- */
const wsKey=()=>'erdq.ws::'+S.noteKey,wsGet=()=>{try{return JSON.parse(localStorage.getItem(wsKey())||'[]')}catch(e){return[]}};
function wsRender(){$('#wsList').innerHTML=wsGet().map(w=>`<div class="imp"><div class="im" data-w="${esc2(w.name)}" style="cursor:pointer"><b>${esc2(w.name)}</b> <span class="m2">${w.vm==='erd'?'ERD':'граф'} · ${(w.eKeys||[]).length} табл</span></div><button class="miniBtn" data-wd="${esc2(w.name)}">✕</button></div>`).join('')||'<div class="m2" style="padding:4px 12px">Пока нет сохранённых наборов</div>'}
$('#wsSave').onclick=()=>{const name=$('#wsName').value.trim();if(!name)return toast('Введите название набора');
  const man={};for(const [i,p] of S.eMan)man[S.nodes[i].key]=p;const L=S.local;
  const w={name,vm:S.vm,eLay:S.eLay,eCols:S.eCols,eOrtho:S.eOrtho,eKeys:S.eList.map(i=>S.nodes[i].key),eMan:man,col:[...S.eCol].map(i=>S.nodes[i].key),
    local:L&&S.nodes[L.root]?{k:S.nodes[L.root].key,d:L.depth,r:L.dir,label:L.label,keys:L.label?[...S.localSet].map(i=>S.nodes[i].key):undefined}:null};
  const a=wsGet().filter(x=>x.name!==name);a.push(w);if(!lsSave(wsKey(),JSON.stringify(a)))return;wsRender();toast('Набор сохранён','ok')};
$('#wsList').addEventListener('click',e=>{
  const d=e.target.dataset.wd;if(d){lsSave(wsKey(),JSON.stringify(wsGet().filter(x=>x.name!==d)));wsRender();return}
  const nm=e.target.closest('[data-w]');if(!nm)return;const w=wsGet().find(x=>x.name===nm.dataset.w);if(!w)return;
  S.eLay=w.eLay||'LR';S.eCols=w.eCols==null?14:w.eCols;S.eOrtho=!!w.eOrtho;$('#eLay').value=S.eLay;$('#eCols').value=S.eCols;$('#eLine').value=S.eOrtho?1:0;
  const L=w.local;
  if(L&&L.keys){const ids=L.keys.map(k=>S.nodeByKey.get(k)).filter(Boolean).map(n=>n.i);if(ids.length)setLocalCustom(ids,L.label)}else if(L){const n=S.nodeByKey.get(L.k);if(n)setLocal(n.i,L.d,L.r)}else if(S.local)setLocal(null);
  const ids=(w.eKeys||[]).map(k=>S.nodeByKey.get(k)).filter(Boolean).map(n=>n.i);
  if(ids.length){S.eList=ids;S.eIn.fill(0);ids.forEach(i=>S.eIn[i]=1);S.eCol=new Set((w.col||[]).map(k=>S.nodeByKey.get(k)).filter(Boolean).map(n=>n.i));S.eMan=new Map();
    for(const k in w.eMan||{}){const n=S.nodeByKey.get(k);if(n)S.eMan.set(n.i,w.eMan[k])}erdLayout();erdFit();eInfo()}
  setVM(w.vm==='erd'?'erd':'graph');S.needDraw=true;saveSet()});
/* ---- теги, документация ---- */
$('#iTags').addEventListener('input',()=>{if(S.sel<0)return;tnote(S.nodes[S.sel].key).tg=$('#iTags').value;saveNotes();tagRender()});
function tagMap(){const m=new Map();for(const k in S.notes.tables){const t=S.notes.tables[k];if(!t.tg)continue;for(const g of t.tg.split(',').map(x=>x.trim().replace(/^#/,'')).filter(Boolean)){if(!m.has(g))m.set(g,[]);const n=S.nodeByKey.get(k);if(n)m.get(g).push(n.i)}}return m}
function tagRender(){const m=tagMap();$('#tagList').innerHTML=[...m].map(([g,a])=>`<span class="pchip" data-tg="${esc2(g)}">#${esc2(g)} ${a.length}</span>`).join('')||'<span class="m2">Тегов пока нет — добавьте в инспекторе</span>'}
$('#tagList').addEventListener('click',e=>{const g=e.target.closest('[data-tg]');if(!g)return;const ids=tagMap().get(g.dataset.tg)||[];S.cust=new Set(ids);S.custLabel='Тег #'+g.dataset.tg;refreshTableList();computeVis();setSideTab('paneTables','tabTables')});
function exportMd(){if(!S.db)return toast(NO_DB,'err');let o='# '+(S.db.meta.db||'БД')+' — заметки\n\n';
  for(const n of S.nodes){const t=S.notes.tables[n.key]||{},cs=n.cols.filter(c=>S.notes.cols[n.key+'|'+c.n]);if(!(t.d||t.n||t.tg||t.s||cs.length))continue;
    o+=`## ${t.s?'★ ':''}${n.key}\n`;if(t.tg)o+=`Теги: ${t.tg}\n\n`;if(t.d)o+=`${t.d}\n\n`;if(t.n)o+=`> ${t.n.replace(/\n/g,'\n> ')}\n\n`;
    if(cs.length){o+='| Поле | Тип | Заметка |\n|---|---|---|\n';for(const c of cs)o+=`| ${c.n} | ${c.y} | ${S.notes.cols[n.key+'|'+c.n].replace(/\|/g,'\\|')} |\n`;o+='\n'}}
  if(S.mods.length){let mo='';for(const m of S.mods){const nt=(S.notes.mods||{})[m.key]||{},ds=mDesc(m);if(!(ds||nt.n))continue;
      mo+=`### ${m.key} (${mtOf(m).l})\n`;if(ds)mo+=ds+'\n\n';if(nt.n)mo+='> '+nt.n.replace(/\n/g,'\n> ')+'\n\n';
      const ps=m.prm.filter(p=>p.i>0);if(ps.length)mo+='Параметры: '+ps.map(p=>'`'+p.n+' '+prmType(p)+(p.out?' OUTPUT':'')+'`').join(', ')+'\n\n';
      const tr=m.refs.filter(r=>r.ti>=0);if(tr.length)mo+='Таблицы: '+tr.map(r=>r.k+(r.rw==='?'?'':' ('+r.rw.toUpperCase()+')')).join(', ')+'\n\n'}
    if(mo)o+='\n# Процедуры и функции\n\n'+mo}
  download('erd_notes.md',o,'text/markdown')}
function exportSqlDoc(){
  if(!S.db)return toast(NO_DB,'err');
  const q=x=>"N'"+String(x).replace(/'/g,"''")+"'";let o='/* Описания из ERD Studio -> MS_Description */\nSET NOCOUNT ON;\n',cnt=0;
  const put=(n,col,txt)=>{cnt++;const full=q('['+n.s+'].['+n.t+']'),lv=`@level0type=N'SCHEMA',@level0name=${q(n.s)},@level1type=N'${n.type==='V'?'VIEW':'TABLE'}',@level1name=${q(n.t)}`+(col?`,@level2type=N'COLUMN',@level2name=${q(col)}`:'');
    const ex=col?`EXISTS(SELECT 1 FROM sys.extended_properties WHERE class=1 AND major_id=OBJECT_ID(${full}) AND minor_id=COLUMNPROPERTY(OBJECT_ID(${full}),${q(col)},'ColumnId') AND name=N'MS_Description')`:`EXISTS(SELECT 1 FROM sys.extended_properties WHERE class=1 AND major_id=OBJECT_ID(${full}) AND minor_id=0 AND name=N'MS_Description')`;
    o+=`IF ${ex}\n  EXEC sys.sp_updateextendedproperty @name=N'MS_Description',@value=${q(txt)},${lv};\nELSE\n  EXEC sys.sp_addextendedproperty @name=N'MS_Description',@value=${q(txt)},${lv};\nGO\n`};
  for(const n of S.nodes){const t=S.notes.tables[n.key];if(t&&t.d&&t.d!==n.d)put(n,null,t.d);for(const c of n.cols){const v=S.notes.cols[n.key+'|'+c.n];if(v&&v!==c.d)put(n,c.n,v)}}
  for(const m of S.mods){const t=(S.notes.mods||{})[m.key];if(!t||!t.d||t.d===m.d)continue;cnt++;
    const full=q('['+m.s+'].['+m.n+']'),L1=m.y==='V'?'VIEW':/^(P|PC)$/.test(m.y)?'PROCEDURE':m.y==='TR'?'TRIGGER':'FUNCTION';
    const lv=m.y==='TR'&&m.pt?`@level0type=N'SCHEMA',@level0name=${q(m.pt.split('.')[0])},@level1type=N'TABLE',@level1name=${q(m.pt.split('.').slice(1).join('.'))},@level2type=N'TRIGGER',@level2name=${q(m.n)}`:`@level0type=N'SCHEMA',@level0name=${q(m.s)},@level1type=N'${L1}',@level1name=${q(m.n)}`;
    o+=`IF EXISTS(SELECT 1 FROM sys.extended_properties WHERE class=1 AND major_id=OBJECT_ID(${full}) AND minor_id=0 AND name=N'MS_Description')\n  EXEC sys.sp_updateextendedproperty @name=N'MS_Description',@value=${q(t.d)},${lv};\nELSE\n  EXEC sys.sp_addextendedproperty @name=N'MS_Description',@value=${q(t.d)},${lv};\nGO\n`}
  if(!cnt)return toast('Нет новых описаний для выгрузки');download('ms_description_from_erd.sql',o,'text/plain');toast('Описаний в скрипте: '+cnt,'ok')}
$('#docMd').onclick=exportMd;$('#docSql').onclick=exportSqlDoc;
