/* ================= demo data ================= */
function demoDB(){
  const C=(i,n,y,o)=>Object.assign({i,n,y},o||{});
  const T=(s,t,rows,kb,cols,d)=>({s,t,y:'U',rows,kb,d,cols});
  return {
    meta:{server:'DEMO\\SQLEXPRESS',db:'BookstoreDemo',generated:new Date().toISOString(),format:1},
    schemas:[{n:'dbo'},{n:'hr'},{n:'sales'},{n:'log'}],
    tables:[
      T('dbo','Settings',1,16,[C(1,'Key','nvarchar',{pk:1,len:100}),C(2,'Value','nvarchar',{len:-1}),C(3,'Updated','datetime2',{nul:1})],'Служебные настройки приложения'),
      T('dbo','Suppliers',42,48,[C(1,'SupplierId','int',{pk:1,idn:1}),C(2,'Name','nvarchar',{len:200}),C(3,'Country','nvarchar',{len:60,nul:1}),C(4,'Phone','varchar',{len:30,nul:1}),C(5,'Rating','decimal',{nul:1,prec:3,scale:1})]),
      T('dbo','Categories',18,24,[C(1,'CategoryId','int',{pk:1,idn:1}),C(2,'ParentId','int',{nul:1,fk:1}),C(3,'Name','nvarchar',{len:120}),C(4,'Sort','int',{def:'(0)'})],'Иерархия категорий книг'),
      T('dbo','Products',12400,2048,[C(1,'ProductId','int',{pk:1,idn:1}),C(2,'CategoryId','int'),C(3,'SupplierId','int',{nul:1}),C(4,'ISBN','varchar',{len:13,uq:1}),C(5,'Title','nvarchar',{len:300}),C(6,'Price','money'),C(7,'Stock','int',{def:'(0)'}),C(8,'Published','date',{nul:1})]),
      T('dbo','Customers',8750,1420,[C(1,'CustomerId','int',{pk:1,idn:1}),C(2,'Email','nvarchar',{len:200,uq:1}),C(3,'FullName','nvarchar',{len:200}),C(4,'Phone','varchar',{len:30,nul:1}),C(5,'Created','datetime2',{def:'(getdate())'})]),
      T('hr','Positions',12,16,[C(1,'PositionId','int',{pk:1,idn:1}),C(2,'Title','nvarchar',{len:120}),C(3,'Grade','tinyint')]),
      T('hr','Departments',7,16,[C(1,'DepartmentId','int',{pk:1,idn:1}),C(2,'Name','nvarchar',{len:120}),C(3,'HeadId','int',{nul:1})]),
      T('hr','Employees',134,96,[C(1,'EmployeeId','int',{pk:1,idn:1}),C(2,'DepartmentId','int'),C(3,'PositionId','int'),C(4,'FullName','nvarchar',{len:200}),C(5,'Email','nvarchar',{len:200,uq:1}),C(6,'Hired','date'),C(7,'Salary','money',{nul:1})]),
      T('sales','Orders',52300,8192,[C(1,'OrderId','bigint',{pk:1,idn:1}),C(2,'CustomerId','int'),C(3,'EmployeeId','int',{nul:1}),C(4,'StatusId','tinyint',{def:'(1)'}),C(5,'OrderDate','datetime2',{def:'(sysutcdatetime())'}),C(6,'Total','money',{def:'(0)'}),C(7,'Note','nvarchar',{len:-1,nul:1})]),
      T('sales','OrderStatuses',6,8,[C(1,'StatusId','tinyint',{pk:1}),C(2,'Name','nvarchar',{len:50})]),
      T('sales','OrderItems',141800,12288,[C(1,'OrderItemId','bigint',{pk:1,idn:1}),C(2,'OrderId','bigint'),C(3,'ProductId','int'),C(4,'Qty','smallint'),C(5,'Price','money')]),
      T('sales','Payments',49900,4096,[C(1,'PaymentId','bigint',{pk:1,idn:1}),C(2,'OrderId','bigint',{uq:1}),C(3,'Method','varchar',{len:20}),C(4,'Amount','money'),C(5,'PaidAt','datetime2',{nul:1})]),
      T('log','AuditLog',230400,20480,[C(1,'LogId','bigint',{pk:1,idn:1}),C(2,'Ts','datetime2',{def:'(sysutcdatetime())'}),C(3,'Actor','nvarchar',{len:128,nul:1}),C(4,'Action','varchar',{len:60}),C(5,'Details','nvarchar',{len:-1,nul:1})],'Журнал действий пользователей'),
      T('log','LoginHistory',88400,6144,[C(1,'Id','bigint',{pk:1,idn:1}),C(2,'CustomerId','int',{nul:1}),C(3,'Ip','varchar',{len:45,nul:1}),C(4,'Ts','datetime2',{def:'(sysutcdatetime())'})])
    ],
    fks:[
      {name:'FK_Categories_Categories',cs:'dbo',ct:'Categories',cc:'ParentId',ps:'dbo',pt:'Categories',pc:'CategoryId',del:'NO_ACTION'},
      {name:'FK_Products_Categories',cs:'dbo',ct:'Products',cc:'CategoryId',ps:'dbo',pt:'Categories',pc:'CategoryId',del:'NO_ACTION'},
      {name:'FK_Products_Suppliers',cs:'dbo',ct:'Products',cc:'SupplierId',ps:'dbo',pt:'Suppliers',pc:'SupplierId',del:'SET_NULL'},
      {name:'FK_Departments_Employees',cs:'hr',ct:'Departments',cc:'HeadId',ps:'hr',pt:'Employees',pc:'EmployeeId',del:'NO_ACTION'},
      {name:'FK_Employees_Departments',cs:'hr',ct:'Employees',cc:'DepartmentId',ps:'hr',pt:'Departments',pc:'DepartmentId',del:'NO_ACTION'},
      {name:'FK_Employees_Positions',cs:'hr',ct:'Employees',cc:'PositionId',ps:'hr',pt:'Positions',pc:'PositionId',del:'NO_ACTION'},
      {name:'FK_Orders_Customers',cs:'sales',ct:'Orders',cc:'CustomerId',ps:'dbo',pt:'Customers',pc:'CustomerId',del:'NO_ACTION'},
      {name:'FK_Orders_Employees',cs:'sales',ct:'Orders',cc:'EmployeeId',ps:'hr',pt:'Employees',pc:'EmployeeId',del:'SET_NULL'},
      {name:'FK_Orders_Statuses',cs:'sales',ct:'Orders',cc:'StatusId',ps:'sales',pt:'OrderStatuses',pc:'StatusId',del:'NO_ACTION'},
      {name:'FK_OrderItems_Orders',cs:'sales',ct:'OrderItems',cc:'OrderId',ps:'sales',pt:'Orders',pc:'OrderId',del:'CASCADE'},
      {name:'FK_OrderItems_Products',cs:'sales',ct:'OrderItems',cc:'ProductId',ps:'dbo',pt:'Products',pc:'ProductId',del:'NO_ACTION'},
      {name:'FK_Payments_Orders',cs:'sales',ct:'Payments',cc:'OrderId',ps:'sales',pt:'Orders',pc:'OrderId',del:'CASCADE'},
      {name:'FK_LoginHistory_Customers',cs:'log',ct:'LoginHistory',cc:'CustomerId',ps:'dbo',pt:'Customers',pc:'CustomerId',del:'SET_NULL'}
    ],
    idx:[{s:'dbo',t:'Customers',n:'UQ_Customers_Email',cols:'Email'},{s:'dbo',t:'Products',n:'UQ_Products_ISBN',cols:'ISBN'},{s:'hr',t:'Employees',n:'UQ_Employees_Email',cols:'Email'},{s:'sales',t:'Payments',n:'UQ_Payments_Order',cols:'OrderId'},{s:'sales',t:'Orders',n:'IX_Orders_Date',n:'IX_Orders_Date',cols:'OrderDate'}]
  };
}

