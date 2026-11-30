const PRODUCTS_API = "https://twenty-topaz-six.vercel.app/api/products";
let allServerProducts = [];

// Mobile menu toggle
document.getElementById("shop-menu-toggle")?.addEventListener("click", () => {
    document.getElementById("shop-mobile-menu")?.classList.toggle("hidden");
});

// Navbar Search Overlay toggle & sync with #product-search
function initNavbarSearch() {
    const searchBtn = document.getElementById("nav-search-btn");
    const closeSearchBtn = document.getElementById("close-search-btn");
    const searchOverlay = document.getElementById("search-bar-overlay");
    const searchForm = document.getElementById("nav-search-form");
    const navSearchInput = document.getElementById("nav-search-input");
    const mainSearchInput = document.getElementById("product-search");

    searchBtn?.addEventListener("click", () => {
        searchOverlay?.classList.toggle("hidden");
        if (searchOverlay && !searchOverlay.classList.contains("hidden")) {
            if (navSearchInput && mainSearchInput) {
                navSearchInput.value = mainSearchInput.value;
            }
            navSearchInput?.focus();
        }
    });

    closeSearchBtn?.addEventListener("click", () => {
        searchOverlay?.classList.add("hidden");
    });

    navSearchInput?.addEventListener("input", () => {
        if (mainSearchInput) {
            mainSearchInput.value = navSearchInput.value;
        }
        const val = navSearchInput.value.trim();
        const params = new URLSearchParams(window.location.search);
        if (val) params.set("search", val);
        else params.delete("search");
        const qs = params.toString();
        window.history.replaceState({}, "", qs ? `shop.html?${qs}` : "shop.html");
        applyShopFilters();
    });

    searchForm?.addEventListener("submit", (e) => {
        e.preventDefault();
        const val = (navSearchInput?.value || "").trim();
        if (mainSearchInput) {
            mainSearchInput.value = val;
        }
        const params = new URLSearchParams(window.location.search);
        if (val) params.set("search", val);
        else params.delete("search");
        const qs = params.toString();
        window.history.replaceState({}, "", qs ? `shop.html?${qs}` : "shop.html");
        applyShopFilters();
        searchOverlay?.classList.add("hidden");
    });
}

function updateCartBadge() {
    const cart = JSON.parse(localStorage.getItem("twentyCart")) || [];
    const total = cart.reduce((s, i) => s + Number(i.quantity || 1), 0);
    const badge = document.getElementById("cart-count");
    if (badge) {
        badge.textContent = total;
        badge.classList.toggle("hidden", total === 0);
    }
}

function syncActiveCategoryUI(activeCat, searchTerm = "") {
    const cat = (activeCat || "all").toLowerCase();

    document.querySelectorAll("[data-nav-cat]").forEach(link => {
        const linkCat = (link.getAttribute("data-nav-cat") || "").toLowerCase();
        const isMatch = linkCat === cat;
        link.classList.toggle("text-coral", isMatch);
        link.classList.toggle("font-semibold", isMatch);
    });

    const heading = document.getElementById("shop-heading");
    if (heading) {
        if (searchTerm) heading.textContent = `Search: "${searchTerm}"`;
        else if (cat === "men") heading.textContent = "Men's Collection";
        else if (cat === "women") heading.textContent = "Women's Collection";
        else if (cat === "accessories") heading.textContent = "Accessories";
        else heading.textContent = "Shop All Products";
    }
}

function selectCategoryValue(catValue) {
    const normalized = (catValue || "all").toLowerCase();
    let matchedRadio = false;

    document.querySelectorAll('input[name="category"]').forEach(r => {
        const isMatch = r.value.toLowerCase() === normalized;
        r.checked = isMatch;
        if (isMatch) matchedRadio = true;
    });

    if (!matchedRadio) {
        const allRadio = document.querySelector('input[name="category"][value="all"]');
        if (allRadio) allRadio.checked = true;
    }

    const params = new URLSearchParams(window.location.search);
    if (normalized === "all") params.delete("category");
    else params.set("category", normalized);
    const qs = params.toString();
    window.history.replaceState({}, "", qs ? `shop.html?${qs}` : "shop.html");

    applyShopFilters();
}

