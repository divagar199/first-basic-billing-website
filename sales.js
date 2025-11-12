document.addEventListener('DOMContentLoaded', () => {
    // --- STATE ---
    let sales = [];
    let products = [];

    // --- ELEMENT SELECTORS ---
    const kpiTodaySales = document.getElementById('kpi-today-sales');
    const kpiTodayOrders = document.getElementById('kpi-today-orders');
    const kpiWeekSales = document.getElementById('kpi-week-sales');
    const kpiWeekOrders = document.getElementById('kpi-week-orders');
    const kpiMonthSales = document.getElementById('kpi-month-sales');
    const kpiMonthOrders = document.getElementById('kpi-month-orders');
    const kpiTotalSales = document.getElementById('kpi-total-sales');
    const kpiTotalOrders = document.getElementById('kpi-total-orders');

    const salesChartContainer = document.getElementById('sales-chart-container');
    const mostSoldTableBody = document.querySelector('#most-sold-table tbody');
    const recentSalesTableBody = document.querySelector('#recent-sales-table tbody');

    // --- INITIALIZATION ---
    loadData();
    runAnalytics();

    // --- FUNCTIONS ---

    function loadData() {
        sales = JSON.parse(localStorage.getItem('sales')) || [];
        products = JSON.parse(localStorage.getItem('products')) || [];
    }

    function runAnalytics() {
        const now = new Date();
        const todayStart = new Date(now.setHours(0, 0, 0, 0));
        const weekStart = new Date(todayStart);
        weekStart.setDate(weekStart.getDate() - weekStart.getDay()); // Start of Sunday
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

        let todaySales = 0, weekSales = 0, monthSales = 0, totalSales = 0;
        let todayOrders = 0, weekOrders = 0, monthOrders = 0, totalOrders = 0;
        
        const productSalesTally = {};
        const weeklySalesData = [0, 0, 0, 0, 0, 0, 0]; // Sun - Sat

        sales.forEach(sale => {
            const saleDate = new Date(sale.date);
            const saleTotal = parseFloat(sale.total);
            
            totalSales += saleTotal;
            totalOrders++;

            if (saleDate >= monthStart) {
                monthSales += saleTotal;
                monthOrders++;
            }
            if (saleDate >= weekStart) {
                weekSales += saleTotal;
                weekOrders++;
                weeklySalesData[saleDate.getDay()] += saleTotal; // Add to day's total
            }
            if (saleDate >= todayStart) {
                todaySales += saleTotal;
                todayOrders++;
            }

            // Tally products
            sale.items.forEach(item => {
                productSalesTally[item.name] = (productSalesTally[item.name] || 0) + item.quantity;
            });
        });

        // 1. Render KPIs
        kpiTodaySales.textContent = `₹${todaySales.toFixed(2)}`;
        kpiTodayOrders.textContent = `${todayOrders} Orders`;
        kpiWeekSales.textContent = `₹${weekSales.toFixed(2)}`;
        kpiWeekOrders.textContent = `${weekOrders} Orders`;
        kpiMonthSales.textContent = `₹${monthSales.toFixed(2)}`;
        kpiMonthOrders.textContent = `${monthOrders} Orders`;
        kpiTotalSales.textContent = `₹${totalSales.toFixed(2)}`;
        kpiTotalOrders.textContent = `${totalOrders} Orders`;

        // 2. Render Sales Chart (Pure CSS/JS)
        renderWeeklyChart(weeklySalesData);

        // 3. Render Most Sold Table
        renderMostSoldTable(productSalesTally);
        
        // 4. Render Recent Sales Table
        renderRecentSales(sales);
    }

    function renderWeeklyChart(weeklySalesData) {
        salesChartContainer.innerHTML = '';
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const maxSale = Math.max(...weeklySalesData);
        
        if (maxSale === 0) {
            salesChartContainer.innerHTML = '<p style="text-align: center; width: 100%;">No sales data for this week.</p>';
            return;
        }

        days.forEach((day, index) => {
            const saleAmount = weeklySalesData[index];
            const barHeightPercent = (saleAmount / maxSale) * 100;
            const bar = document.createElement('div');
            bar.className = 'chart-bar';
            bar.style.height = `${barHeightPercent}%`;
            bar.innerHTML = `
                <div class="bar-value">₹${saleAmount.toFixed(0)}</div>
                <div class="bar-label">${day}</div>
            `;
            salesChartContainer.appendChild(bar);
        });
    }

    function renderMostSoldTable(productTally) {
        mostSoldTableBody.innerHTML = '';
        const sortedProducts = Object.entries(productTally).sort(([,qtyA], [,qtyB]) => qtyB - qtyA);
        
        if (sortedProducts.length === 0) {
            mostSoldTableBody.innerHTML = '<tr><td colspan="2">No products sold yet.</td></tr>';
            return;
        }

        sortedProducts.slice(0, 10).forEach(([name, quantity]) => {
            const row = `
                <tr>
                    <td>${name}</td>
                    <td>${quantity}</td>
                </tr>
            `;
            mostSoldTableBody.innerHTML += row;
        });
    }

    function renderRecentSales(sales) {
        recentSalesTableBody.innerHTML = '';
        const recentSales = [...sales].reverse().slice(0, 10); // Get last 10

        if (recentSales.length === 0) {
            recentSalesTableBody.innerHTML = '<tr><td colspan="5">No sales found.</td></tr>';
            return;
        }

        recentSales.forEach(sale => {
            const row = `
                <tr>
                    <td>${sale.id}</td>
                    <td>${new Date(sale.date).toLocaleDateString()}</td>
                    <td>${sale.customer.name} (${sale.customer.mobile})</td>
                    <td>₹${sale.total}</td>
                    <td>${sale.items.length}</td>
                </tr>
            `;
            recentSalesTableBody.innerHTML += row;
        });
    }
});