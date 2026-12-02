(async () => {
  let state;
  try {
    const response = await fetch('/api/catalog', {cache:'no-store'});
    if (!response.ok) throw new Error();
    state = (await response.json()).state;
  } catch {
    const response = await fetch('/default-catalog.json');
    state = await response.json();
  }
  window.nuxCatalog = state;
  const money = new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
  document.querySelector('.showcase-intro h2').textContent = state.title;
  document.querySelector('.showcase-intro p').textContent = state.description;
  document.querySelector('.support').href = 'https://wa.me/' + state.whatsapp;
  const banner = document.querySelector('.hero img');
  const picture = document.createElement('picture');
  const source = document.createElement('source');
  source.media = '(max-width: 600px)';
  source.srcset = state.bannerMobile;
  banner.src = state.bannerDesktop;
  banner.before(picture);
  picture.append(source,banner);
  const nav = document.querySelector('nav');
  nav.replaceChildren();
  document.querySelectorAll('[data-product-category]').forEach(group => group.remove());
  const empty = document.querySelector('#empty');
  for (const [index,category] of state.categories.entries()) {
    const tab = document.createElement('button');
    tab.dataset.category = category.name;
    tab.setAttribute('aria-pressed',String(index===0));
    tab.append(document.createTextNode(category.name));
    const icon = document.createElement('span');
    icon.setAttribute('aria-hidden','true');
    if(category.icon) {
      const img = document.createElement('img'); img.src=category.icon;img.alt='';icon.append(img);
    } else icon.textContent=category.symbol || '▧';
    tab.append(icon);nav.append(tab);
    const group=document.createElement('div');
    group.className='products';group.dataset.productCategory=category.name;group.hidden=index!==0;
    for (const product of state.products.filter(p=>p.category===category.name)) {
      const card=document.createElement('article');
      const image=document.createElement('img');image.src=product.cover;image.alt=product.name;image.loading='lazy';
      const details=document.createElement('div');details.className='product-info';
      const title=document.createElement('h2');title.textContent=product.name;
      const offer=document.createElement('div');offer.className='product-offer';
      const old=document.createElement('del');old.textContent=money.format(product.oldPrice);
      offer.append(old);
      if(product.oldPrice>product.price){
        const discount=document.createElement('span');discount.className='discount';
        const percentage=document.createElement('strong');percentage.textContent=Math.floor(100*(product.oldPrice-product.price)/product.oldPrice)+'%';
        const off=document.createElement('span');off.textContent='OFF';discount.append(percentage,off);offer.append(discount);
      }
      const price=document.createElement('strong');price.textContent=money.format(product.price);
      const button=document.createElement('button');button.className='buy';button.dataset.add=product.id;button.textContent='Ver modelo';
      details.append(title,offer,price,button);card.append(image,details);group.append(card);
    }
    empty.before(group);
  }
  const script=document.createElement('script');
  script.src='/store-carousel-educacional.js?v=admin';
  document.body.append(script);
})().catch(() => {
  document.querySelector('#empty').hidden=false;
  document.querySelector('#empty').textContent='Não foi possível carregar a vitrine. Atualize a página.';
});
