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

async function loadData() {
  const [configRes, productsRes] = await Promise.all([
    fetch("data/config.json"),
    fetch("data/products.json"),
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
  return `
    <a class="product-tile reveal" href="product.html?id=${encodeURIComponent(product.id)}">
      <div class="product-media">
        ${product.status === "sold_out" ? `<span class="badge">Sold out</span>` : ""}
        <img src="${img}" alt="${product.name}" loading="lazy" />
      </div>
      <div class="product-meta">
        <h3>${product.name}</h3>
        <p>${product.short || ""}</p>
        <div class="product-price">${formatPrice(product.price, config.currency)}</div>
      </div>
    </a>
  `;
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
  if (!toggle || !links) return;
  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
  });
}

function setEnquireLinks(config, productName = "") {
  document.querySelectorAll("[data-enquire]").forEach((el) => {
    el.href = enquireUrl(config, productName);
    el.target = "_blank";
    el.rel = "noopener noreferrer";
    if (!config.whatsapp) {
      el.textContent = el.dataset.enquireLabel || config.enquireLabel || "Enquire on Instagram";
    }
  });
  document.querySelectorAll("[data-instagram]").forEach((el) => {
    el.href = config.instagramUrl;
  });
}

function initHome({ config, products }) {
  const featured = products.filter((p) => p.featured);
  renderProductGrid(
    document.getElementById("featured-grid"),
    featured.length ? featured : products.slice(0, 3),
    config
  );
  setEnquireLinks(config);
}

function initShop({ config, products }) {
  const grid = document.getElementById("shop-grid");
  const buttons = document.querySelectorAll("[data-filter]");
  const apply = (category) => {
    const filtered =
      category === "all" ? products : products.filter((p) => p.category === category);
    renderProductGrid(grid, filtered, config);
    buttons.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.filter === category);
    });
  };
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => apply(btn.dataset.filter));
  });
  apply("all");
  setEnquireLinks(config);
}

function initProduct({ config, products }) {
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");
  const product = products.find((p) => p.id === id) || products[0];
  if (!product) return;

  document.title = `${product.name} — Aasna`;
  const main = document.getElementById("gallery-main");
  const thumbs = document.getElementById("gallery-thumbs");
  const title = document.getElementById("product-title");
  const lead = document.getElementById("product-lead");
  const desc = document.getElementById("product-desc");
  const price = document.getElementById("product-price");
  const fabric = document.getElementById("product-fabric");
  const status = document.getElementById("product-status");
  const category = document.getElementById("product-category");

  const setImage = (src) => {
    main.innerHTML = `<img src="${src}" alt="${product.name}" />`;
  };

  setImage(product.images[0]);
  thumbs.innerHTML = product.images
    .map(
      (src, i) => `
      <button type="button" class="${i === 0 ? "is-active" : ""}" data-src="${src}" aria-label="View image ${i + 1}">
        <img src="${src}" alt="" />
      </button>`
    )
    .join("");

  thumbs.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      thumbs.querySelectorAll("button").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      setImage(btn.dataset.src);
    });
  });

  title.textContent = product.name;
  lead.textContent = product.short || "";
  desc.textContent = product.description || "";
  price.textContent = formatPrice(product.price, config.currency);
  fabric.textContent = product.fabric || "—";
  status.textContent = product.status === "sold_out" ? "Sold out" : "Available";
  category.textContent = product.category;

  setEnquireLinks(config, product.name);

  const related = products.filter((p) => p.id !== product.id && p.category === product.category).slice(0, 3);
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
  try {
    const data = await loadData();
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
    const grid = document.getElementById("featured-grid") || document.getElementById("shop-grid");
    if (grid) {
      grid.innerHTML = `<p class="empty-state">Catalogue is loading offline — open this site via a local server.</p>`;
    }
  }
}

document.addEventListener("DOMContentLoaded", boot);
