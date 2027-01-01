const GALLERY_LIMITS={product:{maxDim:1000,maxBytes:450*1024},banner:{maxDim:1400,maxBytes:700*1024}};
const GALLERY_MAX_FILE_BYTES=25*1024*1024;
function isDataImg(u){return /^data:image\/(jpeg|png|webp|gif);base64,/i.test(String(u||""))}
function galleryDataBytes(u){const v=String(u||""),i=v.indexOf(",");if(i<0)return v.length;const b=v.slice(i+1);return Math.max(0,Math.floor(b.length*3/4)-(b.endsWith("==")?2:b.endsWith("=")?1:0))}
function galleryKb(bytes){return Math.max(1,Math.round(bytes/1024))+" KB"}
function imagePickerField(kind,current,label){
  const isData=isDataImg(current);
  const urlVal=isData?"":(current||"");
  return '<div class="field gallery-field" data-gallery-kind="'+kind+'"><label>'+label+'</label>'+
  '<div class="gallery-box"><div class="gallery-preview" data-gallery-preview-box>'+(current?'<img data-gallery-preview src="'+esc(safeImgUrl(current))+'" alt="">':'<span data-gallery-placeholder>🖼️ এখনো ছবি নেই</span>')+'</div>'+
  '<div class="gallery-actions"><button type="button" class="btn small gallery-btn" data-gallery-open>📷 Gallery থেকে ছবি নিন</button>'+
  '<input type="file" class="gallery-file" data-gallery-file accept="image/*" aria-label="Gallery থেকে ছবি নিন">'+
  '<button type="button" class="mini-btn danger" data-gallery-remove '+(current?"":"hidden")+'>🗑 ছবি সরান</button>'+
  '<small class="field-hint">ফোনের Gallery থেকে ছবি নিলে ছবি নিজে থেকে ছোট/compress হয়ে Save করলেই website ও app দুই জায়গাতেই যাবে। পরিষ্কার কিন্তু খুব বড় নয় এমন ছবি দিন।</small>'+
  '<div class="gallery-status" data-gallery-status aria-live="polite">'+(isData?"✅ Gallery ছবি দেওয়া আছে — বদলাতে আবার Gallery থেকে নিন, অথবা নিচে URL বসান।":"")+'</div></div></div>'+
  '<label class="gallery-url-label">অথবা Image URL বসান</label><input name="image" data-gallery-url value="'+esc(urlVal)+'" placeholder="https://..." inputmode="url"></div>';
}
function validateGalleryFile(file){
  if(!file)return "কোনো ছবি বাছা হয়নি।";
  const type=String(file.type||"").toLowerCase(),name=String(file.name||"").toLowerCase();
  if(type==="image/svg+xml"||name.endsWith(".svg"))return "SVG ছবি নেওয়া যাবে না। Gallery থেকে JPG, PNG বা WebP ছবি নিন।";
  const allowed=["image/jpeg","image/jpg","image/png","image/webp","image/gif","image/bmp","image/avif","image/heic","image/heif"];
  const extOk=/\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/.test(name);
  if(!allowed.includes(type)&&!(!type&&extOk))return "শুধু ছবি নেওয়া যাবে। Gallery থেকে JPG, PNG বা WebP ছবি নিন।";
  if(file.size>GALLERY_MAX_FILE_BYTES)return "ছবিটা অনেক বড় (25MB-এর বেশি)। Gallery থেকে ছোট আকারের ছবি নিন।";
  if(!file.size)return "ছবির ফাইলটা খালি মনে হচ্ছে। অন্য ছবি নিন।";
  return "";
}
async function decodeGalleryImage(file){
  if(typeof createImageBitmap==="function"){
    try{return await createImageBitmap(file,{imageOrientation:"from-image"})}catch(e){}
    try{return await createImageBitmap(file)}catch(e){}
  }
  const dataUrl=await new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result||""));
    reader.onerror=()=>reject(new Error("ছবিটা পড়া যায়নি। অন্য ছবি নিন।"));
    reader.readAsDataURL(file);
  });
  return await new Promise((resolve,reject)=>{
    const img=new Image();
    img.onload=()=>resolve(img);
    img.onerror=()=>reject(new Error("এই ছবিটা খোলা যায়নি। JPG, PNG বা WebP ছবি নিন।"));
    img.src=dataUrl;
  });
}
function encodeGalleryImage(source,kind){
  const lim=GALLERY_LIMITS[kind]||GALLERY_LIMITS.product;
  const w0=source.width||source.naturalWidth||0,h0=source.height||source.naturalHeight||0;
  if(!w0||!h0)throw new Error("ছবিটার আকার বোঝা যায়নি। অন্য ছবি নিন।");
  let smallest=null;
  for(const scale of[1,.85,.7,.55,.42,.32]){
    const maxDim=Math.round(lim.maxDim*scale),ratio=Math.min(1,maxDim/Math.max(w0,h0));
    const w=Math.max(1,Math.round(w0*ratio)),h=Math.max(1,Math.round(h0*ratio));
    for(const quality of[.82,.74,.64,.54]){
      const canvas=document.createElement("canvas");
      canvas.width=w;canvas.height=h;
      const ctx=canvas.getContext("2d");
      if(!ctx)throw new Error("এই browser/app-এ ছবি তৈরি করা যাচ্ছে না। Image URL ব্যবহার করুন।");
      ctx.drawImage(source,0,0,w,h);
      let out=canvas.toDataURL("image/webp",quality);
      if(!/^data:image\/webp;base64,/.test(out)){
        ctx.globalCompositeOperation="destination-over";
        ctx.fillStyle="#ffffff";ctx.fillRect(0,0,w,h);
        ctx.globalCompositeOperation="source-over";
        out=canvas.toDataURL("image/jpeg",quality);
      }
      if(!isDataImg(out))throw new Error("ছবিটা তৈরি করা যায়নি। অন্য ছবি নিন।");
      const bytes=galleryDataBytes(out),result={dataUrl:out,bytes,width:w,height:h};
      if(!smallest||bytes<smallest.bytes)smallest=result;
      if(bytes<=lim.maxBytes)return result;
    }
  }
  throw new Error("ছবিটা compress করেও অনেক বড় ("+galleryKb(smallest?smallest.bytes:0)+")। Gallery থেকে ছোট/সাধারণ ছবি নিন, অথবা Image URL ব্যবহার করুন।");
}
async function processGalleryFile(file,kind){
  const err=validateGalleryFile(file);
  if(err)throw new Error(err);
  const source=await decodeGalleryImage(file);
  try{return encodeGalleryImage(source,kind)}
  finally{if(source&&typeof source.close==="function")source.close()}
}
function bindGalleryPicker(form,kind){
  if(!form)return null;
  const box=form.querySelector('[data-gallery-kind="'+kind+'"]');
  if(!box)return null;
  const fileInput=box.querySelector("[data-gallery-file]"),urlInput=box.querySelector("[data-gallery-url]"),
    status=box.querySelector("[data-gallery-status]"),previewBox=box.querySelector("[data-gallery-preview-box]"),
    removeBtn=box.querySelector("[data-gallery-remove]"),openBtn=box.querySelector("[data-gallery-open]");
  const state={dataUrl:"",isNew:false,busy:false};
  const existing=box.querySelector("[data-gallery-preview]");
  if(existing){const src=existing.getAttribute("src")||"";if(isDataImg(src))state.dataUrl=src}
  form._galleryState=state;
  function setPreview(src){
    previewBox.innerHTML=src?'<img data-gallery-preview src="'+esc(src)+'" alt="">':'<span data-gallery-placeholder>🖼️ এখনো ছবি নেই</span>';
    removeBtn.hidden=!src;
  }
  function setStatus(text,cls){status.textContent=text||"";status.className="gallery-status"+(cls?" "+cls:"")}
  openBtn.onclick=()=>fileInput.click();
  removeBtn.onclick=()=>{
    state.dataUrl="";state.isNew=false;urlInput.value="";fileInput.value="";
    setPreview("");setStatus("ছবি সরানো হয়েছে। Gallery থেকে নতুন ছবি নিন অথবা URL বসান।");
  };
  urlInput.addEventListener("input",()=>{
    const v=urlInput.value.trim();
    if(v){
      state.dataUrl="";state.isNew=false;
      setPreview(safeImgUrl(v)===v?v:"");
      setStatus("");
    }else if(!state.dataUrl)setPreview("");
  });
  fileInput.addEventListener("change",async()=>{
    const file=fileInput.files&&fileInput.files[0];
    if(!file)return;
    const err=validateGalleryFile(file);
    if(err){setStatus("❌ "+err,"error");toast("❌ "+err);fileInput.value="";return}
    state.busy=true;openBtn.disabled=true;
    setStatus("⏳ ছবি তৈরি হচ্ছে… একটু অপেক্ষা করুন।");
    let tempUrl="";
    try{if(window.URL&&URL.createObjectURL){tempUrl=URL.createObjectURL(file);setPreview(tempUrl)}}catch(e){}
    try{
      const res=await processGalleryFile(file,kind);
      state.dataUrl=res.dataUrl;state.isNew=true;urlInput.value="";
      setPreview(res.dataUrl);
      setStatus("✅ Gallery ছবি ready ("+res.width+"×"+res.height+", "+galleryKb(res.bytes)+") — এখন Save/Update চাপলেই website ও app-এ যাবে।","ok");
      toast("📷 Gallery ছবি ready — এখন Save/Update চাপুন");
    }catch(e){
      setPreview(state.dataUrl||(urlInput.value.trim()&&safeImgUrl(urlInput.value.trim())===urlInput.value.trim()?urlInput.value.trim():""));
      setStatus("❌ "+e.message,"error");toast("❌ "+e.message);
    }finally{
      state.busy=false;openBtn.disabled=false;fileInput.value="";
      if(tempUrl&&URL.revokeObjectURL)URL.revokeObjectURL(tempUrl);
    }
  });
  return state;
}
function galleryFormImage(form,kind){
  const state=form._galleryState||{dataUrl:"",isNew:false,busy:false};
  if(state.busy)return{error:"ছবি তৈরি হচ্ছে, একটু অপেক্ষা করে আবার Save চাপুন।"};
  const urlInput=form.querySelector("[data-gallery-url]");
  const url=urlInput?urlInput.value.trim():"";
  const image=state.dataUrl||url;
  if(!image)return{error:"ছবি দিন — 📷 Gallery থেকে ছবি নিন অথবা Image URL বসান।"};
  if(isDataImg(image)){
    const lim=GALLERY_LIMITS[kind]||GALLERY_LIMITS.product;
    if(state.isNew&&galleryDataBytes(image)>lim.maxBytes)return{error:"ছবিটা অনেক বড় ("+galleryKb(galleryDataBytes(image))+")। Gallery থেকে ছোট ছবি নিন।"};
    return{image};
  }
  if(safeImgUrl(image)!==image)return{error:"Image URL সঠিক নয়। https:// দিয়ে শুরু সঠিক ছবির URL বসান, অথবা Gallery থেকে ছবি নিন।"};
  return{image};
}
if(typeof window!=="undefined")window.HomeOfEdgesGallery={limits:GALLERY_LIMITS,validateGalleryFile,processGalleryFile,encodeGalleryImage,bindGalleryPicker,galleryFormImage,galleryDataBytes,isDataImg,imagePickerField};
function productForm(p){
  p=p||{name:"",category:db.categories[0]?db.categories[0].id:"",price:"",oldPrice:"",stock:20,sizes:["Standard"],image:"",description:"",rating:4.7,reviews:0,featured:false,hotDeal:false,trending:false,active:true};
  return '<form id="productForm" class="panel" style="margin-bottom:20px"><h3>'+(p.id?"✏️ Edit Product":"➕ Add New Product")+'</h3><input type="hidden" name="id" value="'+esc(p.id||"")+'">'+
  '<div class="form-grid"><div class="field"><label>Product Name *</label><input name="name" required value="'+esc(p.name)+'"></div>'+
  '<div class="field"><label>Category *</label><select name="category">'+[...db.categories].sort((a,b)=>(a.sort||0)-(b.sort||0)).map(c=>'<option value="'+c.id+'" '+(p.category===c.id?"selected":"")+">"+esc(c.icon||"")+" "+esc(c.name)+(c.active===false?" (Hidden)":"")+"</option>").join("")+"</select></div></div>"+
  imagePickerField("product",p.image,"Product Image * — Gallery থেকে ছবি নিন অথবা URL দিন")+
  '<div class="field"><label>Description</label><textarea name="description" rows="4">'+esc(p.description||"")+"</textarea></div>"+
  '<div class="form-grid"><div class="field"><label>Price (৳) *</label><input name="price" type="number" min="1" required value="'+p.price+'"></div>'+
  '<div class="field"><label>Old Price / Discount এর আগের দাম (৳)</label><input name="oldPrice" type="number" min="0" value="'+(p.oldPrice||"")+'"></div>'+
  '<div class="field"><label>Stock *</label><input name="stock" type="number" min="0" required value="'+p.stock+'"></div>'+
  '<div class="field"><label>Sizes / Variants (comma দিয়ে আলাদা করুন)</label><input name="sizes" value="'+esc((p.sizes||[]).join(", "))+'" placeholder="0-6M, 6-12M, 1-2Y"></div>'+
  '<div class="field"><label>Rating (0–5)</label><input name="rating" type="number" step="0.1" min="0" max="5" value="'+(p.rating||4.7)+'"></div>'+
  '<div class="field"><label>Reviews Count</label><input name="reviews" type="number" min="0" value="'+(p.reviews||0)+'"></div></div>'+
  '<div style="display:flex;gap:18px;flex-wrap:wrap;margin-bottom:16px">'+[["featured","⭐ Featured"],["hotDeal","🔥 Hot Deal"],["trending","📈 Trending"],["active","✅ Active (store-এ দেখাবে)"]].map(c=>'<label style="font-weight:700"><input type="checkbox" name="'+c[0]+'" '+(p[c[0]]?"checked":"")+"> "+c[1]+"</label>").join("")+"</div>"+
  '<button class="btn" type="submit">'+(p.id?"Update Product":"Add Product")+'</button> '+(p.id?'<a class="btn ghost" href="#/admin?tab=products">Cancel</a>':"")+"</form>";
}
function adminProducts(params){
  const editId=params.get("edit"),editing=editId?product(editId):null;
  const q=(params.get("q")||"").toLowerCase();
  const list=db.products.filter(p=>!q||p.name.toLowerCase().includes(q));
  return productForm(editing)+
  '<div class="panel"><h3>👶 All Products ('+db.products.length+')</h3><form id="adminSearch" class="toolbar"><input class="grow" name="q" placeholder="Search products..." value="'+esc(params.get("q")||"")+'"><button class="btn small">Search</button></form>'+
  '<div class="table-wrap"><table><thead><tr><th>Image</th><th>Product</th><th>Price</th><th>Stock</th><th>Flags</th><th>Actions</th></tr></thead><tbody>'+
  list.map(p=>"<tr><td><img src=\""+esc(safeImgUrl(p.image))+"\"></td><td><b>"+esc(p.name)+"</b><br><small>"+esc(catName(p.category))+" · "+esc((p.sizes||[]).join(", "))+"</small></td>"+
  "<td><b>"+tk(p.price)+"</b>"+(discount(p)?"<br><small><s>"+tk(p.oldPrice)+"</s> -"+discount(p)+"%</small>":"")+"</td>"+
  '<td>'+(p.stock<=10?'<span class="pill bad">'+p.stock+"</span>":p.stock)+"</td>"+
  "<td>"+[p.featured?"⭐":"",p.hotDeal?"🔥":"",p.trending?"📈":"",p.active===false?"🚫 Hidden":""].join(" ")+"</td>"+
  '<td><a class="mini-btn" href="#/admin?tab=products&edit='+encodeURIComponent(p.id)+'">✏️ Edit</a><button class="mini-btn orange" data-toggle="'+esc(p.id)+'">'+(p.active===false?"Show":"Hide")+'</button><button class="mini-btn danger" data-del-product="'+esc(p.id)+'">🗑 Delete</button></td></tr>').join("")+
  "</tbody></table></div></div>";
}
function adminCategories(params){
  const edit=db.categories.find(c=>c.id===params.get("edit"));
  return '<form id="catForm" class="panel" style="margin-bottom:20px"><h3>'+(edit?"✏️ Edit Category":"➕ Add Category")+'</h3><input type="hidden" name="id" value="'+esc(edit?edit.id:"")+'">'+
  '<div class="form-grid"><div class="field"><label>Category Name *</label><input name="name" required value="'+esc(edit?edit.name:"")+'" placeholder="e.g. Baby Shoes"></div>'+
  '<div class="field"><label>Icon (emoji)</label><input name="icon" value="'+esc(edit?edit.icon||"":"👶")+'"></div>'+
  '<div class="field"><label>Sort Order</label><input name="sort" type="number" value="'+(edit?edit.sort||0:db.categories.length+1)+'"></div>'+
  '<div class="field"><label>Store-এ দেখাবেন?</label><select name="active"><option value="1" '+(!edit||edit.active!==false?"selected":"")+'>✅ Show</option><option value="0" '+(edit&&edit.active===false?"selected":"")+'>🚫 Hide</option></select></div></div>'+
  '<button class="btn">'+(edit?"Update":"Add")+' Category</button>'+(edit?' <a class="btn ghost" href="#/admin?tab=categories">Cancel</a>':"")+"</form>"+
  '<div class="panel"><h3>🗂 Categories ('+db.categories.length+')</h3><div class="table-wrap"><table class="cat-table"><thead><tr><th>Icon</th><th>Name</th><th>Products</th><th>Actions</th></tr></thead><tbody>'+
  [...db.categories].sort((a,b)=>(a.sort||0)-(b.sort||0)).map(c=>"<tr><td style='font-size:24px'>"+esc(c.icon||"")+"</td><td><b>"+esc(c.name)+"</b>"+(c.active===false?' <span class="pill warn">Hidden</span>':"")+"<br><small>"+c.id+"</small></td><td>"+db.products.filter(p=>p.category===c.id).length+'</td><td><a class="mini-btn" href="#/admin?tab=categories&edit='+encodeURIComponent(c.id)+'">✏️ Edit</a><button class="mini-btn orange" data-toggle-cat="'+esc(c.id)+'">'+(c.active===false?"👁 Show":"🚫 Hide")+'</button><button class="mini-btn danger" data-del-cat="'+esc(c.id)+'">🗑 Delete</button></td></tr>').join("")+
  "</tbody></table></div></div>";
}
function adminBanners(params){
  const edit=db.banners.find(b=>b.id===params.get("edit"));
  const b=edit||{tag:"",title:"",subtitle:"",cta:"Shop Now",link:"#/category/all",image:"",active:true,sort:db.banners.length+1};
  return '<div class="panel" style="margin-bottom:20px"><h3>🎠 Homepage Banner / Ad — Auto Change</h3><p style="color:var(--muted);line-height:1.7">Homepage-এর banner গুলো <b>নিজে নিজে প্রতি ৪ সেকেন্ডে বদলায়</b> (website ও app দুই জায়গাতেই)। নিচে New Year Offer সহ সব banner ready আছে — যেকোনোটা Edit করে ছবি/লেখা/link বদলান, Hide করুন বা নতুন banner Add করুন। Save করলেই homepage-এ live হবে।</p></div>'+'<form id="bannerForm" class="panel" style="margin-bottom:20px"><h3>'+(edit?"✏️ Edit Banner / Offer":"➕ Add Banner / Offer")+'</h3><input type="hidden" name="id" value="'+esc(b.id||"")+'">'+
  '<div class="form-grid"><div class="field"><label>Tag / Offer Text</label><input name="tag" value="'+esc(b.tag)+'" placeholder="Up to 40% OFF"></div>'+
  '<div class="field"><label>Title *</label><input name="title" required value="'+esc(b.title)+'"></div></div>'+
  '<div class="field"><label>Subtitle</label><input name="subtitle" value="'+esc(b.subtitle)+'"></div>'+
  imagePickerField("banner",b.image,"Banner Background Image * — Gallery থেকে ছবি নিন অথবা URL দিন")+
  '<div class="form-grid"><div class="field"><label>Button Text</label><input name="cta" value="'+esc(b.cta)+'"></div>'+
  '<div class="field"><label>Button Link</label><input name="link" value="'+esc(b.link)+'" placeholder="#/category/baby-shoes"></div>'+
  '<div class="field"><label>Sort Order</label><input name="sort" type="number" value="'+(b.sort||1)+'"></div>'+
  '<div class="field"><label>Active</label><select name="active"><option value="1" '+(b.active!==false?"selected":"")+'>Yes — show</option><option value="0" '+(b.active===false?"selected":"")+">No — hide</option></select></div></div>"+
  '<button class="btn">'+(edit?"Update":"Add")+' Banner</button>'+(edit?' <a class="btn ghost" href="#/admin?tab=banners">Cancel</a>':"")+"</form>"+
  '<div class="panel"><h3>🎠 Banners ('+db.banners.length+')</h3><div class="table-wrap"><table><thead><tr><th>Preview</th><th>Banner</th><th>Status</th><th>Actions</th></tr></thead><tbody>'+
  [...db.banners].sort((a,b2)=>(a.sort||0)-(b2.sort||0)).map(x=>'<tr><td><img src="'+esc(safeImgUrl(x.image))+'" style="width:90px;height:52px"></td><td><b>'+esc(x.title)+"</b><br><small>"+esc(x.tag)+" · "+esc(x.link)+"</small></td><td>"+statusPill(x.active===false?"cancelled":"delivered").replace(x.active===false?"cancelled":"delivered",x.active===false?"Hidden":"Active")+'</td><td><a class="mini-btn" href="#/admin?tab=banners&edit='+encodeURIComponent(x.id)+'">✏️ Edit</a><button class="mini-btn danger" data-del-banner="'+esc(x.id)+'">🗑 Delete</button></td></tr>').join("")+
  "</tbody></table></div></div>";
}
function adminCustomers(){
  if(!db.customers.length)return '<div class="panel"><div class="empty"><span>👥</span><h3>এখনো কোনো কাস্টমার নেই</h3><p>অর্ডার এলেই কাস্টমার এখানে দেখাবে।</p></div></div>';
  return '<div class="panel"><h3>👥 Customers ('+db.customers.length+')</h3><div class="table-wrap"><table><thead><tr><th>Name</th><th>Phone</th><th>Address</th><th>Orders</th><th>Total Spent</th><th>Last Order</th></tr></thead><tbody>'+
  db.customers.map(c=>"<tr><td><b>"+esc(c.name)+"</b></td><td>"+esc(c.phone)+"</td><td>"+esc(c.address)+"</td><td>"+(c.orders||0)+"</td><td><b>"+tk(c.totalSpent)+"</b></td><td>"+(c.lastOrderAt?new Date(c.lastOrderAt).toLocaleDateString():"-")+"</td></tr>").join("")+
  "</tbody></table></div></div>";
}
function settingsField(name,label,value,hint,attrs){
  return '<div class="field"><label for="set-'+name+'">'+label+'</label><input id="set-'+name+'" name="'+name+'" value="'+esc(value==null?"":value)+'" '+(attrs||"")+'>'+(hint?'<small class="field-hint">'+hint+"</small>":"")+"</div>";
}
function flashLocalInputValue(ms){
  if(!ms)return "";
  const d=new Date(ms),pad=n=>String(n).padStart(2,"0");
  return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())+"T"+pad(d.getHours())+":"+pad(d.getMinutes());
}
function flashFieldsHTML(s){
  return '<p class="settings-intro">Homepage-এর Flash Sale / Hot Deals countdown এখান থেকে control হবে। Save করলেই website ও app-এ সবার জন্য একই সময় countdown চলবে (Firebase sync)। এখন চলছে: <span class="countdown flash-preview" data-flash-countdown></span> <small>(শেষ হবে: '+esc(new Date(flashEndTime()).toLocaleString())+')</small></p><div class="form-grid">'+
  '<div class="field"><label for="set-flashEnabled">Flash Sale চালু / বন্ধ (Timer On/Off)</label><select id="set-flashEnabled" name="flashEnabled"><option value="1" '+(s.flashEnabled!==false?"selected":"")+'>চালু — homepage-এ দেখাবে</option><option value="0" '+(s.flashEnabled===false?"selected":"")+'>বন্ধ — homepage থেকে লুকাবে</option></select></div>'+
  settingsField("flashTitle","Flash Sale Title (শিরোনাম)",s.flashTitle||"Flash Sale","উদাহরণ: Flash Sale / New Year Flash Sale",'maxlength="60"')+
  settingsField("flashSubtitle","Flash Sale Subtitle (ছোট লেখা)",s.flashSubtitle||"Hot Deals of the Day","","maxlength=\"80\"")+
  settingsField("flashEndLocal","শেষ হওয়ার তারিখ ও সময় (End Date & Time)",flashLocalInputValue(Number(s.flashEndAt)||0),"খালি রাখলে প্রতিদিন রাত ১১:৫৯ পর্যন্ত auto চলবে।",'type="datetime-local"')+
  settingsField("flashDurationHours","অথবা এখন থেকে কত ঘণ্টা চলবে? (Duration Hours)","","এখানে ঘণ্টা দিলে Save-এর মুহূর্ত থেকে ওই সময় পর্যন্ত countdown চলবে। উদাহরণ: 6 = ৬ ঘণ্টা। খালি রাখলে উপরের তারিখ/সময় চলবে।",'type="number" min="0" max="720" step="0.5" inputmode="decimal" placeholder="যেমন: 6"')+
  '<div class="field"><label for="set-flashRepeatDaily">সময় শেষ হলে কি হবে?</label><select id="set-flashRepeatDaily" name="flashRepeatDaily"><option value="1" '+(s.flashRepeatDaily!==false?"selected":"")+'>প্রতিদিন auto আবার শুরু হবে (Daily Repeat)</option><option value="0" '+(s.flashRepeatDaily===false?"selected":"")+'>শেষ হলে Flash Sale লুকিয়ে যাবে</option></select><small class="field-hint">Daily Repeat চালু থাকলে timer কখনো আটকে থাকবে না — শেষ হলেই পরের দিনের জন্য আবার চলতে থাকবে।</small></div></div>';
}
function adminFlash(){
  const s=db.settings;
  return '<form id="flashForm" class="panel" style="margin-bottom:20px" novalidate><h3>⚡ Flash Sale / Hot Deals Timer</h3><div id="flashMsg"></div>'+
  flashFieldsHTML(s)+
  '<button class="btn" type="submit" id="flashSaveBtn">💾 Save Flash Sale</button></form>';
}
function adminSettings(){
  const s=db.settings;
  const missing=placeholderFields(s);
  const warn=missing.length?'<div class="warn-box">⚠️ <b>'+missing.join(", ")+'</b> এখনো placeholder (01XXX-XXXXXX) আছে। আসল নম্বর বসিয়ে <b>Save Settings</b> চাপুন — তাহলেই footer, top bar আর checkout-এর bKash/Nagad Send Money নম্বর website ও app দুই জায়গাতেই বদলে যাবে।</div>':"";
  return '<form id="settingsForm" class="panel" style="margin-bottom:20px" novalidate><h3>⚙️ Admin Settings — দোকানের তথ্য বদলান</h3>'+
  '<p class="settings-intro">এখানে Phone, bKash, Nagad, Email, Address, delivery charge — সব বদলানো যাবে। Save করলেই website ও Android app দুই জায়গাতেই আপডেট হবে'+(fbOn?" (Firebase sync দিয়ে)":"")+'।</p>'+warn+'<div id="settingsMsg"></div>'+
  '<h4 class="settings-head">📞 Contact ও Payment নম্বর</h4><div class="form-grid">'+
  settingsField("phone","Contact Phone (কল করার নম্বর)",s.phone,"Footer ও উপরের bar-এ দেখাবে। উদাহরণ: 01XXXXXXXXX",'inputmode="tel" autocomplete="tel" placeholder="01XXXXXXXXX"')+
  settingsField("bkashNumber","bKash Number (Send Money)",s.bkashNumber,"Checkout-এ customer এই নম্বরে Send Money করবে।",'inputmode="tel" placeholder="01XXXXXXXXX"')+
  settingsField("nagadNumber","Nagad Number (Send Money)",s.nagadNumber,"Checkout-এ customer এই নম্বরে Send Money করবে।",'inputmode="tel" placeholder="01XXXXXXXXX"')+
  settingsField("email","Email",s.email,"Footer-এ দেখাবে।",'type="email" autocomplete="email" placeholder="support@homeofedges.com"')+
  settingsField("address","Address (ঠিকানা)",s.address,"Footer ও Contact page-এ দেখাবে।",'placeholder="Chittagong, Bangladesh"')+
  '</div><h4 class="settings-head">🏠 Shop তথ্য</h4><div class="form-grid">'+
  settingsField("shopName","Shop Name",s.shopName,"Header, footer ও page title-এ দেখাবে।","")+
  settingsField("domain","Domain",s.domain,"Logo-র নিচে দেখাবে।",'placeholder="homeofedges.com"')+
  settingsField("announcement","Top Announcement (উপরের বার্তা)",s.announcement,"সবার উপরের সবুজ bar-এ দেখাবে।",'placeholder="সারাদেশে ক্যাশ অন ডেলিভারি"')+
  '</div><h4 class="settings-head">🚚 Delivery Charge</h4><div class="form-grid">'+
  settingsField("deliveryInside","Delivery Charge — Inside Chittagong (৳)",s.deliveryInside||0,"",'type="number" min="0" inputmode="numeric"')+
  settingsField("deliveryOutside","Delivery Charge — Outside Chittagong (৳)",s.deliveryOutside||0,"",'type="number" min="0" inputmode="numeric"')+
  settingsField("freeDeliveryOver","Free Delivery Over (৳)",s.freeDeliveryOver||0,"এই পরিমাণ বা বেশি অর্ডারে delivery free।",'type="number" min="0" inputmode="numeric"')+
  '</div><h4 class="settings-head">⚡ Flash Sale Timer</h4>'+
  '<p class="settings-intro">Flash Sale / Hot Deals timer এখন আলাদা <b>⚡ Flash Sale</b> tab-এ আছে — উপরের admin menu থেকে ওই tab-এ চাপলেই timer চালু/বন্ধ ও সময় set করা যাবে। এখন চলছে: <span class="countdown flash-preview" data-flash-countdown></span></p>'+
  '<p style="margin:0 0 8px"><button type="button" class="btn small" data-goto-flash>⚡ Flash Sale Timer সেট করুন</button></p>'+
  '</div><h4 class="settings-head">🏠 Homepage Offer Cards — পাশের ও মাঝের অফার কার্ড</h4>'+
  '<p class="settings-intro">Banner-এর পাশের ৩টি ছোট offer card আর মাঝখানের ২টি বড় promo card এখান থেকে বদলানো যাবে। Link-এ category link দিন, যেমন <b>#/category/baby-dresses</b>। Save করলেই website ও app-এ update হবে।</p><div class="form-grid">'+
  [1,2,3].map(i=>settingsField("sidePromo"+i+"Title","পাশের Card "+i+" — Title",s["sidePromo"+i+"Title"]||homeConfig().sidePromos[i-1].title,"",'maxlength="60"')+
    settingsField("sidePromo"+i+"Text","পাশের Card "+i+" — Offer Text",s["sidePromo"+i+"Text"]||homeConfig().sidePromos[i-1].text,"",'maxlength="80"')+
    settingsField("sidePromo"+i+"Link","পাশের Card "+i+" — Link",s["sidePromo"+i+"Link"]||homeConfig().sidePromos[i-1].link,"",'placeholder="#/category/all"')).join("")+
  [1,2].map(i=>settingsField("promoCard"+i+"Title","বড় Promo Card "+i+" — Title",s["promoCard"+i+"Title"]||homeConfig().promoCards[i-1].title,"",'maxlength="80"')+
    settingsField("promoCard"+i+"Text","বড় Promo Card "+i+" — Text",s["promoCard"+i+"Text"]||homeConfig().promoCards[i-1].text,"",'maxlength="120"')+
    settingsField("promoCard"+i+"Link","বড় Promo Card "+i+" — Link",s["promoCard"+i+"Link"]||homeConfig().promoCards[i-1].link,"",'placeholder="#/category/all"')+
    settingsField("promoCard"+i+"Image","বড় Promo Card "+i+" — Image URL",s["promoCard"+i+"Image"]||homeConfig().promoCards[i-1].image,"ছবির সরাসরি https link দিন।",'placeholder="https://..."')).join("")+
  '</div><h4 class="settings-head">✅ Service Strip ও App Banner</h4><div class="form-grid">'+
  [1,2,3,4].map(i=>settingsField("service"+i+"Title","Service "+i+" — Title",s["service"+i+"Title"]||homeConfig().features[i-1][1],"",'maxlength="60"')+
    settingsField("service"+i+"Text","Service "+i+" — Text",s["service"+i+"Text"]||homeConfig().features[i-1][2],"",'maxlength="80"')).join("")+
  '<div class="field"><label for="set-appBannerEnabled">App Download Banner চালু / বন্ধ</label><select id="set-appBannerEnabled" name="appBannerEnabled"><option value="1" '+(s.appBannerEnabled!==false?"selected":"")+'>চালু — homepage-এ দেখাবে</option><option value="0" '+(s.appBannerEnabled===false?"selected":"")+'>বন্ধ — লুকাবে</option></select></div>'+
  settingsField("appBannerTitle","App Banner Title",s.appBannerTitle||homeConfig().appBannerTitle,"",'maxlength="90"')+
  settingsField("appBannerText","App Banner Text",s.appBannerText||homeConfig().appBannerText,"",'maxlength="200"')+
  settingsField("helpTitle","নিচের Help Section Title",s.helpTitle||homeConfig().helpTitle,"",'maxlength="80"')+
  settingsField("helpText","নিচের Help Section Text",s.helpText||homeConfig().helpText,"",'maxlength="300"')+
  '</div><div class="settings-preview">👀 এখন customer যা দেখছে — Phone: <b>'+esc(s.phone||"—")+'</b> · bKash: <b>'+esc(s.bkashNumber||"—")+'</b> · Nagad: <b>'+esc(s.nagadNumber||"—")+'</b></div>'+
  '<button class="btn" type="submit" id="settingsSaveBtn">💾 Save Settings</button></form>'+
  '<div class="panel" style="margin-bottom:20px"><h3>🔑 Change Admin Password — পাসওয়ার্ড বদলান</h3>'+
  (fbAuthOn?'<p class="settings-intro">Admin email: <b>'+esc(fbAdminEmail())+'</b>। বর্তমান পাসওয়ার্ড দিয়ে নতুন পাসওয়ার্ড সেট করুন। বদলানোর পর <b>website ও app দুই জায়গাতেই নতুন পাসওয়ার্ড</b> দিয়ে Login করতে হবে — পুরনো পাসওয়ার্ড আর চলবে না।</p>':'<p class="settings-intro">বর্তমান পাসওয়ার্ড দিয়ে নতুন পাসওয়ার্ড সেট করুন। Firebase config না থাকায় এই পাসওয়ার্ড শুধু এই ডিভাইসেই কাজ করবে।</p>')+
  '<div id="pwMsg"></div><form id="pwForm" novalidate><div class="form-grid">'+
  '<div class="field"><label for="pw-cur">Current Password (বর্তমান পাসওয়ার্ড)</label><input id="pw-cur" type="password" name="cur" required autocomplete="current-password"></div>'+
  '<div class="field"><label for="pw-next">New Password (নতুন পাসওয়ার্ড, কমপক্ষে ৬ অক্ষর)</label><input id="pw-next" type="password" name="next" required minlength="6" autocomplete="new-password"></div>'+
  '<div class="field"><label for="pw-confirm">Confirm New Password (নতুন পাসওয়ার্ড আবার দিন)</label><input id="pw-confirm" type="password" name="confirm" required minlength="6" autocomplete="new-password"></div>'+
  '</div><button class="btn" type="submit" id="pwSaveBtn">🔑 Change Password</button></form></div>'+
  '<div class="panel"><h3>🗄 Data Management</h3><div data-fb-status style="margin-bottom:15px">'+fbStatusHTML()+'</div><p style="color:var(--muted);margin-bottom:15px;line-height:1.7">'+(fbOn?"Products, categories, banners, settings, orders ও customers Firebase দিয়ে website ও app-এ sync হয়। <b>Import</b> করলে Firebase catalog imported data দিয়ে replace হবে (আগে জিজ্ঞেস করা হবে)। <b>Reset</b> শুধু এই ডিভাইসের local copy reset করে — Firebase-এর data মুছবে না, sync হয়ে আবার ফিরে আসবে।":"Firebase চালু করতে <b>assets/js/firebase-config.js</b>-এ আপনার Firebase config বসান (README-তে ধাপে ধাপে নির্দেশনা আছে)। ততদিন data শুধু এই ডিভাইসে থাকবে।")+'</p>'+
  '<p style="color:var(--muted);margin-bottom:15px;line-height:1.7">🔒 <b>Admin নিরাপত্তা:</b> শুধু আপনার Admin email ও পাসওয়ার্ড দিয়ে Login হয়, নতুন Admin sign-up বন্ধ। বারবার ভুল পাসওয়ার্ড দিলে সেই ডিভাইস/ব্রাউজারে ১৫ মিনিট Login বন্ধ থাকবে — আপনি app বা অন্য ডিভাইস থেকে সঠিক পাসওয়ার্ডে Login করতে পারবেন। শক্ত, আলাদা পাসওয়ার্ড ব্যবহার করুন, কারো সাথে শেয়ার করবেন না। পাসওয়ার্ড ফাঁস হয়েছে মনে হলে উপরের <b>Change Admin Password</b> থেকে এখনই বদলে ফেলুন।</p>'+
  '<p style="color:var(--muted);margin-bottom:15px;line-height:1.7">♾️ <b>দীর্ঘদিন ব্যবহার:</b> Website (Vercel) ও Firebase Spark free plan দিয়ে দীর্ঘদিন চালানো যাবে, তবে free plan-এর limit আছে। Orders/products অনেক বেড়ে গেলে, homeofedges.com domain কিনলে/renew করলে, বা real card payment gateway চালু করলে আলাদা খরচ লাগতে পারে — unlimited lifetime free ধরে নেবেন না।</p>'+
  '<button class="mini-btn" id="exportBtn">⬇ Export Data (JSON)</button> <label class="mini-btn" style="cursor:pointer">⬆ Import Data<input type="file" id="importFile" accept=".json" hidden></label> <button class="mini-btn danger" id="resetBtn">↺ Reset Demo Data</button></div>';
}