function renderShopProducts(list) {
    const grid = document.getElementById("shop-products");
    const countEl = document.getElementById("product-count");
    const noProductsEl = document.getElementById("no-products");
    if (!grid) return;

    if (countEl) {
        countEl.textContent = `${list.length}`;
    }

    if (list.length === 0) {
        grid.innerHTML = "";
        noProductsEl?.classList.remove("hidden");
        return;
    }

    noProductsEl?.classList.add("hidden");

    grid.innerHTML = list.map(p => {
        const id = p._id || p.id;
        const img = (Array.isArray(p.images) && p.images[0]) || p.image || "https://placehold.co/800x1000/F8F5F0/D85A30?text=TWENTY";
        const isOutOfStock = p.inStock === false;
        const badgeText = isOutOfStock ? "OUT OF STOCK" : (p.badge || "");
        const badgeStyle = isOutOfStock
            ? "bg-red-600 text-white"
            : "bg-dark text-white";

        return `
            <a href="product.html?id=${id}" class="product-card group block">
                <div class="relative bg-cream overflow-hidden aspect-[4/5]">
                    ${badgeText ? `<span class="absolute top-3 left-3 z-10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${badgeStyle}">${badgeText}</span>` : ""}
                    <img src="${img}" alt="${p.name}"
                        class="w-full h-full object-cover group-hover:scale-105 transition duration-500 ${isOutOfStock ? "opacity-75" : ""}">
                </div>
                <p class="text-[11px] uppercase tracking-widest text-gray-400 mt-3">${p.category || "Collection"}</p>
                <h3 class="text-sm font-bold mt-1 group-hover:text-coral transition">${p.name}</h3>
                <p class="text-sm font-semibold text-coral mt-1">৳${Number(p.price || 0).toLocaleString("en-BD")}</p>
            </a>
        `;
    }).join("");
}

function applyShopFilters() {
    const params = new URLSearchParams(window.location.search);
    const urlCat = (params.get("category") || "").toLowerCase();
    const checkedRadio = document.querySelector('input[name="category"]:checked');
    const selectedCat = checkedRadio ? checkedRadio.value.toLowerCase() : (urlCat || "all");

    const searchInputEl = document.getElementById("product-search");
    const rawSearch = (searchInputEl ? searchInputEl.value : (params.get("search") || "")).trim();
    const searchTerm = rawSearch.toLowerCase();

    const maxPrice = Number(document.getElementById("price-filter")?.value || 5000);
    const selectedSizes = Array.from(document.querySelectorAll('input[name="size"]:checked')).map(cb => cb.value.toUpperCase());
    const selectedColors = Array.from(document.querySelectorAll('input[name="color"]:checked')).map(cb => cb.value.toLowerCase());

    syncActiveCategoryUI(selectedCat, rawSearch);

    let filtered = [...allServerProducts];

    // 1. Category Filter
    if (selectedCat && selectedCat !== "all") {
        filtered = filtered.filter(p => {
            const cat = (p.category || "").toLowerCase().trim();
            const gen = (p.gender || "").toLowerCase().trim();

            if (selectedCat === "men") return cat === "men" || gen === "men";
            if (selectedCat === "women") return cat === "women" || gen === "women";
            if (selectedCat === "t-shirts" || selectedCat === "t-shirt") {
                return cat === "t-shirts" || cat === "t-shirt" || cat === "tshirts" || cat === "tshirt";
            }
            if (selectedCat === "shirts" || selectedCat === "shirt") {
                return cat === "shirts" || cat === "shirt";
            }
            if (selectedCat === "hoodies" || selectedCat === "hoodie") {
                return cat === "hoodies" || cat === "hoodie";
            }
            if (selectedCat === "pants" || selectedCat === "pants & jeans" || selectedCat === "jeans") {
                return cat === "pants" || cat === "jeans" || cat === "pants & jeans";
            }
            if (selectedCat === "accessories") {
                return cat === "accessories" || cat.includes("cap") || cat.includes("sunglass");
            }
            return cat === selectedCat || gen === selectedCat;
        });
    }

    // 2. Search Filter
    if (searchTerm) {
        filtered = filtered.filter(p =>
            (p.name || "").toLowerCase().includes(searchTerm) ||
            (p.category || "").toLowerCase().includes(searchTerm) ||
            (p.description || "").toLowerCase().includes(searchTerm)
        );
    }

    // 3. Price Filter
    filtered = filtered.filter(p => Number(p.price || 0) <= maxPrice);

    // 4. Size Filter
    if (selectedSizes.length > 0) {
        filtered = filtered.filter(p => {
            const sizes = Array.isArray(p.sizes) ? p.sizes.map(s => String(s).toUpperCase()) : [];
            return selectedSizes.some(sz => sizes.includes(sz));
        });
    }

    // 5. Color Filter
    if (selectedColors.length > 0) {
        filtered = filtered.filter(p => {
            const haystack = `${p.name || ""} ${p.description || ""} ${p.color || ""}`.toLowerCase();
            return selectedColors.some(clr => haystack.includes(clr));
        });
    }

    // 6. Sort
    const sortVal = document.getElementById("sort-products")?.value || "default";
    if (sortVal === "low-high") {
        filtered.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortVal === "high-low") {
        filtered.sort((a, b) => Number(b.price) - Number(a.price));
    } else if (sortVal === "name") {
        filtered.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    }

    renderShopProducts(filtered);
}

