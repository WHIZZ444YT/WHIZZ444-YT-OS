import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const path = new URL("../assets/research-automation.js", import.meta.url);
const context = vm.createContext({window:{},document:{getElementById:()=>null}});
vm.runInContext(fs.readFileSync(path,"utf8"), context);
const {buildDigest} = context.window.FinanceResearchAutomation;
const plain = value => JSON.parse(JSON.stringify(value));
test("report counts only known freshness and never invents unavailable data", () => {
  const now = new Date("2026-12-18T12:00:00Z");
  const digest = plain(buildDigest({edge:{ok:true},complete:true,now,datasets:[
    {id:"cftc", health:{status:"fresh",freshness:"fresh",successAt:"2026-12-18T10:00:00Z"}},
    {id:"bls",health:{status:"stale",freshness:"stale",retryAt:"2026-12-18T12:30:00Z"}},
    {id:"eia",health:{status:"configured",freshness:"unknown"}},
    {id:"cme",health:{status:"reference-only",freshness:"unknown"}}
  ]}));
  assert.equal(digest.freshOrPartial,1);
  assert.equal(digest.gateway,"responding");
  assert.equal(digest.totalDatasets,4);
  assert.deepEqual(digest.attention,["bls"]);
  assert.equal(digest.rows[1].retryAfter,"2026-12-18T12:30:00.000Z");
  assert.equal(digest.coverage,"complete-status-responses");
  const unavailable = plain(buildDigest());
  assert.equal(unavailable.coverage,"unavailable");
  assert.equal(unavailable.gateway,"unavailable");
  assert.equal(unavailable.totalDatasets,0);
});
test("report sanitizes untrusted fields, bounds duplicates and excludes private data", () => {
  const digest=plain(buildDigest({datasets:[
    {id:"<script>",health:{status:"fresh",freshness:"fresh"}},
    {id:"cftc",title:"secret",health:{status:"invented",freshness:"invented",successAt:"private"}},
    {id:"cftc",health:{status:"fresh",freshness:"fresh"}},
    {id:"bls",health:{status:"partial",freshness:"partial",asOf:"2026-12-17",lastError:"private"}}
  ]}));
  assert.equal(digest.totalDatasets,2);
  assert.equal(digest.freshOrPartial,1);
  assert.equal(digest.coverage,"partial-status-responses");
  assert.equal(digest.rows[0].status,"unknown");
  assert.equal(digest.rows[0].lastSuccessfulRetrieval,null);
  assert.equal(digest.rows[1].observationDate,"2026-12-17");
  assert.doesNotMatch(JSON.stringify(digest),/secret|script|private/);
});
test("n8n template imports inactive with fixed, public GETs and disabled credential-only AI", () => {
  const wf=JSON.parse(fs.readFileSync(new URL("../assets/finance-health-n8n.json",import.meta.url)));
  assert.equal(wf.active,false);
  assert.equal(wf.settings.timezone,"Asia/Kolkata");
  const http=wf.nodes.filter(n=>n.type==="n8n-nodes-base.httpRequest");
  assert.equal(http.length,5);
  for(const n of http.slice(0,4)){
    assert.equal(n.parameters.method??"GET","GET");
    assert.equal(new URL(n.parameters.url).host,"finance-intelligence-os-edge.finance-intelligence-os.workers.dev");
    assert.equal(n.credentials,undefined);
  }
  const ai=http.at(-1);
  assert.equal(ai.disabled,true);
  assert.equal(ai.parameters.url,"https://api.openai.com/v1/responses");
  assert.equal(ai.parameters.genericAuthType,"httpHeaderAuth");
  assert.equal(ai.credentials,undefined);
  assert.match(ai.parameters.jsonBody,/YOUR_APPROVED_MODEL/);
  assert.match(ai.parameters.jsonBody,/store:false/);
  const code=wf.nodes.find(n=>n.name==="Public status report").parameters.jsCode;
  const responses={"Gateway health":{statusCode:200,body:{ok:true}},
     "Provider registry":{statusCode:200,body:{providers:[{id:"gdelt-doc",state:{status:"stale",lastError:"private raw"}},{id:"<bad>",state:{status:"fresh"}}]}},
     "Economic provider status":{statusCode:503,body:{providers:[{id:"fake",state:{status:"fresh"}}]}},
     "Market data status":{statusCode:200,body:{ok:true}}};
  const result=Function("$",code)(name=>({first:()=>({json:responses[name]})}))[0].json;
  assert.equal(result.gateway,"responding");
  assert.equal(result.coverage,"partial-or-unavailable");
  assert.equal(result.attentionCount,1);
  assert.equal(result.providerRecords,1);
  assert.doesNotMatch(JSON.stringify(result),/private raw|fake|<bad>/);
});
test("in-app monitor polls only when explicitly enabled, visible, and idle", () => {
  let callbacks=[],intervalCleared=0,requests=0;
  const nodes=new Map();
  const get=id=>{
    if(!nodes.has(id)) nodes.set(id,{handlers:{},checked:false,disabled:false,textContent:"",
      addEventListener(t,fn){this.handlers[t]=fn;},click(){requests++;}});
    return nodes.get(id);
  };
  const document={getElementById:get,visibilityState:"visible"};
  const browser=vm.createContext({window:{addEventListener(){}},document,
    setInterval(fn,ms){assert.equal(ms,15*60*1000);callbacks.push(fn);return callbacks.length;},
    clearInterval(){intervalCleared++;}});
  vm.runInContext(fs.readFileSync(path,"utf8"),browser);
  const monitor=get("automationAutoCheck");
  assert.equal(callbacks.length,0);
  monitor.checked=true;monitor.handlers.change();
  assert.equal(callbacks.length,1);
  document.visibilityState="hidden";callbacks[0]();assert.equal(requests,0);
  document.visibilityState="visible";get("healthRefresh").disabled=true;
  callbacks[0]();assert.equal(requests,0);
  get("healthRefresh").disabled=false;callbacks[0]();assert.equal(requests,1);
  browser.window.FinanceResearchAutomation.setChecking(true);
  assert.equal(get("automationRun").disabled,true);
  browser.window.FinanceResearchAutomation.setChecking(false);
  assert.equal(get("automationRun").disabled,false);
  monitor.checked=false;monitor.handlers.change();assert.equal(intervalCleared,1);
  browser.window.FinanceResearchAutomation.setChecking(false,false);
  assert.equal(monitor.disabled,true);
  assert.equal(get("automationRun").disabled,true);
});

