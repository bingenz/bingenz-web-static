const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);
const money = value => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
const dateTime = value => new Date(value).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });

const iconPaths = {
  arrowLeft: '<path d="M19 12H5m6 6-6-6 6-6"/>',
  arrowRight: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  cart: '<path d="M6 7h15l-1.5 8.5H8L6 4H3"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  copy: '<rect x="8" y="8" width="11" height="11" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5"/><path d="M5 21h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7"/><path d="M10 11v6m4-6v6"/>',
  warning: '<path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 9v5m0 3h.01"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
  empty: '<path d="M6 8h12l1 12H5L6 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/>'
};
const icon = (name, className = '') => `<svg class="ui-icon${className ? ` ${className}` : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || ''}</svg>`;

const errors = {
  invalid_quantity: 'Giỏ hàng hỗ trợ tối đa 200 lượt sử dụng.',
  gmail_required: 'Vui lòng nhập địa chỉ @gmail.com hợp lệ.',
  turnstile_required: 'Vui lòng hoàn tất bước xác minh.',
  turnstile_failed: 'Phiên xác minh đã hết hạn. Vui lòng thử lại.',
  checkout_rate_limit: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau 10 phút.',
  pending_limit: 'Bạn đã có 3 đơn đang chờ thanh toán. Hãy hoàn tất hoặc chờ đơn hết hạn.',
  product_unavailable: 'Một mô phỏng trong giỏ không còn được bán. Giỏ hàng đã được cập nhật.',
  catalog_changed: 'Thông tin sản phẩm vừa thay đổi. Vui lòng kiểm tra lại giỏ hàng.',
  origin_denied: 'Yêu cầu không hợp lệ. Vui lòng mở lại trang.',
  device_mismatch: 'Đơn hàng đã gắn với trình duyệt khác. Hãy liên hệ BinGenZ để được hỗ trợ.',
  access_required: 'Hãy mở liên kết truy cập đã lưu trên thiết bị mua hàng.',
  entitlement_expired: 'Mô phỏng đã hết hạn hoặc bị thu hồi.',
  order_unavailable: 'Không thể mở đơn hàng trên trình duyệt này.',
  configuration_required: 'Thanh toán tạm thời chưa khả dụng. Vui lòng quay lại sau.',
  payment_configuration_required: 'Mã QR tạm thời chưa khả dụng. Vui lòng liên hệ hỗ trợ.',
  qr_unavailable: 'Không tải được mã QR. Vui lòng thử tải lại trang.',
  service_unavailable: 'Dịch vụ tạm thời gián đoạn. Vui lòng thử lại.'
};

async function api(path, body) {
  const response = await fetch(path, {
    method: body === undefined ? 'GET' : 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(errors[data.error] || 'Không thể hoàn tất. Vui lòng thử lại hoặc liên hệ BinGenZ.');
  return data;
}

function showError(root, error) {
  let box = $('.shop-error', root);
  if (!box) {
    box = document.createElement('p');
    box.className = 'shop-error';
    box.setAttribute('role', 'alert');
    root.append(box);
  }
  box.textContent = error.message;
}

function initTheme() {
  let theme = document.documentElement.dataset.theme || 'light';
  try { theme = localStorage.getItem('theme') || theme; } catch {}
  document.documentElement.dataset.theme = theme;
  const meta = $('#metaThemeColor');
  if (meta) meta.content = theme === 'dark' ? '#09090c' : '#f8fafc';
  const button = $('#commerce-theme');
  if (!button) return;
  const syncLabel = () => button.setAttribute('aria-label', document.documentElement.dataset.theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối');
  syncLabel();
  button.onclick = () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    if (meta) meta.content = next === 'dark' ? '#09090c' : '#f8fafc';
    try { localStorage.setItem('theme', next); } catch {}
    syncLabel();
  };
}

function createDialog(title, body, className = 'shop-dialog') {
  const returnFocus = document.activeElement;
  const modal = document.createElement('dialog');
  const titleId = `dialog-title-${crypto.randomUUID()}`;
  modal.className = `commerce-dialog ${className}`;
  modal.setAttribute('aria-labelledby', titleId);
  modal.innerHTML = `<header class="dialog-header"><h2 id="${titleId}">${esc(title)}</h2><button class="dialog-close icon-action" type="button" aria-label="Đóng">${icon('close')}</button></header>${body}`;
  document.body.append(modal);
  $('.dialog-close', modal).onclick = () => modal.close();
  modal.addEventListener('click', event => { if (event.target === modal) modal.close(); });
  modal.addEventListener('close', () => {
    modal.remove();
    if (!$('dialog[open]')) document.body.classList.remove('scroll-locked');
    if (returnFocus?.isConnected) returnFocus.focus();
  });
  document.body.classList.add('scroll-locked');
  modal.showModal();
  return modal;
}

async function copy(value, button) {
  const original = button.innerHTML;
  const originalLabel = button.getAttribute('aria-label');
  try {
    await navigator.clipboard.writeText(String(value));
    button.innerHTML = icon('check');
    button.classList.add('is-copied');
    button.setAttribute('aria-label', 'Đã sao chép');
    const messages = {
      'copy-access': 'Đã sao chép liên kết truy cập.',
      'copy-zalo-number': 'Đã sao chép số Zalo.',
      'copy-order-code': 'Đã sao chép mã đơn.'
    };
    announce(messages[button.id] || 'Đã sao chép thông tin chuyển khoản.');
    setTimeout(() => {
      if (!button.isConnected) return;
      button.innerHTML = original;
      button.classList.remove('is-copied');
      if (originalLabel) button.setAttribute('aria-label', originalLabel);
      else button.removeAttribute('aria-label');
    }, 1600);
  } catch {
    const modal = createDialog('Sao chép nội dung', `<label class="sr-only" for="copy-fallback">Nội dung cần sao chép</label><input id="copy-fallback" readonly value="${esc(value)}">`);
    $('#copy-fallback', modal).select();
  }
}

function timer(node, deadline, serverNow, onEnd) {
  const started = performance.now();
  const duration = Date.parse(deadline) - Date.parse(serverNow);
  const tick = () => {
    const seconds = Math.max(0, Math.ceil((duration - (performance.now() - started)) / 1000));
    node.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    if (seconds <= 0) {
      clearInterval(handle);
      onEnd?.();
    }
  };
  const handle = setInterval(tick, 1000);
  tick();
  return () => clearInterval(handle);
}

let products = [];
let sitekey = null;
let catalogPromise;
let toastHandle;
let cart = new Map();
let disposeCheckoutChallenge;
try {
  const saved = JSON.parse(localStorage.getItem('bgz-cart') || '[]');
  if (Array.isArray(saved)) {
    for (const entry of saved) {
      const [id, quantity] = typeof entry === 'string' ? [entry, 1] : Array.isArray(entry) ? entry : [];
      if (typeof id === 'string' && Number.isInteger(quantity) && quantity > 0 && quantity <= 200
          && cartCount() - (cart.get(id) || 0) + quantity <= 200) cart.set(id, quantity);
    }
  }
} catch {}

function productCategory(product) {
  return product.category?.trim() || 'Mô phỏng tương tác';
}

function cartItems() {
  return products.filter(product => cart.has(product.id));
}

function cartCount() {
  return [...cart.values()].reduce((total, quantity) => total + quantity, 0);
}

function cartPayload() {
  return [...cart].map(([id, quantity]) => ({ id, quantity }));
}

function cartTotal() {
  return cartItems().reduce((total, product) => total + product.price_vnd * cart.get(product.id), 0);
}

function announce(message) {
  let toast = $('#shop-announcement');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'shop-announcement';
    toast.className = 'commerce-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.append(toast);
  }
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastHandle);
  toastHandle = setTimeout(() => toast.classList.remove('is-visible'), 2200);
}

