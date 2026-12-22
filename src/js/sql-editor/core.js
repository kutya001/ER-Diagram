/* ---------- отрисовка ---------- */
function edHtml(A,r0,r1){const s=A.text,T=A.T;let h='';if(r0==null){r0=0;r1=s.length}
  for(let k=0;k<T.length;k++){const t=T[k],raw=s.slice(t.s,t.e);let c='';
    if(t.e<r0||t.s>r1){h+=t.t==='ws'?raw:escapeHtml(raw);continue}
    switch(t.t){case 'ws':h+=raw;continue;case 'cm':c='sc';break;case 'str':c='ss';break;case 'num':c='sn';break;case 'var':c='sv';break;case 'tmp':c='st';break;
      case 'op':c=raw==='.'||raw===','?'':'op';break;default:{const I=A.info[k];c=I?I.c:''}}
    const L=A.lt.get(k);if(L)c+=(c?' ':'')+(L.sev==='e'?'le':'lw');
    h+=c?'<span class="'+c+'">'+escapeHtml(raw)+'</span>':escapeHtml(raw)}
  if(!s||s.endsWith('\n'))h+=' ';return h}
function edLineStarts(s){const a=[0];for(let i=s.indexOf('\n');i>=0;i=s.indexOf('\n',i+1))a.push(i+1);return a}
function edLineOf(off){const a=SE.ls;let lo=0,hi=a.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(a[m]<=off)lo=m;else hi=m-1}return lo}
function edHlRange(){const n=SE.ls.length;if(n<=400)return null;const top=Math.floor(edScroll.scrollTop/ED_LH),vis=Math.ceil(edScroll.clientHeight/ED_LH);
  const a=Math.max(0,top-150),b=Math.min(n-1,top+vis+150);return [a,b]}
function edPaint(){const R=edHlRange();SE.hlR=R;edHl.innerHTML=R?edHtml(SE.ana,SE.ls[R[0]],SE.ls[R[1]]):edHtml(SE.ana)}
function edRender(){const txt=edTa.value;
  SE.ana=edAnalyze(txt);SE.ls=edLineStarts(txt);SE.lines=SE.ls.length;edPaint();SE.gN=-1;edGutter();
  if(edTa.scrollTop||edTa.scrollLeft){edTa.scrollTop=0;edTa.scrollLeft=0}
  if(SE.find.on)edFindRun(false);edLintUI();if(SE.rt==='use')edRightRender()}
function edGutter(){if(SE.gN===SE.lines&&SE.gC===SE.curLine)return;SE.gN=SE.lines;SE.gC=SE.curLine;const lt=SE.ana?SE.ana.lint:[];
  const bad=new Map();for(const l of lt){const ln=edLineOf(l.s);if(!bad.has(ln)||l.sev==='e')bad.set(ln,l.sev)}
  let h='';for(let i=0;i<SE.lines;i++){const b=bad.get(i),num=b?`<span style="color:${b==='e'?'#ff6b6b':'#e2b33c'}">${i+1}</span>`:i+1;h+=(i===SE.curLine?'<span class="cl">'+(i+1)+'</span>':num)+'\n'}edGut.innerHTML=h}
function edMeasure(){const c=document.createElement('canvas').getContext('2d');c.font=getComputedStyle(edTa).font;SE.ctx=c;SE.cw=c.measureText('MMMMMMMMMM').width/10||7.8}
function edTextW(t){if(!SE.ctx)edMeasure();if(t.indexOf('\t')>=0){let o='';for(const ch of t){if(ch==='\t')o+=' '.repeat(4-(o.length%4));else o+=ch}t=o}return SE.ctx.measureText(t).width}
function edXY(off){const s=edTa.value,ln=edLineOf(off),ls=SE.ls[ln],le=ln+1<SE.ls.length?SE.ls[ln+1]-1:s.length;return {x:ED_PL+edTextW(s.slice(ls,off)),y:ED_PT+ln*ED_LH,line:ln,col:off-ls,ls,le}}
function edOffAt(cx,cy){const r=$('#edCodeBox').getBoundingClientRect(),y=cy-r.top-ED_PT,x=cx-r.left-ED_PL,ln=Math.floor(y/ED_LH);if(ln<0||ln>=SE.lines||x<0)return -1;
  const s=edTa.value,ls=SE.ls[ln],le=ln+1<SE.ls.length?SE.ls[ln+1]-1:s.length,lt=s.slice(ls,le);let lo=0,hi=lt.length;
  while(lo<hi){const m=(lo+hi+1)>>1;if(edTextW(lt.slice(0,m))<=x)lo=m;else hi=m-1}return lo>=lt.length?-1:ls+lo}
