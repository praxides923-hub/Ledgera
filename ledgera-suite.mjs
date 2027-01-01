/* Ledgera Business Suite: cloud-backed records for the 12 business systems. */
(() => {
  "use strict";
  const BASE = "https://dsgbcajhoyinolpawida.supabase.co";
  const KEY = "sb_publishable_7EFN1YAGtWarl2j0erpdWA_RxIZGMYQ";
  const SESSION_KEY = "ledgera_supabase_session_v1";
  const modules = [
    ["crm","Customer & CRM","Contacts, customer profiles and follow-ups"],
    ["marketing","Marketing & Growth","Campaigns, referrals and growth activities"],
    ["sales","Sales Engine","Leads, opportunities, quotes and pipeline"],
    ["service","Customer Service","Support cases, requests and service recovery"],
    ["projects","Projects & Delivery","Bookings, tasks, milestones and delivery"],
    ["finance","Finance & Payments","Invoices, expenses, collections and reconciliation notes"],
    ["inventory","Inventory & Procurement","Products, stock checks, suppliers and purchase orders"],
    ["analytics","Analytics & Intelligence","Business findings, KPIs and review notes"],
    ["automation","Automation & AI","Rules, triggers and approval-gated automation drafts"],
    ["people","People & Workforce","Workers, assignments and commission records"],
    ["integrations","Integrations","Provider connection plans and setup status"],
    ["builder","Business Builder","Service catalogue, packages and launch decisions"]
  ];
  const el = (tag, text) => { const n=document.createElement(tag); if(text!==undefined)n.textContent=String(text); return n; };
  const style = el("style");
  style.textContent = `
  #ledgeraSuite{margin:20px 0;padding:18px;background:#fff;border:1px solid #d9cbd0;border-radius:14px;color:#2b2025}
  #ledgeraSuite *{box-sizing:border-box}
  #ledgeraSuite .suite-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap}
  #ledgeraSuite h2{margin:0 0 5px;color:#421629}#ledgeraSuite p{margin:4px 0;color:#776a70}
  #ledgeraSuite .suite-tabs{display:flex;gap:6px;overflow:auto;padding:12px 0;border-bottom:1px solid #eadfe3}
  #ledgeraSuite button,#ledgeraSuite input,#ledgeraSuite select,#ledgeraSuite textarea{font:inherit;border:1px solid #ddcfd4;border-radius:8px;padding:9px;background:#fff;color:#2b2025;max-width:100%}
  #ledgeraSuite button{cursor:pointer;white-space:nowrap}
  #ledgeraSuite button.primary{background:#421629;color:#fff;border-color:#421629}
  #ledgeraSuite button.active{background:#f3e8ec;border-color:#8c5269;color:#421629;font-weight:700}
  #ledgeraSuite .suite-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(260px,.85fr);gap:14px;margin-top:14px}
  #ledgeraSuite .suite-card{border:1px solid #eadfe3;border-radius:11px;padding:13px;min-width:0}
  #ledgeraSuite .suite-form{display:grid;gap:9px}
  #ledgeraSuite .suite-form label{display:grid;gap:5px;font-size:12px;color:#776a70}
  #ledgeraSuite textarea{min-height:90px;resize:vertical}
  #ledgeraSuite .suite-record{border-top:1px solid #eee5e8;padding:11px 0;display:flex;justify-content:space-between;gap:10px;align-items:flex-start}
  #ledgeraSuite .suite-record:first-child{border-top:0}
  #ledgeraSuite .suite-record strong{display:block;color:#421629}
  #ledgeraSuite .suite-record small{display:block;color:#776a70;margin-top:4px;overflow-wrap:anywhere}
  #ledgeraSuite .suite-actions{display:flex;gap:5px;flex-wrap:wrap}
  #ledgeraSuite .suite-status{font-size:11px;padding:4px 7px;border-radius:20px;background:#f4edf0;white-space:nowrap}
  #ledgeraSuite .suite-message{padding:10px;background:#f8f3f5;border-radius:8px;margin:10px 0;font-size:12px}
  #ledgeraSuite .suite-toolbar{display:flex;gap:7px;flex-wrap:wrap;align-items:center;margin-top:10px}
  #ledgeraSuite .suite-toolbar input{flex:1;min-width:160px}
  @media(max-width:760px){#ledgeraSuite{padding:12px}#ledgeraSuite .suite-grid{grid-template-columns:1fr}#ledgeraSuite .suite-record{flex-direction:column}}
  `;
  document.head.append(style);
  const host = document.querySelector(".content");
  const nav = document.querySelector(".nav");
  if (!host || !nav || document.getElementById("ledgeraSuite")) return;
  const suiteNav = el("button","✣  Business Suite");
  suiteNav.dataset.page="suite";
  nav.append(suiteNav);
  const section=el("section");section.id="suite";section.className="section";
  section.innerHTML = `
    <div id="ledgeraSuite">
      <div class="suite-head"><div><div style="font-size:10px;letter-spacing:1.5px;color:#9b7750;font-weight:800">LEDGERA BUSINESS OS</div><h2>Unified Business Suite</h2><p>One workspace for all 12 operating systems. Records save to your protected cloud workspace.</p></div><span class="suite-status">Cloud records · sign-in required</span></div>
      <div class="suite-toolbar"><select id="lsOrg" aria-label="Business workspace"><option value="">Load your workspaces</option></select><input id="lsNewOrg" placeholder="New business workspace name"><button class="primary" id="lsCreateOrg">Create workspace</button></div>
      <div class="suite-message" id="lsStatus" role="status">Checking your Ledgera sign-in…</div>
      <div class="suite-tabs" id="lsTabs" aria-label="Business systems"></div>
      <div class="suite-grid">
        <div class="suite-card"><div class="suite-head"><div><h3 id="lsModuleTitle">Customer & CRM</h3><p id="lsModuleDesc">Contacts and customer follow-ups</p></div><button id="lsReload">↻ Refresh</button></div><div class="suite-toolbar"><input id="lsSearch" placeholder="Search this system…"><select id="lsFilter"><option value="">All statuses</option><option>open</option><option>in_progress</option><option>waiting</option><option>review</option><option>approved</option><option>completed</option><option>cancelled</option></select></div><div id="lsRecords" style="margin-top:10px"></div></div>
        <div class="suite-card"><h3>Create or update a record</h3><p>Use this simple form for the selected business system.</p><form class="suite-form" id="lsForm"><label>Record title<input id="lsTitle" maxlength="200" required placeholder="e.g. Follow up with customer"></label><label>Status<select id="lsStatus"><option value="open">Open</option><option value="in_progress">In progress</option><option value="waiting">Waiting</option><option value="review">Needs review</option><option value="approved">Approved</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></label><label>Due date<input id="lsDue" type="date"></label><label>Details<textarea id="lsDetails" maxlength="5000" placeholder="Add notes, amount, contact details, next step or supporting context."></textarea></label><button class="primary" type="submit">Save to cloud</button><button type="button" id="lsCancelEdit" hidden>Cancel edit</button></form></div>
      </div>
      <p style="font-size:11px;margin-top:12px">External provider actions remain approval-gated until the relevant provider is connected. This workspace does not pretend that messages, payments or third-party syncs have been sent.</p>
    </div>`;
  host.append(section);
  const q=id=>section.querySelector("#"+id);
  let active="crm", orgId="", records=[], editing=null;
  const safeSession=()=>{try{const s=JSON.parse(sessionStorage.getItem(SESSION_KEY)||"null");return s&&s.access_token&&s.expires_at*1000>Date.now()?s:null}catch{return null}};
  async function api(path, opts={}) {
    const s=safeSession(); if(!s) throw Error("Sign in on the main Ledgera workspace, then refresh this page.");
    const res=await fetch(BASE+path,{...opts,headers:{apikey:KEY,Authorization:"Bearer "+s.access_token,"Content-Type":"application/json",...(opts.headers||{})}});
    const raw=await res.text(); let data; try{data=raw?JSON.parse(raw):null}catch{data=raw}
    if(!res.ok) throw Error(data?.message||data?.error_description||data?.hint||"Cloud request failed ("+res.status+").");
    return data;
  }
  function message(t){q("lsStatus").textContent=t}
  function switchToSuite(){
    document.querySelectorAll(".section").forEach(x=>x.classList.toggle("active",x===section));
    document.querySelectorAll(".nav button").forEach(x=>x.classList.toggle("active",x===suiteNav));
    document.getElementById("pageTitle").textContent="Unified Business Suite";
    document.getElementById("crumbTitle").textContent="Business Suite";
    window.scrollTo({top:0,behavior:"smooth"});
  }
  suiteNav.onclick=switchToSuite;
  function drawTabs(){
    q("lsTabs").replaceChildren();
    for(const [id,name,desc] of modules){const b=el("button",name);b.type="button";b.className=id===active?"active":"";b.onclick=()=>{active=id;editing=null;q("lsTitle").value="";q("lsDetails").value="";drawTabs();drawRecords();};q("lsTabs").append(b);}
    const m=modules.find(x=>x[0]===active);q("lsModuleTitle").textContent=m[1];q("lsModuleDesc").textContent=m[2];
  }
  function drawRecords(){
    const target=q("lsRecords");target.replaceChildren();
    const term=q("lsSearch").value.trim().toLowerCase(), filter=q("lsFilter").value;
    const list=records.filter(r=>(!filter||r.status===filter)&&(!term||(r.title+" "+JSON.stringify(r.data||{})).toLowerCase().includes(term)));
    if(!list.length){target.append(el("p","No saved records in this system yet. Add the first record using the form."));return;}
    for(const r of list){
      const row=el("div");row.className="suite-record";
      const left=el("div");left.append(el("strong",r.title),el("small",(r.due_at?"Due "+new Date(r.due_at).toLocaleDateString():"No due date")+" · Updated "+new Date(r.updated_at).toLocaleString()));
      if(r.data?.details)left.append(el("small",r.data.details));
      const right=el("div");right.className="suite-actions";right.append(el("span",r.status.replace("_"," ")));right.lastChild.className="suite-status";
      const edit=el("button","Edit");edit.onclick=()=>{editing=r;q("lsTitle").value=r.title;q("lsStatus").value=r.status;q("lsDue").value=r.due_at?r.due_at.slice(0,10):"";q("lsDetails").value=r.data?.details||"";q("lsForm").scrollIntoView({behavior:"smooth",block:"center"});};
      const done=el("button",r.status==="completed"?"Reopen":"Complete");done.onclick=async()=>{try{await api("/rest/v1/ledgera_records?id=eq."+r.id,{method:"PATCH",headers:{"Prefer":"return=minimal"},body:JSON.stringify({status:r.status==="completed"?"open":"completed",updated_at:new Date().toISOString()})});await loadRecords();message("Record status updated.");}catch(e){message(e.message)}};
      right.append(edit,done);row.append(left,right);target.append(row);
    }
  }
  async function loadRecords(){
    if(!orgId){records=[];drawRecords();return}
    const data=await api("/rest/v1/ledgera_records?select=id,module,title,status,due_at,data,updated_at&organization_id=eq."+encodeURIComponent(orgId)+"&module=eq."+active+"&order=updated_at.desc&limit=100");
    records=data||[];drawRecords();message(records.length+" cloud record(s) loaded for "+(modules.find(x=>x[0]===active)?.[1]||active)+".");
  }
  async function loadOrgs(){
    const data=await api("/rest/v1/organizations?select=id,name&order=created_at.asc");
    q("lsOrg").replaceChildren();
    for(const o of data){const opt=el("option",o.name);opt.value=o.id;q("lsOrg").append(opt);}
    if(data.length){orgId=data[0].id;q("lsOrg").value=orgId;await loadRecords();}
    else {orgId="";message("No business workspace exists yet. Create one here to activate the cloud-backed systems.");drawRecords();}
    message(data.length?data.length+" workspace(s) available. Records are private to authorised team members.":"Create your first workspace to begin.");
  }
  q("lsCreateOrg").onclick=async()=>{const name=q("lsNewOrg").value.trim();if(!name){message("Enter a workspace name first.");return}try{const rows=await api("/rest/v1/organizations",{method:"POST",headers:{"Prefer":"return=representation"},body:JSON.stringify({name})});q("lsNewOrg").value="";await loadOrgs();if(rows?.[0]){orgId=rows[0].id;q("lsOrg").value=orgId;await loadRecords()}message("Workspace created. Your systems are ready for records.");}catch(e){message(e.message)}};
  q("lsOrg").onchange=async()=>{orgId=q("lsOrg").value;try{await loadRecords()}catch(e){message(e.message)}};
  q("lsReload").onclick=async()=>{try{await loadRecords()}catch(e){message(e.message)}};
  q("lsSearch").oninput=drawRecords;q("lsFilter").onchange=drawRecords;
  q("lsCancelEdit").onclick=()=>{editing=null;q("lsForm").reset();q("lsCancelEdit").hidden=true};
  q("lsForm").onsubmit=async e=>{
    e.preventDefault();if(!orgId){message("Create or select a workspace first.");return}
    const payload={organization_id:orgId,module:active,record_type:active,title:q("lsTitle").value.trim(),status:q("lsStatus").value,due_at:q("lsDue").value?new Date(q("lsDue").value+"T12:00:00").toISOString():null,data:{details:q("lsDetails").value.trim()},updated_at:new Date().toISOString()};
    if(!payload.title){message("Enter a record title.");return}
    try{
      if(editing){await api("/rest/v1/ledgera_records?id=eq."+editing.id,{method:"PATCH",headers:{"Prefer":"return=minimal"},body:JSON.stringify({title:payload.title,status:payload.status,due_at:payload.due_at,data:payload.data,updated_at:payload.updated_at})});}
      else {await api("/rest/v1/ledgera_records",{method:"POST",headers:{"Prefer":"return=minimal"},body:JSON.stringify(payload)});}
      editing=null;q("lsForm").reset();q("lsCancelEdit").hidden=true;await loadRecords();message("Saved successfully to your Ledgera cloud workspace.");
    }catch(err){message(err.message)}
  };
  drawTabs();
  try{if(!safeSession())message("Sign in on the main Ledgera page first. Your saved records will sync across devices.");else await loadOrgs();}
  catch(e){message(e.message)}
})();
