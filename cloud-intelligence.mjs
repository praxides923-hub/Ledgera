/* Ledgera cloud intelligence UI. Uses the existing authenticated session. */
const base="https://dsgbcajhoyinolpawida.supabase.co";
const key="sb_publishable_7EFN1YAGtWarl2j0erpdWA_RxIZGMYQ";
const storage="ledgera_supabase_session_v1";
function session(){try{const s=JSON.parse(sessionStorage.getItem(storage)||"null");return s&&s.expires_at*1000>Date.now()+30000?s:null;}catch{return null;}}
function node(tag,text){const e=document.createElement(tag);if(text!==undefined)e.textContent=String(text);return e;}
function button(text,fn){const b=node("button",text);b.type="button";b.onclick=()=>{b.disabled=true;Promise.resolve().then(fn).catch(e=>status(e.message)).finally(()=>b.disabled=false);};return b;}
let status=()=>{};
async function request(path,options={}){const s=session();if(!s)throw Error("Sign in again using Ledgera Cloud Backend.");const r=await fetch(base+path,{...options,headers:{apikey:key,Authorization:"Bearer "+s.access_token,"Content-Type":"application/json",...(options.headers||{})}});const data=await r.json();if(!r.ok)throw Error(data.error||data.message||"Cloud request failed");return data;}
const edge=body=>request("/functions/v1/ledgera-intelligence",{method:"POST",body:JSON.stringify(body)});
function mount(){
 const parent=document.getElementById("ledgeraBackend");if(!parent||document.getElementById("ledgeraCloudIntelligence"))return;
 const panel=node("section");panel.id="ledgeraCloudIntelligence";panel.setAttribute("aria-label","Cloud intelligence operations");
 panel.append(node("h3","Cloud intelligence operations"));
 const state=node("p","Sign in to run fictional cloud audits.");state.setAttribute("role","status");status=x=>state.textContent=x;panel.append(state);
 const org=node("select");org.setAttribute("aria-label","Organization");panel.append(org);
 const runs=node("div"),reports=node("div");
 const refresh=async()=>{const list=await request("/rest/v1/organizations?select=id,name&order=name");org.replaceChildren();for(const o of list){const opt=node("option",o.name);opt.value=o.id;org.append(opt);}const jobs=await request("/rest/v1/ledgera_runs?select=id,state,created_at,summary,review_note&order=created_at.desc&limit=25");runs.replaceChildren(node("h4","Recent processing jobs"));for(const j of jobs){const row=node("article");row.append(node("strong",j.state),node("p",j.id));if(j.summary)row.append(node("p",JSON.stringify(j.summary)));if(j.review_note)row.append(node("p","Review: "+j.review_note));if(j.state==="review"){const note=node("input");note.placeholder="Evidence review note (required)";note.setAttribute("aria-label","Review note");row.append(note);for(const decision of ["approved","rejected"]){row.append(button(decision==="approved"?"Approve report":"Reject report",async()=>{if(note.value.trim().length<3)throw Error("Enter a review note first.");await edge({action:"review",run_id:j.id,decision,note:note.value.trim()});status("Decision recorded.");await refresh();}));}}runs.append(row);}const docs=await request("/rest/v1/ledgera_deliverables?select=id,run_id,approved_at,report&order=approved_at.desc&limit=25");reports.replaceChildren(node("h4","Approved reports"));for(const d of docs){const detail=node("details");detail.append(node("summary","Approved "+new Date(d.approved_at).toLocaleString()));const pre=node("pre",JSON.stringify(d.report,null,2));pre.style.whiteSpace="pre-wrap";pre.style.overflowWrap="anywhere";detail.append(pre);reports.append(detail);}status(list.length+" accessible organization(s), "+jobs.length+" visible jobs, "+docs.length+" approved reports.");};
 panel.append(button("Refresh cloud jobs",refresh),button("Run fictional intelligence audit",async()=>{if(!org.value)throw Error("Refresh and select an owned organization first.");const r=await edge({action:"run",organization_id:org.value});status("Cloud job "+r.id+" is "+r.state+"; "+r.exceptions+" exceptions.");await refresh();}),button("Test cloud calculations",async()=>{const r=await edge({action:"test"});status(r.passed+" calculation assertions passed on cloud.");}),runs,reports);
 parent.append(panel);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount);else mount();
if(!document.getElementById("ledgeraCloudIntelligence")){const observer=new MutationObserver(()=>{mount();if(document.getElementById("ledgeraCloudIntelligence"))observer.disconnect();});observer.observe(document.documentElement,{childList:true,subtree:true});}
