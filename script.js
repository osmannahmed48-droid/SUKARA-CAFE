
// ===================================
// SUKARA - SUPABASE CONNECTION
// ===================================

const SUPABASE_URL = "https://guklbwfbtwcixqdoekei.supabase.co";
const SUPABASE_KEY = "sb_publishable_hR_LlXa0mD_CZcrwW5RM0w_dUQXdK9e";

// ===================================
// MENU DATA
// ===================================

let menuData = [];

// عناصر الصفحة
const categoryTabs = document.getElementById("categoryTabs");
const productsGrid = document.getElementById("productsGrid");
const menuSearch = document.getElementById("menuSearch");
const menuCount = document.getElementById("menuCount");
const activeCategoryTitle = document.getElementById("activeCategoryTitle");
const emptyState = document.getElementById("emptyState");

// حالة المنيو
let activeCategory = "coffee";
let searchTerm = "";

// سلة الطلبات
let cart = [];

// الكميات والاختيارات داخل كروت المنتجات
const productSelections = {};

// تحويل السعر النصي إلى أرقام
function getPrices(priceText) {
  if (!priceText) return [];

  if (Array.isArray(priceText)) {
    return priceText
      .map(Number)
      .filter(price => Number.isFinite(price) && price > 0);
  }

  return String(priceText)
    .split("/")
    .map(price => Number(price.trim()))
    .filter(price => Number.isFinite(price) && price > 0);
}

// تجهيز كل المنتجات
function getAllProducts() {
  return menuData.flatMap(category =>
    category.items.map(item => ({
      id: item.id,
      categoryId: category.id,
      categoryName: category.name,
      name: item.name,
      priceText: item.prices.join(" / "),
      prices: item.prices,
      flavors: item.flavors || []
    }))
  );
}

// ===================================
// LOAD MENU FROM SUPABASE
// ===================================

