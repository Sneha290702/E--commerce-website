/* ==========================================================================
   Irony Fashion - Premium Products Catalog JS Script
   ========================================================================== */

// Global State
let cart = [];
let currentGenderFilter = 'all';
let currentSearchQuery = '';

// DOM Elements
const cartList = document.getElementById("ul_pr");
const floatingCartCountBadge = document.getElementById("floating-cart-count");
const floatingCartButton = document.getElementById("floating-cart-btn");
const cartDrawerElement = document.getElementById("cart-drawer");
const emptyCartMsg = document.getElementById("cart-empty-message");
const cartSubtotalAmount = document.getElementById("cart-subtotal");
const cartShippingAmount = document.getElementById("cart-shipping");
const cartTotalAmount = document.getElementById("cart-total");
const btnCheckoutNow = document.getElementById("btn-checkout");
const toastContainer = document.getElementById("toast-container");
const successOrderModal = document.getElementById("success-modal");

/**
 * Filter products by Gender Tab (All / Her / Him)
 */
window.filterGender = function (gender, element) {
  currentGenderFilter = gender;
  
  // Update active states on tab buttons
  const buttons = document.querySelectorAll(".filter-btn");
  buttons.forEach(btn => btn.classList.remove("active"));
  if (element) element.classList.add("active");
  
  applyAllFilters();
};

/**
 * Live search catalog items on keyup
 */
window.searchProducts = function () {
  const searchInput = document.getElementById("catalog-search");
  currentSearchQuery = searchInput.value.toLowerCase().trim();
  applyAllFilters();
};

/**
 * Consolidate Search and Category filters to show/hide relevant cards & headings
 */
function applyAllFilters() {
  const genderSections = document.querySelectorAll(".catalog-gender-group");
  
  genderSections.forEach(section => {
    const sectionGender = section.getAttribute("data-gender");
    
    // Check gender tab visibility
    const isGenderMatch = (currentGenderFilter === 'all' || currentGenderFilter === sectionGender);
    let sectionHasVisibleProducts = false;
    
    // Inspect subcategory grids inside this gender group
    const subcategories = section.querySelectorAll(".subcategory-wrapper");
    subcategories.forEach(sub => {
      const cards = sub.querySelectorAll(".product-card");
      let subcategoryHasVisibleProducts = false;
      
      cards.forEach(card => {
        const title = card.querySelector(".product-name").textContent.toLowerCase();
        const brand = card.querySelector(".product-brand").textContent.toLowerCase();
        
        const isSearchMatch = title.includes(currentSearchQuery) || brand.includes(currentSearchQuery);
        
        if (isGenderMatch && isSearchMatch) {
          card.style.display = "flex";
          subcategoryHasVisibleProducts = true;
          sectionHasVisibleProducts = true;
        } else {
          card.style.display = "none";
        }
      });
      
      // Hide subcategory heading if empty of matches
      if (subcategoryHasVisibleProducts) {
        sub.style.display = "block";
      } else {
        sub.style.display = "none";
      }
    });
    
    // Toggle full section display
    if (isGenderMatch && sectionHasVisibleProducts) {
      section.style.display = "block";
    } else {
      section.style.display = "none";
    }
  });
}

/**
 * Open/Close Cart Drawer
 */
window.toggleCartDrawer = function (isOpen) {
  if (isOpen) {
    cartDrawerElement.classList.add("active");
    document.body.style.overflow = "hidden"; // Prevent background scroll
  } else {
    cartDrawerElement.classList.remove("active");
    document.body.style.overflow = "";
  }
};

/**
 * Add product action
 * Note: Keeps original string signature compatible: "Brand Name || Rs.XXXX"
 */
window.add = function (id) {
  // Try to find image source from DOM
  const imgElement = document.getElementById(id);
  const imageSrc = imgElement ? imgElement.getAttribute("src") : "images/products-img/women/kurti1.png";
  
  // Parse name and price
  let displayName = id;
  let price = 0;
  
  if (id.includes("|| Rs.")) {
    const parts = id.split("|| Rs.");
    displayName = parts[0].trim();
    price = parseFloat(parts[1].trim()) || 0;
  } else if (id.includes("|| Rs")) {
    const parts = id.split("|| Rs");
    displayName = parts[0].trim();
    price = parseFloat(parts[1].trim()) || 0;
  }
  
  // Clean multiple spaces from display name (e.g. "AKS  Kurta..." -> "AKS Kurta...")
  displayName = displayName.replace(/\s+/g, ' ');

  // Add to cart state array
  const existingItemIndex = cart.findIndex(item => item.id === id);
  if (existingItemIndex > -1) {
    cart[existingItemIndex].quantity += 1;
  } else {
    cart.push({
      id: id,
      name: displayName,
      price: price,
      image: imageSrc,
      quantity: 1
    });
  }

  // Trigger UI changes
  updateCartUI();
  showToast(`Added "${displayName.substring(0, 25)}..." to list!`);
  animateFloatingCartButton();
};

/**
 * Remove single row item from cart
 */
