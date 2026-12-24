import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = 'https://yluuwhvoooieyakayzeu.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_oMSPcPywJugea5ag_NZVMg_qngGMtzD';
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const $ = id => document.getElementById(id);
let user = null, shop = null, rules = [], products = [], orders = [], signUpMode = false;
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const showError = (where, error) => { console.error(error); $(where).textContent = error?.message || 'Something went wrong. Please try again.'; };
function setAuthMode(create) {
  signUpMode = create;
  $('authTitle').textContent = create ? 'Create your ShopBot account' : 'Welcome back';
  $('authSubmit').textContent = create ? 'Create account' : 'Sign in';
  $('authToggle').textContent = create ? 'Already have an account? Sign in' : 'Create a new account';
  $('authPassword').autocomplete = create ? 'new-password' : 'current-password';
  $('authStatus').textContent = '';
}
$('authToggle').onclick = () => setAuthMode(!signUpMode);
$('authForm').onsubmit = async event => {
  event.preventDefault();
  $('authSubmit').disabled = true;
  $('authStatus').textContent = 'Please wait...';
  const email = $('authEmail').value.trim();
  const password = $('authPassword').value;
  try {
    if (signUpMode) {
      const {data,error} = await supabase.auth.signUp({email,password,options:{emailRedirectTo:window.location.href}});
      if (error) throw error;
      if (!data.session) {
        $('authStatus').textContent = 'Account request created. Check your email to confirm, then sign in here.';
        setAuthMode(false);
      } else {
        await startApp(data.session.user);
      }
    } else {
      const {data,error} = await supabase.auth.signInWithPassword({email,password});
      if (error) throw error;
      await startApp(data.user);
    }
  } catch(error) { showError('authStatus',error); }
  finally { $('authSubmit').disabled = false; }
};

async function ensureShop() {
  const {data,error} = await supabase.from('shops').select('*').eq('owner_id',user.id).limit(1).maybeSingle();
  if (error) throw error;
  if (data) shop = data;
  else {
    const suggested = (user.email?.split('@')[0] || 'My Shop').replace(/[._-]+/g,' ').slice(0,100);
    const {data:created,error:createError} = await supabase.from('shops').insert({owner_id:user.id,name:suggested}).select('*').single();
    if (createError) throw createError;
    shop = created;
  }
  const {error:settingsError} = await supabase.from('shop_settings').upsert({shop_id:shop.id},{onConflict:'shop_id',ignoreDuplicates:true});
  if (settingsError) throw settingsError;
}

async function startApp(authUser) {
  user = authUser;
  await ensureShop();
  $('authGate').classList.add('hidden');
  $('appLayout').classList.remove('hidden');
  $('shopNameLabel').textContent = shop.name;
  $('userEmailLabel').textContent = user.email || 'Signed in';
  $('heading').textContent = 'Welcome, ' + shop.name + ' 👋';
  await refreshAll();
}
async function refreshAll() {
  await Promise.all([loadRules(),loadProducts(),loadOrders(),loadSettings(),loadAnalytics(),loadWhatsAppSettings()]);
}
async function loadRules() {
  const {data,error} = await supabase.from('auto_replies').select('*').eq('shop_id',shop.id).order('created_at');
  if (error) throw error;
  rules = data || []; renderRules();
}
function renderRules() {
  $('rules').innerHTML = rules.map(r=>'<div class="rule"><b>'+esc(r.keyword)+'</b><span>'+esc(r.reply_text)+'</span><button data-del-rule="'+r.id+'">Delete</button></div>').join('') || 'No keyword rules yet. Add your first rule.';
  $('ruleCount').textContent = rules.length;
}
$('addRule').onclick = () => $('ruleDialog').showModal();
$('ruleForm').onsubmit = async e => {
  e.preventDefault();
  const {error} = await supabase.from('auto_replies').insert({shop_id:shop.id,keyword:$('keyword').value.trim(),reply_text:$('reply').value.trim()});
  if (error) return alert(error.message);
  e.target.reset(); $('ruleDialog').close(); await loadRules();
};
$('rules').onclick = async e => {
  const id=e.target.dataset.delRule; if(!id)return;
  if(!confirm('Delete this auto-reply rule?'))return;
  const {error}=await supabase.from('auto_replies').delete().eq('id',id).eq('shop_id',shop.id);
  if(error)return alert(error.message); await loadRules();
};