async function loadMenuFromSupabase() {
  try {
    productsGrid.hidden = false;
    emptyState.hidden = true;

    productsGrid.innerHTML = `
      <div style="grid-column:1/-1;text-align:center;padding:35px">
        جاري تحميل المنيو...
      </div>
    `;

    const headers = {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`
    };

    const [categoriesResponse, productsResponse] = await Promise.all([
      fetch(
        `${SUPABASE_URL}/rest/v1/menu_categories?select=id,name,category_key,sort_order&is_active=eq.true&order=sort_order.asc`,
        { headers }
      ),
      fetch(
        `${SUPABASE_URL}/rest/v1/menu_products?select=id,category_id,name,prices,flavors,sort_order&is_active=eq.true&order=sort_order.asc`,
        { headers }
      )
    ]);

    if (!categoriesResponse.ok) {
      throw new Error(await categoriesResponse.text());
    }

    if (!productsResponse.ok) {
      throw new Error(await productsResponse.text());
    }

    const categories = await categoriesResponse.json();
    const products = await productsResponse.json();

    menuData = categories.map(category => ({
      id: category.category_key,
      name: category.name,

      items: products
        .filter(product => product.category_id === category.id)
        .map(product => ({
          id: product.id,
          name: product.name,
          prices: getPrices(product.prices),
          flavors: Array.isArray(product.flavors)
            ? product.flavors
            : []
        }))
    }));

    if (!menuData.some(category => category.id === activeCategory)) {
      activeCategory = menuData.length ? menuData[0].id : "";
    }

    renderCategories();
    renderProducts();

    console.log("SUKARA MENU LOADED:", menuData);

  } catch (error) {
    console.error("Menu Loading Error:", error);

    productsGrid.hidden = true;
    emptyState.hidden = false;

    showToast("حصلت مشكلة أثناء تحميل المنيو");
  }
}

// ===================================
// RENDER CATEGORIES
// ===================================

function renderCategories() {
  categoryTabs.innerHTML = menuData.map(category => `
    <button
      class="category-tab ${activeCategory === category.id ? "active" : ""}"
      data-category="${category.id}">
      ${category.name}
    </button>
  `).join("");
}

// ===================================
// RENDER PRODUCTS
// ===================================

function renderProducts() {
  const selectedCategory = menuData.find(
    category => category.id === activeCategory
  );

  activeCategoryTitle.textContent = selectedCategory
    ? selectedCategory.name
    : "نتائج البحث";

  let products = getAllProducts();

  if (searchTerm) {
    products = products.filter(product =>
      product.name.toLowerCase().includes(searchTerm) ||
      product.categoryName.toLowerCase().includes(searchTerm)
    );
  } else {
    products = products.filter(product =>
      product.categoryId === activeCategory
    );
  }
  menuCount.textContent = `${products.length} صنف`;

  productsGrid.innerHTML = products.map((product, index) => {
   if (!productSelections[product.id]) {
  productSelections[product.id] = {
    quantity: 1,
    selectedPrice: null,
    selectedFlavor: product.flavors.length === 1
      ? product.flavors[0]
      : null
  };
}

const selection = productSelections[product.id];

    const pricesHTML = product.prices.length > 1
      ? `
        <div class="product-price-options">
          ${product.prices.map((price, priceIndex) => `
            <button
              class="price-option ${
                selection.selectedPrice === priceIndex ? "selected" : ""
              }"
              data-action="select-price"
              data-id="${product.id}"
              data-price-index="${priceIndex}">
              ${price} <small>جنيه</small>
            </button>
          `).join("")}
        </div>
      `
      : product.prices.length === 1
        ? `<div class="single-price">${product.prices[0]} جنيه</div>`
        : `<div class="single-price">متاح للطلب · السعر عند الطلب</div>`;

    const flavorsHTML = product.flavors.length
  ? `
    <div class="product-flavor-options">
      <label>اختار النكهة</label>
      <div class="flavor-buttons">
        ${product.flavors.map(flavor => `
          <button
            type="button"
            class="flavor-option ${selection.selectedFlavor === flavor ? "active" : ""}"
            data-action="select-flavor"
            data-id="${product.id}"
            data-flavor="${flavor}"
            aria-pressed="${selection.selectedFlavor === flavor}">
            ${flavor}
          </button>
        `).join("")}
      </div>
    </div>
  `
  : "";

    const hasSelectedPrice =
      product.prices.length <= 1 || selection.selectedPrice !== null;

    const hasSelectedFlavor =
      product.flavors.length === 0 || selection.selectedFlavor !== null;

    return `
      <article class="product-card" data-product="${product.id}">
        <div class="product-card-top">
          <h4>${product.name}</h4>
          <span class="product-number">${String(index + 1).padStart(2, "0")}</span>
        </div>

        ${pricesHTML}
        ${flavorsHTML}

        <div class="product-controls">
          <div class="quantity-control">
            <button
              type="button"
              data-action="decrease"
              data-id="${product.id}"
              aria-label="تقليل الكمية">−</button>

            <span>${selection.quantity}</span>

            <button
              type="button"
              data-action="increase"
              data-id="${product.id}"
              aria-label="زيادة الكمية">+</button>
          </div>

          <button
            type="button"
            class="add-to-cart"
            data-action="add"
            data-id="${product.id}"
            ${!hasSelectedPrice || !hasSelectedFlavor ? "disabled" : ""}>
            أضف للسلة +
          </button>
        </div>
      </article>
    `;
  }).join("");

  const noProducts = products.length === 0;
  emptyState.hidden = !noProducts;
  productsGrid.hidden = noProducts;
}

// اختيار قسم
categoryTabs.addEventListener("click", event => {
  const button = event.target.closest("[data-category]");
  if (!button) return;

  activeCategory = button.dataset.category;
  searchTerm = "";
  menuSearch.value = "";

  renderCategories();
  renderProducts();
});

// البحث
menuSearch.addEventListener("input", () => {
  searchTerm = menuSearch.value.trim().toLowerCase();

  if (searchTerm) {
    categoryTabs.querySelectorAll(".category-tab").forEach(button => {
      button.classList.remove("active");
    });
  } else {
    renderCategories();
  }

  renderProducts();
});

// ===================================
// PRODUCT CARD ACTIONS
// ===================================

productsGrid.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;

  const productId = button.dataset.id;
  const action = button.dataset.action;

  if (!productSelections[productId]) {
    productSelections[productId] = {
      quantity: 1,
      selectedPrice: null,
      selectedFlavor: null
    };
  }

  const selection = productSelections[productId];

  if (action === "increase") {
    selection.quantity++;
    renderProducts();
  }

  if (action === "decrease") {
    selection.quantity = Math.max(1, selection.quantity - 1);
    renderProducts();
  }

  if (action === "select-price") {
    selection.selectedPrice = Number(button.dataset.priceIndex);
    renderProducts();
  }

  if (action === "add") {
    addProductToCart(productId);
  }
});

// اختيار النكهة
productsGrid.addEventListener("click", event => {
  const button = event.target.closest('[data-action="select-flavor"]');
  if (!button) return;

  const productId = button.dataset.id;
  const flavor = button.dataset.flavor;

  if (!productSelections[productId]) {
    productSelections[productId] = {
      quantity: 1,
      selectedPrice: null,
      selectedFlavor: null
    };
  }

  productSelections[productId].selectedFlavor = flavor;

  renderProducts();
});
// ===================================
// ADD PRODUCT TO CART
// ===================================

function addProductToCart(productId) {
  const product = getAllProducts().find(item => item.id === productId);
  if (!product) return;

  const selection = productSelections[productId] || {
    quantity: 1,
    selectedPrice: null,
    selectedFlavor: null
  };

  if (product.flavors.length && !selection.selectedFlavor) {
    showToast("اختار النكهة الأول.");
    return;
  }

  if (product.prices.length > 1 && selection.selectedPrice === null) {
    showToast("اختار السعر الأول أو الثاني.");
    return;
  }

  const priceIndex = product.prices.length === 1
    ? 0
    : selection.selectedPrice;

  const chosenPrice = product.prices.length === 0
    ? null
    : product.prices[priceIndex];

  const selectedProductName = selection.selectedFlavor
    ? `${product.name} - ${selection.selectedFlavor}`
    : product.name;

  const existingItem = cart.find(item =>
    item.productId === productId &&
    item.price === chosenPrice &&
    item.name === selectedProductName
  );

  if (existingItem) {
    existingItem.quantity += selection.quantity;
  } else {
    cart.push({
      productId,
      name: selectedProductName,
      categoryName: product.categoryName,
      flavor: selection.selectedFlavor,
      price: chosenPrice,
      quantity: selection.quantity
    });
  }

  selection.quantity = 1;

  renderProducts();
  renderCart();
  showToast("اتضاف للسلة بنجاح");
  openCartDrawer();
}

// ===================================
// CART
// ===================================

const cartDrawer = document.getElementById("cartDrawer");
const cartOverlay = document.getElementById("cartOverlay");
const cartItems = document.getElementById("cartItems");
const cartCount = document.getElementById("cartCount");
const cartHeaderCount = document.getElementById("cartHeaderCount");
const cartTotal = document.getElementById("cartTotal");
const checkoutBtn = document.getElementById("checkoutBtn");

function openCartDrawer() {
  cartDrawer.classList.add("open");
  cartOverlay.classList.add("show");
  document.body.classList.add("no-scroll");
}

function closeCartDrawer() {
  cartDrawer.classList.remove("open");
  cartOverlay.classList.remove("show");
  document.body.classList.remove("no-scroll");
}

document.getElementById("openCart").addEventListener("click", openCartDrawer);
document.getElementById("closeCart").addEventListener("click", closeCartDrawer);
cartOverlay.addEventListener("click", closeCartDrawer);

document.getElementById("continueShopping").addEventListener("click", () => {
  closeCartDrawer();
  document.getElementById("menu").scrollIntoView({ behavior: "smooth" });
});

function getCartQuantity() {
  return cart.reduce((total, item) => total + item.quantity, 0);
}

function getCartTotal() {
  return cart.reduce(
    (total, item) => total + (
      Number.isFinite(item.price) ? item.price * item.quantity : 0
    ),
    0
  );
}

function renderCart() {
  const quantity = getCartQuantity();
  const total = getCartTotal();

  cartCount.textContent = quantity;
  cartHeaderCount.textContent = `(${quantity})`;

  const hasUnpricedItems = cart.some(
    item => !Number.isFinite(item.price)
  );

  cartTotal.textContent = hasUnpricedItems
    ? `${total} جنيه + أصناف بسعر عند الطلب`
    : `${total} جنيه`;

  checkoutBtn.disabled = cart.length === 0;

  if (cart.length === 0) {
    cartItems.innerHTML = `
      <div class="cart-empty">
        <span>🛒</span>
        <h3>السلة لسه فاضية</h3>
        <p>اختار مشروبك المفضل وضيفه هنا.</p>
        <button class="continue-shopping" id="continueShopping">
          ابدأ الطلب
        </button>
      </div>
    `;

    document.getElementById("continueShopping").addEventListener("click", () => {
      closeCartDrawer();
      document.getElementById("menu").scrollIntoView({ behavior: "smooth" });
    });

    return;
  }

  cartItems.innerHTML = cart.map((item, index) => `
    <div class="cart-item">
      <div class="cart-item-info">
        <h4>${item.name}</h4>
        <p>${item.categoryName} · ${
          Number.isFinite(item.price)
            ? `${item.price} جنيه للقطعة`
            : "السعر يتحدد عند الطلب"
        }</p>

        <div class="cart-item-actions">
          <div class="cart-quantity">
            <button
              type="button"
              data-cart-action="decrease"
              data-index="${index}">−</button>

            <span>${item.quantity}</span>

            <button
              type="button"
              data-cart-action="increase"
              data-index="${index}">+</button>
          </div>

          <button
            type="button"
            class="remove-item"
            data-cart-action="remove"
            data-index="${index}">
            حذف الصنف
          </button>
        </div>
      </div>

      <div class="cart-item-price">
        ${
          Number.isFinite(item.price)
            ? `${item.price * item.quantity} جنيه`
            : "السعر عند الطلب"
        }
      </div>
    </div>
  `).join("");
}

cartItems.addEventListener("click", event => {
  const button = event.target.closest("[data-cart-action]");
  if (!button) return;

  const index = Number(button.dataset.index);
  const action = button.dataset.cartAction;

  if (!cart[index]) return;

  if (action === "increase") {
    cart[index].quantity++;
  }

  if (action === "decrease") {
    cart[index].quantity--;

    if (cart[index].quantity <= 0) {
      cart.splice(index, 1);
    }
  }

  if (action === "remove") {
    cart.splice(index, 1);
  }

  renderCart();
});

document.getElementById("clearCart").addEventListener("click", () => {
  if (cart.length === 0) return;

  const confirmed = confirm("هل أنت متأكد إنك عايز تفضي السلة؟");
  if (!confirmed) return;

  cart = [];
  renderCart();
  showToast("تم إفراغ السلة");
});

// ===================================
// CHECKOUT MODAL
// ===================================

const checkoutModal = document.getElementById("checkoutModal");
const checkoutModalOverlay = document.getElementById("checkoutModalOverlay");
const closeCheckoutModalButton = document.getElementById("closeCheckoutModal");
const deliveryOption = document.getElementById("deliveryOption");
const inPlaceOption = document.getElementById("inPlaceOption");
const deliveryAreaField = document.getElementById("deliveryAreaField");
const tableNumberField = document.getElementById("tableNumberField");
let selectedFulfillment = "";

function openCheckoutModal() {
  if (cart.length === 0) return;

  closeCartDrawer();

  checkoutModalOverlay.classList.add("show");
  checkoutModal.classList.add("show");
  document.body.classList.add("no-scroll");

  checkoutModal.setAttribute("aria-hidden", "false");
}

function closeCheckoutModal() {
  checkoutModal.classList.remove("show");
  checkoutModalOverlay.classList.remove("show");
  checkoutModal.setAttribute("aria-hidden", "true");

  document.body.classList.remove("no-scroll");
}

function selectFulfillment(method) {
  selectedFulfillment = method;

  const isDelivery = method === "delivery";
  const isInPlace = method === "in-place";

  deliveryOption.classList.toggle("selected", isDelivery);
  inPlaceOption.classList.toggle("selected", isInPlace);

  deliveryOption.setAttribute("aria-pressed", String(isDelivery));
  inPlaceOption.setAttribute("aria-pressed", String(isInPlace));

  deliveryAreaField.hidden = !isDelivery;
  tableNumberField.hidden = !isInPlace;
}

// ===================================
// CHECKOUT BUTTON EVENTS
// ===================================

checkoutBtn.addEventListener("click", () => {
  if (cart.length === 0) {
    showToast("السلة فارغة.");
    return;
  }

  openCheckoutModal();
});

deliveryOption.addEventListener("click", () => {
  selectFulfillment("delivery");
});

inPlaceOption.addEventListener("click", () => {
  selectFulfillment("in-place");
});

closeCheckoutModalButton.addEventListener("click", closeCheckoutModal);

checkoutModalOverlay.addEventListener("click", closeCheckoutModal);

// ===================================
// ORDER MESSAGE
// ===================================

const confirmOrderFinal = document.getElementById("confirmOrderFinal");

function generateOrderMessage() {
  const customerName = document.getElementById("customerName").value.trim();
  const customerPhone = document.getElementById("customerPhone").value.trim();
  const deliveryArea = document.getElementById("deliveryArea").value.trim();
  const tableNumber = document.getElementById("tableNumber").value.trim();

  if (!customerName) {
    showToast("من فضلك اكتب اسم العميل.");
    return null;
  }

  if (!customerPhone) {
    showToast("من فضلك اكتب رقم التليفون.");
    return null;
  }

  if (!selectedFulfillment) {
    showToast("اختار طريقة الاستلام الأول.");
    return null;
  }

  if (selectedFulfillment === "delivery" && !deliveryArea) {
    showToast("من فضلك اكتب عنوان التوصيل.");
    return null;
  }

  if (selectedFulfillment === "in-place" && !tableNumber) {
    showToast("من فضلك اكتب رقم الترابيزة.");
    return null;
  }

  if (selectedFulfillment === "in-place" && !/^[0-9]+$/.test(tableNumber)) {
    showToast("رقم الترابيزة لازم يكون أرقام فقط.");
    return null;
  }

  if (cart.length === 0) {
    showToast("السلة فارغة.");
    return null;
  }

  let message = `☕ SÜKARA - NEW ORDER

👤 Customer Name: ${customerName}
📞 Phone Number: ${customerPhone}

`;

  if (selectedFulfillment === "delivery") {
    message += `🚚 Order Type: Delivery
📍 Delivery Address: ${deliveryArea}

`;
  } else {
    message += `🏠 Order Type: In Place
🪑 Table Number: ${tableNumber}

`;
  }

  message += `🛒 ORDER DETAILS

`;

  cart.forEach((item, index) => {
    message += `${index + 1}. ${item.name}
   Category: ${item.categoryName}
   Quantity: ${item.quantity}
`;

    if (Number.isFinite(item.price)) {
      message += `   Unit Price: ${item.price} EGP
   Subtotal: ${item.price * item.quantity} EGP

`;
    } else {
      message += `   Price: To be confirmed

`;
    }
  });

  const total = getCartTotal();
  const hasUnpricedItems = cart.some(
    item => !Number.isFinite(item.price)
  );

  message += `💰 TOTAL: ${total} EGP`;

  if (hasUnpricedItems) {
    message += ` + Items with prices to be confirmed`;
  }

  message += `

Thank you for choosing SÜKARA ❤️`;

  return message;
}

// ===================================
// SAVE ORDER TO SUPABASE
// ===================================


async function saveOrderToSupabase() {
  const status = await refreshCafeStatus();

  if (!status.isOpen) {
    throw new Error("الكافيه مغلق حاليًا ولا يمكن استقبال الطلبات.");
  }

  if (!status.ordersEnabled) {
    throw new Error("الطلبات متوقفة مؤقتًا بسبب ضغط الطلبات.");
  }

  const customerName = document.getElementById("customerName").value.trim();
  const customerPhone = document.getElementById("customerPhone").value.trim();
  const deliveryArea = document.getElementById("deliveryArea").value.trim();
  const tableNumber = document.getElementById("tableNumber").value.trim();

  const orderData = {
    customer_name: customerName,
    customer_phone: customerPhone,
    fulfillment_type:
      selectedFulfillment === "delivery" ? "delivery" : "in_place",
    delivery_area:
      selectedFulfillment === "delivery" ? deliveryArea : null,
    table_number:
      selectedFulfillment === "in-place" ? tableNumber : null,
    items: cart.map(item => ({
      product_id: item.productId,
      name: item.name,
      category: item.categoryName,
      flavor: item.flavor || null,
      unit_price: item.price,
      quantity: item.quantity,
      subtotal: Number.isFinite(item.price)
        ? item.price * item.quantity
        : null
    })),
    total: getCartTotal()
  };

  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/rpc/create_customer_order`,
    {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        p_order: orderData
      })
    }
  );

  if (!response.ok) {
    const errorDetails = await response.text();
    console.error("Supabase Order Error:", errorDetails);
    throw new Error("تعذر تسجيل الأوردر في قاعدة البيانات.");
  }

  const orderId = await response.json();

  if (!orderId) {
    throw new Error("لم يتم استلام رقم الطلب.");
  }

  return { id: orderId };
}

