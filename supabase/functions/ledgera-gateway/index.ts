// Ledgera secure command gateway. Deploy with JWT verification enabled.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const allowedOrigins = (Deno.env.get('LEDGERA_ALLOWED_ORIGINS') || '').split(',').filter(Boolean);
const providers = new Set(['google-sheets','excel','postgresql','mysql','power-bi','tableau','odoo','erpnext','quickbooks','xero','zoho','mpesa','n8n','make','zapier','twilio','wati','africas-talking']);
const operations = new Set(['preview','read','analyze','export','write']);
Deno.serve(async req => {
 const origin=req.headers.get('origin')||'';
 if(origin&&!allowedOrigins.includes(origin)) return new Response('Origin not allowed',{status:403});
 const headers={'Content-Type':'application/json',...(origin?{'Access-Control-Allow-Origin':origin,'Vary':'Origin'}:{})};
 if(req.method==='OPTIONS') return new Response(null,{headers:{...headers,'Access-Control-Allow-Headers':'authorization, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS'}});
 const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
 if(req.method!=='POST') return reply({error:'Method not allowed'},405);
 const url=Deno.env.get('SUPABASE_URL'), key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
 if(!url||!key) return reply({error:'Server configuration missing'},503);
 const token=req.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
 if(!token) return reply({error:'Authentication required'},401);
 const db=createClient(url,key,{auth:{persistSession:false}});
 const {data:{user},error:authError}=await db.auth.getUser(token);
 if(authError||!user) return reply({error:'Invalid session'},401);
 let body;try{body=await req.json()}catch{return reply({error:'Invalid JSON'},400)}
 const {provider,operation,payload={}}=body||{};
 if(!providers.has(provider)||!operations.has(operation)||!payload||typeof payload!=='object'||Array.isArray(payload)) return reply({error:'Unsupported request'},400);
 const {data:connection,error:connectionError}=await db.from('ledgera_connections').select('status,scopes').eq('owner_id',user.id).eq('provider',provider).maybeSingle();
 if(connectionError) return reply({error:'Connection lookup failed'},500);
 if(connection?.status!=='authorized') return reply({error:'Provider not authorized',provider},409);
 if(!connection.scopes.includes(operation)) return reply({error:'Scope not granted'},403);
 const {data,error}=await db.from('ledgera_commands').insert({owner_id:user.id,provider,operation,payload,status:'pending'}).select('id,status').single();
 if(error) return reply({error:'Command could not be queued'},500);
 // No provider adapter or external execution is claimed here.
 return reply({commandId:data.id,status:data.status,message:'Queued; provider adapter required'});
});
