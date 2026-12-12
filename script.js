
let products = [
    {sku:"GL001", name:"Organic Turmeric Powder", cost:78, price:149, stock:320, demand:"high"},
    {sku:"GL002", name:"Organic Jaggery Powder", cost:62, price:99, stock:540, demand:"medium"},
    {sku:"GL003", name:"Cold Pressed Groundnut Oil", cost:235, price:399, stock:150, demand:"low"},
    {sku:"GL004", name:"Organic Moong Dal", cost:128, price:169, stock:410, demand:"medium"},
    {sku:"GL005", name:"Raw Forest Honey", cost:140, price:349, stock:95, demand:"high"},
    {sku:"GL006", name:"Organic Brown Rice", cost:82, price:145, stock:600, demand:"medium"},
    {sku:"GL007", name:"A2 Cow Ghee", cost:520, price:749, stock:70, demand:"high"},
    {sku:"GL008", name:"Organic Rolled Oats", cost:70, price:189, stock:260, demand:"low"}
];


// Load saved products from Local Storage

try {
    const savedProducts = localStorage.getItem("pricePulseProducts");

    if (savedProducts !== null) {
        const parsedProducts = JSON.parse(savedProducts);

        if (
            Array.isArray(parsedProducts) &&
            parsedProducts.every(p =>
                p &&
                typeof p.sku === "string" &&
                typeof p.name === "string" &&
                Number.isFinite(p.cost) &&
                Number.isFinite(p.price) &&
                Number.isInteger(p.stock) &&
                p.cost >= 0 &&
                p.price > 0 &&
                p.stock >= 0
            )
        ) {
            products = parsedProducts;
        }
    }
} catch (error) {
    console.error("Unable to load saved products:", error);
}

// Save products to Local Storage

function saveProducts() {
    try {
        localStorage.setItem(
            "pricePulseProducts",
            JSON.stringify(products)
        );
    } catch (error) {
        alert("Unable to save products in browser storage.");
        console.error(error);
    }
}


function showSmartPricing() {
    products.forEach(product => {
        const result = calculateSmartPricing(product);

        console.log({
            product: product.name,
            currentPrice: product.price,
            recommendedPrice: result.recommendedPrice,
            profitMargin: result.profitMargin + "%",
            lowMarginAlert: result.lowMargin,
            reason: result.reason
        });
    });
}


function getMargin(product) {
    return ((product.price - product.cost) / product.price) * 100;
}

function getSafePrice(product) {
    return product.cost / 0.8;
}

function renderDashboard() {
    saveProducts();

    const totalStock = products.reduce(
        (sum, p) => sum + p.stock, 0
    );

    const averageMargin = products.length
        ? products.reduce((sum, p) => sum + getMargin(p), 0) / products.length
        : 0;

    const lowMargin = products.filter(
        p => getMargin(p) < 20
    ).length;

    document.getElementById("totalProducts").textContent = products.length;
    document.getElementById("totalStock").textContent = totalStock;
    document.getElementById("avgMargin").textContent =
        averageMargin.toFixed(1) + "%";
    document.getElementById("lowMargin").textContent = lowMargin;

    renderProducts();
    renderInsights();
}

function renderProducts(filter = "") {
    const table = document.getElementById("productTable");

    const filtered = products.filter(p =>
        p.name.toLowerCase().includes(filter.toLowerCase())
    );

    table.innerHTML = filtered.map(p => {
        const margin = getMargin(p);
        const safePrice = getSafePrice(p);

        return `
            <tr>
                <td>${p.name}</td>
                <td>₹${p.cost.toFixed(2)}</td>
                <td>₹${p.price.toFixed(2)}</td>
                <td>${p.stock}</td>
                <td class="${margin < 20 ? 'warning' : 'price'}">
                    ${margin.toFixed(1)}%
                </td>
                <td>₹${safePrice.toFixed(2)}</td>
    
<td>
    <button class="edit-btn"
        data-sku="${encodeURIComponent(p.sku)}">
        Edit
    </button>

    <button class="delete-btn"
        data-sku="${encodeURIComponent(p.sku)}">
        Delete
    </button>
</td>

            </tr>
        `;
    }).join("");
}

