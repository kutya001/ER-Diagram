/* ---- демо-данные для новых функций ---- */
const _demoDB=demoDB;
demoDB=function(){const d=_demoDB();
  d.tables.forEach((t,i)=>{t.ixc=1+i%4;if(i%5!==3)t.lu=new Date(Date.now()-[1,3,9,40,400,700,2][i%7]*864e5).toISOString()});
  d.idx=[];for(const t of d.tables){const pk=t.cols.filter(c=>c.pk).map(c=>c.n);if(pk.length)d.idx.push({s:t.s,t:t.t,n:'PK_'+t.t,k:'CLUSTERED',u:1,pk:1,cols:pk.join(',')})}
  d.idx.push({s:'dbo',t:'Customers',n:'UQ_Customers_Email',k:'NONCLUSTERED',u:1,cols:'Email'},{s:'dbo',t:'Products',n:'UQ_Products_ISBN',k:'NONCLUSTERED',u:1,cols:'ISBN'},{s:'hr',t:'Employees',n:'UQ_Employees_Email',k:'NONCLUSTERED',u:1,cols:'Email'},
    {s:'sales',t:'Payments',n:'UQ_Payments_Order',k:'NONCLUSTERED',u:1,cols:'OrderId'},{s:'sales',t:'Orders',n:'IX_Orders_Date',k:'NONCLUSTERED',u:0,cols:'OrderDate'},{s:'sales',t:'Orders',n:'IX_Orders_Customer',k:'NONCLUSTERED',u:0,cols:'CustomerId,OrderDate'},
    {s:'dbo',t:'Products',n:'IX_Products_Category',k:'NONCLUSTERED',u:0,cols:'CategoryId'},{s:'hr',t:'Employees',n:'IX_Employees_Dept',k:'NONCLUSTERED',u:0,cols:'DepartmentId'});
  d.deps=[{s:'sales',t:'Orders',m:3,n:'sales.vw_OrderTotals (V),sales.usp_CreateOrder (P),dbo.fn_OrderTax (FN)'},{s:'dbo',t:'Products',m:2,n:'dbo.vw_Catalog (V),dbo.usp_Restock (P)'},{s:'dbo',t:'Customers',m:1,n:'sales.usp_CreateOrder (P)'}];
  d.mods=DEMO_MODS();
  return d};

