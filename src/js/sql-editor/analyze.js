/* ---------- лексер ---------- */
function edLex(s){const T=[],L=s.length;let i=0;
  while(i<L){const c=s[i],st=i;let t;
    if(c===' '||c==='\t'||c==='\n'||c==='\r'){while(i<L&&(s[i]===' '||s[i]==='\t'||s[i]==='\n'||s[i]==='\r'))i++;t='ws'}
    else if(c==='-'&&s[i+1]==='-'){while(i<L&&s[i]!=='\n')i++;t='cm'}
    else if(c==='/'&&s[i+1]==='*'){let d=0;while(i<L){if(s[i]==='/'&&s[i+1]==='*'){d++;i+=2}else if(s[i]==='*'&&s[i+1]==='/'){d--;i+=2;if(!d)break}else i++}t='cm';if(d>0)T.unc=st}
    else if(c==="'"||((c==='N'||c==='n')&&s[i+1]==="'")){i+=c==="'"?1:2;let ok=false;while(i<L){if(s[i]==="'"){if(s[i+1]==="'"){i+=2;continue}i++;ok=true;break}i++}t='str';if(!ok)T.uns=st}
    else if(c==='['){i++;while(i<L){if(s[i]===']'){if(s[i+1]===']'){i+=2;continue}i++;break}if(s[i]==='\n')break;i++}t='qid'}
    else if(c==='"'){i++;while(i<L&&s[i]!=='"'&&s[i]!=='\n')i++;if(s[i]==='"')i++;t='qid'}
    else if((c>='0'&&c<='9')||(c==='.'&&s[i+1]>='0'&&s[i+1]<='9'&&!(i>0&&ED_WORD.test(s[i-1])))){
      if(c==='0'&&(s[i+1]==='x'||s[i+1]==='X')){i+=2;while(i<L&&/[0-9a-fA-F]/.test(s[i]))i++}
      else{while(i<L&&((s[i]>='0'&&s[i]<='9')||s[i]==='.'))i++;if((s[i]==='e'||s[i]==='E')&&/[-+0-9]/.test(s[i+1]||'')){i+=2;while(i<L&&s[i]>='0'&&s[i]<='9')i++}}t='num'}
    else if(c==='@'){i++;while(i<L&&ED_WORD.test(s[i]))i++;t='var'}
    else if(c==='#'){i++;while(i<L&&ED_WORD.test(s[i]))i++;t='tmp'}
    else if(ED_WORD.test(c)){while(i<L&&ED_WORD.test(s[i]))i++;t='id'}
    else{const two=s.substr(i,2);i+=['<=','>=','<>','!=','!<','!>','+=','-=','*=','/=','%=','&=','|=','^=','||','::'].includes(two)?2:1;t='op'}
    T.push({t,s:st,e:i})}
  return T}
const edUnq=v=>v[0]==='['?v.slice(1,v.endsWith(']')?-1:undefined).replace(/]]/g,']'):v[0]==='"'?v.replace(/^"|"$/g,''):v;

