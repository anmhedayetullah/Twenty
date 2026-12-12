const PRODUCTS_API = "https://twenty-topaz-six.vercel.app/api/products";

const params = new URLSearchParams(window.location.search);
const productId = params.get("id");

let product = null;
let selectedSize = "";
let quantity = 1;

// MOBILE MENU TOGGLE
document.getElementById("menu-toggle")?.addEventListener("click", () => {
    document.getElementById("mobile-menu")?.classList.toggle("hidden");
});

// NAVBAR SEARCH ICON SUPPORT (WORKS EVEN IF OVERLAY IS NOT IN HTML)
function initNavbarSearch() {
    const searchBtn = document.getElementById("nav-search-btn") ||
        document.querySelector('header button[aria-label="Search"]');

    if (!searchBtn) return;

    let searchOverlay = document.getElementById("search-bar-overlay");
    if (!searchOverlay) {
        const header = document.querySelector("header");
        if (header) {
            searchOverlay = document.createElement("div");
            searchOverlay.id = "search-bar-overlay";
            searchOverlay.className = "hidden bg-cream border-t border-gray-200 px-6 py-4";
            searchOverlay.innerHTML = `
                <form id="nav-search-form" class="max-w-2xl mx-auto flex items-center gap-2">
                    <input
                        type="text"
                        id="nav-search-input"
                        placeholder="Search shirts, dresses, accessories..."
                        class="w-full bg-white border border-gray-300 rounded-full px-5 py-2.5 text-sm focus:outline-none focus:border-coral"
                        required
                    />
                    <button type="submit" class="bg-coral text-white rounded-full px-6 py-2.5 text-sm font-semibold hover:bg-dark transition">
                        Search
                    </button>
                    <button type="button" id="close-search-btn" aria-label="Close search" class="w-9 h-9 rounded-full flex items-center justify-center text-gray-500 hover:bg-black/5 hover:text-dark text-sm transition">
                        ✕
                    </button>
                </form>
            `;
            header.appendChild(searchOverlay);
        }
    }

    const searchForm = document.getElementById("nav-search-form");
    const searchInput = document.getElementById("nav-search-input");
    const closeSearchBtn = document.getElementById("close-search-btn");

    searchBtn.addEventListener("click", () => {
        if (!searchOverlay) return;
        searchOverlay.classList.toggle("hidden");
        if (!searchOverlay.classList.contains("hidden")) {
            searchInput?.focus();
        }
    });

    closeSearchBtn?.addEventListener("click", () => {
        searchOverlay?.classList.add("hidden");
    });

    searchForm?.addEventListener("submit", (e) => {
        e.preventDefault();
        const query = searchInput?.value.trim() || "";
        if (query) {
            window.location.href = `shop.html?search=${encodeURIComponent(query)}`;
        }
    });
}

// CART COUNTER
function updateCartCount() {
    const cart = JSON.parse(localStorage.getItem("twentyCart")) || [];
    const count = cart.reduce((sum, item) => sum + Number(item.quantity || 1), 0);
    const element = document.getElementById("cart-count");

    if (element) {
        element.textContent = count;
        if (count > 0) {
            element.classList.remove("hidden");
        } else {
            element.classList.add("hidden");
        }
    }
}

