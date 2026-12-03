import { iso,addSeconds,hash,randomToken,paymentCode,gmail,cookies,cookie,jsonBody,objectShape,originGuard,requireValue,json,HttpError } from './security.mjs';
import { first,all,stmt,run } from './db.mjs';
const CHECKOUT='__Host-bgz-checkout';
export async function catalog(env){return all(env.DB,`SELECT id,slug,title,description,category,price_vnd,duration_seconds,coalesce(activation_days,CAST((SELECT value FROM settings WHERE key='activation_days') AS INTEGER)) activation_days,thumbnail FROM products WHERE active=1 AND archived=0 AND current_version_id IS NOT NULL ORDER BY display_order,title`);}
async function turnstile(token,request,env){
 requireValue(typeof token==='string'&&token.length>0&&token.length<=2048,400,'turnstile_required');
 requireValue(env.TURNSTILE_SECRET_KEY,503,'configuration_required');
 const hosts=(env.TURNSTILE_HOSTNAMES||'').split(',').map(x=>x.trim()).filter(Boolean);
 requireValue(hosts.includes(new URL(request.url).hostname),503,'configuration_required');
 const res=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',signal:AbortSignal.timeout(10000),body:JSON.stringify({secret:env.TURNSTILE_SECRET_KEY,response:token,remoteip:request.headers.get('CF-Connecting-IP')||undefined}),headers:{'Content-Type':'application/json'}});
 requireValue(res.ok,503,'turnstile_unavailable');const result=await res.json();
 requireValue(result.success===true&&result.action==='checkout'&&result.hostname===new URL(request.url).hostname,400,'turnstile_failed');
}
function view(o){return {kind:o.kind,product_family:o.product_family,id:o.id,payment_code:o.payment_code,total_vnd:o.total_vnd,status:o.status==='pending'&&o.expires_at<=iso()?'expired':o.status,expires_at:o.expires_at,server_now:iso()};}
function paymentDestination(env){
 const bank_code=typeof env.BANK_CODE==='string'?env.BANK_CODE.trim():'';
 const account_number=typeof env.BANK_ACCOUNT_NUMBER==='string'?env.BANK_ACCOUNT_NUMBER.trim():'';
 const account_name=typeof env.BANK_ACCOUNT_NAME==='string'?env.BANK_ACCOUNT_NAME.trim():'';
 requireValue(bank_code==='TPBank'&&account_number.length>0&&account_number.length<=64&&account_name.length>0&&account_name.length<=160,503,'payment_configuration_required');
 return {bank_code,account_number,account_name};
}
export async function ownedOrder(request,env,id){
 const secret=cookies(request)[CHECKOUT];requireValue(secret&&secret.length<=100,404,'order_unavailable');
 const o=await first(env.DB,'SELECT * FROM orders WHERE id=? AND checkout_hash=?',id,await hash(secret));
 requireValue(o,404,'order_unavailable');return o;
}
async function findPendingGemini(request,env,planId){
 const secret=cookies(request)[CHECKOUT];
 if(!secret||!/^[A-Za-z0-9_-]{43}$/.test(secret))return null;
 return first(env.DB,`SELECT * FROM orders WHERE checkout_hash=? AND kind='gemini' AND gemini_plan_id=? AND status='pending' AND expires_at>? ORDER BY created_at DESC,id DESC LIMIT 1`,await hash(secret),planId,iso());
}
export async function pendingGeminiOrder(request,env,includeAll=false){
 const planId=new URL(request.url).searchParams.get('plan_id');
 requireValue(typeof planId==='string'&&/^[a-z0-9-]{1,64}$/.test(planId),400,'invalid_plan');
 const order=await findPendingGemini(request,env,planId);
 return json({order:order&&(includeAll||order.product_family==='gemini')?view(order):null});
}
function simulationIds(items) {
 requireValue(Array.isArray(items)&&items.length>0&&items.length<=200,400,'invalid_cart');
 let units=0;
 const ids=new Set();
 for(const item of items){
  objectShape(item,['id','quantity']);
  requireValue(typeof item.id==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(item.id),400,'invalid_cart');
  requireValue(!ids.has(item.id),400,'duplicate_product');
  requireValue(Number.isInteger(item.quantity)&&item.quantity>=1&&item.quantity<=200,400,'invalid_quantity');
  ids.add(item.id);
  units+=item.quantity;
 }
 requireValue(units<=200,400,'invalid_quantity');
 return items.flatMap(item=>Array(item.quantity).fill(item.id)).sort();
}