/* ---------- разбор: таблицы, псевдонимы, колонки, проверки ---------- */
const ED_TABKW={FROM:'from',JOIN:'join',APPLY:'apply',INTO:'into',UPDATE:'upd',USING:'from',MERGE:'into',EXEC:'exec',EXECUTE:'exec'};
const ED_CLKW={WHERE:'where',HAVING:'having',SELECT:'select',SET:'set',ON:'on',GROUP:'group',ORDER:'order',VALUES:'values',UNION:'',EXCEPT:'',INTERSECT:'',OUTPUT:'',WHEN:'',OPTION:'',FOR:''};
/* имя с другой базой (Другая.dbo.T): проверить его по нашей выгрузке нельзя */
const edForeign=p=>p.length>=3&&!!p[p.length-3]&&!!S.db&&normS(p[p.length-3])!==normS(S.db.meta.db||'');
const ED_STRUCT=new Set('SELECT FROM WHERE JOIN ON AS INNER LEFT RIGHT FULL CROSS OUTER APPLY GROUP ORDER BY HAVING UNION SET VALUES WITH INTO UPDATE DELETE INSERT AND OR NOT EXEC EXECUTE TOP DISTINCT CASE WHEN THEN ELSE END GO USING MERGE OUTPUT OPTION'.split(' '));
const ED_JPRE=new Set(['AS','OUTER','INNER','LEFT','RIGHT','FULL','CROSS','LOOP','HASH','MERGE','REMOTE']);
const ED_STOP=new Set(['SELECT','INSERT','UPDATE','DELETE','MERGE','EXEC','EXECUTE','DECLARE','IF','WHILE','BEGIN','END','PRINT','RETURN','TRUNCATE','DROP','CREATE','ALTER','WITH']);
function edAnalyze(text){
  const T=edLex(text),N=T.length,info=new Array(N),lint=[],segs=[],done=new Uint8Array(N);
  const sig=[];for(let k=0;k<N;k++){const t=T[k].t;if(t!=='ws'&&t!=='cm')sig.push(k)}
  const V=k=>text.slice(T[k].s,T[k].e),U=k=>k!=null&&k>=0&&T[k]&&T[k].t==='id'?V(k).toUpperCase():'';
  const isNm=k=>k!=null&&T[k]&&(T[k].t==='id'||T[k].t==='qid');
  const isKw=p=>{const k=sig[p];if(k==null||T[k].t!=='id')return false;const prev=sig[p-1],next=sig[p+1];
    if(prev!=null&&V(prev)==='.'&&T[prev].e===T[k].s)return false;if(next!=null&&V(next)==='.'&&T[next].s===T[k].e)return false;return ED_KW.has(V(k).toUpperCase())};
  let seg;const newSeg=k=>{seg={t0:k,t1:N,refs:[],als:new Map(),impl:new Map(),ctes:new Set(),uses:[],singles:[],unres:[],dml:null};segs.push(seg)};newSeg(0);
  let depth=0,expTab=null,cl='',crossJ=false;const stk=[];
  const closeDml=()=>{if(seg.dml&&!seg.dml.where)lint.push({s:T[seg.dml.k].s,e:T[seg.dml.k].e,k:seg.dml.k,sev:'w',msg:seg.dml.u+' без WHERE (и без JOIN) затронет все строки таблицы'});seg.dml=null};
  const endSeg=k=>{closeDml();seg.t1=k;edSegFinish(seg,T,V,info,lint)};
  const matchParen=p=>{let d=0;for(let q=p;q<sig.length;q++){const v=V(sig[q]);if(T[sig[q]].t!=='op')continue;if(v==='(')d++;else if(v===')'){d--;if(!d)return q}}return -1};
  const aliasAt=p=>{ // псевдоним после ссылки на таблицу: [AS] имя
    let q=p;if(U(sig[q])==='AS')q++;const k=sig[q];
    if(isNm(k)&&!(T[k].t==='id'&&ED_KW.has(V(k).toUpperCase()))&&!(sig[q+1]!=null&&V(sig[q+1])==='.'))return q;return -1};
  for(let p=0;p<sig.length;p++){
    const k=sig[p],tk=T[k],v=V(k);if(done[k])continue;
    if(tk.t==='op'){
      if(v===';'){endSeg(k);newSeg(k+1);depth=0;stk.length=0;expTab=null;cl='';continue}
      if(v==='('){
        if(expTab==='from'||expTab==='join'||expTab==='apply'){ // производная таблица (подзапрос) с псевдонимом
          const q=matchParen(p);if(q>0){const ap=aliasAt(q+1);if(ap>0){const ak=sig[ap];done[ak]=1;info[ak]={c:'al'};const ref={derived:true,alias:edUnq(V(ak)),k0:k,ak,join:expTab==='join'};seg.refs.push(ref);seg.als.set(normS(ref.alias),ref)}}}
        stk.push({s:tk.s,k,cl,expTab,depth});depth++;cl='';expTab=null;continue}
      if(v===')'){if(!stk.length){lint.push({s:tk.s,e:tk.e,k,sev:'e',msg:'Лишняя закрывающая скобка'});continue}const o=stk.pop();depth--;cl=o.cl;expTab=null;continue}
      if(v===','){if(cl==='from')expTab='from';
        else if(cl==='with'){const nk=sig[p+1];if(isNm(nk)&&U(sig[p+2])==='AS'||isNm(nk)&&sig[p+2]!=null&&V(sig[p+2])==='('){seg.ctes.add(normS(edUnq(V(nk))));info[nk]={c:'tb'};done[nk]=1}}}
      continue}
    if(tk.t==='var'||tk.t==='str'||tk.t==='num'){
      if(tk.t==='var'&&['from','join','upd','into'].includes(expTab)){const ap=aliasAt(p+1);const ref={tvar:true,alias:ap>0?edUnq(V(sig[ap])):'',k0:k};if(ap>0){const ak=sig[ap];done[ak]=1;info[ak]={c:'al'};seg.als.set(normS(ref.alias),ref)}seg.refs.push(ref);expTab=null;continue}
      if(tk.t==='var'&&expTab==='exec'&&sig[p+1]!=null&&V(sig[p+1])==='=')continue;
      expTab=null;continue}
    if(tk.t==='id'&&isKw(p)&&!(expTab&&expTab!=='exec'&&!ED_STRUCT.has(v.toUpperCase())&&edIx().byName.has(normS(v)))){
      const u=v.toUpperCase();info[k]={c:'sk'};
      if(u==='GO'){endSeg(k);newSeg(k+1);depth=0;stk.length=0;expTab=null;cl='';continue}
      if(ED_STOP.has(u)&&depth===0&&seg.dml&&!(u==='WITH'&&sig[p+1]!=null&&V(sig[p+1])==='('))closeDml();
      if((u==='UPDATE'||u==='DELETE')&&depth===0){const pu=U(sig[p-1]),nv=sig[p+1]!=null?V(sig[p+1]):'';
        if(!['ON','FOR','AFTER','OF','INSTEAD','THEN'].includes(pu)&&nv!==','&&nv!=='('&&!(p>0&&V(sig[p-1])===','))seg.dml={k,u,where:false}}
      if((u==='WHERE'||u==='JOIN'||u==='APPLY'||(u==='CURRENT'&&U(sig[p-1])==='OF'))&&depth===0&&seg.dml)seg.dml.where=true;
      if(u==='CROSS')crossJ=true;
      if((u==='PIVOT'||u==='UNPIVOT')&&sig[p+1]!=null&&V(sig[p+1])==='('){const q=matchParen(p+1),ap=q>0?aliasAt(q+1):-1;
        if(ap>0){const ak=sig[ap],ref={derived:true,alias:edUnq(V(ak)),k0:k,ak};done[ak]=1;info[ak]={c:'al'};seg.refs.push(ref);seg.als.set(normS(ref.alias),ref)}expTab=null;continue}
      if(ED_TABKW[u]){
        if(u==='UPDATE'&&(sig[p+1]!=null&&V(sig[p+1])==='('))continue;      // IF UPDATE(col) в триггерах
        if(u==='FROM'&&[1,2,3].some(d=>U(sig[p-d])==='FETCH')){expTab=null;continue}
        if(u==='INTO'&&U(sig[p-1])!=='INSERT'&&U(sig[p-1])!=='MERGE')expTab='intoNew';else expTab=ED_TABKW[u];
        if(u==='JOIN'){cl='from';expTab=crossJ?'cjoin':'join';crossJ=false}else if(u==='APPLY'){cl='from';crossJ=false}else if(u==='FROM'||u==='USING')cl='from';
        continue}
      if(u==='TABLE'&&['TRUNCATE','DROP','ALTER','CREATE'].includes(U(sig[p-1]))){expTab=U(sig[p-1])==='CREATE'?'intoNew':'tab';continue}
      if(u==='WITH'){const nk=sig[p+1];if(isNm(nk)&&(U(sig[p+2])==='AS'||(sig[p+2]!=null&&V(sig[p+2])==='('&&!/^(NOLOCK|READPAST)$/i.test(V(nk))))){cl='with';seg.ctes.add(normS(edUnq(V(nk))));info[nk]={c:'tb'};done[nk]=1;continue}}
      if(u in ED_CLKW){cl=ED_CLKW[u];expTab=null}
      else if(!ED_JPRE.has(u))expTab=null;
      continue}
    if(tk.t==='id'||tk.t==='qid'||tk.t==='tmp'||(tk.t==='op'&&v==='*')){
      // цепочка имён a.b.c
      let q=p;const parts=[edUnq(v)],toks=[k];
      while(q+1<sig.length){const d=sig[q+1];if(!(T[d].t==='op'&&V(d)==='.'&&T[d].s===T[sig[q]].e))break;
        const nk=sig[q+2];if(nk!=null&&T[nk].s===T[d].e&&(T[nk].t==='id'||T[nk].t==='qid'||(T[nk].t==='op'&&V(nk)==='*'))){parts.push(V(nk)==='*'?'*':edUnq(V(nk)));toks.push(nk);q+=2}
        else if(nk!=null&&T[nk].t==='op'&&V(nk)==='.'&&T[nk].s===T[d].e){parts.push('');toks.push(-1);q+=1}else{q+=1;break}}
      for(const t of toks)if(t>=0)done[t]=1;
      const nxt=sig[q+1],nv=nxt!=null?V(nxt):'',call=nv==='('&&T[nxt].s>=T[sig[q]].e;
      if(tk.t==='tmp'&&!expTab){for(const t of toks)if(t>=0&&!info[t])info[t]={c:'st'};continue}
      if(expTab&&expTab!=='exec'){
        const kind=expTab;expTab=null;let ref={parts,toks,k0:k,join:kind==='join',cjoin:kind==='cjoin',kind};
        const one=parts.length===1?normS(parts[0]):'',fu=parts.length===1&&tk.t==='id'?v.toUpperCase():'';
        if(tk.t==='tmp'){ref.tmp=true;info[k]={c:'st'}}
        else if(call&&fu&&(ED_FNS[fu]||ED_KWFN.has(fu)||/^OPEN/.test(fu))){ref.fn=true;info[k]={c:'sf'}}
        else if(one&&seg.ctes.has(one)){ref.cte=true;info[k]={c:'tb'}}
        else{const r=edForeign(parts)?null:edResolve(parts);
          if(r&&r.n){ref.n=r.n.i;toks.forEach((t,j)=>{if(t>=0)info[t]=j===toks.length-1?{c:'tb',n:r.n.i}:{c:'si',n:r.n.i}})}
          else if(r&&r.m){ref.m=r.m;toks.forEach((t,j)=>{if(t>=0)info[t]=j===toks.length-1?{c:'md',m:r.m}:{c:'si'}})}
          else{ref.unres=true;seg.unres.push(ref)}}
        let ap=q+1;if(call&&(ref.m||ref.unres||ref.fn)){const c2=matchParen(q+1);if(c2>0)ap=c2+1;/* OPENJSON(…) WITH (…) AS x */if(ref.fn&&U(sig[ap])==='WITH'&&sig[ap+1]!=null&&V(sig[ap+1])==='('){const c3=matchParen(ap+1);if(c3>0)ap=c3+1}}
        const a=aliasAt(ap);
        if(a>0){const ak=sig[a];done[ak]=1;ref.alias=edUnq(V(ak));ref.ak=ak;info[ak]={c:'al',n:ref.n};seg.als.set(normS(ref.alias),ref)}
        if(parts.length&&parts[parts.length-1]&&!ref.tmp)seg.impl.set(normS(parts[parts.length-1]),ref);
        if(ref.tmp&&!ref.alias)seg.impl.set(normS(parts[0]),ref);
        seg.refs.push(ref);
        if(ref.join){ // JOIN без ON
          let z=a>0?a+1:ap;if(U(sig[z])==='WITH'&&sig[z+1]!=null&&V(sig[z+1])==='('){const c3=matchParen(z+1);if(c3>0)z=c3+1}
          const zu=U(sig[z]);if(zu!=='ON'&&!(ref.unres&&!ref.alias)&&sig[z]!=null)lint.push({s:T[k].s,e:T[toks[toks.length-1]].e,k,sev:'w',msg:'JOIN без условия ON'})}
        if(kind==='from'&&cl!=='from')cl='from';
        continue}
      if(expTab==='exec'){expTab=null;if(edForeign(parts))continue;const r=edResolve(parts);
        if(r&&r.m){toks.forEach((t,j)=>{if(t>=0)info[t]=j===toks.length-1?{c:'md',m:r.m}:{c:'si'}})}
        else if(!/^(sp_|xp_)/i.test(parts[parts.length-1]||'')&&(S.mods||[]).length)lint.push({s:T[k].s,e:T[toks[toks.length-1]].e,k,sev:'w',msg:'Процедура «'+parts.join('.')+'» не найдена в выгрузке'});
        continue}
      if(call&&parts.length===1&&tk.t==='id'){const fu=v.toUpperCase();if(ED_FNS[fu]){info[k]={c:'sf'};continue}const r=edResolve(parts);if(r&&r.m){info[k]={c:'md',m:r.m};continue}info[k]={c:'sf'};continue}
      if(call&&parts.length>=2){const r=edResolve(parts);if(r&&r.m){toks.forEach((t,j)=>{if(t>=0)info[t]=j===toks.length-1?{c:'md',m:r.m}:{c:'si'}});continue}}
      if(parts.length>=2)seg.uses.push({parts,toks,call});else if(tk.t==='id'||tk.t==='qid')seg.singles.push(k);
      continue}
    expTab=null}
  endSeg(N);
  if(stk.length)for(const o of stk)lint.push({s:o.s,e:o.s+1,k:o.k,sev:'e',msg:'Скобка не закрыта'});
  if(T.uns!=null){const k=T.findIndex(t=>t.s===T.uns);lint.push({s:T.uns,e:T.uns+1,k,sev:'e',msg:'Строка не закрыта (нет завершающей кавычки)'})}
  if(T.unc!=null){const k=T.findIndex(t=>t.s===T.unc);lint.push({s:T.unc,e:T.unc+2,k,sev:'e',msg:'Комментарий /* не закрыт'})}
  const lt=new Map();for(const l of lint)if(l.k>=0&&(!lt.has(l.k)||l.sev==='e'))lt.set(l.k,l);
  lint.sort((a,b)=>a.s-b.s);
  return {text,T,info,segs,lint,lt,sig}}
