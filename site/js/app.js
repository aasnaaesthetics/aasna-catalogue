const formatPrice = (price, currency = "INR") => {
  if (price == null || price === "") return "Price on enquire";
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(price);
  } catch {
    return `${currency} ${price}`;
  }
};

const enquireUrl = (config, productName = "") => {
  if (config.whatsapp) {
    const phone = String(config.whatsapp).replace(/\D/g, "");
    const text = encodeURIComponent(
      productName
        ? `Hi Aasna, I'd like to enquire about: ${productName}`
        : "Hi Aasna, I'd like to enquire about your collection."
    );
    return `https://wa.me/${phone}?text=${text}`;
  }
  return config.instagramUrl || "https://www.instagram.com/aasna_aesthetics/";
};

const photoSrc = (src) => (src ? `${src}?v=fit23` : "");

async function loadData() {
  const [configRes, productsRes] = await Promise.all([
    fetch("data/config.json?v=footer1"),
    fetch("data/products.json?v=price1"),
  ]);
  if (!configRes.ok || !productsRes.ok) {
    throw new Error("Could not load catalogue data");
  }
  const config = await configRes.json();
  const products = await productsRes.json();
  return { config, products };
}

function productTile(product, config) {
  const img = product.images?.[0] || "";
  const badges = [
    product.featured && product.status !== "sold_out" ? `<span class="badge badge-new">New</span>` : "",
    product.status === "sold_out" ? `<span class="badge">Sold out</span>` : "",
  ].join("");
  const price =
    product.price == null || product.price === ""
      ? ""
      : `<div class="product-price">${formatPrice(product.price, config.currency)}</div>`;
  const media = img
    ? `<img src="${photoSrc(img)}" alt="${product.name}" loading="lazy" />`
    : `<span class="product-pending">Photo coming</span>`;
  return `
    <a class="product-tile reveal" href="product.html?id=${encodeURIComponent(product.id)}">
      <div class="product-media">
        ${badges}
        ${media}
      </div>
      <div class="product-meta">
        <h3>${product.name}</h3>
        ${document.body.dataset.page === "home" ? "" : `<p>${product.short || ""}</p>`}
        ${price}
      </div>
    </a>
  `;
}

const LINES = [
  {
    id: "ethnic",
    title: "Ethnic wear",
    blurb: "Lehenga sets for festive days and celebrations.",
  },
  {
    id: "signature",
    title: "Signature wear",
    blurb: "Dresses composed with extra care.",
  },
  {
    id: "everyday",
    title: "Everyday Aasna",
    blurb: "Tops and dresses for ordinary days.",
  },
];

function piecesInLine(products, lineId) {
  return products.filter((p) => p.line === lineId);
}

function renderCollectionLines(root, products, config) {
  if (!root) return;
  const lines = LINES.filter((line) => piecesInLine(products, line.id).length);
  root.innerHTML = lines
    .map(
      (line) => `
      <section class="section catalogue-chapter">
        <div class="chapter-head">
          <div>
            <h2>${line.title}</h2>
            <p>${line.blurb}</p>
          </div>
          <a href="shop.html?line=${line.id}">View</a>
        </div>
        <div class="product-grid" data-line-grid="${line.id}"></div>
      </section>`
    )
    .join("");
  lines.forEach((line) => {
    renderProductGrid(
      root.querySelector(`[data-line-grid="${line.id}"]`),
      piecesInLine(products, line.id),
      config
    );
  });
}

function renderProductGrid(el, products, config) {
  if (!el) return;
  if (!products.length) {
    el.innerHTML = `<p class="empty-state">No pieces in this category yet.</p>`;
    return;
  }
  el.innerHTML = products.map((p) => productTile(p, config)).join("");
  observeReveals(el);
}

function observeReveals(root = document) {
  const items = root.querySelectorAll(".reveal:not(.is-in)");
  if (!items.length) return;
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  items.forEach((el) => io.observe(el));
}