// LOAD PRODUCT FROM SERVER (WITH FALLBACK)
async function loadProduct() {
    if (!productId) {
        document.getElementById("product-details").innerHTML = `
            <div class="col-span-2 text-center py-20">
                <h2 class="text-3xl font-bold">Product Not Found</h2>
                <a href="shop.html" class="text-coral underline mt-5 inline-block">Back to Shop</a>
            </div>
        `;
        return;
    }

    try {
        const allRes = await fetch(PRODUCTS_API);
        const allRaw = await allRes.json();
        const allProducts = Array.isArray(allRaw) ? allRaw : [];

        let raw = allProducts.find(item => String(item._id || item.id) === String(productId));

        if (!raw) {
            const res = await fetch(`${PRODUCTS_API}/${productId}`);
            if (!res.ok) throw new Error("Product not found");
            raw = await res.json();
        }

        const imageList = Array.isArray(raw.images) && raw.images.length
            ? raw.images
            : (raw.image ? [raw.image] : ["https://placehold.co/800x1000/F8F5F0/D85A30?text=TWENTY"]);

        product = {
            id: raw._id || raw.id,
            name: raw.name,
            price: Number(raw.price || 0),
            category: raw.category || "Collection",
            description: raw.description || "Premium everyday fashion, designed for comfort and style.",
            sizes: Array.isArray(raw.sizes) && raw.sizes.length ? raw.sizes : ["S", "M", "L", "XL"],
            images: imageList,
            inStock: raw.inStock !== false
        };

        document.title = product.name + " | TWENTY";

        const breadcrumbEl = document.getElementById("breadcrumb-name");
        if (breadcrumbEl) breadcrumbEl.textContent = product.name;

        const categoryEl = document.getElementById("product-category");
        if (categoryEl) categoryEl.textContent = product.category;

        const nameEl = document.getElementById("product-name");
        if (nameEl) nameEl.textContent = product.name;

        const priceEl = document.getElementById("product-price");
        if (priceEl) priceEl.textContent = "৳" + product.price.toLocaleString("en-BD");

        updateTotalPrice();

        const descEl = document.getElementById("product-description");
        if (descEl) descEl.textContent = product.description;

        // MAIN IMAGE
        const mainImage = document.getElementById("main-image");
        if (mainImage) {
            mainImage.src = product.images[0];
            mainImage.onerror = () => {
                mainImage.src = "https://placehold.co/800x1000/F8F5F0/D85A30?text=TWENTY";
            };
        }

        // THUMBNAILS
        const thumbContainer = document.getElementById("thumbnail-container");
        if (thumbContainer) {
            thumbContainer.innerHTML = product.images.map((image, index) => `
                <button type="button" onclick="changeImage('${image}', this)"
                    class="rounded-xl border ${index === 0 ? 'border-coral' : 'border-gray-200'} overflow-hidden">
                    <img src="${image}"
                        class="w-full aspect-square object-cover"
                        alt="Product view ${index + 1}">
                </button>
            `).join("");
        }

        // SIZES
        const sizeContainer = document.getElementById("size-options");
        if (sizeContainer) {
            sizeContainer.innerHTML = product.sizes.map(size => `
                <button type="button" onclick="selectSize('${size}', this)"
                    class="size-option-button rounded-lg border border-gray-300 w-12 h-12 text-sm hover:border-coral">
                    ${size}
                </button>
            `).join("");
        }

        const colorOptionsEl = document.getElementById("color-options");
        if (colorOptionsEl && colorOptionsEl.parentElement) {
            colorOptionsEl.parentElement.style.display = "none";
        }

        // HANDLE OUT OF STOCK STATE
        if (!product.inStock) {
            const addBtn = document.getElementById("add-to-cart");
            const buyBtn = document.getElementById("buy-now");
            if (addBtn) {
                addBtn.disabled = true;
                addBtn.textContent = "OUT OF STOCK";
                addBtn.classList.add("opacity-50", "cursor-not-allowed");
            }
            if (buyBtn) {
                buyBtn.disabled = true;
                buyBtn.classList.add("opacity-50", "cursor-not-allowed");
            }
        }

        // RELATED PRODUCTS (UNIFIED CARD DESIGN)
        const relatedContainer = document.getElementById("related-products");
        if (relatedContainer) {
            const related = allProducts.filter(item =>
                (item.category || "").toLowerCase() === product.category.toLowerCase() &&
                String(item._id || item.id) !== String(product.id)
            );

            const recommendations = related.length
                ? related
                : allProducts.filter(item => String(item._id || item.id) !== String(product.id)).slice(0, 4);

            relatedContainer.innerHTML = recommendations.slice(0, 4).map(item => {
                const thumb = (Array.isArray(item.images) && item.images[0]) || item.image || "https://placehold.co/800x1000/F8F5F0/D85A30?text=TWENTY";
                const isOutOfStock = item.inStock === false;
                const badgeText = isOutOfStock ? "OUT OF STOCK" : (item.badge || "");
                const badgeStyle = isOutOfStock ? "bg-red-600 text-white" : "bg-dark text-white";

                return `
                    <a href="product.html?id=${item._id || item.id}" class="product-card group">
                        <div class="product-img-wrap">
                            ${badgeText ? `<span class="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${badgeStyle}">${badgeText}</span>` : ""}
                            <img src="${thumb}" alt="${item.name}" class="${isOutOfStock ? "opacity-75" : ""}">
                        </div>
                        <div class="product-card-body">
                            <p class="product-cat">${item.category || "Collection"}</p>
                            <h3>${item.name}</h3>
                            <p class="product-price">৳${Number(item.price || 0).toLocaleString("en-BD")}</p>
                        </div>
                    </a>
                `;
            }).join("");
        }

    } catch (err) {
        document.getElementById("product-details").innerHTML = `
            <div class="col-span-2 text-center py-20">
                <h2 class="text-3xl font-bold">Product Not Found</h2>
                <a href="shop.html" class="text-coral underline mt-5 inline-block">
                    Back to Shop
                </a>
            </div>
        `;
    }
}