async function loadWhatsAppSettings() {
  $('waPhoneId').value = shop.whatsapp_phone_number_id || '';
  $('waBusinessId').value = shop.whatsapp_business_account_id || '';
  $('waDisplayNumber').value = shop.whatsapp_display_number || '';
}
$('saveWhatsApp').onclick = async () => {
  const {data,error}=await supabase.from('shops').update({
    whatsapp_phone_number_id:$('waPhoneId').value.trim() || null,
    whatsapp_business_account_id:$('waBusinessId').value.trim() || null,
    whatsapp_display_number:$('waDisplayNumber').value.trim() || null
  }).eq('id',shop.id).select('*').single();
  if(error) $('waStatus').textContent=error.message;
  else { shop=data; $('waStatus').textContent='WhatsApp number details saved. Supabase webhook secrets were confirmed as configured. Live WhatsApp API connection is not verified by saving these IDs; production delivery also depends on Meta app and number setup.'; }
};
async function loadSettings() {
  const {data,error}=await supabase.from('shop_settings').select('welcome_message').eq('shop_id',shop.id).maybeSingle();
  if(error)throw error;
  $('welcomeText').value=data?.welcome_message || 'Assalam-o-Alaikum! Welcome. How can we help you?';
}
$('saveWelcome').onclick = async () => {
  const {error}=await supabase.from('shop_settings').upsert({shop_id:shop.id,welcome_message:$('welcomeText').value.trim()},{onConflict:'shop_id'});
  $('welcomeStatus').textContent=error?error.message:'Welcome message saved securely.';
};

async function loadProducts() {
  const {data,error}=await supabase.from('products').select('*').eq('shop_id',shop.id).order('created_at',{ascending:false});
  if(error)throw error;
  products=data||[]; await renderProducts();
}
async function renderProducts() {
  $('emptyProducts').classList.toggle('hidden',products.length>0);
  $('productGrid').innerHTML=products.map(p=>'<article class="product"><div class="product-photo" id="photo-'+p.id+'">📦</div><div><b>'+esc(p.name)+'</b><strong>'+esc(p.currency)+' '+esc(p.price)+'</strong><p>'+esc(p.description)+'</p><button data-pdel="'+p.id+'">Remove</button></div></article>').join('');
  await Promise.all(products.filter(p=>p.image_path).map(async p=>{
    const {data,error}=await supabase.storage.from('product-images').createSignedUrl(p.image_path,3600);
    const holder=$('photo-'+p.id);
    if(!error && holder && data?.signedUrl) holder.innerHTML='<img src="'+esc(data.signedUrl)+'" alt="'+esc(p.name)+'">';
  }));
}
$('addProduct').onclick=()=>$('productDialog').showModal();
$('productForm').onsubmit=async e=>{
  e.preventDefault(); const file=$('pimage').files[0]; let image_path=null;
  try {
    if(file) {
      if(!file.type.startsWith('image/')) throw new Error('Please choose an image file.');
      if(file.size>5*1024*1024) throw new Error('Image must be 5 MB or smaller.');
      const ext=(file.name.split('.').pop()||'jpg').replace(/[^a-z0-9]/gi,'').toLowerCase();
      image_path=shop.id+'/'+crypto.randomUUID()+'.'+ext;
      const {error:uploadError}=await supabase.storage.from('product-images').upload(image_path,file,{contentType:file.type,upsert:false});
      if(uploadError)throw uploadError;
    }
    const {error}=await supabase.from('products').insert({shop_id:shop.id,name:$('pname').value.trim(),price:Number($('pprice').value),currency:$('pcurrency').value,description:$('pdesc').value.trim(),image_path});
    if(error) {
      if(image_path) await supabase.storage.from('product-images').remove([image_path]);
      throw error;
    }
    e.target.reset();$('productDialog').close();await loadProducts();
  } catch(error) { alert(error.message||'Could not save product.'); }
};
$('productGrid').onclick=async e=>{
  const id=e.target.dataset.pdel;if(!id)return;
  if(!confirm('Remove this product?'))return;
  const product=products.find(p=>p.id===id);
  const {error}=await supabase.from('products').delete().eq('id',id).eq('shop_id',shop.id);
  if(error)return alert(error.message);
  if(product?.image_path) await supabase.storage.from('product-images').remove([product.image_path]);
  await loadProducts();
};

