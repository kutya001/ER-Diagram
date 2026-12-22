/* ================= colors ================= */
const SCHEMA_PAL=['#e0452c','#0f8b8d','#d9a514','#3f6fd8','#7a4fd0','#2a9d4e','#c8316e','#a8651a','#0f7fa8','#6b7f1e','#8a5a44','#3d4fb0','#b0483f','#128577','#946b00','#5e5a87'];
function schemaColor(i){if(i<SCHEMA_PAL.length)return SCHEMA_PAL[i];const h=(i*137.508)%360;return `hsl(${h.toFixed(0)} 58% ${(44+(i%3)*5)}%)`}
const TYPE_CAT=[['int','#e0452c'],['dec','#d97a12'],['float','#b58900'],['str','#0f8b8d'],['dt','#3f6fd8'],['bin','#7a4fd0'],['guid','#c8316e'],['other','#5b6b7b']];
const CAT_BY={};
[['int',['tinyint','smallint','int','bigint','bit']],['dec',['decimal','numeric','money','smallmoney']],['float',['float','real']],
 ['str',['char','varchar','nchar','nvarchar','text','ntext','sysname']],['dt',['date','datetime','datetime2','smalldatetime','datetimeoffset','time']],
 ['bin',['binary','varbinary','image','rowversion','timestamp']],['guid',['uniqueidentifier']]].forEach(([c,arr])=>arr.forEach(t=>CAT_BY[t]=c));
const typeCat=t=>CAT_BY[(t||'').toLowerCase()]||'other';
const typeColor=t=>TYPE_CAT.find(c=>c[0]===typeCat(t))[1];
const ROW_STOPS=[[224,233,240],[63,111,216],[224,69,44]];
function rowsColor(f){f=clamp(f,0,1);const seg=f<.5?0:1,l=f<.5?f*2:(f-.5)*2,a=ROW_STOPS[seg],b=ROW_STOPS[seg+1];
  return `rgb(${Math.round(a[0]+(b[0]-a[0])*l)},${Math.round(a[1]+(b[1]-a[1])*l)},${Math.round(a[2]+(b[2]-a[2])*l)})`}
const DEG_COL=['#c3ccd6','#7fb2c9','#2a9d8f','#e0452c'];

