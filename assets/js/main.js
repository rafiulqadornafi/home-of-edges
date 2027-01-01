function scrollTopNow(){
  try{window.scrollTo({top:0,left:0,behavior:"instant"})}catch(e){window.scrollTo(0,0)}
  if(document.documentElement)document.documentElement.scrollTop=0;
  if(document.body)document.body.scrollTop=0;
}
function restoreScroll(y){
  try{window.scrollTo({top:y||0,left:0,behavior:"instant"})}catch(e){window.scrollTo(0,y||0)}
}
function navigate(hash){
  if(location.hash===hash){closeDrawer();route()}
  else location.hash=hash;
}
function scrollMsgIntoView(id){
  const el=document.getElementById(id);
  if(el&&el.innerHTML&&el.scrollIntoView)try{el.scrollIntoView({block:"center",behavior:"instant"})}catch(e){el.scrollIntoView()}
}
function card(p){
  const d=discount(p),inWish=wish.includes(p.id);
  return '<article class="card" data-card-product="'+esc(p.id)+'">'+(d?'<span class="badge">-'+d+'% OFF</span>':"")+
  '<button class="wish-btn '+(inWish?"on":"")+'" data-wish="'+esc(p.id)+'" aria-label="Wishlist">'+(inWish?"♥":"♡")+"</button>"+
  '<a class="card-img" href="#/product/'+encodeURIComponent(p.id)+'"><img loading="lazy" src="'+esc(safeImgUrl(p.image))+'" alt="'+esc(p.name)+'"></a>'+
  '<div class="card-body"><span class="card-cat">'+esc(catName(p.category))+'</span>'+
  '<a class="card-name" href="#/product/'+encodeURIComponent(p.id)+'">'+esc(p.name)+"</a>"+
  '<span class="stars">'+stars(p.rating||0)+" <small>"+(p.rating||0)+" ("+(p.reviews||0)+' reviews)</small></span>'+
  '<span class="price-row"><span class="price">'+tk(p.price)+"</span>"+(d?'<span class="old-price">'+tk(p.oldPrice)+"</span>":"")+"</span>"+
  '<span class="stock-note '+(p.stock<=10?"low":"")+'">'+(p.stock>0?(p.stock<=10?"মাত্র "+p.stock+"টি বাকি!":"In stock"):"Out of stock")+"</span>"+
  '<div class="card-actions"><button class="add-btn" data-add="'+esc(p.id)+'" '+(p.stock<=0?"disabled":"")+'>🛒 Add to Cart</button>'+
  '<button class="buy-btn" data-buy="'+esc(p.id)+'" '+(p.stock<=0?"disabled":"")+">Buy Now</button></div></div></article>";
}
function addToCart(id,size,qty,goCheckout){
  const p=product(id);if(!p)return;
  size=size||(p.sizes&&p.sizes[0])||"Standard";qty=qty||1;
  const line=cart.find(i=>i.id===id&&i.size===size);
  const inCart=line?line.qty:0;
  if(inCart+qty>p.stock){toast("দুঃখিত, স্টকে মাত্র "+p.stock+"টি আছে");return}
  if(line)line.qty+=qty;else cart.push({id,size,qty});
  saveCart();toast("🛒 কার্টে যোগ হয়েছে: "+p.name.slice(0,38));
  if(goCheckout)navigate("#/checkout");
}
function section(title,link,items){
  if(!items.length)return "";
  return '<section class="section-box"><div class="section-head"><h2>'+title+'</h2><a class="view-all" href="'+link+'">View All →</a></div><div class="grid">'+items.map(card).join("")+"</div></section>";
}
function flashConfig(){
  const s=(db&&db.settings)||{};
  return{
    enabled:s.flashEnabled!==false,
    title:String(s.flashTitle||"Flash Sale").slice(0,60),
    subtitle:String(s.flashSubtitle||"Hot Deals of the Day").slice(0,80),
    endAt:Number(s.flashEndAt)||0,
    repeatDaily:s.flashRepeatDaily!==false
  };
}
function flashEndTime(nowMs){
  const cfg=flashConfig(),now=nowMs||Date.now();
  if(cfg.endAt>0){
    let end=cfg.endAt;
    if(end<=now&&cfg.repeatDaily){
      const day=24*60*60*1000;
      end+=Math.ceil((now-end+1)/day)*day;
    }
    return end;
  }
  const end=new Date(now);end.setHours(23,59,59,999);
  return end.getTime();
}
function flashIsLive(nowMs){
  const cfg=flashConfig();
  return cfg.enabled&&flashEndTime(nowMs)>(nowMs||Date.now());
}
function flashCountdownText(nowMs){
  const left=Math.max(0,Math.floor((flashEndTime(nowMs)-(nowMs||Date.now()))/1000));
  const h=String(Math.floor(left/3600)).padStart(2,"0"),m=String(Math.floor(left%3600/60)).padStart(2,"0"),sec=String(left%60).padStart(2,"0");
  return h+":"+m+":"+sec;
}
function flashSection(items){
  if(!items.length||!flashIsLive())return "";
  const cfg=flashConfig();
  return '<section class="section-box flash-box"><div class="flash-head"><h2>⚡ '+esc(cfg.title)+'</h2><span class="flash-sub">'+esc(cfg.subtitle)+'</span><span class="countdown" id="flashCountdown" data-flash-countdown aria-label="Flash sale time remaining"></span><a class="view-all light" href="#/category/all?sort=discount">Shop More →</a></div><div class="grid">'+items.map(card).join("")+"</div></section>";
}
function tickFlashCountdown(){
  const boxes=document.querySelectorAll("[data-flash-countdown]");
  if(!boxes.length)return;
  const parts=flashCountdownText().split(":");
  const html="<b>"+parts[0]+"</b>:<b>"+parts[1]+"</b>:<b>"+parts[2]+"</b>";
  boxes.forEach(box=>{if(box.innerHTML!==html)box.innerHTML=html});
}
function startFlashCountdown(){
  tickFlashCountdown();
  if(window._flashTimer)return;
  window._flashTimer=setInterval(tickFlashCountdown,500);
  document.addEventListener("visibilitychange",tickFlashCountdown);
  window.addEventListener("focus",tickFlashCountdown);
  window.addEventListener("pageshow",tickFlashCountdown);
}
function setStr(key,def){const v=(db.settings||{})[key];return v==null||String(v).trim()===""?def:String(v)}
function homeConfig(){
  return{
    sidePromos:[
      {cls:"pink",title:setStr("sidePromo1Title","Baby Dresses"),text:setStr("sidePromo1Text","Up to 40% OFF"),link:setStr("sidePromo1Link","#/category/baby-dresses"),cta:"Shop Now →"},
      {cls:"green",title:setStr("sidePromo2Title","Diaper Fest"),text:setStr("sidePromo2Text",tk(db.settings.freeDeliveryOver)+"+ অর্ডারে ফ্রি ডেলিভারি"),link:setStr("sidePromo2Link","#/category/diapers"),cta:"Buy Now →"},
      {cls:"orange",title:setStr("sidePromo3Title","Hot Deals"),text:setStr("sidePromo3Text","সবচেয়ে বড় ছাড়ের পণ্য"),link:setStr("sidePromo3Link","#/category/all?sort=discount"),cta:"See Offers →"}
    ],
    features:[
      ["🚚",setStr("service1Title","সারাদেশে ডেলিভারি"),setStr("service1Text","Cash on Delivery available"),"#/delivery"],
      ["🛡️",setStr("service2Title","100% নিরাপদ পণ্য"),setStr("service2Text","Baby-safe halal materials"),"#/about"],
      ["💳",setStr("service3Title","সহজ পেমেন্ট"),setStr("service3Text","bKash · Nagad · Visa · COD"),"#/payment"],
      ["↩️",setStr("service4Title","সহজ রিটার্ন"),setStr("service4Text","7-day easy replacement"),"#/returns"]
    ],
    promoCards:[
      {title:setStr("promoCard1Title","Baby Dresses up to 40% OFF"),text:setStr("promoCard1Text","পার্টির জন্য প্রিমিয়াম কালেকশন"),link:setStr("promoCard1Link","#/category/baby-dresses"),image:setStr("promoCard1Image","https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=1000&q=80&auto=format&fit=crop"),btn:"Shop Dresses",grad:"linear-gradient(90deg,rgba(190,24,93,.75),rgba(190,24,93,.2))"},
      {title:setStr("promoCard2Title","Diaper & Care Essentials"),text:setStr("promoCard2Text",tk(db.settings.freeDeliveryOver)+"+ অর্ডারে ফ্রি ডেলিভারি"),link:setStr("promoCard2Link","#/category/diapers"),image:setStr("promoCard2Image","https://images.unsplash.com/photo-1519689680058-324335c77eba?w=1000&q=80&auto=format&fit=crop"),btn:"Shop Now",grad:"linear-gradient(90deg,rgba(11,110,79,.8),rgba(11,110,79,.2))"}
    ],
    appBannerEnabled:(db.settings||{}).appBannerEnabled!==false,
    appBannerTitle:setStr("appBannerTitle","Home of Edges Android App ডাউনলোড করুন"),
    appBannerText:setStr("appBannerText","অ্যাপ থেকে সহজে অর্ডার করুন — website-এর সব product, price ও offer অ্যাপেও live update হবে।"),
    helpTitle:setStr("helpTitle","কেন Home of Edges?"),
    helpText:setStr("helpText","নিরাপদ বেবি পণ্য, সঠিক দাম আর সহজ অর্ডার — চট্টগ্রাম থেকে সারাদেশে ডেলিভারি। অর্ডারের পর আমাদের টিম কল করে কনফার্ম করে, তাই ভুল অর্ডারের ঝামেলা নেই।")
  };
}
function homePage(){
  const banners=db.banners.filter(b=>b.active!==false).sort((a,b)=>(a.sort||0)-(b.sort||0));
  const active=db.products.filter(p=>p.active!==false);
  const hot=[...active].filter(p=>p.hotDeal).sort((a,b)=>discount(b)-discount(a)).slice(0,10);
  const trending=[...active].filter(p=>p.trending).sort((a,b)=>(b.sold||0)-(a.sold||0)).slice(0,10);
  const recommended=[...active].sort((a,b)=>(b.rating||0)-(a.rating||0)).slice(0,10);
  const cats=[...db.categories].filter(c=>c.active!==false).sort((a,b)=>(a.sort||0)-(b.sort||0));
  heroIdx=0;
  const hc=homeConfig();
  app.innerHTML=
  '<div class="hero-wrap"><aside class="side-cats"><h3>☰ Categories</h3>'+cats.map(c=>'<a href="#/category/'+c.id+'"><span>'+esc(c.icon||"👶")+" "+esc(c.name)+'</span><small>'+active.filter(p=>p.category===c.id).length+'</small><i>›</i></a>').join("")+'<a class="side-all" href="#/category/all"><span>🔥 All Products & Offers</span><i>›</i></a></aside>'+
  '<section class="hero" id="hero">'+banners.map((b,i)=>'<div data-go-link="'+esc(safeLinkUrl(b.link))+'" class="hero-slide '+(i===0?"active":"")+'" style="background-image:linear-gradient(90deg,rgba(6,60,42,.78),rgba(6,60,42,.25)),url(\''+esc(safeImgUrl(b.image))+'\')"><div class="hero-text"><span class="tag">'+esc(b.tag)+"</span><h1>"+esc(b.title)+"</h1><p>"+esc(b.subtitle)+'</p><a class="btn orange" href="'+esc(safeLinkUrl(b.link))+'">'+esc(b.cta||"Shop Now")+" →</a></div></div>").join("")+

  '<div class="hero-dots">'+banners.map((b,i)=>'<button data-dot="'+i+'" aria-label="Banner '+(i+1)+'" class="'+(i===0?"active":"")+'"></button>').join("")+"</div></section>"+
  '<div class="side-promos">'+hc.sidePromos.map(sp=>'<a class="side-promo '+sp.cls+'" href="'+esc(safeLinkUrl(sp.link))+'"><b>'+esc(sp.title)+'</b><span>'+esc(sp.text)+'</span><small>'+esc(sp.cta)+'</small></a>').join("")+'</div></div>'+
  '<div class="features">'+hc.features.map(f=>'<a class="feature" href="'+f[3]+'"><span>'+f[0]+"</span><div><b>"+esc(f[1])+"</b><small>"+esc(f[2])+"</small></div></a>").join("")+"</div>"+
  flashSection(hot)+
  '<section class="section-box"><div class="section-head"><h2>Categories</h2><a class="view-all" href="#/category/all">All Products →</a></div>'+
  '<div class="cat-tiles">'+cats.map(c=>'<a class="cat-tile" href="#/category/'+c.id+'"><span>'+esc(c.icon||"👶")+"</span><b>"+esc(c.name)+"</b><small>"+active.filter(p=>p.category===c.id).length+" products</small></a>").join("")+"</div></section>"+
  '<div class="promo">'+hc.promoCards.map((pc,i)=>'<div class="promo-card" data-go-link="'+esc(safeLinkUrl(pc.link))+'" style="background-image:'+pc.grad+',url(\''+esc(safeImgUrl(pc.image))+'\')"><h3>'+esc(pc.title)+'</h3><p>'+esc(pc.text)+'</p><a class="btn'+(i?" orange":"")+'" href="'+esc(safeLinkUrl(pc.link))+'">'+esc(pc.btn)+'</a></div>').join("")+'</div>'+
  section("Trending Products","#/category/all?sort=popular",trending)+
  section("Just For You","#/category/all?sort=rating",recommended)+
  '<section class="section-box brand-box"><div class="section-head"><h2>Shop with Confidence</h2></div><div class="brand-strip"><a href="#/payment">bKash</a><a href="#/payment">Nagad</a><a href="#/payment">VISA</a><a href="#/payment">Cash on Delivery</a><a href="#/delivery">🚚 Home Delivery</a><a href="#/returns">↩️ Easy Return</a></div></section>'+
  (hc.appBannerEnabled&&!inAndroidApp()?'<section class="app-download"><div class="app-download-text"><span>📱</span><div><h2>'+esc(hc.appBannerTitle)+'</h2><p>'+esc(hc.appBannerText)+'</p></div></div><a class="btn orange app-download-btn" href="https://homeofedges.vercel.app/HomeOfEdges.apk?v='+APP_VERSION+'" download>⬇ Download Android App</a></section>':"")+
  '<section class="help-strip"><div><h2>'+esc(hc.helpTitle)+'</h2><p>'+esc(hc.helpText)+'</p></div><div class="help-links"><a href="#/how-to-order">🛍 How to Order</a><a href="#/delivery">🚚 Delivery Info</a><a href="#/returns">↩️ Return & Refund</a><a href="#/payment">💳 Payment Info</a><a href="#/faq">❓ FAQ</a><a href="#/contact">📞 Contact Us</a></div></section>';
  startHero(banners.length);
  startFlashCountdown();
}
function startHero(n){
  clearInterval(heroTimer);
  const hero=document.getElementById("hero");
  if(!hero||n<1)return;
  const show=i=>{heroIdx=((i%n)+n)%n;document.querySelectorAll(".hero-slide").forEach((s,j)=>s.classList.toggle("active",j===heroIdx));document.querySelectorAll("[data-dot]").forEach((d,j)=>d.classList.toggle("active",j===heroIdx))};
  show(heroIdx||0);
  if(n<2)return;
  let paused=false;
  const play=()=>{clearInterval(heroTimer);if(!paused)heroTimer=setInterval(()=>show(heroIdx+1),4000)};
  const pause=()=>{paused=true;clearInterval(heroTimer)};
  const resume=()=>{paused=false;play()};
  play();
  hero.onmouseenter=pause;hero.onmouseleave=resume;
  hero.onfocusin=pause;hero.onfocusout=resume;
  let touchX=null;
  hero.ontouchstart=e=>{pause();touchX=e.touches&&e.touches[0]?e.touches[0].clientX:null};
  hero.ontouchend=e=>{
    const x=e.changedTouches&&e.changedTouches[0]?e.changedTouches[0].clientX:null;
    if(touchX!=null&&x!=null&&Math.abs(x-touchX)>40){window._heroSwipeAt=Date.now();show(heroIdx+(x<touchX?1:-1))}
    touchX=null;resume();
  };
  document.querySelectorAll("[data-dot]").forEach(d=>d.onclick=()=>{show(+d.dataset.dot);play()});
}
function listingPage(catId,params){
  const q=(params.get("q")||"").toLowerCase(),sort=params.get("sort")||"featured",page=Math.max(1,+params.get("page")||1),per=12;
  let items=db.products.filter(p=>p.active!==false);
  if(catId&&catId!=="all")items=items.filter(p=>p.category===catId);
  if(q)items=items.filter(p=>(p.name+" "+catName(p.category)+" "+(p.description||"")).toLowerCase().includes(q));
  const minP=+params.get("min")||0,maxP=+params.get("max")||0;
  if(minP)items=items.filter(p=>p.price>=minP);
  if(maxP)items=items.filter(p=>p.price<=maxP);
  if(sort==="price-low")items.sort((a,b)=>a.price-b.price);
  else if(sort==="price-high")items.sort((a,b)=>b.price-a.price);
  else if(sort==="discount")items.sort((a,b)=>discount(b)-discount(a));
  else if(sort==="rating")items.sort((a,b)=>(b.rating||0)-(a.rating||0));
  else if(sort==="popular")items.sort((a,b)=>(b.sold||0)-(a.sold||0));
  else items.sort((a,b)=>(b.featured?1:0)-(a.featured?1:0));
  const title=q?'Search: "'+esc(params.get("q"))+'"':(catId==="all"?"All Products":esc(catName(catId)));
  const pages=Math.max(1,Math.ceil(items.length/per)),pageItems=items.slice((page-1)*per,page*per);
  const base="#/category/"+(catId||"all")+"?q="+encodeURIComponent(params.get("q")||"")+"&min="+(params.get("min")||"")+"&max="+(params.get("max")||"")+"&sort="+sort;
  app.innerHTML='<p class="crumbs"><a href="#/">Home</a> › '+title+'</p><div class="section-head" style="margin-top:0"><h2>'+title+'</h2><span>'+items.length+' products</span></div>'+
  '<form class="toolbar" id="filterForm"><input class="grow" name="q" placeholder="Search in products..." value="'+esc(params.get("q")||"")+'">'+
  '<input name="min" type="number" min="0" placeholder="Min ৳" style="width:105px" value="'+esc(params.get("min")||"")+'"><input name="max" type="number" min="0" placeholder="Max ৳" style="width:105px" value="'+esc(params.get("max")||"")+'">'+
  '<select name="sort">'+[["featured","Featured"],["popular","Most Popular"],["rating","Top Rated"],["discount","Biggest Discount"],["price-low","Price: Low to High"],["price-high","Price: High to Low"]].map(o=>'<option value="'+o[0]+'" '+(sort===o[0]?"selected":"")+">"+o[1]+"</option>").join("")+'</select><button class="btn small orange filter-btn" type="submit">🔍 Filter</button>'+((q||minP||maxP||sort!=="featured")?'<a class="btn small ghost clear-filter" href="#/category/'+(catId||"all")+'">✕ Clear</a>':"")+'</form>'+
  (pageItems.length?'<div class="grid">'+pageItems.map(card).join("")+"</div>":'<div class="empty"><span>🔍</span><h3>কোনো পণ্য পাওয়া যায়নি</h3><p>অন্য নামে খুঁজুন অথবা সব পণ্য দেখুন।</p><br><a class="btn" href="#/category/all">All Products</a></div>')+
  (pages>1?'<div class="pagination">'+Array.from({length:pages},(_,i)=>'<button data-page="'+(i+1)+'" class="'+(page===i+1?"active":"")+'">'+(i+1)+"</button>").join("")+"</div>":"");
  const filterForm=document.getElementById("filterForm");
  filterForm.onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);navigate("#/category/"+(catId||"all")+"?q="+encodeURIComponent(f.get("q")||"")+"&min="+(f.get("min")||"")+"&max="+(f.get("max")||"")+"&sort="+f.get("sort"))};
  const sortSel=filterForm.querySelector('select[name="sort"]');
  if(sortSel)sortSel.onchange=()=>filterForm.requestSubmit?filterForm.requestSubmit():filterForm.dispatchEvent(new Event("submit",{cancelable:true}));
  document.querySelectorAll("[data-page]").forEach(b=>b.onclick=()=>navigate(base+"&page="+b.dataset.page));
}
function productPage(id){
  const p=product(id);
  if(!p||p.active===false){app.innerHTML='<div class="empty"><span>😢</span><h3>Product not found</h3><br><a class="btn" href="#/category/all">All Products</a></div>';return}
  const d=discount(p),related=db.products.filter(x=>x.category===p.category&&x.id!==p.id&&x.active!==false).slice(0,4);
  let selSize=(p.sizes&&p.sizes[0])||"Standard",qty=1;
  app.innerHTML='<p class="crumbs"><a href="#/">Home</a> › <a href="#/category/'+p.category+'">'+esc(catName(p.category))+"</a> › "+esc(p.name)+"</p>"+
  '<div class="product-layout"><div><div class="zoom-box" id="zoomBox"><img id="mainImg" src="'+esc(safeImgUrl(p.image))+'" alt="'+esc(p.name)+'"><span class="zoom-hint">🔍 Hover / click to zoom</span></div>'+
  '<div class="thumbs"><img class="active" src="'+esc(safeImgUrl(p.image))+'" alt=""></div></div>'+
  '<div class="p-info"><span class="card-cat">'+esc(catName(p.category))+"</span><h1>"+esc(p.name)+"</h1>"+
  '<span class="stars">'+stars(p.rating||0)+" <small>"+(p.rating||0)+" · "+(p.reviews||0)+" reviews · "+(p.sold||0)+" sold</small></span>"+
  '<div class="price-row" style="margin-top:14px"><span class="p-price">'+tk(p.price)+"</span>"+(d?'<span class="old-price" style="font-size:19px">'+tk(p.oldPrice)+'</span><span class="badge" style="position:static">-'+d+"% OFF</span>":"")+"</div>"+
  '<p class="p-desc">'+esc(p.description||"")+"</p>"+
  "<b>Select Size / Variant:</b><div class=\"size-row\" id=\"sizeRow\">"+(p.sizes||["Standard"]).map((s,i)=>'<button class="size-btn '+(i===0?"active":"")+'" data-size="'+esc(s)+'">'+esc(s)+"</button>").join("")+"</div>"+
  '<b>Quantity:</b> <span class="qty" style="margin-left:10px"><button id="qMinus">−</button><input id="qInput" value="1" inputmode="numeric"><button id="qPlus">+</button></span>'+
  ' <span class="stock-note '+(p.stock<=10?"low":"")+'">'+(p.stock>0?"স্টকে আছে: "+p.stock+"টি":"Out of stock")+"</span>"+
  '<div class="p-actions"><button class="btn ghost" id="pAdd" '+(p.stock<=0?"disabled":"")+'>🛒 Add to Cart</button><button class="btn orange" id="pBuy" '+(p.stock<=0?"disabled":"")+">⚡ Buy Now</button></div>"+
  '<div class="meta-list"><a href="#/delivery">🚚 ডেলিভারি: চট্টগ্রামের ভিতরে '+tk(db.settings.deliveryInside)+", বাইরে "+tk(db.settings.deliveryOutside)+" · "+tk(db.settings.freeDeliveryOver)+'+ অর্ডারে ফ্রি</a><a href="#/payment">💳 পেমেন্ট: Cash on Delivery · bKash · Nagad · Visa</a><a href="#/returns">↩️ ৭ দিনের সহজ রিপ্লেসমেন্ট (ত্রুটিপূর্ণ পণ্যে)</a><a href="#/about">🛡️ Baby-safe, halal materials</a></div>'+
  "</div></div>"+section("Related <i>Products</i>","#/category/"+encodeURIComponent(p.category),related);
  const zoom=document.getElementById("zoomBox"),img=document.getElementById("mainImg");
  zoom.onmousemove=e=>{const r=zoom.getBoundingClientRect();img.style.transformOrigin=((e.clientX-r.left)/r.width*100)+"% "+((e.clientY-r.top)/r.height*100)+"%"};
  const openZoom=()=>{const lb=document.getElementById("lightbox");document.getElementById("lightboxImg").src=safeImgUrl(p.image);lb.classList.add("show")};
  zoom.onclick=openZoom;
  document.querySelectorAll(".thumbs img").forEach(th=>th.onclick=openZoom);
  document.querySelectorAll("[data-size]").forEach(b=>b.onclick=()=>{selSize=b.dataset.size;document.querySelectorAll("[data-size]").forEach(x=>x.classList.toggle("active",x===b))});
  const qi=document.getElementById("qInput");
  const setQ=v=>{qty=Math.max(1,Math.min(p.stock||1,v||1));qi.value=qty};
  document.getElementById("qMinus").onclick=()=>setQ(qty-1);
  document.getElementById("qPlus").onclick=()=>setQ(qty+1);
  qi.onchange=()=>setQ(+qi.value);
  document.getElementById("pAdd").onclick=()=>addToCart(p.id,selSize,qty,false);
  document.getElementById("pBuy").onclick=()=>addToCart(p.id,selSize,qty,true);
}
function deliveryFee(area,subtotal){if(subtotal>=db.settings.freeDeliveryOver)return 0;return area==="outside"?db.settings.deliveryOutside:db.settings.deliveryInside}
function cartPage(){
  cart=cart.filter(i=>product(i.id));saveCart();
  if(!cart.length){app.innerHTML='<div class="empty"><span>🛒</span><h3>আপনার কার্ট খালি</h3><p>পছন্দের বেবি পণ্য যোগ করুন।</p><br><a class="btn" href="#/category/all">Start Shopping</a></div>';return}
  const sub=cartSubtotal();
  app.innerHTML='<p class="crumbs"><a href="#/">Home</a> › Cart</p><div class="two-col"><div class="panel"><h3>🛒 Shopping Cart ('+cartCount()+' items)</h3>'+
  cart.map((i,idx)=>{const p=product(i.id);return '<div class="cart-item"><img src="'+esc(safeImgUrl(p.image))+'" alt=""><div><a href="#/product/'+encodeURIComponent(p.id)+'"><h4>'+esc(p.name)+'</h4></a><small>Size: '+esc(i.size)+" · "+tk(p.price)+'</small><span class="qty" style="margin-top:8px"><button data-dec="'+idx+'">−</button><input value="'+i.qty+'" readonly><button data-inc="'+idx+'">+</button></span><br><button class="remove-btn" data-remove="'+idx+'">🗑 Remove</button></div><b>'+tk(p.price*i.qty)+"</b></div>"}).join("")+
  '</div><div class="panel"><h3>Order Summary</h3><div class="summary-row"><span>Subtotal</span><b>'+tk(sub)+'</b></div><div class="summary-row"><span>Delivery</span><b>'+(sub>=db.settings.freeDeliveryOver?"FREE":"Checkout-এ হিসাব হবে")+'</b></div><div class="summary-row total"><span>Total</span><span>'+tk(sub)+'</span></div><br><a class="btn" style="display:block;text-align:center" href="#/checkout">Proceed to Checkout →</a><br><a class="btn ghost" style="display:block;text-align:center" href="#/category/all">Continue Shopping</a></div></div>';
  const rerenderCart=()=>{const y=window.scrollY||0;cartPage();restoreScroll(y)};
  document.querySelectorAll("[data-inc]").forEach(b=>b.onclick=()=>{const i=cart[+b.dataset.inc],p=product(i.id);if(i.qty<p.stock){i.qty++;saveCart();rerenderCart()}else toast("স্টকে আর নেই")});
  document.querySelectorAll("[data-dec]").forEach(b=>b.onclick=()=>{const i=cart[+b.dataset.dec];if(i.qty>1)i.qty--;saveCart();rerenderCart()});
  document.querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>{cart.splice(+b.dataset.remove,1);saveCart();rerenderCart()});
}
function checkoutPage(){
  cart=cart.filter(i=>product(i.id));
  if(!cart.length){navigate("#/cart");return}
  const sub=cartSubtotal();let payMethod="cod";
  app.innerHTML='<p class="crumbs"><a href="#/">Home</a> › <a href="#/cart">Cart</a> › Checkout</p><form id="checkoutForm"><div class="two-col"><div>'+
  '<div class="panel" style="margin-bottom:20px"><h3>📦 Delivery Information</h3><div id="coError"></div>'+
  '<div class="hp-field" aria-hidden="true"><label>Website<input name="website" tabindex="-1" autocomplete="off"></label></div>'+
  '<div class="form-grid"><div class="field"><label>আপনার নাম *</label><input name="name" required maxlength="80" autocomplete="name" placeholder="Full name"></div>'+
  '<div class="field"><label>মোবাইল নম্বর *</label><input name="phone" required maxlength="14" autocomplete="tel" placeholder="01XXXXXXXXX" inputmode="tel"></div></div>'+
  '<div class="field"><label>সম্পূর্ণ ঠিকানা *</label><textarea name="address" required maxlength="300" rows="2" placeholder="বাসা/হোল্ডিং, রোড, এলাকা, জেলা"></textarea></div>'+
  '<div class="form-grid"><div class="field"><label>ডেলিভারি এলাকা *</label><select name="area" id="areaSel"><option value="inside">চট্টগ্রামের ভিতরে ('+tk(db.settings.deliveryInside)+')</option><option value="outside">চট্টগ্রামের বাইরে ('+tk(db.settings.deliveryOutside)+')</option></select></div>'+
  '<div class="field"><label>নোট (ঐচ্ছিক)</label><input name="note" maxlength="300" placeholder="Delivery note"></div></div></div>'+
  '<div class="panel"><h3>💳 Payment Method</h3><div class="pay-options" id="payOptions">'+
  [["cod","pay-cod","COD","Cash on Delivery","পণ্য হাতে পেয়ে টাকা দিন"],["bkash","pay-bkash","bKash","bKash Payment","Send Money: "+db.settings.bkashNumber],["nagad","pay-nagad","Nagad","Nagad Payment","Send Money: "+db.settings.nagadNumber],["visa","pay-visa","VISA","Visa Card","Card gateway শীঘ্রই চালু হচ্ছে"]].map(o=>'<label class="pay-option '+(o[0]==="cod"?"active":"")+'" data-pay="'+o[0]+'"><input type="radio" name="pay" value="'+o[0]+'" '+(o[0]==="cod"?"checked":"")+'><span class="pay-logo '+o[1]+'">'+o[2]+'</span><span><b>'+o[3]+'</b><br><small>'+esc(o[4])+"</small></span></label>").join("")+
  '</div><div id="payDetail"></div></div></div>'+
  '<div class="panel"><h3>Order Summary</h3>'+cart.map(i=>{const p=product(i.id);return '<div class="summary-row"><span>'+esc(p.name.slice(0,34))+"<br><small>"+esc(i.size)+" × "+i.qty+"</small></span><b>"+tk(p.price*i.qty)+"</b></div>"}).join("")+
  '<div class="summary-row"><span>Subtotal</span><b>'+tk(sub)+'</b></div><div class="summary-row"><span>Delivery charge</span><b id="feeOut"></b></div>'+
  '<div class="summary-row total"><span>Total Payable</span><span id="totalOut"></span></div><br>'+
  '<button class="btn orange" style="width:100%;padding:16px" type="submit" id="placeOrderBtn">✅ Place Order</button>'+
  '<p style="color:var(--muted);font-size:13px;margin-top:12px;text-align:center">অর্ডার করলেই আমাদের টিম কল করে কনফার্ম করবে।</p></div></div></form>';
  const feeOut=document.getElementById("feeOut"),totalOut=document.getElementById("totalOut"),areaSel=document.getElementById("areaSel");
  const upd=()=>{const fee=deliveryFee(areaSel.value,sub);feeOut.textContent=fee===0?"FREE":tk(fee);totalOut.textContent=tk(sub+fee)};
  areaSel.onchange=upd;upd();
  const detail=document.getElementById("payDetail");
  const renderPay=()=>{
    if(payMethod==="bkash"||payMethod==="nagad"){
      const num=payMethod==="bkash"?db.settings.bkashNumber:db.settings.nagadNumber;
      detail.innerHTML='<div class="pay-detail">'+(isPlaceholderNumber(num)?'<p class="warn-text">⚠️ এই '+payMethod+' নম্বরটি এখনো shop থেকে সেট করা হয়নি। অনুগ্রহ করে Cash on Delivery বেছে নিন অথবা কল করে অর্ডার কনফার্ম করুন।</p>':"")+'<p style="margin-bottom:12px"><b>'+payMethod+"</b> নম্বরে <b>"+esc(num)+'</b> Send Money করে নিচে তথ্য দিন।</p><div class="form-grid"><div class="field"><label>আপনার '+payMethod+' নম্বর *</label><input name="payNumber" maxlength="14" placeholder="01XXXXXXXXX"></div><div class="field"><label>Transaction ID (TrxID) *</label><input name="trxId" maxlength="30" placeholder="e.g. 9HX7K2ABCD"></div></div></div>';
    }else if(payMethod==="visa"){
      detail.innerHTML='<div class="pay-detail"><p>💳 <b>Visa card payment gateway এখনো চালু হয়নি</b> — তাই এখানে কার্ড নম্বর নেওয়া হচ্ছে না। Visa বেছে অর্ডার করলে আমাদের টিম কল করে পেমেন্টের ব্যবস্থা জানিয়ে দেবে। দ্রুত অর্ডারের জন্য Cash on Delivery, bKash বা Nagad বেছে নিন।</p></div>';
    }else detail.innerHTML='<div class="pay-detail">পণ্য ডেলিভারি পাওয়ার পর ডেলিভারি ম্যানকে <b id="codTotal"></b> টাকা পরিশোধ করুন।</div>';
    const ct=document.getElementById("codTotal");if(ct)ct.textContent=totalOut.textContent;
  };
  renderPay();
  document.querySelectorAll("[data-pay]").forEach(el=>el.onclick=()=>{payMethod=el.dataset.pay;document.querySelectorAll("[data-pay]").forEach(x=>x.classList.toggle("active",x===el));renderPay()});
  document.getElementById("checkoutForm").onsubmit=async e=>{
    e.preventDefault();
    const f=new FormData(e.target),err=document.getElementById("coError"),placeBtn=document.getElementById("placeOrderBtn");
    const name=String(f.get("name")||"").trim().slice(0,80),phone=normalizeBdPhone(f.get("phone")),address=String(f.get("address")||"").trim().slice(0,300),area=f.get("area")==="outside"?"outside":"inside";
    const fail=m=>{err.innerHTML='<div class="error">'+esc(m)+"</div>";if(placeBtn){placeBtn.disabled=false;placeBtn.textContent="✅ Place Order"}scrollTopNow()};
    if(String(f.get("website")||"").trim())return fail("অর্ডার পাঠানো যায়নি। পেজটি আবার লোড করে চেষ্টা করুন।");
    if(name.length<3)return fail("সঠিক নাম লিখুন।");
    if(!isValidBdPhone(phone))return fail("সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (01XXXXXXXXX)।");
    if(address.length<10)return fail("সম্পূর্ণ ঠিকানা লিখুন।");
    const rateNow=Date.now(),rateList=loadJSON(ORDER_RATE_KEY,[]).filter(t=>rateNow-t<15*60*1000);
    if(!adminLoggedIn()&&rateList.length>=4)return fail("অল্প সময়ে অনেকগুলো অর্ডার পাঠানো হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন, অথবা কল করে অর্ডার করুন।");
    if(placeBtn){placeBtn.disabled=true;placeBtn.textContent="⏳ অর্ডার পাঠানো হচ্ছে…"}
    if(fbOn){try{await fbPullCatalog()}catch(ex){}}
    const freshSub=cartSubtotal();
    for(const i of cart){const p=product(i.id);if(!p||i.qty>p.stock)return fail("দুঃখিত, "+(p?p.name:"একটি পণ্য")+" স্টকে পর্যাপ্ত নেই।")}
    const payment={method:payMethod,status:payMethod==="cod"?"pending":"submitted"};
    if(payMethod==="bkash"||payMethod==="nagad"){
      const pn=normalizeBdPhone(f.get("payNumber")),trx=String(f.get("trxId")||"").trim().slice(0,30);
      if(!isValidBdPhone(pn))return fail("সঠিক "+payMethod+" নম্বর দিন।");
      if(!/^[A-Za-z0-9-]{6,30}$/.test(trx))return fail("সঠিক Transaction ID দিন।");
      payment.number=pn;payment.trxId=trx;
    }
    if(payMethod==="visa"){payment.cardBrand="Visa";payment.status="pending"}
    const fee=deliveryFee(area,freshSub);
    const order={id:"BH"+Date.now().toString(36).toUpperCase(),createdAt:Date.now(),status:"pending",
      customer:{name,phone,address,area,note:String(f.get("note")||"").trim().slice(0,300)},
      items:cart.map(i=>{const p=product(i.id);return{productId:p.id,name:p.name,size:i.size,qty:i.qty,price:p.price,image:p.image}}),
      subtotal:freshSub,deliveryFee:fee,total:freshSub+fee,payment,stockApplied:fbOn?adminLoggedIn():true,stockRestored:false,updatedAt:Date.now()};
    cart.forEach(i=>{const p=product(i.id);p.stock=Math.max(0,p.stock-i.qty);p.sold=(p.sold||0)+i.qty});
    db.orders.unshift(order);
    const cust=db.customers.find(c=>c.phone===phone);
    if(cust){cust.name=name;cust.address=address;cust.orders=(cust.orders||0)+1;cust.totalSpent=(cust.totalSpent||0)+order.total;cust.lastOrderAt=Date.now()}
    else db.customers.push({id:"c"+Date.now().toString(36),name,phone,address,orders:1,totalSpent:order.total,createdAt:Date.now(),lastOrderAt:Date.now()});
    cart=[];saveCart();saveDB();
    rateList.push(Date.now());localStorage.setItem(ORDER_RATE_KEY,JSON.stringify(rateList));
    const synced=fbOn?await fbOrder(order):true;
    app.innerHTML='<div class="success-box"><span>🎉</span><h2>অর্ডার সফল হয়েছে!</h2><p>ধন্যবাদ '+esc(name)+'। আমাদের টিম শীঘ্রই '+esc(phone)+' নম্বরে কল করে অর্ডার কনফার্ম করবে।</p><div class="order-id">Order ID: '+esc(order.id)+'</div><p>মোট পরিশোধযোগ্য: <b>'+tk(order.total)+'</b> · Payment: <b>'+esc(payMethod.toUpperCase())+'</b></p>'+(fbOn&&!synced?'<p style="color:#b45309;margin-top:12px">⚠️ Internet/Firebase sync এখনো হয়নি। অর্ডার এই ডিভাইসে saved আছে — internet এলে এই ডিভাইস থেকে আবার sync হবে। Order ID টি রেখে দিন।</p>':"")+'<p style="margin-top:14px;line-height:1.7">Order ID টি সংরক্ষণ করুন — এটি দিয়েই অর্ডার ট্র্যাক করা যাবে।'+(payMethod==="bkash"||payMethod==="nagad"?" পেমেন্ট যাচাই করে আমরা কনফার্ম করব।":payMethod==="visa"?" কার্ড পেমেন্টের ব্যবস্থা জানাতে আমাদের টিম কল করবে।":" পণ্য হাতে পেয়ে ডেলিভারি ম্যানকে টাকা দিন।")+'</p><br><a class="btn" href="#/track?id='+encodeURIComponent(order.id)+'">Track Order</a> <a class="btn ghost" href="#/category/all">Continue Shopping</a></div>';
    scrollTopNow();
  };
}

