/* ---------- вкладки-скрипты ---------- */
const edTabFix=(t,i)=>({id:t.id||(i|0)+1,name:String(t.name||'Скрипт'),text:String(t.text||'').replace(/\r\n?/g,'\n'),ss:t.ss|0,se:t.se|0,st:t.st|0,sl:t.sl|0});
/* id уникален между окнами: по нему сводятся правки одного и того же скрипта */
const edNewId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const edTabsOf=raw=>{const d=jsonOr(raw,null);return d&&Array.isArray(d.tabs)?d.tabs.map(edTabFix):[]};
function edLoadTabs(){SE.raw=lsRead('erdq.sqled');const d=jsonOr(SE.raw,null),L=edTabsOf(SE.raw);
  if(L.length){SE.tabs=L;SE.act=clamp(d.act|0,0,SE.tabs.length-1);SE.seq=Math.max(d.seq|0,SE.tabs.length+1)}
  else{SE.tabs=[{id:1,name:'Скрипт 1',text:ED_WELCOME,ss:ED_WELCOME.length,se:ED_WELCOME.length,st:0,sl:0}];SE.act=0;SE.seq=2}
  try{const o=JSON.parse(localStorage.getItem('erdq.sqled.o')||'{}');if(o.al===false)$('#edAutoAl').checked=false;if(o.ac===false)$('#edAutoAc').checked=false;if(o.up===false)$('#edUpper').checked=false}catch(e){}}
function edStash(){const t=SE.tabs[SE.act];if(!t||!SE.loaded)return;t.text=edTa.value;t.ss=edTa.selectionStart;t.se=edTa.selectionEnd;t.st=edScroll.scrollTop;t.sl=edScroll.scrollLeft}
function edSaveNow(){clearTimeout(SE.saveT);SE.saveT=0;if(!SE.tabs.length)return true;edStash();edPull();const js=JSON.stringify({tabs:SE.tabs,act:SE.act,seq:SE.seq}),ok=lsSave('erdq.sqled',js);if(ok)SE.raw=js;return ok}
/* другое окно записало свои скрипты: добавляем их к своим. Один скрипт изменили в двух окнах — остаются обе версии */
function edPull(){
  if(!SE.tabs.length)return;const raw=lsRead('erdq.sqled');if(raw==null||raw===SE.raw)return;
  edStash();const eq=(a,b)=>!!a&&!!b&&a.name===b.name&&a.text===b.text,B=new Map(edTabsOf(SE.raw).map(t=>[t.id,t])),T=edTabsOf(raw),has=new Set(T.map(t=>t.id)),cur=SE.tabs[SE.act];let reload=false;
  for(const t of T){const m=SE.tabs.find(x=>x.id===t.id),b=B.get(t.id);
    if(!m){if(!eq(b,t))SE.tabs.push(t)}
    else if(eq(m,t)||eq(b,t))continue;
    else if(eq(m,b)){m.name=t.name;m.text=t.text;if(m===cur)reload=true}
    else SE.tabs.push(Object.assign(t,{id:edNewId(),name:t.name+' (другое окно)'}))}
  SE.tabs=SE.tabs.filter(m=>m===cur||has.has(m.id)||!eq(m,B.get(m.id)));
  SE.act=SE.tabs.indexOf(cur);SE.seq=Math.max(SE.seq,(jsonOr(raw,{}).seq|0));SE.raw=raw;SE.closeArm=-1;
  if(reload)SE.loaded=false;if(edIsOpen()){if(reload)edLoadAct();edTabsRender()}}
function edSave(){clearTimeout(SE.saveT);SE.saveT=setTimeout(edSaveNow,500)}
function edTabsRender(){$('#edTabs').innerHTML=SE.tabs.map((t,k)=>`<div class="edTab${k===SE.act?' on':''}" data-k="${k}" title="${escapeHtml(t.name)} · двойной клик — переименовать"><span>${escapeHtml(t.name)}</span><i data-x="${k}" title="${SE.closeArm===k?'Нажмите ещё раз, чтобы закрыть':'Закрыть'}"${SE.closeArm===k?' style="opacity:1;background:#d6341a;color:#fff"':''}>${SE.closeArm===k?'закрыть?':'✕'}</i></div>`).join('');
  const on=$('#edTabs .on');if(on)on.scrollIntoView({block:'nearest',inline:'nearest'})}
function edLoadAct(){const t=SE.tabs[SE.act];SE.loaded=true;edTa.value=t.text;edAcHide();edRender();const L=t.text.length;
  try{edTa.setSelectionRange(Math.min(t.ss,L),Math.min(t.se,L))}catch(e){}edScroll.scrollTop=t.st||0;edScroll.scrollLeft=t.sl||0;edCaretUI(false)}