/* ближайшая позиция в тексте к точке экрана */
function edPosAt(cx,cy){const r=$('#edCodeBox').getBoundingClientRect(),ln=clamp(Math.floor((cy-r.top-ED_PT)/ED_LH),0,SE.lines-1),x=cx-r.left-ED_PL,s=edTa.value,ls=SE.ls[ln],le=ln+1<SE.ls.length?SE.ls[ln+1]-1:s.length,t=s.slice(ls,le);
  let lo=0,hi=t.length;while(lo<hi){const m=(lo+hi+1)>>1;if(edTextW(t.slice(0,m))-SE.cw/2<=x)lo=m;else hi=m-1}return ls+lo}
function edTokAt(off,left){const T=SE.ana?SE.ana.T:[];let lo=0,hi=T.length-1;while(lo<=hi){const m=(lo+hi)>>1,t=T[m];if(off<t.s)hi=m-1;else if(off>=t.e)lo=m+1;else{if(left&&off===t.s&&m>0&&T[m-1].t!=='ws')return m-1;return m}}return left&&T.length&&off===T[T.length-1].e?T.length-1:-1}
function edEnsure(off){const c=edXY(off),gw=edGut.offsetWidth,W=edScroll.clientWidth,H=edScroll.clientHeight;
  if(c.y<edScroll.scrollTop+2)edScroll.scrollTop=c.y-ED_PT;else if(c.y+ED_LH>edScroll.scrollTop+H-4)edScroll.scrollTop=c.y+ED_LH-H+12;
  if(c.x<edScroll.scrollLeft+16)edScroll.scrollLeft=Math.max(0,c.x-40);else if(gw+c.x>edScroll.scrollLeft+W-24)edScroll.scrollLeft=gw+c.x-W+60}
let edCaretRaf=0;
function edCaretUI(ensure){const ss=edTa.selectionStart,se=edTa.selectionEnd,f=edTa.selectionDirection==='backward'?ss:se,c=edXY(f);
  SE.curLine=c.line;$('#edCurLine').style.top=c.y+'px';edGutter();
  $('#edPos').textContent=`Стр ${c.line+1}, Стл ${c.col+1}`;$('#edSelI').textContent=se>ss?`выделено ${se-ss} симв.`:'';
  const sg=edSegAt(f),nt=sg?sg.refs.filter(r=>r.n!=null).length:0;$('#edStmt').textContent=nt?`в запросе таблиц: ${nt}`:'';
  if(ensure)edEnsure(f);edObjAuto(f)}
function edCaretLater(ensure){cancelAnimationFrame(edCaretRaf);edCaretRaf=requestAnimationFrame(()=>edCaretUI(ensure))}
function edSegAt(off){const A=SE.ana;if(!A)return null;const T=A.T;for(const g of A.segs){const s=g.t0<T.length?T[g.t0].s:A.text.length,e=g.t1<T.length?T[g.t1].e:A.text.length;if(off>=s&&off<=e)return g}return A.segs[A.segs.length-1]}
function edSegRange(g){const A=SE.ana,T=A.T;let a=g.t0,b=Math.min(g.t1,T.length)-1;while(a<=b&&(T[a].t==='ws'))a++;while(b>=a&&(T[b].t==='ws'))b--;
  if(a>b)return null;const e=g.t1<T.length&&A.text.slice(T[g.t1].s,T[g.t1].e)===';'?T[g.t1].e:T[b].e;return [T[a].s,e]}

/* ---------- правка (через execCommand — работает родной Ctrl+Z) ---------- */
/* insertText создаёт отдельную правку на каждую строку: тысяча строк — это секунды. insertHTML вставляет текст одним куском,
   поэтому берём его для больших вставок; результат сверяем. Перерисовка — одна, в конце */