function wishlistPage(){
  const items=wish.map(product).filter(Boolean);
  app.innerHTML='<p class="crumbs"><a href="#/">Home</a> › Wishlist</p><div class="section-head" style="margin-top:0"><h2>♡ My <i>Wishlist</i></h2></div>'+
  (items.length?'<div class="grid">'+items.map(card).join("")+"</div>":'<div class="empty"><span>♡</span><h3>Wishlist খালি</h3><br><a class="btn" href="#/category/all">Browse Products</a></div>');
}
function trackHTML(order){
  const statusText={pending:"Pending — অপেক্ষমাণ",confirmed:"Confirmed — কনফার্ম হয়েছে",processing:"Processing — প্রস্তুত হচ্ছে",shipped:"Shipped — পাঠানো হয়েছে",delivered:"Delivered — ডেলিভারি হয়েছে",cancelled:"Cancelled — বাতিল"}[order.status]||order.status;
  return '<div class="track-result">'
  +'<div class="track-row"><span class="track-label">Order ID</span><span class="track-value">'+esc(order.id)+'</span></div>'
  +'<div class="track-row"><span class="track-label">Status</span><span class="track-value"><span class="pill info">'+esc(statusText)+'</span></span></div>'
  +'<div class="track-row"><span class="track-label">Payment</span><span class="track-value">'+esc(order.payment.method.toUpperCase())+" ("+esc(order.payment.status)+')</span></div>'
  +'<div class="track-row"><span class="track-label">Total</span><span class="track-value">'+tk(order.total)+'</span></div>'
  +'<div class="track-row"><span class="track-label">Date</span><span class="track-value">'+new Date(order.createdAt).toLocaleString()+'</span></div>'
  +order.items.map(i=>'<div class="track-row"><span class="track-item-name">'+esc(i.name)+"<small>"+esc(i.size)+" × "+i.qty+'</small></span><span class="track-item-price">'+tk(i.price*i.qty)+"</span></div>").join("")
  +"</div>";
}
function trackPage(params){
  const id=(params.get("id")||"").trim().toUpperCase();
  const order=db.orders.find(o=>o.id===id);
  app.innerHTML='<div class="login-box" style="max-width:560px;text-align:left"><div style="text-align:center"><span class="box-icon">📦</span><h2>Track Your Order</h2><p>অর্ডারের Order ID দিয়ে স্ট্যাটাস দেখুন।</p></div>'+
  '<form id="trackForm"><div class="field"><label>Order ID</label><input name="oid" value="'+esc(id)+'" placeholder="e.g. BHXXXXXX" required></div><button class="btn" type="submit">Track</button></form>'+
  '<div id="trackResult">'+(id?(order?trackHTML(order):fbOn?'<p style="margin-top:18px;color:var(--muted)">🔄 Firebase-এ অর্ডার খোঁজা হচ্ছে…</p>':'<div class="error" style="margin-top:18px">এই Order ID পাওয়া যায়নি। ID ঠিকমতো লিখুন।</div>'):"")+"</div></div>";
  document.getElementById("trackForm").onsubmit=e=>{e.preventDefault();navigate("#/track?id="+encodeURIComponent(String(new FormData(e.target).get("oid")||"").trim().toUpperCase()))};
  if(id&&fbOn){
    fbFetchOrder(id).then(remote=>{
      const box=document.getElementById("trackResult");
      if(!box)return;
      if(remote){
        const i=db.orders.findIndex(o=>o.id===remote.id);
        if(i>=0)db.orders[i]=remote;else db.orders.unshift(remote);
        persistDB();
        box.innerHTML=trackHTML(remote);
      }else if(!order)box.innerHTML='<div class="error" style="margin-top:18px">এই Order ID পাওয়া যায়নি। ID ঠিকমতো লিখুন।</div>';
    }).catch(e=>{
      const box=document.getElementById("trackResult");
      if(box&&!order)box.innerHTML='<div class="error" style="margin-top:18px">⚠️ '+esc(e.message)+'</div>';
    });
  }
}
async function hashText(text){const buf=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(text));return[...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,"0")).join("")}
function adminLoggedIn(){
  if(fbAuthOn){const s=fbSession();return Boolean(s&&(s.expiresAt>Date.now()||s.refreshToken))}
  return sessionStorage.getItem(ADMIN_SESSION_KEY)==="1";
}
let loginLockTimer=null;
function loginGuard(){const g=loadJSON(LOGIN_GUARD_KEY,{fails:0,lockedUntil:0});return{fails:Math.max(0,Number(g&&g.fails)||0),lockedUntil:Number(g&&g.lockedUntil)||0}}
function loginLockRemaining(){const g=loginGuard(),left=g.lockedUntil-Date.now();if(left<=0){if(g.lockedUntil)localStorage.removeItem(LOGIN_GUARD_KEY);return 0}return left}
function recordLoginFailure(){const g=loginGuard();g.fails+=1;if(g.fails>=LOGIN_MAX_FAILS)g.lockedUntil=Date.now()+LOGIN_LOCK_MS;localStorage.setItem(LOGIN_GUARD_KEY,JSON.stringify(g));return g}
function resetLoginGuard(){localStorage.removeItem(LOGIN_GUARD_KEY)}
function loginLockText(ms){const sec=Math.ceil(ms/1000);return Math.floor(sec/60)+" মিনিট "+String(sec%60).padStart(2,"0")+" সেকেন্ড"}
function loginLockMessage(ms){return "🔒 এই ডিভাইস/ব্রাউজারে বারবার ভুল পাসওয়ার্ড দেওয়া হয়েছে, তাই শুধু এই ডিভাইসে Admin Login সাময়িক বন্ধ আছে। এই ডিভাইসে আবার চেষ্টা করা যাবে "+loginLockText(ms)+" পরে। আসল Admin হলে app বা অন্য ব্রাউজার/ডিভাইস থেকে সঠিক পাসওয়ার্ড দিয়ে এখনই Login করতে পারবেন। এই ডিভাইসেই থাকলে countdown শেষ হওয়া পর্যন্ত অপেক্ষা করুন।"}
function adminIdleExpired(){
  if(!adminLoggedIn())return false;
  const last=Number(sessionStorage.getItem(ADMIN_ACTIVITY_KEY)||0);
  if(!last){sessionStorage.setItem(ADMIN_ACTIVITY_KEY,String(Date.now()));return false}
  return Date.now()-last>ADMIN_IDLE_MS;
}
function touchAdminActivity(){
  if(!adminLoggedIn())return;
  const last=Number(sessionStorage.getItem(ADMIN_ACTIVITY_KEY)||0);
  if(Date.now()-last>30000)sessionStorage.setItem(ADMIN_ACTIVITY_KEY,String(Date.now()));
}
["click","keydown","touchstart"].forEach(ev=>document.addEventListener(ev,touchAdminActivity,{passive:true}));
setInterval(()=>{
  if(!adminIdleExpired())return;
  fbClearSession();
  toast("🔒 নিরাপত্তার জন্য Admin Logout হয়েছে — আবার Login করুন");
  if(location.hash.startsWith("#/admin"))route(true);
},60000);
function renderFbAdminAuth(params,message){
  const lockLeft=loginLockRemaining();
  const locked=lockLeft>0;
  clearInterval(loginLockTimer);
  app.innerHTML='<div class="login-box"><span>🔐</span><h2>Admin Login</h2><p>Don’t share your password.</p><div id="aErr">'+(locked?'<div class="error" id="loginLockMsg">'+esc(loginLockMessage(lockLeft))+'</div>':message?'<div class="error">'+esc(message)+"</div>":"")+'</div><form id="fbAuthForm">'+
  '<div class="field"><label>Admin Email</label><input type="email" name="email" required autocomplete="username" maxlength="120" '+(locked?"disabled":"")+' placeholder="you@example.com"></div>'+
  '<div class="field"><label>Admin পাসওয়ার্ড</label><input type="password" name="pw" required minlength="6" '+(locked?"disabled":"")+' autocomplete="current-password"></div>'+
  '<button class="btn" type="submit" id="fbAuthBtn" '+(locked?"disabled":"")+'>'+(locked?"🔒 Login সাময়িক বন্ধ":"Login")+'</button></form></div>';
  if(locked){
    loginLockTimer=setInterval(()=>{
      const left=loginLockRemaining(),box=document.getElementById("loginLockMsg");
      if(left<=0){clearInterval(loginLockTimer);renderFbAdminAuth(params,"এখন এই ডিভাইসে আবার Login চেষ্টা করতে পারবেন।");return}
      if(box)box.textContent=loginLockMessage(left);else clearInterval(loginLockTimer);
    },1000);
  }
  document.getElementById("fbAuthForm").onsubmit=async e=>{
    e.preventDefault();
    if(loginLockRemaining()>0){renderFbAdminAuth(params);return}
    const f=new FormData(e.target),err=document.getElementById("aErr"),btn=document.getElementById("fbAuthBtn");
    const em=String(f.get("email")||"").trim(),pw=String(f.get("pw")||"");
    btn.disabled=true;btn.textContent="⏳ অপেক্ষা করুন…";
    try{
      await fbSignIn(em,pw);
      resetLoginGuard();
      toast("স্বাগতম, Admin!");
      await fbAfterAdminLogin();
      adminPage(params);
    }catch(ex){
      const code=String(ex.code||"");
      if(code==="INVALID_EMAIL"){
        err.innerHTML='<div class="error">'+esc(ex.message)+"</div>";
      }else if(/^[A-Z_]+$/.test(code)){
        const g=recordLoginFailure();
        if(loginLockRemaining()>0){renderFbAdminAuth(params);return}
        err.innerHTML='<div class="error">Email বা পাসওয়ার্ড সঠিক নয়। আবার চেষ্টা করুন। আর '+(LOGIN_MAX_FAILS-g.fails)+' বার ভুল হলে এই ডিভাইসে ১৫ মিনিট Login বন্ধ থাকবে।</div>';
      }else{
        err.innerHTML='<div class="error">'+esc(ex.message)+"</div>";
      }
      btn.disabled=false;btn.textContent="Login";
    }
  };
}
function adminPage(params){
  if(adminIdleExpired()){
    fbClearSession();
    if(fbConfigPresent){renderFbAdminAuth(params,"নিরাপত্তার জন্য ২ ঘণ্টা ব্যবহার না করায় Admin Logout হয়েছে। আবার Login করুন।");return}
    toast("🔒 নিরাপত্তার জন্য Admin Logout হয়েছে — আবার Login করুন");
  }
  if(fbConfigPresent&&!adminLoggedIn()){renderFbAdminAuth(params);return}
  const admin=loadJSON(ADMIN_KEY,null);
  if(!fbConfigPresent&&!admin){
    app.innerHTML='<div class="login-box"><span>🔐</span><h2>Admin Setup</h2><p>প্রথমবারের জন্য Admin পাসওয়ার্ড সেট করুন। এই পাসওয়ার্ড দিয়েই পরে Admin Login হবে — ভালোভাবে মনে রাখুন।</p><div id="aErr"></div><form id="setupForm"><div class="field"><label>নতুন Admin পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)</label><input type="password" name="pw" required minlength="6"></div><div class="field"><label>আবার পাসওয়ার্ড দিন</label><input type="password" name="pw2" required minlength="6"></div><button class="btn" type="submit">Set Password & Enter Admin</button></form></div>';
    document.getElementById("setupForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);
      if(f.get("pw")!==f.get("pw2")){document.getElementById("aErr").innerHTML='<div class="error">দুটি পাসওয়ার্ড মিলছে না।</div>';return}
      const salt=Math.random().toString(36).slice(2);localStorage.setItem(ADMIN_KEY,JSON.stringify({salt,hash:await hashText(salt+f.get("pw")),createdAt:Date.now()}));
      sessionStorage.setItem(ADMIN_SESSION_KEY,"1");sessionStorage.setItem(ADMIN_ACTIVITY_KEY,String(Date.now()));resetLoginGuard();toast("✅ Admin পাসওয়ার্ড সেট হয়েছে");adminPage(params)};
    return;
  }
  if(!fbConfigPresent&&!adminLoggedIn()){
    const lockLeft=loginLockRemaining(),locked=lockLeft>0;
    clearInterval(loginLockTimer);
    app.innerHTML='<div class="login-box"><span>🔐</span><h2>Admin Login</h2><p>Don’t share your password.</p><div id="aErr">'+(locked?'<div class="error" id="loginLockMsg">'+esc(loginLockMessage(lockLeft))+"</div>":"")+'</div><form id="loginForm"><div class="field"><label>Admin পাসওয়ার্ড</label><input type="password" name="pw" required '+(locked?"disabled":"")+'></div><button class="btn" type="submit" '+(locked?"disabled":"")+'>'+(locked?"🔒 Login সাময়িক বন্ধ":"Login")+"</button></form></div>";
    if(locked)loginLockTimer=setInterval(()=>{const left=loginLockRemaining(),box=document.getElementById("loginLockMsg");if(left<=0){clearInterval(loginLockTimer);adminPage(params);return}if(box)box.textContent=loginLockMessage(left);else clearInterval(loginLockTimer)},1000);
    document.getElementById("loginForm").onsubmit=async e=>{e.preventDefault();if(loginLockRemaining()>0){adminPage(params);return}const pw=new FormData(e.target).get("pw");
      if(await hashText(admin.salt+pw)===admin.hash){resetLoginGuard();sessionStorage.setItem(ADMIN_SESSION_KEY,"1");sessionStorage.setItem(ADMIN_ACTIVITY_KEY,String(Date.now()));toast("স্বাগতম, Admin!");adminPage(params)}
      else{const g=recordLoginFailure();if(loginLockRemaining()>0)adminPage(params);else document.getElementById("aErr").innerHTML='<div class="error">পাসওয়ার্ড সঠিক নয়। আবার চেষ্টা করুন। আর '+(LOGIN_MAX_FAILS-g.fails)+' বার ভুল হলে এই ডিভাইসে ১৫ মিনিট Login বন্ধ থাকবে।</div>'}};
    return;
  }
  const tab=params.get("tab")||"dashboard";
  const tabs=[["dashboard","📊 Dashboard"],["products","👶 Products"],["categories","🗂 Categories"],["banners","🎠 Banners"],["flash","⚡ Flash Sale"],["orders","📦 Orders"],["customers","👥 Customers"],["settings","⚙️ Settings"]];
  let body="";
  if(tab==="dashboard"){
    const revenue=db.orders.filter(o=>o.status!=="cancelled").reduce((s,o)=>s+o.total,0);
    body='<div class="stat-grid">'+[["💰",tk(revenue),"Total Sales"],["📦",db.orders.length,"Total Orders"],["👶",db.products.length,"Products"],["👥",db.customers.length,"Customers"],["⏳",db.orders.filter(o=>o.status==="pending").length,"Pending Orders"],["⚠️",db.products.filter(p=>p.stock<=10).length,"Low Stock Items"]].map(s=>'<div class="stat"><span>'+s[0]+"</span><b>"+s[1]+"</b><small>"+s[2]+"</small></div>").join("")+"</div>"+
    '<div class="panel"><h3>Recent Orders</h3>'+ordersTable(db.orders.slice(0,8))+"</div>"+
    '<div data-fb-status style="margin-top:16px">'+fbStatusHTML()+"</div>";
  }
  else if(tab==="products")body=adminProducts(params);
  else if(tab==="categories")body=adminCategories(params);
  else if(tab==="banners")body=adminBanners(params);
  else if(tab==="orders")body='<div class="panel"><h3>📦 All Orders ('+db.orders.length+")</h3>"+ordersTable(db.orders,true)+"</div>";
  else if(tab==="customers")body=adminCustomers();
  else if(tab==="flash")body=adminFlash();
  else if(tab==="settings")body=adminSettings();
  app.innerHTML='<div class="section-head" style="margin-top:0"><h2>🔐 Admin <i>Panel</i></h2><span><a class="btn small ghost" href="#/">View Store</a> <button class="btn small pink" id="logoutBtn">Logout</button></span></div>'+
  '<div class="admin-tabs">'+tabs.map(t=>'<button data-tab="'+t[0]+'" class="'+(tab===t[0]?"active":"")+'">'+t[1]+"</button>").join("")+"</div>"+body;
  document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>navigate("#/admin?tab="+b.dataset.tab));
  if(fbOn&&adminLoggedIn()&&Date.now()-fbLastAdminSyncAt>15000){fbLastAdminSyncAt=Date.now();fbSyncNow()}
  document.getElementById("logoutBtn").onclick=()=>{fbClearSession();toast("Logout হয়েছে");adminPage(params)};
  bindAdmin(tab,params);
}
function statusPill(s){const cls=s==="delivered"||s==="paid"?"":s==="cancelled"?"bad":s==="pending"?"warn":"info";return '<span class="pill '+cls+'">'+esc(s)+"</span>"}
function orderActionButtons(o){
  const btns=[];
  if(o.status==="pending")btns.push('<button type="button" class="order-btn confirm" data-order-confirm="'+esc(o.id)+'">✅ Confirm Order</button>');
  if(o.status!=="cancelled"&&o.status!=="delivered")btns.push('<button type="button" class="order-btn cancel" data-order-cancel="'+esc(o.id)+'">✖ Cancel Order</button>');
  btns.push('<button type="button" class="order-btn delete" data-order-delete="'+esc(o.id)+'">🗑 Delete Order</button>');
  return '<div class="order-actions">'+btns.join("")+"</div>";
}
function ordersTable(orders,editable){
  if(!orders.length)return '<div class="empty"><span>📦</span><h3>এখনো কোনো অর্ডার নেই</h3></div>';
  return '<p class="order-hint">Pending order হলে <b>✅ Confirm Order</b> চাপুন। দরকার হলে <b>Cancel</b> করুন, আর যেকোনো status-এর order — Confirm করার পরেও — <b>🗑 Delete Order</b> দিয়ে মুছে ফেলা যাবে।</p><div id="orderActionMsg"></div><div class="order-list">'+
  orders.map(o=>{
    const cust=o.customer||{},pay=o.payment||{};
    const phone=cust.phone||"";
    const phoneHtml=isValidBdPhone(phone)?'<a href="tel:+88'+normalizeBdPhone(phone)+'">'+esc(phone)+"</a>":esc(phone);
    return '<article class="order-card" data-order-card="'+esc(o.id)+'">'+
    '<div class="order-card-head"><div class="order-card-id"><b>'+esc(o.id)+'</b><small>'+esc(new Date(o.createdAt).toLocaleString())+"</small></div>"+statusPill(o.status)+"</div>"+
    '<div class="order-card-grid">'+
    '<div><span>Customer</span><b>'+esc(cust.name||"")+'</b><small>'+phoneHtml+"<br>"+esc(cust.address||"")+(cust.area?"<br>"+esc(cust.area==="outside"?"Outside Chittagong":"Inside Chittagong"):"")+(cust.note?"<br>Note: "+esc(cust.note):"")+"</small></div>"+
    '<div><span>Items</span>'+(o.items||[]).map(i=>"<small><b>"+esc(i.name||"")+"</b> ("+esc(i.size||"")+" ×"+esc(i.qty)+")</small>").join("")+"</div>"+
    '<div><span>Total</span><b>'+tk(o.total)+'</b><small>Delivery '+tk(o.deliveryFee)+"</small></div>"+
    '<div><span>Payment</span><b>'+esc(String(pay.method||"cod").toUpperCase())+"</b><small>"+statusPill(pay.status||"pending")+(pay.trxId?"<br>Trx: "+esc(pay.trxId):"")+(pay.cardLast4?"<br>Visa •••• "+esc(pay.cardLast4):"")+(pay.number?"<br>"+esc(pay.number):"")+"</small></div>"+
    "</div>"+
    (editable?'<div class="order-update"><label>Order status<select data-order-status="'+esc(o.id)+'">'+["pending","confirmed","processing","shipped","delivered","cancelled"].map(st=>'<option value="'+st+'" '+(o.status===st?"selected":"")+">"+st+"</option>").join("")+'</select></label><label>Payment status<select data-pay-status="'+esc(o.id)+'">'+["pending","submitted","paid","failed","refunded"].map(st=>'<option value="'+st+'" '+(pay.status===st?"selected":"")+">"+st+"</option>").join("")+"</select></label></div>":"")+
    orderActionButtons(o)+
    "</article>";
  }).join("")+"</div>";
}
function applyOrderStatus(o,next){
  const prev=o.status;
  o.status=next;o.updatedAt=Date.now();
  let stockChanged=false;
  if(prev!=="cancelled"&&next==="cancelled"&&o.stockApplied&&!o.stockRestored){stockChanged=fbApplyOrderStock(o,true);o.stockRestored=true}
  else if(prev==="cancelled"&&next!=="cancelled"&&o.stockRestored){stockChanged=fbApplyOrderStock(o,false);o.stockRestored=false}
  else if(next!=="cancelled"&&o.stockApplied===false){stockChanged=fbApplyOrderStock(o,false);o.stockApplied=true;o.stockRestored=false}
  return stockChanged;
}
async function pushOrderAndStock(o,stockChanged){
  saveDB();
  if(!fbOn)return true;
  const orderOk=await fbOrder(o);
  let catalogOk=true;
  if(stockChanged)catalogOk=await fbPushCatalog();
  return orderOk&&catalogOk;
}
function orderActionMessage(html,ok){
  const box=document.getElementById("orderActionMsg");
  if(box){box.innerHTML='<div class="'+(ok?"success-note":"error")+'">'+html+"</div>";if(box.scrollIntoView)try{box.scrollIntoView({block:"center",behavior:"instant"})}catch(e){box.scrollIntoView()}}
}
function setOrderCardBusy(id,busy){
  document.querySelectorAll("[data-order-card]").forEach(card=>{
    if(card.dataset.orderCard!==id)return;
    card.querySelectorAll("button,select").forEach(el=>{el.disabled=busy});
  });
}





