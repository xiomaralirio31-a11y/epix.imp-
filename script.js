// ============================
// Epix.imp - script.js
// ============================

// Categorías disponibles
const DEFAULT_CATEGORIES = [
  'perfumes',
  'varios',
  'zapatillas',
  'electrodomésticos',
  'tecnología',
  'indumentaria'
];

let lastRate = null;
let activeCategory = null;

// --- Elementos del DOM ---
const grid = document.getElementById('grid');
const categoriesBox = document.getElementById('categories');
const searchInput = document.getElementById('searchInput');
const modal = document.getElementById('modal');
const modalImg = document.getElementById('modalImg');
const modalTitle = document.getElementById('modalTitle');
const modalDesc = document.getElementById('modalDesc');
const modalPrice = document.getElementById('modalPrice');
const closeModalBtn = document.getElementById('closeModal');
const consultBtn = document.getElementById('addCart');

// --- Cargar productos ---
async function loadProducts() {
  try {
    const resp = await fetch('./products.json', { cache: 'no-store' });
    const rawData = await resp.text();
    let data;
    try {
      data = JSON.parse(rawData);
    } catch(e) {
      console.error("JSON inválido:", e, rawData);
      data = [];
    }
    if (!Array.isArray(data)) data = Object.values(data);
    localStorage.setItem('epix_products', JSON.stringify(data));
    console.log("Productos cargados:", data.length);
  } catch (e) {
    console.error("No se pudo cargar products.json:", e);
    localStorage.setItem('epix_products', JSON.stringify([]));
  }
}

function getProducts() {
  return JSON.parse(localStorage.getItem('epix_products') || '[]');
}

// --- Render categorías ---
function renderCategories() {
  categoriesBox.innerHTML = '';
  DEFAULT_CATEGORIES.forEach(cat => {
    const b = document.createElement('button');
    b.className = 'cat-btn';
    b.textContent = cat.toUpperCase();
    b.onclick = () => {
      activeCategory = (activeCategory === cat.toLowerCase() ? null : cat.toLowerCase());
      updateActiveCats();
      renderGrid();
    };
    categoriesBox.appendChild(b);
  });
}

function updateActiveCats() {
  document.querySelectorAll('.cat-btn').forEach(b => {
    const txt = b.textContent.toLowerCase();
    b.classList.toggle('active', activeCategory && txt === activeCategory);
  });
}

// Botón "Ver todo"
document.getElementById('btnAll').onclick = () => {
  activeCategory = null;
  searchInput.value = '';
  updateActiveCats();
  renderGrid();
};

// --- Cotización Binance ---
async function fetchRate() {
  try {
    const resp = await fetch('https://api.binance.com/api/v3/ticker/price?symbol=USDTARS');
    if (resp.ok) {
      const data = await resp.json();
      if (data && data.price) {
        setRate(parseFloat(data.price));
        return;
      }
    }
  } catch (e) {
    console.warn("Error consultando Binance:", e);
  }
  setRate(1000, true);
}

function setRate(value, isFallback = false) {
  lastRate = value;
  document.getElementById('rateBox').textContent =
    `1 USDT ≈ $${Number(lastRate).toLocaleString('es-AR', { maximumFractionDigits: 2 })} ARS` +
    (isFallback ? ' (fallback)' : '');
  document.getElementById('rateText').textContent =
    `$${Number(lastRate).toLocaleString('es-AR', { maximumFractionDigits: 2 })} ARS por USDT`;
  document.getElementById('lastUpdate').textContent = new Date().toLocaleString();
  renderGrid();
}

fetchRate();
setInterval(fetchRate, 5 * 60 * 1000);

// --- Render productos ---
function renderGrid() {
  const products = getProducts();
  const q = searchInput.value.trim().toLowerCase();
  grid.innerHTML = '';

  const filtered = products.filter(p => {
    const prodCat = (p.category || '').toLowerCase();
    if (activeCategory && prodCat !== activeCategory) return false;
    if (
      q &&
      !(p.name.toLowerCase().includes(q) ||
        p.desc.toLowerCase().includes(q) ||
        prodCat.includes(q))
    )
      return false;
    return true;
  });

  filtered.forEach(p => {
    const el = document.createElement('article');
    el.className = 'card';
    el.innerHTML = `
      <div class="product-img"><img src="${p.img}" alt="${p.name}"></div>
      <div class="meta">
        <h3>${p.name}</h3>
        <p>${p.desc}</p>
        <div class="price">
          ${p.price_usdt} USDT 
          <small>${lastRate ? "≈ $" + Math.round(p.price_usdt * lastRate).toLocaleString("es-AR") + " ARS" : "Calculando..."}</small>
        </div>
      </div>
    `;
    el.onclick = () => openModal(p);
    grid.appendChild(el);
  });

  if (filtered.length === 0) {
    grid.innerHTML = '<div style="padding:40px;text-align:center;color:#bdbdbd">No hay productos con esos filtros.</div>';
  }
}

searchInput.addEventListener('input', () => {
  renderGrid();
});

// --- Modal ---
function openModal(p) {
  modalImg.src = p.img;
  modalTitle.textContent = p.name;
  modalDesc.textContent = p.desc;
  modalPrice.innerHTML = `
    ${p.price_usdt} USDT 
    <small>${lastRate ? "≈ $" + Math.round(p.price_usdt * lastRate).toLocaleString("es-AR") + " ARS" : "Calculando..."}</small>
  `;
  consultBtn.onclick = () => {
    const msg = `Hola, quiero consultar por: ${p.name} - Precio: ${p.price_usdt} USDT (${lastRate ? "≈ $" + Math.round(p.price_usdt * lastRate) + " ARS" : ""})`;
    window.open(`https://wa.me/5493466406634?text=${encodeURIComponent(msg)}`, '_blank');
  };
  modal.classList.add('open');
}

// cerrar modal
closeModalBtn.onclick = () => modal.classList.remove('open');
modal.addEventListener('click', e => {
  if (e.target === modal) modal.classList.remove('open');
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') modal.classList.remove('open');
});

// --- Inicialización ---
(async function init() {
  await loadProducts();
  renderCategories();
  renderGrid();
})();

