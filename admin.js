document.addEventListener('DOMContentLoaded', () => {
    // --- STATE ---
    let products = [];
    let shopSettings = {};
    let editingProductId = null;

    // --- ELEMENT SELECTORS ---
    const loginOverlay = document.getElementById('admin-login-overlay');
    const loginForm = document.getElementById('admin-login-form');
    const loginError = document.getElementById('login-error');
    const adminContent = document.getElementById('admin-content');
    
    // Tabs
    const tabsContainer = document.querySelector('.tabs');
    const tabContents = document.querySelectorAll('.tab-content');

    // Settings
    const settingsForm = document.getElementById('settings-form');
    const shopNameEl = document.getElementById('shop-name');
    const shopAddressEl = document.getElementById('shop-address');
    const shopPhoneEl = document.getElementById('shop-phone');
    const shopGstEl = document.getElementById('shop-gst');
    const shopUpiEl = document.getElementById('shop-upi');

    // Products
    const productForm = document.getElementById('product-form');
    const productFormTitle = document.getElementById('product-form-title');
    const productIdEl = document.getElementById('product-id');
    const productNameEl = document.getElementById('product-name');
    const productPriceEl = document.getElementById('product-price');
    const productImageEl = document.getElementById('product-image');
    const imagePreviewEl = document.getElementById('image-preview');
    const imageBase64El = document.getElementById('product-image-base64');
    const saveProductBtn = document.getElementById('save-product-btn');
    const cancelEditBtn = document.getElementById('cancel-edit-btn');
    const productsTableBody = document.querySelector('#products-table tbody');

    // Data
    const clearSalesBtn = document.getElementById('clear-sales-btn');
    const resetAllBtn = document.getElementById('reset-all-btn');
    const exportDataBtn = document.getElementById('export-data-btn');

    // --- INITIALIZATION ---
    checkLogin();

    // --- EVENT LISTENERS ---

    // Admin Login
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const password = document.getElementById('admin-password').value;
        // IMPORTANT: This is not secure. A real app needs a backend.
        // Hardcoded password as per prompt.
        if (password === 'admin123') { 
            sessionStorage.setItem('isAdminLoggedIn', 'true');
            loginOverlay.classList.remove('show');
            adminContent.style.display = 'block';
            runAdminBoot(); // Load admin data after login
        } else {
            loginError.style.display = 'block';
        }
    });

    // Tab Navigation
    tabsContainer.addEventListener('click', (e) => {
        if (e.target.classList.contains('tab-link')) {
            // Remove active from all
            tabsContainer.querySelectorAll('.tab-link').forEach(tab => tab.classList.remove('active'));
            tabContents.forEach(content => content.classList.remove('active'));
            
            // Add active to clicked
            e.target.classList.add('active');
            document.getElementById(e.target.dataset.tab).classList.add('active');
        }
    });

    // Save Settings
    settingsForm.addEventListener('submit', (e) => {
        e.preventDefault();
        shopSettings = {
            name: shopNameEl.value,
            address: shopAddressEl.value,
            phone: shopPhoneEl.value,
            gst: shopGstEl.value,
            upi: shopUpiEl.value
        };
        localStorage.setItem('shopSettings', JSON.stringify(shopSettings));
        alert('Settings saved successfully!');
    });

    // Product Image Preview
    productImageEl.addEventListener('change', () => {
        const file = productImageEl.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const base64String = e.target.result;
                imageBase64El.value = base64String;
                imagePreviewEl.src = base64String;
                imagePreviewEl.style.display = 'block';
            };
            reader.readAsDataURL(file);
        }
    });

    // Save/Update Product
    productForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const product = {
            id: editingProductId || `P-${Date.now()}`,
            name: productNameEl.value,
            price: parseFloat(productPriceEl.value).toFixed(2),
            imageBase64: imageBase64El.value
        };

        if (editingProductId) {
            // Update
            const index = products.findIndex(p => p.id === editingProductId);
            products[index] = product;
        } else {
            // Add new
            products.push(product);
        }
        
        localStorage.setItem('products', JSON.stringify(products));
        alert(editingProductId ? 'Product updated!' : 'Product added!');
        resetProductForm();
        renderProductsTable();
    });

    // Cancel Edit
    cancelEditBtn.addEventListener('click', resetProductForm);

    // Product Table Actions (Edit/Delete)
    productsTableBody.addEventListener('click', (e) => {
        const editBtn = e.target.closest('.edit-product-btn');
        const deleteBtn = e.target.closest('.delete-product-btn');

        if (editBtn) {
            const productId = editBtn.dataset.id;
            startEditProduct(productId);
        }
        if (deleteBtn) {
            const productId = deleteBtn.dataset.id;
            if (confirm('Are you sure you want to delete this product?')) {
                deleteProduct(productId);
            }
        }
    });

    // Data Management Buttons
    clearSalesBtn.addEventListener('click', () => {
        if (confirm('DANGER: This will delete ALL sales history. Are you sure?')) {
            localStorage.removeItem('sales');
            alert('All sales data has been cleared.');
        }
    });

    resetAllBtn.addEventListener('click', () => {
        if (confirm('DANGER: This will delete ALL sales, products, and settings. Are you sure?')) {
            localStorage.clear();
            sessionStorage.clear();
            alert('Factory Reset Complete. Logging out.');
            location.reload();
        }
    });
    
    exportDataBtn.addEventListener('click', () => {
        const allData = {
            products: localStorage.getItem('products'),
            sales: localStorage.getItem('sales'),
            settings: localStorage.getItem('shopSettings')
        };
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(allData, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", `teakadai_backup_${new Date().toISOString().split('T')[0]}.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
        alert('Data backup exported!');
    });


    // --- FUNCTIONS ---

    function checkLogin() {
        if (sessionStorage.getItem('isAdminLoggedIn') === 'true') {
            loginOverlay.classList.remove('show');
            adminContent.style.display = 'block';
            runAdminBoot();
        } else {
            loginOverlay.classList.add('show');
            adminContent.style.display = 'none';
        }
    }
    
    // Runs after successful login
    function runAdminBoot() {
        loadSettings();
        loadProducts();
    }

    function loadSettings() {
        shopSettings = JSON.parse(localStorage.getItem('shopSettings')) || { name: "teakadai" };
        shopNameEl.value = shopSettings.name || "teakadai";
        shopAddressEl.value = shopSettings.address || "";
        shopPhoneEl.value = shopSettings.phone || "";
        shopGstEl.value = shopSettings.gst || "";
        shopUpiEl.value = shopSettings.upi || "";
    }

    function loadProducts() {
        products = JSON.parse(localStorage.getItem('products')) || [];
        renderProductsTable();
    }

    function renderProductsTable() {
        productsTableBody.innerHTML = '';
        if (products.length === 0) {
            productsTableBody.innerHTML = '<tr><td colspan="4">No products found.</td></tr>';
            return;
        }
        products.forEach(product => {
            const imgSrc = product.imageBase64 || 'https://placehold.co/60x60/eee/ccc?text=No+Img';
            const row = `
                <tr>
                    <td><img src="${imgSrc}" alt="${product.name}" class="product-image-thumb"></td>
                    <td>${product.name}</td>
                    <td>₹${product.price}</td>
                    <td class="actions">
                        <button class="btn btn-warning btn-sm edit-product-btn" data-id="${product.id}"><i class="fas fa-edit"></i></button>
                        <button class="btn btn-danger btn-sm delete-product-btn" data-id="${product.id}"><i class="fas fa-trash"></i></button>
                    </td>
                </tr>
            `;
            productsTableBody.innerHTML += row;
        });
    }

    function resetProductForm() {
        editingProductId = null;
        productForm.reset();
        imagePreviewEl.style.display = 'none';
        imagePreviewEl.src = '';
        imageBase64El.value = '';
        productFormTitle.textContent = 'Add New Product';
        saveProductBtn.textContent = 'Save Product';
        cancelEditBtn.style.display = 'none';
    }

    function startEditProduct(productId) {
        const product = products.find(p => p.id === productId);
        if (!product) return;

        editingProductId = productId;
        productFormTitle.textContent = 'Edit Product';
        saveProductBtn.textContent = 'Update Product';
        cancelEditBtn.style.display = 'inline-block';

        productIdEl.value = product.id;
        productNameEl.value = product.name;
        productPriceEl.value = product.price;
        imageBase64El.value = product.imageBase64 || '';
        
        if (product.imageBase64) {
            imagePreviewEl.src = product.imageBase64;
            imagePreviewEl.style.display = 'block';
        } else {
            imagePreviewEl.style.display = 'none';
        }
        
        window.scrollTo(0, 0); // Scroll to top
    }

    function deleteProduct(productId) {
        products = products.filter(p => p.id !== productId);
        localStorage.setItem('products', JSON.stringify(products));
        alert('Product deleted!');
        renderProductsTable();
    }
});