// ===================================
// CUSTOMER INVOICE
// ===================================

function ensureInvoiceStyles() {
  if (document.getElementById("sukaraInvoiceStyles")) return;

  const style = document.createElement("style");
  style.id = "sukaraInvoiceStyles";
  style.textContent = `
    #sukaraInvoiceOverlay {
      position: fixed; inset: 0; z-index: 99999;
      display: none; align-items: center; justify-content: center;
      padding: 18px; background: rgba(15, 12, 10, .58);
      backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
    }
    #sukaraInvoiceOverlay.show { display: flex; }
    #sukaraInvoiceCard {
      width: min(100%, 520px); max-height: 90vh; overflow: auto;
      background: #fffdf9; color: #30251f; border-radius: 20px;
      padding: 25px; box-shadow: 0 24px 80px rgba(0,0,0,.28);
      font-family: inherit; direction: rtl;
    }
    #sukaraInvoiceCard * { box-sizing: border-box; }
    .sk-invoice-head { text-align:center; padding-bottom:16px; border-bottom:1px dashed #c9b8a9; }
    .sk-invoice-head h2 { margin:0 0 5px; font-size:27px; letter-spacing:2px; }
    .sk-invoice-head p { margin:0; color:#806b5d; font-size:13px; }
    .sk-invoice-meta { display:flex; justify-content:space-between; gap:12px; flex-wrap:wrap; margin:16px 0; font-size:13px; }
    .sk-invoice-customer { background:#f5eee7; border-radius:12px; padding:12px 14px; line-height:1.9; font-size:14px; }
    .sk-invoice-table { width:100%; border-collapse:collapse; margin:17px 0; font-size:13px; }
    .sk-invoice-table th,.sk-invoice-table td { padding:10px 5px; border-bottom:1px solid #eee4dc; text-align:right; }
    .sk-invoice-table th { color:#806b5d; font-weight:600; }
    .sk-invoice-total { display:flex; justify-content:space-between; font-weight:800; font-size:18px; padding:14px 0; border-top:2px solid #30251f; }
    .sk-invoice-thanks { text-align:center; color:#806b5d; font-size:13px; margin:8px 0 18px; }
    .sk-invoice-actions { display:flex; gap:10px; }
    .sk-invoice-actions button { flex:1; border:0; border-radius:10px; padding:12px; cursor:pointer; font:inherit; font-weight:700; }
    #skInvoicePrint { background:#30251f; color:white; }
    #skInvoiceClose { background:#eadfd5; color:#30251f; }
    @media print {
      body * { visibility:hidden !important; }
      #sukaraInvoiceOverlay, #sukaraInvoiceOverlay * { visibility:visible !important; }
      #sukaraInvoiceOverlay { display:block !important; position:absolute; inset:0; padding:0; background:white; }
      #sukaraInvoiceCard { width:100%; max-height:none; overflow:visible; box-shadow:none; border-radius:0; }
      .sk-invoice-actions { display:none !important; }
    }
  `;

  document.head.appendChild(style);
}