function saveCart() {
  try { localStorage.setItem('bgz-cart', JSON.stringify([...cart])); } catch {}
  $$('[data-cart-count]').forEach(node => { node.textContent = String(cartCount()); });
  $$('[data-add]').forEach(button => {
    const selected = cart.has(button.dataset.add);
    const product = products.find(item => item.id === button.dataset.add);
    button.innerHTML = selected ? `${icon('check')}<span>Đã thêm</span>` : `<span>Thêm vào giỏ</span>`;
    button.disabled = selected;
    button.classList.toggle('is-added', selected);
    button.setAttribute('aria-pressed', String(selected));
    button.setAttribute('aria-label', selected ? `Đã thêm ${product?.title || 'sản phẩm'} vào giỏ` : `Thêm ${product?.title || 'sản phẩm'} vào giỏ`);
  });
  updateFloatingCart();
}

async function loadCatalog() {
  if (!catalogPromise) {
    catalogPromise = api('/api/catalog').then(data => {
      products = data.products;
      sitekey = data.turnstile_site_key;
      cart = new Map([...cart].filter(([id]) => products.some(product => product.id === id)));
      saveCart();
      return data;
    });
  }
  return catalogPromise;
}

function productCard(product) {
  return `<article class="product-card">
    <div class="product-media">
      <img src="${esc(product.thumbnail)}" alt="Mô phỏng ${esc(product.title)}" loading="lazy" width="600" height="375">
    </div>
    <div class="product-body">
      <span class="product-category">${esc(productCategory(product))}</span>
      <h3>${esc(product.title)}</h3>
      <p class="product-runtime">${Math.round(product.duration_seconds / 60)} phút · Bắt đầu trong ${product.activation_days || 7} ngày</p>
      <div class="product-price">${money(product.price_vnd)}</div>
      <div class="product-actions">
        <button class="gold" type="button" data-add="${esc(product.id)}" aria-label="Thêm ${esc(product.title)} vào giỏ">Thêm vào giỏ</button>
      </div>
    </div>
  </article>`;
}

function bindAddButtons(root = document) {
  $$('[data-add]', root).forEach(button => {
    button.onclick = () => {
      const product = products.find(item => item.id === button.dataset.add);
      if (!product || cart.has(product.id)) return;
      if (cartCount() >= 200) return announce(errors.invalid_quantity);
      cart.set(product.id, 1);
      saveCart();
      announce(`Đã thêm “${product.title}” vào giỏ hàng.`);
    };
  });
  saveCart();
}

function purchaseSteps(current) {
  return `<ol class="purchase-steps" aria-label="Tiến trình mua hàng">${['Giỏ hàng', 'Thanh toán QR', 'Sử dụng'].map((label, index) => `<li class="${index + 1 === current ? 'is-current' : index + 1 < current ? 'is-complete' : ''}"${index + 1 === current ? ' aria-current="step"' : ''}><span>${index + 1 < current ? icon('check') : index + 1}</span>${label}</li>`).join('')}</ol>`;
}

function updateFloatingCart() {
  const canFloat = Boolean($('#store'));
  let floating = $('#floating-cart');
  if (!canFloat || !cart.size) {
    floating?.remove();
    document.body.classList.remove('has-floating-cart');
    return;
  }
  if (!floating) {
    floating = document.createElement('div');
    floating.id = 'floating-cart';
    floating.className = 'floating-cart commerce';
    document.body.append(floating);
  }
  floating.innerHTML = `<button class="floating-cart-button" type="button" data-open-cart>
    <span>${cartCount()} lượt<small>${money(cartTotal())}</small></span>
    <strong>Xem giỏ ${icon('arrowRight')}</strong>
  </button>`;
  document.body.classList.add('has-floating-cart');
  $('[data-open-cart]', floating).onclick = openCart;
}

