// Research acquisition script, Node 20+. Run --self-test or --fetch <new-output-directory>.
// Live API has NOT been exercised in the research session. Never publish its output without source QA.
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const specs={
  "cpi": {
    "vector": 41690973,
    "product": 18100004,
    "frequency": 6,
    "scale": 0,
    "step": 1,
    "end": "2026-03-01",
    "titleParts": [
      "Canada",
      "All-items"
    ],
    "unit": "2002=100"
  },
  "population": {
    "vector": 1,
    "product": 17100009,
    "frequency": 9,
    "scale": 0,
    "step": 3,
    "end": "2026-04-01",
    "titleParts": [
      "Canada"
    ],
    "unit": "persons"
  },
  "nominalGdp": {
    "vector": 62305783,
    "product": 36100104,
    "frequency": 9,
    "scale": 6,
    "step": 3,
    "end": "2026-01-01",
    "titleParts": [
      "Canada",
      "Gross domestic product at market prices",
      "Current prices",
      "Seasonally adjusted at annual rates"
    ],
    "unit": "CAD millions SAAR"
  },
  "realGdp": {
    "vector": 62305752,
    "product": 36100104,
    "frequency": 9,
    "scale": 6,
    "step": 3,
    "end": "2026-01-01",
    "titleParts": [
      "Canada",
      "Gross domestic product at market prices",
      "Chained",
      "Seasonally adjusted at annual rates"
    ],
    "unit": "chained dollars millions SAAR; confirm current reference year from metadata"
  },
  "unemployment": {
    "vector": 2062815,
    "product": 14100287,
    "frequency": 6,
    "scale": 0,
    "step": 1,
    "end": "2026-03-01",
    "titleParts": [
      "Canada",
      "Unemployment rate",
      "15 years and over",
      "Seasonally adjusted"
    ],
    "unit": "percent; monthly seasonally adjusted"
  }
};
function require(ok,msg){if(!ok)throw Error(msg)}

function dates(start,end,step){
 const result=[];let [y,m]=start.split("-").map(Number);
 while(true){const d=String(y).padStart(4,"0")+"-"+String(m).padStart(2,"0")+"-01";if(d>end)break;result.push(d);m+=step;while(m>12){m-=12;y++}}
 return result;
}

function readVector(spec,data,meta){
 require(Array.isArray(data)&&data.length===1&&data[0].status==="SUCCESS","Missing series response "+spec.vector);
 require(Array.isArray(meta)&&meta.length===1&&meta[0].status==="SUCCESS","Missing metadata "+spec.vector);
 const o=data[0].object,m=meta[0].object;
 for(const x of [o,m])require(x.responseStatusCode===0&&Number(x.vectorId)===spec.vector&&Number(x.productId)===spec.product,"Wrong vector/table "+spec.vector);
 require(Number(m.scalarFactorCode)===spec.scale&&Number(m.frequencyCode)===spec.frequency&&Number(m.terminated)===0,"Metadata unit/frequency/termination "+spec.vector);
 const title=m.SeriesTitleEn;
 require(typeof title==="string"&&spec.titleParts.every(p=>title.toLowerCase().includes(p.toLowerCase())),"Unexpected series title "+spec.vector);
 require(Array.isArray(o.vectorDataPoint),"Missing points "+spec.vector);
 const expected=dates("1983-04-01",spec.end,spec.step), values=new Map();
 for(const p of o.vectorDataPoint){
  const date=p.refPer;
  require(typeof date==="string"&&expected.includes(date)&&!values.has(date),"Unexpected/duplicate period "+spec.vector+" "+date);
  require(Number(p.frequencyCode)===spec.frequency&&Number(p.scalarFactorCode)===spec.scale&&Number(p.securityLevelCode)===0,"Invalid observation metadata "+date);
  require(p.value!==null&&p.value!==undefined&&String(p.value).trim()!=="","Missing observation "+date);
  const v=Number(p.value);
  require(Number.isFinite(v)&&(spec.vector===2062815?v>=0&&v<=100:v>0),"Invalid observation "+date);
  if(spec.vector===1)require(Number.isSafeInteger(v),"Noninteger population");
  values.set(date,v);
 }
 require(values.size===expected.length&&expected.every(d=>values.has(d)),"Incomplete series "+spec.vector);
 return {title,metadata:m,values};
}

function aggregateFiscal(v){
 const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
 const years=[];
 let previousReal=null;
 for(let y=1984;y<=2026;y++){
  const start=(y-1)+"-04-01",end=y+"-03-01",quarters=dates(start,y+"-01-01",3),months=dates(start,end,1),bounds=[...quarters,y+"-04-01"];
  const get=(k,ds)=>ds.map(d=>{const n=v[k].values.get(d);require(Number.isFinite(n),"Missing "+k+" "+d);return n});
  const cpi=mean(get("cpi",months)),p=get("population",bounds);
  let personDays=0,days=0;
  for(let i=0;i<4;i++){const n=(Date.parse(bounds[i+1])-Date.parse(bounds[i]))/86400000;days+=n;personDays+=n*(p[i]+p[i+1])/2}
  require(days===365||days===366,"Invalid fiscal duration");
  const nominal=mean(get("nominalGdp",quarters)),real=mean(get("realGdp",quarters));
  years.push({fiscalYearEnd:y,cpiFiscalAverage:cpi,populationFiscalAverageEstimate:personDays/days,populationAtFiscalYearEndBoundary:p.at(-1),nominalGdpFiscalSaarAverageMillions:nominal,realGdpFiscalSaarAverageMillions:real,realGdpFiscalGrowthPct:previousReal===null?null:100*(real/previousReal-1),meanMonthlySeasonallyAdjustedUnemploymentPct:mean(get("unemployment",months))});
  previousReal=real;
 }
 return years;
}