function edSwitch(k){if(k===SE.act&&SE.loaded)return;edStash();SE.act=clamp(k,0,SE.tabs.length-1);edLoadAct();edTabsRender();edSave();edFocus()}
function edNewTab(text,name){edStash();const no=SE.seq++;text=(text||'').replace(/\r\n?/g,'\n');SE.tabs.push({id:edNewId(),name:name||('Скрипт '+no),text,ss:text.length,se:text.length,st:0,sl:0});SE.act=SE.tabs.length-1;SE.loaded=false;edLoadAct();edTabsRender();edSave();edFocus()}
function edCloseTab(k){const t=SE.tabs[k];if(!t)return;const txt=k===SE.act?edTa.value:t.text;
  if(txt.trim()&&txt!==ED_WELCOME&&SE.closeArm!==k){SE.closeArm=k;edTabsRender();clearTimeout(SE.armT);SE.armT=setTimeout(()=>{SE.closeArm=-1;edTabsRender()},2500);return}
  SE.closeArm=-1;if(k!==SE.act)edStash();SE.tabs.splice(k,1);
  if(!SE.tabs.length){const no=SE.seq++;SE.tabs.push({id:edNewId(),name:'Скрипт '+no,text:'',ss:0,se:0,st:0,sl:0})}
  if(SE.act>k)SE.act--;else if(SE.act===k)SE.act=Math.min(k,SE.tabs.length-1);SE.loaded=false;edLoadAct();edTabsRender();edSave();SE.closed=t;
  toast('Скрипт «'+t.name+'» закрыт'+(txt.trim()?' · Ctrl+Shift+T — вернуть':''))}
