import { legacyClass, readTradeReview, tradeClasses, tradeClass, tradeInstrument, tradeOutcome, utcReviewWindow } from './trade-journal-model.mjs';
import { journalOptions, journalReview, tradeMoney } from './trade-journal-view.mjs';
import { attachTradeDraft } from './trade-journal-drafts.mjs';
import { personalWorkspace } from './account-home.mjs';
import { cycleDialogFocus } from './dialog-focus.mjs';

(() => {
"use strict";
const cfg=window.FINANCE_OS_CONFIG||{},root=document.getElementById("accountApp");
if(!root)return;
const initialSignIn=root.querySelector(".account-auth-shell");
const signInTemplate=initialSignIn?.cloneNode(true);
const BASE=String(cfg.supabaseUrl||"").replace(/\/$/,""),KEY=cfg.supabaseAnonKey||"",SESSION_KEY="finance-os-supabase-session-v1";
const S={session:null,user:null,profile:{},profileExists:false,prefs:{},prefsExists:false,trades:[],lists:[],items:[],notes:[],alerts:[],events:[],tab:"overview",editTrade:null,editItem:null,editNote:null};
const journal = { filters: {}, period: "", page: 1, calendarOpen: false, calendarMonth: "" };
let currentTradeDraft, accountHome;
const $=id=>document.getElementById(id);
const ICON_SPRITE='/assets/vendor/lucide-0.468.0.svg';
const icon=(name,size=18)=>`<svg class='os-icon' width='${size}' height='${size}' aria-hidden='true' focusable='false'><use href='${ICON_SPRITE}#${name}'></use></svg>`;
const H=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const N=v=>{if(v===""||v===null||v===undefined)return null;const n=Number(v);return Number.isFinite(n)?n:null;};
const MONEY=v=>v===null||v===undefined||!Number.isFinite(Number(v))?"—":new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:2}).format(Number(v));
const DATE=v=>{if(!v)return"—";const d=new Date(v);return Number.isNaN(d.getTime())?"—":d.toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"});};
const LOCALTIME=(v,zone)=>{if(!v)return"";const d=new Date(v);if(Number.isNaN(d.getTime()))return"";const p=Object.fromEntries(new Intl.DateTimeFormat("en-US",{timeZone:zone||Intl.DateTimeFormat().resolvedOptions().timeZone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(d).filter(x=>x.type!=="literal").map(x=>[x.type,x.value]));return p.year+"-"+p.month+"-"+p.day+"T"+p.hour+":"+p.minute;};
const URLSAFE=v=>{try{const u=new URL(v);return ["https:","http:"].includes(u.protocol)?u.href:"";}catch{return"";}};
function status(message,bad){const e=$("accountMessage");if(e){e.textContent=message;e.className="account-message"+(bad?" error":"");}}
function sync(message,bad){const e=$("syncStatus");if(e){e.textContent=message;e.className="workspace-sync-banner"+(bad?" error":"");}}
function readSession(){try{return JSON.parse(localStorage.getItem(SESSION_KEY)||sessionStorage.getItem(SESSION_KEY)||"null");}catch{return null;}}
function saveSession(x){const announce=()=>window.dispatchEvent(new Event("learning-session-change"));if(!x){try{localStorage.removeItem(SESSION_KEY);sessionStorage.removeItem(SESSION_KEY);}catch{}S.session=null;announce();return;}const y={...x};if(!y.expires_at&&Number(y.expires_in))y.expires_at=Math.floor(Date.now()/1000)+Number(y.expires_in);try{localStorage.setItem(SESSION_KEY,JSON.stringify(y));sessionStorage.setItem(SESSION_KEY,JSON.stringify(y));}catch{}S.session=y;announce();}
function headers(s,extra){return Object.assign({apikey:KEY},s&&s.access_token?{Authorization:"Bearer "+s.access_token}:{},extra||{});}
function versionFilter(row){return row?.updated_at?"&updated_at=eq."+encodeURIComponent(row.updated_at):"&updated_at=is.null";}
function requireUpdatedRow(rows,label){if(!Array.isArray(rows)||!rows[0])throw new Error(label+" changed in another session. Sync and review the latest record before saving.");return rows[0];}
async function updateAlert(a,body){const rows=await api("/rest/v1/alert_rules?id=eq."+encodeURIComponent(a.id)+versionFilter(a),{method:"PATCH",headers:{Prefer:"return=representation"},body});return requireUpdatedRow(rows,"Alert rule");}
let refreshPromise=null;
async function refresh(force){if(refreshPromise)return refreshPromise;const s=S.session||readSession();if(!s||!s.refresh_token)throw new Error("Your session expired. Sign in again.");if(!force&&s.expires_at&&Number(s.expires_at)>Date.now()/1000+90)return s;refreshPromise=(async()=>{const r=await fetch(BASE+"/auth/v1/token?grant_type=refresh_token",{method:"POST",headers:headers(null,{"Content-Type":"application/json"}),body:JSON.stringify({refresh_token:s.refresh_token})});const d=await r.json().catch(()=>({}));if(!r.ok){saveSession(null);throw new Error(d.msg||d.message||d.error_description||"Session refresh failed.");}saveSession(d);return S.session;})();try{return await refreshPromise;}finally{refreshPromise=null;}}
async function api(path,opt){opt=opt||{};const method=String(opt.method||"GET").toUpperCase(),auth=opt.auth!==false;let s=auth?(S.session||readSession()):null;if(auth&&s&&s.refresh_token&&s.expires_at&&Number(s.expires_at)<Date.now()/1000+90)s=await refresh(false);const send=async session=>{const r=await fetch(BASE+path,{method,cache:opt.cache||"no-store",headers:headers(session,Object.assign({},opt.body!==undefined?{"Content-Type":"application/json"}:{},opt.headers||{})),...(opt.body!==undefined?{body:typeof opt.body==="string"?opt.body:JSON.stringify(opt.body)}:{})});const raw=await r.text();let d=null;try{d=raw?JSON.parse(raw):null;}catch{d=raw;}if(!r.ok){const e=new Error(String(d&&typeof d==="object"?(d.message||d.msg||d.error_description||d.error||d.details):d||"HTTP "+r.status).slice(0,500));e.status=r.status;throw e;}return d;};try{return await send(s);}catch(e){if(auth&&e.status===401&&s&&s.refresh_token){return send(await refresh(true));}throw e;}}
function query(table,params){const p=new URLSearchParams(params||{});return "/rest/v1/"+table+"?"+p.toString();}
async function authenticatedFetch(url,opt){opt=opt||{};let s=S.session||readSession();if(s?.refresh_token&&s.expires_at&&Number(s.expires_at)<Date.now()/1000+90)s=await refresh(false);const send=session=>fetch(url,{...opt,cache:opt.cache||"no-store",headers:headers(session,opt.headers||{})});let r=await send(s);if(r.status===401&&s?.refresh_token)r=await send(await refresh(true));if(!r.ok){const d=await r.clone().json().catch(async()=>({message:await r.clone().text().catch(()=>"")}));throw new Error(String(d.message||d.msg||d.error_description||d.error||"Storage request failed (HTTP "+r.status+").").slice(0,500));}return r;}
async function userCheck(){const u=await api("/auth/v1/user");if(!u||!u.id)throw new Error("Could not verify Supabase user.");S.user=u;}
function loginView(){
accountHome?.dispose();
accountHome=null;
currentTradeDraft=null;
Object.assign(journal,{filters:{},period:"",page:1,calendarOpen:false,calendarMonth:""});
Object.assign(S,{trades:[],lists:[],items:[],notes:[],alerts:[],events:[],profile:{},prefs:{},editTrade:null,editItem:null,editNote:null,tab:"overview"});
if(!signInTemplate){root.textContent="Sign-in controls unavailable. Reload the Account page to retry.";return;}
if(root.firstElementChild!==initialSignIn||initialSignIn.dataset.ready==="true")root.replaceChildren(signInTemplate.cloneNode(true));
const signIn=root.firstElementChild;
signIn.dataset.ready="true";
signIn.querySelectorAll("[inert]").forEach(control=>{control.inert=false;});
let mode="signin";const apply=m=>{mode=m;root.querySelectorAll("[data-mode]").forEach(b=>b.classList.toggle("active",b.dataset.mode===m));$("authPasswordWrap").hidden=m==="reset";$("authPassword").required=m!=="reset";$("authPassword").value="";$("authSubmitLabel").textContent=m==="signup"?"Create account":m==="reset"?"Send reset email":"Sign in securely";$("authSubmit").querySelector("use").setAttribute("href",ICON_SPRITE+"#"+(m==="signup"?"user-plus":m==="reset"?"key-round":"log-in"));};root.querySelectorAll("[data-mode]").forEach(b=>b.addEventListener("click",()=>apply(b.dataset.mode)));
$("authForm").addEventListener("submit",async e=>{e.preventDefault();const email=$("authEmail").value.trim(),password=$("authPassword").value,b=$("authSubmit");b.disabled=true;try{if(mode==="reset"){await api("/auth/v1/recover",{method:"POST",auth:false,body:{email,redirect_to:location.origin+"/account/"}});status("Password reset email requested. Check your inbox.");return;}if(mode==="signup"){const d=await api("/auth/v1/signup",{method:"POST",auth:false,body:{email,password}});if(!d.access_token){status("Account created. Verify your email, then sign in.");return;}saveSession(d);}else saveSession(await api("/auth/v1/token?grant_type=password",{method:"POST",auth:false,body:{email,password}}));await openWorkspace();}catch(err){status(err.message,true);}finally{b.disabled=false;}});apply("signin");
}
function shell(){
const principal=S.user;
accountHome?.dispose();
accountHome=personalWorkspace({owner:principal.id,token:()=>S.session?.access_token,active:()=>S.user===principal,icon});
root.innerHTML="<section class='account-workspace'><div class='workspace-topbar'><div><span class='account-kicker'>PRIVATE CLOUD WORKSPACE</span><h2>Trading workspace</h2><p id='identity'>Connecting…</p></div><div class='workspace-top-actions'><button id='syncNow' class='account-secondary-button'>"+icon("cloud-upload")+" Sync now</button><button id='exportBackup' class='account-secondary-button'>Export backup</button><button id='logout' class='account-secondary-button danger'>Sign out</button></div></div><div id='syncStatus' role='status' aria-live='polite' class='workspace-sync-banner'>Loading private workspace…</div><nav class='workspace-tabs'><button data-tab='overview' class='active'>"+icon("layout-dashboard")+" Overview</button><button data-tab='journal'>"+icon("book-open-check")+" Trade journal</button><button data-tab='watchlists'>"+icon("list-checks")+" Watchlists</button><button data-tab='research'>"+icon("notebook")+" Research notes</button><button data-tab='alerts'>"+icon("bell")+" Alerts</button><button data-tab='account'>"+icon("settings")+" Account &amp; sync</button></nav><section id='tab-overview' class='workspace-tab-panel'></section><section id='tab-journal' class='workspace-tab-panel' hidden></section><section id='tab-watchlists' class='workspace-tab-panel' hidden></section><section id='tab-research' class='workspace-tab-panel' hidden></section><section id='tab-alerts' class='workspace-tab-panel' hidden></section><section id='tab-account' class='workspace-tab-panel' hidden></section><p id='accountMessage' role='status' aria-live='polite' class='account-message' aria-live='polite'></p></section>";
root.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>navigateWorkspaceTab(b.dataset.tab)));$("syncNow").addEventListener("click",async()=>{
const button=$("syncNow");
if(button.disabled)return;
if(root.querySelector("form[data-unsaved]")){sync("Save or cancel your edits before syncing.",true);return;}
button.disabled=true;
try{await loadAll();}catch(e){sync(e.message,true);}finally{button.disabled=false;}
});$("exportBackup").addEventListener("click",backup);$("logout").addEventListener("click",logout);
}
function tab(name){if(S.tab==="journal"&&name!=="journal")void currentTradeDraft?.flush();S.tab=name;root.querySelectorAll("[data-tab]").forEach(b=>{
const selected=b.dataset.tab===name;
b.classList.toggle("active",selected);
if(selected)b.setAttribute("aria-current","true");else b.removeAttribute("aria-current");
});root.querySelectorAll(".workspace-tab-panel").forEach(p=>p.hidden=p.id!=="tab-"+name);}
function pushAccountFragment(fragment) {
  if (location.hash === fragment) return;
  const destination = new URL(location.href);
  destination.hash = fragment;
  history.pushState(null, "", destination);
}
function navigateWorkspaceTab(name) {
  if (S.tab === name) return;
  let fragment = name === "overview" ? "" : "#" + name;
  if (name === "journal" && S.editTrade) fragment += "/trade/" + encodeURIComponent(S.editTrade);
  if (name === "research" && S.editNote) fragment += "/note/" + encodeURIComponent(S.editNote);
  pushAccountFragment(fragment);
  tab(name);
}
function journalLocation(id) {
  pushAccountFragment(id ? "#journal/trade/" + encodeURIComponent(id) : "#journal");
}
function restoreJournalLocation() {
  const match = /^#journal(?:\/trade\/([a-f0-9-]{36}))?$/i.exec(location.hash);
  if (!S.user) return;
  void currentTradeDraft?.flush();
  if (!match) {
    if (!location.hash && S.tab === "journal") tab("overview");
    return;
  }
  S.editTrade = S.trades.some(row => row.id === match[1]) ? match[1] : null;
  renderTradeDetail();
  tab("journal");
}
function restoreAccountLocation() {
  if(!S.user)return;
  const fragment=location.hash;
  if(fragment==="#journal/new"){
    void currentTradeDraft?.flush();
    S.editTrade=null;
    renderTradeDetail();
    tab("journal");
    $("tradeDetailHeading")?.focus();
    return;
  }
  if(fragment.startsWith("#journal")){
    restoreJournalLocation();
    return;
  }
  if(fragment==="#watchlists"||fragment==="#watchlists/bookmarks"){
    tab("watchlists");
    if(fragment.endsWith("/bookmarks")){
      const heading=accountHome?.watchlists.querySelector("h3");
      if(heading){heading.tabIndex=-1;heading.focus();}
    }
    return;
  }
  if(fragment==="#account"){tab("account");return;}
  if(fragment==="#alerts"){tab("alerts");return;}
  const note=/^#research(?:\/note\/([a-f0-9-]{36}))?$/i.exec(fragment);
  if(note){
    S.editNote=S.notes.some(row=>row.id===note[1])?note[1]:null;
    renderNotes();
    tab("research");
    return;
  }
  if(!fragment)tab("overview");
}
async function loadAll(){
const owner=S.user?.id;
if(!owner)return;
sync("Syncing journal, watchlists, notes, alert rules and preferences…");
const req=[
 api(query("journal_trades",{select:"*",order:"opened_at.desc.nullslast",limit:"1000"})),
api(query("watchlists",{select:"id,name,created_at,updated_at",order:"created_at.desc",limit:"300"})),
 api(query("watchlist_items",{select:"*",order:"sort_order.asc",limit:"2000"})),
 api(query("research_notes",{select:"*",order:"created_at.desc",limit:"1000"})),
 api(query("alert_rules",{select:"*",order:"created_at.desc",limit:"500"})),
 api(query("alert_events",{select:"*",order:"triggered_at.desc",limit:"500"})),
 api(query("profiles",{select:"id,display_name,timezone,updated_at",id:"eq."+S.user.id,limit:"1"})),
api(query("user_preferences",{select:"user_id,theme,preferences,updated_at",user_id:"eq."+S.user.id,limit:"1"}))
];
const r=await Promise.all(req);if(!owner||S.user?.id!==owner)return;[S.trades,S.lists,S.items,S.notes,S.alerts,S.events]=r.slice(0,6);S.profileExists=Boolean(r[6][0]);S.prefsExists=Boolean(r[7][0]);S.profile=r[6][0]||{id:S.user.id,display_name:"",timezone:"Asia/Kolkata"};S.prefs=r[7][0]||{theme:"system",preferences:{}};render();sync("Recent workspace rows refreshed · full history is available in Export backup · "+new Date().toLocaleString()+".");}
function metric(label,value,sub){return "<article class='workspace-metric'><span>"+H(label)+"</span><strong>"+H(value)+"</strong><small>"+H(sub||"")+"</small></article>";}
function analytics(){
const cohort=S.trades.some(t=>tradeClass(t)==="actual"&&(readTradeReview(t)?.currency||"USD")==="USD")?"actual":legacyClass;
const cohortRows=S.trades.filter(t=>tradeClass(t)===cohort&&(readTradeReview(t)?.currency||"USD")==="USD");
const closed=cohortRows.filter(t=>t.closed_at&&N(t.net_pnl)!==null),wins=closed.filter(t=>Number(t.net_pnl)>0),losses=closed.filter(t=>Number(t.net_pnl)<0),net=closed.reduce((a,t)=>a+Number(t.net_pnl),0),gw=wins.reduce((a,t)=>a+Number(t.net_pnl),0),gl=Math.abs(losses.reduce((a,t)=>a+Number(t.net_pnl),0)),rs=closed.map(t=>N(t.r_multiple)).filter(x=>x!==null),days={};
closed.forEach(t=>{
  const close=new Date(t.closed_at);
  if(!Number.isFinite(close.getTime()))return;
  const utcDay=close.toISOString().slice(0,10);
  days[utcDay]=(days[utcDay]||0)+Number(t.net_pnl);
});
return {cohort,open:cohortRows.filter(t=>!t.closed_at).length,closed,wins,losses,net,win:wins.length/Math.max(1,closed.length)*100,pf:gl?gw/gl:null,rCount:rs.length,avgR:rs.length?rs.reduce((a,v)=>a+v,0)/rs.length:null,days:Object.entries(days).sort((a,b)=>a[0].localeCompare(b[0]))};
}
function chart(days){
const rows = days.slice(-90);
const c=$("accountPnlChart");if(!c)return;const w=Math.max(320,c.clientWidth||600),h=190,d=Math.max(1,devicePixelRatio||1);c.width=w*d;c.height=h*d;const x=c.getContext("2d");x.scale(d,d);x.clearRect(0,0,w,h);x.font="10px system-ui";x.fillStyle="#718697";x.strokeStyle="#e7edf1";const p={l:55,r:12,t:10,b:26},pw=w-p.l-p.r,ph=h-p.t-p.b;if(!rows.length){x.fillText("No closed-trade P&L history yet",p.l,36);return;}const a=rows.map(r=>r[1]);let min=Math.min(0,...a),max=Math.max(0,...a);if(max===min){max+=1;min-=1;}for(let i=0;i<=4;i++){const y=p.t+ph*i/4;x.beginPath();x.moveTo(p.l,y);x.lineTo(w-p.r,y);x.stroke();x.fillText((max-(max-min)*i/4).toFixed(0),4,y+3);}const z=p.t+max/(max-min)*ph;x.strokeStyle="#aebbc4";x.beginPath();x.moveTo(p.l,z);x.lineTo(w-p.r,z);x.stroke();rows.forEach((r,i,ar)=>{const bw=Math.max(3,Math.min(24,pw/ar.length*.55)),xx=p.l+(i+.5)*pw/ar.length,yy=p.t+(max-r[1])/(max-min)*ph;x.fillStyle=r[1]>=0?"#278c70":"#c36e59";x.fillRect(xx-bw/2,Math.min(z,yy),bw,Math.max(1,Math.abs(z-yy)));});x.fillStyle="#718697";x.fillText(rows[0][0],p.l,h-6);x.fillText(rows[rows.length-1][0],w-p.r-65,h-6);
}
function renderOverview(){
const m=analytics(),open=m.open,pf=m.pf===null?(m.closed.length&&m.net>0?"No losing trades":"—"):m.pf.toFixed(2)+"×";
$("tab-overview").innerHTML="<div class='workspace-section-heading'><div><h3>Performance overview</h3><p>Shows "+H(m.cohort)+" USD records among the latest 1,000 trades. Open the Trade Journal for other classifications and currencies. Outcomes are manually recorded.</p></div><button class='text-link-button' data-jump='journal'>Open journal →</button></div><div class='workspace-metrics'>"+
metric("Closed trades",m.closed.length,"Loaded rows · open records: "+open)+metric("Net realised P&L",MONEY(m.net),"USD · fees included when entered")+metric("Win rate",m.closed.length?m.win.toFixed(1)+"%":"—","Positive net-P&L trades / closed trades")+metric("Net profit factor",pf,"Winning P&L / absolute losing P&L")+metric("Average R",m.avgR===null?"—":m.avgR.toFixed(2)+"R",m.rCount+" trades with recorded R")+metric("Watchlists",S.lists.length,"Loaded · "+S.items.length+" saved instruments")+metric("Research notes",S.notes.length,"Loaded private cloud notes")+metric("Enabled alerts",S.alerts.filter(a=>a.enabled).length,"Loaded manual-check rules")+
"</div><div class='workspace-two-column'><article class='workspace-card'><div class='section-headline'><h3>Daily realised P&amp;L (UTC)</h3><span>USD</span></div><p class='small-muted'>Shows up to 90 UTC days with recorded realised P&L. Recent trade timestamps use your device timezone.</p><canvas id='accountPnlChart' class='account-chart' height='190' role='img' aria-label='Daily realised P and L grouped by UTC date'></canvas></article><article class='workspace-card'><div class='section-headline'><h3>Recent closed trades</h3><button class='text-link-button' data-jump='journal'>View journal →</button></div>"+(m.closed.length?"<div class='compact-rows'>"+m.closed.slice(0,6).map(t=>"<div class='compact-row'><div><b>"+H(t.market_id)+"</b><small>"+H(t.side)+" · "+H(t.setup_name||"Unspecified")+" · "+H(DATE(t.closed_at))+"</small></div><strong class='"+(Number(t.net_pnl)>=0?"positive":"negative")+"'>"+H(MONEY(t.net_pnl))+"</strong></div>").join("")+"</div>":"<div class='empty-cloud'>No closed trades yet. Add your first trade in the Trade Journal.</div>")+"</article></div>";
if(accountHome)$("tab-overview").prepend(accountHome.overview);
root.querySelectorAll("[data-jump]").forEach(b=>b.addEventListener("click",()=>navigateWorkspaceTab(b.dataset.jump)));chart(m.days);
}
function renderTrades(){
  const panel = $("tab-journal");
  panel.innerHTML = "<div class='workspace-section-heading'><div><h3>Cloud trade journal</h3><p>Review private account trades and manually recorded outcomes.</p></div></div>" +
    journalOptions(S.trades, H) + "<div class='journal-workspace'><div id='journalLedger'></div><div id='journalDetail'></div></div><div id='journalReview'></div>";
  root.querySelectorAll("[data-journal-filter]").forEach(input => {
    input.value = journal.filters[input.dataset.journalFilter] || "";
    input.addEventListener("change", () => {
      journal.filters[input.dataset.journalFilter] = input.value;
      if (input.type === "date") journal.period = $("journalPeriod").value = "";
      journal.page = 1;
      renderJournalResults();
    });
  });
  $("journalPeriod").value = journal.period;
  $("journalPeriod").addEventListener("change", event => {
    journal.period = event.target.value;
    setJournalDates(journal.period ? utcReviewWindow(journal.period) : {from:"",to:""});
  });
  renderJournalResults();
  renderTradeDetail();
}
function setJournalDates(dates) {
  Object.assign(journal.filters, dates);
  for (const [key, date] of Object.entries(dates)) root.querySelector('[data-journal-filter="'+key+'"]').value = date;
  journal.page = 1;
  renderJournalResults();
}
function renderJournalResults() {
  const view = journalReview(S.trades, journal.filters, journal.page, journal.calendarMonth, {H, DATE, icon, metric});
  $("journalLedger").innerHTML = view.ledger;
  $("journalReview").innerHTML = view.calendar + view.summary;
  const calendar = $("journalReview").querySelector("details");
  calendar.open = journal.calendarOpen;
  calendar.addEventListener("toggle", () => { if (calendar.isConnected) journal.calendarOpen = calendar.open; });
  $("journalCalendarMonth")?.addEventListener("change", event => {
    journal.calendarMonth = event.target.value;
    renderJournalResults();
    $("journalCalendarMonth")?.focus();
  });
  $("journalResultsStatus").textContent = view.count + (view.count === 1 ? " matching trade." : " matching trades.");
  $("journalLedger").querySelectorAll("[data-edit-trade]").forEach(button => button.addEventListener("click", () => {
    if ($("tradeForm")?.dataset.saving) return;
    if ($("tradeForm")?.dataset.unsaved) {
      $("tradeFormError").textContent = "Save or discard your current edits before opening another trade.";
      $("tradeDetailHeading").focus();
      return;
    }
    S.editTrade = button.dataset.editTrade;
    journalLocation(S.editTrade);
    renderTradeDetail();
    $("tradeDetailHeading").focus();
  }));
  $("journalLedger").querySelectorAll("[data-delete-trade]").forEach(button => button.addEventListener("click", () => deleteTrade(button.dataset.deleteTrade)));
  $("journalLedger").querySelectorAll("[data-journal-page]").forEach(button => button.addEventListener("click", () => {
    journal.page = Number(button.dataset.journalPage);
    renderJournalResults();
    $("journalLedger").querySelector("[role=region]")?.focus();
  }));
  calendar.querySelectorAll("[data-journal-day]").forEach(button => button.addEventListener("click", () => {
    journal.period = $("journalPeriod").value = "";
    setJournalDates({from:button.dataset.journalDay,to:button.dataset.journalDay});
    $("journalLedger").querySelector("[role=region]")?.focus();
  }));
}
function renderTradeDetail() {
const detail = $("journalDetail");
if (!detail) return;
const t = S.trades.find(x => x.id === S.editTrade) || {}, review = readTradeReview(t);
const displayFees = review ? review.fees : t.legacy_id && Number(t.fees) === 0 && t.gross_pnl == null && t.net_pnl == null ? null : t.fees;
const val = (key, fallback) => review ? review[key] : fallback;
const classification = t.id ? tradeClass(t) : "actual";
const result = tradeOutcome(t), currency = review?.currency || "USD";
const contractMonth = field("Contract month (YYYY-MM)", "tradeMonth", "month", review?.contractMonth, "", null);
const reviewFields = contractMonth +
  selectField("Trade classification","tradeClassification",[legacyClass,...tradeClasses],classification) +
  field("Currency (three-letter code)","tradeCurrency","text",currency,"USD",3) +
  selectField("Slippage treatment","tradeSlippageMode",["unknown","in-fills","modeled"],review?.slippageMode || "in-fills") +
  field("Total modeled slippage","tradeSlippage","number",review?.slippage,"Zero only when known",null) +
  field("Invalidation","tradeInvalidation","text",review?.invalidation,"",500) +
  field("Emotional observations","tradeEmotion","text",review?.emotion,"",1000) +
  field("Mistake","tradeMistake","text",review?.mistake,"",240) +
  field("Related lesson slug","tradeLesson","text",review?.lesson,"e.g. liquidity",100) +
  field("Related playbook ID","tradePlaybook","text",review?.playbook,"e.g. p01",3) +
  field("Optional practice reference","tradePractice","text",review?.practice,"Case or practice attempt ID",120) +
  "<p id='tradeOutcome' class='form-wide small-muted' role='status'></p><p id='tradeRelated' class='form-wide small-muted'></p>"+
  "<p data-trade-draft class='form-wide small-muted' role='status'></p>";
const attachments = "<label class='form-wide'>Setup screenshots (PNG, JPEG or WebP; max 5 MB each)<input id='tradeAttachments' type='file' accept='image/png,image/jpeg,image/webp' multiple></label>" +
  (Array.isArray(t.evidence?.attachments) ? t.evidence.attachments.filter(f=>typeof f?.path==="string").map(f =>
    "<div class='compact-row form-wide'><span>"+H(f.name||"Chart attachment")+"</span><span><button type='button' class='mini-action' data-download-attachment='"+H(f.path)+"' data-filename='"+H(f.name||"chart")+"'>Download</button> <button type='button' class='mini-action danger' data-remove-attachment='"+H(f.path)+"'>Remove</button></span></div>"
  ).join("") : "");
const contextFields=[field("Model ID","tradeModelId","text",t.model_id,"",120),field("Model version","tradeModelVersion","text",t.model_version,"",80),field("Session","tradeSession","text",t.session_name,"",80),field("Higher-timeframe bias","tradeHtf","text",t.higher_timeframe_bias,"",120),field("Liquidity target","tradeLiquidity","text",t.liquidity_target,"",160),field("Planned risk","tradePlannedRisk","number",val("plannedRisk",t.planned_risk_usd),"",null),selectField("Rule adherence","tradeAdherence",["unknown","followed","not-followed"],t.rule_adherence===true?"followed":t.rule_adherence===false?"not-followed":"unknown"),field("Tick size","tradeTickSize","number",t.tick_size,"",null),field("Tick value per contract","tradeTickValue","number",val("tickValue",t.tick_value_usd),"",null),field("Entry reason","tradeEntryReason","text",t.entry_reason,"",240),field("Exit reason","tradeExitReason","text",t.exit_reason,"",240),field("News / event context","tradeNews","text",t.news_context,"",1000),field("Pre-trade plan","tradePlan","text",t.pre_trade_plan,"",3000),field("Post-trade review","tradeReview","text",t.post_trade_review,"",3000)].join("");

detail.innerHTML = "<article class='workspace-card os-component-card'><div class='section-headline'><h3 id='tradeDetailHeading' tabindex='-1'>"+(S.editTrade?"Edit trade":"Record a trade")+"</h3>"+(S.editTrade?"<button id='cancelTrade' class='text-link-button' type='button'>Back to trade ledger</button>":"")+"</div><form id='tradeForm' class='account-form-grid os-component-form'><p id='tradeFormError' class='form-wide os-component-form-error' role='status'></p>"+
field("Futures family","tradeFamily","text",t.instrument_family,"e.g. Equity index, metals, energy",80)+
field("Instrument symbol","tradeInstrument","text",tradeInstrument(t),"e.g. MNQ",24)+
field("Exact exchange contract","tradeMarket","text",t.exchange_contract||t.market_id,"Exchange symbol, e.g. MNQZ6",80)+
field("Contract expiry date","tradeExpiry","date",t.expiry_date,"",null)+
selectField("Side","tradeSide",["long","short"],t.side||"long")+
selectField("Contract size","tradeSizeClass",["standard","micro","other"],t.contract_size_class||"standard")+
field("Setup / model","tradeSetup","text",t.setup_name,"ICT 2022 / Liquidity sweep",120)+
field("Quantity / contracts","tradeQty","number",t.quantity??1,"",null)+
field("Entry price","tradeEntry","number",t.entry_price,"",null)+
field("Stop price","tradeStop","number",t.stop_price,"",null)+
field("Target price","tradeTarget","number",t.target_price,"",null)+
field("Exit price","tradeExit","number",t.exit_price,"",null)+
field("Legacy gross P&L USD","tradeGross","number",t.gross_pnl,"",null)+
field("Fees (trade currency)","tradeFees","number",displayFees,"Enter 0 only when verified; blank means unknown",null)+
field("Legacy net P&L USD","tradeNet","number",t.net_pnl,"Leave blank unless gross and fees are known",null)+
field("Legacy R multiple","tradeR","number",t.r_multiple,"",null)+
field("Trade timezone","tradeTimezone","text",t.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone,"IANA timezone used for entered timestamps",80)+
field("Opened at","tradeOpened","datetime-local",LOCALTIME(t.opened_at,t.timezone),"",null)+
field("Closed at","tradeClosed","datetime-local",LOCALTIME(t.closed_at,t.timezone),"",null)+
"<label class='form-wide'>Notes<textarea id='tradeNotes' rows='3' maxlength='5000'>"+H(t.notes||"")+"</textarea></label>"+contextFields+reviewFields+attachments+"<div class='form-wide form-actions'><button class='account-primary-button' type='submit'>"+(S.editTrade?"Save changes":"Save cloud trade")+"</button><span class='small-muted'>Leave exit and close time empty for an open trade.</span></div></form></article>";
$("tradeForm").querySelector(".form-actions").insertAdjacentHTML("beforebegin",field("Source backtest run ID","tradeBacktestId","text",t.source_backtest_id,"Optional UUID",36));
const form = $("tradeForm");
const refreshOutcome = () => {
  const explicit = $("tradeClassification").value !== legacyClass;
  for (const id of ["tradeGross", "tradeNet", "tradeR"]) $(id).readOnly = explicit;
  const values = { side:$("tradeSide").value, quantity:$("tradeQty").value, entry_price:$("tradeEntry").value,
    exit_price:$("tradeExit").value, tick_size:$("tradeTickSize").value,
    closed_at:$("tradeClosed").value, evidence:{journalReview:tradeReviewInput()} };
  const current = explicit ? tradeOutcome(values) : result;
  $("tradeOutcome").textContent = "Realized P&L: "+tradeMoney(current.net,$("tradeCurrency").value.toUpperCase())+
    " · Realized R: "+(current.r === null ? "Unavailable" : current.r.toFixed(2)+"R");
};
form.addEventListener("input", () => { clearTradeError(); refreshOutcome(); });
form.addEventListener("submit", saveTrade);
refreshOutcome();
const owner = S.user?.id;
currentTradeDraft = owner ? attachTradeDraft(form,{row:t,owner,active:()=>S.user?.id===owner,onRestore:refreshOutcome}) : null;
showTradeLinks(review, form, S.user?.id);
$("cancelTrade")?.addEventListener("click", async () => {
  if(form.dataset.saving==="true")return;
  if (form.dataset.unsaved && !confirm("Discard your unsaved trade changes?")) return;
  await currentTradeDraft?.clear();
  if(!form.isConnected || S.user?.id!==owner)return;
  const previous = S.editTrade;
  S.editTrade = null;
  journalLocation(null);
  renderTradeDetail();
  const opener = [...$("journalLedger").querySelectorAll("[data-edit-trade]")].find(button => button.dataset.editTrade === previous);
  (opener || $("tradeDetailHeading")).focus();
});
detail.querySelectorAll("[data-download-attachment]").forEach(b=>b.addEventListener("click",()=>downloadAttachment(b.dataset.downloadAttachment,b.dataset.filename)));
detail.querySelectorAll("[data-remove-attachment]").forEach(b=>b.addEventListener("click",()=>{if(!form.dataset.unsaved)removeAttachment(t.id,b.dataset.removeAttachment);else $("tradeFormError").textContent="Save your trade changes before removing the attachment.";}));
}
function tradeReviewInput() {
  const value = id => $(id).value.trim();
  const optional = id => value(id) || null;
  return {version:1,classification:value("tradeClassification"), currency:value("tradeCurrency").toUpperCase(),
    instrument:value("tradeInstrument").toUpperCase() || null,
    contractMonth:optional("tradeMonth"), slippageMode:value("tradeSlippageMode"), slippage:optional("tradeSlippage"),
    fees:optional("tradeFees"), tickValue:optional("tradeTickValue"), plannedRisk:optional("tradePlannedRisk"),
    invalidation:optional("tradeInvalidation"),emotion:optional("tradeEmotion"),mistake:optional("tradeMistake"),
    lesson:optional("tradeLesson"),playbook:optional("tradePlaybook"),practice:optional("tradePractice")};
}
let journalRoutes;
async function showTradeLinks(review, form, owner) {
  if (!review?.lesson && !review?.playbook) return;
  journalRoutes ||= fetch("/route-manifest.json").then(response => response.ok ? response.json() : null).catch(() => null);
  const manifest = await journalRoutes;
  if (!form.isConnected || owner !== S.user?.id) return;
  const links = [
    [review?.lesson, "/ict-futures/academy/", ".html", "Related lesson"],
    [review?.playbook, "/academy/playbooks/", "/", "Related playbook"],
  ];
  for (const [id, prefix, suffix, label] of links) {
    if (typeof id !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) continue;
    const path = prefix + id + suffix;
    if (!Object.hasOwn(manifest?.routes || {}, path)) continue;
    const a = document.createElement("a");
    a.href = path;
    a.textContent = label + " (" + id + ")";
    $("tradeRelated").append(a, document.createTextNode(" "));
  }
}

function field(label,id,type,value,placeholder,max){return "<label>"+H(label)+"<input id='"+id+"' type='"+type+"' "+(type==="number"?"step='any'":"")+" "+(max?"maxlength='"+max+"'":"")+" value='"+H(value??"")+"' placeholder='"+H(placeholder||"")+"'></label>";}
function selectField(label,id,options,selected){return "<label>"+H(label)+"<select id='"+id+"'>"+options.map(v=>"<option value='"+H(v)+"' "+(v===selected?"selected":"")+">"+H(v)+"</option>").join("")+"</select></label>";}
function clearTradeError() {
  $("tradeFormError").textContent="";
  const field=root.querySelector('[aria-describedby="tradeFormError"]');
  field?.removeAttribute("aria-invalid");
  field?.removeAttribute("aria-describedby");
}
function tradeError(id,message) {
  const field=$(id);
  $("tradeFormError").textContent=message;
  field.setAttribute("aria-invalid","true");
  field.setAttribute("aria-describedby","tradeFormError");
  field.focus();
}
async function saveTrade(e) {
  e.preventDefault();
  if(e.currentTarget.dataset.unconfirmed)return status("Reload and check this trade before attaching files again.",true);
  if(e.currentTarget.dataset.saving==="true")return;
  clearTradeError();
  const gross=N($("tradeGross").value),fees=N($("tradeFees").value),net=N($("tradeNet").value),contract=$("tradeMarket").value.trim().toUpperCase().slice(0,80),expiry=$("tradeExpiry").value,zone=$("tradeTimezone").value.trim(),adherence=$("tradeAdherence").value;
  let opened=null,closed=null;
  try { opened=wallTimeToIso($("tradeOpened").value,zone); closed=wallTimeToIso($("tradeClosed").value,zone); new Intl.DateTimeFormat("en-US",{timeZone:zone}); }
  catch(err) { return status(err.message||"Enter a valid IANA timezone and unambiguous timestamps.",true); }
  const backtestId=$("tradeBacktestId")?.value.trim()||null;
  const review = tradeReviewInput(), owner = S.user?.id;
  if(!owner) return;
  if(backtestId) review.classification = "hypothetical";
  if(!/^[A-Z]{3}$/.test(review.currency))return tradeError("tradeCurrency","Enter a three-letter currency code.");
  if(review.instrument&&!/^[A-Z0-9][A-Z0-9.\/-]{0,23}$/.test(review.instrument))return tradeError("tradeInstrument","Enter an instrument symbol such as MNQ.");
  if(review.classification===legacyClass && review.currency!=="USD")return tradeError("tradeClassification","Choose a classification for a non-USD review.");
  if(review.contractMonth&&!/^\d{4}-(0[1-9]|1[0-2])$/.test(review.contractMonth))return tradeError("tradeMonth","Enter a valid contract month.");
  if(review.lesson&&!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(review.lesson))return tradeError("tradeLesson","Enter the slug from the related lesson URL.");
  if(review.playbook&&!/^p(?:0[1-9]|10)$/.test(review.playbook))return tradeError("tradePlaybook","Enter a playbook ID from p01 through p10.");
  if(N(review.slippage)<0)return tradeError("tradeSlippage","Modeled slippage cannot be negative.");
  if(backtestId&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(backtestId))return tradeError("tradeBacktestId","Source backtest ID must be a valid UUID.");
  const p={market_id:contract,exchange_contract:contract,instrument_family:$("tradeFamily").value.trim().slice(0,80)||null,expiry_date:expiry||null,timezone:zone,contract_size_class:$("tradeSizeClass").value,side:$("tradeSide").value,setup_name:$("tradeSetup").value.trim()||null,model_id:$("tradeModelId").value.trim().slice(0,120)||null,model_version:$("tradeModelVersion").value.trim().slice(0,80)||null,session_name:$("tradeSession").value.trim().slice(0,80)||null,higher_timeframe_bias:$("tradeHtf").value.trim().slice(0,120)||null,liquidity_target:$("tradeLiquidity").value.trim().slice(0,160)||null,source_backtest_id:backtestId,quantity:N($("tradeQty").value),entry_price:N($("tradeEntry").value),stop_price:N($("tradeStop").value),target_price:N($("tradeTarget").value),exit_price:N($("tradeExit").value),tick_size:N($("tradeTickSize").value),tick_value_usd:N($("tradeTickValue").value),planned_risk_usd:N($("tradePlannedRisk").value),gross_pnl:gross,fees,net_pnl:net!==null?net:(gross!==null&&fees!==null?gross-fees:null),r_multiple:N($("tradeR").value),opened_at:opened,closed_at:closed,rule_adherence:adherence==="unknown"?null:adherence==="followed",news_context:$("tradeNews").value.trim().slice(0,1000)||null,entry_reason:$("tradeEntryReason").value.trim().slice(0,240)||null,exit_reason:$("tradeExitReason").value.trim().slice(0,240)||null,pre_trade_plan:$("tradePlan").value.trim().slice(0,3000)||null,post_trade_review:$("tradeReview").value.trim().slice(0,3000)||null,notes:$("tradeNotes").value.trim().slice(0,5000)||null,updated_at:new Date().toISOString(),schema_version:2};
  if(!contract||!/^\d{4}-\d{2}-\d{2}$/.test(expiry))return tradeError(contract?"tradeExpiry":"tradeMarket","Enter the exact exchange contract and expiry date before saving.");
  if(p.quantity!==null&&p.quantity<=0)return tradeError("tradeQty","Quantity must be positive.");
  if(review.classification!==legacyClass) {
    if(p.quantity!==null&&!Number.isSafeInteger(p.quantity))return tradeError("tradeQty","Enter a whole number of contracts within the supported range.");
    if(p.tick_size!==null&&p.tick_size<=0)return tradeError("tradeTickSize","Tick size must be positive.");
    if(p.tick_value_usd!==null&&p.tick_value_usd<=0)return tradeError("tradeTickValue","Tick value must be positive.");
  }
  if(fees!==null&&fees<0)return tradeError("tradeFees","Fees cannot be negative.");
  if(p.planned_risk_usd!==null&&p.planned_risk_usd<0)return tradeError("tradePlannedRisk","Planned risk cannot be negative.");
  if(opened&&closed&&Date.parse(closed)<Date.parse(opened))return tradeError("tradeClosed","Close time cannot be earlier than open time.");
  const editing=S.trades.find(x=>x.id===S.editTrade);
  const evidence=editing?.evidence;
  p.evidence={...(evidence && typeof evidence==="object" && !Array.isArray(evidence) ? evidence : {}),journalReview:review};
  if (review.classification!==legacyClass) {
    const result=tradeOutcome(p);
    p.gross_pnl=review.currency==="USD"?result.gross:null;
    p.net_pnl=review.currency==="USD"?result.net:null;
    p.r_multiple=result.r;
    if(review.currency!=="USD")p.tick_value_usd=p.planned_risk_usd=p.fees=null;
  }
  const files=[...($("tradeAttachments").files||[])],existing=Array.isArray(evidence?.attachments)?evidence.attachments:[];
  if(existing.length+files.length>10)return status("A trade can have at most 10 chart attachments.",true);
  if(files.some(f=>!( ["image/png","image/jpeg","image/webp"].includes(f.type)&&f.size>0&&f.size<=5*1024*1024)))return status("Attachments must be non-empty PNG, JPEG or WebP images under 5 MB.",true);
  const form=e.currentTarget, button=form.querySelector('button[type="submit"]')||form.querySelector("button");
  if(form.dataset.saving==="true")return;
  form.dataset.saving="true";
  if(button)button.disabled=true;
  const uploadedPaths=[];
  let recordSaved=false;
  try {
    if(S.editTrade&&!editing)throw new Error("Trade is not loaded. Sync before editing it.");
    const endpoint=editing?"/rest/v1/journal_trades?id=eq."+encodeURIComponent(editing.id)+"&user_id=eq."+encodeURIComponent(owner)+versionFilter(editing):"/rest/v1/journal_trades";
    if(!editing)p.user_id=owner;
    const saved=await api(endpoint,{method:editing?"PATCH":"POST",headers:{Prefer:"return=representation"},body:p});
    if(S.user?.id!==owner||!form.isConnected)return;
    if(editing&&Array.isArray(saved)&&!saved.length) {
      $("tradeFormError").textContent="This trade changed in another session. Your edits are still here.";
      const button=document.createElement("button");
      button.type="button";
      button.className="mini-action";
      button.textContent="Load latest trade";
      button.addEventListener("click",async()=>{
        if(!confirm("Discard these edits and load the latest trade?"))return;
        try { await currentTradeDraft?.clear(); if(S.user?.id!==owner)return; await loadAll(); if(S.user?.id===owner){restoreJournalLocation();$("tradeDetailHeading")?.focus();} }
        catch(error) { if(form.isConnected)$("tradeFormError").textContent=error.message; }
      });
      $("tradeFormError").append(" ",button);
      button.focus();
      return;
    }
    const trade=requireUpdatedRow(saved,"Trade");
    if(!trade?.id)throw new Error("The saved trade ID could not be confirmed.");
    recordSaved=true;
    S.editTrade=trade.id;
    S.trades=[trade,...S.trades.filter(row=>row.id!==trade.id)];
    const current=Array.isArray(trade.evidence?.attachments)?trade.evidence.attachments:[],added=[];
    for(const file of files){
      if(S.user?.id!==owner||!form.isConnected)return;
      const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg",path=owner+"/"+trade.id+"/"+crypto.randomUUID()+"."+ext,url=BASE+"/storage/v1/object/journal-attachments/"+path.split("/").map(encodeURIComponent).join("/");
      await authenticatedFetch(url,{method:"POST",headers:{"Content-Type":file.type,"x-upsert":"false"},body:file});
      uploadedPaths.push(path);
      added.push({path,name:file.name.normalize("NFKD").replace(/[^A-Za-z0-9._-]/g,"_").slice(0,100)||"chart."+ext,mimeType:file.type,size:file.size});
    }
    if(S.user?.id!==owner||!form.isConnected)return;
    if(added.length){
      const evidence={...(trade.evidence||{}),attachments:[...current,...added]};
      const target="/rest/v1/journal_trades?id=eq."+encodeURIComponent(trade.id)+"&user_id=eq."+encodeURIComponent(owner);
      // A dropped response can follow a committed update. Keep files until the outcome is known.
      const confirmsFiles=rows=>Array.isArray(rows)&&rows.length===1&&rows[0]?.id===trade.id&&
        Array.isArray(rows[0].evidence?.attachments)&&
        added.every(file=>rows[0].evidence.attachments.some(item=>item?.path===file.path));
      let rows;
      try {
        rows=await api(target+versionFilter(trade),{method:"PATCH",headers:{Prefer:"return=representation"},
          body:{evidence,updated_at:new Date().toISOString()}});
      } catch {
        rows=null;
      }
      if(S.user?.id!==owner||!form.isConnected)return;
      // Only an explicit empty result proves the conditional update matched no trade.
      if(Array.isArray(rows)&&!rows.length)requireUpdatedRow(rows,"Trade attachments");
      if(!confirmsFiles(rows)){
        const latest=await api(target+"&select=id,evidence").catch(()=>null);
        if(S.user?.id!==owner||!form.isConnected)return;
        if(!confirmsFiles(latest)){
          form.dataset.unconfirmed="true";
          return status("Trade saved. Chart links could not be confirmed. Reload and check this trade before attaching files again.",true);
        }
      }
    }
    uploadedPaths.length=0;
    await currentTradeDraft?.clear();
    if(S.user?.id!==owner||!form.isConnected)return;
    S.editTrade=null;
    journalLocation(null);
    delete form.dataset.unsaved;
    try{await loadAll();}catch{if(S.user){renderTrades();sync("Trade saved. Use Sync now to refresh the workspace.",true);}}
    if(S.user?.id!==owner)return;
    tab("journal");
    $("tradeMarket")?.focus();
    status("Trade saved to your private account.");
  } catch(err) {
    if(S.user?.id!==owner||!form.isConnected)return;
    if(uploadedPaths.length)try{await api("/storage/v1/object/journal-attachments",{method:"DELETE",body:{prefixes:uploadedPaths}});}catch{}
    status((recordSaved?"Trade saved. Retry to finish attaching the chart files. ":"")+err.message,true);
  } finally {
    delete form.dataset.saving;
    if(button)button.disabled=false;
  }
}
async function downloadAttachment(path,name){if(!path||!path.startsWith(S.user.id+"/"))return status("Attachment path is outside your private folder.",true);try{const url=BASE+"/storage/v1/object/authenticated/journal-attachments/"+path.split("/").map(encodeURIComponent).join("/"),blob=await (await authenticatedFetch(url)).blob(),href=URL.createObjectURL(blob),a=document.createElement("a");a.href=href;a.download=name||"chart";document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(href);}catch(e){status(e.message,true);}}
async function removeAttachment(tradeId,path){
  const owner=S.user?.id,t=S.trades.find(x=>x.id===tradeId);
  const current=Array.isArray(t?.evidence?.attachments)?t.evidence.attachments:[];
  if(!owner||!t||!path.startsWith(owner+"/")||!current.some(f=>f?.path===path))return status("Attachment ownership could not be verified.",true);
  if(!confirm("Permanently remove this private chart file?")||S.user?.id!==owner)return;
  let detached=false;
  try{
    const evidence={...t.evidence,attachments:current.filter(f=>f?.path!==path)};
    const rows=await api("/rest/v1/journal_trades?id=eq."+encodeURIComponent(tradeId)+"&user_id=eq."+encodeURIComponent(owner)+versionFilter(t),{method:"PATCH",headers:{Prefer:"return=representation"},body:{evidence,updated_at:new Date().toISOString()}});
    requireUpdatedRow(rows,"Trade attachments");
    detached=true;
    if(S.user?.id!==owner)return;
    await api("/storage/v1/object/journal-attachments",{method:"DELETE",body:{prefixes:[path]}});
    if(S.user?.id===owner){await loadAll();tab("journal");status("Chart attachment removed.");}
  }catch(e){
    if(S.user?.id!==owner)return;
    if(detached)await loadAll().catch(()=>{});
    status((detached?"The chart was removed from this trade. Private file cleanup failed: ":"")+e.message,true);
  }
}
function confirmTradeDeletion() {
  const dialog=document.createElement("dialog");
  const message="Permanently delete this cloud trade and its private chart files?";
  if(typeof dialog.showModal!=="function")return Promise.resolve(window.confirm(message));
  if(root.querySelector("dialog[open]"))return Promise.resolve(false);
  const opener=document.activeElement;
  dialog.className="os-component-dialog";
  dialog.setAttribute("aria-label","Delete trade");
  dialog.innerHTML="<p>"+message+"</p><form method='dialog'><button class='account-secondary-button' value='cancel' autofocus>Cancel</button><button class='account-secondary-button danger' value='delete'>Delete trade</button></form>";
  root.append(dialog);
  dialog.addEventListener("keydown",cycleDialogFocus);
  return new Promise(resolve=>{
    dialog.addEventListener("close",()=>{
      const confirmed=dialog.returnValue==="delete";
      dialog.remove();
      if(opener?.isConnected)opener.focus();
      resolve(confirmed);
    },{once:true});
    dialog.showModal();
  });
}
async function deleteTrade(id){const owner=S.user?.id;if(!owner||!await confirmTradeDeletion()||S.user?.id!==owner)return;try{const trade=S.trades.find(x=>x.id===id),files=trade?.evidence?.attachments||[];for(const f of files){if(!f.path?.startsWith(S.user.id+"/"))throw new Error("Attachment ownership could not be verified.");}if(files.length)await api("/storage/v1/object/journal-attachments",{method:"DELETE",body:{prefixes:files.map(f=>f.path)}});await api("/rest/v1/journal_trades?id=eq."+encodeURIComponent(id),{method:"DELETE"});await loadAll();tab("journal");}catch(e){status(e.message,true);}}
function renderLists(){
  const editing=S.items.find(x=>x.id===S.editItem)||null,sessions=[...new Set(["Not set","Asia","London","New York AM","New York PM","Custom / other",...(editing?.preferred_session?[editing.preferred_session]:[])])],active=editing?(editing.is_active===false?"inactive":editing.is_active===true?"active":"unknown"):"active";
  let html="<div class='workspace-section-heading'><div><h3>Cloud watchlists</h3><p>Private futures contract lists. Saved data-source values are labels only; this workspace does not fetch quotes.</p></div><span class='cloud-count'>"+S.lists.length+" lists</span></div><div class='workspace-two-column'><article class='workspace-card'><h3>Create watchlist</h3><form id='createListForm' class='inline-workspace-form'><label>List name<input id='newListName' required maxlength='80'></label><button class='account-primary-button'>Create list</button></form>"+(S.lists.length?S.lists.map(l=>"<div class='watchlist-cloud-card'><div><b>"+H(l.name)+"</b><small>"+S.items.filter(x=>x.watchlist_id===l.id).length+" items</small></div><div><button class='mini-action' data-rename-list='"+H(l.id)+"'>Rename</button><button class='mini-action danger' data-delete-list='"+H(l.id)+"'>Delete</button></div></div>").join(""):"<div class='empty-cloud'>Create a watchlist to get started.</div>")+"</article><article class='workspace-card'><div class='section-headline'><h3>"+(editing?"Edit futures contract":"Add futures contract")+"</h3>"+(editing?"<button type='button' id='cancelItem' class='text-link-button'>Cancel</button>":"")+"</div><form id='addItemForm' class='account-form-grid'><label>Watchlist<select id='itemList'>"+S.lists.map(l=>"<option value='"+H(l.id)+"' "+((editing?editing.watchlist_id:S.lists[0]?.id)===l.id?"selected":"")+">"+H(l.name)+"</option>").join("")+"</select></label>"+field("Exact exchange contract","itemMarket","text",editing?.market_id||"","e.g. MNQZ6",120)+field("Contract expiry date","itemExpiry","date",editing?.expiry_date||"","",null)+field("Continuous alias (optional)","itemAlias","text",editing?.continuous_alias||"","e.g. MNQ1!",80)+selectField("Preferred session","itemSession",sessions,editing?.preferred_session||"Not set")+field("Selected data source label","itemSource","text",editing?.selected_data_source||"","Label only · no quote connection",100)+field("Display label / preference","itemDisplay","text",editing?.display_preferences?.label||"","Optional",100)+selectField("Contract status","itemActive",["unknown","active","inactive"],active)+"<label class='form-wide'>Research note<input id='itemNote' maxlength='500' value='"+H(editing?.note||"")+"'></label><div class='form-wide'><p class='small-muted'>Expiry and roll dates are user-entered. Check the exchange calendar; aliases and source labels do not map quotes or guarantee an entitlement.</p><button class='account-primary-button' "+(S.lists.length?"":"disabled")+">"+(editing?"Save contract changes":"Add contract")+"</button></div></form></article></div>";
  S.lists.forEach(l=>{const items=S.items.filter(x=>x.watchlist_id===l.id);html+="<article class='workspace-card'><div class='section-headline'><h3>"+H(l.name)+"</h3><span>"+items.length+" items</span></div>"+(items.length?"<div class='compact-rows'>"+items.map(x=>"<div class='compact-row'><div><b>"+H(x.market_id)+(x.continuous_alias?" · alias "+H(x.continuous_alias):"")+"</b><small>"+H(x.note||"No note")+" · "+H(x.preferred_session||"Session not set")+" · "+H(x.selected_data_source||"Source not selected")+(x.display_preferences?.label?" · "+H(x.display_preferences.label):"")+"</small></div><div><button class='mini-action' data-edit-item='"+H(x.id)+"'>Edit</button><button class='mini-action danger' data-remove-item='"+H(x.id)+"'>Remove</button></div></div>").join("")+"</div>":"<div class='empty-cloud'>No contracts in this list.</div>")+"</article>";});
  $("tab-watchlists").innerHTML=html;
  if(accountHome)$("tab-watchlists").prepend(accountHome.watchlists);
  $("createListForm").addEventListener("submit",createList);$("addItemForm").addEventListener("submit",saveItem);$("cancelItem")?.addEventListener("click",()=>{S.editItem=null;renderLists();});
  root.querySelectorAll("[data-edit-item]").forEach(b=>b.addEventListener("click",()=>{S.editItem=b.dataset.editItem;renderLists();}));root.querySelectorAll("[data-rename-list]").forEach(b=>b.addEventListener("click",()=>renameList(b.dataset.renameList)));root.querySelectorAll("[data-delete-list]").forEach(b=>b.addEventListener("click",()=>deleteWatchlistRecord(b,true)));root.querySelectorAll("[data-remove-item]").forEach(b=>b.addEventListener("click",()=>deleteWatchlistRecord(b,false)));
  const zone=S.profile.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone,today=new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  $("tab-watchlists").insertAdjacentHTML("beforeend","<article class='workspace-card'><h3>Contract expiry and roll review</h3><p>Expiry dates are user-entered. Verify first-notice, last-trade and roll dates against the exchange calendar; no contract calendar is connected.</p>"+(S.items.length?"<div class='compact-rows'>"+S.items.map(x=>{const expiry=x.expiry_date?(x.expiry_date<today?"Expired · "+x.expiry_date:"Expiry entered · "+x.expiry_date):"Expiry not recorded",state=x.expiry_date&&x.expiry_date<today?"Expired · user-entered date":x.is_active===false?"Marked inactive":x.is_active===true?"Marked active":"Status not set";return "<div class='compact-row'><div><b>"+H(x.market_id)+(x.continuous_alias?" · alias "+H(x.continuous_alias):"")+"</b><small>"+H(state)+" · "+H(expiry)+" · "+H(x.preferred_session||"Session not set")+" · "+H(x.selected_data_source||"Source not selected")+"</small></div></div>";}).join("")+"</div>":"<div class='empty-cloud'>No saved contracts yet.</div>")+"</article>");
}
async function createList(e){e.preventDefault();const name=$("newListName").value.trim();if(!name)return;try{await api("/rest/v1/watchlists",{method:"POST",headers:{Prefer:"return=minimal"},body:{user_id:S.user.id,name,updated_at:new Date().toISOString()}});await loadAll();tab("watchlists");}catch(e){status(e.message,true);}}
async function renameList(id){const l=S.lists.find(x=>x.id===id),name=prompt("Rename watchlist",l?.name||"");if(!name||!name.trim())return;try{const rows=await api("/rest/v1/watchlists?id=eq."+encodeURIComponent(id)+versionFilter(l),{method:"PATCH",headers:{Prefer:"return=representation"},body:{name:name.trim().slice(0,80),updated_at:new Date().toISOString()}});requireUpdatedRow(rows,"Watchlist");await loadAll();tab("watchlists");}catch(e){status(e.message,true);}}
async function deleteWatchlistRecord(button,isList){
  const id=isList?button.dataset.deleteList:button.dataset.removeItem;
  const record=(isList?S.lists:S.items).find(row=>row.id===id);
  if(!record||button.disabled)return;
  if(!confirm(isList?"Delete watchlist "+record.name+" and all its current items?":"Remove this instrument?"))return;
  $("watchlistDeleteError")?.remove();
  button.disabled=true;
  let conflict=false;
  try{
    // The owner-scoped foreign key cascades in the same transaction as the list delete.
    const table=isList?"watchlists":"watchlist_items";
    const rows=await api("/rest/v1/"+table+"?id=eq."+encodeURIComponent(id)+versionFilter(record)+"&select=id",{
      method:"DELETE",headers:{Prefer:"return=representation"}
    });
    if(!Array.isArray(rows)||rows.length!==1||rows[0].id!==id){
      conflict=true;
      throw new Error("This record changed or is no longer available. Sync and review before deleting.");
    }
    if(isList?S.items.some(item=>item.id===S.editItem&&item.watchlist_id===id):S.editItem===id)S.editItem=null;
    await loadAll();
    tab("watchlists");
  }catch(error){
    if(!button.isConnected)return;
    $("watchlistDeleteError")?.remove();
    const message=document.createElement("p");
    message.id="watchlistDeleteError";
    message.className="account-message error";
    message.setAttribute("role","alert");
    message.textContent=conflict?error.message:
      "Deletion not confirmed. Sync to check the latest watchlist before retrying.";
    button.closest(isList?".watchlist-cloud-card":".compact-row").after(message);
    button.disabled=false;
    button.focus();
  }
}
async function saveItem(e){e.preventDefault();const market=$("itemMarket").value.trim().toUpperCase(),expiry=$("itemExpiry").value,list=$("itemList").value;if(!market||!list||!/^\d{4}-\d{2}-\d{2}$/.test(expiry))return status("Enter an exact futures contract and a valid expiry date.",true);const parsedExpiry=new Date(expiry+"T00:00:00Z");if(Number.isNaN(parsedExpiry.getTime())||parsedExpiry.toISOString().slice(0,10)!==expiry)return status("Enter a real calendar expiry date.",true);const current=S.editItem?S.items.find(x=>x.id===S.editItem):null;if(S.editItem&&!current)return status("Contract is not loaded. Sync before editing it.",true);const payload={watchlist_id:list,market_id:market,expiry_date:expiry,continuous_alias:$("itemAlias").value.trim().toUpperCase().slice(0,80)||null,preferred_session:$("itemSession").value==="Not set"?null:$("itemSession").value,selected_data_source:$("itemSource").value.trim().slice(0,100)||null,display_preferences:{...(current?.display_preferences&&typeof current.display_preferences==="object"&&!Array.isArray(current.display_preferences)?current.display_preferences:{}),label:$("itemDisplay").value.trim().slice(0,100)||null},is_active:$("itemActive").value==="unknown"?null:$("itemActive").value==="active",note:$("itemNote").value.trim().slice(0,500)||null,sort_order:current?.sort_order??S.items.filter(x=>x.watchlist_id===list).length,updated_at:new Date().toISOString()};try{if(current){const rows=await api("/rest/v1/watchlist_items?id=eq."+encodeURIComponent(current.id)+versionFilter(current),{method:"PATCH",headers:{Prefer:"return=representation"},body:payload});requireUpdatedRow(rows,"Watchlist contract");}else{payload.user_id=S.user.id;await api("/rest/v1/watchlist_items",{method:"POST",headers:{Prefer:"return=minimal"},body:payload});}S.editItem=null;await loadAll();tab("watchlists");}catch(e){status(e.message,true);}}
function renderNotes(){
const n=S.notes.find(x=>x.id===S.editNote)||{},horizons=["Intraday","Daily","Weekly","Monthly","Quarterly","Yearly"],biases=["Neutral / wait","Bullish scenario","Bearish scenario","Two-sided / volatile"],confidence=["Low","Medium","High"];
$("tab-research").innerHTML="<div class='workspace-section-heading'><div><h3>Cloud research journal</h3><p>Save thesis, evidence and invalidation as personal hypotheses — not automated signals.</p></div><span class='cloud-count'>"+S.notes.length+" notes</span></div><article class='workspace-card'><div class='section-headline'><h3>"+(S.editNote?"Edit note":"New research note")+"</h3>"+(S.editNote?"<button id='cancelNote' class='text-link-button'>Cancel</button>":"")+"</div><form id='noteForm' class='account-form-grid'>"+field("Market / instrument","noteMarket","text",n.market,"",120)+selectField("Horizon","noteHorizon",horizons,n.horizon||"Intraday")+selectField("Scenario","noteBias",biases,n.bias||biases[0])+selectField("Conviction","noteConfidence",confidence,n.confidence||"Medium")+"<label class='form-wide'>Thesis / evidence<textarea id='noteThesis' rows='4' maxlength='5000' required>"+H(n.thesis||"")+"</textarea></label>"+field("Invalidation","noteInvalidation","text",n.invalidation,"",1000)+field("Evidence URL","noteUrl","url",n.evidence_url,"https://…",1000)+"<div class='form-wide'><button class='account-primary-button'>"+(S.editNote?"Save changes":"Save research note")+"</button></div></form></article><article class='workspace-card'><h3>Saved notes</h3>"+(S.notes.length?"<div class='research-cloud-list'>"+S.notes.map(x=>"<article class='research-cloud-item'><div class='section-headline'><div><b>"+H(x.market)+"</b><small>"+H(x.horizon||"")+" · "+H(x.bias||"")+" · "+H(x.confidence||"")+" conviction</small></div><span class='small-muted'>"+H(DATE(x.created_at))+"</span></div><p>"+H(x.thesis)+"</p>"+(x.invalidation?"<p><b>Invalidation:</b> "+H(x.invalidation)+"</p>":"")+(URLSAFE(x.evidence_url)?"<a class='inline-link' href='"+H(URLSAFE(x.evidence_url))+"' target='_blank' rel='noopener noreferrer'>Evidence ↗</a>":"")+"<div class='form-actions'><button class='mini-action' data-edit-note='"+H(x.id)+"'>Edit</button><button class='mini-action danger' data-delete-note='"+H(x.id)+"'>Delete</button></div></article>").join("")+"</div>":"<div class='empty-cloud'>No notes saved yet.</div>")+"</article>";
const noteButton=$("noteForm").querySelector("button");noteButton.insertAdjacentHTML("beforebegin",field("Exact exchange contract","noteContract","text",n.exchange_contract,"",120)+field("Contract expiry date","noteExpiry","date",n.expiry_date,"",null)+field("Session","noteSession","text",n.session_name,"",80)+field("Model ID","noteModel","text",n.model_id,"",120)+field("Review date","noteReviewDate","date",n.review_date,"",null)+field("Alternative scenario","noteAlternative","text",n.alternative_scenario,"",1000)+field("News / event context","noteNews","text",n.news_context,"",1000));
noteButton.insertAdjacentHTML("beforebegin",field("Higher-timeframe context","noteHtf","text",n.higher_timeframe_context,"",1000)+field("Confirmations (comma-separated)","noteConfirmations","text",Array.isArray(n.confirmations)?n.confirmations.join(", "):"","",1000)+field("Liquidity targets (comma-separated)","noteLiquidity","text",Array.isArray(n.liquidity_targets)?n.liquidity_targets.join(", "):"","",1000));
 noteButton.insertAdjacentHTML("beforebegin",field("Review conclusion","noteConclusion","text",n.review_conclusion,"",1000)+"<label class='form-wide'>Source references (one HTTP(S) URL per line)<textarea id='noteSources' rows='3' maxlength='5000'>"+H(Array.isArray(n.source_references)?n.source_references.map(x=>typeof x==="string"?x:x?.url||"").filter(Boolean).join("\n"):"")+"</textarea></label>");
$("noteForm").addEventListener("submit",saveNote);$("cancelNote")?.addEventListener("click",()=>{S.editNote=null;renderNotes();});root.querySelectorAll("[data-edit-note]").forEach(b=>b.addEventListener("click",()=>{S.editNote=b.dataset.editNote;renderNotes();}));root.querySelectorAll("[data-delete-note]").forEach(b=>b.addEventListener("click",()=>deleteNote(b.dataset.deleteNote)));
$("tab-research").insertAdjacentHTML("beforeend","<article class='workspace-card'><h3>Contract and review context</h3>"+(S.notes.length?"<div class='compact-rows'>"+S.notes.map(x=>"<div class='compact-row'><div><b>"+H(x.exchange_contract||x.market)+"</b><small>"+H(x.expiry_date?"Expiry "+x.expiry_date:"Expiry not recorded")+" · "+H(x.session_name||"Session not recorded")+" · "+H(x.model_id||"Model not recorded")+" · Review "+H(x.review_date||"not scheduled")+(x.alternative_scenario?" · Alternative: "+H(x.alternative_scenario):"")+(x.news_context?" · News: "+H(x.news_context):"")+"</small></div></div>").join("")+"</div>":"<div class='empty-cloud'>No saved notes yet.</div>")+"</article>");
 const noteDetails=document.createElement("article");noteDetails.className="workspace-card";const noteTitle=document.createElement("h3");noteTitle.textContent="Higher-timeframe context and evidence";noteDetails.appendChild(noteTitle);for(const x of S.notes){const row=document.createElement("p");row.textContent=(x.market||"Note")+" · HTF: "+(x.higher_timeframe_context||"not recorded")+" · Confirmations: "+((x.confirmations||[]).join(", ")||"not recorded")+" · Liquidity targets: "+((x.liquidity_targets||[]).join(", ")||"not recorded")+" · Review conclusion: "+(x.review_conclusion||"not recorded");noteDetails.appendChild(row);for(const source of Array.isArray(x.source_references)?x.source_references:[]){const value=typeof source==="string"?source:source?.url,href=URLSAFE(value);if(href){const link=document.createElement("a");link.className="inline-link";link.href=href;link.target="_blank";link.rel="noopener noreferrer";link.textContent="Source ↗";noteDetails.appendChild(link);}}}$("tab-research").appendChild(noteDetails);
}
async function saveNote(e){
 e.preventDefault();
 const url=$("noteUrl").value.trim();
 if(url&&!URLSAFE(url))return status("Evidence URL must use http or https.",true);
 const splitList=value=>value.split(",").map(x=>x.trim().slice(0,160)).filter(Boolean),confirmations=splitList($("noteConfirmations").value),liquidityTargets=splitList($("noteLiquidity").value);if(confirmations.length>30||liquidityTargets.length>30)return status("Confirmations and liquidity targets are limited to 30 entries each.",true);
  const sources=$("noteSources").value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(sources.length>30)return status("A note can include up to 30 source references.",true);if(sources.some(x=>!URLSAFE(x)))return status("Each source reference must use http or https.",true);
  const p={market:$("noteMarket").value.trim().slice(0,120),exchange_contract:$("noteContract").value.trim().toUpperCase().slice(0,120)||null,expiry_date:$("noteExpiry").value||null,session_name:$("noteSession").value.trim().slice(0,80)||null,model_id:$("noteModel").value.trim().slice(0,120)||null,higher_timeframe_context:$("noteHtf").value.trim().slice(0,1000)||null,confirmations,liquidity_targets:liquidityTargets,review_date:$("noteReviewDate").value||null,review_conclusion:$("noteConclusion").value.trim().slice(0,1000)||null,source_references:sources,alternative_scenario:$("noteAlternative").value.trim().slice(0,1000)||null,news_context:$("noteNews").value.trim().slice(0,1000)||null,horizon:$("noteHorizon").value,bias:$("noteBias").value,confidence:$("noteConfidence").value,thesis:$("noteThesis").value.trim().slice(0,5000),invalidation:$("noteInvalidation").value.trim().slice(0,1000)||null,evidence_url:url||null,updated_at:new Date().toISOString()};
 if(!p.market||!p.thesis)return;
  try{if(S.editNote){const current=S.notes.find(x=>x.id===S.editNote);if(!current)throw new Error("Research note is not loaded. Sync before editing it.");const rows=await api("/rest/v1/research_notes?id=eq."+encodeURIComponent(S.editNote)+versionFilter(current),{method:"PATCH",headers:{Prefer:"return=representation"},body:p});requireUpdatedRow(rows,"Research note");}else{p.user_id=S.user.id;await api("/rest/v1/research_notes",{method:"POST",headers:{Prefer:"return=minimal"},body:p});}S.editNote=null;await loadAll();tab("research");}catch(e){status(e.message,true);}
}
async function deleteNote(id){if(!confirm("Delete this research note?"))return;try{await api("/rest/v1/research_notes?id=eq."+encodeURIComponent(id),{method:"DELETE"});await loadAll();tab("research");}catch(e){status(e.message,true);}}
function renderAlerts(){
const enabled=S.alerts.filter(a=>a.enabled);
$("tab-alerts").innerHTML="<div class='workspace-section-heading'><div><h3>Cloud alert rules</h3><p>Rules are saved in your account. Check them manually against a price you enter. No unattended exchange quote stream is configured.</p></div><span class='cloud-count'>"+enabled.length+" enabled</span></div><div class='alert-capability-note'><b>Monitoring boundary:</b> these rules sync across devices, but only the manual check below evaluates them. Background email/SMS delivery and live exchange polling are not enabled.</div><div class='workspace-two-column'><article class='workspace-card'><h3>Create alert rule</h3><form id='alertForm' class='account-form-grid'>"+field("Alert name","alertName","text","","",100)+field("Market / symbol","alertMarket","text","","e.g. GCZ6",80)+selectField("Condition","alertOperator",["price_above","price_below"],"price_above")+field("Threshold price","alertThreshold","number","","",null)+"<div class='form-wide'><button class='account-primary-button'>Save alert</button></div></form></article><article class='workspace-card'><h3>Manual threshold check</h3><form id='manualForm' class='account-form-grid'><label>Enabled alert<select id='manualRule'>"+enabled.map(a=>"<option value='"+H(a.id)+"'>"+H(a.name)+" · "+H(a.rule?.market_id||"")+"</option>").join("")+"</select></label>"+field("Observed current price","manualPrice","number","","",null)+"<div class='form-wide form-actions'><button class='account-primary-button' "+(enabled.length?"":"disabled")+">Evaluate</button><button type='button' id='notifyPermission' class='account-secondary-button'>Enable browser notifications</button></div><span id='notifyStatus' class='small-muted'>"+("Notification" in window?H(Notification.permission):"Notifications unsupported")+"</span></form></article></div><article class='workspace-card'><h3>Saved rules</h3>"+(S.alerts.length?S.alerts.map(a=>"<div class='compact-row'><div><b>"+H(a.name)+"</b><small>"+H(a.rule?.market_id||"")+" · "+H(a.rule?.operator||"")+" "+H(a.rule?.threshold??"")+" · "+(a.enabled?"Enabled":"Paused")+" · Last fired "+H(DATE(a.last_triggered_at))+"</small></div><div class='form-actions'><button class='mini-action' data-toggle-alert='"+H(a.id)+"'>"+(a.enabled?"Pause":"Enable")+"</button><button class='mini-action danger' data-remove-alert='"+H(a.id)+"'>Delete</button></div></div>").join(""):"<div class='empty-cloud'>No alert rules saved.</div>")+"</article><article class='workspace-card'><h3>Event history</h3>"+(S.events.length?S.events.slice(0,100).map(e=>"<div class='compact-row'><div><b>"+H(e.market_id)+" · "+H(e.event_type)+"</b><small>"+H(e.event_message)+" · "+H(DATE(e.triggered_at))+"</small></div><strong>"+H(e.observed_value)+"</strong></div>").join(""):"<div class='empty-cloud'>No triggered events.</div>")+"</article>";
const alertButton=$("alertForm").querySelector("button");alertButton.insertAdjacentHTML("beforebegin",field("Exact contract expiry date","alertExpiry","date","","",null)+field("Timezone","alertTimezone","text",S.profile.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone,"IANA timezone",80)+field("Active window starts (optional)","alertActiveFrom","time","","",null)+field("Active window ends (optional)","alertActiveUntil","time","","",null)+field("Rule expires at (optional)","alertExpires","datetime-local","","",null));
$("alertMarket").parentElement.firstChild.textContent="Exact exchange contract";
$("alertForm").addEventListener("submit",createAlert);$("manualForm").addEventListener("submit",manualWindowCheck);$("notifyPermission").addEventListener("click",notifyPermission);root.querySelectorAll("[data-toggle-alert]").forEach(b=>b.addEventListener("click",()=>toggleAlert(b.dataset.toggleAlert)));root.querySelectorAll("[data-remove-alert]").forEach(b=>b.addEventListener("click",()=>removeAlert(b.dataset.removeAlert)));
$("tab-alerts").insertAdjacentHTML("beforeend","<article class='workspace-card'><h3>Source, expiry and evaluation status</h3>"+(S.alerts.length?"<div class='compact-rows'>"+S.alerts.map(a=>"<div class='compact-row'><div><b>"+H(a.rule?.exchange_contract||a.rule?.market_id||a.name)+" · "+H(a.rule?.expiry_date?"expiry "+a.rule.expiry_date:"expiry not recorded")+"</b><small>"+H(a.rule?.source||"USER_ENTERED_OBSERVATION")+" · "+H(a.rule?.evaluation_cadence||"MANUAL_ONLY")+" · "+H(a.rule?.timezone||"timezone not recorded")+" · Last checked "+H(DATE(a.rule?.last_evaluated_at))+" · Last observed "+H(a.rule?.last_observed_value??"—")+"</small></div></div>").join("")+"</div>":"<div class='empty-cloud'>No saved rules yet.</div>")+"</article>");
const schedule=document.createElement("article");schedule.className="workspace-card";const scheduleTitle=document.createElement("h3");scheduleTitle.textContent="Active windows and rule expiry";schedule.appendChild(scheduleTitle);for(const a of S.alerts){const row=document.createElement("div");row.className="compact-row";const detail=document.createElement("small"),active=a.rule?.active_window,activeLabel=active?.start_local&&active?.end_local?active.start_local+"–"+active.end_local+" "+(active.timezone||a.rule?.timezone):"No active-window limit",expiryLabel=a.rule?.expires_at?"Rule expires "+DATE(a.rule.expires_at):"No rule expiry";detail.textContent=(a.name||"Alert")+" · "+activeLabel+" · "+expiryLabel+" · "+(a.enabled?"Enabled":"Paused");row.appendChild(detail);schedule.appendChild(row);}$("tab-alerts").appendChild(schedule);
}
function wallTimeToIso(value,timezone){if(!value)return null;const match=/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/.exec(value);if(!match||!window.ICTSessionTime)throw new Error("Timezone conversion is unavailable.");const result=window.ICTSessionTime.resolveWallTime(match[1],match[2],timezone,"reject");if(result.status!=="exact")throw new Error("The selected local time is ambiguous or does not exist in this timezone. Choose a different time.");return new Date(result.epochMs).toISOString();}
function withinAlertWindow(rule,now=new Date()){const active=rule.active_window;if(!active?.start_local&&!active?.end_local)return true;if(!active.start_local||!active.end_local)return false;const p=Object.fromEntries(new Intl.DateTimeFormat("en-US",{timeZone:active.timezone||rule.timezone,hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(now).filter(x=>x.type!=="literal").map(x=>[x.type,x.value])),current=p.hour+":"+p.minute,start=active.start_local,end=active.end_local;return start<=end?current>=start&&current<=end:current>=start||current<=end;}
async function createAlert(e){e.preventDefault();const threshold=N($("alertThreshold").value),market=$("alertMarket").value.trim().toUpperCase(),expiry=$("alertExpiry").value,name=$("alertName").value.trim(),timezone=$("alertTimezone").value.trim(),start=$("alertActiveFrom").value,end=$("alertActiveUntil").value;if(!name||!market||threshold===null||!/^\d{4}-\d{2}-\d{2}$/.test(expiry))return status("Enter the alert name, exact contract, expiry date and threshold.",true);if(Boolean(start)!==Boolean(end))return status("Enter both active-window times or leave both blank.",true);try{new Intl.DateTimeFormat("en-US",{timeZone:timezone});}catch{return status("Enter a valid IANA timezone.",true);}let expiresAt=null;try{expiresAt=wallTimeToIso($("alertExpires").value,timezone);}catch(e){return status(e.message,true);}const rule={kind:"manual_price_threshold",market_id:market,exchange_contract:market,expiry_date:expiry,timezone,source:"USER_ENTERED_OBSERVATION",evaluation_cadence:"MANUAL_ONLY",active_window:start?{start_local:start,end_local:end,timezone}:null,expires_at:expiresAt,operator:$("alertOperator").value,threshold,last_condition_met:false,last_evaluated_at:null,last_observed_value:null,pending_event:null,monitoring:"manual-browser-check"};try{await api("/rest/v1/alert_rules",{method:"POST",headers:{Prefer:"return=minimal"},body:{user_id:S.user.id,name,rule,enabled:true}});await loadAll();tab("alerts");}catch(e){status(e.message,true);}}
async function manualWindowCheck(e){
  e.preventDefault();
  const a=S.alerts.find(x=>x.id===$("manualRule").value),price=N($("manualPrice").value);
  if(!a||!a.enabled||price===null)return status("Select an enabled rule and valid observed price.",true);
  const rule=a.rule||{},now=new Date(),nowIso=now.toISOString(),todayParts=Object.fromEntries(new Intl.DateTimeFormat("en-US",{timeZone:rule.timezone||S.profile.timezone||"UTC",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now).filter(x=>x.type!=="literal").map(x=>[x.type,x.value])),today=todayParts.year+"-"+todayParts.month+"-"+todayParts.day;
  if(rule.pending_event)return manualCheck(e);
  if((rule.expires_at&&Date.parse(rule.expires_at)<=now.getTime())||(rule.expiry_date&&rule.expiry_date<today)){
    try{await updateAlert(a,{enabled:false,updated_at:nowIso,rule:{...rule,last_evaluated_at:nowIso,last_observed_value:price}});await loadAll();tab("alerts");status("The rule expired and was paused. No price source was checked.");}catch(err){status(err.message,true);}return;
  }
  if(!withinAlertWindow(rule,now)){
    try{await updateAlert(a,{updated_at:nowIso,rule:{...rule,last_evaluated_at:nowIso,last_observed_value:price}});await loadAll();tab("alerts");status("Outside the user-entered active window. The rule was not evaluated.");}catch(err){status(err.message,true);}return;
  }
  return manualCheck(e);
}
async function manualCheck(e){
  e.preventDefault();
  const a=S.alerts.find(x=>x.id===$("manualRule").value),price=N($("manualPrice").value);
  if(!a||!a.enabled||price===null)return status("Select an enabled rule and valid observed price.",true);
  let rule={...a.rule};
  const threshold=Number(rule.threshold),met=rule.operator==="price_above"?price>=threshold:price<=threshold,checkedAt=new Date().toISOString();
  try{
    if(rule.pending_event){
      const pending=rule.pending_event;
      await api("/rest/v1/alert_events?on_conflict=id",{method:"POST",headers:{Prefer:"resolution=ignore-duplicates,return=minimal"},body:{id:pending.id,user_id:S.user.id,alert_id:a.id,event_type:"price_threshold",market_id:rule.market_id,observed_value:pending.observed_value,threshold_value:pending.threshold_value,event_message:pending.event_message,delivery_channel:"in-app",triggered_at:pending.triggered_at,metadata:{source:"USER_ENTERED_OBSERVATION",expiry_date:rule.expiry_date,monitoring:"manual-browser-check"}}});
      await updateAlert(a,{last_triggered_at:pending.triggered_at,updated_at:checkedAt,rule:{...rule,last_condition_met:true,last_evaluated_at:checkedAt,last_observed_value:price,pending_event:null}});
      status("A previously interrupted threshold event was safely finalized.");
    }else if(met&&!rule.last_condition_met){
      const message=rule.market_id+" observed "+price+"; threshold "+(rule.operator==="price_above"?"above ":"below ")+threshold,pending={id:crypto.randomUUID(),observed_value:price,threshold_value:threshold,event_message:message,triggered_at:checkedAt};
      rule={...rule,pending_event:pending,last_evaluated_at:checkedAt,last_observed_value:price};
      const staged=await updateAlert(a,{updated_at:checkedAt,rule});
      await api("/rest/v1/alert_events?on_conflict=id",{method:"POST",headers:{Prefer:"resolution=ignore-duplicates,return=minimal"},body:{id:pending.id,user_id:S.user.id,alert_id:a.id,event_type:"price_threshold",market_id:rule.market_id,observed_value:price,threshold_value:threshold,event_message:message,delivery_channel:"in-app",triggered_at:checkedAt,metadata:{source:"USER_ENTERED_OBSERVATION",expiry_date:rule.expiry_date,monitoring:"manual-browser-check"}}});
      await updateAlert(staged,{last_triggered_at:checkedAt,updated_at:new Date().toISOString(),rule:{...staged.rule,last_condition_met:true,pending_event:null}});
      if("Notification" in window&&Notification.permission==="granted")new Notification("Finance Intelligence OS",{body:message});
      status("Manual threshold crossing stored once in the cloud alert history.");
    }else{
      await updateAlert(a,{updated_at:checkedAt,rule:{...rule,last_condition_met:met,last_evaluated_at:checkedAt,last_observed_value:price}});
      status(met?"Condition remains true; duplicate event suppressed until reset.":"Condition not met; alert is armed for the next manual check.");
    }
    await loadAll();tab("alerts");
  }catch(err){status(err.message,true);}
}
async function notifyPermission(){if(!("Notification" in window))return status("This browser does not support notifications.",true);const p=await Notification.requestPermission();$("notifyStatus").textContent="Browser notification permission: "+p;}
async function toggleAlert(id){const a=S.alerts.find(x=>x.id===id);if(!a)return;try{const rows=await api("/rest/v1/alert_rules?id=eq."+encodeURIComponent(id)+versionFilter(a),{method:"PATCH",headers:{Prefer:"return=representation"},body:{enabled:!a.enabled,updated_at:new Date().toISOString(),rule:{...a.rule,last_condition_met:false}}});requireUpdatedRow(rows,"Alert rule");await loadAll();tab("alerts");}catch(e){status(e.message,true);}}
async function removeAlert(id){if(!confirm("Delete this alert and its event history?"))return;try{await api("/rest/v1/alert_rules?id=eq."+encodeURIComponent(id),{method:"DELETE"});await loadAll();tab("alerts");}catch(e){status(e.message,true);}}
function renderAccount(){
const prefs=S.prefs.preferences||{};
$("tab-account").innerHTML="<div class='workspace-section-heading'><div><h3>Account & sync</h3><p>Manage profile, theme, timezone, account password and local-data migration.</p></div></div><div class='workspace-two-column'><article class='workspace-card'><h3>Profile settings</h3><form id='profileForm' class='account-form-grid'>"+field("Display name","profileName","text",S.profile.display_name||"", "",100)+field("Timezone","profileTimezone","text",S.profile.timezone||"Asia/Kolkata","Asia/Kolkata",80)+selectField("Theme","profileTheme",["system","light","dark"],S.prefs.theme||"system")+"<div class='form-wide'><button class='account-primary-button'>Save settings</button></div></form></article><article class='workspace-card'><h3>Change password</h3><form id='passwordForm' class='account-form-grid'>"+field("New password","passwordNew","password","","At least 8 characters",128)+"<div class='form-wide'><button class='account-secondary-button'>Update password</button></div></form><p class='small-muted'>Use a unique password. Supabase Auth updates the current signed-in account.</p></article></div><article class='workspace-card'><div class='section-headline'><h3>Import existing local data</h3><span class='cloud-count'>One-time per account/browser</span></div><p>Import this browser's old Finance OS watchlist, research notes and ICT Futures trade-journal entries into this account. Nothing is read until you choose import, and local originals are preserved. Repeat on other browsers only when they have different local data.</p><button class='account-primary-button' id='importLocal'>Import local watchlists, notes &amp; ICT trade journal</button><p id='importStatus' class='small-muted'>No local data is read until you choose this action.</p></article><article class='workspace-card'><h3>Cloud record counts</h3><div class='quick-metrics'><span>"+S.trades.length+" trades</span><span>"+S.lists.length+" watchlists</span><span>"+S.notes.length+" research notes</span><span>"+S.alerts.length+" alert rules</span></div><p class='small-muted'>Authenticated session is stored in the browser's local auth storage and refreshed through Supabase Auth. The existing Academy and Strategy Lab clients receive the same session key.</p><p class='small-muted'>The browser uses only the Supabase publishable key. All private rows use owner-scoped RLS. No service-role key is exposed.</p></article>";
$("tab-account").insertAdjacentHTML("beforeend","<article class='workspace-card'><h3>Delete account and private data</h3><p>This permanently deletes your Supabase account, journal and workspace rows, learning progress, backtests and private chart files. Export a backup first. Deletion requires your current password and a secure server function; the secret key is never sent to this browser.</p><form id='deleteAccountForm' class='account-form-grid'><label>Current password<input id='deletePassword' type='password' required autocomplete='current-password' maxlength='128'></label><label>Type DELETE to confirm<input id='deleteConfirm' type='text' required autocomplete='off' maxlength='16'></label><div class='form-wide'><button class='account-secondary-button danger'>Delete account and data</button></div></form><small id='deleteAccountNote' class='small-muted'>Deletion is available after the secure delete-account function is deployed and configured.</small></article>");
const deletionReady=cfg.accountDeletionEnabled===true,deleteButton=$("deleteAccountForm").querySelector("button"),deleteNote=$("deleteAccountNote");deleteButton.disabled=!deletionReady;if(!deletionReady)deleteNote.textContent="Account deletion stays disabled until the server function is deployed, secrets are configured and the workflow is verified with test accounts.";$("profileForm").addEventListener("submit",saveProfile);$("passwordForm").addEventListener("submit",changePassword);$("importLocal").addEventListener("click",importLocal);$("deleteAccountForm").addEventListener("submit",deleteAccount);
}
async function saveProfile(e){
  e.preventDefault();
  const name=$("profileName").value.trim(),timezone=$("profileTimezone").value.trim()||"Asia/Kolkata";
  try{new Intl.DateTimeFormat("en-US",{timeZone:timezone});}catch{return status("Enter a valid IANA timezone.",true);}
  const theme=$("profileTheme").value,now=new Date().toISOString(),profile={id:S.user.id,display_name:name||null,timezone,updated_at:now},preferences=Object.assign({},S.prefs.preferences||{},{theme}),prefs={user_id:S.user.id,theme,preferences,updated_at:now};
  try{
    if(S.profileExists){const rows=await api("/rest/v1/profiles?id=eq."+encodeURIComponent(S.user.id)+versionFilter(S.profile),{method:"PATCH",headers:{Prefer:"return=representation"},body:profile});requireUpdatedRow(rows,"Profile");}
    else{const rows=await api("/rest/v1/profiles",{method:"POST",headers:{Prefer:"return=representation"},body:profile});requireUpdatedRow(rows,"Profile");}
    if(S.prefsExists){const rows=await api("/rest/v1/user_preferences?user_id=eq."+encodeURIComponent(S.user.id)+versionFilter(S.prefs),{method:"PATCH",headers:{Prefer:"return=representation"},body:prefs});requireUpdatedRow(rows,"Preferences");}
    else{const rows=await api("/rest/v1/user_preferences",{method:"POST",headers:{Prefer:"return=representation"},body:prefs});requireUpdatedRow(rows,"Preferences");}
    await loadAll();tab("account");status("Profile settings saved.");
  }catch(e){status(e.message,true);}
}
async function changePassword(e){e.preventDefault();const password=$("passwordNew").value;if(password.length<8)return status("Password must be at least 8 characters.",true);try{await api("/auth/v1/user",{method:"PUT",body:{password}});$("passwordNew").value="";status("Password updated.");}catch(e){status(e.message,true);}}
async function deleteAccount(e){e.preventDefault();if(cfg.accountDeletionEnabled!==true)return status("Account deletion is not enabled until the server workflow is deployed and verified.",true);if(!S.user?.email)return status("Account deletion requires an email/password account.",true);if($("deleteConfirm").value.trim()!=="DELETE")return status("Type DELETE to confirm account removal.",true);const password=$("deletePassword").value,button=$("deleteAccountForm").querySelector("button");if(!password)return status("Enter your current password to confirm.",true);if(!confirm("Delete this account and all cloud records and private chart files? This cannot be undone."))return;button.disabled=true;try{const verified=await api("/auth/v1/token?grant_type=password",{auth:false,method:"POST",body:{email:S.user.email,password}});if(!verified?.access_token||verified.user?.id!==S.user.id)throw new Error("The current password could not be verified for this account.");await api("/functions/v1/delete-account",{auth:false,method:"POST",headers:{Authorization:"Bearer "+verified.access_token},body:{confirm:"DELETE_MY_ACCOUNT"}});saveSession(null);S.user=null;loginView();root.innerHTML="<section class='content-section'><h2>Account deleted</h2><p>Your account deletion request completed. Browser-only legacy source data remains on this device unless you remove it separately.</p></section>";}catch(err){status(err.message,true);}finally{$("deletePassword")&&($("deletePassword").value="");if(button.isConnected)button.disabled=false;}}
let importingLegacyOwner;
async function importLocal(){
const owner=S.user?.id;
if(!owner||importingLegacyOwner===owner)return;
const marker="fios.p5.imported."+owner,el=$("importStatus");
const ensureOwner=()=>{if(S.user?.id!==owner)throw new Error("Account session changed.");};if(localStorage.getItem(marker)){el.textContent="This browser has already completed the legacy import for this account.";return;}
let watch=[],notes=[],legacyTrades=[];try{watch=JSON.parse(localStorage.getItem("fios.v2.watchlist")||"[]");}catch{}try{notes=JSON.parse(localStorage.getItem("fios.v2.journal")||"[]");}catch{}try{legacyTrades=JSON.parse(localStorage.getItem("ictfos.journal.v1")||"[]");}catch{}if(!Array.isArray(watch))watch=[];if(!Array.isArray(notes))notes=[];if(!Array.isArray(legacyTrades))legacyTrades=[];if(!watch.length&&!notes.length&&!legacyTrades.length){el.textContent="No legacy watchlists, research notes or ICT trade-journal entries were found in this browser.";return;}
importingLegacyOwner=owner;$("importLocal").disabled=true;el.textContent="Importing local records…";
try{
await loadAll();ensureOwner();
let addedItems=0,addedNotes=0,addedTrades=0;
if(watch.length){let list=S.lists.find(x=>x.name==="Imported from this browser");if(!list){const made=await api("/rest/v1/watchlists?select=id",{method:"POST",headers:{Prefer:"return=representation"},body:{user_id:owner,name:"Imported from this browser"}});list=made[0];}
const existing=new Set(S.items.filter(x=>x.watchlist_id===list.id).map(x=>x.market_id)),items=[];
watch.slice(0,100).forEach((w,i)=>{w=w||{};const market=String(w.symbol||w.id||w.query||w.label||"").trim().slice(0,120);if(!market||existing.has(market))return;existing.add(market);items.push({user_id:owner,watchlist_id:list.id,market_id:market,note:[w.label,w.group,w.query].filter(Boolean).join(" · ").slice(0,500),sort_order:i});});
for(let i=0;i<items.length;i+=100){ensureOwner();await api("/rest/v1/watchlist_items?on_conflict=watchlist_id,market_id",{method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},body:items.slice(i,i+100)});addedItems+=items.slice(i,i+100).length;}}
if(notes.length){const batch=notes.slice(0,1000).map((n,i)=>({user_id:owner,legacy_id:String(n.id||"legacy-"+i),market:String(n.market||"Unclassified").slice(0,120),horizon:String(n.horizon||"").slice(0,50),bias:String(n.bias||"").slice(0,80),confidence:String(n.confidence||"").slice(0,30),thesis:String(n.thesis||"Legacy note").slice(0,5000),invalidation:String(n.invalidation||"").slice(0,1000)||null,evidence_url:URLSAFE(n.evidenceUrl)||null,metadata:{source:"fios.v2.journal",original_created_at:n.createdAt||null}}));for(let i=0;i<batch.length;i+=100){ensureOwner();await api("/rest/v1/research_notes?on_conflict=user_id,legacy_id",{method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},body:batch.slice(i,i+100)});addedNotes+=batch.slice(i,i+100).length;}}
if(legacyTrades.length){
const trades=legacyTrades.slice(0,1000).map((t,i)=>{
t=t||{};const side=String(t.direction||"").toLowerCase();if(!["long","short"].includes(side))return null;
const id=String(t.id||("legacy-ict-"+i));
const opened=Date.parse(t.date||"");const notes=[t.session?"Session: "+t.session:"",t.trigger?"Trigger: "+t.trigger:"",t.notes||""].filter(Boolean).join("\\n").slice(0,5000);
return {user_id:owner,legacy_id:id,market_id:String(t.market||"UNKNOWN").slice(0,80),side,setup_name:String(t.model||"Legacy ICT journal").slice(0,120),
entry_price:N(t.entry),stop_price:N(t.stop),exit_price:null,quantity:null,gross_pnl:null,fees:null,net_pnl:null,r_multiple:N(t.result),
opened_at:Number.isFinite(opened)?new Date(opened).toISOString():null,closed_at:null,notes,
evidence:{legacy_source:"ictfos.journal.v1",legacy_local_id:id,legacy_date:t.date||null}};
}).filter(Boolean);
for(let i=0;i<trades.length;i+=100){ensureOwner();const inserted=await api("/rest/v1/journal_trades?on_conflict=user_id,legacy_id",{method:"POST",headers:{Prefer:"resolution=ignore-duplicates,return=representation"},body:trades.slice(i,i+100)});addedTrades+=Array.isArray(inserted)?inserted.length:0;}
}
ensureOwner();localStorage.setItem(marker,new Date().toISOString());await loadAll();ensureOwner();tab("account");
$("importStatus").textContent="Imported "+addedItems+" watchlist item(s), "+addedNotes+" research note(s) and "+addedTrades+" ICT journal trade(s). Local originals were preserved.";
}catch(e){
  if(S.user?.id===owner){
    await loadAll().catch(()=>{});
    if(S.user?.id===owner)$("importStatus").textContent="Import interrupted: "+e.message+". Local data is unchanged; retry after resolving the issue.";
  }
}finally{
  if(importingLegacyOwner===owner)importingLegacyOwner=null;
  if(S.user?.id===owner&&$("importLocal"))$("importLocal").disabled=false;
}}
async function exportRows(table){const owner=table==="profiles"?"id":"user_id",sort=table==="user_preferences"?"user_id":"id",rows=[],pageSize=500;let offset=0,total=null;for(;;){const params={select:"*",order:sort+".asc"};params[owner]="eq."+S.user.id;const response=await authenticatedFetch(BASE+query(table,params),{headers:{"Range-Unit":"items",Range:offset+"-"+(offset+pageSize-1),Prefer:"count=exact"}}),batch=await response.json();if(!Array.isArray(batch))throw new Error("Export could not read "+table+".");const range=response.headers.get("content-range"),match=range&&range.match(/\/(\d+|\*)$/);if(!match||match[1]==="*")throw new Error("Supabase did not confirm exact row counts; export stopped to avoid a partial backup.");total=Number(match[1]);rows.push(...batch);if(total!==null&&rows.length>=total)break;if(!batch.length)break;if(batch.length<pageSize&&total===null)break;offset+=batch.length;}if(total!==null&&rows.length!==total)throw new Error("Export pagination was incomplete for "+table+" ("+rows.length+" of "+total+").");return rows;}
async function listPrivateAttachmentPaths(){const found=[],seen=new Set();async function visit(prefix,depth){if(depth>24||seen.has(prefix))throw new Error("Attachment folders could not be safely traversed.");seen.add(prefix);for(let offset=0;;offset+=100){const response=await authenticatedFetch(BASE+"/storage/v1/object/list/journal-attachments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prefix,limit:100,offset,sortBy:{column:"name",order:"asc"}})}),items=await response.json();if(!Array.isArray(items))throw new Error("Private attachment listing was invalid.");for(const item of items){const path=prefix+"/"+String(item.name||"");if(!item.name||!path.startsWith(S.user.id+"/"))throw new Error("Attachment ownership could not be verified.");if(item.id===null)await visit(path,depth+1);else if(item.id)found.push({path,metadata:item.metadata||{}});else throw new Error("An attachment could not be safely classified.");}if(items.length<100)break;}}await visit(S.user.id,0);return found;}
function encodeBase64(bytes){let binary="";for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,Math.min(i+32768,bytes.length)));return btoa(binary);}
function localValue(key,fallback){try{return JSON.parse(localStorage.getItem(key)||JSON.stringify(fallback));}catch{return fallback;}}
async function backup(){const button=$("exportBackup");if(button)button.disabled=true;try{const exportedAt=new Date().toISOString(),tables={};for(const table of ["profiles","user_preferences","journal_trades","watchlists","watchlist_items","research_notes","alert_rules","alert_events","lesson_progress","user_events","strategy_backtests","strategy_backtest_trades"])tables[table]=await exportRows(table);const attachments=await listPrivateAttachmentPaths(),nameByPath=new Map(tables.journal_trades.flatMap(t=>(t.evidence?.attachments||[]).map(f=>[f.path,f.name]))),attachmentFiles=[];let bytesTotal=0;for(const file of attachments){const url=BASE+"/storage/v1/object/authenticated/journal-attachments/"+file.path.split("/").map(encodeURIComponent).join("/"),blob=await(await authenticatedFetch(url)).blob();bytesTotal+=blob.size;if(bytesTotal>50*1024*1024)throw new Error("Private chart files exceed the 50 MB JSON export limit. Remove or export fewer attachments before trying again.");attachmentFiles.push({path:file.path,name:nameByPath.get(file.path)||file.path.split("/").pop(),mimeType:blob.type||file.metadata.mimetype||"application/octet-stream",size:blob.size,encoding:"base64",data:encodeBase64(new Uint8Array(await blob.arrayBuffer()))});}const data={schemaVersion:2,exportedAt,account:{email:S.user?.email||null},consistentSnapshot:false,tables:{profiles:tables.profiles,userPreferences:tables.user_preferences,journalTrades:tables.journal_trades,watchlists:tables.watchlists,watchlistItems:tables.watchlist_items,researchNotes:tables.research_notes,alertRules:tables.alert_rules,alertEvents:tables.alert_events,lessonProgress:tables.lesson_progress,userEvents:tables.user_events,strategyBacktests:tables.strategy_backtests,strategyBacktestTrades:tables.strategy_backtest_trades},privateAttachments:attachmentFiles,localBrowserData:{academyProgress:localValue("ictfos.academy.progress.v2",{}),legacyAcademyCompletion:localValue("ictfos.academy.done.v1",[]),legacyWatchlist:localValue("fios.v2.watchlist",[]),legacyResearchNotes:localValue("fios.v2.journal",[]),legacyIctTradeJournal:localValue("ictfos.journal.v1",[]),legacyImportCompletedAt:localStorage.getItem("fios.p5.imported."+S.user.id)||null},exportNotes:["Cloud rows are paginated through the signed-in account's RLS scope.","Each table is read separately; changes made during export may produce a mixed-time snapshot.","Private chart files are embedded as base64. Browser-only legacy source records are included for this device."]};const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="finance-intelligence-os-backup-"+new Date().toISOString().slice(0,10)+".json";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);status("Full cloud and this-browser backup exported, including lesson progress and private chart files.");}catch(e){status(e.message,true);}finally{if(button)button.disabled=false;}}
async function logout(){if(!confirm("Sign out of this account on this browser?"))return;try{await api("/auth/v1/logout",{method:"POST"});}catch{}saveSession(null);S.user=null;loginView();}
function render(){
  $("identity").textContent = "Signed in";
  accountHome?.update({trades:S.trades,lists:S.lists,notes:S.notes,timezone:S.profile.timezone,theme:S.prefs.theme});
  renderOverview();renderTrades();renderLists();renderNotes();renderAlerts();renderAccount();tab(S.tab);
}
async function openWorkspace(){await userCheck();shell();await loadAll();restoreAccountLocation();}
async function boot(){if(!BASE||!KEY){status("Cloud account sign-in is unavailable in this build.",true);return;}S.session=readSession();if(!S.session?.access_token){loginView();return;}try{await refresh(false);await openWorkspace();}catch(e){saveSession(null);loginView();status("Session could not be restored: "+e.message,true);}}
root.addEventListener("input",event=>{
  const form=event.target.closest("form");
  if(form && form.id!=="authForm")form.dataset.unsaved="true";
});
window.addEventListener("storage",event=>{
  if(event.key!==SESSION_KEY||!S.user)return;
  if(event.newValue!==null){
    let session;
    try{session=JSON.parse(event.newValue);}catch{}
    if(!session?.access_token||session.access_token===S.session?.access_token)return;
    S.user=null;
    S.session=session;
    loginView();
    openWorkspace().catch(error=>status(error.message,true));
    return;
  }
  saveSession(null);
  S.user=null;
  S.tab="overview";
  S.editTrade=S.editItem=S.editNote=null;
  S.trades=[];S.lists=[];S.items=[];S.notes=[];S.alerts=[];S.events=[];
  loginView();
  status("Signed out in another tab.");
});
root.addEventListener("click",event=>{
  const target=event.target.closest(".account-home a");
  if(!target||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||
      target.origin!==location.origin||target.pathname!=="/account/"||!target.hash)return;
  event.preventDefault();
  pushAccountFragment(target.hash);
  restoreAccountLocation();
});
window.addEventListener("hashchange",restoreAccountLocation);
window.addEventListener("pagehide",()=>{void currentTradeDraft?.flush();});
boot();
})();
