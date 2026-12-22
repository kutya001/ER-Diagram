/* ================= visibility ================= */
function computeVis(){
  const N=S.nodes.length;
  if(!S.vis||S.vis.length!==N)S.vis=new Uint8Array(N);
  const search=S.search.length>0;
  for(let i=0;i<N;i++){
    const n=S.nodes[i];
    let v=!S.hiddenSch.has(n.s)&&!S.hiddenNodes.has(n.key);
    if(v&&S.hideIso&&S.deg[i]===0)v=0;
    if(v&&S.matchSet&&!S.matchSet.has(i)&&i!==S.sel&&!(S.localSet&&S.localSet.has(i)&&S.search))v=0;
    if(v&&S.localSet&&!S.localSet.has(i))v=0;
    S.vis[i]=v?1:0;
  }
  if(S.sel>=0&&!S.vis[S.sel]){closeInsp();refreshTableList()}
  S.needDraw=true;mmDirty=true;updateHiddenChip();
}