function edReplace(a,b,txt,selA,selB){SE.prog=true;if(document.activeElement!==edTa)edTa.focus({preventScroll:true});
  const s=edTa.value,want=s.slice(0,a)+txt+s.slice(b),cmd=(c,v)=>{edTa.setSelectionRange(a,b);try{return document.execCommand(c,false,v)&&edTa.value===want}catch(e){return false}};
  if(want!==s){
    let ok=txt===''?cmd('delete'):false;
    if(!ok&&txt.split('\n',30).length===30){ok=cmd('insertHTML',escapeHtml(txt));if(!ok&&edTa.value!==s)document.execCommand('undo')}
    if(!ok&&edTa.value===s)ok=cmd('insertText',txt);
    if(!ok)edTa.value=want}
  SE.prog=false;edRender();edSave();const p=selA!=null?selA:a+txt.length;edTa.setSelectionRange(p,selB!=null?selB:p);edCaretUI(true)}
function edInsert(txt,caretAt){const a=edTa.selectionStart,b=edTa.selectionEnd;const ci=txt.indexOf('\u0001');if(ci>=0)txt=txt.replace('\u0001','');edReplace(a,b,txt,ci>=0?a+ci:null)}
const edLineInd=off=>{const s=edTa.value,ls=s.lastIndexOf('\n',off-1)+1;return /^[ \t]*/.exec(s.slice(ls))[0]};
function edIndentText(txt,ind){return ind?txt.replace(/\n/g,'\n'+ind):txt}
/* вставить блок на отдельные строки */
function edInsertBlock(txt){const s=edTa.value;let p=edTa.selectionEnd;const ls=s.lastIndexOf('\n',p-1)+1,le=s.indexOf('\n',p)<0?s.length:s.indexOf('\n',p);
  const line=s.slice(ls,le);if(line.trim()){p=le;txt=(s[p-1]===';'||/;\s*$/.test(line)?'\n\n':';\n\n')+txt;if(/^--|^\/\*/.test(line.trim()))txt=txt.replace(/^;/,'')}
  edReplace(p,p,txt);edFocus()}
function edInsertLine(txt){const s=edTa.value,p=edTa.selectionEnd,ls=s.lastIndexOf('\n',p-1)+1,le=s.indexOf('\n',p)<0?s.length:s.indexOf('\n',p),line=s.slice(ls,le);
  if(!line.trim()){edReplace(ls,le,edLineInd(ls)+txt);return}const ind=/^[ \t]*/.exec(line)[0];edReplace(le,le,'\n'+ind+txt)}
function edLinesSel(){const s=edTa.value,a=edTa.selectionStart,b=edTa.selectionEnd,ls=s.lastIndexOf('\n',a-1)+1;let be=b>a&&s[b-1]==='\n'?b-1:b;let le=s.indexOf('\n',be);if(le<0)le=s.length;return {ls,le,s,a,b}}
function edIndent(out){const {ls,le,s,a,b}=edLinesSel();if(!out&&a===b){const ind=ED_IND.slice(0,4-((a-ls)%4)||4);edReplace(a,b,ind);return}
  const lines=s.slice(ls,le).split('\n');let da=0,db=0;
  const res=lines.map((l,i)=>{if(out){const m=/^( {1,4}|\t)/.exec(l);if(!m)return l;if(i===0)da=-Math.min(m[0].length,a-ls);db-=m[0].length;return l.slice(m[0].length)}if(!l.trim()&&lines.length>1)return l;if(i===0)da=4;db+=4;return ED_IND+l});
  const nt=res.join('\n');edReplace(ls,le,nt,Math.max(ls,a+da),b+db)}
function edComment(){const {ls,le,s,a,b}=edLinesSel(),lines=s.slice(ls,le).split('\n'),ne=lines.filter(l=>l.trim());
  const all=ne.length&&ne.every(l=>/^\s*--/.test(l));let d0=0,dt=0;
  const min=Math.min(...ne.map(l=>/^\s*/.exec(l)[0].length));
  const res=lines.map((l,i)=>{if(all){const m=/^(\s*)-- ?/.exec(l);if(!m)return l;const r=m[0].length-m[1].length;if(i===0)d0=-r;dt-=r;return m[1]+l.slice(m[0].length)}if(!l.trim())return l;if(i===0)d0=3;dt+=3;return l.slice(0,min)+'-- '+l.slice(min)});
  edReplace(ls,le,res.join('\n'),Math.max(ls,a+d0),Math.max(ls,b+dt))}