async function loadOrders() {
  const {data,error}=await supabase.from('orders').select('*').eq('shop_id',shop.id).order('created_at',{ascending:false}).limit(100);
  if(error)throw error;
  orders=data||[]; renderOrders();
}
function renderOrders() {
  $('orderBadge').textContent=orders.length;$('orderCount').textContent=orders.length;
  $('recent').textContent=orders.length?orders.slice(0,3).map(o=>o.customer_name+' — '+o.status).join(' • '):'No orders yet. Live order capture will appear after WhatsApp webhook setup.';
  $('orderRows').innerHTML=orders.length?orders.map(o=>'<div class="order-row"><div><b>'+esc(o.customer_name)+'</b><small>'+esc(o.customer_address||'Address not provided')+' · '+new Date(o.created_at).toLocaleString()+'</small><small>'+esc(JSON.stringify(o.order_details))+'</small></div><select data-order="'+o.id+'">'+['new','confirmed','preparing','completed','cancelled'].map(s=>'<option '+(o.status===s?'selected':'')+'>'+s+'</option>').join('')+'</select></div>').join(''):'No orders received yet. Orders will show here after WhatsApp is connected.';
}
$('orderRows').onchange=async e=>{
  const id=e.target.dataset.order;if(!id)return;
  const {error}=await supabase.from('orders').update({status:e.target.value}).eq('id',id).eq('shop_id',shop.id);
  if(error)alert(error.message);else await loadOrders();
};

async function loadAnalytics() {
  const {data,error}=await supabase.from('message_events').select('created_at').eq('shop_id',shop.id).gte('created_at',new Date(Date.now()-24*3600*1000).toISOString()).limit(1000);
  if(error)throw error;
  const events=data||[];$('messages').textContent=events.length;
  const hours=Array(24).fill(0);
  events.forEach(e=>hours[new Date(e.created_at).getHours()]++);
  const max=Math.max(1,...hours);
  $('chart').innerHTML=hours.map(n=>'<div class="bar" title="'+n+' message(s)" style="height:'+Math.max(3,n/max*100)+'%"></div>').join('');
}
function view(v) {
  document.querySelectorAll('.view').forEach(x=>x.classList.add('hidden'));$(v).classList.remove('hidden');
  document.querySelectorAll('[data-view]').forEach(a=>a.classList.toggle('active',a.dataset.view===v));
  $('crumb').textContent=({overview:'Overview',auto:'Auto Replies',welcome:'Welcome Message',products:'Product Catalogue',orders:'Orders',whatsapp:'WhatsApp Setup'})[v];
  $('heading').textContent=v==='overview'?'Welcome, '+shop.name+' 👋':$('crumb').textContent;
  $('sidebar').classList.remove('open');
}
$('sidebar').addEventListener('click',e=>{const item=e.target.closest('[data-view]');if(!item)return;e.preventDefault();view(item.dataset.view)});
$('menu').onclick=()=>$('sidebar').classList.toggle('open');
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());
$('signOut').onclick=async()=>{await supabase.auth.signOut();user=null;shop=null;$('appLayout').classList.add('hidden');$('authGate').classList.remove('hidden');$('authPassword').value='';setAuthMode(false)};
supabase.auth.onAuthStateChange((_event,session)=>{
  if(!session && user){user=null;shop=null;$('appLayout').classList.add('hidden');$('authGate').classList.remove('hidden');}
});
const {data:{session}}=await supabase.auth.getSession();
if(session) { try { await startApp(session.user); } catch(error) { $('authGate').classList.remove('hidden'); showError('authStatus',error); } }