function openCart() {
  const modal = createDialog('Giỏ hàng', '<div class="cart-drawer-shell"><div class="cart-content"></div><div class="cart-summary"></div></div>', 'cart-drawer');
  let quoteTimer;
  let quoteRevision = 0;
  const syncPrices = () => {
    $$('[data-line-total]', modal).forEach(node => {
      const product = products.find(item => item.id === node.dataset.lineTotal);
      node.textContent = money(product.price_vnd * cart.get(product.id));
    });
    if ($('[data-total]', modal)) $('[data-total]', modal).textContent = money(cartTotal());
    if ($('[data-unit-count]', modal)) $('[data-unit-count]', modal).textContent = `Tổng cộng · ${cartCount()} lượt`;
    $$('[data-quantity]', modal).forEach(input => {
      const quantity = cart.get(input.dataset.quantity);
      input.max = 200 - cartCount() + quantity;
      const controls = input.closest('.cart-quantity');
      $('[data-step="-1"]', controls).disabled = quantity <= 1;
      $('[data-step="1"]', controls).disabled = cartCount() >= 200;
    });
  };
  const refreshQuote = () => {
    const revision = ++quoteRevision;
    clearTimeout(quoteTimer);
    if (!cart.size) return;
    const status = $('[data-quote-status]', modal);
    status.textContent = '';
    quoteTimer = setTimeout(async () => {
      try {
        const quote = await api('/api/cart/quote', { items: cartPayload() });
        if (revision !== quoteRevision || !modal.open) return;
        for (const line of quote.items) products.find(product => product.id === line.id).price_vnd = line.price_vnd;
        syncPrices();
        $('[data-total]', modal).textContent = money(quote.total_vnd);
        updateFloatingCart();
      } catch {
        if (revision === quoteRevision && modal.open) status.textContent = 'Chưa xác nhận được giá. Tổng tiền sẽ được kiểm tra lại khi tạo QR.';
      }
    }, 220);
  };
  modal.addEventListener('close', () => { clearTimeout(quoteTimer); quoteRevision++; });
  const header = $('.dialog-header', modal);
  $('.cart-drawer-shell', modal).prepend(header);
  const paint = () => {
    const items = cartItems();
    const content = $('.cart-content', modal);
    const summary = $('.cart-summary', modal);
    if (!items.length) {
      content.innerHTML = `<div class="cart-empty"><span class="cart-empty-icon" aria-hidden="true">${icon('empty')}</span><h3>Giỏ hàng đang trống</h3><p>Chọn sản phẩm bạn muốn khám phá rồi thêm vào giỏ.</p><a class="shop-button gold" href="/#store">Xem sản phẩm</a></div>`;
      summary.hidden = true;
      refreshQuote();
      return;
    }
    summary.hidden = false;
    content.innerHTML = items.map(product => `<article class="cart-line">
      <img src="${esc(product.thumbnail)}" alt="" width="82" height="62">
      <div class="cart-line-copy"><strong>${esc(product.title)}</strong><span data-line-total="${esc(product.id)}"></span>
        <div class="cart-quantity"><button type="button" data-step="-1" aria-label="Giảm số lượng ${esc(product.title)}">−</button>
          <input type="number" inputmode="numeric" min="1" step="1" data-quantity="${esc(product.id)}" value="${cart.get(product.id)}" aria-label="Số lượt ${esc(product.title)}">
          <button type="button" data-step="1" aria-label="Tăng số lượng ${esc(product.title)}">+</button></div>
      </div>
      <button class="cart-remove icon-action" type="button" data-remove="${esc(product.id)}" aria-label="Xóa ${esc(product.title)} khỏi giỏ">${icon('trash')}</button>
    </article>`).join('');
    summary.innerHTML = `<div class="cart-total"><span data-unit-count></span><span data-total aria-live="polite"></span></div><p data-quote-status role="status"></p>
      <p>Thanh toán QR · Không cần tài khoản. Hạn bắt đầu và thời lượng được ghi trên từng thẻ sản phẩm.</p>
      <div class="cart-summary-actions"><button class="text-button" id="clear-cart" type="button">Xóa giỏ</button><a class="shop-button cart-checkout-action" href="/checkout"><span>Tiếp tục thanh toán</span>${icon('arrowRight')}</a></div>`;
    const changeQuantity = (input, quantity) => {
      const id = input.dataset.quantity;
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > Number(input.max)) return;
      if (quantity === cart.get(id)) return;
      cart.set(id, quantity);
      saveCart();
      syncPrices();
      refreshQuote();
    };
    for (const input of $$('[data-quantity]', modal)) {
      input.oninput = () => changeQuantity(input, input.valueAsNumber);
      input.onchange = () => { input.value = cart.get(input.dataset.quantity); };
      for (const button of $$('[data-step]', input.closest('.cart-quantity'))) {
        button.onclick = () => {
          changeQuantity(input, cart.get(input.dataset.quantity) + Number(button.dataset.step));
          input.value = cart.get(input.dataset.quantity);
        };
      }
    }
    syncPrices();
    refreshQuote();
    $$('[data-remove]', modal).forEach(button => {
      button.onclick = () => {
        cart.delete(button.dataset.remove);
        saveCart();
        paint();
        announce('Đã xóa sản phẩm khỏi giỏ hàng.');
      };
    });
    $('#clear-cart', modal).onclick = () => {
      cart.clear();
      saveCart();
      paint();
      announce('Đã xóa toàn bộ giỏ hàng.');
    };
  };
  paint();
}

function bindCartOpeners() {
  $$('[data-open-cart]').forEach(button => { button.onclick = openCart; });
}

