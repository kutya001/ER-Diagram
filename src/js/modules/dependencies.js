/* --- диаграмма зависимостей (SVG) --- */
const DEP={root:null,depth:2,dir:'both',show:{t:1,P:1,F:1,TR:1,V:1},wOnly:false,sel:null,v:{x:40,y:40,k:1},G:null,W:236,H:40};
const DEP_C={r:'#0f8b8d',w:'#e0452c',rw:'#d97a12','?':'#9aa8b6',c:'#5b6b7b',trg:'#c8316e'};
function openDep(r){
  if(!S.mods.length)return toast('В выгрузке нет процедур и функций — пересоберите SQL с опцией «Процедуры, функции…»','err');
  if(r.t!=null){const n=S.nodes[r.t],mv=n&&S.modByKey.get(n.key);DEP.root=mv?{m:mv}:{t:r.t}}else DEP.root={m:r.m};
  DEP.sel=null;$('#depDlg').classList.add('on');depBuild();depFit()}
function closeDep(){$('#depDlg').classList.remove('on')}
function depBuild(){
  const N=new Map(),E=[],ek=new Set(),cap=240;let cut=0;
  const add=(o,layer)=>{const id=o.m?'m'+o.m.mi:'t'+o.t;let n=N.get(id);if(n)return n;if(N.size>=cap){cut++;return null}n={id,m:o.m||null,t:o.m?(o.m.node):o.t,layer};N.set(id,n);return n};
  const edge=(a,b,kind)=>{if(!a||!b||a===b)return;const k=a.id+'>'+b.id;if(ek.has(k))return;ek.add(k);E.push({a,b,kind})};
  const okM=m=>DEP.show[mGroup(m.y)],okRW=rw=>!DEP.wOnly||/w/.test(rw);
  const root=DEP.root.m?add({m:DEP.root.m},0):add({t:DEP.root.t},0);root.root=true;
  if(DEP.dir!=='up'){let fr=[root];
    for(let d=1;d<=DEP.depth&&fr.length;d++){const nx=[];
      for(const u of fr){
        if(u.m){for(const r of u.m.refs){
            if(r.mo){if(!okM(r.mo))continue;const v=add({m:r.mo},d);if(!v)continue;edge(u,v,r.ti>=0&&r.mo.y==='V'?r.rw:'c');nx.push(v)}
            else if(r.ti>=0&&DEP.show.t&&okRW(r.rw)){const v=add({t:r.ti},d);edge(u,v,r.rw)}}}
        const ti=u.m?u.m.node:u.t;
        if(ti>=0&&DEP.show.TR)for(const tg of S.tabTrg.get(ti)||[]){const v=add({m:tg},d);if(v){edge(u,v,'trg');nx.push(v)}}}
      fr=nx}}
  if(DEP.dir!=='down'){let fr=[root];
    for(let d=1;d<=DEP.depth&&fr.length;d++){const nx=[];
      for(const u of fr){const ti=u.m?u.m.node:u.t;
        if(ti>=0)for(const {m,rw} of S.tabMods.get(ti)||[]){if(m===u.m||!okM(m)||!okRW(rw))continue;const v=add({m},-d);if(!v)continue;edge(v,u,rw);nx.push(v)}
        if(u.m){for(const c of u.m.by){if(!okM(c))continue;const v=add({m:c},-d);if(!v)continue;edge(v,u,'c');nx.push(v)}
          if(u.m.y==='TR'&&u.m.ptI>=0&&DEP.show.t){const v=add({t:u.m.ptI},-d);edge(v,u,'trg')}}}
      fr=nx}}
  /* раскладка по слоям */
  const layers=new Map();for(const n of N.values())(layers.get(n.layer)||layers.set(n.layer,[]).get(n.layer)).push(n);
  const key=n=>n.m?'0'+mGroup(n.m.y)+n.m.key:'1'+S.nodes[n.t].key;
  const lk=[...layers.keys()].sort((a,b)=>a-b);
  for(const l of lk)layers.get(l).sort((a,b)=>key(a).localeCompare(key(b)));
  const nb=new Map();for(const e of E){(nb.get(e.a)||nb.set(e.a,[]).get(e.a)).push(e.b);(nb.get(e.b)||nb.set(e.b,[]).get(e.b)).push(e.a)}
  const setPos=()=>{for(const l of lk)layers.get(l).forEach((n,i)=>n.pos=i)};setPos();
  for(let it=0;it<6;it++){const order=it%2?[...lk].reverse():lk;
    for(const l of order){const a=layers.get(l);for(const n of a){const ns=(nb.get(n)||[]).filter(v=>v.layer!==l);n.bc=ns.length?ns.reduce((q,v)=>q+v.pos/Math.max(1,layers.get(v.layer).length-1||1)*(a.length-1),0)/ns.length:n.pos}
      a.sort((x,y)=>x.bc-y.bc||key(x).localeCompare(key(y)));a.forEach((n,i)=>n.pos=i)}}
  const W=DEP.W,H=DEP.H,GX=130,GY=14;
  for(const l of lk){const a=layers.get(l),tot=a.length*(H+GY)-GY;a.forEach((n,i)=>{n.x=l*(W+GX);n.y=i*(H+GY)-tot/2})}
  DEP.G={N,E,cut,root};depDraw();
  const nm=root.m?root.m.key:S.nodes[root.t].key;
  $('#depRoot').innerHTML=`<span class="mty" style="background:${root.m?mtOf(root.m).c:S.schemaColor[S.nodes[root.t].s]}">${root.m?mtOf(root.m).s:'TABLE'}</span> <b>${escapeHtml(nm)}</b>`;
  const nm_=[...N.values()].filter(n=>n.m).length;
  $('#depInfo').textContent=`объектов: ${N.size} (модулей ${nm_}, таблиц ${N.size-nm_}) · связей: ${E.length}${cut?` · не показано ещё ${cut} — уменьшите глубину или включите фильтры`:''} · колесо — масштаб, перетаскивание — сдвиг, двойной клик — сделать центром`;
  depSide()}
