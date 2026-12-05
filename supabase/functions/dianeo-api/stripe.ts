// GLYMEQ ULTRA – Stripe. Kľúče sú iba v Supabase Edge Function Secrets (STRIPE_SECRET_KEY).
const SK=()=>(Deno.env.get("STRIPE_SECRET_KEY")||"").trim();
export const stripeReady=()=>/^(sk|rk)_(live|test)_/.test(SK());
export const SITE="https://glymeq.com";

// Ceny v najmenších jednotkách meny, vrátane DPH. Mesačne / ročne (ročne = 12 × mesačne).
export const PRICES:Record<string,[number,number]>={
 eur:[199,2388],czk:[4900,58800],pln:[799,9588],huf:[69900,838800],ron:[899,10788],
 chf:[249,2988],gbp:[199,2388],usd:[249,2988],sek:[2490,29880],dkk:[1490,17880],nok:[2490,29880]};
const LOOKUP={month:"glymeq_ultra_month_v1",year:"glymeq_ultra_year_v1"} as const;

function form(o:Record<string,unknown>,prefix="",out=new URLSearchParams()){
 for(const [k,v] of Object.entries(o)){if(v===undefined||v===null)continue;const key=prefix?`${prefix}[${k}]`:k;
  if(Array.isArray(v))v.forEach((x,i)=>typeof x==="object"?form(x as any,`${key}[${i}]`,out):out.append(`${key}[${i}]`,String(x)));
  else if(typeof v==="object")form(v as any,key,out);else out.append(key,String(v));}
 return out;}
export async function stripe(path:string,method="GET",body?:Record<string,unknown>,idem?:string){
 const h:Record<string,string>={Authorization:"Bearer "+SK(),"Stripe-Version":"2024-06-20"};
 if(body)h["Content-Type"]="application/x-www-form-urlencoded";if(idem)h["Idempotency-Key"]=idem;
 const r=await fetch("https://api.stripe.com/v1/"+path,{method,headers:h,body:body?form(body).toString():undefined,signal:AbortSignal.timeout(20000)});
 const j=await r.json().catch(()=>({}));if(!r.ok){console.warn(JSON.stringify({event:"stripe_error",path:path.split("?")[0],status:r.status,code:j?.error?.code||null}));throw new Error("STRIPE_"+r.status)}
 return j;}

async function ensurePrice(interval:"month"|"year"){
 const found=await stripe("prices?active=true&lookup_keys[]="+LOOKUP[interval]);if(found?.data?.[0]?.id)return found.data[0].id as string;
 const prods=await stripe("products/search?query="+encodeURIComponent("metadata['glymeq']:'ultra'"));
 const product=prods?.data?.[0]?.id||(await stripe("products","POST",{name:"GLYMEQ ULTRA",description:"Rozpoznávanie jedla z fotky a EAN, reporty a jedálničky.",metadata:{glymeq:"ultra"},tax_code:"txcd_10103000"},"glymeq-product-ultra-v1")).id;
 const idx=interval==="month"?0:1,currency_options:Record<string,unknown>={};
 for(const [cur,v] of Object.entries(PRICES))if(cur!=="eur")currency_options[cur]={unit_amount:v[idx],tax_behavior:"inclusive"};
 const p=await stripe("prices","POST",{product,currency:"eur",unit_amount:PRICES.eur[idx],tax_behavior:"inclusive",recurring:{interval},lookup_key:LOOKUP[interval],nickname:"ULTRA "+interval,currency_options},"glymeq-price-"+LOOKUP[interval]);
 return p.id as string;}

const LOCALES:Record<string,string>={sk:"sk",cs:"cs",en:"en",de:"de",fr:"fr",es:"es",pl:"pl"};
export async function checkout(user:{id:string,email?:string},sub:any,interval:"month"|"year",lang:string,adminPatch:(row:Record<string,unknown>)=>Promise<void>){
 const price=await ensurePrice(interval);let customer=sub?.stripe_customer_id as string|undefined;
 if(!customer){customer=(await stripe("customers","POST",{email:user.email,metadata:{user_id:user.id,app:"glymeq"}},"glymeq-cust-"+user.id)).id;await adminPatch({stripe_customer_id:customer})}
 const tax=(Deno.env.get("STRIPE_AUTOMATIC_TAX")||"")==="1";
 const s=await stripe("checkout/sessions","POST",{mode:"subscription",customer,client_reference_id:user.id,line_items:[{price,quantity:1}],
  success_url:SITE+"/?ultra=ok",cancel_url:SITE+"/?ultra=cancel",locale:LOCALES[lang]||"auto",allow_promotion_codes:true,
  metadata:{app:"glymeq",user_id:user.id},subscription_data:{metadata:{user_id:user.id,app:"glymeq"}},automatic_tax:tax?{enabled:true}:undefined,customer_update:tax?{address:"auto"}:undefined});
 return s.url as string;}
const PORTAL_CONFIG=()=>(Deno.env.get("STRIPE_PORTAL_CONFIG")||"bpc_1UjK9vASo7INQStSR9XdVrf6").trim();
export async function portal(customer:string){return (await stripe("billing_portal/sessions","POST",{customer,configuration:PORTAL_CONFIG(),return_url:SITE+"/?ultra=portal"})).url as string;}
export async function cancelNow(subId:string){try{await stripe("subscriptions/"+subId,"DELETE")}catch{}}
