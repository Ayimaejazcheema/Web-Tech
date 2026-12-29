let products = [];
let user = null;
let cart = [];
let catalogueReady = false;
try {
  const saved = JSON.parse(localStorage.getItem('crimsonCupCart'));
  if (Array.isArray(saved)) cart = saved.filter(i => i && Number.isInteger(i.id) && Number.isInteger(i.quantity) && i.quantity>0 && i.quantity<=99);
} catch { /* A corrupt local cart starts empty. */ }
const $ = id => document.getElementById(id);
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const money = amount => 'Rs. ' + amount;

async function api(url, method='GET', data) {
  const response = await fetch(url, {
    method, credentials: 'same-origin',
    ...(data!==undefined ? {headers:{'Content-Type':'application/json'},body:JSON.stringify(data)} : {})
  });
  const payload = await response.json();
  if(!response.ok) {
    const error = new Error(payload.error || 'Request failed.');
    error.status=response.status;
    throw error;
  }
  return payload;
}

function productCard(product) {
  return `<div class="col-12 col-sm-6 col-lg-3">
    <div class="product-card">
      <a href="/products/${product.id}">
        <img src="${escapeHTML(product.image)}?auto=format&fit=crop&w=600&q=85" alt="${escapeHTML(product.alt)}" class="product-image">
      </a>
      <div class="product-info">
        <h3><a href="/products/${product.id}">${escapeHTML(product.name)}</a></h3>
        <p>${escapeHTML(product.description)}</p><strong>${money(product.price)}</strong>
        <button type="button" class="btn add-button" data-id="${product.id}">Add to Cart</button>
      </div>
    </div></div>`;
}
async function loadProducts() {
  try {
    products = await api('/api/products');
    catalogueReady=true;
    // Old cart IDs that no longer exist in the database cannot be ordered.
    cart = cart.filter(item=>products.some(p=>p.id===item.id));
    saveCart();
    if ($('hot-products')) {
      $('hot-products').innerHTML=products.filter(p=>p.category==='hot').map(productCard).join('');
      $('cold-products').innerHTML=products.filter(p=>p.category==='cold').map(productCard).join('');
      $('products-message').textContent=products.length ? '' : 'No products available.';
    }
  } catch(error) {
    if($('products-message')) $('products-message').textContent='Could not load the coffee menu. Please refresh.';
    if($('empty-cart')) $('empty-cart').textContent='Could not load product prices. Please refresh.';
    console.error(error);
  }
}
async function loadDetail() {
  if(!$('product-detail')) return;
  try {
    const product=await api('/api/products/'+$('product-detail').dataset.productId);
    products=[product];
    $('detail-img').src=product.image+'?auto=format&fit=crop&w=900&q=85';
    $('detail-img').alt=product.alt;
    $('detail-name').textContent=product.name;
    $('detail-price').textContent=money(product.price);
    $('detail-description').textContent=product.details||product.description;
    document.title=product.name+' | Crimson Cup';
    $('detail-message').textContent='';
    $('detail-content').hidden=false;
  } catch(error) { $('detail-message').textContent=error.message; }
}
function updateCartCount() {
  $('cart-count').textContent=cart.reduce((sum,item)=>sum+item.quantity,0);
}
function saveCart(){
  localStorage.setItem('crimsonCupCart',JSON.stringify(cart));
  updateCartCount(); renderCart();
}
function addToCart(id,quantity=1) {
  if(!products.some(p=>p.id===id)) return;
  const existing=cart.find(item=>item.id===id);
  if(!Number.isInteger(quantity)||quantity<1||quantity+(existing?.quantity||0)>99) {
    alert('Please choose a quantity between 1 and 99 per product.'); return;
  }
  if(existing) existing.quantity+=quantity; else cart.push({id,quantity});
  saveCart();
}
function renderCart(){
  const container=$('cart-items');
  if(!container || !catalogueReady)return;
  const items=cart.map(item=>({...products.find(p=>p.id===item.id),quantity:item.quantity}));
  container.innerHTML=items.map(item=>`<tr>
    <td>${escapeHTML(item.name)}</td><td>${money(item.price)}</td>
    <td><input type="number" aria-label="Quantity for ${escapeHTML(item.name)}" class="form-control cart-quantity" data-id="${item.id}" value="${item.quantity}" min="1" max="99" style="width:90px"></td>
    <td>${money(item.price*item.quantity)}</td>
    <td><button type="button" class="btn btn-outline-danger remove-button" data-id="${item.id}">Remove</button></td>
    </tr>`).join('');
  $('cart-total').textContent=money(items.reduce((sum,i)=>sum+i.price*i.quantity,0));
  $('empty-cart').textContent=items.length ? '' : 'Your cart is empty.';
}
function changeQuantity(id,quantity){
  if(!Number.isInteger(quantity)||quantity<1||quantity>99){alert('Quantity must be between 1 and 99.');renderCart();return;}
  cart=cart.map(item=>item.id===id?{...item,quantity}:item);saveCart();
}
function showAccount(){
  $('login-link').hidden=!!user;
  $('register-link').hidden=!!user;
  $('account-name').hidden=!user;
  $('account-name').textContent=user?'Hi, '+user.name:'';
  $('logout-button').hidden=!user;
  if($('checkout-auth')){
    $('checkout-auth').replaceChildren();
    if(user){
      $('checkout-auth').textContent='Ordering as '+user.name+'.';
      if(!$('name').value)$('name').value=user.name;
      if(!$('email').value)$('email').value=user.email;
    }else{
      const link=document.createElement('a');
      link.href='/login?next=cart'; link.className='back-link'; link.textContent='Log in';
      $('checkout-auth').append(link,' to place your order. Your cart will be saved.');
    }
  }
}
async function loadAccount(){
  try{ ({user}=await api('/api/auth/me')); }catch{ user=null; }
  showAccount();
}
function showMessage(id,text,success=false){
  const message=$(id);message.textContent=text;message.className=success?'text-success fw-bold mt-3':'text-danger mt-3';
}
function validateCheckout(){
  const data={name:$('name').value.trim(),email:$('email').value.trim(),phone:$('phone').value.trim(),address:$('address').value.trim()};
  const errors={
    name: data.name && data.name.length<=100 ? '' : 'Please enter your name (max 100 characters).',
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)&&data.email.length<=254?'':'Please enter a valid email address.',
    phone: /^03\d{2}-?\d{7}$/.test(data.phone)?'':'Enter a valid phone number, e.g. 0300-1234567.',
    address: data.address&&data.address.length<=500?'':'Please enter your delivery address (max 500 characters).'
  };
  Object.keys(errors).forEach(key=>$(key+'-error').textContent=errors[key]);
  return Object.values(errors).some(Boolean)?null:data;
}
// Preserve the original product photo URLs; show a clean local fallback when offline.
document.addEventListener('error',event=>{
  const image=event.target;
  if(!(image instanceof HTMLImageElement)||!image.matches('.product-image,.detail-image'))return;
  const fallback=document.createElement('div');
  fallback.className=image.className+' coffee-fallback';
  fallback.setAttribute('role','img');
  fallback.setAttribute('aria-label',image.alt+' (photo unavailable)');
  const icon=document.createElement('i');icon.className='bi bi-cup-hot';icon.setAttribute('aria-hidden','true');
  const label=document.createElement('span');label.textContent='Photo unavailable';
  fallback.append(icon,label);image.replaceWith(fallback);
},true);

