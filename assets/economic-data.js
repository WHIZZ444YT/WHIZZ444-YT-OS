(() => {
 const cfg=window.FINANCE_OS_CONFIG||{};
 const API=String(cfg.apiBase||window.FINANCE_OS_API_BASE||"").replace(/\/$/,"");
 const $=id=>document.getElementById(id);
 const providers=[
  {id:"bea",name:"BEA · National Accounts",desc:"Quarterly real GDP growth and monthly headline PCE price index",source:"https://apps.bea.gov/api/data/"},
  {id:"eia",name:"EIA · Crude Oil Stocks",desc:"Weekly crude stocks excluding SPR, crude production and Lower 48 storage",source:"https://www.eia.gov/petroleum/supply/weekly/"},
  {id:"fred",name:"FRED · Macro History",desc:"Federal funds rate, 10-year Treasury yield, CPI, unemployment and PCE price index",source:"https://fred.stlouisfed.org/"},
  {id:"us_treasury",name:"US Treasury · Average Interest Rates",desc:"Monthly average rates on outstanding marketable Treasury securities",source:"https://fiscaldata.treasury.gov/"},
  {id:"ecb",name:"ECB · USD / EUR Reference Rate",desc:"Daily ECB reference-rate series D.USD.EUR.SP00.A",source:"https://data.ecb.europa.eu/"}
 ];
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const fmt=v=>v===null||v===undefined||v===""?"—":Number(v).toLocaleString("en-US",{maximumFractionDigits:4});
 const statusName=s=>({"reference-only":"Reference only",fresh:"Fresh",partial:"Partial",stale:"Stale snapshot",unavailable:"Unavailable","not-configured":"Credential required","not-yet-fetched":"Not fetched"}[String(s||"").toLowerCase()]||String(s||"Unknown").replaceAll("-"," "));
 const tone=s=>["fresh","partial"].includes(String(s||"").toLowerCase())?"good":["stale","not-yet-fetched","not-configured"].includes(String(s||"").toLowerCase())?"warn":"bad";
 async function request(path){
  const response=await fetch(API+path,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(25000),cache:"no-store"});
  const body=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(body.error||"Gateway HTTP "+response.status);
  return body;
 }
 function renderBeaHistory(records) {
  const byDate=new Map();
  for(const row of records){
   const date=row.observation_date;
   const time=typeof date==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(date)?Date.parse(date):NaN;
   if(!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==date||byDate.has(date))continue;
   byDate.set(date,{row,time});
   if(byDate.size===24)break;
  }
  const points=[...byDate.values()].reverse();
  const details=document.createElement("details");
  const summary=document.createElement("summary");
  summary.textContent="Observation history";
  details.append(summary);
  const visible=points.filter(({row})=>Number.isFinite(row.value));
  if(visible.length>=2){
   const values=visible.map(({row})=>row.value);
   const min=Math.min(...values), range=Math.max(...values)-min;
   const start=points[0].time, span=points.at(-1).time-start;
   const ns="http://www.w3.org/2000/svg";
   const chart=document.createElementNS(ns,"svg");
   chart.setAttribute("viewBox","0 0 320 100");
   chart.setAttribute("width","100%");
   chart.setAttribute("role","img");
   chart.setAttribute("aria-label","Historical observations by date. Exact values follow.");
   for(const {row,time} of visible){
    const point=document.createElementNS(ns,"circle");
    point.setAttribute("cx",8+304*(time-start)/span);
    point.setAttribute("cy",range?92-84*(row.value-min)/range:50);
    point.setAttribute("r","3");
    point.setAttribute("fill","currentColor");
    chart.append(point);
   }
   details.append(chart);
  }
  const list=document.createElement("ul");
  for(const {row} of points){
   const item=document.createElement("li");
   item.textContent=row.observation_date+" · "+(Number.isFinite(row.value)?fmt(row.value)+" "+(row.unit||"unit unavailable"):"Value unavailable")+
    " · Published "+(row.published_at||"date unavailable")+
    (row.vintage_start?" · Vintage "+row.vintage_start:"");
   list.append(item);
  }
  if(!points.length){
   const empty=document.createElement("p");
   empty.textContent="No dated observations available.";
   details.append(empty);
  }else details.append(list);
  return details;
 }
 function renderProvider(provider,data,error){
  const card=document.createElement("article");card.className="economic-provider-card";
  const status=error?"unavailable":data?.status||"unknown";
  const head=document.createElement("div");head.className="economic-provider-head";
  head.innerHTML='<div><span class="health-kicker">HISTORICAL DATA PROVIDER</span><h3>'+esc(provider.name)+'</h3></div><span class="status-pill '+tone(status)+'">'+esc(statusName(status))+'</span>';
  card.appendChild(head);
  const desc=document.createElement("p");desc.className="economic-provider-desc";desc.textContent=provider.desc;card.appendChild(desc);
  if(status==="reference-only"){
   const note=document.createElement("p");note.textContent="Use the official source. Individual series require reuse approval before display.";card.appendChild(note);
  }else if(error){
   const note=document.createElement("div");note.className="health-note";note.textContent=error;card.appendChild(note);
  }else if(status==="not-configured"){
   const note=document.createElement("div");note.className="health-note";note.textContent=(data.credentialRequired||"Provider credential")+" is missing from the Cloudflare Worker. No data has been fabricated.";card.appendChild(note);
  }else{
   const records=Array.isArray(data.records)?data.records.filter(row=>typeof row?.series_id==="string"):[];
   const latestBySeries=new Map();
   records.sort((a,b)=>String(b.observation_date).localeCompare(String(a.observation_date)) || String(b.vintage_start||"").localeCompare(String(a.vintage_start||"")) || String(b.retrieved_at||"").localeCompare(String(a.retrieved_at||""))).forEach(row=>{
    if(!latestBySeries.has(row.series_id))latestBySeries.set(row.series_id,row);
   });
   const grid=document.createElement("div");grid.className="economic-latest-grid";
   for(const row of latestBySeries.values()){
    const metric=document.createElement("div");metric.className="economic-latest-metric";
    metric.innerHTML='<span>'+esc(row.series_name)+'</span><strong>'+esc(fmt(row.value))+'</strong><small>'+esc(row.unit||"Unit not supplied")+' · '+esc(row.observation_date||"Date unavailable")+'</small>';
    if(provider.id==="bea")metric.append(renderBeaHistory(records.filter(entry=>entry.series_id===row.series_id)));
    grid.appendChild(metric);
   }
   card.appendChild(grid);
   const meta=document.createElement("div");meta.className="economic-provider-meta";
   meta.textContent=records.length+" observations · data as of "+(data.dataAsOf||"not supplied")+" · retrieved "+(data.retrievedAt?new Date(data.retrievedAt).toLocaleString():"timestamp unavailable");
   card.appendChild(meta);
   const persist=document.createElement("div");persist.className="economic-persistence";
   const p=data.persistence?.status||"not-run";
   persist.textContent="Supabase persistence: "+(p==="stored"?"stored "+(data.persistence.rowsUpserted||0)+" rows":p==="partial"?"partial storage":p==="failed"?"write failed":p==="not-configured"?"server credentials not configured":p);
   card.appendChild(persist);
   if(data.lastError){const note=document.createElement("div");note.className="health-note";note.textContent=data.lastError;card.appendChild(note);}
  }
  const footer=document.createElement("div");footer.className="economic-provider-footer";
  const link=document.createElement("a");link.href=provider.source;link.target="_blank";link.rel="noopener noreferrer";link.textContent="Official source ↗";footer.appendChild(link);
  card.appendChild(footer);
  return card;
 }
 function validDay(day){
  if(typeof day!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(day))return false;
  const ms=Date.parse(day);
  return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===day;
 }
 function renderRates(payload, grouping) {
  const target = $(grouping ? "treasuryCurves" : "nyFedFunding");
  if (!target) return;
  target.replaceChildren();
  const summary=document.createElement("p");
  const stamp=typeof payload?.retrievedAt==="string"?Date.parse(payload.retrievedAt):NaN;
  const retrieved=Number.isFinite(stamp)?new Date(stamp).toLocaleString(undefined,{timeZoneName:"short"}):"unavailable";
  summary.textContent=statusName(payload?.status||"unavailable")+" · Retrieved "+retrieved;
  target.append(summary);
  const grid=document.createElement("div");
  grid.className="macro-rate-grid";
  function section(title){
   const group=document.createElement("section");
   const heading=document.createElement("h3");
   heading.textContent=title;
   const list=document.createElement("dl");
   group.append(heading,list);
   grid.append(group);
   return list;
  }
  function add(list,label,value){
   const term=document.createElement("dt"),amount=document.createElement("dd");
   term.textContent=label;
   amount.textContent=value;
   list.append(term,amount);
  }
  if(grouping){
   const records=Array.isArray(payload?.records)?payload.records:[];
   for(const [prefix,label] of [["nominal:","Nominal"],["real:","Real (TIPS)"]]){
    const rows=records.filter(row=>typeof row?.series_id==="string"&&row.series_id.startsWith(prefix)&&validDay(row.observation_date));
    const latest=rows.map(row=>row.observation_date).sort().at(-1);
    const list=section(label+" · "+(latest||"Unavailable"));
    if(!latest)add(list,"Curve","No dated observations");
    const seen=new Set();
    for(const row of rows){
     if(row.observation_date!==latest||seen.has(row.series_id))continue;
     seen.add(row.series_id);
     add(list,row.series_name||row.series_id.slice(prefix.length),Number.isFinite(row.value)?fmt(row.value)+" "+(row.unit||"unit unavailable"):"Unavailable");
    }
   }
  }else{
   const rates=Array.isArray(payload?.rates)?payload.rates:[];
   const dated=rates.filter(row=>["SOFR","EFFR","OBFR","TGCR","BGCR"].includes(row?.type)&&validDay(row.effectiveDate));
   if(!dated.length){
    summary.textContent=payload?.status==="empty"?"No funding rates were returned. Open the official source below.":"Funding rates unavailable. Open the official source below.";
    return;
   }
   const list=section("Funding rates by effective date");
   const seen=new Set();
   for(const rate of dated.sort((a,b)=>b.effectiveDate.localeCompare(a.effectiveDate))){
    const key=rate.type+" · "+rate.effectiveDate;
    if(seen.has(key))continue;
    seen.add(key);
    add(list,key,Number.isFinite(rate.percentRate)?fmt(rate.percentRate)+"%":"Unavailable");
   }
  }
  target.append(grid);
 }
 async function loadRates(path,grouping){
  const target=$(grouping?"treasuryCurves":"nyFedFunding");
  if(target)target.textContent="Checking rates…";
  try{renderRates(await request(path),grouping);}
  catch{renderRates(null,grouping);}
 }
 async function load(){
  const rateRequests=Promise.all([loadRates("/api/v1/economic/treasury-yield",true),loadRates("/api/v1/macro/funding",false)]);
  $("economicRefresh").disabled=true;$("economicRefresh").textContent="Checking providers…";
  $("economicState").textContent="Requesting independent historical observations through the Cloudflare gateway.";
  $("economicProviders").innerHTML='<div class="loading-state">Loading BEA, EIA, FRED, Treasury and ECB snapshots…</div>';
  const results=await Promise.allSettled(providers.map(p=>request("/api/v1/economic/"+p.id)));
  $("economicProviders").innerHTML="";
  results.forEach((r,i)=>{
   const p=providers[i];
   const card=renderProvider(p,r.status==="fulfilled"?r.value:null,r.status==="rejected"?(r.reason?.message||"Provider unavailable"):null);
   if(p.id==="us_treasury"&&$("treasuryMonthly"))$("treasuryMonthly").replaceChildren(card);
   else $("economicProviders").appendChild(card);
  });
  const available=results.filter(r=>r.status==="fulfilled"&&["fresh","partial","stale"].includes(r.value?.status)).length;
  const missing=results.filter(r=>r.status==="fulfilled"&&r.value?.status==="not-configured").length;
  $("economicState").textContent=available+" of "+providers.length+" providers returned historical data; "+missing+" require credentials. Missing values remain blank, not zero. A successful provider fetch and a successful Supabase write are reported separately.";
  await rateRequests;
  $("economicRefresh").disabled=false;$("economicRefresh").textContent="Refresh economic providers";
 }
 $("economicRefresh")?.addEventListener("click",load);
 if(API)load();else{$("economicProviders").innerHTML='<div class="empty-state">Cloudflare API gateway is not configured. Add the public Worker URL to the frontend runtime configuration.</div>';$("economicState").textContent="API gateway not configured.";}
})();