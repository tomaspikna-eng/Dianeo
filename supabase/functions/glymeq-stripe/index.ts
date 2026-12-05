// GLYMEQ – Stripe webhook. Overuje podpis (STRIPE_WEBHOOK_SECRET) a zapisuje stav predplatného.
const env=(k:string)=>(Deno.env.get(k)||"").trim();
const url=env("SUPABASE_URL"),service=env("SUPABASE_SERVICE_ROLE_KEY");
const admin={apikey:service,Authorization:"Bearer "+service,"Content-Type":"application/json"};
const ok=(s=200,m="ok")=>new Response(m,{status:s});
const hex=(b:ArrayBuffer)=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");
function safeEq(a:string,b:string){if(a.length!==b.length)return false;let r=0;for(let i=0;i<a.length;i++)r|=a.charCodeAt(i)^b.charCodeAt(i);return r===0}
async function verify(payload:string,header:string,secret:string){
 const parts=Object.fromEntries(header.split(",").map(p=>p.split("=")).filter(p=>p.length===2).map(([k,v])=>[k.trim(),v.trim()]).filter(([k])=>k==="t"));
 const t=Number(parts.t);if(!Number.isFinite(t)||Math.abs(Date.now()/1000-t)>300)return false;
 const sigs=header.split(",").map(p=>p.trim()).filter(p=>p.startsWith("v1=")).map(p=>p.slice(3));
 const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const mac=hex(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(t+"."+payload)));
 return sigs.some(s=>safeEq(s,mac));}
async function stripeGet(path:string){const r=await fetch("https://api.stripe.com/v1/"+path,{headers:{Authorization:"Bearer "+env("STRIPE_SECRET_KEY"),"Stripe-Version":"2024-06-20"},signal:AbortSignal.timeout(15000)});if(!r.ok)throw new Error("stripe "+r.status);return r.json()}
const STATUSES=["incomplete","incomplete_expired","trialing","active","past_due","canceled","unpaid","paused"];
const GLYMEQ_PRODUCT="prod_Vkpp7c7s6IpRNh";
// Účet Stripe zdieľa aj iný projekt: spracuj len predplatné GLYMEQ.
function isGlymeq(sub:any){return sub?.metadata?.app==="glymeq"||(sub?.items?.data||[]).some((i:any)=>i?.price?.product===GLYMEQ_PRODUCT||String(i?.price?.lookup_key||"").startsWith("glymeq_"))}
async function save(sub:any){
 if(!isGlymeq(sub)){console.log(JSON.stringify({event:"stripe_webhook_other_app"}));return}
 let uid=sub?.metadata?.user_id;
 if(!uid&&typeof sub?.customer==="string"){const c=await stripeGet("customers/"+sub.customer);uid=c?.metadata?.user_id}
 if(typeof uid!=="string"||!/^[0-9a-f-]{36}$/.test(uid)){console.warn(JSON.stringify({event:"stripe_webhook_no_user"}));return}
 const cur=await (await fetch(url+"/rest/v1/dianeo_subscriptions?select=status&user_id=eq."+uid,{headers:admin})).json();
 if(Array.isArray(cur)&&cur[0]?.status==="comp")return;
 const item=sub?.items?.data?.[0],end=sub?.current_period_end??item?.current_period_end;
 const row={user_id:uid,status:STATUSES.includes(sub.status)?sub.status:"none",plan:["month","year"].includes(item?.price?.recurring?.interval)?item.price.recurring.interval:null,
  current_period_end:end?new Date(end*1000).toISOString():null,cancel_at_period_end:Boolean(sub.cancel_at_period_end),
  stripe_customer_id:typeof sub.customer==="string"?sub.customer:null,stripe_subscription_id:sub.id,currency:typeof sub.currency==="string"?sub.currency:null,updated_at:new Date().toISOString()};
 const r=await fetch(url+"/rest/v1/dianeo_subscriptions?on_conflict=user_id",{method:"POST",headers:{...admin,Prefer:"resolution=merge-duplicates"},body:JSON.stringify(row)});
 if(!r.ok)throw new Error("db "+r.status);
 console.log(JSON.stringify({event:"stripe_subscription_saved",status:row.status,plan:row.plan}));}
Deno.serve(async(req)=>{
 if(req.method!=="POST")return ok(405,"method");
 const secret=env("STRIPE_WEBHOOK_SECRET");if(!secret||!env("STRIPE_SECRET_KEY")||!url||!service)return ok(503,"not configured");
 const payload=await req.text();if(payload.length>500000)return ok(413,"too large");
 if(!(await verify(payload,req.headers.get("stripe-signature")||"",secret)))return ok(400,"bad signature");
 let ev:any;try{ev=JSON.parse(payload)}catch{return ok(400,"bad json")}
 try{
  const o=ev?.data?.object;
  if(ev.type==="checkout.session.completed"&&o?.mode==="subscription"&&typeof o.subscription==="string")await save(await stripeGet("subscriptions/"+o.subscription));
  else if(["customer.subscription.created","customer.subscription.updated","customer.subscription.deleted","customer.subscription.paused","customer.subscription.resumed"].includes(ev.type))await save(o);
  else if(["invoice.paid","invoice.payment_failed"].includes(ev.type)&&typeof o?.subscription==="string")await save(await stripeGet("subscriptions/"+o.subscription));
  return ok();
 }catch(e){console.warn(JSON.stringify({event:"stripe_webhook_failed",type:ev?.type,msg:String(e).slice(0,100)}));return ok(500,"retry")}
});