function renderInsights() {
    const box = document.getElementById("insights");

    box.innerHTML = products.map(p => {
        const margin = getMargin(p);
        const safePrice = getSafePrice(p);

        if (margin < 20) {
            return `
                <div class="insight">
                    <strong>⚠️ ${p.name}</strong>
                    <p>Current margin is ${margin.toFixed(1)}%.
                    Suggested minimum safe price: ₹${safePrice.toFixed(2)}.</p>
                </div>
            `;
        }

        return `
            <div class="insight">
                <strong>✓ ${p.name}</strong>
                <p>Current gross margin is ${margin.toFixed(1)}%.
                It meets the 20% minimum margin rule.</p>
            </div>
        `;
    }).join("");
}

// Search products
document.getElementById("searchInput").addEventListener(
    "input", function() {
        renderProducts(this.value);
    }
);

// CSV upload
document.getElementById("csvFile").addEventListener(
    "change", function(event) {
        const file = event.target.files[0];

        if (!file) return;

        const reader = new FileReader();

        reader.onload = function(e) {
            try {
                const lines = e.target.result.trim().split(/\r?\n/);
                const headers = lines[0].split(",").map(h => h.trim());

                const required = [
                    "sku", "product_name", "cost_inr",
                    "current_price_inr", "stock_units"
                ];

                if (!required.every(h => headers.includes(h))) {
                    throw new Error("CSV columns do not match the required format.");
                }

                const index = Object.fromEntries(
                    headers.map((h, i) => [h, i])
                );

                const imported = lines.slice(1)
                    .filter(line => line.trim())
                    .map(line => {
                        const values = line.split(",").map(v => v.trim());

                        return {
                            sku: values[index.sku],
                            name: values[index.product_name],
                            cost: Number(values[index.cost_inr]),
                            price: Number(values[index.current_price_inr]),
                            stock: Number(values[index.stock_units])
                        };
                    });

                if (!imported.length || imported.some(p =>
                    !p.name || !Number.isFinite(p.cost) ||
                    !Number.isFinite(p.price) ||
                    !Number.isFinite(p.stock) ||
                    p.cost < 0 || p.price <= 0 || p.stock < 0
                )) {
                    throw new Error("Invalid or empty product data.");
                }

                products = imported;
                renderDashboard();

                document.getElementById("uploadMessage").textContent =
                    "Successfully imported " + products.length + " products!";

            } catch (error) {
                document.getElementById("uploadMessage").textContent =
                    "Upload failed: " + error.message;
            }
        };

        reader.readAsText(file);
    }
);

// Add New Product Functionality

document.getElementById("productForm").addEventListener(
    "submit", function(event) {

        event.preventDefault();

        const sku = document.getElementById("sku").value.trim();
        const name = document.getElementById("productName").value.trim();
        const cost = Number(document.getElementById("cost").value);
        const price = Number(document.getElementById("price").value);
        const stock = Number(document.getElementById("stock").value);

        const message = document.getElementById("formMessage");

        // Validate product details
        if (!sku || !name || cost < 0 || price <= 0 ||
            stock < 0 || !Number.isInteger(stock) ||
            !Number.isFinite(cost) ||
            !Number.isFinite(price)) {

            message.textContent = "Please enter valid product details.";
            return;
        }

        // Check duplicate SKU
        if (products.some(p => p.sku.toLowerCase() === sku.toLowerCase())) {
            message.textContent = "This SKU already exists!";
            return;
        }

        // Add product
        products.push({
            sku: sku,
            name: name,
            cost: cost,
            price: price,
            stock: stock
        });

        // Update dashboard
        renderDashboard();

        // Reset form
        this.reset();

        message.textContent = "Product added successfully!";
        message.style.color = "green";
    }
);

// Start dashboard
renderDashboard();

// Delete Product Functionality

 // Edit Product Functionality

document.getElementById("productTable").addEventListener(
    "click", function(event) {

        if (!event.target.classList.contains("edit-btn")) {
            return;
        }

        const sku = decodeURIComponent(
            event.target.dataset.sku
        );

        const product = products.find(p => p.sku === sku);

        if (!product) return;

        const newCost = prompt("Enter new cost price:", product.cost);
        if (newCost === null) return;

        const newPrice = prompt("Enter new selling price:", product.price);
        if (newPrice === null) return;

        const newStock = prompt("Enter new stock:", product.stock);
        if (newStock === null) return;

        const cost = Number(newCost);
        const price = Number(newPrice);
        const stock = Number(newStock);

        if (
            newCost.trim() === "" ||
            newPrice.trim() === "" ||
            newStock.trim() === "" ||
            !Number.isFinite(cost) ||
            !Number.isFinite(price) ||
            !Number.isInteger(stock) ||
            cost < 0 || price <= 0 || stock < 0
        ) {
            alert("Please enter valid product details!");
            return;
        }

        product.cost = cost;
        product.price = price;
        product.stock = stock;

        renderDashboard();

        alert("Product updated successfully!");
    }
);