function escapeInvoiceText(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function showCustomerInvoice(orderItems, orderTotal, orderReference) {
  ensureInvoiceStyles();

  let overlay = document.getElementById("sukaraInvoiceOverlay");

  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "sukaraInvoiceOverlay";

    overlay.innerHTML = `
      <section id="sukaraInvoiceCard" role="dialog" aria-modal="true" aria-label="Order invoice">
        <div class="sk-invoice-head">
          <h2>سُكَــــره</h2>
          <p>ORDER RECEIPT · إيصال الطلب</p>
        </div>

        <div class="sk-invoice-meta">
          <span>رقم الطلب: <strong id="skInvoiceNumber"></strong></span>
          <span id="skInvoiceDate"></span>
        </div>

        <div class="sk-invoice-customer" id="skInvoiceCustomer"></div>

        <table class="sk-invoice-table">
          <thead>
            <tr><th>الصنف</th><th>الكمية</th><th>الإجمالي</th></tr>
          </thead>
          <tbody id="skInvoiceItems"></tbody>
        </table>

        <div class="sk-invoice-total">
          <span>الإجمالي</span>
          <span id="skInvoiceTotal"></span>
        </div>

        <p class="sk-invoice-thanks">شكرًا لاختيارك سُكَــــره ❤️</p>

        <div class="sk-invoice-actions">
          <button type="button" id="skInvoicePrint">طباعة / حفظ PDF</button>
          <button type="button" id="skInvoiceClose">إغلاق</button>
        </div>
      </section>
    `;

    document.body.appendChild(overlay);

    overlay.addEventListener("click", event => {
      if (
        event.target === overlay ||
        event.target.id === "skInvoiceClose"
      ) {
        overlay.classList.remove("show");
        document.body.classList.remove("no-scroll");
      }
    });

    overlay.querySelector("#skInvoicePrint").addEventListener("click", () => {
      window.print();
    });
  }

  const customerName = document.getElementById("customerName").value.trim();
  const customerPhone = document.getElementById("customerPhone").value.trim();
  const deliveryArea = document.getElementById("deliveryArea").value.trim();

  const fulfillmentText =
    selectedFulfillment === "delivery" ? "Delivery" : "In Place";

  const dateText = new Date().toLocaleString("ar-EG", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });

  overlay.querySelector("#skInvoiceNumber").textContent = orderReference;
  overlay.querySelector("#skInvoiceDate").textContent = dateText;

  overlay.querySelector("#skInvoiceCustomer").innerHTML =
    `<div><strong>الاسم:</strong> ${escapeInvoiceText(customerName)}</div>
     <div><strong>رقم الهاتف:</strong> ${escapeInvoiceText(customerPhone)}</div>
     <div><strong>نوع الطلب:</strong> ${fulfillmentText}</div>
          ${
       selectedFulfillment === "delivery"
         ? `<div><strong>العنوان:</strong> ${escapeInvoiceText(deliveryArea)}</div>`
         : `<div><strong>رقم الترابيزة:</strong> ${escapeInvoiceText(tableNumber)}</div>`
     }`;

  overlay.querySelector("#skInvoiceItems").innerHTML = orderItems.map(item => `
    <tr>
      <td>${escapeInvoiceText(item.name)}</td>
      <td>${item.quantity}</td>
      <td>${(item.price * item.quantity).toLocaleString("ar-EG")} ج.م</td>
    </tr>
  `).join("");

  overlay.querySelector("#skInvoiceTotal").textContent =
    `${Number(orderTotal).toLocaleString("ar-EG")} ج.م`;

  overlay.classList.add("show");
  document.body.classList.add("no-scroll");
}