function depDraw(){
  const G=DEP.G,W=DEP.W,H=DEP.H,svg=$('#depSvg');if(!G)return;
  let h=`<defs>${Object.entries(DEP_C).map(([k,c])=>`<marker id="dm-${k==='?'?'q':k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="${c}"/></marker>`).join('')}</defs><g id="depG" transform="translate(${DEP.v.x},${DEP.v.y}) scale(${DEP.v.k})">`;
  for(const e of G.E){const a=e.a,b=e.b,c=DEP_C[e.kind]||'#999';let x1,y1=a.y+H/2,x2,y2=b.y+H/2,c1,c2;
    if(b.x>a.x){x1=a.x+W;x2=b.x;const dx=Math.max(40,(x2-x1)/2);c1=x1+dx;c2=x2-dx}
    else if(b.x<a.x){x1=a.x;x2=b.x+W;const dx=Math.max(40,(x1-x2)/2);c1=x1-dx;c2=x2+dx}
    else{x1=a.x+W;x2=b.x+W;c1=x1+60;c2=x2+60}
    h+=`<path class="de" data-a="${a.id}" data-b="${b.id}" d="M${x1},${y1} C${c1},${y1} ${c2},${y2} ${x2},${y2}" fill="none" stroke="${c}" stroke-width="1.6"${e.kind==='trg'?' stroke-dasharray="6 4"':''} marker-end="url(#dm-${e.kind==='?'?'q':e.kind})"><title>${escapeHtml((a.m?a.m.key:S.nodes[a.t].key)+' → '+(b.m?b.m.key:S.nodes[b.t].key)+' · '+(e.kind==='c'?'вызов':e.kind==='trg'?'срабатывает триггер':RW_L[e.kind]))}</title></path>`}
  for(const n of G.N.values()){const m=n.m,nd=n.t>=0?S.nodes[n.t]:null;
    const col=m?mtOf(m).c:(S.schemaColor[nd.s]||'#5b6b7b'),t1=m?m.key:nd.key,t2=m?(mtOf(m).s+(mDesc(m)?' · '+mDesc(m):'')):(fmtN(nd.rows)+' стр'+(descOf(nd)?' · '+descOf(nd):''));
    h+=`<g class="dn${n.root?' root':''}${DEP.sel===n.id?' sel':''}" data-id="${n.id}" transform="translate(${n.x},${n.y})"><rect width="${W}" height="${H}" rx="7" fill="${m?'#fff':'#f7fafc'}" stroke="${n.root?'#f04e23':DEP.sel===n.id?'#15202b':'#b9c4cf'}" stroke-width="${n.root||DEP.sel===n.id?2.4:1}"/>
      <rect width="6" height="${H}" rx="3" fill="${col}"/>${m?'':`<rect x="${W-16}" y="6" width="9" height="9" rx="2" fill="${col}" opacity=".85"/>`}
      <text x="13" y="16" font-family="JetBrains Mono,monospace" font-size="11.5" font-weight="700" fill="#14212d">${escapeHtml(clip(t1,30))}</text>
      <text x="13" y="31" font-family="IBM Plex Sans,sans-serif" font-size="10.5" fill="${m?col:'#6b7a89'}">${escapeHtml(clip(t2,38))}</text><title>${escapeHtml(t1+'\n'+t2)}</title></g>`}
  svg.innerHTML=h+'</g>'}