document.getElementById("productTable").addEventListener(
    "click", function(event) {

        if (event.target.classList.contains("delete-btn")) {

            const sku = decodeURIComponent(
                event.target.dataset.sku
            );

            const confirmDelete = confirm(
                "Are you sure you want to delete this product?"
            );

            if (confirmDelete) {

                products = products.filter(
                    p => p.sku !== sku
                );

                renderDashboard();
            }
        }
    }
);

// Download Product Data as CSV

document.getElementById("downloadCSV").addEventListener(
    "click", function() {

        if (products.length === 0) {
            alert("No products available to download!");
            return;
        }

        const headers = [
            "sku",
            "product_name",
            "cost_inr",
            "current_price_inr",
            "stock_units"
        ];

        const rows = products.map(p => [
            p.sku,
            p.name,
            p.cost,
            p.price,
            p.stock
        ]);

        // Escape CSV values
        const escapeCSV = value =>
            `"${String(value).replace(/"/g, '""')}"`;

        const csvContent = [
            headers.join(","),
            ...rows.map(row => row.map(escapeCSV).join(","))
        ].join("\r\n");

        const blob = new Blob(
            ["\uFEFF" + csvContent],
            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = url;
        link.download = "Price_Pulse_Products.csv";

        link.click();

        URL.revokeObjectURL(url);

        alert("Product CSV downloaded successfully!");
    }
);

function calculateSmartPricing(product) {
    let recommendedPrice = product.price;
    let reason = [];

    const profitMargin =
        ((product.price - product.cost) / product.price) * 100;

    // Demand-based pricing
    if (product.demand === "high") {
        recommendedPrice *= 1.05;
        reason.push("High demand");
    }

    if (product.demand === "low") {
        recommendedPrice *= 0.95;
        reason.push("Low demand");
    }

    // Stock-based pricing
    if (product.stock < 50) {
        recommendedPrice *= 1.05;
        reason.push("Low stock");
    } else if (product.stock > 500) {
        recommendedPrice *= 0.97;
        reason.push("High stock");
    }

    // Low margin alert
    const lowMargin = profitMargin < 15;

    return {
        recommendedPrice: Math.round(recommendedPrice),
        profitMargin: profitMargin.toFixed(2),
        lowMargin,
        reason: reason.length
            ? reason.join(", ")
            : "Normal pricing"
    };
}


function renderPricingDashboard() {
    const tableBody = document.getElementById("pricingTableBody");

    if (!tableBody) return;

    tableBody.innerHTML = "";

    products.forEach((product, index) => {
        const result = calculateSmartPricing(product);

        const row = document.createElement("tr");

        const status = result.lowMargin
            ? "Low Margin"
            : "Healthy";

        row.innerHTML = `
            <td>${product.name}</td>
            <td>₹${product.price}</td>
            <td>₹${result.recommendedPrice}</td>
            <td>${result.profitMargin}%</td>
            <td>${status}</td>
            <td>
                <button onclick="applyRecommendedPrice(${index})">
                    Apply Price
                </button>
            </td>
        `;

        tableBody.appendChild(row);
    });
}

function applyRecommendedPrice(index) {
    const product = products[index];

    if (!product) return;

    const result = calculateSmartPricing(product);

    product.price = result.recommendedPrice;

    saveProducts();

    renderDashboard();
    renderPricingDashboard();

    alert("Recommended price applied successfully!");
}
renderPricingDashboard();

function renderProfitAnalytics() {

    const investment = products.reduce(
        (sum, p) => sum + (p.cost * p.stock), 0
    );

    const revenue = products.reduce(
        (sum, p) => sum + (p.price * p.stock), 0
    );

    const profit = revenue - investment;

    const stock = products.reduce(
        (sum, p) => sum + p.stock, 0
    );

    document.getElementById("totalInvestment").textContent =
        "₹" + investment.toLocaleString("en-IN");

    document.getElementById("expectedRevenue").textContent =
        "₹" + revenue.toLocaleString("en-IN");

    document.getElementById("potentialProfit").textContent =
        "₹" + profit.toLocaleString("en-IN");

    document.getElementById("totalStockUnits").textContent =
        stock.toLocaleString("en-IN");
}
renderProfitAnalytics();

function renderProfitCharts() {

    const profitChart = document.getElementById("profitChart");
    const stockChart = document.getElementById("stockChart");

    if (!profitChart || !stockChart) return;

    profitChart.innerHTML = "";
    stockChart.innerHTML = "";

    const productData = products.map(product => ({
        name: product.name,
        profit: (product.price - product.cost) * product.stock,
        stock: product.stock
    }));

    const maxProfit = Math.max(
        1,
        ...productData.map(p => p.profit)
    );

    const maxStock = Math.max(
        1,
        ...productData.map(p => p.stock)
    );

    // Profit Chart
    productData.forEach(product => {

        const percentage =
            (product.profit / maxProfit) * 100;

        const item = document.createElement("div");
        item.className = "chart-item";

        const label = document.createElement("p");
        label.textContent =
            product.name + " - ₹" +
            product.profit.toLocaleString("en-IN");

        const bar = document.createElement("div");
        bar.className = "chart-bar";

        const fill = document.createElement("div");
        fill.className = "chart-fill";
        fill.style.width = percentage + "%";

        bar.appendChild(fill);
        item.appendChild(label);
        item.appendChild(bar);

        profitChart.appendChild(item);
    });

    // Stock Chart
    productData.forEach(product => {

        const percentage =
            (product.stock / maxStock) * 100;

        const item = document.createElement("div");
        item.className = "chart-item";

        const label = document.createElement("p");
        label.textContent =
            product.name + " - " +
            product.stock + " units";

        const bar = document.createElement("div");
        bar.className = "chart-bar";

        const fill = document.createElement("div");
        fill.className = "stock-fill";
        fill.style.width = percentage + "%";

        bar.appendChild(fill);
        item.appendChild(label);
        item.appendChild(bar);

        stockChart.appendChild(item);
    });

    // Highest and Lowest Profit
    if (productData.length === 0) {
        document.getElementById("highestProfit").textContent =
            "No products available.";

        document.getElementById("lowestProfit").textContent = "";
        return;
    }

    const sortedProducts = [...productData].sort(
        (a, b) => a.profit - b.profit
    );

    const lowest = sortedProducts[0];
    const highest = sortedProducts[sortedProducts.length - 1];

    document.getElementById("highestProfit").textContent =
        "Highest Profit: " + highest.name +
        " (₹" + highest.profit.toLocaleString("en-IN") + ")";

    document.getElementById("lowestProfit").textContent =
        "Lowest Profit: " + lowest.name +
        " (₹" + lowest.profit.toLocaleString("en-IN") + ")";
}
renderProfitCharts();

function renderInventoryDashboard() {

    const tableBody =
        document.getElementById("inventoryTableBody");

    if (!tableBody) return;

    tableBody.innerHTML = "";

    let outOfStock = 0;
    let lowStock = 0;
    let inStock = 0;

    products.forEach(product => {

        const stock = Number(product.stock);

        let status = "";
        let suggestion = "";

        if (stock <= 0) {
            status = "Out of Stock";
            suggestion = "Reorder immediately";
            outOfStock++;

        } else if (stock <= 50) {
            status = "Low Stock";
            suggestion = "Restock recommended";
            lowStock++;

        } else {
            status = "In Stock";
            suggestion = "Stock sufficient";
            inStock++;
        }

        const row = document.createElement("tr");

        const values = [
            product.name,
            product.sku,
            stock + " units",
            status,
            suggestion
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        tableBody.appendChild(row);
    });

    document.getElementById("outOfStockCount")
        .textContent = outOfStock;

    document.getElementById("lowStockCount")
        .textContent = lowStock;

    document.getElementById("inStockCount")
        .textContent = inStock;
}
renderInventoryDashboard();

// Load Sales History from Local Storage

let sales = [];

try {
    const savedSales = localStorage.getItem("pricePulseSales");

    if (savedSales !== null) {
        const parsedSales = JSON.parse(savedSales);

        if (Array.isArray(parsedSales)) {
            sales = parsedSales;
        }
    }
} catch (error) {
    console.error("Unable to load sales:", error);
}


// Populate Product Dropdown

function renderSalesForm() {
    const select = document.getElementById("saleProduct");

    if (!select) return;

    select.innerHTML = "";

    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = "Select a product";

    select.appendChild(defaultOption);

    products.forEach((product, index) => {
        const option = document.createElement("option");

        option.value = index;
        option.textContent =
            product.name + " (" + product.stock + " units available)";

        select.appendChild(option);
    });
}


// Record New Sale

function recordSale() {
    renderAdvancedSalesCharts();

    customerId: document.getElementById("saleCustomer")?.value || "";

    const productIndex =
        document.getElementById("saleProduct").value;

    const quantityInput =
        document.getElementById("saleQuantity");

    const message =
        document.getElementById("saleMessage");

    const quantity = Number(quantityInput.value);

    if (productIndex === "") {
        message.textContent = "Please select a product.";
        return;
    }

    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
        message.textContent = "Enter a valid quantity.";
        return;
    }

    const product = products[Number(productIndex)];

    if (!product) {
        message.textContent = "Product not found.";
        return;
    }

    if (quantity > product.stock) {
        message.textContent = "Insufficient stock available!";
        return;
    }

    const revenue = product.price * quantity;
    const profit = (product.price - product.cost) * quantity;

    
const sale = {
    productName: product.name,
    sku: product.sku,
    quantity: quantity,
    revenue: revenue,
    profit: profit,
    date: new Date().toLocaleString("en-IN"),
    dateISO: new Date().toISOString()
};


    sales.push(sale);

    // Reduce inventory
    product.stock -= quantity;

    try {
        localStorage.setItem(
            "pricePulseProducts",
            JSON.stringify(products)
        );

        localStorage.setItem(
            "pricePulseSales",
            JSON.stringify(sales)
        );
    } catch (error) {
        // Roll back changes if browser storage fails
        product.stock += quantity;
        sales.pop();

        message.textContent =
            "Unable to save sale. Browser storage may be full.";

        console.error(error);
        return;
    }

    message.textContent = "Sale recorded successfully!";

    quantityInput.value = "";

    renderSalesForm();
    renderSalesHistory();

    // Refresh existing dashboards
    if (typeof renderDashboard === "function") {
        renderDashboard();
    }

    if (typeof renderPricingDashboard === "function") {
        renderPricingDashboard();
    }

    if (typeof renderProfitAnalytics === "function") {
        renderProfitAnalytics();
    }

    if (typeof renderProfitCharts === "function") {
        renderProfitCharts();
    }

    if (typeof renderInventoryDashboard === "function") {
        renderInventoryDashboard();
    }
}


// Render Sales History

function renderSalesHistory() {

    const tbody =
        document.getElementById("salesHistoryBody");

    if (!tbody) return;

    tbody.innerHTML = "";

    let totalRevenue = 0;
    let totalProfit = 0;
    let totalUnits = 0;

    sales.forEach(sale => {

        totalRevenue += sale.revenue;
        totalProfit += sale.profit;
        totalUnits += sale.quantity;

        const row = document.createElement("tr");

        [
            sale.productName,
            sale.quantity,
            "₹" + sale.revenue.toLocaleString("en-IN"),
            "₹" + sale.profit.toLocaleString("en-IN"),
            sale.date
        ].forEach(value => {

            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);

        });

        tbody.appendChild(row);
    });

    document.getElementById("totalSales").textContent =
        "₹" + totalRevenue.toLocaleString("en-IN");

    document.getElementById("totalSalesProfit").textContent =
        "₹" + totalProfit.toLocaleString("en-IN");

    document.getElementById("totalUnitsSold").textContent =
        totalUnits.toLocaleString("en-IN");
}