// ===================================
// FINAL ORDER CONFIRMATION
// ===================================

let isSubmittingOrder = false;

confirmOrderFinal.addEventListener("click", async () => {
  if (isSubmittingOrder) return;

  if (cart.some(item =>
    !Number.isFinite(item.price) || item.price < 0
  )) {
    showToast("فيه صنف سعره غير محدد. حدّد السعر قبل تأكيد الطلب.");
    return;
  }

  const message = generateOrderMessage();
  if (!message) return;

  const invoiceItems = cart.map(item => ({ ...item }));
  const invoiceTotal = getCartTotal();

  isSubmittingOrder = true;
  confirmOrderFinal.disabled = true;

  const originalText = confirmOrderFinal.textContent;
  confirmOrderFinal.textContent = "جاري تسجيل الأوردر...";

  try {
    const savedOrder = await saveOrderToSupabase();
    const orderReference = `SK-${savedOrder.id}`;

    closeCheckoutModal();
    showCustomerInvoice(invoiceItems, invoiceTotal, orderReference);

    cart = [];
    renderCart();

    showToast("تم تسجيل الأوردر بنجاح!");

  } catch (error) {
    console.error("Order submission failed:", error);
    showToast("حصلت مشكلة في تسجيل الأوردر. حاول مرة تانية.");

  } finally {
    isSubmittingOrder = false;
    confirmOrderFinal.disabled = false;
    confirmOrderFinal.textContent = originalText;
  }
});

