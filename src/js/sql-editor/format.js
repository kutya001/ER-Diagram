/* ---------- форматирование ---------- */
function edFormat(src,upper){
  const T=edLex(src),toks=[];let nlb=0;
  for(const t of T){const v=src.slice(t.s,t.e);if(t.t==='ws'){nlb+=(v.match(/\n/g)||[]).length;continue}toks.push({t:t.t,v,nl:nlb});nlb=0}
  for(let i=0;i<toks.length;i++){const x=toks[i],pv=toks[i-1],nx=toks[i+1];x.u=x.t==='id'?x.v.toUpperCase():'';
    x.kw=x.t==='id'&&ED_KW.has(x.u)&&!(pv&&pv.v==='.')&&!(nx&&nx.v==='.');
    x.out=upper&&x.t==='id'&&!(pv&&pv.v==='.')&&((x.kw&&ED_KWU.has(x.u))||((x.u==='NEXT'||x.u==='FIRST')&&pv&&pv.u==='FETCH')||(x.u==='ROW'&&nx&&nx.t==='id'&&nx.v.toUpperCase()==='ONLY')||(nx&&nx.v==='('&&(ED_FNS[x.u]||ED_KWFN.has(x.u))))?x.u:x.v;
    x.un=(x.v==='-'||x.v==='+')&&(!pv||(pv.t==='op'&&pv.v!==')')||(pv.kw&&!['NULL'].includes(pv.u)))}
  const IND=ED_IND;let out='',head=[],lineInd=0,prev=null,blank=false,needNl=-1,betw=false,fetch=false;
  const st=[{type:'top',base:0,cl:'',cs:0,blk:0}];let cur=st[0];
  const atLS=()=>{const i=out.lastIndexOf('\n');return out.length===0||/^[ \t]*$/.test(out.slice(i+1))};
  const nl=lv=>{lv=Math.max(0,lv);if(atLS()){const i=out.lastIndexOf('\n');out=out.slice(0,i+1);if(blank&&out.length&&!out.endsWith('\n\n'))out+='\n'}else{out=out.replace(/[ \t]+$/,'');out+=blank?'\n\n':'\n'}
    blank=false;out+=IND.repeat(lv);lineInd=lv;prev=null;
    /* готовое откладываем: иначе на каждой строке заново просматривался бы весь текст */
    if(out.length>4000){const i=out.lastIndexOf('\n')-1;if(i>0){head.push(out.slice(0,i));out=out.slice(i)}}};
  const sp=(a,b)=>{if(!a)return false;const bv=b.v,av=a.v;
    if(bv===','||bv===';'||bv===')'||bv==='.'||av==='('||av==='.'||av==='::'||bv==='::')return false;if(a.un)return false;
    if(bv==='('){if(a.t==='id'&&a.kw)return !ED_KWFN.has(a.u);if(a.t==='id'||a.t==='qid'){return !!a.tbl}return a.t!=='op'||av===')'?true:true}
    return true};
  const put=x=>{if(!atLS()&&sp(prev,x))out+=' ';out+=x.out;prev=x};
  const tabKw=new Set(['INTO','TABLE','VIEW','PROCEDURE','PROC','FUNCTION','UPDATE','MERGE','TRIGGER','INDEX']);
  for(let i=0;i<toks.length;i++){const x=toks[i],nx=toks[i+1],u=x.kw?x.u:'',paren=cur.type==='paren',inCase=cur.cs>0;
    if(x.nl>=2&&out)blank=true;
    if(x.t==='cm'){const line=x.v.startsWith('--');if(x.nl>0||!out)nl(needNl>=0?needNl:lineInd);else if(!atLS())out+=' ';out+=line?x.v.replace(/\s+$/,''):x.v;prev={v:'cm',t:'cm'};
      if(line||(nx&&nx.nl>0))needNl=needNl>=0?needNl:lineInd;continue}
    if(x.t==='id'||x.t==='qid'){let j=i-1;while(j>0&&toks[j].v==='.'&&(toks[j-1].t==='id'||toks[j-1].t==='qid'))j-=2;const bk=toks[j]===x?toks[i-1]:toks[j];x.tbl=!!(bk&&bk.kw&&tabKw.has(bk.u))}
    if(needNl>=0){const lv=needNl;needNl=-1;if(x.v!==';'||!prev||prev.t==='cm')nl(lv)}/* END CATCH; — точку с запятой не отрываем */
    if(x.t==='op'){
      if(x.v===';'){put(x);cur.cl='';betw=false;needNl=cur.base;continue}
      if(x.v==='('){const sub=nx&&nx.t==='id'&&['SELECT','WITH'].includes(nx.u);put(x);
        if(sub){const c={type:'sub',base:lineInd+1,ret:lineInd,cl:'',cs:0,blk:0};st.push(c);cur=c;nl(c.base)}else{const c={type:'paren',base:cur.base,ret:lineInd,cl:cur.cl,cs:0,blk:0};st.push(c);cur=c}continue}
      if(x.v===')'){if(st.length>1){const c=st.pop();cur=st[st.length-1];if(c.type==='sub')nl(c.ret)}put(x);continue}
      if(x.v===','){put(x);if(!paren&&!inCase&&(cur.cl==='select'||cur.cl==='set'||cur.cl==='from'))needNl=cur.base+1;else if(!paren&&cur.cl==='with')needNl=cur.base;continue}
      put(x);continue}
    if(!u||inCase&&u!=='END'&&u!=='CASE'){if(x.kw&&x.u==='CASE')cur.cs++;if(x.kw&&x.u==='AND'&&betw)betw=false;if(x.kw&&x.u==='BETWEEN')betw=true;put(x);continue}
    const pu=prev&&prev.kw?prev.u:'';
    switch(u){
      case 'CASE':cur.cs++;put(x);break;
      case 'END':if(cur.cs>0){cur.cs--;put(x)}else{cur.base=Math.max(0,cur.base-1);cur.blk=Math.max(0,cur.blk-1);nl(cur.base);put(x);if(nx&&nx.kw&&(nx.u==='TRY'||nx.u==='CATCH')){put(nx);i++}needNl=cur.base}break;
      case 'BEGIN':if(nx&&nx.kw&&['TRAN','TRANSACTION','DISTRIBUTED','DIALOG','CONVERSATION'].includes(nx.u)){nl(cur.base);put(x)}
        else{nl(cur.base);put(x);if(nx&&nx.kw&&(nx.u==='TRY'||nx.u==='CATCH')){put(nx);i++}cur.base++;cur.blk++;needNl=cur.base}break;
      case 'SELECT':if(!paren&&!(prev&&prev.v==='('))nl(cur.base);put(x);cur.cl='select';break;
      case 'FROM':if(fetch){fetch=false;put(x);cur.cl='';break}if(!paren&&pu!=='DELETE')nl(cur.base);put(x);cur.cl='from';break;
      case 'WHERE':case 'HAVING':if(!paren)nl(cur.base);put(x);cur.cl='where';break;
      case 'GROUP':case 'ORDER':if(!paren&&nx&&nx.u==='BY'&&!(prev&&prev.v==='('))nl(cur.base);put(x);if(nx&&nx.u==='BY'){put(nx);i++}cur.cl='list';break;
      case 'UNION':case 'EXCEPT':case 'INTERSECT':nl(cur.base);put(x);if(nx&&nx.u==='ALL'){put(nx);i++}needNl=cur.base;cur.cl='';break;
      case 'INNER':case 'LEFT':case 'RIGHT':case 'FULL':case 'CROSS':case 'OUTER':
        if(!paren&&nx&&(nx.kw&&['JOIN','APPLY','OUTER','HASH','LOOP','MERGE'].includes(nx.u))&&!(u==='OUTER'&&pu&&['LEFT','RIGHT','FULL'].includes(pu)))nl(cur.base);put(x);cur.cl='from';break;
      case 'JOIN':if(!paren&&!['INNER','LEFT','RIGHT','FULL','CROSS','OUTER','HASH','LOOP','MERGE'].includes(pu))nl(cur.base);put(x);cur.cl='from';break;
      case 'ON':put(x);if(cur.cl==='from')cur.cl='on';break;
      case 'AND':case 'OR':if(betw&&u==='AND'){betw=false;put(x);break}if(!paren&&(cur.cl==='where'||cur.cl==='on'))nl(cur.base+1);put(x);break;
      case 'BETWEEN':betw=true;put(x);break;
      case 'VALUES':if(!paren)nl(cur.base);put(x);cur.cl='values';break;
      case 'SET':if(!paren)nl(cur.base);put(x);cur.cl='set';break;
      case 'INTO':if(!paren&&cur.cl==='select')nl(cur.base);put(x);break;
      case 'OUTPUT':if(!paren&&['set','where','from','on','dml','values'].includes(cur.cl))nl(cur.base);put(x);break;
      case 'OPTION':if(!paren)nl(cur.base);put(x);break;
      case 'WHEN':if(!paren)nl(cur.base);put(x);break;
      case 'WITH':if(nx&&(nx.v==='('||(nx.kw&&['TIES','ROLLUP','CUBE','CHECK','NOCHECK','RECOMPILE','ENCRYPTION','SCHEMABINDING','EXECUTE','NOLOCK'].includes(nx.u)))){put(x);break}
        if(!paren)nl(cur.base);put(x);cur.cl='with';break;
      case 'ELSE':if(!paren)nl(cur.base);put(x);break;
      case 'GO':nl(0);put(x);blank=true;needNl=0;cur.base=0;cur.cl='';break;
      case 'INSERT':case 'UPDATE':case 'DELETE':case 'MERGE':
        if(paren||(prev&&prev.v===',')||['ON','FOR','AFTER','OF','INSTEAD','THEN'].includes(pu)||(nx&&nx.v==='(')){put(x);if(pu==='THEN')cur.cl='dml';break}nl(cur.base);put(x);cur.cl='dml';break;
      case 'DECLARE':case 'EXEC':case 'EXECUTE':case 'IF':case 'WHILE':case 'RETURN':case 'PRINT':case 'TRUNCATE':case 'DROP':case 'CREATE':case 'ALTER':case 'USE':case 'RAISERROR':case 'THROW':case 'OPEN':case 'CLOSE':case 'DEALLOCATE':
        if(paren||(prev&&(prev.v===','||prev.v==='='))||(u==='EXECUTE'&&pu==='WITH')||(u==='EXEC'&&pu==='INSERT')){put(x);break}nl(cur.base);put(x);cur.cl='';break;
      case 'FETCH':if(!paren&&!['ROWS','ROW'].includes(pu)&&!(prev&&prev.t==='num')){nl(cur.base);fetch=toks.slice(i+1,i+5).some(t=>t.u==='FROM')}put(x);break;
      default:put(x)}}
  return (head.join('')+out).replace(/[ \t]+$/,'')}