function wireNav() {
  const toggle = document.querySelector(".menu-toggle");
  const links = document.querySelector(".nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", () => {
      const open = links.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
  }

  const searchToggle = document.querySelector("[data-nav-search]");
  const search = document.getElementById("nav-search");
  if (searchToggle && search) {
    searchToggle.addEventListener("click", () => {
      const open = search.hasAttribute("hidden");
      search.toggleAttribute("hidden", !open);
      searchToggle.setAttribute("aria-expanded", String(open));
      if (open) search.querySelector("input")?.focus();
    });
  }
}

function setEnquireLinks(config, productName = "") {
  document.querySelectorAll("[data-enquire]").forEach((el) => {
    const keepInstagram = /instagram/i.test(el.dataset.enquireLabel || "");
    el.href = keepInstagram ? config.instagramUrl || el.href : enquireUrl(config, productName);
    el.target = "_blank";
    el.rel = "noopener noreferrer";
    if (keepInstagram) {
      el.textContent = el.dataset.enquireLabel;
    } else if (config.whatsapp) {
      el.textContent = el.dataset.enquireLabel || "Enquire on WhatsApp";
    } else {
      el.textContent = el.dataset.enquireLabel || config.enquireLabel || "Enquire on Instagram";
    }
  });
  document.querySelectorAll("[data-instagram]").forEach((el) => {
    el.href = config.instagramUrl;
  });
  document.querySelectorAll("[data-phone]").forEach((el) => {
    if (config.phoneTel) el.href = `tel:${config.phoneTel}`;
  });
  document.querySelectorAll("[data-whatsapp]").forEach((el) => {
    el.target = "_blank";
    el.rel = "noopener noreferrer";
    if (!config.whatsapp) return;
    const phone = String(config.whatsapp).replace(/\D/g, "");
    const text = encodeURIComponent("Hi Aasna, I'd like to enquire about your collection.");
    el.href = `https://wa.me/${phone}?text=${text}`;
  });
}

function initHome({ config, products }) {
  renderProductGrid(document.getElementById("all-grid"), products, config);
  setEnquireLinks(config);
}

function initShop({ config, products }) {
  const grid = document.getElementById("shop-grid");
  const buttons = document.querySelectorAll("[data-filter]");
  const apply = (category) => {
    const filtered =
      category === "all" ? products : products.filter((p) => p.line === category);
    renderProductGrid(grid, filtered, config);
    buttons.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.filter === category);
    });
  };
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => apply(btn.dataset.filter));
  });
  const requested = new URLSearchParams(window.location.search).get("line");
  const start = LINES.some((line) => line.id === requested) ? requested : "all";
  apply(start);
  setEnquireLinks(config);
}

const BAG_KEY = "aasna-bag";
const WISH_KEY = "aasna-wishlist";

function readList(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[char]));
}

function writeList(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
  refreshStoreCounts();
}

let catalogue = [];
let siteConfig = {};
let storeKind = "bag";

function refreshStoreCounts() {
  const bagCount = readList(BAG_KEY).reduce((sum, item) => sum + (item.qty || 1), 0);
  const wishCount = readList(WISH_KEY).length;
  document.querySelectorAll("[data-count]").forEach((el) => {
    const count = el.dataset.count === "bag" ? bagCount : wishCount;
    el.hidden = count < 1;
    el.textContent = String(count);
  });
  document.querySelector("[data-open='wish']")?.classList.toggle("is-saved", wishCount > 0);
}