// ===================================
// TOAST MESSAGE
// ===================================

let toastTimer;

function showToast(message) {
  const toast = document.getElementById("toastMessage");

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2300);
}

// ===================================
// MOBILE MENU
// ===================================

document.getElementById("menuToggle").addEventListener("click", () => {
  document.getElementById("mainNav").classList.toggle("open");
});

document.querySelectorAll(".main-nav a").forEach(link => {
  link.addEventListener("click", () => {
    document.getElementById("mainNav").classList.remove("open");
  });
});

// ===================================
// DARK MODE
// ===================================

document.getElementById("themeToggle").addEventListener("click", () => {
  document.body.classList.toggle("dark");

  document.getElementById("themeToggle").textContent =
    document.body.classList.contains("dark") ? "☀" : "☾";
});

// ===================================
// BACK TO TOP
// ===================================

const backTop = document.getElementById("backTop");

window.addEventListener("scroll", () => {
  backTop.classList.toggle("visible", window.scrollY > 450);
});

backTop.addEventListener("click", () => {
  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
});
// ===================================
// SUKARA CAFE STATUS
// ===================================

let cafeStatus = {
    isOpen: true,
    ordersEnabled: true
};

function createCafeStatusOverlay() {
    if (document.getElementById("sukaraCafeStatusOverlay")) return;

    const overlay = document.createElement("div");
    overlay.id = "sukaraCafeStatusOverlay";

    overlay.style.cssText = `
        position:fixed;
        inset:0;
        z-index:999999;
        display:none;
        align-items:center;
        justify-content:center;
        background:#f8f7f2;
        padding:20px;
        text-align:center;
        direction:rtl;
        font-family:Cairo,sans-serif;
    `;

    overlay.innerHTML = `
        <div style="
            max-width:450px;
            padding:35px 25px;
            background:white;
            border-radius:22px;
            box-shadow:0 10px 40px rgba(0,0,0,.08);
        ">
            <img src="images/logo.png.jpg"
                 style="width:90px;height:90px;object-fit:contain"
                 onerror="this.style.display='none'">

            <h2 style="color:#477966;margin:15px 0">
                سُــكَــــره
            </h2>

            <h1 id="skCafeStatusTitle"></h1>

            <p id="skCafeStatusMessage"
               style="color:#78847c;line-height:2">
            </p>

            <button id="skCafeStatusRefresh"
                style="
                    background:#477966;
                    color:white;
                    border:0;
                    padding:12px 25px;
                    border-radius:10px;
                    cursor:pointer;
                    font-family:inherit;
                ">
                تحديث الصفحة
            </button>
        </div>
    `;

    document.body.appendChild(overlay);

    document.getElementById("skCafeStatusRefresh")
        .addEventListener("click", () => {
            window.location.reload();
        });
}