function depMarkSel(){$('#depSvg').querySelectorAll('.dn').forEach(g=>{const n=DEP.G.N.get(g.dataset.id),r=g.querySelector('rect');if(!n||!r)return;const on=DEP.sel===n.id;
  g.classList.toggle('sel',on);r.setAttribute('stroke',n.root?'#f04e23':on?'#15202b':'#b9c4cf');r.setAttribute('stroke-width',n.root||on?2.4:1)})}
function depApplyView(){const g=$('#depG');if(g)g.setAttribute('transform',`translate(${DEP.v.x},${DEP.v.y}) scale(${DEP.v.k})`)}
function depFit(){const G=DEP.G,svg=$('#depSvg');if(!G||!G.N.size)return;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const n of G.N.values()){x0=Math.min(x0,n.x);y0=Math.min(y0,n.y);x1=Math.max(x1,n.x+DEP.W);y1=Math.max(y1,n.y+DEP.H)}
  const r=svg.getBoundingClientRect(),k=clamp(Math.min((r.width-40)/(x1-x0),(r.height-40)/(y1-y0)),.15,1.4);
  DEP.v={k,x:r.width/2-(x0+x1)/2*k,y:r.height/2-(y0+y1)/2*k};depApplyView()}
function depSide(){
  const G=DEP.G,n=DEP.sel&&G.N.get(DEP.sel)||G.root,box=$('#depSide');if(!n){box.innerHTML='';return}
  const ins=G.E.filter(e=>e.b===n),outs=G.E.filter(e=>e.a===n);
  const lst=(arr,f)=>arr.map(e=>{const o=f(e);return `<div class="dsl" data-id="${o.id}"><span class="rwdot" style="background:${DEP_C[e.kind]}"></span>${escapeHtml(o.m?o.m.key:S.nodes[o.t].key)}</div>`}).join('');
  let h='';
  if(n.m){const m=n.m,T=mtOf(m);h+=`<div class="dsh"><span class="mty" style="background:${T.c}">${T.s}</span> <b>${escapeHtml(m.key)}</b></div><div class="dsd">${escapeHtml(mDesc(m)||T.l)}</div>
    <div class="dsb"><button class="miniBtn" data-x="root">⊙ В центр</button><button class="miniBtn" data-x="code"${m.def?'':' disabled'}>{ } Код</button><button class="miniBtn" data-x="card">Карточка</button></div>
    ${m.prm.filter(p=>p.i>0).length?`<div class="dss">Параметры</div>${m.prm.filter(p=>p.i>0).map(p=>`<div class="dsl" style="cursor:default"><span style="font-family:var(--mono)">${escapeHtml(p.n)}</span> <span style="color:${typeColor(p.y)}">${escapeHtml(prmType(p))}</span>${p.out?' OUT':''}</div>`).join('')}`:''}`}
  else{const t=S.nodes[n.t];h+=`<div class="dsh"><span class="mty" style="background:${S.schemaColor[t.s]}">TABLE</span> <b>${escapeHtml(t.key)}</b></div><div class="dsd">${escapeHtml(descOf(t)||fmtN(t.rows)+' строк · '+t.cols.length+' колонок')}</div>
    <div class="dsb"><button class="miniBtn" data-x="root">⊙ В центр</button><button class="miniBtn" data-x="go">Открыть в графе</button></div>`}
  if(ins.length)h+=`<div class="dss">← использует его (${ins.length})</div>`+lst(ins,e=>e.a);
  if(outs.length)h+=`<div class="dss">→ использует (${outs.length})</div>`+lst(outs,e=>e.b);
  box.innerHTML=h;box.dataset.id=n.id}