function mountStoreChrome() {
  const heart = document.querySelector('.nav-icon[aria-label="Wishlist"]');
  if (heart && !heart.dataset.open) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "nav-icon";
    button.dataset.open = "wish";
    button.setAttribute("aria-label", "Wishlist");
    button.innerHTML = `${heart.innerHTML}<span class="nav-count" data-count="wish" hidden></span>`;
    heart.replaceWith(button);
  }

  if (!document.querySelector("[data-open='bag']")) {
    const whatsapp = document.querySelector("[data-whatsapp]");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "nav-icon";
    button.dataset.open = "bag";
    button.setAttribute("aria-label", "Cart");
    button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 8.2h10.8l-.7 11H7.3l-.7-11Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"></path><path d="M9 8.2V6.8a3 3 0 0 1 6 0v1.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"></path></svg><span class="nav-count" data-count="bag" hidden></span>`;
    if (whatsapp) whatsapp.before(button);
  }

  if (!document.getElementById("store")) {
    const drawer = document.createElement("div");
    drawer.id = "store";
    drawer.className = "bag";
    drawer.hidden = true;
    drawer.innerHTML = `
      <button class="bag-backdrop" type="button" data-store-close aria-label="Close"></button>
      <aside class="bag-panel" role="dialog" aria-labelledby="store-title">
        <header>
          <h2 id="store-title">Cart</h2>
          <button type="button" data-store-close>Close</button>
        </header>
        <ul id="store-list"></ul>
        <p class="store-empty" id="store-empty" hidden></p>
        <a class="btn btn-solid" id="store-enquire" href="https://www.instagram.com/aasna_aesthetics/" target="_blank" rel="noopener noreferrer">Enquire on Instagram</a>
      </aside>
    `;
    document.body.appendChild(drawer);
    drawer.addEventListener("click", (event) => {
      if (event.target.closest("[data-store-close]")) {
        drawer.hidden = true;
        return;
      }
      const removeBag = event.target.closest("[data-remove-bag]");
      if (removeBag) {
        const bag = readList(BAG_KEY);
        bag.splice(Number(removeBag.dataset.removeBag), 1);
        writeList(BAG_KEY, bag);
        renderStore();
        return;
      }
      const removeWish = event.target.closest("[data-remove-wish]");
      if (removeWish) {
        const currentId = new URLSearchParams(window.location.search).get("id");
        const wishes = readList(WISH_KEY).filter((id) => id !== removeWish.dataset.removeWish);
        writeList(WISH_KEY, wishes);
        const wishButton = document.getElementById("add-wish");
        const saved = wishes.includes(currentId);
        wishButton?.classList.toggle("is-saved", saved);
        wishButton?.setAttribute("aria-pressed", saved ? "true" : "false");
        const label = wishButton?.querySelector("span");
        if (label) label.textContent = saved ? "In your wishlist" : "Add to wishlist";
        renderStore();
      }
    });
  }

  document.querySelectorAll("[data-open]").forEach((button) => {
    if (button.dataset.bound) return;
    button.dataset.bound = "true";
    button.addEventListener("click", () => openStore(button.dataset.open));
  });
  refreshStoreCounts();
}

function pieceById(id) {
  return catalogue.find((entry) => entry.id === id);
}

function renderStore() {
  const list = document.getElementById("store-list");
  const empty = document.getElementById("store-empty");
  const title = document.getElementById("store-title");
  const enquire = document.getElementById("store-enquire");
  if (!list || !title) return;

  const bag = storeKind === "bag";
  title.textContent = bag ? "Cart" : "Wishlist";
  const items = bag ? readList(BAG_KEY) : readList(WISH_KEY);
  if (empty) {
    empty.hidden = items.length > 0;
    empty.textContent = bag ? "Your cart is empty." : "Your wishlist is empty.";
  }
  if (enquire) enquire.hidden = items.length < 1;

  list.innerHTML = items
    .map((item, index) => {
      const id = bag ? item.id : item;
      const piece = pieceById(id);
      const name = piece ? piece.name : id;
      const img = piece?.images?.[0];
      const thumb = img
        ? `<img src="${escapeHtml(photoSrc(img))}" alt="" />`
        : `<span class="store-thumb">Photo</span>`;
      const meta = bag
        ? `${item.size ? `Size ${item.size}` : "Size on request"}${item.qty > 1 ? ` · ${item.qty}` : ""}`
        : piece?.kind || "";
      const remove = bag
        ? `<button type="button" class="store-remove" data-remove-bag="${index}">Remove</button>`
        : `<button type="button" class="store-remove" data-remove-wish="${escapeHtml(id)}">Remove</button>`;
      return `<li>${thumb}<div><a href="product.html?id=${encodeURIComponent(id)}"><strong>${escapeHtml(name)}</strong></a><span>${escapeHtml(meta)}</span></div>${remove}</li>`;
    })
    .join("");

  if (enquire) {
    const names = items
      .map((item) => {
        const id = bag ? item.id : item;
        const piece = pieceById(id);
        const name = piece ? piece.name : id;
        return bag && item.size ? `${name} (${item.size})` : name;
      })
      .join(", ");
    enquire.textContent = siteConfig.whatsapp ? "Enquire on WhatsApp" : "Enquire on Instagram";
    enquire.href = enquireUrl(siteConfig, names);
  }
}

