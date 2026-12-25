(async()=>{
 const root=document.getElementById('macroSeries'),state=document.getElementById('macroState'),refresh=document.getElementById('macroRefresh');if(!root)return;
 function monthlyHistory(rows){
  const months=new Map();
  for(const row of rows){
   if(!/^[0-9]{4}$/.test(row?.year)||!/^M(0[1-9]|1[0-2])$/.test(row.period))continue;
   const key=Number(row.year)*12+Number(row.period.slice(1))-1;
   if(!months.has(key))months.set(key,row);
  }
  if(!months.size)return [];
  const newest=Math.max(...months.keys()),oldest=Math.min(...months.keys());
  const result=[];
  for(let key=newest;key>=oldest&&result.length<24;key--){
   const month=key%12;
   result.push({year:Math.floor(key/12),periodName:new Date(Date.UTC(2000,month,1)).toLocaleString('en-US',{month:'short',timeZone:'UTC'}),value:months.get(key)?.value});
  }
  return result;
 }
 const api=(window.FINANCE_OS_CONFIG?.apiBase||'').replace(/\/$/,'');
 async function load(force=false){
  refresh.disabled=true;refresh.textContent='Loading official BLS data…';state.textContent='Querying the BLS public data API through the Cloudflare edge cache.';
  try{
   if(!api)throw new Error('Cloudflare API endpoint is not configured.');
   const r=await fetch(api+'/api/v1/macro'+(force?'?refresh=1':''),{headers:{Accept:'application/json'}});const d=await r.json();if(!r.ok){const detail=d.error||d.lastError||`BLS API gateway returned HTTP ${r.status}`;throw new Error(detail);}if(!Array.isArray(d.series))throw new Error('Provider did not return a series array.');
   root.innerHTML='';
   for(const s of d.series){
    const obs=monthlyHistory(s.observations||[]);
    const max=Math.max(...obs.map(x=>x.value).filter(Number.isFinite));const min=Math.min(...obs.map(x=>x.value).filter(Number.isFinite));
    const last=obs[0];const card=document.createElement('article');card.className='macro-card';
    const title=document.createElement('h3');title.textContent=s.label;card.appendChild(title);
    const latest=document.createElement('div');latest.className='macro-latest';latest.textContent=Number.isFinite(last?.value)?`${last.value.toLocaleString(undefined,{maximumFractionDigits:3})} ${s.unit}`:'Value unavailable';card.appendChild(latest);
    const period=document.createElement('div');period.className='macro-period';period.textContent=last?`${last.periodName} ${last.year}`:'Data period unavailable';card.appendChild(period);
    if(s.adjustment){const basis=document.createElement('p');basis.textContent=s.adjustment;card.appendChild(basis);}
    if(s.priceIndex){
     const change=lag=>{
      const prior=obs[lag];
      if(!Number.isFinite(last?.value)||!Number.isFinite(prior?.value)||prior.value===0)return 'unavailable';
      return ((last.value/prior.value-1)*100).toFixed(2)+'%';
     };
     const changes=document.createElement('p');changes.textContent='MoM '+change(1)+' · YoY '+change(12);card.appendChild(changes);
    }
    const bars=document.createElement('div');bars.className='macro-bars';
    if(obs.length){
     const details=document.createElement('details');
     const summary=document.createElement('summary');
     summary.textContent='Monthly history · '+obs.length+' months';
     const list=document.createElement('ul');
     bars.setAttribute('aria-hidden','true');
     for(const row of obs){
      const valid=Number.isFinite(row.value);
      const item=document.createElement('li');
      item.textContent=row.periodName+' '+row.year+' · '+(valid?row.value.toLocaleString(undefined,{maximumFractionDigits:3})+' '+s.unit:'Unavailable');
      list.append(item);
      const bar=document.createElement('span');
      bar.title=item.textContent;
      const range=max-min;
      bar.style.height=!valid?'0%':range?((row.value-min)/range*85+15)+'%':'50%';
      bars.prepend(bar);
     }
     details.append(summary,list);
     if(Number.isFinite(max))card.append(bars);
     card.append(details);
    }
    const note=document.createElement('p');note.textContent=s.marketContext||'';card.appendChild(note);
    root.appendChild(card);
   }
   const time=Number.isFinite(Date.parse(d.retrievedAt))?new Date(d.retrievedAt).toLocaleString(undefined,{timeZoneName:'short'}):'not available';state.textContent=`${d.provider} · ${d.status||'unknown'} · retrieved ${time}. Historical observations, not real-time market quotes.${d.lastError?' '+d.lastError:''}`;
  }catch(e){root.innerHTML='<p class="muted">Official BLS historical series are currently unavailable. Use the linked official provider below.</p>';state.textContent=e.message;}
  finally{refresh.disabled=false;refresh.textContent='Load / update BLS snapshot';}
 }
 refresh?.addEventListener('click',()=>load(true));await load();
})();