function renderCafeStatus() {
    createCafeStatusOverlay();

    const overlay = document.getElementById("sukaraCafeStatusOverlay");
    const title = document.getElementById("skCafeStatusTitle");
    const message = document.getElementById("skCafeStatusMessage");

    if (!cafeStatus.isOpen) {
        title.textContent = "نعتذر، الكافيه مغلق حاليًا";
        message.textContent =
            "بنستناكم قريب ونكون سعداء بزيارتكم مرة تانية.";
    } else if (!cafeStatus.ordersEnabled) {
        title.textContent = "الطلبات متوقفة مؤقتًا";
        message.textContent =
            "بسبب ضغط الطلبات، استقبال الأوردرات متوقف مؤقتًا. حاول مرة تانية بعد قليل.";
    }

    const unavailable = !cafeStatus.isOpen || !cafeStatus.ordersEnabled;

    overlay.style.display = unavailable ? "flex" : "none";
    document.body.style.overflow = unavailable ? "hidden" : "";
}

async function refreshCafeStatus() {
    try {
        const response = await fetch(
            `${SUPABASE_URL}/rest/v1/cafe_settings?select=is_open,orders_enabled&id=eq.1`,
            {
                cache: "no-store",
                headers: {
                    apikey: SUPABASE_KEY,
                    Authorization: `Bearer ${SUPABASE_KEY}`
                }
            }
        );

        if (!response.ok) {
            throw new Error("Failed to load cafe settings");
        }

        const data = await response.json();

        if (!data.length) {
            throw new Error("Cafe settings not found");
        }

        cafeStatus.isOpen = data[0].is_open;
        cafeStatus.ordersEnabled = data[0].orders_enabled;

        renderCafeStatus();

    } catch (error) {
        console.error("Cafe Status Error:", error);
    }
    return {
    isOpen: cafeStatus.isOpen,
    ordersEnabled: cafeStatus.ordersEnabled
};
}

createCafeStatusOverlay();
refreshCafeStatus();

setInterval(() => {
    if (!document.hidden) {
        refreshCafeStatus();
    }
}, 30000);

document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
        refreshCafeStatus();
    }
});
// ===================================
// INITIALIZE WEBSITE
// ===================================

renderCart();
loadMenuFromSupabase();

// ===================================
// SUKARA - CUSTOMER ORDER TRACKING
// ===================================