function openStore(kind) {
  storeKind = kind === "wish" ? "wish" : "bag";
  renderStore();
  const drawer = document.getElementById("store");
  if (drawer) drawer.hidden = false;
}

function productSizes(product) {
  const row = (product.details || []).find(([label]) => /size/i.test(label));
  if (!row) return [];
  return String(row[1])
    .split(/[,&]/)
    .map((size) => size.trim())
    .filter(Boolean);
}

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.hidden = true;
  }, 2800);
}

function initProduct({ config, products }) {
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");
  const product = products.find((p) => p.id === id) || products[0];
  if (!product) return;

  document.title = `${product.name} | Aasna`;
  const main = document.getElementById("gallery-main");
  const thumbs = document.getElementById("gallery-thumbs");
  const title = document.getElementById("product-title");
  const lead = document.getElementById("product-lead");
  const desc = document.getElementById("product-desc");
  const fabric = document.getElementById("product-fabric");
  const category = document.getElementById("product-category");
  const sizeBoxes = document.getElementById("size-boxes");
  const sizeHint = document.getElementById("size-hint");
  const sizes = productSizes(product);
  let selectedSize = "";

  const images = product.images || [];
  let imageIndex = 0;
  const prevBtn = document.getElementById("gallery-prev");
  const nextBtn = document.getElementById("gallery-next");
  const showImage = (index) => {
    if (!images.length) {
      main.innerHTML = `<span class="product-pending">Photo coming</span>`;
      if (prevBtn) prevBtn.hidden = true;
      if (nextBtn) nextBtn.hidden = true;
      return;
    }
    imageIndex = (index + images.length) % images.length;
    main.innerHTML = `<img src="${photoSrc(images[imageIndex])}" alt="${product.name}" />`;
    thumbs.querySelectorAll("button").forEach((btn, i) => {
      const on = i === imageIndex;
      btn.classList.toggle("is-active", on);
      if (on) btn.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
    const single = images.length < 2;
    if (prevBtn) prevBtn.hidden = single;
    if (nextBtn) nextBtn.hidden = single;
  };

  thumbs.innerHTML = images
    .map(
      (src, i) => `
      <button type="button" class="${i === 0 ? "is-active" : ""}" data-index="${i}" aria-label="View image ${i + 1}">
        <img src="${photoSrc(src)}" alt="" />
      </button>`
    )
    .join("");

  thumbs.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => showImage(Number(btn.dataset.index)));
  });
  prevBtn?.addEventListener("click", () => showImage(imageIndex - 1));
  nextBtn?.addEventListener("click", () => showImage(imageIndex + 1));
  showImage(0);

  title.textContent = product.name;
  lead.textContent = product.short || "";
  const priceEl = document.getElementById("product-price");
  if (priceEl) {
    const hasPrice = product.price != null && product.price !== "";
    priceEl.hidden = !hasPrice;
    priceEl.textContent = hasPrice ? formatPrice(product.price, config.currency) : "";
  }
  desc.textContent = product.description || "";
  fabric.textContent = product.fabric || "";
  category.textContent = product.kind || "Piece";

  const facts = document.getElementById("product-facts");
  if (facts) {
    facts.innerHTML = (product.details || [])
      .filter(([label]) => !/size/i.test(label))
      .map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`)
      .join("");
  }

  if (sizeBoxes) {
    if (!sizes.length) {
      sizeBoxes.innerHTML = `<p class="size-request">Size on request. Mention your usual size when you order.</p>`;
    } else {
      sizeBoxes.innerHTML = sizes
        .map(
          (size) =>
            `<button type="button" role="radio" aria-checked="false" data-size="${escapeHtml(size)}">${escapeHtml(size)}</button>`
        )
        .join("");
      sizeBoxes.querySelectorAll("button").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectedSize = btn.dataset.size;
          sizeBoxes.querySelectorAll("button").forEach((other) => {
            const on = other === btn;
            other.classList.toggle("is-selected", on);
            other.setAttribute("aria-checked", on ? "true" : "false");
          });
          if (sizeHint) sizeHint.hidden = true;
          sizeBoxes.classList.remove("is-needed");
        });
      });
    }
  }

  const requireSize = () => {
    if (!sizes.length || selectedSize) return true;
    if (sizeHint) {
      sizeHint.hidden = false;
      sizeHint.textContent = "Choose a size first.";
    }
    sizeBoxes?.classList.add("is-needed");
    showToast("Choose a size first.");
    sizeBoxes?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    return false;
  };

  const addToBag = () => {
    const bag = readList(BAG_KEY);
    const existing = bag.find((item) => item.id === product.id && item.size === selectedSize);
    if (existing) existing.qty += 1;
    else bag.push({ id: product.id, size: selectedSize, qty: 1 });
    localStorage.setItem(BAG_KEY, JSON.stringify(bag));
    refreshStoreCounts();
    return bag;
  };

  document.getElementById("add-cart")?.addEventListener("click", () => {
    if (!requireSize()) return;
    addToBag();
    openStore("bag");
    showToast(`${product.name} is in your cart.`);
  });

  document.getElementById("buy-now")?.addEventListener("click", () => {
    if (!requireSize()) return;
    addToBag();
    const label = selectedSize ? `${product.name} (${selectedSize})` : product.name;
    setEnquireLinks(config, label);
    showToast("Opening Instagram to place this order.");
    const link = document.querySelector("[data-enquire]");
    if (link) window.open(link.href, "_blank", "noopener");
    openStore("bag");
  });

  const wishButton = document.getElementById("add-wish");
  const wishLabel = wishButton?.querySelector("span");
  const syncWish = () => {
    const saved = readList(WISH_KEY).includes(product.id);
    if (!wishButton || !wishLabel) return;
    wishButton.setAttribute("aria-pressed", saved ? "true" : "false");
    wishButton.classList.toggle("is-saved", saved);
    wishLabel.textContent = saved ? "In your wishlist" : "Add to wishlist";
  };
  syncWish();
  wishButton?.addEventListener("click", () => {
    const wishes = readList(WISH_KEY);
    const next = wishes.includes(product.id)
      ? wishes.filter((entry) => entry !== product.id)
      : [...wishes, product.id];
    localStorage.setItem(WISH_KEY, JSON.stringify(next));
    refreshStoreCounts();
    syncWish();
    showToast(next.includes(product.id) ? "Saved to your wishlist." : "Removed from your wishlist.");
  });

  setEnquireLinks(config, product.name);

  const related = products.filter((p) => p.id !== product.id && p.kind === product.kind).slice(0, 3);
  renderProductGrid(
    document.getElementById("related-grid"),
    related.length ? related : products.filter((p) => p.id !== product.id).slice(0, 3),
    config
  );
}

function initAbout({ config }) {
  setEnquireLinks(config);
  const bio = document.getElementById("about-bio");
  if (bio) bio.textContent = config.bio;
}

async function boot() {
  wireNav();
  mountStoreChrome();
  try {
    const data = await loadData();
    catalogue = data.products;
    siteConfig = data.config;
    refreshStoreCounts();
    const page = document.body.dataset.page;
    if (page === "home") initHome(data);
    if (page === "shop") initShop(data);
    if (page === "product") initProduct(data);
    if (page === "about") initAbout(data);
    if (page !== "shop" && page !== "home" && page !== "product") {
      setEnquireLinks(data.config);
    }
    observeReveals();
  } catch (err) {
    console.error(err);
    const grid = document.getElementById("collection-lines") || document.getElementById("shop-grid");
    if (grid) {
      grid.innerHTML = `<p class="empty-state">Catalogue is loading offline — open this site via a local server.</p>`;
    }
  }
}

document.addEventListener("DOMContentLoaded", boot);