async function renderHomeCatalog() {
  const store = $('#store');
  const container = $('.container', store);
  if (!container) return;
  try { await loadCatalog(); }
  catch {
    container.innerHTML = '<p class="shop-status">Sản phẩm tạm thời chưa khả dụng. Vui lòng quay lại sau.</p>';
    return;
  }
  const categories = [...new Set(products.map(productCategory))].sort((a, b) => a.localeCompare(b, 'vi'));
  container.innerHTML = `<div class="shop-heading home-store-heading"><div><span class="section-label">BINGENZ / SIMULATION LAB</span><h2 class="section-title" id="catalog-title">Hiểu công nghệ.<br>Qua từng trải nghiệm.</h2><p>Khám phá thuật toán và hệ thống bằng mô phỏng tương tác. Chọn chủ đề bạn thích, bắt đầu khi sẵn sàng.</p></div><div class="catalog-signature"><strong>${products.length}</strong><span>mô phỏng<br>để khám phá</span></div></div>
    <div class="store-benefits"><span>${icon('check')} Chạy trên trình duyệt</span><span>${icon('check')} Thanh toán QR tự động</span><span>${icon('check')} Bắt đầu từng sản phẩm riêng</span></div>
    <section class="shop-catalog home-catalog" aria-labelledby="catalog-title">
      <div class="shop-controls">
        <label class="shop-search-wrap"><span aria-hidden="true">${icon('search')}</span><span class="sr-only">Tìm mô phỏng</span><input id="shop-search" type="search" placeholder="Tìm sản phẩm…" autocomplete="off"></label>
        <button id="shop-filter" type="button" class="shop-button" aria-haspopup="dialog">Bộ lọc</button>
      </div>
      <div class="catalog-meta"><span class="catalog-result-count" id="catalog-count"></span></div>
      <div class="product-grid" id="product-grid"></div>
      <p class="store-help">Chưa biết chọn mô phỏng nào? <button class="text-button" type="button" data-support>Liên hệ BinGenZ để được tư vấn</button></p>
    </section>`;
  let category = '';
  let sort = 'featured';
  const paint = () => {
    const query = $('#shop-search').value.trim().toLocaleLowerCase('vi');
    let list = products.filter(product => {
      const text = `${product.title} ${product.description || ''} ${product.category || ''}`.toLocaleLowerCase('vi');
      return (!query || text.includes(query)) && (!category || productCategory(product) === category);
    });
    if (sort === 'name') list = [...list].sort((a, b) => a.title.localeCompare(b.title, 'vi'));
    if (sort === 'price-asc') list = [...list].sort((a, b) => a.price_vnd - b.price_vnd || a.title.localeCompare(b.title, 'vi'));
    if (sort === 'price-desc') list = [...list].sort((a, b) => b.price_vnd - a.price_vnd || a.title.localeCompare(b.title, 'vi'));
    const visible = list;
    $('#catalog-count').textContent = list.length ? `${list.length} sản phẩm` : '0 sản phẩm';
    $('#product-grid').innerHTML = visible.length ? visible.map(product => productCard(product)).join('') : '<div class="catalog-empty"><strong>Không tìm thấy sản phẩm phù hợp.</strong><p>Thử từ khóa hoặc danh mục khác.</p></div>';
    bindAddButtons($('#product-grid'));
  };
  $('#shop-search').oninput = paint;
  $('#shop-filter').onclick = () => {
    const modal = createDialog('Bộ lọc sản phẩm', `<form class="shop-filter-form">
      <label>Phân loại<select name="category"><option value="">Tất cả</option>${categories.map(value => `<option value="${esc(value)}">${esc(value)}</option>`).join('')}</select></label>
      <label>Sắp xếp<select name="sort"><option value="featured">Nổi bật</option><option value="name">Tên A–Z</option><option value="price-asc">Giá tăng dần</option><option value="price-desc">Giá giảm dần</option></select></label>
      <div class="shop-actions"><button type="reset">Đặt lại</button><button type="submit" class="gold">Áp dụng</button></div></form>`);
    const form = $('form', modal);
    const categorySelect = $('[name="category"]', form);
    const sortSelect = $('[name="sort"]', form);
    categorySelect.value = category;
    sortSelect.value = sort;
    form.onsubmit = event => {
      event.preventDefault();
      category = categorySelect.value;
      sort = sortSelect.value;
      $('#shop-filter').textContent = category || sort !== 'featured' ? 'Bộ lọc •' : 'Bộ lọc';
      paint();
      modal.close();
    };
  };
  paint();
  bindCartOpeners();
}

function mountTurnstile(container, submit, onToken) {
  let widget;
  const mount = () => {
    if (!container.isConnected || widget !== undefined) return;
    if (!sitekey) {
      showError(container.closest('.commerce-panel') || container, new Error(errors.configuration_required));
      return;
    }
    widget = window.turnstile.render(container, {
      sitekey,
      action: 'checkout',
      theme: document.documentElement.dataset.theme || 'auto',
      size: 'flexible',
      callback: value => { onToken(value); submit.disabled = false; },
      'expired-callback': () => { onToken(''); submit.disabled = true; },
      'error-callback': () => { onToken(''); submit.disabled = true; }
    });
  };
  if (window.turnstile) mount();
  else {
    window.bgzTurnstileReady = mount;
    if (!$('#turnstile-script')) {
      const script = document.createElement('script');
      script.id = 'turnstile-script';
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=bgzTurnstileReady&render=explicit';
      script.async = true;
      script.onerror = () => showError(container.closest('.commerce-panel') || container, new Error('Không tải được bước xác minh. Kiểm tra kết nối rồi thử lại.'));
      document.head.append(script);
    }
  }
  const reset = () => { if (widget !== undefined && window.turnstile) window.turnstile.reset(widget); };
  reset.dispose = () => { if (widget !== undefined && window.turnstile) window.turnstile.remove(widget); };
  return reset;
}