async function initShop() {
    const grid = document.getElementById("shop-products");
    try {
        const res = await fetch(PRODUCTS_API);
        const data = await res.json();
        allServerProducts = Array.isArray(data) ? data : [];

        const params = new URLSearchParams(window.location.search);
        const urlCat = (params.get("category") || "").toLowerCase();
        const urlSearch = params.get("search") || "";

        if (urlCat) {
            document.querySelectorAll('input[name="category"]').forEach(r => {
                r.checked = r.value.toLowerCase() === urlCat;
            });
        }

        const searchInputEl = document.getElementById("product-search");
        if (urlSearch && searchInputEl) {
            searchInputEl.value = urlSearch;
        }

        applyShopFilters();
    } catch (err) {
        if (grid) {
            grid.innerHTML = `<div class="col-span-full text-center py-16 text-red-500 text-sm">Could not load products from live server.</div>`;
        }
    }
}

// Intercept Navbar Shop/Men/Women/Accessories clicks for instant filtering without full reload
document.querySelectorAll("[data-nav-cat]").forEach(link => {
    link.addEventListener("click", (e) => {
        e.preventDefault();
        const targetCat = link.getAttribute("data-nav-cat") || "all";
        document.getElementById("shop-mobile-menu")?.classList.add("hidden");
        selectCategoryValue(targetCat);
    });
});

// Sidebar Category Radio Listeners
document.querySelectorAll('input[name="category"]').forEach(r => {
    r.addEventListener("change", () => {
        selectCategoryValue(r.value);
    });
});

document.getElementById("product-search")?.addEventListener("input", () => {
    const val = document.getElementById("product-search")?.value.trim() || "";
    const navInput = document.getElementById("nav-search-input");
    if (navInput) navInput.value = val;

    const params = new URLSearchParams(window.location.search);
    if (val) params.set("search", val);
    else params.delete("search");
    const queryString = params.toString();
    window.history.replaceState({}, "", queryString ? `shop.html?${queryString}` : "shop.html");
    applyShopFilters();
});

document.getElementById("sort-products")?.addEventListener("change", applyShopFilters);

document.getElementById("price-filter")?.addEventListener("input", (e) => {
    const val = Number(e.target.value || 5000);
    const priceLabel = document.getElementById("price-value");
    if (priceLabel) priceLabel.textContent = `৳${val.toLocaleString("en-BD")}`;
    applyShopFilters();
});

document.querySelectorAll('input[name="size"], input[name="color"]').forEach(cb => {
    cb.addEventListener("change", applyShopFilters);
});

document.getElementById("reset-filters")?.addEventListener("click", () => {
    const allRadio = document.querySelector('input[name="category"][value="all"]');
    if (allRadio) allRadio.checked = true;

    const searchInputEl = document.getElementById("product-search");
    if (searchInputEl) searchInputEl.value = "";
    const navInput = document.getElementById("nav-search-input");
    if (navInput) navInput.value = "";

    const priceSlider = document.getElementById("price-filter");
    if (priceSlider) priceSlider.value = "5000";
    const priceLabel = document.getElementById("price-value");
    if (priceLabel) priceLabel.textContent = "৳5,000";

    document.querySelectorAll('input[name="size"], input[name="color"]').forEach(cb => {
        cb.checked = false;
    });

    const sortSelect = document.getElementById("sort-products");
    if (sortSelect) sortSelect.value = "default";

    window.history.replaceState({}, "", "shop.html");
    applyShopFilters();
});

document.addEventListener("DOMContentLoaded", () => {
    initNavbarSearch();
    updateCartBadge();
    initShop();
});