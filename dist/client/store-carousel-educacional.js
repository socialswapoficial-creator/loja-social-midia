const catalog = Object.fromEntries(window.nuxCatalog.products.map(p => [p.id,p]));
const packImages = Object.fromEntries(window.nuxCatalog.products.map(p => [p.id,p.gallery]));
const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const cart = document.querySelector('#cart');
const items = document.querySelector('#items');
const count = document.querySelector('#count');
const total = document.querySelector('#total');
const products = document.querySelectorAll('[data-product-category]');
const empty = document.querySelector('#empty');
const categories = document.querySelectorAll('[data-category]');
const selected = new Set();
try {
  const saved = JSON.parse(localStorage.getItem('nux-social-bag') || '[]');
  for (const id of Object.keys(catalog)) if (Array.isArray(saved) && saved.includes(id)) selected.add(id);
} catch {}

function renderCart() {
  items.replaceChildren();
  count.textContent = selected.size;
  count.hidden = selected.size === 0;
  total.hidden = selected.size === 0;
  if (!selected.size) items.textContent = 'Sua sacola está vazia.';
  let subtotal = 0;
  for (const id of selected) {
    const product = catalog[id];
    subtotal += product.price;
    const row = document.createElement('div');
    row.className = 'line';
    const label = document.createElement('span');
    label.textContent = product.name + ' · ' + money.format(product.price);
    const remove = document.createElement('button');
    remove.className = 'remove';
    remove.textContent = 'Remover';
    remove.setAttribute('aria-label', 'Remover ' + product.name);
    remove.onclick = () => {
      selected.delete(id);
      updateCart();
      cart.querySelector('.close').focus();
    };
    row.append(label, remove);
    items.append(row);
  }
  total.textContent = 'Total ' + money.format(subtotal);
}

function updateCart() {
  try { localStorage.setItem('nux-social-bag', JSON.stringify([...selected])); } catch {}
  renderCart();
}

document.querySelector('#bag').onclick = () => cart.showModal();
const detail = document.querySelector('#product-detail');
const detailCover = document.querySelector('#detail-cover');
const detailImages = document.querySelector('#detail-images');
const detailBuy = document.querySelector('#detail-buy');
const whatsappNumber = window.nuxCatalog.whatsapp;
let activeProduct;

document.querySelectorAll('[data-add]').forEach(button => {
  button.onclick = () => {
    const id = button.dataset.add;
    const card = button.closest('article');
    const product = catalog[id];
    const gallery = packImages[id] ?? [];
    activeProduct = id;
    const cover = card.querySelector('img');
    detailCover.src = cover.src;
    detailCover.alt = cover.alt;
    document.querySelector('#detail-title').textContent = product.name;
    document.querySelector('#detail-old-price').textContent = card.querySelector('del').textContent;
    document.querySelector('#detail-price').textContent = money.format(product.price);
    document.querySelector('#detail-gallery').hidden = gallery.length === 0;
    detailImages.replaceChildren();
    if (gallery.length) {
      const previews = [
        { src: cover.src, label: 'Capa', alt: cover.alt },
        ...gallery.map((file, index) => ({
          src: file,
          label: 'Imagem ' + (index + 1),
          alt: product.name + ' – Imagem ' + (index + 1)
        }))
      ];
      const thumbnails = previews.map(({ src, label, alt }, index) => {
        const item = document.createElement('li');
        const thumbnail = document.createElement('button');
        thumbnail.type = 'button';
        thumbnail.setAttribute('aria-pressed', String(index === 0));
        const image = document.createElement('img');
        image.src = src;
        image.alt = '';
        image.loading = 'lazy';
        const caption = document.createElement('span');
        caption.textContent = label;
        thumbnail.append(image, caption);
        thumbnail.onclick = () => {
          detailCover.src = src;
          detailCover.alt = alt;
          for (const option of thumbnails) {
            option.setAttribute('aria-pressed', String(option === thumbnail));
          }
        };
        item.append(thumbnail);
        detailImages.append(item);
        return thumbnail;
      });
    }
    const category = card.closest('[data-product-category]').dataset.productCategory;
    const message = [
      'Olá, NUX! Quero encomendar uma arte personalizada neste estilo.',
      'Modelo: ' + product.name,
      'Categoria: ' + category,
      'Valor: ' + money.format(product.price)
    ].join('\n');
    detailBuy.href = 'https://wa.me/' + whatsappNumber + '?text=' + encodeURIComponent(message);
    detail.showModal();
    detailImages.scrollLeft = 0;
    detail.scrollTop = 0;
  };
});

document.querySelector('#detail-save').onclick = () => {
  selected.add(activeProduct);
  updateCart();
  detail.close();
  cart.showModal();
};
const searchToggle = document.querySelector('#search-toggle');
const searchForm = document.querySelector('#store-search');
const searchInput = document.querySelector('#search-input');
let currentCategory = window.nuxCatalog.categories[0]?.name ?? '';

function normalize(value) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

function filterProducts() {
  const query = normalize(searchInput.value.trim());
  let hasProducts = false;
  for (const group of products) {
    const category = group.dataset.productCategory;
    let hasVisibleCard = false;
    for (const card of group.querySelectorAll('article')) {
      const text = card.querySelector('h2').textContent + ' ' + category;
      card.hidden = query ? !normalize(text).includes(query) : category !== currentCategory;
      hasVisibleCard ||= !card.hidden;
    }
    group.hidden = !hasVisibleCard;
    hasProducts ||= hasVisibleCard;
  }
  categories.forEach(button => {
    button.setAttribute('aria-pressed', String(!query && button.dataset.category === currentCategory));
  });
  empty.hidden = hasProducts;
  empty.textContent = hasProducts ? '' : query ? 'Nenhum produto encontrado.' : 'Ainda não há artes nesta categoria.';
}

searchToggle.onclick = () => {
  searchForm.hidden = !searchForm.hidden;
  searchToggle.setAttribute('aria-expanded', String(!searchForm.hidden));
  if (searchForm.hidden) {
    searchInput.value = '';
    filterProducts();
  } else {
    searchInput.focus();
  }
};
searchInput.addEventListener('input', filterProducts);
searchForm.onsubmit = event => {
  event.preventDefault();
  filterProducts();
  document.querySelector('#catalogo').scrollIntoView({ block: 'start' });
};

categories.forEach(button => {
  button.onclick = () => {
    currentCategory = button.dataset.category;
    searchInput.value = '';
    filterProducts();
  };
});
renderCart();