async function renderCheckout() {
  disposeCheckoutChallenge?.();
  const page = $('#shop-page');
  document.body.classList.add('checkout-mode');
  await loadCatalog();
  const items = cartItems();
  document.title = 'Thanh toán • BinGenZ';
  if (!items.length) {
    page.innerHTML = `<section class="recovery-state"><div class="state-icon" aria-hidden="true">${icon('empty')}</div><h1>Giỏ hàng đang trống</h1><p>Hãy chọn ít nhất một mô phỏng trước khi thanh toán.</p><div class="shop-actions"><a class="shop-button gold" href="/#store">Xem sản phẩm</a></div></section>`;
    return;
  }
  page.innerHTML = `${purchaseSteps(1)}<section class="checkout-page checkout-single">
      <section class="commerce-panel checkout-entry-panel">
        <span class="shop-kicker">Thanh toán an toàn</span>
        <h1>Chỉ còn một bước nhỏ.</h1>
        <p class="checkout-entry-intro">Nhập Gmail để tiếp tục thanh toán.</p>
        <form class="checkout-form" id="checkout-form">
          <label for="buyer-gmail">Địa chỉ Gmail</label>
          <input id="buyer-gmail" name="gmail" type="email" inputmode="email" autocomplete="email" maxlength="254" placeholder="ban@gmail.com" pattern="[^@\\s]+@gmail\\.com" required>
          <p class="field-help">Dùng để tra cứu đơn và hỗ trợ khi cần.</p>
          <div id="checkout-challenge"></div>
          <button class="primary-action" type="submit" disabled><span>Tạo mã QR thanh toán</span>${icon('arrowRight')}</button>
        </form>
        <p class="checkout-note">QR có hiệu lực 15 phút · Mở khóa tự động sau thanh toán.</p>
      </section>
      <aside class="commerce-panel checkout-review" aria-label="Kiểm tra giỏ hàng"><span class="shop-kicker">Bạn đã chọn</span><h2>${cartCount()} lượt mô phỏng</h2><div class="checkout-review-items">${items.map(item => `<div class="checkout-review-line"><img src="${esc(item.thumbnail)}" alt="" width="64" height="48"><div><strong>${esc(item.title)} &times; ${cart.get(item.id)}</strong><small>${Math.round(item.duration_seconds / 60)} phút · bắt đầu trong ${item.activation_days || 7} ngày</small></div><span>${money(item.price_vnd * cart.get(item.id))}</span></div>`).join('')}</div><div class="cart-total"><span>Tổng thanh toán</span><strong>${money(cartTotal())}</strong></div><button type="button" id="checkout-edit-cart" class="text-button">Chỉnh sửa giỏ hàng</button></aside>
  </section>`;
  $('#checkout-edit-cart').onclick = () => {
    openCart();
    const modal = $('dialog.cart-drawer');
    modal.addEventListener('close', () => renderCheckout().catch(error => showError(page, error)), { once: true });
  };
  const form = $('#checkout-form');
  const submit = $('button[type="submit"]', form);
  let token = '';
  const resetTurnstile = mountTurnstile($('#checkout-challenge'), submit, value => { token = value; });
  disposeCheckoutChallenge = resetTurnstile.dispose;
  form.onsubmit = async event => {
    event.preventDefault();
    submit.disabled = true;
    submit.setAttribute('aria-busy', 'true');
    submit.innerHTML = '<span class="button-spinner" aria-hidden="true"></span><span>Đang tạo mã thanh toán…</span>';
    try {
      const order = await api('/api/orders', { gmail: $('#buyer-gmail').value, items: cartPayload(), turnstile_token: token });
      if (!order.claimable) throw new Error('Đơn này đang chờ ở trình duyệt đã tạo đơn. Hãy quay lại trình duyệt đó hoặc đợi đơn hết hạn.');
      try { localStorage.setItem('bgz-order-cart', JSON.stringify({ id: order.id, items: cartPayload() })); } catch {}
      location.href = `/checkout/${order.id}`;
    } catch (error) {
      showError($('.commerce-panel', page), error);
      token = '';
      submit.removeAttribute('aria-busy');
      submit.innerHTML = `<span>Tạo mã QR thanh toán</span>${icon('arrowRight')}`;
      resetTurnstile();
    }
  };
}

function recovery() {
  document.title = 'Khôi phục quyền truy cập • BinGenZ';
  $('#commerce-content').innerHTML = `<section class="recovery-state"><div class="state-icon" aria-hidden="true">${icon('warning')}</div><h1>Không thể mở liên kết truy cập</h1><p>Liên kết có thể đã hết hiệu lực, bị thay thế hoặc đang được mở trên thiết bị khác. BinGenZ không tạo tài khoản hay tự động gửi lại liên kết.</p><p>Nếu đã thanh toán, hãy cung cấp mã BGZ hoặc thông tin giao dịch cho bộ phận hỗ trợ; không gửi mật khẩu hay mã xác thực.</p><div class="shop-actions"><button class="gold" type="button" data-support>Liên hệ hỗ trợ</button><a class="shop-button" href="/#store">Xem sản phẩm</a></div></section>`;
}

let accessClocks = [];

function accessLink(link, orderCode, generation = 0) {
  const key = `bgz-access-link:${orderCode}:${generation}`;
  try {
    const value = link || sessionStorage.getItem(key);
    if (!value) return null;
    const url = new URL(value);
    if (url.origin !== location.origin || !/^\/access\/[A-Za-z0-9_-]{43}$/.test(url.pathname)) return null;
    sessionStorage.setItem(key, url.href);
    return url.href;
  } catch {
    return link || null;
  }
}