document.addEventListener('DOMContentLoaded',()=>{
  updateCartCount();
  if($('hot-products')||$('cart-items'))loadProducts();
  if($('product-detail'))loadDetail();
  loadAccount();
  document.addEventListener('click',event=>{
    const add=event.target.closest('.add-button, .add-button-detail');
    if(add){
      const oldCount=cart.reduce((sum,i)=>sum+i.quantity,0);
      addToCart(Number(add.dataset.id),$('quantity')?Number($('quantity').value):1);
      if(cart.reduce((sum,i)=>sum+i.quantity,0)>oldCount){
        const label=add.innerHTML;add.textContent='Added!';add.disabled=true;
        setTimeout(()=>{add.innerHTML=label;add.disabled=false;},700);
      }
    }
    const remove=event.target.closest('.remove-button');
    if(remove){cart=cart.filter(i=>i.id!==Number(remove.dataset.id));saveCart();}
  });
  document.addEventListener('change',event=>{
    if(event.target.classList.contains('cart-quantity'))changeQuantity(Number(event.target.dataset.id),Number(event.target.value));
  });
  $('logout-button').addEventListener('click',async()=>{
    try{await api('/api/auth/logout','POST',{});user=null;showAccount();}catch(error){alert(error.message);}
  });
  const authForm=$('auth-form');
  if(authForm){
    const nextCart=new URLSearchParams(location.search).get('next')==='cart';
    if(nextCart)$('auth-switch').href+='?next=cart';
    authForm.addEventListener('submit',async event=>{
      event.preventDefault();
      const button=authForm.querySelector('button');button.disabled=true;
      const mode=authForm.dataset.mode;
      const data={email:$('auth-email').value.trim(),password:$('auth-password').value};
      if(mode==='register')data.name=$('auth-name').value.trim();
      try{
        const result=await api('/api/auth/'+mode,'POST',data);
        showMessage('auth-message',result.message,true);
        location.href=nextCart?'/cart.html':'/';
      }catch(error){showMessage('auth-message',error.message);button.disabled=false;}
    });
  }
  const checkout=$('checkout-form');
  if(checkout)checkout.addEventListener('submit',async event=>{
    event.preventDefault();
    if(!user){location.href='/login?next=cart';return;}
    if(!catalogueReady){showMessage('checkout-message','Products are not loaded. Please refresh.');return;}
    if(!cart.length){showMessage('checkout-message','Your cart is empty.');return;}
    const customer=validateCheckout();
    if(!customer){showMessage('checkout-message','Please correct the errors above.');return;}
    const button=checkout.querySelector('button[type="submit"]');button.disabled=true;
    try{
      const data=await api('/api/orders','POST',{items:cart.map(i=>({productId:i.id,quantity:i.quantity})),customer});
      cart=[];saveCart();
      showMessage('checkout-message','Order #'+data.order.id+' saved successfully! Total: '+money(data.order.total),true);
      $('phone').value='';$('address').value='';
    }catch(error){
      showMessage('checkout-message',error.message);
      if(error.status===401){user=null;showAccount();}
    }finally{button.disabled=false;}
  });
});
