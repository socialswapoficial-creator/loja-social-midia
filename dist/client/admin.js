const $ = id => document.getElementById(id);
const money = new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
let state, revision, dirty = false, draft, editingCategory, categoryDraft, busy = 0;
const pageTitles={overview:'Visão geral',products:'Produtos',categories:'Categorias',banners:'Banners',settings:'Configurações'};
function showError(message){$('error').textContent=message;$('error').hidden=!message}
async function api(url,options){
  const r=await fetch(url,options);
  const data=await r.json();
  if(!r.ok) {const error=new Error(data.error || 'Não foi possível concluir a operação.');error.status=r.status;throw error}
  return data;
}
function status(){
  $('save-status').textContent=busy?'Processando…':dirty?'Alterações a publicar':'Vitrine atualizada';
  $('publish').disabled=!dirty||busy>0;
}
function changed(){dirty=true;status()}
function view(name){
  document.querySelectorAll('.view').forEach(el=>el.hidden=el.id!==name);
  document.querySelectorAll('[data-view]').forEach(el=>el.classList.toggle('active',el.dataset.view===name));
  $('page-title').textContent=pageTitles[name];
}
document.querySelectorAll('[data-view],[data-go]').forEach(b=>b.onclick=()=>view(b.dataset.view||b.dataset.go));
function element(tag, text, className) {
  const el=document.createElement(tag);
  if(text!==undefined)el.textContent=text;
  if(className)el.className=className;
  return el;
}
function button(text,handler,className='text-button'){
  const b=element('button',text,className);b.type='button';b.onclick=handler;return b;
}
function img(src,alt){const i=element('img');i.src=src;i.alt=alt;return i}
function options(select,values,first){
  const old=select.value;select.replaceChildren();
  if(first)select.add(new Option(first,''));
  values.forEach(value=>select.add(new Option(value,value)));
  if([...select.options].some(o=>o.value===old))select.value=old;
}
function renderProducts(){
  const category=$('category-filter').value,query=$('product-search').value.toLowerCase();
  $('product-rows').replaceChildren();
  const matching=state.products.filter(p=>(!category||p.category===category)&&p.name.toLowerCase().includes(query));
  for(const product of matching){
    const row=element('tr'),title=element('td'),cell=element('div',undefined,'product-cell');
    cell.append(img(product.cover,'Capa'),element('strong',product.name));title.append(cell);row.append(title);
    [product.category,money.format(product.price),money.format(product.oldPrice),String(product.gallery.length)].forEach(value=>row.append(element('td',value)));
    const actions=element('td');
    actions.append(button('Editar',()=>openProduct(product)),button('Remover',()=>{
      if(!confirm('Remover este modelo da vitrine?'))return;
      state.products=state.products.filter(p=>p.id!==product.id);changed();render();
    },'text-button danger'));row.append(actions);$('product-rows').append(row);
  }
  if(!matching.length){const row=element('tr'),td=element('td','Nenhum produto encontrado.');td.colSpan=6;row.append(td);$('product-rows').append(row)}
}
function render(){
  $('total-products').textContent=state.products.length;
  $('total-categories').textContent=state.categories.length;
  $('total-images').textContent=state.products.reduce((n,p)=>n+p.gallery.length,0);
  $('overview-products').replaceChildren();
  for(const p of state.products.slice(-4)){
    const card=button('',()=>openProduct(p),'');card.append(img(p.cover,'Capa'),element('span',p.name));$('overview-products').append(card);
  }
  options($('category-filter'),state.categories.map(c=>c.name),'Todas as categorias');
  renderProducts();
  $('category-rows').replaceChildren();
  for(const category of state.categories){
    const card=element('div',undefined,'category-item');
    if(category.icon)card.append(img(category.icon,''));
    else card.append(element('span',category.symbol||'▧'));
    card.append(element('strong',category.name),element('span',state.products.filter(p=>p.category===category.name).length+' produtos'),button('Editar',()=>openCategory(category)),button('Remover',()=>{
      if(state.products.some(p=>p.category===category.name)){showError('Mova os produtos desta categoria antes de removê-la.');return}
      if(state.categories.length===1){showError('Mantenha pelo menos uma categoria.');return}
      if(confirm('Remover esta categoria?')){state.categories=state.categories.filter(c=>c!==category);changed();render()}
    },'text-button danger'));
    $('category-rows').append(card);
  }
  $('banner-desktop').src=state.bannerDesktop;
  $('banner-mobile').src=state.bannerMobile;
  $('setting-title').value=state.title;
  $('setting-description').value=state.description;
  $('setting-phone').value=state.whatsapp;
  status();
}
$('product-search').oninput=renderProducts;
$('category-filter').onchange=renderProducts;
function openProduct(product){
  draft=product?structuredClone(product):{id:crypto.randomUUID(),name:'',category:state.categories[0].name,price:0,oldPrice:0,cover:'',gallery:[]};
  $('editor-title').textContent=product?'Editar produto':'Novo produto';
  options($('editor-category'),state.categories.map(c=>c.name));
  $('editor-name').value=draft.name;$('editor-category').value=draft.category;$('editor-price').value=draft.price;$('editor-old').value=draft.oldPrice;
  $('editor-cover').src=draft.cover||'/assets/nux.webp';$('editor-error').textContent='';
  renderGallery();$('product-editor').showModal();
}
function renderGallery(){
  $('editor-gallery').replaceChildren();
  draft.gallery.forEach((src,i)=>{
    const tile=element('div',undefined,'gallery-item'),actions=element('div',undefined,'gallery-actions');
    const move=direction=>{const target=i+direction;if(target<0||target>=draft.gallery.length)return;[draft.gallery[i],draft.gallery[target]]=[draft.gallery[target],draft.gallery[i]];renderGallery()};
    const left=button('‹',()=>move(-1));left.setAttribute('aria-label','Mover arte para a esquerda');
    const right=button('›',()=>move(1));right.setAttribute('aria-label','Mover arte para a direita');
    const remove=button('×',()=>{draft.gallery.splice(i,1);renderGallery()});remove.setAttribute('aria-label','Remover imagem '+(i+1));
    actions.append(left,right,remove);tile.append(img(src,'Arte '+(i+1)),actions);$('editor-gallery').append(tile);
  });
}
$('new-product').onclick=()=>openProduct();
$('close-editor').onclick=$('cancel-editor').onclick=()=>{if(!busy)$('product-editor').close()};
$('editor-form').onsubmit=e=>{
  e.preventDefault();if(busy)return;
  Object.assign(draft,{name:$('editor-name').value.trim(),category:$('editor-category').value,price:Number($('editor-price').value),oldPrice:Number($('editor-old').value)});
  if(!draft.name||!draft.cover||draft.oldPrice<draft.price){$('editor-error').textContent='Informe nome, capa e preço anterior igual ou maior que o atual.';return}
  const index=state.products.findIndex(p=>p.id===draft.id);
  if(index===-1)state.products.push(draft);else state.products[index]=draft;
  changed();render();$('product-editor').close();
};
async function upload(file){
  const form=new FormData();form.append('file',file);
  return (await api('/api/admin/upload',{method:'POST',body:form})).url;
}
function onUpload(id,handler,errorHandler=showError){
  $(id).onchange=async()=>{
    const files=[...$(id).files];if(!files.length)return;
    busy++;status();try{await handler(files)}catch(e){errorHandler(e.message)}finally{busy--;$(id).value='';status()}
  };
}
onUpload('cover-file',async([file])=>{draft.cover=await upload(file);$('editor-cover').src=draft.cover},message=>$('editor-error').textContent=message);
onUpload('gallery-file',async files=>{
  if(draft.gallery.length+files.length>60)throw new Error('Limite de 60 imagens por produto.');
  for(const file of files){draft.gallery.push(await upload(file));renderGallery()}
},message=>$('editor-error').textContent=message);
function openCategory(category){
  editingCategory=category?.name;
  categoryDraft=category?structuredClone(category):{name:'',icon:'',symbol:'▧'};
  $('category-name').value=categoryDraft.name;$('category-icon').src=categoryDraft.icon||'/assets/nux.webp';
  $('category-editor').showModal();
}
$('new-category').onclick=()=>openCategory();
$('close-category').onclick=()=>{if(!busy)$('category-editor').close()};
onUpload('category-file',async([file])=>{$('category-icon').src=categoryDraft.icon=await upload(file)});
$('category-form').onsubmit=e=>{
  e.preventDefault();if(busy)return;
  const name=$('category-name').value.trim();if(!name)return;
  if(state.categories.some(c=>c.name===name&&c.name!==editingCategory)){showError('Já existe uma categoria com esse nome.');return}
  categoryDraft.name=name;
  if(editingCategory){
    const index=state.categories.findIndex(c=>c.name===editingCategory);
    state.categories[index]=categoryDraft;
    state.products.forEach(p=>{if(p.category===editingCategory)p.category=name});
  }else state.categories.push(categoryDraft);
  changed();render();$('category-editor').close();
};
onUpload('desktop-file',async([file])=>{state.bannerDesktop=await upload(file);changed();render()});
onUpload('mobile-file',async([file])=>{state.bannerMobile=await upload(file);changed();render()});
[['setting-title','title'],['setting-description','description'],['setting-phone','whatsapp']].forEach(([id,key])=>{
  $(id).oninput=()=>{state[key]=key==='whatsapp'?$(id).value.replace(/\D/g,''):$(id).value;changed()};
});
$('publish').onclick=async()=>{
  busy++;status();showError('');
  try{
    const result=await api('/api/admin/catalog',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({state,revision})});
    revision=result.revision;state=result.state;dirty=false;render();
  }catch(e){showError(e.message)}
  finally{busy--;status()}
};
window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue=''}});
const loginDialog=$('login-dialog');
loginDialog.addEventListener('cancel',event=>event.preventDefault());
function lock(locked){
  document.querySelector('main').inert=locked;
  document.querySelector('.sidebar').inert=locked;
}
async function loadAdmin(){
  lock(true);
  try{
    const result=await api('/api/admin/catalog');
    state=result.state;revision=result.revision;render();
    lock(false);
    if(loginDialog.open)loginDialog.close();
  }catch(error){
    if(error.status===401 || error.status===403){
      $('save-status').textContent='Faça login';
      if(!loginDialog.open)loginDialog.showModal();
    }else{
      showError(error.message);$('save-status').textContent='Painel indisponível';
      lock(false);
      document.querySelectorAll('main button, main input, main select, main textarea').forEach(el=>el.disabled=true);
    }
  }
}
$('login-form').onsubmit=async event=>{
  event.preventDefault();
  const button=event.submitter;button.disabled=true;
  $('login-error').textContent='';
  try{
    await api('/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:$('login-email').value,password:$('login-password').value})});
    $('login-password').value='';
    await loadAdmin();
  }catch(error){$('login-error').textContent=error.message}
  finally{button.disabled=false}
};
$('logout').onclick=async()=>{
  if(dirty&&!confirm('Sair sem publicar as alterações?'))return;
  try{await api('/api/admin/logout',{method:'POST'});dirty=false;location.reload()}catch(error){showError(error.message)}
};
loadAdmin();