// Connect Button

document.getElementById("recordSaleBtn")
    .addEventListener("click", recordSale);


// Initial Rendering

renderSalesForm();
renderSalesHistory();

function renderBusinessReports() {

    const today = new Date();

    const startOfToday = new Date(today);
    startOfToday.setHours(0, 0, 0, 0);

    const startOfWeek = new Date(today);
    const day = (today.getDay() + 6) % 7;
    startOfWeek.setDate(today.getDate() - day);
    startOfWeek.setHours(0, 0, 0, 0);

    const startOfMonth = new Date(
        today.getFullYear(),
        today.getMonth(),
        1
    );

    function getSaleDate(sale) {
        // New sales should store an ISO date in dateISO.
        const value = sale.dateISO || sale.date;
        const parsed = new Date(value);

        return Number.isNaN(parsed.getTime()) ? null : parsed;
    }

    function getRevenueSince(startDate) {
        return sales.reduce((total, sale) => {
            const date = getSaleDate(sale);

            if (date && date >= startDate && date <= today) {
                return total + Number(sale.revenue || 0);
            }

            return total;
        }, 0);
    }

    const dailyRevenue = getRevenueSince(startOfToday);
    const weeklyRevenue = getRevenueSince(startOfWeek);
    const monthlyRevenue = getRevenueSince(startOfMonth);

    document.getElementById("dailyRevenue").textContent =
        "₹" + dailyRevenue.toLocaleString("en-IN");

    document.getElementById("weeklyRevenue").textContent =
        "₹" + weeklyRevenue.toLocaleString("en-IN");

    document.getElementById("monthlyRevenue").textContent =
        "₹" + monthlyRevenue.toLocaleString("en-IN");

    document.getElementById("totalTransactions").textContent =
        sales.length;

    // Best Selling Products

    const productSales = {};

    sales.forEach(sale => {
        const name = sale.productName;

        if (!productSales[name]) {
            productSales[name] = {
                quantity: 0,
                revenue: 0
            };
        }

        productSales[name].quantity += Number(sale.quantity || 0);
        productSales[name].revenue += Number(sale.revenue || 0);
    });

    const sortedProducts = Object.entries(productSales)
        .sort((a, b) => b[1].quantity - a[1].quantity);

    const tbody = document.getElementById("bestSellingBody");

    tbody.innerHTML = "";

    sortedProducts.forEach(([name, data]) => {

        const row = document.createElement("tr");

        [
            name,
            data.quantity,
            "₹" + data.revenue.toLocaleString("en-IN")
        ].forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        tbody.appendChild(row);
    });
}