function edDupLine(){const s=edTa.value,a=edTa.selectionStart,b=edTa.selectionEnd;if(b>a){edReplace(b,b,s.slice(a,b),b,b+(b-a));return}
  const {ls,le}=edLinesSel(),line=s.slice(ls,le);edReplace(le,le,'\n'+line,a+line.length+1)}
function edMoveLine(dir){const {ls,le,s,a,b}=edLinesSel();
  if(dir<0){if(ls===0)return;const pls=s.lastIndexOf('\n',ls-2)+1,prev=s.slice(pls,ls-1),blk=s.slice(ls,le);edReplace(pls,le,blk+'\n'+prev,a-prev.length-1,b-prev.length-1)}
  else{if(le>=s.length)return;let nle=s.indexOf('\n',le+1);if(nle<0)nle=s.length;const next=s.slice(le+1,nle),blk=s.slice(ls,le);edReplace(ls,nle,next+'\n'+blk,a+next.length+1,b+next.length+1)}}
function edEnter(){const s=edTa.value,a=edTa.selectionStart,b=edTa.selectionEnd,ls=s.lastIndexOf('\n',a-1)+1,before=s.slice(ls,a),ind=/^[ \t]*/.exec(before)[0];
  let extra='';const tb=before.trim().toUpperCase();
  if(/\($/.test(tb)||/(^|\s)(BEGIN|BEGIN TRY|BEGIN CATCH|SELECT|SELECT DISTINCT|WHERE|SET|ON|HAVING|GROUP BY|ORDER BY|THEN|ELSE)$/.test(tb))extra=ED_IND;
  if(s[a-1]==='('&&s[b]===')'){edReplace(a,b,'\n'+ind+ED_IND+'\n'+ind,a+1+ind.length+4);return}
  edReplace(a,b,'\n'+ind+extra)}
const ED_PAIR={'(':')','[':']',"'":"'"};
function edAutoPair(ch){const s=edTa.value,a=edTa.selectionStart,b=edTa.selectionEnd,nx=s[b]||'',pv=s[a-1]||'';
  if(b>a){if(ch==='('||ch==='['||ch==="'"){const sel=s.slice(a,b);edReplace(a,b,ch+sel+ED_PAIR[ch],a+1,b+1);return true}return false}
  if((ch===')'||ch===']'||ch==="'")&&nx===ch){const ls=s.lastIndexOf('\n',a-1)+1,le=s.indexOf('\n',a)<0?s.length:s.indexOf('\n',a),ln=s.slice(ls,le),cnt=c=>ln.split(c).length-1;
    if(ch==="'"?cnt("'")%2===0:cnt(ch==='('?'(':'[')<=cnt(ch)){edTa.setSelectionRange(a+1,a+1);edCaretUI(true);return true}}
  if(ch==="'"){const tk=edTokAt(a,true);if(ED_WORD.test(pv)||(tk>=0&&(SE.ana.T[tk].t==='str'||SE.ana.T[tk].t==='cm')&&a<SE.ana.T[tk].e))return false}
  if((ch==='('||ch==='['||ch==="'")&&(!nx||/[\s),;\]]/.test(nx))){edReplace(a,b,ch+ED_PAIR[ch],a+1);SE.pairAt=a+1;return true}
  return false}
function edSmartHome(sh){const s=edTa.value,f=edTa.selectionDirection==='backward'?edTa.selectionStart:edTa.selectionEnd,ls=s.lastIndexOf('\n',f-1)+1,ind=/^[ \t]*/.exec(s.slice(ls))[0].length;
  const to=f===ls+ind?ls:ls+ind;if(sh){const anc=edTa.selectionDirection==='backward'?edTa.selectionEnd:edTa.selectionStart;if(to<anc)edTa.setSelectionRange(to,anc,'backward');else edTa.setSelectionRange(anc,to,'forward')}else edTa.setSelectionRange(to,to);edCaretUI(true)}
function edSelStmt(){const g=edSegAt(edTa.selectionStart),r=g&&edSegRange(g);if(!r)return;edTa.setSelectionRange(r[0],r[1]);edCaretUI(true);toast('Выделен текущий запрос — Ctrl+C, чтобы скопировать')}
function edFocus(){edTa.focus({preventScroll:true});edCaretUI(true)}