window.removeItem = function (index) {
  if (index > -1 && index < cart.length) {
    const itemName = cart[index].name;
    cart.splice(index, 1);
    updateCartUI();
    showToast(`Removed "${itemName.substring(0, 25)}..." from list`);
  }
};

/**
 * Adjust quantity values (+ / -) in cart list
 */
window.updateQuantity = function (index, change) {
  if (index > -1 && index < cart.length) {
    cart[index].quantity += change;
    
    // Remove if quantity drops to 0
    if (cart[index].quantity <= 0) {
      removeItem(index);
    } else {
      updateCartUI();
    }
  }
};

/**
 * Clear the entire shopping list
 */
window.emptyList = function () {
  cart = [];
  updateCartUI();
  showToast("Your shopping list was cleared!");
};

/**
 * Render cart items and compute pricing totals
 */
function updateCartUI() {
  // Clear container
  cartList.innerHTML = "";
  
  let totalCount = 0;
  let subtotal = 0;
  
  if (cart.length === 0) {
    emptyCartMsg.style.display = "flex";
    btnCheckoutNow.disabled = true;
  } else {
    emptyCartMsg.style.display = "none";
    btnCheckoutNow.disabled = false;
    
    cart.forEach((item, index) => {
      totalCount += item.quantity;
      subtotal += item.price * item.quantity;
      
      // Build row element
      const li = document.createElement("li");
      li.className = "cart-item-row";
      li.innerHTML = `
        <img src="${item.image}" alt="${item.name}" class="cart-item-img">
        <div class="cart-item-details">
          <div class="cart-item-name">${item.name}</div>
          <div class="cart-item-price">₹${(item.price * item.quantity).toLocaleString()}</div>
          <div class="cart-item-controls">
            <div class="quantity-widget">
              <button class="qty-btn" onclick="updateQuantity(${index}, -1)" aria-label="Decrease quantity">−</button>
              <span class="qty-val">${item.quantity}</span>
              <button class="qty-btn" onclick="updateQuantity(${index}, 1)" aria-label="Increase quantity">+</button>
            </div>
            <button class="btn-delete-item" onclick="removeItem(${index})" aria-label="Remove item">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
            </button>
          </div>
        </div>
      `;
      cartList.appendChild(li);
    });
  }
  
  // Set delivery pricing
  // Free delivery above 999, otherwise 99 rupees
  let shipping = 0;
  if (cart.length > 0) {
    shipping = subtotal >= 999 ? 0 : 99;
  }
  
  const grandTotal = subtotal + shipping;
  
  // Update values in DOM
  floatingCartCountBadge.textContent = totalCount;
  cartSubtotalAmount.textContent = `₹${subtotal.toLocaleString()}`;
  cartShippingAmount.textContent = shipping === 0 ? "FREE" : `₹${shipping}`;
  cartTotalAmount.textContent = `₹${grandTotal.toLocaleString()}`;
  
  // Manage shipping notice block
  const shippingNotice = document.getElementById("shipping-notice");
  if (subtotal >= 999) {
    shippingNotice.textContent = "🎉 Congratulations! You unlocked free shipping!";
    shippingNotice.style.backgroundColor = "#e6f7f1";
    shippingNotice.style.color = "#00b074";
  } else if (subtotal > 0) {
    const diff = 999 - subtotal;
    shippingNotice.textContent = `Add ₹${diff} more to unlock free shipping!`;
    shippingNotice.style.backgroundColor = "#fff8e6";
    shippingNotice.style.color = "#ffb800";
  } else {
    shippingNotice.textContent = "Free delivery for orders above ₹999!";
    shippingNotice.style.backgroundColor = "";
    shippingNotice.style.color = "";
  }
}

/**
 * Animate the floating badge count on change
 */
function animateFloatingCartButton() {
  floatingCartButton.classList.add("cart-pulse");
  setTimeout(() => {
    floatingCartButton.classList.remove("cart-pulse");
  }, 500);
}

/**
 * Display toast notification feedback
 */
function showToast(message) {
  // Limit concurrent toasts
  if (toastContainer.children.length >= 3) {
    toastContainer.removeChild(toastContainer.children[0]);
  }
  
  const toast = document.createElement("div");
  toast.className = "toast-message";
  toast.textContent = message;
  toastContainer.appendChild(toast);
  
  // Autoclose after 3 seconds
  setTimeout(() => {
    if (toastContainer.contains(toast)) {
      toastContainer.removeChild(toast);
    }
  }, 3000);
}

/**
 * Checkout logic
 */
window.checkout = function () {
  if (cart.length === 0) return;
  
  // Close drawer
  toggleCartDrawer(false);
  
  // Show order success modal
  successOrderModal.classList.add("active");
  document.body.style.overflow = "hidden";
  
  // Clear cart state
  cart = [];
  updateCartUI();
};

/**
 * Close success order modal popup
 */
window.closeSuccessModal = function () {
  successOrderModal.classList.remove("active");
  document.body.style.overflow = "";
};