// Download Sales Report

function downloadSalesReport() {

    if (sales.length === 0) {
        alert("No sales available!");
        return;
    }

    const headers = [
        "Product",
        "SKU",
        "Quantity",
        "Revenue",
        "Profit",
        "Date"
    ];

    const escapeCSV = value =>
        `"${String(value ?? "").replace(/"/g, '""')}"`;

    const rows = sales.map(sale => [
        sale.productName,
        sale.sku,
        sale.quantity,
        sale.revenue,
        sale.profit,
        sale.date
    ]);

    const csv = [
        headers.join(","),
        ...rows.map(row => row.map(escapeCSV).join(","))
    ].join("\r\n");

    const blob = new Blob(
        ["\uFEFF" + csv],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "Price_Pulse_Sales_Report.csv";
    link.click();

    URL.revokeObjectURL(url);
}


// Connect Button

document.getElementById("downloadSalesReport")
    .addEventListener("click", downloadSalesReport);


// Initial Rendering

renderBusinessReports();

let customers = [];

try {
    const savedCustomers =
        localStorage.getItem("pricePulseCustomers");

    if (savedCustomers !== null) {
        const parsed = JSON.parse(savedCustomers);

        if (Array.isArray(parsed)) {
            customers = parsed.filter(c =>
                c &&
                typeof c.id === "string" &&
                typeof c.name === "string" &&
                typeof c.phone === "string"
            );
        }
    }
} catch (error) {
    console.error("Customer loading error:", error);
}


// Add Customer

function addCustomer() {
    renderCustomerHistoryDropdown();

    const nameInput =
        document.getElementById("customerName");

    const phoneInput =
        document.getElementById("customerPhone");

    const message =
        document.getElementById("customerMessage");

    const name = nameInput.value.trim();
    const phone = phoneInput.value.trim();

    if (!name || !phone) {
        message.textContent = "Please enter all details.";
        return;
    }

    if (!/^\+?[0-9]{10,15}$/.test(phone)) {
        message.textContent = "Enter a valid phone number.";
        return;
    }

    const exists = customers.some(
        c => c.phone === phone
    );

    if (exists) {
        message.textContent = "Customer already exists!";
        return;
    }

    const customer = {
        id: crypto.randomUUID(),
        name: name,
        phone: phone
    };

    customers.push(customer);

    try {
        localStorage.setItem(
            "pricePulseCustomers",
            JSON.stringify(customers)
        );
    } catch (error) {
        customers.pop();
        message.textContent = "Unable to save customer.";
        return;
    }

    nameInput.value = "";
    phoneInput.value = "";

    message.textContent = "Customer added successfully!";

    renderCustomerDashboard();
}


// Render Customer Dashboard

function renderCustomerDashboard() {

    const tbody =
        document.getElementById("customerTableBody");

    if (!tbody) return;

    tbody.innerHTML = "";

    let repeatCount = 0;

    customers.forEach(customer => {

        const customerSales = sales.filter(
            sale => sale.customerId === customer.id
        );

        const orders = customerSales.length;

        const spending = customerSales.reduce(
            (sum, sale) => sum + Number(sale.revenue || 0),
            0
        );

        if (orders > 1) {
            repeatCount++;
        }

        const row = document.createElement("tr");

        [
            customer.name,
            customer.phone,
            orders,
            "₹" + spending.toLocaleString("en-IN")
        ].forEach(value => {

            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);

        });

        tbody.appendChild(row);
    });

    document.getElementById("totalCustomers")
        .textContent = customers.length;

    document.getElementById("repeatCustomers")
        .textContent = repeatCount;
}