async function paidAccess(link) {
  accessClocks.forEach(stop => stop());
  accessClocks = [];
  const data = await api('/api/access');
  const savedLink = accessLink(link, data.order_code, data.access_generation);
  document.title = 'Mô phỏng của bạn • BinGenZ';
  const content = $('#commerce-content');
  content.classList.remove('payment-content');
  content.classList.add('access-content');
  content.innerHTML = `${purchaseSteps(3)}
    <header class="access-hero"><span class="access-confirmed">${icon('check')} Đã thanh toán</span><h1>Trải nghiệm của bạn</h1><p class="intro">Bắt đầu khi bạn sẵn sàng. Thời gian chỉ tính từ lúc bắt đầu.</p></header>
    ${savedLink ? `<section class="license-link" aria-labelledby="access-link-heading"><div class="access-link-heading"><div><h2 id="access-link-heading">Liên kết truy cập của bạn</h2><p>Lưu liên kết này để quay lại sử dụng.</p></div>${icon('check')}</div><div class="access-link-actions"><label class="sr-only" for="access-link-value">Liên kết truy cập</label><input id="access-link-value" type="text" readonly value="${esc(savedLink)}" spellcheck="false"><button id="copy-access" class="gold" type="button">${icon('copy')}<span>Sao chép liên kết</span></button></div><p class="access-device-note">Dùng trên trình duyệt và thiết bị đã mua hàng.</p></section>` : `<div class="access-return-note"><span>Dùng liên kết đã lưu để quay lại. Cần lấy lại liên kết? <button class="text-button" type="button" data-support="${esc(data.order_code)}">Liên hệ hỗ trợ</button>.</span></div>`}
    <section aria-labelledby="access-products-heading"><div class="access-products-heading"><h2 id="access-products-heading">Mô phỏng của bạn</h2><span>${data.items.length} lượt</span></div><div class="access-grid"></div></section>
    <footer class="access-support"><span>Đơn <strong>${esc(data.order_code)}</strong></span><button class="text-button" type="button" data-support="${esc(data.order_code)}">Liên hệ hỗ trợ</button></footer>`;
  if (savedLink) {
    $('#copy-access').onclick = event => copy(savedLink, event.currentTarget);
    $('#access-link-value').onclick = event => event.currentTarget.select();
  }
  const labels = { not_started: 'Sẵn sàng', active: 'Đang trải nghiệm', expired: 'Đã hết thời gian', activation_expired: 'Quá hạn bắt đầu', revoked: 'Đã thu hồi' };
  $('.access-grid').innerHTML = data.items.map(item => {
    const minutes = Math.round(item.duration_seconds / 60);
    const available = item.status === 'not_started' || item.status === 'active';
    return `<article class="product-card access-product ${available ? '' : 'access-product-ended'}">
      <div class="access-preview-screen">${item.thumbnail ? `<img src="${esc(item.thumbnail)}" alt="Ảnh xem trước ${esc(item.title)}" width="800" height="600" decoding="async">` : `<div class="preview-placeholder">${icon('empty')}<span>${esc(item.title)}</span></div>`}<span class="preview-image-label">Ảnh xem trước</span><span class="access-state access-state-${esc(item.status)}">${available ? icon('check') : icon('lock')}${labels[item.status] || 'Không khả dụng'}</span></div>
      <div class="product-body"><h3>${esc(item.title)}${item.quantity > 1 ? ` · Lượt ${item.unit}/${item.quantity}` : ''}</h3>${item.description ? `<p class="access-description">${esc(item.description)}</p>` : ''}
      ${item.status === 'not_started' ? `<p class="access-duration"><strong>${minutes} phút</strong> trải nghiệm</p><p class="access-deadline">Bắt đầu trước ${dateTime(item.activation_deadline)}</p><button class="gold access-start" data-start="${esc(item.id)}" type="button"><span>Bắt đầu trải nghiệm</span>${icon('arrowRight')}</button><p class="access-timing-note">Chưa tính giờ · Chỉ bắt đầu khi bạn xác nhận</p>` : item.status === 'active' ? `<div class="access-active-clock"><span>Thời gian còn lại</span><strong class="commerce-clock" id="clock-${esc(item.id)}" aria-live="off"></strong></div><a class="shop-button gold" href="/play/${esc(item.id)}">Tiếp tục trải nghiệm ${icon('arrowRight')}</a><p class="access-timing-note">Đồng hồ tiếp tục chạy khi bạn đóng trang.</p>` : `<p class="access-ended-note">${item.status === 'activation_expired' ? 'Đã qua thời hạn bắt đầu sản phẩm này.' : item.status === 'revoked' ? 'Liên hệ hỗ trợ nếu bạn cần kiểm tra quyền truy cập.' : 'Thời lượng của mô phỏng này đã kết thúc.'}</p><a class="shop-button" href="/#store">Xem sản phẩm</a>`}</div>
    </article>`;
  }).join('');
  for (const item of data.items) {
    if (item.status === 'active') accessClocks.push(timer($(`#clock-${item.id}`), item.expires_at, data.server_now, () => paidAccess().catch(error => showError(content, error))));
    const start = $(`[data-start="${item.id}"]`);
    if (start) start.onclick = () => {
      const minutes = Math.round(item.duration_seconds / 60);
      const modal = createDialog(`Bắt đầu ${minutes} phút trải nghiệm?`, `<p><strong>${esc(item.title)}</strong></p><p>Đồng hồ chạy ngay khi bạn xác nhận. Không thể tạm dừng khi đóng trang.</p><div class="shop-actions"><button id="cancel-start" type="button">Để sau</button><button class="gold" id="confirm-start" type="button">Bắt đầu ${minutes} phút</button></div>`);
      $('#cancel-start', modal).onclick = () => modal.close();
      $('#confirm-start', modal).onclick = async event => {
        event.currentTarget.disabled = true;
        try {
          await api(`/api/entitlements/${item.id}/start`, {});
          location.href = `/play/${item.id}`;
        } catch (error) {
          showError(modal, error);
          event.currentTarget.disabled = false;
        }
      };
    };
  }
}

function paymentPreview(order) {
  const items = order.items || [];
  if (!items.length) return '';
  return `<aside class="commerce-panel payment-preview" aria-labelledby="preview-heading">
    <header class="preview-heading"><span class="payment-eyebrow">Sau khi thanh toán</span><span class="preview-count">${items.reduce((sum, item) => sum + (item.quantity || 1), 0)} lượt</span></header>
    <h2 id="preview-heading">Trải nghiệm đang chờ bạn</h2>
    ${items.length > 1 ? `<div class="preview-picker" role="group" aria-label="Chọn sản phẩm xem trước">${items.map((item, index) => `<button class="preview-choice" type="button" data-preview="${index}" aria-pressed="${index === 0}">${esc(item.title)}</button>`).join('')}</div>` : ''}
    ${items.map((item, index) => `<article class="preview-product" data-preview-panel="${index}" ${index ? 'hidden' : ''}>
      <div class="preview-screen">
        ${item.thumbnail ? `<img src="${esc(item.thumbnail)}" alt="Ảnh xem trước ${esc(item.title)}" width="800" height="600" decoding="async">` : `<div class="preview-placeholder">${icon('lock')}<span>${esc(item.title)}</span></div>`}
        <span class="preview-image-label">Ảnh xem trước</span>
        <span class="preview-lock">${icon('lock')} Chưa mở khóa</span>
      </div>
      <div class="preview-product-heading"><h3>${esc(item.title)}${item.quantity > 1 ? ` &times; ${item.quantity}` : ''}</h3><span>${money(item.price_vnd * (item.quantity || 1))}</span></div>
      ${item.description ? `<p class="preview-description">${esc(item.description)}</p>` : ''}
      <p class="preview-runtime">${Math.round(item.duration_seconds / 60)} phút sử dụng · kích hoạt trong ${item.activation_days || 7} ngày</p>
    </article>`).join('')}
    <button class="preview-start" type="button" disabled>${icon('lock')} Bắt đầu mô phỏng</button>
    <p class="preview-unlock-note">Mở khóa sau thanh toán. Thời gian chỉ tính khi bạn bắt đầu.</p>
  </aside>`;
}

