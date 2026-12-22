"use strict";
/* ================= helpers ================= */
const $=s=>document.querySelector(s), TAU=Math.PI*2;
/* сочетания работают в любой раскладке: латинскую букву сравниваем саму, иначе смотрим на место клавиши */
const isKey=(e,L)=>/^[a-z]$/i.test(e.key||'')?e.key.toUpperCase()===L:e.code==='Key'+L;
const isSlash=e=>e.key==='/'||(e.code==='Slash'&&!e.shiftKey&&e.key==='.'),isHelpKey=e=>e.key==='?'||(e.code==='Slash'&&e.shiftKey&&e.key===',');
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const NO_DB='Сначала загрузите базу: кнопка «Загрузить» или «Демо»';
const fmtN=n=>(n==null?0:n).toLocaleString('ru-RU');
const compact=n=>{n=n||0;if(n>=1e9)return (n/1e9).toFixed(1).replace('.0','')+'B';if(n>=1e6)return (n/1e6).toFixed(1).replace('.0','')+'M';if(n>=1e3)return (n/1e3).toFixed(n<1e4?1:0).replace('.0','')+'K';return String(n)};
const fmtKb=kb=>kb>=1048576?(kb/1048576).toFixed(1)+' ГБ':kb>=1024?(kb/1024).toFixed(1)+' МБ':kb+' КБ';
function toast(msg,cls){const t=document.createElement('div');t.className='toast '+(cls||'');const ic=document.createElement('span');ic.className='ic';ic.textContent=cls==='err'?'✕':cls==='ok'?'✓':'◈';t.append(ic,String(msg));$('#toasts').appendChild(t);while($('#toasts').children.length>3)$('#toasts').firstChild.remove();setTimeout(()=>{t.classList.add('out');setTimeout(()=>t.remove(),320)},cls==='err'?4500:2800)}
function download(name,text,mime){const b=new Blob([text],{type:mime||'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}

