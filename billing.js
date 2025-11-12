document.addEventListener('DOMContentLoaded', () => {
    // --- STATE ---
    let cart = [];
    let products = [];
    let shopSettings = {};
    let currentCustomer = {};
    let currentSale = null; // <-- ADD THIS LINE to store the sale data

    // --- ELEMENT SELECTORS ---
    const customerNameEl = document.getElementById('customer-name');
    const customerMobileEl = document.getElementById('customer-mobile');
    const productSelectEl = document.getElementById('product-select');
    const quantityEl = document.getElementById('product-quantity');
    const addProductForm = document.getElementById('add-product-form');
    const cartItemsEl = document.getElementById('cart-items');
    const cartEmptyMsg = document.querySelector('.cart-empty-msg');
    const subtotalEl = document.getElementById('summary-subtotal');
    const taxEl = document.getElementById('summary-tax');
    const totalEl = document.getElementById('summary-total');
    const generateInvoiceBtn = document.getElementById('generate-invoice-btn');

    // Payment Modal
    const paymentModal = document.getElementById('payment-modal');
    const qrContainer = document.getElementById('qr-code-container');
    const qrTotalAmount = document.getElementById('qr-total-amount');
    const shopUpiIdEl = document.getElementById('shop-upi-id');
    const sendRequestBtn = document.getElementById('send-payment-request-btn');
    const simulatePaymentBtn = document.getElementById('simulate-payment-btn');

    // Invoice Modal
    const invoiceModal = document.getElementById('invoice-modal');
    const printBtn = document.getElementById('print-invoice-btn');
    const whatsappBtn = document.getElementById('whatsapp-invoice-btn');

    // --- INITIALIZATION ---
    loadDataFromStorage();
    populateProductSelect();
    updateCartDisplay();
    setupModalClosers(); // This function is being fixed

    // --- EVENT LISTENERS ---
    
    // Enable "Generate Invoice" button when mobile is valid
    customerMobileEl.addEventListener('input', () => {
        if (/^\d{10}$/.test(customerMobileEl.value) && cart.length > 0) {
            generateInvoiceBtn.disabled = false;
        } else {
            generateInvoiceBtn.disabled = true;
        }
    });

    // Add product to cart
    addProductForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const productId = productSelectEl.value;
        const quantity = parseInt(quantityEl.value);
        if (!productId || quantity <= 0) return;

        const product = products.find(p => p.id === productId);
        if (product) {
            addToCart(product, quantity);
        }
        quantityEl.value = "1";
        productSelectEl.value = "";
    });

    // Remove from cart (Event Delegation)
    cartItemsEl.addEventListener('click', (e) => {
        if (e.target.classList.contains('remove-from-cart-btn')) {
            const productId = e.target.dataset.id;
            removeFromCart(productId);
        }
    });

    // Main Billing Flow
    // 1. "Generate Invoice" button clicked
    generateInvoiceBtn.addEventListener('click', () => {
        currentCustomer = {
            name: customerNameEl.value || "Walk-in Customer",
            mobile: customerMobileEl.value
        };
        
        const total = parseFloat(totalEl.textContent.replace('₹', ''));
        qrTotalAmount.textContent = `Total: ₹${total.toFixed(2)}`;
        shopUpiIdEl.textContent = shopSettings.upi || "N/A";
        
        generateDynamicQR(total);
        simulatePaymentBtn.style.display = 'none'; // Hide "Mark as Paid"
        paymentModal.classList.add('show');
    });

    // 2. "Send Payment Request" (SMS Simulation)
    sendRequestBtn.addEventListener('click', () => {
        // This is the exact alert text you requested
        alert(`Payment request sent to customer via number ${shopSettings.phone || '7550342194'}.`);
        simulatePaymentBtn.style.display = 'block'; // Show "Mark as Paid"
    });

    // 3. "Mark as Paid" (Payment Simulation)
    simulatePaymentBtn.addEventListener('click', () => {
        // This is the exact alert text you requested
        alert("Payment completed. Invoice sent to customer’s WhatsApp.");
        
        // const sale = saveSaleToStorage(); // <-- This was the old code
        currentSale = saveSaleToStorage(); // <-- Assign the sale to the new variable
        
        // generatePrintableInvoice(sale); // <-- This was the old code
        generatePrintableInvoice(currentSale); // <-- Use the new variable
        
        paymentModal.classList.remove('show');
        invoiceModal.classList.add('show');
        
        // Reset the form for the next customer
        resetBillingForm();
    });

    // 4. Print Invoice
    printBtn.addEventListener('click', () => {
        window.print();
    });

    // 5. Send WhatsApp Invoice
    whatsappBtn.addEventListener('click', () => {
        // --- THIS ENTIRE FUNCTION IS REBUILT ---
        
        if (!currentSale) {
            alert('Error: No sale data found to send.');
            return;
        }

        // --- Build the Text-Based POS Invoice ---
        let message = `*INVOICE FROM ${shopSettings.name.toUpperCase()}*\n\n`;
        message += `Hi ${currentSale.customer.name},\nThank you for your purchase!\n\n`;
        message += `*Invoice ID:* ${currentSale.id}\n`;
        message += `*Date:* ${new Date(currentSale.date).toLocaleString()}\n\n`;
        message += `*--- ITEMS ---*\n`;

        currentSale.items.forEach(item => {
            message += `${item.name} (x${item.quantity}) - ₹${(item.quantity * item.price).toFixed(2)}\n`;
        });
        
        message += `\n*--- SUMMARY ---*\n`;
        message += `Subtotal: ₹${currentSale.subtotal}\n`;
        message += `Tax (5%): ₹${currentSale.tax}\n`;
        message += `*Grand Total: ₹${currentSale.total}*\n\n`;
        message += `Thank you, visit again!`;
        // --- End of POS Invoice Build ---

        const whatsappLink = `https://wa.me/${currentSale.customer.mobile}?text=${encodeURIComponent(message)}`;
        
        // This will open in the same tab, avoiding pop-up blockers.
        window.location.href = whatsappLink;
    });

    // --- FUNCTIONS ---

    function loadDataFromStorage() {
        products = JSON.parse(localStorage.getItem('products')) || [];
        shopSettings = JSON.parse(localStorage.getItem('shopSettings')) || {
            name: "teakadai",
            address: "123 Tea Road, Coimbatore",
            phone: "7550342194",
            gst: "N/A",
            upi: "divagar.m199@okicici" // Default UPI
        };
    }

    function populateProductSelect() {
        if (products.length === 0) {
            productSelectEl.innerHTML = '<option value="">Please add products in Admin</option>';
            return;
        }
        productSelectEl.innerHTML = '<option value="">Select a product...</option>';
        products.forEach(product => {
            const option = document.createElement('option');
            option.value = product.id;
            option.textContent = `${product.name} - ₹${product.price}`;
            productSelectEl.appendChild(option);
        });
    }

    function addToCart(product, quantity) {
        const existingItem = cart.find(item => item.id === product.id);
        if (existingItem) {
            existingItem.quantity += quantity;
        } else {
            cart.push({ ...product, quantity });
        }
        updateCartDisplay();
    }

    function removeFromCart(productId) {
        cart = cart.filter(item => item.id !== productId);
        updateCartDisplay();
    }

    function updateCartDisplay() {
        if (cart.length === 0) {
            cartItemsEl.innerHTML = '';
            cartEmptyMsg.style.display = 'block';
        } else {
            cartEmptyMsg.style.display = 'none';
            cartItemsEl.innerHTML = cart.map(item => `
                <div class="cart-item">
                    <div class="cart-item-details">
                        <span class="name">${item.name}</span>
                        <span class="price">${item.quantity} x ₹${item.price}</span>
                    </div>
                    <div class="cart-item-actions">
                        <span>₹${(item.quantity * item.price).toFixed(2)}</span>
                        <button class="remove-from-cart-btn" data-id="${item.id}">&times;</button>
                    </div>
                </div>
            `).join('');
        }
        
        // Update Totals
        const subtotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
        const tax = subtotal * 0.05; // 5% GST
        const total = subtotal + tax;

        subtotalEl.textContent = `₹${subtotal.toFixed(2)}`;
        taxEl.textContent = `₹${tax.toFixed(2)}`;
        totalEl.textContent = `₹${total.toFixed(2)}`;

        // Enable/Disable button
        if (cart.length > 0 && /^\d{10}$/.test(customerMobileEl.value)) {
            generateInvoiceBtn.disabled = false;
        } else {
            generateInvoiceBtn.disabled = true;
        }
    }

    function generateDynamicQR(total) {
        if (!shopSettings.upi) {
            qrContainer.innerHTML = "<p>UPI ID not set in Admin.</p>";
            return;
        }
        
        qrContainer.innerHTML = '<div class="loader"></div>';
        const upiString = `upi://pay?pa=${shopSettings.upi}&pn=${encodeURIComponent(shopSettings.name)}&am=${total.toFixed(2)}&cu=INR`;
        const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(upiString)}`;
        
        const img = new Image();
        img.src = qrApiUrl;
        img.onload = () => {
            qrContainer.innerHTML = '';
            qrContainer.appendChild(img);
        };
        img.onerror = () => {
            qrContainer.innerHTML = "<p>Error loading QR code.</p>";
        };
    }
    
    function saveSaleToStorage() {
        const sales = JSON.parse(localStorage.getItem('sales')) || [];
        const subtotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
        const tax = subtotal * 0.05;
        const total = subtotal + tax;

        const newSale = {
            id: `INV-${Date.now()}`,
            date: new Date().toISOString(),
            customer: currentCustomer,
            items: cart,
            subtotal: subtotal.toFixed(2),
            tax: tax.toFixed(2),
            total: total.toFixed(2)
        };
        sales.push(newSale);
        localStorage.setItem('sales', JSON.stringify(sales));
        return newSale;
    }

    function generatePrintableInvoice(sale) {
        // Shop Details
        document.getElementById('invoice-shop-name').textContent = shopSettings.name || 'teakadai';
        document.getElementById('invoice-shop-address').textContent = shopSettings.address || 'N/A';
        document.getElementById('invoice-shop-phone').textContent = shopSettings.phone || 'N/A';
        document.getElementById('invoice-shop-gst').textContent = shopSettings.gst || 'N/A';
        
        // Customer & Invoice Details
        document.getElementById('invoice-customer-name').textContent = sale.customer.name;
        document.getElementById('invoice-customer-mobile').textContent = sale.customer.mobile;
        document.getElementById('invoice-id').textContent = sale.id;
        document.getElementById('invoice-date').textContent = new Date(sale.date).toLocaleString();

        // Items Table
        document.getElementById('invoice-items-table').innerHTML = sale.items.map((item, index) => `
            <tr>
                <td>${index + 1}</td>
                <td>${item.name}</td>
                <td>${item.quantity}</td>
                <td>₹${item.price}</td>
                <td>₹${(item.quantity * item.price).toFixed(2)}</td>
            </tr>
        `).join('');

        // Footer Totals
        document.getElementById('invoice-subtotal').textContent = `₹${sale.subtotal}`;
        document.getElementById('invoice-tax').textContent = `₹${sale.tax}`;
        document.getElementById('invoice-total').textContent = `₹${sale.total}`;
    }
    
    function resetBillingForm() {
        cart = [];
        currentCustomer = {};
        customerNameEl.value = "";
        customerMobileEl.value = "";
        updateCartDisplay();
    }

    // --- BUG FIX: This function is rewritten to be more reliable ---
    function setupModalClosers() {
        // 1. Handle all close buttons
        document.querySelectorAll('.modal-close-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                // Find the modal ID from the button's data-target
                const modalId = btn.dataset.target;
                if (modalId) {
                    document.querySelector(modalId).classList.remove('show');
                } else {
                    // Fallback: just find the closest modal overlay and close it
                    btn.closest('.modal-overlay').classList.remove('show');
                }
            });
        });

        // 2. Handle all overlay clicks (to close when clicking *outside* the box)
        document.querySelectorAll('.modal-overlay').forEach(overlay => {
            overlay.addEventListener('click', (e) => {
                // If the click is on the overlay itself (not a child element like the modal content)
                if (e.target === overlay) {
                    overlay.classList.remove('show');
                }
            });
        });
    }
    // --- End of Bug Fix ---
});