// Connect Button

document.getElementById("addCustomerBtn")
    .addEventListener("click", addCustomer);


// Initial Rendering

renderCustomerDashboard();

function renderCustomerHistoryDropdown() {

    const select = document.getElementById("historyCustomer");

    if (!select) return;

    select.innerHTML = "";

    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = "Select Customer";

    select.appendChild(defaultOption);

    customers.forEach(customer => {

        const option = document.createElement("option");

        option.value = customer.id;
        option.textContent = customer.name;

        select.appendChild(option);
    });
}


function renderCustomerPurchaseHistory() {

    const customerId =
        document.getElementById("historyCustomer").value;

    const tbody =
        document.getElementById("purchaseHistoryBody");

    tbody.innerHTML = "";

    const customerSales = sales.filter(
        sale => sale.customerId === customerId
    );

    let totalSpending = 0;

    customerSales.forEach(sale => {

        totalSpending += Number(sale.revenue || 0);

        const row = document.createElement("tr");

        [
            sale.productName,
            sale.quantity,
            "₹" + Number(sale.revenue).toLocaleString("en-IN"),
            "₹" + Number(sale.profit).toLocaleString("en-IN"),
            sale.date
        ].forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);
        });

        tbody.appendChild(row);
    });

    document.getElementById("historyOrders").textContent =
        customerSales.length;

    document.getElementById("historySpending").textContent =
        "₹" + totalSpending.toLocaleString("en-IN");
}