function depHover(id){const svg=$('#depSvg');svg.classList.toggle('focus',!!id);
  svg.querySelectorAll('.de').forEach(p=>p.classList.toggle('on',!!id&&(p.dataset.a===id||p.dataset.b===id)));
  const rel=new Set([id]);if(id)svg.querySelectorAll('.de.on').forEach(p=>{rel.add(p.dataset.a);rel.add(p.dataset.b)});
  svg.querySelectorAll('.dn').forEach(g=>g.classList.toggle('on',!!id&&rel.has(g.dataset.id)))}
function depReroot(id){const n=DEP.G.N.get(id);if(!n)return;DEP.root=n.m?{m:n.m}:{t:n.t};DEP.sel=null;depBuild();depFit()}
(()=>{const svg=$('#depSvg');let drag=null;
  svg.addEventListener('wheel',e=>{e.preventDefault();const r=svg.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top,f=Math.exp(-e.deltaY*.0015),k=clamp(DEP.v.k*f,.08,3),q=k/DEP.v.k;
    DEP.v.x=mx-(mx-DEP.v.x)*q;DEP.v.y=my-(my-DEP.v.y)*q;DEP.v.k=k;depApplyView()},{passive:false});
  svg.addEventListener('mousedown',e=>{drag={x:e.clientX,y:e.clientY,vx:DEP.v.x,vy:DEP.v.y,moved:false}});
  addEventListener('mousemove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>3)drag.moved=true;DEP.v.x=drag.vx+dx;DEP.v.y=drag.vy+dy;depApplyView()});
  addEventListener('mouseup',e=>{if(!drag)return;const moved=drag.moved;drag=null;if(moved)return;
    const g=e.target.closest&&e.target.closest('#depSvg .dn');if(g){DEP.sel=g.dataset.id;depMarkSel();depSide()}});
  svg.addEventListener('dblclick',e=>{const g=e.target.closest('.dn');if(g)depReroot(g.dataset.id)});
  svg.addEventListener('mouseover',e=>{const g=e.target.closest('.dn');depHover(g?g.dataset.id:null)});
  svg.addEventListener('mouseleave',()=>depHover(null));
  svg.addEventListener('contextmenu',e=>{const g=e.target.closest('.dn');if(!g)return;e.preventDefault();const n=DEP.G.N.get(g.dataset.id);
    showCtx(e.clientX,e.clientY,n.m?[{h:n.m.key},{t:'⊙ Сделать центром',f:()=>depReroot(n.id)},{t:'{ } Код',f:()=>openCode(n.m)},{t:'Карточка модуля',f:()=>{closeDep();openMod(n.m)}}]
      :[{h:S.nodes[n.t].key},{t:'⊙ Сделать центром',f:()=>depReroot(n.id)},{t:'Открыть в графе',f:()=>{closeDep();closeMod();gotoTable(n.t)}}])})})();
$('#depSide').addEventListener('click',e=>{const id=$('#depSide').dataset.id,n=DEP.G&&DEP.G.N.get(id);
  const b=e.target.closest('[data-x]');if(b&&n){const x=b.dataset.x;
    if(x==='root')depReroot(id);else if(x==='code')openCode(n.m);else if(x==='card'){closeDep();openMod(n.m)}else if(x==='go'){closeDep();closeMod();gotoTable(n.t)}return}
  const l=e.target.closest('.dsl[data-id]');if(l){DEP.sel=l.dataset.id;depMarkSel();depSide()}});
$('#depDepth').onchange=e=>{DEP.depth=+e.target.value;depBuild();depFit()};
$('#depDir').onchange=e=>{DEP.dir=e.target.value;depBuild();depFit()};
$('#depW').onchange=e=>{DEP.wOnly=e.target.checked;depBuild();depFit()};
document.querySelectorAll('#depDlg [data-sh]').forEach(c=>c.onchange=()=>{DEP.show[c.dataset.sh]=c.checked?1:0;depBuild();depFit()});
$('#depFit').onclick=depFit;$('#depX').onclick=closeDep;
$('#depDlg').addEventListener('mousedown',e=>{if(e.target.id==='depDlg')closeDep()});
$('#depDl').onclick=()=>{const g=$('#depG');if(!g)return;const bb=g.getBBox(),cl=$('#depSvg').cloneNode(true);cl.querySelector('#depG').removeAttribute('transform');
  cl.setAttribute('xmlns','http://www.w3.org/2000/svg');cl.setAttribute('viewBox',`${bb.x-20} ${bb.y-20} ${bb.width+40} ${bb.height+40}`);cl.setAttribute('width',bb.width+40);cl.setAttribute('height',bb.height+40);
  const nm=DEP.G.root.m?DEP.G.root.m.key:S.nodes[DEP.G.root.t].key;download('deps_'+nm+'.svg','<?xml version="1.0" encoding="UTF-8"?>\n'+cl.outerHTML,'image/svg+xml')};
addEventListener('keydown',e=>{if(e.key!=='Escape'||$('#jpDlg').classList.contains('on'))return;
  if($('#codeDlg').classList.contains('on')){e.stopImmediatePropagation();e.preventDefault();closeCode()}
  else if($('#depDlg').classList.contains('on')){e.stopImmediatePropagation();e.preventDefault();closeDep()}
  else if($('#minsp').classList.contains('open')&&!(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA')&&!document.querySelector('.mdl.on')){closeMod()}},true);

/* демо-модули */
function DEMO_MODS(){
  const P=(i,n,y,o)=>Object.assign({i,n,y},o||{});
  return [
  {s:'sales',n:'usp_CreateOrder',y:'P',d:'Создание заказа с позициями из корзины',cr:'2023-02-11 10:12',md:'2026-09-30 17:45',
   prm:[P(1,'@CustomerId','int'),P(2,'@EmployeeId','int'),P(3,'@Items','OrderItemList',{ro:1}),P(4,'@OrderId','bigint',{out:1})],
   r:'dbo.Customers|sales.Orders|sales.OrderItems|dbo.Products|dbo.fn_OrderTax|log.usp_WriteAudit',
   def:`CREATE PROCEDURE sales.usp_CreateOrder
    @CustomerId int,
    @EmployeeId int = NULL,
    @Items      dbo.OrderItemList READONLY,
    @OrderId    bigint OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    -- проверяем клиента
    IF NOT EXISTS (SELECT 1 FROM dbo.Customers WHERE CustomerId = @CustomerId)
        THROW 50001, N'Клиент не найден', 1;

    BEGIN TRY
        BEGIN TRAN;
        INSERT INTO sales.Orders (CustomerId, EmployeeId, StatusId, OrderDate, Total)
        VALUES (@CustomerId, @EmployeeId, 1, SYSUTCDATETIME(), 0);
        SET @OrderId = SCOPE_IDENTITY();

        INSERT INTO sales.OrderItems (OrderId, ProductId, Qty, Price)
        SELECT @OrderId, i.ProductId, i.Qty, p.Price
        FROM @Items i
        JOIN dbo.Products p ON p.ProductId = i.ProductId;

        /* списываем остатки */
        UPDATE p SET p.Stock = p.Stock - i.Qty
        FROM dbo.Products p
        JOIN @Items i ON i.ProductId = p.ProductId;

        UPDATE sales.Orders
        SET Total = dbo.fn_OrderTax(@OrderId)
                  + (SELECT SUM(Qty * Price) FROM sales.OrderItems WHERE OrderId = @OrderId)
        WHERE OrderId = @OrderId;

        EXEC log.usp_WriteAudit @Action = 'order.create', @Details = @OrderId;
        COMMIT;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK;
        THROW;
    END CATCH
END`},
  {s:'sales',n:'usp_PayOrder',y:'P',d:'Оплата заказа',cr:'2023-03-02 09:00',md:'2025-11-14 12:20',
   prm:[P(1,'@OrderId','bigint'),P(2,'@Method','varchar',{len:20}),P(3,'@Amount','money')],
   r:'sales.Payments|sales.Orders|sales.OrderStatuses|log.usp_WriteAudit',
   def:`CREATE PROCEDURE sales.usp_PayOrder
    @OrderId bigint,
    @Method  varchar(20) = 'card',
    @Amount  money
AS
BEGIN
    SET NOCOUNT ON;
    INSERT sales.Payments (OrderId, Method, Amount, PaidAt)
    VALUES (@OrderId, @Method, @Amount, SYSUTCDATETIME());

    UPDATE o SET StatusId = s.StatusId
    FROM sales.Orders o
    CROSS JOIN sales.OrderStatuses s
    WHERE o.OrderId = @OrderId AND s.Name = N'Оплачен';

    EXEC log.usp_WriteAudit 'order.paid', @OrderId;
END`},
  {s:'sales',n:'usp_GetOrderCard',y:'P',d:'Карточка заказа для оператора',cr:'2024-01-20 15:30',md:'2026-02-03 11:05',
   prm:[P(1,'@OrderId','bigint')],r:'sales.vw_OrderTotals|dbo.Customers|sales.fn_CustomerOrders|sales.Orders',
   def:`CREATE PROCEDURE sales.usp_GetOrderCard @OrderId bigint
AS
BEGIN
    SET NOCOUNT ON;
    SELECT t.*, c.FullName, c.Email
    FROM sales.vw_OrderTotals t
    JOIN dbo.Customers c ON c.CustomerId = t.CustomerId
    WHERE t.OrderId = @OrderId;

    SELECT h.*
    FROM sales.fn_CustomerOrders((SELECT CustomerId FROM sales.Orders WHERE OrderId = @OrderId)) h;
END`},
  {s:'dbo',n:'usp_Restock',y:'P',d:'',cr:'2019-06-01 08:00',md:'2019-06-01 08:00',prm:[P(1,'@MinStock','int')],r:'dbo.Products|dbo.Suppliers',
   def:`CREATE PROC dbo.usp_Restock @MinStock int = 10
AS
DECLARE @id int, @sup int;
DECLARE c CURSOR LOCAL FAST_FORWARD FOR
    SELECT p.ProductId, p.SupplierId
    FROM dbo.Products p WITH (NOLOCK)
    JOIN dbo.Suppliers s ON s.SupplierId = p.SupplierId
    WHERE p.Stock < @MinStock;
OPEN c;
FETCH NEXT FROM c INTO @id, @sup;
WHILE @@FETCH_STATUS = 0
BEGIN
    UPDATE dbo.Products SET Stock = Stock + 100 WHERE ProductId = @id;
    FETCH NEXT FROM c INTO @id, @sup;
END
CLOSE c; DEALLOCATE c;`},
  {s:'log',n:'usp_WriteAudit',y:'P',d:'Запись события в журнал аудита',cr:'2022-05-05 10:00',md:'2024-08-19 16:40',
   prm:[P(1,'@Action','varchar',{len:60}),P(2,'@Details','nvarchar',{len:-1})],r:'log.AuditLog',
   def:`CREATE PROCEDURE log.usp_WriteAudit
    @Action  varchar(60),
    @Details nvarchar(max) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO log.AuditLog (Ts, Actor, Action, Details)
    VALUES (SYSUTCDATETIME(), SUSER_SNAME(), @Action, @Details);
END`},
  {s:'hr',n:'usp_StaffReport',y:'P',d:'Отчёт по сотрудникам (динамическая сортировка)',cr:'2021-10-10 12:00',md:'2023-04-01 09:15',
   prm:[P(1,'@DepartmentId','int'),P(2,'@OrderBy','sysname')],r:'hr.OldStaff|?.sp_executesql',
   def:`CREATE PROCEDURE hr.usp_StaffReport
    @DepartmentId int = NULL,
    @OrderBy sysname = N'FullName'
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @sql nvarchar(max) = N'SELECT e.EmployeeId, e.FullName, d.Name AS Department
      FROM hr.Employees e JOIN hr.Departments d ON d.DepartmentId = e.DepartmentId
      WHERE (@dep IS NULL OR e.DepartmentId = @dep)
      ORDER BY ' + QUOTENAME(@OrderBy);
    EXEC sp_executesql @sql, N'@dep int', @dep = @DepartmentId;

    -- архив сотрудников (таблица уже удалена из базы)
    SELECT * FROM hr.OldStaff WHERE DepartmentId = @DepartmentId;
END`},
  {s:'dbo',n:'fn_OrderTax',y:'FN',d:'Налог по заказу (12%)',cr:'2022-01-15 10:00',md:'2022-01-15 10:00',
   prm:[P(0,'','money'),P(1,'@OrderId','bigint')],r:'sales.OrderItems',
   def:`CREATE FUNCTION dbo.fn_OrderTax (@OrderId bigint)
RETURNS money
AS
BEGIN
    DECLARE @t money;
    SELECT @t = SUM(oi.Qty * oi.Price) * 0.12
    FROM sales.OrderItems oi
    WHERE oi.OrderId = @OrderId;
    RETURN ISNULL(@t, 0);
END`},
  {s:'sales',n:'fn_CustomerOrders',y:'IF',d:'Заказы клиента со статусами',cr:'2022-03-03 13:00',md:'2025-05-05 10:10',
   prm:[P(1,'@CustomerId','int')],r:'sales.Orders|sales.OrderStatuses',
   def:`CREATE FUNCTION sales.fn_CustomerOrders (@CustomerId int)
RETURNS TABLE
AS RETURN
    SELECT o.OrderId, o.OrderDate, o.Total, s.Name AS Status
    FROM sales.Orders o
    JOIN sales.OrderStatuses s ON s.StatusId = o.StatusId
    WHERE o.CustomerId = @CustomerId;`},
  {s:'sales',n:'trg_Orders_Audit',y:'TR',d:'Аудит изменения статуса заказа',pt:'sales.Orders',ev:'UPDATE',cr:'2023-07-07 18:00',md:'2023-07-07 18:00',r:'log.AuditLog',
   def:`CREATE TRIGGER sales.trg_Orders_Audit ON sales.Orders
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO log.AuditLog (Ts, Actor, Action, Details)
    SELECT SYSUTCDATETIME(), SUSER_SNAME(), 'order.update',
           CONCAT(i.OrderId, ': ', d.StatusId, ' -> ', i.StatusId)
    FROM inserted i
    JOIN deleted d ON d.OrderId = i.OrderId;
END`},
  {s:'dbo',n:'vw_Catalog',y:'V',d:'Каталог для витрины',cr:'2020-02-02 10:00',md:'2024-12-01 10:00',r:'dbo.Products|dbo.Categories|dbo.Suppliers',
   def:`CREATE VIEW dbo.vw_Catalog
AS
SELECT p.ProductId, p.Title, p.Price, c.Name AS Category, s.Name AS Supplier
FROM dbo.Products p
JOIN dbo.Categories c ON c.CategoryId = p.CategoryId
LEFT JOIN dbo.Suppliers s ON s.SupplierId = p.SupplierId;`},
  {s:'sales',n:'vw_OrderTotals',y:'V',d:'Суммы заказов',cr:'2021-01-01 10:00',md:'2021-01-01 10:00',r:'sales.Orders|sales.OrderItems',
   def:`CREATE VIEW sales.vw_OrderTotals
AS
SELECT o.OrderId, o.CustomerId, SUM(oi.Qty * oi.Price) AS Amount
FROM sales.Orders o
JOIN sales.OrderItems oi ON oi.OrderId = o.OrderId
GROUP BY o.OrderId, o.CustomerId;`}
  ].map(m=>Object.assign(m,{ln:(m.def||'').length}))}