async function simulationQuote(env,ids){
 const items=await all(env.DB,`SELECT p.id,p.price_vnd,count(*) quantity FROM json_each(?) j
 JOIN products p ON p.id=j.value WHERE p.active=1 AND p.archived=0 AND p.current_version_id IS NOT NULL
 GROUP BY p.id`,JSON.stringify(ids));
 requireValue(items.reduce((sum,item)=>sum+item.quantity,0)===ids.length,400,'product_unavailable');
 return {items,total_vnd:items.reduce((sum,item)=>sum+item.price_vnd*item.quantity,0)};
}

export async function quoteCart(request,env){
 originGuard(request);
 const body=await jsonBody(request);
 objectShape(body,['items']);
 return json(await simulationQuote(env,simulationIds(body.items)));
}

export async function recentSimulationOrders(request,env){
 const secret=cookies(request)[CHECKOUT];
 if(!secret||!/^[A-Za-z0-9_-]{43}$/.test(secret))return json({orders:[]});
 const now=iso();
 const orders=await all(env.DB,`SELECT id,payment_code,total_vnd,status,expires_at,paid_at FROM orders
 WHERE checkout_hash=? AND kind='simulation'
 AND ((status='pending' AND expires_at>?) OR (status='paid' AND paid_at>?))
 ORDER BY created_at DESC,id DESC`,await hash(secret),now,addSeconds(now,-86400));
 return json({orders});
}