// Customer selection event

document.getElementById("historyCustomer")
    .addEventListener("change", renderCustomerPurchaseHistory);


// Initial rendering

renderCustomerHistoryDropdown();

function renderCustomerAnalytics() {

    const tbody =
        document.getElementById("customerAnalyticsBody");

    if (!tbody) return;

    tbody.innerHTML = "";

    let totalRevenue = 0;
    let repeatCount = 0;

    const customerData = customers.map(customer => {

        const customerSales = sales.filter(
            sale => sale.customerId === customer.id
        );

        const orders = customerSales.length;

        const spending = customerSales.reduce(
            (sum, sale) => sum + Number(sale.revenue || 0),
            0
        );

        totalRevenue += spending;

        if (orders > 1) {
            repeatCount++;
        }

        return {
            name: customer.name,
            orders: orders,
            spending: spending
        };
    });

    // Sort customers by spending
    const sortedBySpending = [...customerData].sort(
        (a, b) => b.spending - a.spending
    );

    // Sort customers by order frequency
    const sortedByOrders = [...customerData].sort(
        (a, b) => b.orders - a.orders
    );

    document.getElementById("customerRevenue").textContent =
        "₹" + totalRevenue.toLocaleString("en-IN");

    document.getElementById("topCustomer").textContent =
        sortedBySpending[0]?.spending > 0
            ? sortedBySpending[0].name
            : "N/A";

    document.getElementById("frequentCustomer").textContent =
        sortedByOrders[0]?.orders > 0
            ? sortedByOrders[0].name
            : "N/A";

    document.getElementById("repeatCustomerCount").textContent =
        repeatCount;

    // Customer performance table

    customerData.forEach(customer => {

        const row = document.createElement("tr");

        [
            customer.name,
            customer.orders,
            "₹" + customer.spending.toLocaleString("en-IN")
        ].forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);
        });

        tbody.appendChild(row);
    });
}
renderCustomerAnalytics();

