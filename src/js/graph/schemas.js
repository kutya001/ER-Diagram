/* ================= schemas & colors ================= */
function buildSchemas(){
  const cnt=new Map();
  for(const n of S.nodes)cnt.set(n.s,(cnt.get(n.s)||0)+1);
  const list=[...cnt.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  S.schemaIdx=new Map();S.schemaColor={};S.schemaCnt={};
  list.forEach(([nm,c],i)=>{S.schemaIdx.set(nm,i);S.schemaColor[nm]=schemaColor(i);S.schemaCnt[nm]=c});
  S.colorCache=null;
}
function colorOf(i){
  const n=S.nodes[i],nt=S.notes.tables[n.key];
  if(nt&&nt.c)return nt.c;
  switch(S.mode){
    case 'schema':return S.schemaColor[n.s]||'#5b6b7b';
    case 'type':return TYPE_CAT.find(c=>c[0]===n.domCat)[1];
    case 'rows':return rowsColor(Math.log2(n.rows+1)/Math.log2(S.maxRows+1));
    case 'deg':{const d=S.deg[i];return d===0?DEG_COL[0]:d<=2?DEG_COL[1]:d<=6?DEG_COL[2]:DEG_COL[3]}
  }
}