async function payment(id) {
  const content = $('#commerce-content');
  content.classList.remove('payment-content');
  const order = await api(`/api/orders/${id}`);
  if (order.status === 'paid') {
    content.innerHTML = `<section class="success-state"><div class="state-icon" aria-hidden="true">${icon('check')}</div><h1>Thanh toán thành công</h1><p>Ngân hàng đã xác nhận giao dịch. BinGenZ đang chuẩn bị quyền truy cập cho bạn…</p></section>`;
    const claimed = await api(`/api/orders/${id}/claim`, {});
    try {
      const created = JSON.parse(localStorage.getItem('bgz-order-cart') || 'null');
      if (created?.id === id && JSON.stringify(created.items) === JSON.stringify(cartPayload())) {
        cart.clear();
        saveCart();
        localStorage.removeItem('bgz-order-cart');
      }
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 550));
    history.replaceState(null, '', '/access');
    await paidAccess(claimed.access_url);
    return;
  }
  if (order.status !== 'pending') {
    content.innerHTML = `<section class="expired-state"><div class="state-icon" aria-hidden="true">${icon('warning')}</div><h1>Mã thanh toán đã hết hạn</h1><p>Không chuyển khoản theo mã cũ. Nếu bạn đã chuyển tiền, hãy liên hệ BinGenZ để được kiểm tra thủ công.</p><div class="shop-actions"><a class="shop-button gold" href="/checkout">Tạo mã thanh toán mới</a><button type="button" data-support="${esc(order.payment_code)}">Liên hệ hỗ trợ</button></div></section>`;
    return;
  }
  document.title = 'Quét QR thanh toán • BinGenZ';
  const destination = order.payment_destination;
  content.classList.add('payment-content');
  content.innerHTML = `${purchaseSteps(2)}
    <div class="payment-layout">
      <section class="commerce-panel payment-qr-card" aria-labelledby="payment-heading">
        <div class="payment-card-heading"><div><span class="payment-eyebrow">Thanh toán an toàn · SePay</span><h1 id="payment-heading">Quét mã thanh toán</h1></div><div class="payment-timer"><span>Còn lại</span><strong class="commerce-clock" id="pay-clock" aria-live="off"></strong></div></div>
        <div class="payment-total"><strong>${money(order.total_vnd)}</strong><span>${(order.items || []).reduce((sum, item) => sum + (item.quantity || 1), 0)} lượt</span></div>
        <div class="payment-qr-wrap"><img class="payment-qr" src="/api/orders/${id}/qr" alt="QR chuyển khoản đúng số tiền và mã đơn"></div>
        <p class="payment-qr-help">Quét bằng app ngân hàng hoặc lưu QR để thanh toán.</p>
        <a class="shop-button qr-download-action" href="/api/orders/${id}/qr" download="bingenz-${esc(order.payment_code)}-qr">${icon('download')}<span>Lưu mã QR</span></a>
        <p id="payment-state" role="status">Đang kết nối thanh toán…</p>
        <p class="payment-wait-note">Tự động mở khóa khi xác nhận. Không chuyển khoản lần hai.</p>
        <details class="payment-manual">
          <summary>Thông tin chuyển khoản ${icon('arrowRight')}</summary>
          <div class="payment-detail-list">
            <div class="payment-detail-row"><span class="payment-field-label">Ngân hàng</span><strong class="payment-field-value">${esc(destination.bank_code)}</strong></div>
            <div class="payment-detail-row"><span class="payment-field-label">Số tài khoản</span><strong class="payment-field-value payment-account">${esc(destination.account_number)}</strong><button class="copy-button icon-action" id="copy-account" type="button" aria-label="Sao chép số tài khoản">${icon('copy')}</button></div>
            <div class="payment-detail-row"><span class="payment-field-label">Người nhận</span><strong class="payment-field-value payment-recipient">${esc(destination.account_name)}</strong><button class="copy-button icon-action" id="copy-recipient" type="button" aria-label="Sao chép tên người nhận">${icon('copy')}</button></div>
            <div class="payment-detail-row payment-detail-emphasis"><span class="payment-field-label">Số tiền</span><strong class="payment-field-value">${money(order.total_vnd)}</strong><button class="copy-button icon-action" id="copy-amount" type="button" aria-label="Sao chép số tiền">${icon('copy')}</button></div>
            <div class="payment-detail-row payment-detail-emphasis"><span class="payment-field-label">Nội dung</span><strong class="payment-field-value payment-code">${esc(order.payment_code)}</strong><button class="copy-button icon-action" id="copy-code" type="button" aria-label="Sao chép nội dung chuyển khoản">${icon('copy')}</button></div>
          </div>
        </details>
        <footer class="payment-support"><span>Đơn <strong>${esc(order.payment_code)}</strong></span><button class="text-button" type="button" data-support="${esc(order.payment_code)}">Cần hỗ trợ?</button></footer>
      </section>
      ${paymentPreview(order)}
    </div>`;
  for (const button of $$('[data-preview]', content)) {
    button.onclick = () => {
      for (const choice of $$('[data-preview]', content)) choice.setAttribute('aria-pressed', String(choice === button));
      for (const panel of $$('[data-preview-panel]', content)) panel.hidden = panel.dataset.previewPanel !== button.dataset.preview;
    };
  }
  $('.payment-qr').onerror = () => {
    $('.payment-qr-wrap').hidden = true;
    $('.qr-download-action').hidden = true;
    $('.payment-qr-help').textContent = 'Không tải được QR. Bạn có thể chuyển khoản theo thông tin bên dưới.';
    $('.payment-manual').open = true;
  };
  $('#copy-account').onclick = event => copy(destination.account_number, event.currentTarget);
  $('#copy-recipient').onclick = event => copy(destination.account_name, event.currentTarget);
  $('#copy-code').onclick = event => copy(order.payment_code, event.currentTarget);
  $('#copy-amount').onclick = event => copy(String(order.total_vnd), event.currentTarget);
  let stopped = false;
  const stopClock = timer($('#pay-clock'), order.expires_at, order.server_now, () => {
    stopped = true;
    payment(id).catch(error => showError(content, error));
  });
  const poll = async () => {
    if (stopped) return;
    try {
      const next = await api(`/api/orders/${id}`);
      if (next.status !== 'pending') {
        stopped = true;
        stopClock();
        await payment(id).catch(error => showError(content, error));
        return;
      }
      $('#payment-state').textContent = 'Đang chờ ngân hàng xác nhận…';
    } catch {
      const state = $('#payment-state');
      if (state) state.textContent = 'Đang kết nối lại… Không chuyển khoản thêm.';
    }
    if (!stopped) setTimeout(poll, 2500);
  };
  setTimeout(poll, 2500);
}