export async function createOrder(request,env){
 originGuard(request);const b=await jsonBody(request);objectShape(b,['gmail','product_ids','items','plan_id','turnstile_token']);
 const isGemini=b.plan_id!==undefined;
 requireValue(b.items===undefined||(!isGemini&&b.product_ids===undefined));
 requireValue(!isGemini||b.product_ids===undefined);
 const plan=isGemini&&typeof b.plan_id==='string'?await first(env.DB,'SELECT * FROM gemini_plans WHERE id=? AND active=1',b.plan_id):null;
 requireValue(!isGemini||plan,400,'product_unavailable');
 if(isGemini){
  const pending=await findPendingGemini(request,env,plan.id);
  if(pending)return json({...view(pending),reused:true,claimable:true});
  b.product_ids=['gemini:'+plan.id];
 }
 const email=gmail(b.gmail);
 if(b.items===undefined){
  requireValue(Array.isArray(b.product_ids)&&b.product_ids.length>0&&b.product_ids.length<=200);
  requireValue(isGemini||b.product_ids.every(x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(x)));
  requireValue(new Set(b.product_ids).size===b.product_ids.length,400,'duplicate_product');
 }
 const ids=b.items===undefined?[...b.product_ids].sort():simulationIds(b.items);
 const now=iso(),since=addSeconds(now,-600),cartKey=await hash(JSON.stringify(ids));
 requireValue(env.ABUSE_HASH_KEY,503,'configuration_required');
 const ipKey=await hash(env.ABUSE_HASH_KEY+':ip:'+(request.headers.get('CF-Connecting-IP')||'local'));
 const emailKey=await hash(env.ABUSE_HASH_KEY+':gmail:'+email.canonical);
 for(const abuseKey of [ipKey,emailKey]) {
  const result=await stmt(env.DB,`INSERT INTO checkout_attempts SELECT ?,?,? WHERE (SELECT count(*) FROM checkout_attempts WHERE abuse_key=? AND created_at>?)<5 RETURNING id`,crypto.randomUUID(),abuseKey,now,abuseKey,since).first();
  requireValue(result,429,'checkout_rate_limit');
 }
 await turnstile(b.turnstile_token,request,env);
 if(isGemini)paymentDestination(env);
 await env.DB.batch([stmt(env.DB,`UPDATE orders SET status='expired' WHERE status='pending' AND expires_at<=?`,now),stmt(env.DB,'DELETE FROM checkout_attempts WHERE created_at<?',addSeconds(now,-86400))]);
 let o=await first(env.DB,`SELECT * FROM orders WHERE gmail_key=? AND cart_key=? AND status='pending'`,email.canonical,cartKey);
 const existingCookie=cookies(request)[CHECKOUT];
 if(o){const owned=existingCookie&&await hash(existingCookie)===o.checkout_hash;return json({...view(o),reused:true,claimable:!!owned},200);}
 const total=isGemini?plan.price_vnd:(await simulationQuote(env,ids)).total_vnd;
 const secret=existingCookie&&/^[A-Za-z0-9_-]{43}$/.test(existingCookie)?existingCookie:randomToken();
 const id=crypto.randomUUID();
 try{await run(env.DB,`INSERT INTO orders(id,gmail,gmail_key,cart_key,cart_json,checkout_hash,payment_code,total_vnd,created_at,expires_at,kind,gemini_plan_id,gemini_title,gemini_months,product_family) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,id,email.address,email.canonical,cartKey,JSON.stringify(ids),await hash(secret),paymentCode(),total,now,addSeconds(now,900),isGemini?'gemini':'simulation',plan?.id||null,plan?.title||null,plan?.months||null,plan?.product_family||'gemini');}
 catch(e){
  o=await first(env.DB,`SELECT * FROM orders WHERE gmail_key=? AND cart_key=? AND status='pending'`,email.canonical,cartKey);
  if(o)return json({...view(o),reused:true,claimable:await hash(secret)===o.checkout_hash});
  if(String(e).includes('pending_limit'))throw new HttpError(429,'pending_limit');
  if(/invalid_total|inactive_product/.test(String(e)))throw new HttpError(409,'catalog_changed');throw e;
 }
 o=await first(env.DB,'SELECT * FROM orders WHERE id=?',id);
 return json({...view(o),claimable:true},201,{'Set-Cookie':cookie(CHECKOUT,secret)});
}
export async function orderStatus(request,env,id){
 const order=await ownedOrder(request,env,id);
 const items=await all(env.DB,'SELECT i.product_id,i.title,i.price_vnd,i.quantity,i.duration_seconds,i.activation_days,p.thumbnail,p.description FROM order_items i JOIN products p ON p.id=i.product_id WHERE i.order_id=? ORDER BY i.title',order.id);
 if(order.kind==='gemini')items.push({title:order.gemini_title,price_vnd:order.total_vnd,months:order.gemini_months});
 const result={...view(order),items};
 if(result.status==='pending')result.payment_destination=paymentDestination(env);
 return json(result);
}
export async function qr(request,env,id){
 const o=await ownedOrder(request,env,id);requireValue(o.status==='pending'&&o.expires_at>iso(),410,'order_expired');
 const destination=paymentDestination(env);
 const url=new URL('https://qr.sepay.vn/img');url.search=new URLSearchParams({acc:destination.account_number,bank:destination.bank_code,amount:String(o.total_vnd),des:o.payment_code}).toString();
 const res=await fetch(url,{redirect:'manual'});requireValue(res.ok&&res.headers.get('Content-Type')?.startsWith('image/'),502,'qr_unavailable');
 return new Response(res.body,{headers:{'Content-Type':res.headers.get('Content-Type'),'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}});
}