function edSameToks(a,b){const A=edLex(a).filter(t=>t.t!=='ws').map(t=>a.slice(t.s,t.e)),B=edLex(b).filter(t=>t.t!=='ws').map(t=>b.slice(t.s,t.e));if(A.length!==B.length)return false;
  for(let i=0;i<A.length;i++){const x=A[i],y=B[i];if(x===y)continue;if(x.startsWith('--')&&x.trimEnd()===y.trimEnd())continue;if(x.toUpperCase()===y.toUpperCase()&&/^[\p{L}_]/u.test(x))continue;return false}return true}
function edFormatCmd(){const s=edTa.value;let a=edTa.selectionStart,b=edTa.selectionEnd,whole=a===b;
  if(whole){a=0;b=s.length}else{a=s.lastIndexOf('\n',a-1)+1;const e=s.indexOf('\n',b>a&&s[b-1]==='\n'?b-1:b);b=e<0?s.length:e}
  const part=s.slice(a,b),ind=whole?'':/^[ \t]*/.exec(part)[0];if(!part.trim())return;
  let f=edFormat(part,$('#edUpper').checked);if(ind)f=ind+f.replace(/\n(?!\n)/g,'\n'+ind);if(whole&&s.endsWith('\n'))f+='\n';
  if(!edSameToks(part,f)){toast('Не удалось безопасно отформатировать этот фрагмент — текст не изменён','err');return}
  if(f===part){toast('Уже отформатировано');return}
  const caretRel=whole?Math.min(f.length,Math.round(edTa.selectionStart/Math.max(1,s.length)*f.length)):a;edReplace(a,b,f,whole?caretRel:a,whole?caretRel:a+f.length);toast(whole?'Скрипт отформатирован · Ctrl+Z — отменить':'Фрагмент отформатирован','ok')}
$('#edFmt').onclick=edFormatCmd;