function slugify(s){return s.toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"item-"+Date.now().toString(36)}
function bindAdmin(tab,params){
  const refresh=()=>{saveDB();adminPage(params)};
  document.querySelectorAll("[data-order-confirm]").forEach(b=>b.onclick=async()=>{
    const o=db.orders.find(x=>x.id===b.dataset.orderConfirm);
    if(!o||o.status!=="pending")return;
    setOrderCardBusy(o.id,true);
    const stockChanged=applyOrderStatus(o,"confirmed");
    const ok=await pushOrderAndStock(o,stockChanged);
    toast(ok?"✅ Order "+o.id+" confirmed — customer tracking-এ Confirmed দেখাবে":"⚠️ Order confirmed এই ডিভাইসে saved, Firebase sync pending।");
    adminPage(params);
    if(!ok)orderActionMessage("⚠️ Order <b>"+esc(o.id)+"</b> confirmed হয়েছে এই ডিভাইসে, কিন্তু Firebase sync এখনো হয়নি। Internet ঠিক হলে Sync Now চাপুন — sync হলেই customer tracking-এ Confirmed দেখাবে।",false);
  });
  document.querySelectorAll("[data-order-cancel]").forEach(b=>b.onclick=async()=>{
    const o=db.orders.find(x=>x.id===b.dataset.orderCancel);
    if(!o||o.status==="cancelled"||o.status==="delivered")return;
    const restoreNote=o.stockApplied&&!o.stockRestored?" পণ্যের stock ফিরে আসবে।":"";
    if(!confirm("Order "+o.id+" cancel করবেন?\n\nCustomer tracking-এ Cancelled দেখাবে।"+restoreNote))return;
    setOrderCardBusy(o.id,true);
    const stockChanged=applyOrderStatus(o,"cancelled");
    const ok=await pushOrderAndStock(o,stockChanged);
    toast(ok?"✖ Order "+o.id+" cancelled"+(stockChanged?" — stock ফিরে এসেছে":""):"⚠️ Order cancelled এই ডিভাইসে saved, Firebase sync pending।");
    adminPage(params);
    if(!ok)orderActionMessage("⚠️ Order <b>"+esc(o.id)+"</b> cancelled হয়েছে এই ডিভাইসে, কিন্তু Firebase sync এখনো হয়নি। Internet ঠিক হলে Sync Now চাপুন।",false);
  });
  document.querySelectorAll("[data-order-delete]").forEach(b=>b.onclick=async()=>{
    const o=db.orders.find(x=>x.id===b.dataset.orderDelete);
    if(!o)return;
    const restore=o.status!=="delivered"&&Boolean(o.stockApplied)&&!o.stockRestored;
    const stockNote=o.status==="delivered"
      ?"এই order Delivered — delete করলেও stock ফিরবে না, কারণ পণ্য customer পেয়ে গেছে। পণ্য ফেরত এলে Products থেকে stock নিজে বাড়িয়ে নিন।"
      :restore?"Delete করলে পণ্যের stock ফিরে আসবে।"
      :o.status==="cancelled"?"এই order আগেই Cancelled — stock আগেই ফিরেছে, আবার ফিরবে না।"
      :"Stock বদলাবে না।";
    if(!confirm("Order "+o.id+" ("+o.status+") পুরোপুরি Delete করবেন?\n\n"+stockNote+"\n\nDelete হলে order টি website, app ও Firebase থেকে মুছে যাবে, customer আর track করতে পারবে না। এই কাজ ফিরিয়ে আনা যাবে না।"))return;
    setOrderCardBusy(o.id,true);
    b.textContent="⏳ Delete হচ্ছে…";
    try{
      if(fbOn)await fbDeleteOrder(o.id);
    }catch(e){
      setOrderCardBusy(o.id,false);
      b.textContent="🗑 Delete Order";
      orderActionMessage("❌ Order <b>"+esc(o.id)+"</b> delete হয়নি। "+esc(e.message)+" Order টি আগের মতোই আছে — internet ও Admin login ঠিক করে আবার Delete চাপুন।",false);
      toast("❌ Order delete হয়নি — আবার চেষ্টা করুন");
      return;
    }
    let stockChanged=false;
    if(restore){stockChanged=fbApplyOrderStock(o,true);o.stockRestored=true}
    db.orders=db.orders.filter(x=>x.id!==o.id);
    db.customers=deriveCustomers(db.orders,db.customers);
    fbSetPending(o.id,false);fbForgetKnown(o.id);
    saveDB();
    let syncOk=true;
    if(fbOn){
      if(stockChanged){const catalogOk=await fbPushCatalog();syncOk=catalogOk&&syncOk}
      const customersOk=await fbPushCustomers();syncOk=customersOk&&syncOk;
    }
    toast(syncOk?"🗑 Order "+o.id+" deleted":"🗑 Order deleted, কিন্তু stock/customer sync pending — Sync Now চাপুন");
    adminPage(params);
    if(!syncOk)orderActionMessage("⚠️ Order <b>"+esc(o.id)+"</b> Firebase থেকে deleted হয়েছে, কিন্তু stock/customer sync এখনো হয়নি। Internet ঠিক হলে Sync Now চাপুন।",false);
  });
  document.querySelectorAll("[data-order-status]").forEach(sel=>sel.onchange=async()=>{
    const o=db.orders.find(x=>x.id===sel.dataset.orderStatus);
    if(!o)return;
    const stockChanged=applyOrderStatus(o,sel.value);
    const ok=await pushOrderAndStock(o,stockChanged);
    toast("Order "+o.id+" → "+sel.value);
    adminPage(params);
    if(!ok)orderActionMessage("⚠️ Order status এই ডিভাইসে saved, Firebase sync pending। Internet ঠিক হলে Sync Now চাপুন।",false);
  });
  document.querySelectorAll("[data-pay-status]").forEach(sel=>sel.onchange=async()=>{
    const o=db.orders.find(x=>x.id===sel.dataset.payStatus);
    if(!o)return;
    o.payment.status=sel.value;o.updatedAt=Date.now();saveDB();toast("Payment → "+sel.value);adminPage(params);
    if(fbOn&&!await fbOrder(o))orderActionMessage("⚠️ Payment status এই ডিভাইসে saved, Firebase sync pending। Internet ঠিক হলে Sync Now চাপুন।",false);
  });
  const pf=document.getElementById("productForm");
  if(pf)bindGalleryPicker(pf,"product");
  if(pf)pf.onsubmit=e=>{e.preventDefault();const f=new FormData(pf);
    const picked=galleryFormImage(pf,"product");
    if(picked.error){toast("❌ "+picked.error);const st=pf.querySelector("[data-gallery-status]");if(st){st.textContent="❌ "+picked.error;st.className="gallery-status error"}return}
    const data={name:String(f.get("name")).trim(),category:f.get("category"),image:picked.image,description:String(f.get("description")||""),
    price:+f.get("price"),oldPrice:+f.get("oldPrice")||0,stock:+f.get("stock"),sizes:String(f.get("sizes")||"Standard").split(",").map(s=>s.trim()).filter(Boolean),
    rating:Math.min(5,Math.max(0,+f.get("rating")||0)),reviews:+f.get("reviews")||0,
    featured:!!f.get("featured"),hotDeal:!!f.get("hotDeal"),trending:!!f.get("trending"),active:!!f.get("active"),updatedAt:Date.now()};
    if(data.oldPrice<=data.price)data.oldPrice=0;
    const id=f.get("id");
    if(id){Object.assign(product(id),data);toast("✅ Product updated — storefront-এ লাইভ")}
    else{db.products.unshift(Object.assign({id:"p"+Date.now().toString(36),sold:0,createdAt:Date.now()},data));toast("✅ নতুন product যোগ হয়েছে")}
    saveDB();if(location.hash==="#/admin?tab=products")adminPage(new URLSearchParams("tab=products"));else location.hash="#/admin?tab=products"};
  const as=document.getElementById("adminSearch");
  if(as)as.onsubmit=e=>{e.preventDefault();navigate("#/admin?tab=products&q="+encodeURIComponent(new FormData(as).get("q")||""))};
  document.querySelectorAll("[data-del-product]").forEach(b=>b.onclick=()=>{const p=product(b.dataset.delProduct);if(confirm("Delete করবেন? "+p.name)){db.products=db.products.filter(x=>x.id!==p.id);toast("🗑 Product deleted");refresh()}});
  document.querySelectorAll("[data-toggle]").forEach(b=>b.onclick=()=>{const p=product(b.dataset.toggle);p.active=p.active===false;toast(p.active?"✅ Store-এ দেখাচ্ছে":"🚫 Store থেকে লুকানো হয়েছে");refresh()});
  const cf=document.getElementById("catForm");
  if(cf)cf.onsubmit=e=>{e.preventDefault();const f=new FormData(cf),id=f.get("id");
    const data={name:String(f.get("name")).trim(),icon:String(f.get("icon")||"👶").trim()||"👶",sort:+f.get("sort")||0,active:f.get("active")!=="0"};
    if(!data.name){toast("⚠️ Category name দিন");return}
    if(db.categories.some(c=>c.id!==id&&c.name.toLowerCase()===data.name.toLowerCase())){toast("⚠️ এই নামে category আগেই আছে");return}
    if(id)Object.assign(db.categories.find(c=>c.id===id),data);
    else{let nid=slugify(data.name);if(db.categories.some(c=>c.id===nid))nid+="-"+Date.now().toString(36);db.categories.push(Object.assign({id:nid},data))}
    toast("✅ Category saved");saveDB();if(location.hash==="#/admin?tab=categories")adminPage(new URLSearchParams("tab=categories"));else location.hash="#/admin?tab=categories"};
  document.querySelectorAll("[data-toggle-cat]").forEach(b=>b.onclick=()=>{const c=db.categories.find(x=>x.id===b.dataset.toggleCat);if(!c)return;c.active=c.active===false;toast(c.active?"✅ Category store-এ দেখাচ্ছে":"🚫 Category store থেকে লুকানো হয়েছে");refresh()});
  document.querySelectorAll("[data-del-cat]").forEach(b=>b.onclick=()=>{const c=db.categories.find(x=>x.id===b.dataset.delCat);if(!c)return;
    if(db.categories.length<=1){toast("⚠️ শেষ category delete করা যাবে না — অন্তত একটা থাকতে হবে");return}
    const n=db.products.filter(p=>p.category===c.id).length;
    const fallback=[...db.categories].filter(x=>x.id!==c.id).sort((a,b2)=>(a.sort||0)-(b2.sort||0))[0];
    if(confirm("Delete category "+c.name+"?"+(n?" এর "+n+"টি product \""+fallback.name+"\" category-তে চলে যাবে।":""))){
      db.products.forEach(p=>{if(p.category===c.id)p.category=fallback.id});
      db.categories=db.categories.filter(x=>x.id!==c.id);toast("🗑 Category deleted");refresh()}});
  const bf=document.getElementById("bannerForm");
  if(bf)bindGalleryPicker(bf,"banner");
  if(bf)bf.onsubmit=e=>{e.preventDefault();const f=new FormData(bf),id=f.get("id");
    const picked=galleryFormImage(bf,"banner");
    if(picked.error){toast("❌ "+picked.error);const st=bf.querySelector("[data-gallery-status]");if(st){st.textContent="❌ "+picked.error;st.className="gallery-status error"}return}
    const data={tag:String(f.get("tag")||""),title:String(f.get("title")).trim(),subtitle:String(f.get("subtitle")||""),image:picked.image,cta:String(f.get("cta")||"Shop Now"),link:String(f.get("link")||"#/category/all"),sort:+f.get("sort")||1,active:f.get("active")==="1"};
    if(id)Object.assign(db.banners.find(x=>x.id===id),data);else db.banners.push(Object.assign({id:"b"+Date.now().toString(36)},data));
    toast("✅ Banner saved — homepage-এ লাইভ");saveDB();if(location.hash==="#/admin?tab=banners")adminPage(new URLSearchParams("tab=banners"));else location.hash="#/admin?tab=banners"};
  document.querySelectorAll("[data-del-banner]").forEach(b=>b.onclick=()=>{if(confirm("Delete this banner?")){if(["b4","b5","b6"].includes(b.dataset.delBanner))db.settings._bannerV17="deleted";db.banners=db.banners.filter(x=>x.id!==b.dataset.delBanner);toast("🗑 Banner deleted");refresh()}});
  document.querySelectorAll("[data-goto-flash]").forEach(b=>b.onclick=()=>navigate("#/admin?tab=flash"));
  const ff=document.getElementById("flashForm");
  if(ff)ff.onsubmit=async e=>{
    e.preventDefault();
    const f=new FormData(ff),msg=document.getElementById("flashMsg"),btn=document.getElementById("flashSaveBtn");
    const show=(html,ok)=>{if(msg)msg.innerHTML='<div class="'+(ok?"success-note":"error")+'">'+html+"</div>"};
    const next={};
    next.flashEnabled=f.get("flashEnabled")!=="0";
    next.flashTitle=String(f.get("flashTitle")||"").trim().slice(0,60)||"Flash Sale";
    next.flashSubtitle=String(f.get("flashSubtitle")||"").trim().slice(0,80);
    next.flashRepeatDaily=f.get("flashRepeatDaily")!=="0";
    const flashHours=Number(f.get("flashDurationHours"));
    const flashEndRaw=String(f.get("flashEndLocal")||"").trim();
    if(flashHours>0)next.flashEndAt=Date.now()+Math.round(flashHours*60*60*1000);
    else if(flashEndRaw){const t=new Date(flashEndRaw).getTime();next.flashEndAt=Number.isFinite(t)?t:NaN}
    else next.flashEndAt=0;
    const errors=[];
    if(!Number.isFinite(next.flashEndAt))errors.push("Flash Sale শেষ হওয়ার তারিখ/সময় সঠিক নয়।");
    if(flashHours<0||flashHours>720)errors.push("Flash Sale Duration ০ থেকে ৭২০ ঘণ্টার মধ্যে দিন।");
    if(next.flashEnabled&&next.flashEndAt>0&&next.flashEndAt<=Date.now()&&!next.flashRepeatDaily)errors.push("Flash Sale-এর শেষ সময় পার হয়ে গেছে। ভবিষ্যতের সময় দিন, অথবা Daily Repeat চালু করুন।");
    if(errors.length){show("❌ "+errors.map(esc).join("<br>"));toast("❌ Flash Sale save হয়নি — ভুল ঠিক করুন");return}
    if(btn){btn.disabled=true;btn.textContent="⏳ Save হচ্ছে…"}
    Object.assign(db.settings,next);
    saveDB();
    let note="✅ Flash Sale saved — homepage-এর timer আপডেট হয়েছে।";
    if(fbOn&&adminLoggedIn()){
      const pushed=await fbPushCatalog();
      note=pushed?"✅ Flash Sale saved ও Firebase-এ sync হয়েছে — website ও app দুই জায়গাতেই timer আপডেট হবে।":"⚠️ Flash Sale এই ডিভাইসে saved হয়েছে, কিন্তু Firebase sync এখনো হয়নি। Internet দেখে Sync Now চাপুন।";
    }else if(fbOn){
      note="⚠️ Flash Sale এই ডিভাইসে saved হয়েছে। App-এ পাঠাতে Admin Login করে sync করুন।";
    }
    adminPage(params);
    const msg2=document.getElementById("flashMsg");
    if(msg2)msg2.innerHTML='<div class="success-note">'+note+"</div>";
    scrollMsgIntoView("flashMsg");
    toast("✅ Flash Sale saved");
  };
  const sf=document.getElementById("settingsForm");
  if(sf)sf.onsubmit=async e=>{
    e.preventDefault();
    const f=new FormData(sf),msg=document.getElementById("settingsMsg"),btn=document.getElementById("settingsSaveBtn");
    const show=(html,ok)=>{if(msg)msg.innerHTML='<div class="'+(ok?"success-note":"error")+'">'+html+"</div>"};
    const next={};
    for(const k of["shopName","domain","email","address","announcement"])next[k]=String(f.get(k)||"").trim();
    next.domain=next.domain.replace(/^https?:\/\//i,"").replace(/\/+$/,"");
    for(const k of["phone","bkashNumber","nagadNumber"]){
      const raw=String(f.get(k)||"").trim();
      next[k]=isPlaceholderNumber(raw)?raw:normalizeBdPhone(raw);
    }
    for(const k of["deliveryInside","deliveryOutside","freeDeliveryOver"])next[k]=Number(f.get(k));
    for(const k of["sidePromo1Title","sidePromo1Text","sidePromo1Link","sidePromo2Title","sidePromo2Text","sidePromo2Link","sidePromo3Title","sidePromo3Text","sidePromo3Link","promoCard1Title","promoCard1Text","promoCard1Link","promoCard1Image","promoCard2Title","promoCard2Text","promoCard2Link","promoCard2Image","service1Title","service1Text","service2Title","service2Text","service3Title","service3Text","service4Title","service4Text","appBannerTitle","appBannerText","helpTitle","helpText"])next[k]=String(f.get(k)||"").trim().slice(0,300);
    next.appBannerEnabled=f.get("appBannerEnabled")!=="0";
    const hasFlash=f.get("flashEnabled")!==null;
    let flashHours=0;
    if(hasFlash){
      next.flashEnabled=f.get("flashEnabled")!=="0";
      next.flashTitle=String(f.get("flashTitle")||"").trim().slice(0,60)||"Flash Sale";
      next.flashSubtitle=String(f.get("flashSubtitle")||"").trim().slice(0,80);
      next.flashRepeatDaily=f.get("flashRepeatDaily")!=="0";
      flashHours=Number(f.get("flashDurationHours"));
      const flashEndRaw=String(f.get("flashEndLocal")||"").trim();
      if(flashHours>0)next.flashEndAt=Date.now()+Math.round(flashHours*60*60*1000);
      else if(flashEndRaw){const t=new Date(flashEndRaw).getTime();next.flashEndAt=Number.isFinite(t)?t:NaN}
      else next.flashEndAt=0;
    }
    const labels={phone:"Contact Phone",bkashNumber:"bKash Number",nagadNumber:"Nagad Number"};
    const errors=[];
    if(!next.shopName)errors.push("Shop Name খালি রাখা যাবে না।");
    for(const k of["phone","bkashNumber","nagadNumber"]){
      if(!next[k])errors.push(labels[k]+" খালি রাখা যাবে না — আসল নম্বর দিন অথবা placeholder 01XXX-XXXXXX রাখুন।");
      else if(!isPlaceholderNumber(next[k])&&!isValidBdPhone(next[k]))errors.push(labels[k]+" সঠিক নয়। ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (01XXXXXXXXX)।");
    }
    if(next.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next.email))errors.push("Email সঠিক নয়। সঠিক email ঠিকানা দিন।");
    for(const k of["deliveryInside","deliveryOutside","freeDeliveryOver"]){
      if(!Number.isFinite(next[k])||next[k]<0)errors.push("Delivery charge / free delivery পরিমাণ ০ বা তার বেশি হতে হবে।");
    }
    if(hasFlash&&!Number.isFinite(next.flashEndAt))errors.push("Flash Sale শেষ হওয়ার তারিখ/সময় সঠিক নয়।");
    if(hasFlash&&(flashHours<0||flashHours>720))errors.push("Flash Sale Duration ০ থেকে ৭২০ ঘণ্টার মধ্যে দিন।");
    if(hasFlash&&next.flashEnabled&&next.flashEndAt>0&&next.flashEndAt<=Date.now()&&!next.flashRepeatDaily)errors.push("Flash Sale-এর শেষ সময় পার হয়ে গেছে। ভবিষ্যতের সময় দিন, অথবা Daily Repeat চালু করুন।");
    if(errors.length){show("❌ "+errors.map(esc).join("<br>"));toast("❌ Settings save হয়নি — ভুল ঠিক করুন");return}
    if(btn){btn.disabled=true;btn.textContent="⏳ Save হচ্ছে…"}
    Object.assign(db.settings,next);
    saveDB();
    let note="✅ Settings saved — footer, top bar, checkout ও Flash Sale timer আপডেট হয়েছে।";
    if(fbOn&&adminLoggedIn()){
      const pushed=await fbPushCatalog();
      note=pushed?"✅ Settings saved ও Firebase-এ sync হয়েছে — website ও app দুই জায়গাতেই নতুন তথ্য দেখাবে।":"⚠️ Settings এই ডিভাইসে saved হয়েছে, কিন্তু Firebase sync এখনো হয়নি। Internet দেখে Sync Now চাপুন — sync হলেই app-এও আপডেট যাবে।";
    }else if(fbOn){
      note="⚠️ Settings এই ডিভাইসে saved হয়েছে। App-এ পাঠাতে Admin Login করে sync করুন।";
    }
    const stillMissing=placeholderFields(db.settings);
    if(stillMissing.length)note+="<br>⚠️ এখনো placeholder আছে: <b>"+stillMissing.join(", ")+"</b> — আসল নম্বর বসান।";
    adminPage(params);
    const msg2=document.getElementById("settingsMsg");
    if(msg2)msg2.innerHTML='<div class="success-note">'+note+"</div>";
    scrollMsgIntoView("settingsMsg");
    toast("✅ Settings saved");
  };
  const pw=document.getElementById("pwForm");
  if(pw)pw.onsubmit=async e=>{
    e.preventDefault();
    const f=new FormData(pw),msg=document.getElementById("pwMsg"),btn=document.getElementById("pwSaveBtn");
    const cur=String(f.get("cur")||""),next=String(f.get("next")||""),confirmPw=String(f.get("confirm")||"");
    const fail=m=>{if(msg)msg.innerHTML='<div class="error">❌ '+esc(m)+"</div>";toast("❌ "+m)};
    if(!cur)return fail("Current Password (বর্তমান পাসওয়ার্ড) দিন।");
    if(next.length<6)return fail("নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।");
    if(next!==confirmPw)return fail("নতুন পাসওয়ার্ড দুইবার একই হয়নি। Confirm New Password-এ একই পাসওয়ার্ড আবার দিন।");
    if(next===cur)return fail("নতুন পাসওয়ার্ড বর্তমান পাসওয়ার্ডের মতোই হয়েছে। আলাদা নতুন পাসওয়ার্ড দিন।");
    if(btn){btn.disabled=true;btn.textContent="⏳ Password বদলানো হচ্ছে…"}
    try{
      if(fbAuthOn){
        await fbChangePassword(cur,next);
        if(msg)msg.innerHTML='<div class="success-note">✅ Admin password বদলে গেছে। এখন থেকে website ও app দুই জায়গাতেই <b>নতুন পাসওয়ার্ড</b> দিয়ে Login করুন — পুরনো পাসওয়ার্ড আর চলবে না।</div>';
        toast("✅ Admin password changed — website ও app-এ নতুন পাসওয়ার্ড চলবে");
      }else{
        const admin=loadJSON(ADMIN_KEY,null);
        if(!admin||await hashText(admin.salt+cur)!==admin.hash){fail("Current Password ভুল। বর্তমান পাসওয়ার্ড ঠিকমতো দিন।");return}
        const salt=Math.random().toString(36).slice(2);
        localStorage.setItem(ADMIN_KEY,JSON.stringify({salt,hash:await hashText(salt+next),createdAt:admin.createdAt||Date.now(),updatedAt:Date.now()}));
        if(msg)msg.innerHTML='<div class="success-note">✅ Admin password বদলে গেছে। পরের Login-এ নতুন পাসওয়ার্ড ব্যবহার করুন।</div>';
        toast("✅ Admin password changed");
      }
      pw.reset();
    }catch(ex){fail(ex.message)}
    finally{if(btn){btn.disabled=false;btn.textContent="🔑 Change Password"}}
  };
  const ex=document.getElementById("exportBtn");
  if(ex)ex.onclick=()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:"application/json"}));a.download="homeofedges-data.json";a.click()};
  const im=document.getElementById("importFile");
  if(im)im.onchange=()=>{const file=im.files[0];if(!file)return;file.text().then(async t=>{try{
      const data=JSON.parse(t);if(!data||!Array.isArray(data.products))throw 0;
      const imported={
        products:normalizeCollection(data.products,"products"),
        categories:normalizeCollection(data.categories||[],"categories"),
        banners:normalizeCollection(data.banners||[],"banners"),
        settings:rebrandSettings(Object.assign({},db.settings,data.settings||{})),
        orders:fbEntries(data.orders||[]).map(e=>normalizeOrder(e[1],e[0])).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)),
        customers:fbEntries(data.customers||[]).map(e=>normalizeCustomer(e[1],e[0])),
        createdAt:data.createdAt||Date.now()
      };
      const warning=fbOn?"Import করলে এই ডিভাইসের data বদলে যাবে এবং Firebase-এর products/categories/banners/settings imported data দিয়ে replace হয়ে website ও app-এ ছড়িয়ে যাবে। Imported orders Firebase orders-এর সাথে merge হবে, কোনো order মুছবে না। নিশ্চিত?":"Import করলে এই ডিভাইসের বর্তমান data imported data দিয়ে replace হবে। নিশ্চিত?";
      if(!confirm(warning)){im.value="";return}
      const knownOrders={};
      db.orders.forEach(o=>{knownOrders[o.id]=o});
      imported.orders.forEach(o=>{knownOrders[o.id]=o});
      imported.orders=Object.values(knownOrders).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
      imported.customers=deriveCustomers(imported.orders,[...imported.customers,...db.customers]);
      db=imported;saveDB();
      if(fbOn&&adminLoggedIn()){
        for(const o of imported.orders)await fbOrder(o,{auth:true});
        await fbPushCustomers();
      }
      toast("✅ Data imported");adminPage(params);
    }catch(e){toast("❌ Invalid data file")}})};
  const rs=document.getElementById("resetBtn");
  if(rs)rs.onclick=async()=>{
    const warning=fbOn?"শুধু এই ডিভাইসের local copy reset হবে। Firebase-এর products/orders/customers মুছবে না — sync হয়ে আবার এই ডিভাইসে ফিরে আসবে। Cart ও wishlist এই ডিভাইস থেকে মুছে যাবে। নিশ্চিত?":"সব demo data reset হয়ে seed product ফিরে আসবে। Orders/customers মুছে যাবে। নিশ্চিত?";
    if(!confirm(warning))return;
    localStorage.removeItem(DB_KEY);localStorage.removeItem(FB_DIRTY_KEY);db=loadDB();cart=[];wish=[];saveCart();saveWish();
    toast(fbOn?"↺ Local copy reset হয়েছে — Firebase থেকে sync হচ্ছে":"↺ Data reset হয়েছে");
    adminPage(params);
    if(fbOn)await fbSyncNow();
  };
}
function route(preserveScroll){
  const scrollY=window.scrollY||0;
  clearInterval(heroTimer);
  const raw=location.hash.replace(/^#\/?/,"");
  const[path,qs]=raw.split("?");
  const params=new URLSearchParams(qs||"");
  const parts=path.split("/").filter(Boolean);
  renderChrome();
  if(!parts.length)homePage();
  else if(parts[0]==="category")listingPage(parts[1]||"all",params);
  else if(parts[0]==="product")productPage(parts[1]);
  else if(parts[0]==="cart")cartPage();
  else if(parts[0]==="checkout")checkoutPage();
  else if(parts[0]==="wishlist")wishlistPage();
  else if(parts[0]==="track")trackPage(params);
  else if(parts[0]==="admin")adminPage(params);
  else if(["about","contact","delivery","returns","privacy","terms","faq","how-to-order","payment"].includes(parts[0]))infoPage(parts[0]);
  else homePage();
  if(preserveScroll)restoreScroll(scrollY);
  else{scrollTopNow();if(window.requestAnimationFrame)requestAnimationFrame(scrollTopNow)}
}
document.addEventListener("click",e=>{
  if(e.target.closest("[data-fb-sync]")){fbSyncNow().then(ok=>toast(ok?"✅ Sync হয়েছে":"⚠️ Sync হয়নি — কারণ উপরে দেখুন"));return}
  const skip=e.target.closest(".skip-link");
  if(skip){e.preventDefault();scrollTopNow();const m=document.getElementById("app");if(m)m.focus({preventScroll:true});return}
  const add=e.target.closest("[data-add]"),buy=e.target.closest("[data-buy]"),wishBtn=e.target.closest("[data-wish]");
  if(add){addToCart(add.dataset.add,null,1,false);return}
  if(buy){addToCart(buy.dataset.buy,null,1,true);return}
  if(wishBtn){
    const id=wishBtn.dataset.wish;
    if(wish.includes(id)){wish=wish.filter(x=>x!==id);toast("Wishlist থেকে সরানো হয়েছে")}
    else{wish.push(id);toast("♡ Wishlist-এ যোগ হয়েছে")}
    saveWish();
    if(location.hash.startsWith("#/wishlist"))route(true);
    else{
      const on=wish.includes(id);
      wishBtn.classList.toggle("on",on);wishBtn.textContent=on?"♥":"♡";
    }
    return;
  }
  const link=e.target.closest('a[href^="#/"]');
  if(link){
    const href=link.getAttribute("href");
    closeDrawer();
    if(href===location.hash||(href==="#/"&&(!location.hash||location.hash==="#"))){
      e.preventDefault();route();
    }
    return;
  }
  if(e.target.closest("button,input,select,textarea,label"))return;
  const go=e.target.closest("[data-go-link]");
  if(go){if(Date.now()-(window._heroSwipeAt||0)>450)navigate(go.dataset.goLink);return}
  const cardEl=e.target.closest("[data-card-product]");
  if(cardEl)navigate("#/product/"+encodeURIComponent(cardEl.dataset.cardProduct));
});
document.getElementById("searchForm").onsubmit=e=>{e.preventDefault();const q=document.getElementById("searchInput").value.trim();navigate("#/category/all?q="+encodeURIComponent(q))};
const drawer=document.getElementById("drawer"),scrim=document.getElementById("scrim");
document.getElementById("menuBtn").onclick=()=>{drawer.classList.add("open");scrim.classList.add("show");document.getElementById("menuBtn").setAttribute("aria-expanded","true")};
const closeDrawer=()=>{drawer.classList.remove("open");scrim.classList.remove("show");const mb=document.getElementById("menuBtn");if(mb)mb.setAttribute("aria-expanded","false")};
document.getElementById("drawerClose").onclick=closeDrawer;scrim.onclick=closeDrawer;
drawer.addEventListener("click",e=>{if(e.target.tagName==="A")closeDrawer()});
document.getElementById("lightboxClose").onclick=()=>document.getElementById("lightbox").classList.remove("show");
document.getElementById("lightbox").onclick=e=>{if(e.target.id==="lightbox")e.target.classList.remove("show")};
document.getElementById("year").textContent=new Date().getFullYear();
if("scrollRestoration" in history)history.scrollRestoration="manual";
window.addEventListener("hashchange",()=>route());
renderChrome();route();startFlashCountdown();fbStartSync();
