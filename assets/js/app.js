const APP_VERSION="2.4";
const inAndroidApp=()=>/HomeOfEdgesAndroid/.test(navigator.userAgent||"")||Boolean(window.HomeOfEdgesAndroid);
const DB_KEY="babyhalal_db_v1",CART_KEY="babyhalal_cart_v1",WISH_KEY="babyhalal_wish_v1",ADMIN_KEY="babyhalal_admin_v1";
const FB=window.HOMEOFEDGES_FIREBASE||window.BABY_HALAL_FIREBASE||{};
const fbOn=Boolean(FB.databaseURL);
let db=loadDB(),cart=loadJSON(CART_KEY,[]),wish=loadJSON(WISH_KEY,[]),heroTimer=null,heroIdx=0;
const app=document.getElementById("app");
function loadJSON(k,f){try{const v=JSON.parse(localStorage.getItem(k));return v==null?f:v}catch(e){return f}}
function clone(o){return JSON.parse(JSON.stringify(o))}
function rebrandSettings(s){if(!s)return s;if(s.shopName==="Baby Halal")s.shopName="Home of Edges";if(s.domain==="babyhalal.com")s.domain="homeofedges.com";if(s.email==="support@babyhalal.com")s.email="support@homeofedges.com";if(s.address==="Dhaka, Bangladesh")s.address="Chittagong, Bangladesh";return s}
const BANNER_MIGRATION_KEY="babyhalal_banner_newyear_v17";
function migrateBannerText(b){
  if(!b||typeof b!=="object")return b;
  const fix=s=>typeof s==="string"?s.replace(/ঈদ অফার/g,"নিউ ইয়ার অফার").replace(/Eid Offer/gi,"New Year Offer").replace(/Eid Sale/gi,"New Year Sale"):s;
  b.tag=fix(b.tag);b.title=fix(b.title);b.subtitle=fix(b.subtitle);
  return b;
}
function migrateBanners(list,settings){
  const banners=(Array.isArray(list)?list:[]).map(migrateBannerText);
  try{
    let marker="";try{marker=(settings||db.settings||{})._bannerV17||""}catch(e){}
    if(marker!=="deleted"){
      const seed=(window.HOMEOFEDGES_SEED||window.BABY_HALAL_SEED||{}).banners||[];
      const ids=banners.map(b=>b.id);
      const onlyOldSeed=banners.length>0&&ids.every(id=>["b1","b2","b3"].includes(id));
      if(onlyOldSeed){
        seed.filter(b=>["b4","b5","b6"].includes(b.id)&&!ids.includes(b.id)).forEach(b=>banners.push(clone(b)));
      }
    }
  }catch(e){}
  return banners;
}
function loadDB(){const saved=loadJSON(DB_KEY,null);if(saved&&Array.isArray(saved.products)){saved.categories=Array.isArray(saved.categories)?saved.categories:[];saved.banners=migrateBanners(Array.isArray(saved.banners)?saved.banners:[],saved.settings);saved.orders=Array.isArray(saved.orders)?saved.orders:[];saved.customers=Array.isArray(saved.customers)?saved.customers:[];saved.settings=rebrandSettings(saved.settings||clone((window.HOMEOFEDGES_SEED||window.BABY_HALAL_SEED).settings));localStorage.setItem(DB_KEY,JSON.stringify(saved));return saved}const seed=clone(window.HOMEOFEDGES_SEED||window.BABY_HALAL_SEED);seed.orders=[];seed.customers=[];seed.createdAt=Date.now();localStorage.setItem(DB_KEY,JSON.stringify(seed));return seed}
const ADMIN_SESSION_KEY="babyhalal_admin_session",FB_ADMIN_KEY="babyhalal_admin_fb_v1",FB_SESSION_KEY="babyhalal_admin_fb_session_v1",FB_PENDING_KEY="babyhalal_pending_orders_v1",FB_DIRTY_KEY="babyhalal_fb_dirty_v1",FB_KNOWN_KEY="babyhalal_known_orders_v1",LOGIN_GUARD_KEY="babyhalal_admin_login_guard_v1",ADMIN_ACTIVITY_KEY="babyhalal_admin_activity_v1",ORDER_RATE_KEY="babyhalal_order_rate_v1";
const LOGIN_MAX_FAILS=5,LOGIN_LOCK_MS=15*60*1000,ADMIN_IDLE_MS=2*60*60*1000;
const fbAuthOn=Boolean(fbOn&&FB.apiKey);
const fbConfigPresent=Boolean(FB.databaseURL||FB.apiKey);
let fbState={status:fbOn?"connecting":"local",lastSyncAt:null,lastPullAt:null,lastPushAt:null,lastError:fbOn&&!FB.apiKey?"Firebase config incomplete: apiKey missing. Admin sync will not work until the full config is added.":"",emptyCatalog:false};
let fbPushTimer=null,fbSyncPromise=null,fbSyncStarted=false,fbLastAdminSyncAt=0;
function fbBase(){return String(FB.databaseURL||"").replace(/\/+$/,"")}
function fbHost(){try{return new URL(fbBase()).host}catch(e){return fbBase()}}
function fbStatusHTML(){
  if(!fbOn)return '<div class="sync-box warn"><b>🟡 Local demo mode</b><span>Firebase config এখনো যোগ হয়নি। Data শুধু এই browser/app-এ আছে; website ও app sync হচ্ছে না।</span></div>';
  const lines=[];
  lines.push(fbState.status==="connected"?"🟢 Firebase connected":fbState.status==="syncing"||fbState.status==="connecting"?"🔄 Firebase sync হচ্ছে…":"🟠 Firebase connected, কিন্তু sync-এ সমস্যা আছে");
  lines.push("Project: "+(FB.projectId||"—")+" · Database: "+fbHost());
  lines.push("Last sync: "+(fbState.lastSyncAt?new Date(fbState.lastSyncAt).toLocaleString():"এখনো হয়নি"));
  if(fbState.emptyCatalog)lines.push("Firebase database এখনো খালি। Admin login করলেই এই ডিভাইসের products/categories/banners/settings upload হয়ে যাবে।");
  if(fbState.lastError)lines.push("⚠️ "+fbState.lastError);
  return '<div class="sync-box'+(fbState.lastError?" warn":"")+'"><b>'+esc(lines[0])+'</b>'+lines.slice(1).map(l=>"<span>"+esc(l)+"</span>").join("")+'<button type="button" class="mini-btn" data-fb-sync>↻ Sync Now</button></div>';
}
function renderFbStatus(){document.querySelectorAll("[data-fb-status]").forEach(el=>{el.innerHTML=fbStatusHTML()})}
function fbSetState(patch){Object.assign(fbState,patch);renderFbStatus()}
function fbErrorText(code){
  const map={
    EMAIL_EXISTS:"Email বা পাসওয়ার্ড ভুল। আবার চেষ্টা করুন।",
    EMAIL_NOT_FOUND:"Email বা পাসওয়ার্ড ভুল। আবার চেষ্টা করুন।",
    INVALID_PASSWORD:"Email বা পাসওয়ার্ড ভুল। আবার চেষ্টা করুন।",
    INVALID_LOGIN_CREDENTIALS:"Email বা পাসওয়ার্ড ভুল। আবার চেষ্টা করুন।",
    INVALID_EMAIL:"সঠিক email ঠিকানা দিন।",
    WEAK_PASSWORD:"পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।",
    OPERATION_NOT_ALLOWED:"এইভাবে Login করা যাবে না। শুধু আগের Admin email ও পাসওয়ার্ড দিয়ে Login করুন।",
    TOO_MANY_ATTEMPTS_TRY_LATER:"অনেকবার ভুল চেষ্টা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।",
    TOKEN_EXPIRED:"Admin session শেষ হয়ে গেছে। আবার Login করুন।",
    INVALID_REFRESH_TOKEN:"Admin session শেষ হয়ে গেছে। আবার Login করুন।",
    USER_DISABLED:"এই Admin account বন্ধ করা আছে।",
    "Permission denied":"Firebase permission দেয়নি। Admin login ঠিক আছে কিনা এবং database rules publish হয়েছে কিনা দেখুন।"
  };
  if(map[code])return map[code];
  if(code&&String(code).indexOf("WEAK_PASSWORD")===0)return map.WEAK_PASSWORD;
  return code?String(code):"Sync হয়নি। Internet connection দেখে আবার চেষ্টা করুন।";
}
function fbMakeError(code){const e=new Error(fbErrorText(code));e.code=code||"";return e}
async function fbReadResponse(r){
  const text=await r.text();
  let data=null;
  if(text){try{data=JSON.parse(text)}catch(e){data=text}}
  if(!r.ok){
    let code="";
    if(data&&data.error)code=typeof data.error==="string"?data.error:(data.error.message||data.error.status||"");
    throw fbMakeError(code||("Firebase error "+r.status));
  }
  return data;
}
async function fbAuthRequest(endpoint,payload){
  if(!fbAuthOn)throw fbMakeError("Firebase config incomplete: apiKey missing.");
  let r;
  try{r=await fetch("https://identitytoolkit.googleapis.com/v1/accounts:"+endpoint+"?key="+encodeURIComponent(FB.apiKey),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)})}
  catch(e){throw fbMakeError("Internet connection নেই বা Firebase Auth-এ পৌঁছানো যাচ্ছে না।")}
  return fbReadResponse(r);
}
function fbSession(){try{const v=JSON.parse(sessionStorage.getItem(FB_SESSION_KEY));return v&&v.idToken?v:null}catch(e){return null}}
function fbSaveSession(data,email){
  const marker=loadJSON(FB_ADMIN_KEY,null);
  const session={email:data.email||email||(marker&&marker.email)||"",localId:data.localId||data.user_id||"",idToken:data.idToken||data.id_token||"",refreshToken:data.refreshToken||data.refresh_token||"",expiresAt:Date.now()+(Number(data.expiresIn||data.expires_in)||3600)*1000};
  sessionStorage.setItem(FB_SESSION_KEY,JSON.stringify(session));
  sessionStorage.setItem(ADMIN_SESSION_KEY,"1");
  sessionStorage.setItem(ADMIN_ACTIVITY_KEY,String(Date.now()));
  localStorage.setItem(FB_ADMIN_KEY,JSON.stringify({email:session.email,localId:session.localId,createdAt:marker&&marker.createdAt?marker.createdAt:Date.now(),lastLoginAt:Date.now()}));
  return session;
}
function fbClearSession(){sessionStorage.removeItem(FB_SESSION_KEY);sessionStorage.removeItem(ADMIN_SESSION_KEY);sessionStorage.removeItem(ADMIN_ACTIVITY_KEY)}
function fbAdminEmail(){const s=fbSession();if(s&&s.email)return s.email;const m=loadJSON(FB_ADMIN_KEY,null);return m&&m.email?m.email:""}
async function fbSignIn(email,password){const data=await fbAuthRequest("signInWithPassword",{email,password,returnSecureToken:true});fbSaveSession(data,email);return{email:fbAdminEmail()}}
async function fbRefreshSession(){
  const s=fbSession();
  if(!s||!s.refreshToken)throw fbMakeError("TOKEN_EXPIRED");
  let r;
  try{r=await fetch("https://securetoken.googleapis.com/v1/token?key="+encodeURIComponent(FB.apiKey),{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"refresh_token",refresh_token:s.refreshToken}).toString()})}
  catch(e){throw fbMakeError("Internet connection নেই। Admin session refresh হয়নি।")}
  const data=await fbReadResponse(r);
  return fbSaveSession(Object.assign({},data,{email:s.email,localId:data.user_id||s.localId}),s.email);
}
async function fbEnsureToken(){
  const s=fbSession();
  if(!s)throw fbMakeError("Admin login দরকার। আবার Login করুন।");
  if(s.expiresAt-Date.now()>60000)return s.idToken;
  try{const next=await fbRefreshSession();return next.idToken}
  catch(e){fbClearSession();throw e}
}
async function fbChangePassword(currentPassword,newPassword){
  const email=fbAdminEmail();
  if(!email)throw fbMakeError("Admin email পাওয়া যায়নি। Logout করে আবার Admin Login করুন, তারপর password বদলান।");
  if(!currentPassword)throw fbMakeError("Current Password দিন।");
  if(!newPassword||newPassword.length<6)throw fbMakeError("WEAK_PASSWORD");
  if(currentPassword===newPassword)throw fbMakeError("নতুন পাসওয়ার্ড আগের পাসওয়ার্ডের মতোই হয়েছে। আলাদা নতুন পাসওয়ার্ড দিন।");
  await fbSignIn(email,currentPassword);
  const token=await fbEnsureToken();
  const data=await fbAuthRequest("update",{idToken:token,password:newPassword,returnSecureToken:true});
  fbSaveSession(data,email);
}
async function fbFetch(path,opts){
  opts=opts||{};
  if(!fbOn)throw fbMakeError("Firebase config যোগ হয়নি।");
  let url=fbBase()+"/"+path+".json";
  if(opts.auth)url+="?auth="+encodeURIComponent(await fbEnsureToken());
  const init={method:opts.method||"GET",headers:{}};
  if(Object.prototype.hasOwnProperty.call(opts,"body")){init.headers["Content-Type"]="application/json";init.body=JSON.stringify(opts.body===undefined?null:opts.body)}
  let r;
  try{r=await fetch(url,init)}
  catch(e){throw fbMakeError("Internet connection নেই বা Firebase database-এ পৌঁছানো যাচ্ছে না। Data এই ডিভাইসে saved আছে।")}
  return fbReadResponse(r);
}
function fbEntries(value){
  if(Array.isArray(value))return value.map((v,i)=>[String(i),v]).filter(x=>x[1]!=null);
  if(value&&typeof value==="object"){
    const keys=Object.keys(value);
    if(keys.length&&keys.every(k=>/^\d+$/.test(k)))return keys.sort((a,b)=>Number(a)-Number(b)).map(k=>[k,value[k]]).filter(x=>x[1]!=null);
    return keys.map(k=>[k,value[k]]).filter(x=>x[1]!=null);
  }
  return [];
}
function fbToArray(value){return fbEntries(value).map(x=>x[1])}
function fbNum(v,fallback){const n=Number(v);return Number.isFinite(n)?n:(fallback||0)}
function normalizeCollection(value,kind){
  const rows=fbEntries(value).map(entry=>{
    const item=Object.assign({},entry[1]);
    if(!item.id)item.id=entry[0];
    const order=typeof item._sort==="number"?item._sort:null;
    delete item._sort;
    if(kind==="products"){
      item.sizes=fbToArray(item.sizes).map(String);
      if(!item.sizes.length)item.sizes=["Standard"];
      item.price=Math.max(0,fbNum(item.price));item.oldPrice=Math.max(0,fbNum(item.oldPrice));
      item.stock=Math.max(0,Math.floor(fbNum(item.stock)));item.sold=Math.max(0,Math.floor(fbNum(item.sold)));
      item.rating=fbNum(item.rating);item.reviews=Math.max(0,Math.floor(fbNum(item.reviews)));
      if(item.active===undefined)item.active=true;
    }
    if(kind==="categories"||kind==="banners")item.sort=fbNum(item.sort);
    if(kind==="banners"&&item.active===undefined)item.active=true;
    return{item,order};
  });
  rows.sort((a,b)=>{
    if(a.order!=null||b.order!=null)return(a.order==null?999999:a.order)-(b.order==null?999999:b.order);
    if(kind==="categories"||kind==="banners")return(a.item.sort||0)-(b.item.sort||0);
    return 0;
  });
  return rows.map(x=>x.item);
}
function normalizeOrder(value,id){
  const o=Object.assign({},value||{});
  if(!o.id)o.id=id||"";
  o.customer=Object.assign({name:"",phone:"",address:"",area:"",note:""},o.customer||{});
  o.items=fbToArray(o.items).map(i=>Object.assign({},i,{qty:Math.max(1,Math.floor(fbNum(i.qty,1))),price:Math.max(0,fbNum(i.price))}));
  o.payment=Object.assign({method:"cod",status:"pending"},o.payment||{});
  o.status=o.status||"pending";
  o.subtotal=fbNum(o.subtotal);o.deliveryFee=fbNum(o.deliveryFee);o.total=fbNum(o.total);
  o.createdAt=fbNum(o.createdAt,Date.now());
  return o;
}
function normalizeCustomer(value,id){
  const c=Object.assign({},value||{});
  delete c._sort;
  if(!c.id)c.id=id||"";
  c.orders=Math.max(0,Math.floor(fbNum(c.orders)));c.totalSpent=Math.max(0,fbNum(c.totalSpent));
  return c;
}
function collectionToMap(list){
  if(!list||!list.length)return null;
  const map={};
  list.forEach((item,i)=>{const copy=clone(item);copy._sort=i;map[item.id]=copy});
  return map;
}
function persistDB(){localStorage.setItem(DB_KEY,JSON.stringify(db));renderChrome()}
function saveDB(){persistDB();if(fbOn&&adminLoggedIn())scheduleFbPush()}
function scheduleFbPush(){localStorage.setItem(FB_DIRTY_KEY,"1");clearTimeout(fbPushTimer);fbPushTimer=setTimeout(()=>{fbPushCatalog()},500)}
async function fbPushCatalog(){
  if(!fbOn)return false;
  if(!adminLoggedIn()){fbSetState({status:"error",lastError:"Admin login ছাড়া Firebase-এ catalog update পাঠানো যাবে না।"});return false}
  fbSetState({status:"syncing"});
  try{
    const settings=Object.assign({},db.settings,{_updatedAt:Date.now()});
    await Promise.all([
      fbFetch("products",{method:"PUT",auth:true,body:collectionToMap(db.products)}),
      fbFetch("categories",{method:"PUT",auth:true,body:collectionToMap(db.categories)}),
      fbFetch("banners",{method:"PUT",auth:true,body:collectionToMap(db.banners)}),
      fbFetch("settings",{method:"PUT",auth:true,body:settings})
    ]);
    localStorage.removeItem(FB_DIRTY_KEY);
    fbSetState({status:"connected",lastSyncAt:Date.now(),lastPushAt:Date.now(),lastError:"",emptyCatalog:false});
    return true;
  }catch(e){
    localStorage.setItem(FB_DIRTY_KEY,"1");
    fbSetState({status:"error",lastError:e.message});
    return false;
  }
}
async function fbPullCatalog(opts){
  opts=opts||{};
  if(!fbOn)return{changed:false,empty:true};
  if(!opts.force&&localStorage.getItem(FB_DIRTY_KEY)==="1"&&adminLoggedIn()){
    const pushed=await fbPushCatalog();
    if(!pushed)return{changed:false,empty:false,blocked:true};
  }
  const parts=await Promise.all([fbFetch("products"),fbFetch("categories"),fbFetch("banners"),fbFetch("settings")]);
  const remote={products:parts[0],categories:parts[1],banners:parts[2],settings:parts[3]};
  if(remote.products==null&&remote.categories==null&&remote.banners==null&&remote.settings==null){
    fbSetState({status:"connected",lastSyncAt:Date.now(),lastPullAt:Date.now(),lastError:"",emptyCatalog:true});
    return{changed:false,empty:true};
  }
  const before=JSON.stringify([db.products,db.categories,db.banners,db.settings]);
  if(remote.settings&&typeof remote.settings==="object"){
    const settings=Object.assign({},db.settings,remote.settings);
    delete settings._updatedAt;
    db.settings=rebrandSettings(settings);
  }
  db.products=remote.products==null?[]:normalizeCollection(remote.products,"products");
  db.categories=remote.categories==null?[]:normalizeCollection(remote.categories,"categories");
  db.banners=migrateBanners(remote.banners==null?[]:normalizeCollection(remote.banners,"banners"));
  const after=JSON.stringify([db.products,db.categories,db.banners,db.settings]);
  persistDB();
  fbSetState({status:"connected",lastSyncAt:Date.now(),lastPullAt:Date.now(),lastError:"",emptyCatalog:false});
  return{changed:before!==after,empty:false};
}
function deriveCustomers(orders,existing){
  const byPhone={};
  (existing||[]).forEach(c=>{if(c.phone)byPhone[c.phone]=c});
  const map={};
  [...orders].sort((a,b)=>(a.createdAt||0)-(b.createdAt||0)).forEach(o=>{
    const phone=o.customer&&o.customer.phone?o.customer.phone:"";
    const key=phone||o.id;
    const old=byPhone[phone]||map[key];
    if(!map[key])map[key]={id:old&&old.id?old.id:"c"+(phone||o.id),name:"",phone,address:"",orders:0,totalSpent:0,createdAt:old&&old.createdAt?old.createdAt:o.createdAt,lastOrderAt:0};
    const c=map[key];
    c.name=o.customer.name||c.name;c.address=o.customer.address||c.address;
    c.orders+=1;c.totalSpent+=Number(o.total||0);
    c.createdAt=Math.min(c.createdAt||o.createdAt,o.createdAt||c.createdAt);
    c.lastOrderAt=Math.max(c.lastOrderAt||0,o.createdAt||0);
  });
  return Object.values(map).sort((a,b)=>(b.lastOrderAt||0)-(a.lastOrderAt||0));
}
function fbPendingIds(){const v=loadJSON(FB_PENDING_KEY,[]);return Array.isArray(v)?v:[]}
function fbKnownIds(){const v=loadJSON(FB_KNOWN_KEY,[]);return Array.isArray(v)?v:[]}
function fbMarkKnown(id){const ids=fbKnownIds();if(id&&!ids.includes(id)){ids.push(id);localStorage.setItem(FB_KNOWN_KEY,JSON.stringify(ids.slice(-500)))}}
function fbForgetKnown(id){localStorage.setItem(FB_KNOWN_KEY,JSON.stringify(fbKnownIds().filter(x=>x!==id)))}
function fbSetPending(id,on){
  let ids=fbPendingIds();
  if(on&&!ids.includes(id))ids.push(id);
  if(!on)ids=ids.filter(x=>x!==id);
  localStorage.setItem(FB_PENDING_KEY,JSON.stringify(ids));
}
async function fbOrder(order,opts){
  if(!fbOn)return false;
  opts=opts||{};
  const useAuth=opts.auth!==undefined?opts.auth:adminLoggedIn();
  try{
    await fbFetch("orders/"+encodeURIComponent(order.id),{method:"PUT",auth:useAuth,body:clone(order)});
    fbSetPending(order.id,false);fbMarkKnown(order.id);
    fbSetState({status:"connected",lastSyncAt:Date.now(),lastPushAt:Date.now(),lastError:""});
    return true;
  }catch(e){
    fbSetPending(order.id,true);
    fbSetState({status:"error",lastError:e.message});
    return false;
  }
}
async function fbDeleteOrder(id){
  if(!fbOn)return true;
  try{
    await fbFetch("orders/"+encodeURIComponent(id),{method:"DELETE",auth:true});
    fbSetPending(id,false);fbForgetKnown(id);
    fbSetState({status:"connected",lastSyncAt:Date.now(),lastPushAt:Date.now(),lastError:""});
    return true;
  }catch(e){
    fbSetState({status:"error",lastError:e.message});
    throw e;
  }
}
async function fbRetryPendingOrders(){
  if(!fbOn)return true;
  let ok=true;
  for(const id of fbPendingIds()){
    const order=db.orders.find(o=>o.id===id);
    if(!order){fbSetPending(id,false);continue}
    if(!await fbOrder(order))ok=false;
  }
  return ok;
}
async function fbPushCustomers(){
  if(!fbOn||!adminLoggedIn())return false;
  try{
    await fbFetch("customers",{method:"PUT",auth:true,body:collectionToMap(db.customers)});
    fbSetState({status:"connected",lastSyncAt:Date.now(),lastPushAt:Date.now(),lastError:""});
    return true;
  }catch(e){fbSetState({status:"error",lastError:e.message});return false}
}
function fbApplyOrderStock(order,restore){
  let changed=false;
  (order.items||[]).forEach(i=>{
    const p=product(i.productId);
    if(!p)return;
    if(restore){p.stock=Math.max(0,(p.stock||0)+i.qty);p.sold=Math.max(0,(p.sold||0)-i.qty)}
    else{p.stock=Math.max(0,(p.stock||0)-i.qty);p.sold=(p.sold||0)+i.qty}
    changed=true;
  });
  return changed;
}
async function fbPullOrdersCustomers(){
  if(!fbOn||!adminLoggedIn())return{changed:false};
  const parts=await Promise.all([fbFetch("orders",{auth:true}),fbFetch("customers",{auth:true})]);
  const remoteOrders=fbEntries(parts[0]).map(e=>normalizeOrder(e[1],e[0]));
  const remoteCustomers=fbEntries(parts[1]).map(e=>normalizeCustomer(e[1],e[0]));
  const before=JSON.stringify([db.orders,db.customers]);
  const pending=fbPendingIds();
  const known=fbKnownIds();
  const merged={};
  remoteOrders.forEach(o=>{merged[o.id]=o});
  db.orders.forEach(local=>{
    const remote=merged[local.id];
    if(!remote){
      if(known.includes(local.id)){fbSetPending(local.id,false);fbForgetKnown(local.id)}
      else{merged[local.id]=local;fbSetPending(local.id,true)}
    }
    else if(pending.includes(local.id)&&(local.updatedAt||0)>(remote.updatedAt||0))merged[local.id]=local;
  });
  remoteOrders.forEach(o=>fbMarkKnown(o.id));
  db.orders=Object.values(merged).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
  let stockChanged=false;
  const ordersToPush=[];
  db.orders.forEach(o=>{
    if(o.stockApplied===undefined){o.stockApplied=true;o.stockRestored=Boolean(o.stockRestored);ordersToPush.push(o)}
    else if(o.stockApplied===false&&o.status!=="cancelled"){
      if(fbApplyOrderStock(o,false))stockChanged=true;
      o.stockApplied=true;o.stockRestored=false;o.updatedAt=Date.now();ordersToPush.push(o);
    }
  });
  db.customers=deriveCustomers(db.orders,[...remoteCustomers,...db.customers]);
  persistDB();
  fbSetState({status:"connected",lastSyncAt:Date.now(),lastPullAt:Date.now(),lastError:""});
  for(const o of ordersToPush)await fbOrder(o,{auth:true});
  if(stockChanged)await fbPushCatalog();
  const remoteCustomerJson=JSON.stringify([...remoteCustomers].sort((a,b)=>String(a.id).localeCompare(String(b.id))));
  const localCustomerJson=JSON.stringify([...db.customers].sort((a,b)=>String(a.id).localeCompare(String(b.id))));
  if(remoteCustomerJson!==localCustomerJson)await fbPushCustomers();
  await fbRetryPendingOrders();
  const after=JSON.stringify([db.orders,db.customers]);
  return{changed:before!==after};
}
async function fbFetchOrder(id){
  if(!fbOn)return null;
  const data=await fbFetch("orders/"+encodeURIComponent(id));
  if(data)fbMarkKnown(id);
  return data?normalizeOrder(data,id):null;
}
function fbCurrentParts(){
  const raw=location.hash.replace(/^#\/?/,"");
  return raw.split("?")[0].split("/").filter(Boolean);
}
function fbRefreshUI(catalogChanged,ordersChanged){
  if(!catalogChanged&&!ordersChanged){renderChrome();renderFbStatus();return}
  const parts=fbCurrentParts();
  const active=document.activeElement;
  const editing=active&&app.contains(active)&&/INPUT|TEXTAREA|SELECT/.test(active.tagName);
  if(parts[0]==="checkout"||editing){renderChrome();renderFbStatus();return}
  if(parts[0]==="admin"){
    if(!adminLoggedIn()){renderChrome();renderFbStatus();return}
    const params=new URLSearchParams(location.hash.split("?")[1]||"");
    const tab=params.get("tab")||"dashboard";
    if(tab==="dashboard"||tab==="orders"||tab==="customers")route(true);
    else{renderChrome();renderFbStatus()}
    return;
  }
  route(true);
}
async function fbSyncNow(opts){
  opts=opts||{};
  if(!fbOn){renderFbStatus();return false}
  if(fbSyncPromise)return fbSyncPromise;
  fbSyncPromise=(async()=>{
    fbSetState({status:fbState.lastSyncAt?"syncing":"connecting"});
    try{
      const catalog=await fbPullCatalog(opts);
      let ordersChanged=false;
      if(adminLoggedIn()){
        if(catalog.empty)await fbPushCatalog();
        const pulled=await fbPullOrdersCustomers();
        ordersChanged=pulled.changed;
      }else{
        await fbRetryPendingOrders();
      }
      if(!fbState.lastError)fbSetState({status:"connected",lastSyncAt:Date.now()});
      fbRefreshUI(catalog.changed,ordersChanged);
      return true;
    }catch(e){
      fbSetState({status:"error",lastError:e.message});
      renderFbStatus();
      return false;
    }finally{fbSyncPromise=null}
  })();
  return fbSyncPromise;
}
async function fbAfterAdminLogin(){
  fbLastAdminSyncAt=Date.now();
  if(fbSyncPromise)await fbSyncPromise;
  const ok=await fbSyncNow();
  if(!ok)toast("⚠️ Admin login হয়েছে, কিন্তু Firebase sync হয়নি। Settings-এ কারণ দেখুন।");
  return ok;
}
function fbStartSync(){
  renderFbStatus();
  if(!fbOn||fbSyncStarted)return;
  fbSyncStarted=true;
  fbSyncNow();
  setInterval(()=>{if(document.visibilityState!=="hidden")fbSyncNow()},20000);
  let focusTimer=null;
  const wake=()=>{clearTimeout(focusTimer);focusTimer=setTimeout(()=>fbSyncNow(),700)};
  window.addEventListener("focus",wake);
  window.addEventListener("online",wake);
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")wake()});
}
window.HomeOfEdgesSync={signIn:fbSignIn,changePassword:fbChangePassword,ensureToken:fbEnsureToken,pullCatalog:fbPullCatalog,pushCatalog:fbPushCatalog,pullOrdersCustomers:fbPullOrdersCustomers,pushOrder:fbOrder,deleteOrder:fbDeleteOrder,fetchOrder:fbFetchOrder,syncNow:()=>fbSyncNow(),normalizeCollection,collectionToMap,deriveCustomers,adminLoggedIn:()=>adminLoggedIn(),state:()=>Object.assign({},fbState),db:()=>db};
function normalizeBdPhone(v){let d=String(v||"").trim().replace(/[\s\-()]/g,"");if(d.startsWith("+880"))d="0"+d.slice(4);else if(d.startsWith("880")&&d.length===13)d="0"+d.slice(3);return d}
function isPlaceholderNumber(v){return !v||/X/i.test(String(v))}
function isValidBdPhone(v){return /^01[3-9]\d{8}$/.test(normalizeBdPhone(v))}
function placeholderFields(st){const out=[];if(isPlaceholderNumber(st.phone))out.push("Contact Phone");if(isPlaceholderNumber(st.bkashNumber))out.push("bKash Number");if(isPlaceholderNumber(st.nagadNumber))out.push("Nagad Number");return out}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function safeImgUrl(u){
  const v=String(u==null?"":u).trim();
  if(!v||/[\s'"()\\<>]/.test(v))return "assets/logo.svg";
  if(v.length<=1100000&&/^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/i.test(v))return v;
  if(/^https?:\/\//i.test(v)||v.startsWith("assets/")||v.startsWith("./assets/"))return v;
  return "assets/logo.svg";
}
function safeLinkUrl(u){
  const v=String(u==null?"":u).trim();
  if(!v||/[\s'"\\<>]/.test(v))return "#/category/all";
  if(v.startsWith("#/")||v==="#")return v;
  if(/^https:\/\//i.test(v))return v;
  return "#/category/all";
}
function tk(n){return "৳"+Number(n||0).toLocaleString("en-IN")}
function discount(p){return p.oldPrice>p.price?Math.round((1-p.price/p.oldPrice)*100):0}
function stars(r){const full=Math.max(0,Math.min(5,Math.round(Number(r)||0)));return "★".repeat(full)+"☆".repeat(5-full)}
function catName(id){const c=db.categories.find(x=>x.id===id);return c?c.name:"General"}
function product(id){return db.products.find(p=>p.id===id)}
function imgFallback(el){if(el.dataset.fallback)return;el.dataset.fallback="1";el.src="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d1fae5"/><stop offset="1" stop-color="#fce7f3"/></linearGradient></defs><rect width="800" height="800" fill="url(#g)"/><rect x="300" y="180" width="200" height="200" rx="52" fill="#0e9f6e"/><path d="M335 295 400 235l65 60" fill="none" stroke="#ff6b9d" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/><path d="M355 282v58a14 14 0 0 0 14 14h62a14 14 0 0 0 14-14v-58l-45-42Z" fill="#fff8f3"/><path d="M400 338c-17-12-25-20-25-30 0-7 5-12 12-12 5 0 10 3 13 7 3-4 8-7 13-7 7 0 12 5 12 12 0 10-8 18-25 30Z" fill="#ff6b9d"/><text x="400" y="460" font-size="44" font-family="Arial" font-weight="bold" fill="#0b6e4f" text-anchor="middle">Home of Edges</text></svg>')}
window.imgFallback=imgFallback;
document.addEventListener("error",e=>{const t=e.target;if(t&&t.tagName==="IMG")imgFallback(t)},true);
let toastTimer=null,toastClearTimer=null;function toast(msg){const t=document.getElementById("toast");if(!t)return;clearTimeout(toastTimer);clearTimeout(toastClearTimer);t.textContent=msg;t.classList.remove("show");void t.offsetWidth;t.classList.add("show");toastTimer=setTimeout(()=>{t.classList.remove("show");toastClearTimer=setTimeout(()=>{if(!t.classList.contains("show"))t.textContent=""},350)},2600)}
function saveCart(){localStorage.setItem(CART_KEY,JSON.stringify(cart));renderChrome()}
function saveWish(){localStorage.setItem(WISH_KEY,JSON.stringify(wish));renderChrome()}
function cartCount(){return cart.reduce((s,i)=>s+i.qty,0)}
function cartSubtotal(){return cart.reduce((s,i)=>{const p=product(i.id);return s+(p?p.price*i.qty:0)},0)}
function renderChrome(){
  const fad=document.getElementById("footerAppDownload");if(fad)fad.style.display=inAndroidApp()?"none":"";
  document.getElementById("cartCount").textContent=cartCount();
  document.getElementById("wishCount").textContent=wish.length;
  const cats=[...db.categories].filter(c=>c.active!==false).sort((a,b)=>(a.sort||0)-(b.sort||0));
  document.getElementById("catNavIn").innerHTML='<a class="all-cat" href="#/category/all">☰ All Categories</a><a href="#/">Home</a>'+cats.map(c=>'<a href="#/category/'+c.id+'">'+esc(c.name)+"</a>").join("")+'<a class="offer-link" href="#/category/all?sort=discount">🔥 Hot Deals</a>';
  document.querySelectorAll("[data-cart-count]").forEach(el=>{el.textContent=cartCount()});
  document.querySelectorAll("[data-wish-count]").forEach(el=>{el.textContent=wish.length});
  document.getElementById("drawerCats").innerHTML='<a href="#/">🏠 Home</a>'+cats.map(c=>'<a href="#/category/'+c.id+'">'+esc(c.icon||"")+" "+esc(c.name)+"</a>").join("")+'<a href="#/cart">🛒 Cart</a><a href="#/wishlist">♡ Wishlist</a><a href="#/track">📦 Track Order</a><a href="#/how-to-order">🛍 How to Order</a><a href="#/contact">📞 Contact</a><a href="#/admin">🔐 Admin Login</a>';
  document.getElementById("footerCats").innerHTML=cats.map(c=>'<a href="#/category/'+c.id+'">'+esc(c.name)+"</a>").join("");
  const st=db.settings||{};
  const ann=document.getElementById("topAnnouncement");if(ann)ann.textContent="🚚 "+(st.announcement||"সারাদেশে ক্যাশ অন ডেলিভারি");
  const phone=st.phone||"01XXX-XXXXXX",phoneHref=isValidBdPhone(phone)?"tel:+88"+normalizeBdPhone(phone):"#/contact";
  const tp=document.getElementById("topPhone");if(tp){tp.textContent="📞 "+phone;tp.href=phoneHref}
  const fa=document.getElementById("footerAddress");if(fa)fa.textContent=st.address||"Chittagong, Bangladesh";
  const fp=document.getElementById("footerPhone");if(fp){fp.textContent="📞 "+phone;fp.href=phoneHref}
  const fe=document.getElementById("footerEmail");if(fe&&st.email){fe.textContent="✉️ "+st.email;fe.href=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(st.email)?"mailto:"+st.email:"#/contact"}
  document.querySelectorAll("[data-shop-name]").forEach(el=>{el.textContent=st.shopName||"Home of Edges"});
  document.querySelectorAll("[data-shop-domain]").forEach(el=>{el.textContent=st.domain||"homeofedges.com"});
  document.title=(st.shopName||"Home of Edges")+" — Baby Shoes, Dresses, Diapers, Toys & Care | "+(st.domain||"homeofedges.com");
  const curHash=location.hash||"#/";
  document.querySelectorAll(".catnav a,.mobile-nav a,.drawer a").forEach(a=>{
    const href=a.getAttribute("href")||"";
    const on=href===curHash||(href==="#/"&&(!location.hash||location.hash==="#"))||(href.startsWith("#/category/")&&curHash.startsWith(href.split("?")[0]));
    a.classList.toggle("active",Boolean(on));
    if(on)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");
  });
  const dl=document.getElementById("searchSuggestions");
  if(dl)dl.innerHTML=db.products.filter(p=>p.active!==false).slice(0,60).map(p=>'<option value="'+esc(p.name)+'"></option>').join("");
}