function changeImage(image, button) {
    document.getElementById("main-image").src = image;
    document.querySelectorAll("#thumbnail-container button")
        .forEach(item => item.classList.remove("border-coral"));
    button.classList.add("border-coral");
}

function selectSize(size, button) {
    selectedSize = size;
    document.querySelectorAll(".size-option-button")
        .forEach(item => {
            item.classList.remove("bg-dark", "text-white", "border-dark");
        });
    button.classList.add("bg-dark", "text-white", "border-dark");
    document.getElementById("size-error")?.classList.add("hidden");
}

function updateTotalPrice() {
    if (!product) return;
    const total = product.price * quantity;
    const totalEl = document.getElementById("total-price");
    if (totalEl) totalEl.textContent = "৳" + total.toLocaleString("en-BD");
}

document.getElementById("quantity-minus")?.addEventListener("click", () => {
    if (quantity > 1) quantity--;
    document.getElementById("quantity").textContent = quantity;
    updateTotalPrice();
});

document.getElementById("quantity-plus")?.addEventListener("click", () => {
    if (quantity < 10) quantity++;
    document.getElementById("quantity").textContent = quantity;
    updateTotalPrice();
});

function addProductToCart() {
    if (!product || !product.inStock) return false;

    if (!selectedSize) {
        const errEl = document.getElementById("size-error");
        if (errEl) {
            errEl.classList.remove("hidden");
            errEl.scrollIntoView({ behavior: "smooth", block: "center" });
        } else {
            alert("Please select a size first.");
        }
        return false;
    }

    let cart = JSON.parse(localStorage.getItem("twentyCart")) || [];
    const existingItem = cart.find(item =>
        String(item.id) === String(product.id) &&
        item.size === selectedSize
    );

    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            image: product.images[0],
            size: selectedSize,
            quantity: quantity
        });
    }

    localStorage.setItem("twentyCart", JSON.stringify(cart));
    updateCartCount();
    document.getElementById("cart-message")?.classList.remove("hidden");
    return true;
}

function isUserLoggedIn() {
    const token = localStorage.getItem("twentyAuthToken");
    const rawUser = localStorage.getItem("twentyCurrentUser");
    if (!token || !rawUser || rawUser === "null" || rawUser === "undefined") return false;
    try {
        const parsed = JSON.parse(rawUser);
        return Boolean(parsed && (parsed.email || parsed._id || parsed.id));
    } catch {
        return false;
    }
}

function handleBuyNowClick() {
    if (!addProductToCart()) return;

    if (!isUserLoggedIn()) {
        sessionStorage.setItem("twentyRedirectAfterLogin", "checkout.html");
        window.location.href = "login.html";
        return;
    }

    window.location.href = "checkout.html";
}

document.getElementById("add-to-cart")?.addEventListener("click", () => {
    addProductToCart();
});

const buyNowBtn = document.getElementById("buy-now") ||
    Array.from(document.querySelectorAll("button, a")).find(el => el.textContent.trim().toUpperCase() === "BUY NOW");

buyNowBtn?.addEventListener("click", (e) => {
    e.preventDefault();
    handleBuyNowClick();
});

document.getElementById("size-guide")?.addEventListener("click", () => {
    alert(
        "SIZE GUIDE\n\n" +
        "S - Small\n" +
        "M - Medium\n" +
        "L - Large\n" +
        "XL - Extra Large\n" +
        "XXL - Double Extra Large"
    );
});

document.addEventListener("DOMContentLoaded", () => {
    initNavbarSearch();
    updateCartCount();
    loadProduct();
});