let dailyChart = null;
let monthlyChart = null;
let topProductsChart = null;

function renderAdvancedSalesCharts() {

    if (typeof Chart === "undefined") {
        console.error("Chart.js library not loaded.");
        return;
    }

    // Daily Revenue - Last 7 Days

    const today = new Date();
    const dailyLabels = [];
    const dailyValues = [];

    for (let i = 6; i >= 0; i--) {

        const date = new Date(today);
        date.setDate(today.getDate() - i);

        const key = [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, "0"),
            String(date.getDate()).padStart(2, "0")
        ].join("-");

        dailyLabels.push(
            date.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short"
            })
        );

        const revenue = sales.reduce((sum, sale) => {

            const saleDate = sale.dateISO
                ? new Date(sale.dateISO)
                : null;

            if (!saleDate || Number.isNaN(saleDate.getTime())) {
                return sum;
            }

            const saleKey = [
                saleDate.getFullYear(),
                String(saleDate.getMonth() + 1).padStart(2, "0"),
                String(saleDate.getDate()).padStart(2, "0")
            ].join("-");

            return sum + (
                saleKey === key ? Number(sale.revenue || 0) : 0
            );

        }, 0);

        dailyValues.push(revenue);
    }

    // Monthly Revenue - Last 6 Months

    const monthlyLabels = [];
    const monthlyValues = [];

    for (let i = 5; i >= 0; i--) {

        const date = new Date(
            today.getFullYear(),
            today.getMonth() - i,
            1
        );

        monthlyLabels.push(
            date.toLocaleDateString("en-IN", {
                month: "short",
                year: "numeric"
            })
        );

        const revenue = sales.reduce((sum, sale) => {

            const saleDate = sale.dateISO
                ? new Date(sale.dateISO)
                : null;

            if (!saleDate || Number.isNaN(saleDate.getTime())) {
                return sum;
            }

            const sameMonth =
                saleDate.getMonth() === date.getMonth() &&
                saleDate.getFullYear() === date.getFullYear();

            return sum + (
                sameMonth ? Number(sale.revenue || 0) : 0
            );

        }, 0);

        monthlyValues.push(revenue);
    }

    // Top Selling Products

    const productTotals = {};

    sales.forEach(sale => {

        const name = sale.productName;

        productTotals[name] =
            (productTotals[name] || 0) +
            Number(sale.quantity || 0);
    });

    const topProducts = Object.entries(productTotals)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

    // Destroy old charts before refreshing

    if (dailyChart) dailyChart.destroy();
    if (monthlyChart) monthlyChart.destroy();
    if (topProductsChart) topProductsChart.destroy();

    // Daily Chart

    dailyChart = new Chart(
        document.getElementById("dailySalesChart"),
        {
            type: "bar",
            data: {
                labels: dailyLabels,
                datasets: [{
                    label: "Daily Revenue (₹)",
                    data: dailyValues,
                    backgroundColor: "#15803d"
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: { beginAtZero: true }
                }
            }
        }
    );

    // Monthly Chart

    monthlyChart = new Chart(
        document.getElementById("monthlySalesChart"),
        {
            type: "line",
            data: {
                labels: monthlyLabels,
                datasets: [{
                    label: "Monthly Revenue (₹)",
                    data: monthlyValues,
                    borderColor: "#15803d",
                    backgroundColor: "rgba(21,128,61,0.15)",
                    fill: true,
                    tension: 0.3
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: { beginAtZero: true }
                }
            }
        }
    );

    // Top Products Chart

    topProductsChart = new Chart(
        document.getElementById("topProductsChart"),
        {
            type: "doughnut",
            data: {
                labels: topProducts.map(item => item[0]),
                datasets: [{
                    data: topProducts.map(item => item[1]),
                    backgroundColor: [
                        "#15803d",
                        "#2563eb",
                        "#f59e0b",
                        "#9333ea",
                        "#ef4444"
                    ]
                }]
            },
            options: {
                responsive: true
            }
        }
    );
}








