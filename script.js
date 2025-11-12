document.addEventListener('DOMContentLoaded', () => {
    let cart = [];

    // --- Element Selectors ---
    const productGrid = document.querySelector('.product-grid');
    const cartItemsContainer = document.getElementById('cart-items');
    const cartEmptyMsg = document.getElementById('cart-empty-msg');
    const cartTotalEl = document.getElementById('cart-total');
    const checkoutBtn = document.getElementById('checkout-btn');
    const mobileInput = document.getElementById('customer-mobile');
    
    // Modal Elements
    const modalOverlay = document.getElementById('invoice-modal');
    const modalCloseBtn = document.getElementById('modal-close-btn');
    const printBtn = document.getElementById('print-invoice-btn');
    const whatsappBtn = document.getElementById('whatsapp-invoice-btn');
    
    // Invoice Content Elements
    const invoiceCustomerDetails = document.getElementById('invoice-customer-details');
    const invoiceItemsList = document.getElementById('invoice-items-list');
    const invoiceTotalSummary = document.getElementById('invoice-total-summary');
    const paymentAmountDisplay = document.getElementById('payment-amount-display');


    // --- Event Listeners ---

    // 1. Add to Cart (Event Delegation)
    productGrid.addEventListener('click', (e) => {
        if (e.target.classList.contains('add-to-cart-btn')) {
            const card = e.target.closest('.product-card');
            const name = card.dataset.name;
            const price = parseFloat(card.dataset.price);
            addToCart(name, price);
        }
    });

    // 2. Update Cart (Quantity/Remove) (Event Delegation)
    cartItemsContainer.addEventListener('click', (e) => {
        const name = e.target.dataset.name;
        if (!name) return;
        
        if (e.target.classList.contains('qty-add')) {
            updateQuantity(name, 1);
        } else if (e.target.classList.contains('qty-sub')) {
            updateQuantity(name, -1);
        } else if (e.target.classList.contains('remove-btn')) {
            removeFromCart(name);
        }
    });
    
    // 3. Check Mobile Input to Enable Button
    mobileInput.addEventListener('input', updateCheckoutButtonState);

    // 4. Show Invoice Modal
    checkoutBtn.addEventListener('click', () => {
        const mobile = mobileInput.value;
        // Basic 10-digit validation
        if (!/^\d{10}$/.test(mobile)) {
            alert('Please enter a valid 10-digit mobile number.');
            return;
        }
        generateInvoice(mobile);
        modalOverlay.classList.add('show');
    });
    
    // 5. Close Invoice Modal
    modalCloseBtn.addEventListener('click', () => modalOverlay.classList.remove('show'));
    modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) {
            modalOverlay.classList.remove('show');
        }
    });
    
    // 6. Print/Download Invoice
    printBtn.addEventListener('click', () => {
        // This uses the browser's print dialog, which has a "Save as PDF" option
        window.print();
    });
    
    // 7. Send to WhatsApp
    whatsappBtn.addEventListener('click', () => {
        const mobile = "7550342194"; // Your (shop's) number
        let message = "Hello teakadai, I have just made a payment for the following order:\n\n";
        cart.forEach(item => {
            message += `* ${item.name} (x${item.quantity}) - ₹${(item.price * item.quantity).toFixed(2)}\n`;
        });
        message += `\n*TOTAL: ₹${getCartTotal().toFixed(2)}*`;
        message += `\n\nMy mobile number is: ${mobileInput.value}`;
        
        const whatsappLink = `https://wa.me/91${mobile}?text=${encodeURIComponent(message)}`;
        window.open(whatsappLink, '_blank');
    });

    // --- Cart Functions ---

    function addToCart(name, price) {
        const existingItem = cart.find(item => item.name === name);
        if (existingItem) {
            existingItem.quantity++;
        } else {
            cart.push({ name, price, quantity: 1 });
        }
        updateCartDisplay(name, true); // Pass 'true' to indicate an update
    }
    
    function updateQuantity(name, change) {
        const item = cart.find(item => item.name === name);
        if (item) {
            item.quantity += change;
            if (item.quantity <= 0) {
                removeFromCart(name);
            } else {
                updateCartDisplay(name, true); // Pass 'true' to indicate an update
            }
        }
    }
    
    function removeFromCart(name) {
        cart = cart.filter(item => item.name !== name);
        updateCartDisplay();
    }

    function getCartTotal() {
        return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
    }

    function updateCartDisplay(updatedItemName, isUpdate) {
        if (cart.length === 0) {
            cartItemsContainer.innerHTML = '';
            cartEmptyMsg.style.display = 'block';
        } else {
            cartEmptyMsg.style.display = 'none';
            cartItemsContainer.innerHTML = cart.map(item => `
                <div class="cart-item" data-name="${item.name}">
                    <div class="cart-item-details">
                        <span>${item.name}</span>
                        <span class="cart-item-price">₹${item.price.toFixed(2)} x ${item.quantity}</span>
                    </div>
                    <div class="cart-item-actions">
                        <button class="quantity-btn qty-sub" data-name="${item.name}">-</button>
                        <span>${item.quantity}</span>
                        <button class="quantity-btn qty-add" data-name="${item.name}">+</button>
                        <button class="remove-btn" data-name="${item.name}">&times;</button>
                    </div>
                </div>
            `).join('');

            // NEW: Add flash animation
            if (isUpdate && updatedItemName) {
                const itemElement = cartItemsContainer.querySelector(`.cart-item[data-name="${updatedItemName}"]`);
                if (itemElement) {
                    itemElement.classList.add('updated');
                    // Remove class after animation finishes
                    setTimeout(() => {
                        itemElement.classList.remove('updated');
                    }, 600);
                }
            }
        }
        
        const total = getCartTotal();
        cartTotalEl.textContent = `₹ ${total.toFixed(2)}`;
        updateCheckoutButtonState();
    }
    
    function updateCheckoutButtonState() {
        if (cart.length > 0 && /^\d{10}$/.test(mobileInput.value)) {
            checkoutBtn.disabled = false;
        } else {
            checkoutBtn.disabled = true;
        }
    }
    
    // --- Invoice Functions ---
    
    function generateInvoice(mobile) {
        const total = getCartTotal().toFixed(2);
        
        // 1. Set Customer Mobile
        invoiceCustomerDetails.innerHTML = `<strong>Customer Mobile:</strong> ${mobile}`;
        
        // 2. Set Items List
        invoiceItemsList.innerHTML = cart.map(item => `
            <div class="invoice-line-item">
                <span>${item.name} (x${item.quantity})</span>
                <span>₹${(item.price * item.quantity).toFixed(2)}</span>
            </div>
        `).join('');
        
        // 3. Set Total
        invoiceTotalSummary.innerHTML = `
            <span>TOTAL:</span>
            <span>₹${total}</span>
        `;
        
        // 4. Set Payment Amount Display
        paymentAmountDisplay.textContent = `₹${total}`;
    }
    
    // Initial call to set up cart
    updateCartDisplay();
});