(() => {
  const overlay = document.getElementById("trackOrderOverlay");
  const modal = document.getElementById("trackOrderModal");
  const openBtn = document.getElementById("openTrackOrder");
  const closeBtn = document.getElementById("closeTrackOrder");
  const searchBtn = document.getElementById("searchCustomerOrders");
  const nameInput = document.getElementById("trackCustomerName");
  const phoneInput = document.getElementById("trackCustomerPhone");
  const results = document.getElementById("trackOrderResults");

  if (!overlay || !modal || !openBtn || !closeBtn ||
      !searchBtn || !nameInput || !phoneInput || !results) {
    console.warn("Customer tracking elements were not found.");
    return;
  }

  const LOOKUP_URL =
    `${SUPABASE_URL}/functions/v1/customer-order-lookup`;

  // فتح نافذة المتابعة
  function openTrackingModal() {
    overlay.classList.add("is-open");
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("tracking-modal-open");
    nameInput.focus();
  }

  // إغلاق نافذة المتابعة
  function closeTrackingModal() {
    overlay.classList.remove("is-open");
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("tracking-modal-open");
  }

  openBtn.addEventListener("click", openTrackingModal);
  closeBtn.addEventListener("click", closeTrackingModal);
  overlay.addEventListener("click", closeTrackingModal);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && modal.classList.contains("is-open")) {
      closeTrackingModal();
    }
  });

  // إنشاء عنصر نصي آمن
  function createTextElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    element.textContent = text ?? "";
    return element;
  }

  // عرض حالة الطلب
  function getStatusInfo(status) {
    const statuses = {
      new: {
        label: "جديد",
        step: 1
      },
      preparing: {
        label: "قيد التحضير",
        step: 2
      },
      completed: {
        label: "مكتمل",
        step: 3
      },
      cancelled: {
        label: "ملغي",
        step: 0
      }
    };

    return statuses[status] || {
      label: "غير معروف",
      step: 0
    };
  }

  // شريط تقدم الطلب
  function createProgress(status) {
    const info = getStatusInfo(status);
    const wrapper = document.createElement("div");
    wrapper.className = "tracking-progress";

    if (status === "cancelled") {
      wrapper.appendChild(
        createTextElement("div", "tracking-cancelled", "تم إلغاء الطلب")
      );
      return wrapper;
    }

    const bar = document.createElement("div");
    bar.className = "tracking-progress-bar";

    const fill = document.createElement("div");
    fill.className = "tracking-progress-fill";
    fill.style.width = `${(info.step / 3) * 100}%`;

    bar.appendChild(fill);
    wrapper.appendChild(bar);

    const steps = document.createElement("div");
    steps.className = "tracking-steps";

    const labels = ["جديد", "قيد التحضير", "مكتمل"];

    labels.forEach((label, index) => {
      const step = document.createElement("span");
      step.textContent = label;

      if (index + 1 <= info.step) {
        step.classList.add("active");
      }

      steps.appendChild(step);
    });

    wrapper.appendChild(steps);
    return wrapper;
  }

  // عرض الأصناف
  function createItemsList(items) {
    const list = document.createElement("div");
    list.className = "tracking-items";

    let parsedItems = items;

    if (typeof parsedItems === "string") {
      try {
        parsedItems = JSON.parse(parsedItems);
      } catch {
        parsedItems = [];
      }
    }

    if (!Array.isArray(parsedItems)) {
      parsedItems = [];
    }

    parsedItems.forEach((item) => {
      const row = document.createElement("div");
      row.className = "tracking-item";

      const name =
        item.name ||
        item.title ||
        item.product_name ||
        item.productName ||
        "صنف";

      const quantity =
        item.quantity ??
        item.qty ??
        item.count ??
        1;

      row.appendChild(
        createTextElement("span", "tracking-item-name", name)
      );

      row.appendChild(
        createTextElement("span", "tracking-item-quantity", `× ${quantity}`)
      );

      list.appendChild(row);
    });

    if (!parsedItems.length) {
      list.appendChild(
        createTextElement("p", "tracking-empty-items", "تفاصيل الأصناف غير متاحة")
      );
    }

    return list;
  }

  // عرض الطلب الواحد
  function createOrderCard(order) {
    const card = document.createElement("article");
    card.className = "tracking-order-card";

    const heading = document.createElement("div");
    heading.className = "tracking-order-heading";

    const shortId = order.order_id
      ? String(order.order_id).slice(0, 8).toUpperCase()
      : "------";

    heading.appendChild(
      createTextElement("strong", "tracking-order-number", `طلب #${shortId}`)
    );

    const info = getStatusInfo(order.status);

    heading.appendChild(
      createTextElement("span", "tracking-status", info.label)
    );

    card.appendChild(heading);

    if (order.created_at) {
      const date = new Date(order.created_at);

      if (!Number.isNaN(date.getTime())) {
        card.appendChild(
          createTextElement(
            "p",
            "tracking-date",
            date.toLocaleString("ar-EG")
          )
        );
      }
    }

    card.appendChild(createProgress(order.status));

    card.appendChild(
      createTextElement("h4", "tracking-items-title", "الأصناف")
    );

    card.appendChild(createItemsList(order.items));

    const fulfillment =
      order.fulfillment_type === "delivery"
        ? "توصيل"
        : order.fulfillment_type === "in_place"
          ? "داخل الكافيه"
          : "";

    if (fulfillment) {
      card.appendChild(
        createTextElement("p", "tracking-fulfillment", fulfillment)
      );
    }

    card.appendChild(
      createTextElement(
        "div",
        "tracking-total",
        `الإجمالي: ${Number(order.total || 0).toLocaleString("ar-EG")} جنيه`
      )
    );

    return card;
  }

  // البحث عن الطلبات
  searchBtn.addEventListener("click", async () => {
    const name = nameInput.value.trim();
    const phone = phoneInput.value.trim();

    results.replaceChildren();

    if (name.length < 2) {
      results.appendChild(
        createTextElement("p", "tracking-message error", "اكتب اسمك بشكل صحيح.")
      );
      nameInput.focus();
      return;
    }

    if (phone.length < 7 || phone.length > 20) {
      results.appendChild(
        createTextElement("p", "tracking-message error", "اكتب رقم تليفون صحيح.")
      );
      phoneInput.focus();
      return;
    }

    searchBtn.disabled = true;
    searchBtn.textContent = "جاري البحث...";

    try {
      const response = await fetch(LOOKUP_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": SUPABASE_KEY
        },
        body: JSON.stringify({ name, phone })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "تعذر البحث عن الطلبات.");
      }

      if (!data.orders || data.orders.length === 0) {
        results.appendChild(
          createTextElement(
            "p",
            "tracking-message",
            "ملقيناش طلبات مسجلة بالاسم ورقم التليفون دول."
          )
        );
        return;
      }

      results.appendChild(
        createTextElement(
          "h3",
          "tracking-results-title",
          `طلباتك (${data.orders.length})`
        )
      );

      data.orders.forEach((order) => {
        results.appendChild(createOrderCard(order));
      });

    } catch (error) {
      results.appendChild(
        createTextElement(
          "p",
          "tracking-message error",
          error.message || "حصلت مشكلة أثناء البحث. حاول تاني."
        )
      );
    } finally {
      searchBtn.disabled = false;
      searchBtn.textContent = "ابحث عن طلباتي";
    }
  });

})();