function edSegFinish(seg,T,V,info,lint){
  const look=a=>{const l=normS(a);return seg.als.get(l)||seg.impl.get(l)||null};
  for(const u of seg.uses){
    const col=u.parts[u.parts.length-1],q=u.parts.slice(0,-1),ck=u.toks[u.toks.length-1];let ref=null,n=null;
    if(q.length===1){ref=look(q[0]);if(ref){n=ref.n;const qk=u.toks[0];info[qk]={c:'al',n:ref.n}}}
    if(!ref&&edForeign(q))continue;
    if(!ref&&q.length>=2){const r=edResolve(q);if(r&&r.n){n=r.n.i;ref={n};u.toks.slice(0,-1).forEach((t,j)=>{if(t>=0)info[t]=j===q.length-1?{c:'tb',n}:{c:'si',n}})}}
    if(!ref){
      if(q.length===1&&!u.call){const ql=normS(q[0]);if(!/^(inserted|deleted|sys|information_schema|tempdb)$/.test(ql)&&q[0][0]!=='@'&&!edIx().sch.has(ql)&&seg.refs.length)
        lint.push({s:T[u.toks[0]].s,e:T[u.toks[0]].e,k:u.toks[0],sev:'w',msg:'Псевдоним «'+q[0]+'» не объявлен в этом запросе'})}
      continue}
    if(n==null||n<0||col==='*'){if(col!=='*'&&ck>=0)info[ck]={c:'si'};continue}
    const c=edColOf(S.nodes[n],col);
    if(c)info[ck]={c:'si',n,col:c.n};
    else if(!u.call&&ck>=0){info[ck]={c:'si'};lint.push({s:T[ck].s,e:T[ck].e,k:ck,sev:'e',msg:'В таблице '+S.nodes[n].key+' нет колонки «'+col+'»'})}}
  const tabs=seg.refs.filter(r=>r.n!=null);
  for(const k of seg.singles){if(info[k])continue;const nm=edUnq(V(k)),l=normS(nm);
    if(seg.als.has(l)&&seg.als.get(l).alias){info[k]={c:'al',n:seg.als.get(l).n};continue}
    for(const r of tabs){const c=edColOf(S.nodes[r.n],nm);if(c){info[k]={c:'si',n:r.n,col:c.n};break}}
    if(!info[k]&&seg.ctes.has(l))info[k]={c:'tb'}}
  for(const r of seg.unres){const p=r.parts;
    if(p.length===1&&(r.kind==='upd'||r.kind==='from'||r.kind==='join')&&seg.als.has(normS(p[0]))&&seg.als.get(normS(p[0]))!==r){info[r.toks[0]]={c:'al',n:seg.als.get(normS(p[0])).n};r.isAlias=true;continue}
    if(edForeign(p)||r.kind==='intoNew'||(p.length===1&&/^(inserted|deleted)$/i.test(p[0]))||/^(sys|information_schema)$/i.test(p[p.length-2]||'')||!(S.nodes||[]).length||p[p.length-1]==='')continue;
    const k0=r.toks[0],k1=r.toks[r.toks.length-1];lint.push({s:T[k0].s,e:T[k1].e,k:k1,sev:'w',msg:'Таблица «'+p.join('.')+'» не найдена в выгрузке'})}}

