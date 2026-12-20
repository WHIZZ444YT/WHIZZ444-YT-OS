(() => {
 const byId=id=>document.getElementById(id);
 const grid=byId("globalWdi");
 if(!grid)return;
 const api=String(window.FINANCE_OS_CONFIG?.apiBase||"").replace(/\/$/,"");
 const country=byId("globalCountry"), year=byId("globalYear");
 const formatter=new Intl.NumberFormat(undefined,{maximumFractionDigits:2});
 let records=[];
 function append(parent,tag,text){
  const element=document.createElement(tag);
  element.textContent=text;
  parent.append(element);
  return element;
 }
 async function load(provider){
  if(!api)throw new Error("Gateway unavailable");
  const response=await fetch(api+"/api/v1/economic/"+provider,{signal:AbortSignal.timeout(12000),cache:"no-store"});
  if(!response.ok)throw new Error("Snapshot unavailable");
  return response.json();
 }
 function render(){
  grid.replaceChildren();
  const rows=records.filter(row=>row.observation_date.slice(0,4)===year.value);
  const metrics=new Map(records.map(row=>[row.series_id.split(":")[0],row.series_name]));
  const selected=[...country.options].filter(option=>option.value!=="all"&&(country.value==="all"||option.value===country.value));
  for(const [id,label] of metrics){
   const card=append(grid,"article","");
   card.className="economic-provider-card";
   append(card,"h3",label);
   for(const option of selected){
    const observation=rows.find(row=>row.series_id===id+":"+option.value);
    const value=Number.isFinite(observation?.value)
      ? formatter.format(observation.value)+" "+observation.unit : "Unavailable";
    append(card,"p",option.textContent+" · "+value);
   }
   append(card,"a","World Bank indicator and source attribution").href="https://data.worldbank.org/indicator/"+encodeURIComponent(id);
  }
 }
 country.addEventListener("change",render);
 year.addEventListener("change",render);
 const status=byId("globalWdiState"), retry=byId("globalWdiRetry"), panel=byId("globalRetryPanel");
 async function loadComparison(){
  const retrying=!panel.hidden;
  retry.disabled=true;
  status.textContent="Checking World Bank observations…";
  try{
   const data=await load("world-bank");
   if(data.status==="reference-only"){
    status.textContent="World Bank indicators are reference-only until reuse approval is configured.";
    panel.hidden=true;
    return;
   }
   if(!["fresh","partial","stale","empty"].includes(data.status))throw new Error("Snapshot unavailable");
   const countries=new Set([...country.options].slice(1).map(option=>option.value));
   records=Array.isArray(data.records)?data.records.filter(row=>
    typeof row?.series_id==="string" && countries.has(row.series_id.split(":")[1]) &&
    typeof row.observation_date==="string" && /^\d{4}-01-01$/.test(row.observation_date)
   ):[];
   const years=[...new Set(records.filter(row=>Number.isFinite(row.value))
    .map(row=>row.observation_date.slice(0,4)))].sort().reverse();
   if(!years.length){
    status.textContent="No World Bank observations available. Use the official source below.";
    panel.hidden=true;
    return;
   }
   year.replaceChildren();
   for(const value of years)append(year,"option",value);
   year.value=years[0];
   render();
   country.disabled=year.disabled=false;
   status.textContent="World Bank WDI · "+data.status+" snapshot · retrieved "+(data.retrievedAt||"unavailable")+". Compare matching years.";
   panel.hidden=true;
   if(retrying)country.focus();
  }catch{
   status.textContent="World Bank snapshot unavailable. Try again or use the official source below.";
   panel.hidden=!api;
  }finally{
   retry.disabled=false;
  }
 }
 retry.addEventListener("click",loadComparison);
 loadComparison();
 load("ecb").then(data=>{
  const row=(data.records||[]).filter(row=>row.series_id.startsWith("EXR:D.USD.EUR.SP00.A:"))
   .sort((a,b)=>b.observation_date.localeCompare(a.observation_date))[0];
  byId("globalEcb").textContent=Number.isFinite(row?.value)
   ?new Intl.NumberFormat(undefined,{maximumFractionDigits:4}).format(row.value)+" USD per EUR · observation "+row.observation_date+" · "+data.status
   :"ECB reference rate unavailable for the latest supplied period.";
 }).catch(()=>{byId("globalEcb").textContent="ECB reference snapshot unavailable. Use the official series link.";});
})();