function edRename(k){const el=$(`#edTabs .edTab[data-k="${k}"] span`);if(!el)return;const t=SE.tabs[k];
  const inp=document.createElement('input');inp.value=t.name;inp.style.cssText='width:130px;font:600 11.5px var(--mono);border:0;border-radius:4px;padding:1px 4px';el.replaceWith(inp);inp.focus();inp.select();
  const fin=ok=>{if(inp._d)return;inp._d=1;if(ok&&inp.value.trim())t.name=inp.value.trim().slice(0,60);edTabsRender();edSave();edFocus()};
  inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')fin(true);else if(e.key==='Escape'){e.preventDefault();fin(false)}});inp.addEventListener('blur',()=>fin(true));inp.addEventListener('mousedown',e=>e.stopPropagation())}
$('#edTabs').addEventListener('mousedown',e=>{const x=e.target.closest('[data-x]');if(x){e.preventDefault();edCloseTab(+x.dataset.x);return}const t=e.target.closest('.edTab');if(t&&e.button===1){e.preventDefault();edCloseTab(+t.dataset.k);return}if(t&&e.button===0)edSwitch(+t.dataset.k)});
$('#edTabs').addEventListener('dblclick',e=>{const t=e.target.closest('.edTab');if(t&&!e.target.closest('[data-x]'))edRename(+t.dataset.k)});
$('#edNew').onclick=()=>edNewTab('','');

/* ---------- открыть / закрыть ---------- */
function edOpen(o){o=o||{};
  if(!SE.tabs.length)edLoadTabs();
  if(qbIsOpen())qbClose();if($('#codeDlg').classList.contains('on'))closeCode();if($('#jpDlg').classList.contains('on'))closeJP();if($('#tblDlg').classList.contains('on')&&o.text!=null){}
  hideCtx();richTipHide();const was=edIsOpen();$('#edDlg').classList.add('on');$('#edNoBrk').checked=!SQLF.brk;edMeasure();
  if(!SE.loaded)edLoadAct();
  if(o.text!=null){const tx=String(o.text).replace(/\r\n?/g,'\n');
    if(o.insert&&was)edInsertBlock(tx);
    else{const cur=edTa.value.trim();if(!cur||edTa.value===ED_WELCOME){const t=SE.tabs[SE.act];if(o.name)t.name=o.name;edReplace(0,edTa.value.length,tx,tx.length);edTabsRender()}else edNewTab(tx,o.name)}}
  edTabsRender();edObjBuild();edRightRender();edRender();setTimeout(()=>{edFocus();if(o.text!=null)edEnsure(edTa.selectionStart)},20)}
function edClose(){edSaveNow();$('#edDlg').classList.remove('on');edAcHide();richTipHide();hideCtx();S.needDraw=true}
$('#edX').onclick=edClose;

/* ---------- ввод ---------- */
function edOnInput(e){if(SE.prog)return;/* правка из кода: перерисует edReplace */
  SE.lastInp=e&&e.inputType||'';edRender();edCaretUI(true);edSave();const it=SE.lastInp,d=e&&e.data;
  if(SE.acOn){if(it.startsWith('delete')||(it==='insertText'&&d&&ED_WORD.test(d))||it==='insertText'&&d==='['){edAcOpen(false,true);return}edAcHide()}
  if(!$('#edAutoAc').checked)return;
  if(it==='insertText'&&d){if(d==='.'||(ED_WORD.test(d)&&!/^\d$/.test(d)))edAcOpen(false);else if(d===' '){const s=edTa.value,a=edTa.selectionStart,w=/([\p{L}_]+)\s$/u.exec(s.slice(Math.max(0,a-16),a));if(w&&/^(FROM|JOIN|EXEC|EXECUTE|UPDATE|INTO|APPLY)$/i.test(w[1]))edAcOpen(false)}}}
edTa.addEventListener('input',edOnInput);
edTa.addEventListener('scroll',()=>{if(edTa.scrollTop||edTa.scrollLeft){edScroll.scrollTop+=edTa.scrollTop;edScroll.scrollLeft+=edTa.scrollLeft;edTa.scrollTop=0;edTa.scrollLeft=0}});
['keyup','mouseup','select','focus'].forEach(ev=>edTa.addEventListener(ev,()=>edCaretLater(ev==='keyup')));
document.addEventListener('selectionchange',()=>{if(document.activeElement===edTa)edCaretLater(false)});
edTa.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==edTa&&!edAcEl.matches(':hover'))edAcHide()},150));
edTa.addEventListener('mousedown',()=>{edAcHide();SE.pairAt=-1});
edTa.addEventListener('keydown',e=>{
  const k=e.key,ctrl=e.ctrlKey||e.metaKey,lk=k.toLowerCase();
  if(SE.acOn){
    if(k==='ArrowDown'||k==='ArrowUp'||k==='PageDown'||k==='PageUp'){e.preventDefault();const st=k.startsWith('Page')?8:1;edAcMove(k==='ArrowDown'||k==='PageDown'?st:-st);return}
    if(k==='Enter'||k==='Tab'){e.preventDefault();edAcAccept(SE.acSel);return}
    if(k==='ArrowLeft'||k==='ArrowRight'||k==='Home'||k==='End')edAcHide()}
  if(ctrl&&(k===' '||e.code==='Space')){e.preventDefault();edAcOpen(true);return}
  if(ctrl&&e.shiftKey&&lk==='f'||ctrl&&e.shiftKey&&e.code==='KeyF'){e.preventDefault();edFormatCmd();return}
  if(ctrl&&!e.shiftKey&&(lk==='f'||e.code==='KeyF')){e.preventDefault();edFindOpen(false);return}
  if(ctrl&&(lk==='h'||e.code==='KeyH')){e.preventDefault();edFindOpen(true);return}
  if(ctrl&&(k==='/'||e.code==='Slash')){e.preventDefault();edComment();return}
  if(ctrl&&!e.shiftKey&&(lk==='d'||e.code==='KeyD')){e.preventDefault();edDupLine();return}
  if(ctrl&&(lk==='s'||e.code==='KeyS')){e.preventDefault();if(edSaveNow())toast('Скрипты сохранены в браузере','ok');return}
  if(ctrl&&e.shiftKey&&(lk==='t'||e.code==='KeyT')&&SE.closed){e.preventDefault();const t=SE.closed;SE.closed=null;edNewTab(t.text,t.name);return}
  if(ctrl&&k==='Enter'){e.preventDefault();edSelStmt();return}
  if(e.altKey&&(k==='ArrowUp'||k==='ArrowDown')){e.preventDefault();edMoveLine(k==='ArrowUp'?-1:1);return}
  if(k==='F2'){e.preventDefault();edGoDef(edTa.selectionStart);return}
  if(k==='Tab'&&!ctrl&&!e.altKey){e.preventDefault();if(!e.shiftKey&&edTa.selectionStart===edTa.selectionEnd&&edSnipTab())return;edIndent(e.shiftKey);return}
  if(k==='Enter'&&!ctrl&&!e.shiftKey&&!e.altKey){e.preventDefault();edEnter();return}
  if(k==='Home'&&!ctrl){e.preventDefault();edSmartHome(e.shiftKey);return}
  if(k==='Backspace'&&!ctrl&&edTa.selectionStart===edTa.selectionEnd){const s=edTa.value,a=edTa.selectionStart;
    if(a>0&&ED_PAIR[s[a-1]]&&s[a]===ED_PAIR[s[a-1]]){e.preventDefault();edReplace(a-1,a+1,'');return}
    const ls=s.lastIndexOf('\n',a-1)+1,pre=s.slice(ls,a);if(pre.length>=4&&/^ +$/.test(pre)){e.preventDefault();const n=pre.length%4||4;edReplace(a-n,a,'');return}}
  if(!ctrl&&!e.altKey&&k.length===1&&'([\')]'.includes(k)){if(edAutoPair(k))e.preventDefault()}});
function edSnipTab(){const s=edTa.value,a=edTa.selectionStart;const m=/([A-Za-z0-9_]+)$/.exec(s.slice(Math.max(0,a-12),a));if(!m)return false;const sn=ED_SNIP.find(x=>x[0]===m[1].toLowerCase());if(!sn)return false;
  const ls=s.lastIndexOf('\n',a-1)+1;if(s.slice(ls,a-m[1].length).trim()&&!/[\s(]$/.test(s.slice(ls,a-m[1].length)))return false;
  const ind=edLineInd(a),body=edIndentText(sn[1],ind),ci=body.indexOf('\u0001');edReplace(a-m[1].length,a,body.replace('\u0001',''),a-m[1].length+ci);return true}