async function play(id) {
  const data = await api('/api/access');
  const item = data.items.find(product => product.id === id);
  if (!item || item.status !== 'active') throw new Error(errors.entitlement_expired);
  const permit = await api(`/api/entitlements/${id}/play`, {});
  $('.commerce-route-header')?.remove();
  const main = $('#commerce-page');
  main.className = 'commerce play-layout';
  main.innerHTML = `<header><a href="/access">${icon('arrowLeft')}<span>Mô phỏng của bạn</span></a><strong class="commerce-clock" id="runtime-clock"></strong></header><iframe title="${esc(item.title)}" sandbox="allow-scripts" referrerpolicy="no-referrer"></iframe>`;
  const frame = $('iframe', main);
  frame.src = permit.url;
  let stopped = false;
  const lock = message => {
    if (stopped) return;
    stopped = true;
    frame.remove();
    const box = document.createElement('div');
    box.className = 'play-message';
    box.innerHTML = `<h1>${esc(message)}</h1><p>Thời gian sử dụng vẫn được tính trên máy chủ.</p><a class="shop-button" href="/access">Về mô phỏng của bạn</a>`;
    main.append(box);
  };
  timer($('#runtime-clock'), permit.expires_at, permit.server_now, () => lock('Đã hết hạn'));
  const heartbeat = async () => {
    if (stopped) return;
    try {
      const current = await api('/api/access');
      if (current.items.find(product => product.id === id)?.status !== 'active') lock('Mô phỏng đã bị khóa');
    } catch { lock('Không thể xác minh quyền truy cập'); }
    if (!stopped) setTimeout(heartbeat, 10000);
  };
  setTimeout(heartbeat, 10000);
}

function openSupport(code) {
  const phone = '0898908101';
  const modal = createDialog('Liên hệ Zalo', `<p>Zalo hỗ trợ <strong>${phone}</strong></p>
    ${code ? `<p>Mã đơn <strong>${esc(code)}</strong></p>` : ''}
    <div class="shop-actions"><a class="shop-button gold" href="https://zalo.me/${phone}" target="_blank" rel="noopener noreferrer">Mở Zalo</a>
    <button id="copy-zalo-number" type="button">Sao chép số Zalo</button>
    ${code ? '<button id="copy-order-code" type="button">Sao chép mã đơn</button>' : ''}</div>`);
  $('#copy-zalo-number', modal).onclick = event => copy(phone, event.currentTarget);
  if (code) $('#copy-order-code', modal).onclick = event => copy(code, event.currentTarget);
}

function initRecentOrders() {
  const entry = document.createElement('div');
  entry.className = 'recent-orders commerce';
  entry.hidden = true;
  entry.innerHTML = '<button type="button" class="shop-button gold"></button>';
  document.body.append(entry);
  const button = $('button', entry);
  let orders = [];
  let requestId = 0;
  const label = order => order.status === 'paid' ? 'Đã thanh toán · Mở mô phỏng' : 'Tiếp tục thanh toán';
  const refresh = async () => {
    const currentRequest = ++requestId;
    try {
      const data = await api('/api/simulation/orders');
      if (currentRequest !== requestId) return;
      orders = data.orders;
      entry.hidden = !orders.length;
      button.textContent = orders.length > 1 ? `Đơn mô phỏng (${orders.length})` : orders.length ? label(orders[0]) : '';
      if (orders.length > 1) button.setAttribute('aria-haspopup', 'dialog');
      else button.removeAttribute('aria-haspopup');
    } catch {
      if (currentRequest === requestId) entry.hidden = true;
    }
  };
  button.onclick = async () => {
    button.disabled = true;
    try {
      await refresh();
      if (!orders.length || entry.hidden) return;
      if (orders.length === 1) {
        location.href = `/checkout/${encodeURIComponent(orders[0].id)}`;
        return;
      }
      createDialog('Đơn mô phỏng', `<ul class="recent-order-list">${orders.map(order => `<li>
        <div><strong>${esc(order.payment_code)}</strong><br>${money(order.total_vnd)}</div>
        <a class="shop-button" href="/checkout/${encodeURIComponent(order.id)}">${label(order)}</a>
      </li>`).join('')}</ul>`);
    } finally {
      button.disabled = false;
    }
  };
  window.addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  setInterval(() => { if (!document.hidden) refresh(); }, 15000);
  refresh();
}

async function start() {
  initTheme();
  bindCartOpeners();
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-support]');
    if (button) openSupport(button.dataset.support);
  });
  if ($('#store')) {
    initRecentOrders();
    await renderHomeCatalog();
  }
  const shopPage = $('#shop-page');
  if (shopPage && location.pathname === '/checkout') await renderCheckout();
  const content = $('#commerce-content');
  if (content) {
    const path = location.pathname;
    const task = path === '/access/recovery' ? (recovery(), Promise.resolve())
      : path.startsWith('/checkout/') ? payment(path.split('/')[2])
      : path.startsWith('/play/') ? play(path.split('/')[2])
      : paidAccess();
    await task;
  }
}

start().catch(error => {
  const root = $('#shop-page') || $('#commerce-content') || $('#store') || document.body;
  showError(root, error);
});