function selfTest(specs){
 const data={},meta={};let checks=0;
 const ck=(ok,msg)=>{require(ok,msg);checks++};
 for(const [key,s] of Object.entries(specs)){
  const points=dates("1983-04-01",s.end,s.step);
  const val=key==="cpi"?100:key==="population"?30000000:key==="nominalGdp"?1000000:key==="realGdp"?800000:6;
  const m={responseStatusCode:0,vectorId:s.vector,productId:s.product,scalarFactorCode:s.scale,frequencyCode:s.frequency,terminated:0,SeriesTitleEn:s.titleParts.join(";")};
  meta[key]=[{status:"SUCCESS",object:m}];
  data[key]=[{status:"SUCCESS",object:{...m,vectorDataPoint:points.map(refPer=>({refPer,value:val,scalarFactorCode:s.scale,frequencyCode:s.frequency,securityLevelCode:0}))}}];
 }
 const parse=()=>Object.fromEntries(Object.entries(specs).map(([k,s])=>[k,readVector(s,data[k],meta[k])]));
 const parsed=parse(),y=aggregateFiscal(parsed);
 ck(y.length===43,"coverage");
 for(const row of y){ck(row.cpiFiscalAverage===100,"CPI");ck(row.populationFiscalAverageEstimate===30000000,"population");ck(row.nominalGdpFiscalSaarAverageMillions===1000000,"SAAR annualization");ck(row.realGdpFiscalSaarAverageMillions===800000,"real GDP");ck(row.meanMonthlySeasonallyAdjustedUnemploymentPct===6,"unemployment");ck(row.realGdpFiscalGrowthPct===(row.fiscalYearEnd===1984?null:0),"growth")}
 const first=parsed.population.values;first.set("1983-04-01",20000000);first.set("1983-07-01",22000000);first.set("1983-10-01",24000000);first.set("1984-01-01",26000000);first.set("1984-04-01",28000000);
 const leap=aggregateFiscal(parsed)[0];
 ck(Math.abs(leap.populationFiscalAverageEstimate-(91*21000000+92*23000000+92*25000000+91*27000000)/366)<1e-8,"leap year trapezoid");
 const bad=(fn)=>{try{fn();return false}catch{return true}};
 const d=data.cpi[0].object.vectorDataPoint;
 const removed=d.pop();ck(bad(parse),"missing date rejected");d.push(removed);
 d.push(d[0]);ck(bad(parse),"duplicate rejected");d.pop();
 const saved=d[0].value;d[0].value=null;ck(bad(parse),"null rejected");d[0].value=saved;
 const old=d[0].scalarFactorCode;d[0].scalarFactorCode=3;ck(bad(parse),"scale rejected");d[0].scalarFactorCode=old;
 return checks;
}
const base='https://www150.statcan.gc.ca/t1/wds/rest/';
async function getRaw(url,options={}){
 const response=await fetch(url,{...options,signal:AbortSignal.timeout(120000)});
 require(response.ok,'HTTP '+response.status+' '+url);
 const raw=await response.text();
 return {raw,parsed:JSON.parse(raw),sha256:createHash('sha256').update(raw).digest('hex')};
}
async function main(){
 const [flag,dir]=process.argv.slice(2);
 if(flag==='--self-test'){console.log(selfTest(specs)+' synthetic checks passed');return;}
 require(flag==='--fetch'&&dir,'Usage: node fetch-fiscal-indicators.mjs --fetch <new-output-directory>');
 await mkdir(dir,{recursive:false});
 const verified={},provenance={};
 for(const [key,s] of Object.entries(specs)){
  const query=new URLSearchParams({vectorIds:String(s.vector),startRefPeriod:'1983-04-01',endReferencePeriod:s.end});
  const url=base+'getDataFromVectorByReferencePeriodRange?'+query.toString();
  const data=await getRaw(url);
  const metadata=await getRaw(base+'getSeriesInfoFromVector',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify([{vectorId:s.vector}])});
  await writeFile(join(dir,key+'.raw.json'),data.raw,{flag:'wx'});
  await writeFile(join(dir,key+'.metadata.json'),metadata.raw,{flag:'wx'});
  verified[key]=readVector(s,data.parsed,metadata.parsed);
  provenance[key]={...s,sourceUrl:url,title:verified[key].title,dataSha256:data.sha256,metadataSha256:metadata.sha256};
 }
 const years=aggregateFiscal(verified);
 const output={schemaVersion:1,status:'Research only; independent source QA and metadata review required',retrievedAt:new Date().toISOString(),provenance,constantDollarReferenceCpi:164.2,constantDollarReferenceYear:2025,methodology:{cpi:'Arithmetic mean of April–March monthly all-items index',population:'Day-weighted trapezoid estimate between quarterly population boundaries; assumes linear change between dates',gdp:'Mean of four seasonally adjusted annual-rate quarterly levels, not sum of SAAR; separate from published Finance Canada GDP ratios',realGrowth:'Year-on-year change in fiscal SAAR average, first year unavailable',unemployment:'Arithmetic mean of twelve monthly seasonally adjusted rates, not annual labour-force-weighted rate',licence:'https://www.statcan.gc.ca/en/terms-conditions/open-licence'},years};
 await writeFile(join(dir,'fiscal-indicators-research.json'),JSON.stringify(output,null,2)+'\n',{flag:'wx'});
 console.log('43 fiscal-year economic records produced; review source metadata and source comparisons before use.');
}
await main();
