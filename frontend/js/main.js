const PRODUCTS_API = "https://twenty-topaz-six.vercel.app/api/products";

document.getElementById("menu-toggle")?.addEventListener("click", () => {
    document.getElementById("mobile-menu")?.classList.toggle("hidden");
});

function updateCartBadge() {
    const cart = JSON.parse(localStorage.getItem("twentyCart")) || [];
    const total = cart.reduce((s, i) => s + Number(i.quantity || 1), 0);
    const badge = document.getElementById("cart-count");
    if (badge) {
        badge.textContent = total;
        badge.classList.toggle("hidden", total === 0);
    }
}

async function loadNewArrivals() {
    const container = document.getElementById("new-arrivals");
    if (!container) return;

    try {
        const res = await fetch(PRODUCTS_API);
        const products = await res.json();

        if (!Array.isArray(products) || products.length === 0) {
            container.innerHTML = `
                <div class="col-span-full text-center py-12 text-gray-400 text-sm">
                    No products available yet. Admin can add products from the Admin Panel.
                </div>
            `;
            return;
        }

        container.innerHTML = products.slice(0, 8).map(p => {
            const id = p._id || p.id;
            const img = (Array.isArray(p.images) && p.images[0]) || p.image || "https://placehold.co/800x1000/F8F5F0/D85A30?text=TWENTY";
            const isOutOfStock = p.inStock === false;
            const badgeText = isOutOfStock ? "OUT OF STOCK" : (p.badge || "");
            const badgeStyle = isOutOfStock ? "bg-red-600 text-white" : "bg-dark text-white";

            return `
                <a href="product.html?id=${id}" class="product-card group">
                    <div class="product-img-wrap">
                        ${badgeText ? `<span class="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${badgeStyle}">${badgeText}</span>` : ""}
                        <img src="${img}" alt="${p.name}" class="${isOutOfStock ? "opacity-75" : ""}">
                    </div>
                    <div class="product-card-body">
                        <p class="product-cat">${p.category || "Collection"}</p>
                        <h3>${p.name}</h3>
                        <p class="product-price">৳${Number(p.price || 0).toLocaleString("en-BD")}</p>
                    </div>
                </a>
            `;
        }).join("");
    } catch (err) {
        container.innerHTML = `
            <div class="col-span-full text-center py-12 text-red-500 text-sm">
                Unable to load products. Make sure the backend server is running.
            </div>
        `;
    }
}

document.addEventListener("DOMContentLoaded", () => {
    updateCartBadge();
    loadNewArrivals();
});