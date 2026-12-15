(() => {
 const grid=document.getElementById('newsGrid'),state=document.getElementById('newsState'),btn=document.getElementById('refreshNews');
 if(!grid)return;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const valid=v=>{try{const u=new URL(v);return ['https:','http:'].includes(u.protocol)?u.href:'#'}catch{return '#'}};
 const base=String(window.FINANCE_OS_CONFIG?.apiBase||window.FINANCE_OS_API_BASE||'').replace(/\/$/,'');
 const byId=id=>document.getElementById(id);
 const contract=byId('newsInstrument'), preset=new URLSearchParams(location.search).get('market');
 if(contract && [...contract.options].some(option=>option.value===preset)) contract.value=preset;
 const knownPublishers=new Map();
 const presentation = window.FinanceProviderPresentation;
 const timeLabel = presentation.timestamp;
 let shownKey = null;
 let requestNumber = 0;
 const selectionKey = () => ['newsInstrument','newsTopic','newsPublisher','newsTime'].map(id => byId(id)?.value).join('|');
 function summary(status, count, retrieved) {
  presentation.render(byId('newsSummaryState'), status);
  if (count === undefined) return; // Keep metadata for a retained selection.
  const total = byId('newsSummaryCount'), time = byId('newsSummaryTime');
  if (total) total.textContent = String(count);
  if (time) time.textContent = retrieved ? timeLabel(retrieved) : '—';
 }
 function fillPublishers(items){
  const select=byId('newsPublisher');if(!select)return;
  for(const item of items){const name=item.publisher||item.domain;if(name)knownPublishers.set(name.toLowerCase(),name);}
  const selected=select.value;
  select.innerHTML='<option value="">All publishers in snapshot</option>'+[...knownPublishers.entries()].sort((a,b)=>a[1].localeCompare(b[1])).map(([key,label])=>'<option value="'+esc(key)+'">'+esc(label)+'</option>').join('');
  select.value=selected;
 }
 function render(data,statusSuffix=''){
  const seenUrls = new Set();
  const items = (Array.isArray(data.articles) ? data.articles : []).filter(article => {
   const url = valid(article.canonical_url || article.url);
   if (url === '#') return true;
   if (seenUrls.has(url)) return false;
   seenUrls.add(url);
   return true;
  });
  fillPublishers(items);
  grid.innerHTML=items.length?items.map(a=>{
   const topic=(a.topic_tags||[]).join(' · ')||'Unclassified';
   const contracts=(a.instrument_tags||a.markets||[]).map(x=>x.toUpperCase()).join(', ')||'No contract tag';
   const seen=a.provider_seen_at||a.seendate;
   return '<article class="news-card"><div class="news-meta">'+esc(a.publisher||a.domain||'Publisher unavailable')+' · '+esc(topic)+'</div><h3><a href="'+esc(valid(a.canonical_url||a.url))+'" target="_blank" rel="noopener noreferrer">'+esc(a.title)+'</a></h3><p>Contracts: '+esc(contracts)+' · Keyword relevance: '+esc(a.relevance_score??'not scored')+' (heuristic)</p><p>Publisher time: '+esc(timeLabel(a.published_at))+' · GDELT seen: '+esc(timeLabel(seen))+'</p><p>Fetched: '+esc(timeLabel(a.retrieved_at))+' · Verification: '+esc(a.verification_status||'unverified')+'</p></article>';
  }).join(''):'<p class="muted">No headlines match this filter in the current discovery snapshot. This does not mean there were no market events.</p>';
  const cache=data.cache_age_seconds===null||data.cache_age_seconds===undefined?'unknown':Math.floor(data.cache_age_seconds/60)+' min';
  const stateName = {fresh:'ready', cached:'stale', stale:'stale', partial:'partial'}[data.status] || 'unavailable';
  summary(stateName, items.length, data.retrieved_at || data.lastCheckedAt);
  if (!items.length && stateName === 'unavailable') {
   grid.textContent = 'Headlines are unavailable. Try Refresh snapshot or use the source links below.';
  }
  presentation.render(state, stateName, 'Returned '+items.length+' of '+(data.articleCount??items.length)+' record(s) · '+(data.status||'unknown')+' · fetched '+timeLabel(data.retrieved_at||data.lastCheckedAt)+' · cache age '+cache+(statusSuffix?' · '+statusSuffix:'')+' · sorted by GDELT seen time; publisher publication time is not supplied consistently.');
 }
 function queryParams(force=false){
  const params=new URLSearchParams();
  const instrument=byId('newsInstrument')?.value,topic=byId('newsTopic')?.value||'all',publisher=byId('newsPublisher')?.value,hours=Number(byId('newsTime')?.value||72);
  if(instrument)params.set('instrument',instrument);
  if(topic&&topic!=='all')params.set('topic',topic);
  if(publisher)params.set('publisher',publisher);
  if(hours<72)params.set('since',new Date(Date.now()-hours*3600000).toISOString());
  params.set('limit','100');params.set('sort','provider_seen_desc');
  if(force)params.set('refresh','1');
  return params;
 }
 async function loadSnapshot(force=false){
  if(!base)throw new Error('API gateway is not configured.');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
   const response = await fetch(base+'/api/v1/news?'+queryParams(force), {
    headers: {Accept: 'application/json'}, cache: 'no-store', signal: controller.signal,
   });
   if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw Object.assign(new Error(payload?.error?.message || 'News gateway HTTP '+response.status), {status: response.status});
   }
   return await response.json();
  } catch (error) {
   if (controller.signal.aborted) throw new Error('News gateway request timed out.');
   throw error;
  } finally {
   clearTimeout(timeout);
  }
 }
 async function loadSources(){
  const label=byId('newsSourceStatus');if(!label)return;
  if(!base){label.textContent='GDELT source registry unavailable: API gateway is not configured.';return;}
  try{
   const response=await fetch(base+'/api/v1/news/sources',{headers:{Accept:'application/json'},cache:'no-store'}),payload=await response.json();
   const source=payload.sources?.[0];
   label.textContent=source?`${source.publisher} · ${source.state} · last checked ${timeLabel(source.last_checked)} · rights: ${source.terms_status} · ${source.known_limitations.join(' ')}`:'No configured news collector source.';
  }catch{label.textContent='News source registry could not be reached. The displayed snapshot may be stale.';}
 }
 async function loadAndRender(){
  const key = selectionKey(), number = ++requestNumber;
  if (key !== shownKey) {
   shownKey = null;
   grid.textContent = '';
   summary('loading', '—');
  } else summary('loading');
  presentation.render(state, 'loading', 'Fetching the selected news snapshot.');
  try{
   const snapshot = await loadSnapshot();
   if(number !== requestNumber || key !== selectionKey()) return;
   render(snapshot);
   shownKey = key;
  }catch(error){
   if(number !== requestNumber || key !== selectionKey()) return;
   const failure = presentation.failed(error.status);
   if(shownKey !== key) grid.textContent = 'No saved snapshot is available for this selection.';
   summary(failure);
   presentation.render(state, failure, (shownKey === key ? 'Showing the last successful snapshot. ' : '') + error.message);
  }
 }

 for(const id of ['newsInstrument','newsTopic','newsPublisher','newsTime'])byId(id)?.addEventListener('change',loadAndRender);
 btn?.addEventListener('click', async () => {
  if (btn.disabled) return;
  btn.disabled = true;
  btn.textContent = 'Queuing refresh…';
  const key = selectionKey(), number = ++requestNumber;
  const current = () => number === requestNumber && key === selectionKey();
  summary('loading');
  state.textContent = 'Requesting a controlled GDELT refresh; the saved snapshot remains visible.';
  let retryLabel = 'Refresh snapshot';
  try {
   const snapshot = await loadSnapshot(true);
   if (!current()) return;
   render(snapshot, snapshot.refresh?.status === 'paused'
     ? 'Discovery refresh paused to conserve capacity. Eligible saved headlines remain available.'
     : 'refresh ' + (snapshot.refresh?.status || 'unknown'));
   shownKey = key;
   if (!['queued', 'in-progress'].includes(snapshot.refresh?.status)) {
    loadSources();
    return;
   }
   btn.textContent = 'Refresh queued';
   for (let attempt = 0; attempt < 8; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 5000));
    if (!current()) return;
    try {
     const next = await loadSnapshot();
     if (!current()) return;
     render(next);
     shownKey = key;
     if (next.lastCheckedAt !== snapshot.lastCheckedAt) {
      loadSources();
      return;
     }
    } catch {
     // Preserve the displayed snapshot while the bounded refresh is pending.
    }
   }
   const hasSnapshot = shownKey === selectionKey();
   if (!current()) return;
   summary(hasSnapshot ? 'stale' : 'unavailable');
   presentation.render(state, hasSnapshot ? 'stale' : 'unavailable', hasSnapshot
    ? 'Refresh could not be confirmed. Showing the last successful snapshot.'
    : 'Refresh could not be confirmed. Try again.');
  } catch (error) {
   const hasSnapshot = shownKey === selectionKey();
   if (!current()) return;
   summary(presentation.failed(error.status));
   presentation.render(state, presentation.failed(error.status),
    (hasSnapshot ? 'Showing the last successful snapshot. ' : '') + error.message);
   retryLabel = 'Retry refresh';
  } finally {
   btn.disabled = false;
   btn.textContent = retryLabel;
  }
 });
 if(btn)btn.textContent='Refresh snapshot';
 async function loadOfficial(){
  const label=byId("officialNewsState"),list=byId("officialNewsList");
  if(!label||!list)return;
  try{
   if(!base)throw new Error("Gateway not configured");
   const response=await fetch(base+"/api/v1/news/official",{cache:"no-store",signal:AbortSignal.timeout(10000)});
   if(!response.ok)throw new Error("Official releases unavailable");
   const data=await response.json();
   const rows=[],seen=new Set();
   for(const release of (Array.isArray(data.releases)?data.releases:[]).slice(0,20)){
    let url;
    try{url=new URL(release.url);}catch{continue;}
    if(url.origin!=="https://www.federalreserve.gov"||url.username||url.password||
       !/^\/newsevents\/pressreleases\/monetary[\da-z-]+\.htm$/i.test(url.pathname)||
       typeof release.title!=="string"||!release.title.trim())continue;
    url.search="";
    url.hash="";
    if(seen.has(url.href))continue;
    seen.add(url.href);
    const item=document.createElement("li"),link=document.createElement("a");
    link.href=url.href;link.textContent=release.title;
    item.append(link," · Federal Reserve Board · ");
    const published=typeof release.published_at==="string"?Date.parse(release.published_at):NaN;
    if(Number.isFinite(published)){
     const time=document.createElement("time");
     time.dateTime=new Date(published).toISOString();
     time.textContent="Published "+timeLabel(time.dateTime);
     item.append(time);
    }else item.append("Publication time unavailable");
    rows.push(item);
   }
   list.replaceChildren(...rows);
   label.textContent=rows.length?"Federal Reserve monetary-policy releases · "+data.status+" · retrieved "+timeLabel(data.retrieved_at)
     :"No official feed snapshot available. Open the publisher links below.";
  }catch{label.textContent="Official feed unavailable. Open the publisher links below.";}
 }
 loadAndRender();loadSources();loadOfficial();
})();