test("source history distinguishes partial responses, failures and an unconfigured gateway", () => {
  const nodes = new Map();
  const createElement = () => ({
    children: [], dataset: {}, addEventListener() {},
    append(...items) { this.children.push(...items); },
    prepend(item) { this.children.unshift(item); },
    replaceChildren() { this.children = []; },
    get childElementCount() { return this.children.length; },
    get lastElementChild() { return {remove: () => this.children.pop()}; }
  });
  const getElementById = id => {
    if (!nodes.has(id)) nodes.set(id, createElement());
    return nodes.get(id);
  };
  const browser = vm.createContext({document:{createElement,getElementById},window:{addEventListener(){}}});
  vm.runInContext(fs.readFileSync(path,"utf8"),browser);
  const {render} = browser.window.FinanceResearchAutomation;
  const runs = getElementById("automationRuns").children;
  render({configured:false});
  assert.equal(runs.length,0);
  assert.equal(getElementById("automationExport").disabled,true);
  const data = {edge:{ok:true},complete:true,datasets:[{id:"cftc",health:{status:"stale"}}]};
  render(data);
  assert.equal(runs[0].children[1].textContent,"Complete");
  assert.match(runs[0].children[2].textContent,/1 flagged/);
  const last = getElementById("automationLastComplete").textContent;
  assert.match(last,/IST$/);
  render({...data,complete:false});
  assert.equal(runs[0].children[1].textContent,"Partial");
  for (let i=0;i<10;i++) render();
  assert.equal(runs.length,10);
  assert.match(runs[0].children[0],/^Check 12 /);
  assert.equal(runs[0].children[1].textContent,"Unavailable");
  assert.equal(getElementById("automationLastComplete").textContent,last);
});
