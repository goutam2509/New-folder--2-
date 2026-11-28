// ==========================================
// 1. SHARED DATABASE (LOCALSTORAGE SYNCED)
// ==========================================
const STORAGE_KEY = 'smartdine_qr_live_state_v1';

const defaultMenu = [
    { id: 'm1', name: 'Paneer Tikka Angara', category: 'Starters', price: 260, veg: true, available: true, emoji: '🧀', desc: 'Char-grilled cottage cheese cubes marinated in spiced hung curd' },
    { id: 'm2', name: 'Crispy Corn Salt & Pepper', category: 'Starters', price: 190, veg: true, available: true, emoji: '🌽', desc: 'Golden fried sweet corn tossed with crushed pepper & spring onions' },
    { id: 'm3', name: 'Chicken Tandoori (Half)', category: 'Starters', price: 320, veg: false, available: true, emoji: '🍗', desc: 'Classic clay-oven roasted chicken with mint chutney' },
    { id: 'm4', name: 'Paneer Butter Masala', category: 'Main Course', price: 290, veg: true, available: true, emoji: '🍲', desc: 'Rich & creamy tomato-cashew gravy with soft paneer cubes' },
    { id: 'm5', name: 'Dal Tadka Lasooni', category: 'Main Course', price: 210, veg: true, available: true, emoji: '🥘', desc: 'Yellow lentils tempered with roasted garlic, cumin & desi ghee' },
    { id: 'm6', name: 'Butter Chicken', category: 'Main Course', price: 360, veg: false, available: true, emoji: '🍛', desc: 'Succulent tandoori chicken tikka simmered in velvety makhani sauce' },
    { id: 'm7', name: 'Butter Naan', category: 'Breads & Rice', price: 55, veg: true, available: true, emoji: '🫓', desc: 'Soft leavened tandoori flatbread brushed with salted butter' },
    { id: 'm8', name: 'Garlic Naan', category: 'Breads & Rice', price: 70, veg: true, available: true, emoji: '🧄', desc: 'Tandoori naan topped with minced garlic & fresh coriander' },
    { id: 'm9', name: 'Hyderabadi Veg Dum Biryani', category: 'Breads & Rice', price: 270, veg: true, available: true, emoji: '🍚', desc: 'Aromatic basmati rice slow-cooked with saffron, veggies & raita' },
    { id: 'm10', name: 'Fresh Lime Soda', category: 'Beverages', price: 80, veg: true, available: true, emoji: '🍋', desc: 'Refreshing chilled lime fizz with roasted cumin twist' },
    { id: 'm11', name: 'Mango Lassi', category: 'Beverages', price: 110, veg: true, available: true, emoji: '🥭', desc: 'Thick Alphonso mango yogurt smoothie topped with pistachios' }
];

const defaultTables = {
    T1: { status: 'Vacant', orders: [], paidVia: null },
    T2: {
        status: 'Occupied',
        paidVia: null,
        orders: [
            {
                orderId: 'ORD-104',
                time: '14:42',
                status: 'Preparing',
                note: 'Less spicy for kids',
                items: [
                    { id: 'm4', name: 'Paneer Butter Masala', price: 290, qty: 1, veg: true },
                    { id: 'm7', name: 'Butter Naan', price: 55, qty: 3, veg: true }
                ]
            }
        ]
    },
    T3: { status: 'Vacant', orders: [], paidVia: null },
    T4: { status: 'Vacant', orders: [], paidVia: null },
    T5: { status: 'Vacant', orders: [], paidVia: null },
    T6: { status: 'Vacant', orders: [], paidVia: null }
};

function loadState() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
        try {
            return JSON.parse(raw);
        } catch (e) {}
    }
    const initial = {
        menuItems: defaultMenu,
        tablesData: defaultTables,
        settledRevenueToday: 1480,
        settledGstToday: 74,
        orderSequence: 105
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return initial;
}

function saveState(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

let appState = loadState();

// Local UI states (per browser tab)
const urlParams = new URLSearchParams(window.location.search);
let selectedTable = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6'].includes(urlParams.get('table'))
    ? urlParams.get('table')
    : 'T1';
let customerCart = {};
let activeCustomerTab = 'menu';
let selectedCategory = 'All';
let vegOnly = false;
let soundEnabled = true;
let inspectedAdminTable = null;
let lastKnownOrderSeq = appState.orderSequence;

// Listen for live updates from other open browser tabs!
window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY && event.newValue) {
        const updated = JSON.parse(event.newValue);
        // Play bell sound on Kitchen page if a new order arrived from Customer tab
        if (document.getElementById('kdsTicketsGrid') && updated.orderSequence > lastKnownOrderSeq) {
            playKitchenChime();
            showToast('🔔 New order arrived from Customer Table!', 'warning');
        }
        lastKnownOrderSeq = updated.orderSequence;
        appState = updated;
        renderCurrentPage();
    }
});

// ==========================================
// 2. SOUND & TOAST HELPERS
// ==========================================
function playKitchenChime() {
    if (!soundEnabled) return;
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        const ctx = new AudioCtx();
        const now = ctx.currentTime;
        [659.25, 523.25].forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + idx * 0.18);
            gain.gain.setValueAtTime(0.001, now + idx * 0.18);
            gain.gain.exponentialRampToValueAtTime(0.2, now + idx * 0.18 + 0.03);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.18 + 0.55);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + idx * 0.18);
            osc.stop(now + idx * 0.18 + 0.6);
        });
    } catch (e) {}
}

function toggleSound() {
    soundEnabled = !soundEnabled;
    const icon = document.getElementById('soundIcon');
    const text = document.getElementById('soundText');
    if (icon) icon.textContent = soundEnabled ? '🔔' : '🔕';
    if (text) text.textContent = soundEnabled ? 'Bell ON' : 'Muted';
    showToast(soundEnabled ? 'Kitchen bell enabled' : 'Kitchen bell muted', 'info');
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    const colors = {
        success: 'bg-emerald-600 border-emerald-400 text-white',
        warning: 'bg-amber-500 border-amber-300 text-slate-950',
        info: 'bg-slate-800 border-slate-600 text-white'
    };
    toast.className = `${colors[type] || colors.info} border px-4 py-3 rounded-2xl shadow-xl text-xs font-extrabold text-center transition-all duration-300`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
}

// ==========================================
// 3. BILLING CALCULATOR
// ==========================================
function calculateTableBill(tableId) {
    const table = appState.tablesData[tableId];
    let subtotal = 0;
    const consolidatedItems = [];

    table.orders.forEach(order => {
        order.items.forEach(item => {
            subtotal += item.price * item.qty;
            const existing = consolidatedItems.find(i => i.name === item.name && i.price === item.price);
            if (existing) existing.qty += item.qty;
            else consolidatedItems.push({ ...item });
        });
    });

    const gst = Math.round(subtotal * 0.05);
    const grandTotal = subtotal + gst;
    return { subtotal, gst, grandTotal, consolidatedItems };
}

// ==========================================
// 4. CUSTOMER PAGE LOGIC (index.html)
// ==========================================
function changeCustomerTable(newTable) {
    selectedTable = newTable;
    customerCart = {};
    const url = new URL(window.location);
    url.searchParams.set('table', newTable);
    window.history.replaceState({}, '', url);
    renderCustomerPage();
}

function switchCustomerTab(tab) {
    activeCustomerTab = tab;
    const menuSec = document.getElementById('customerMenuSection');
    const billSec = document.getElementById('customerBillSection');
    const controls = document.getElementById('menuControlsBar');
    const catWrap = document.getElementById('categoryScrollWrapper');
    const btnMenu = document.getElementById('navBtn-menu');
    const btnBill = document.getElementById('navBtn-bill');

    if (tab === 'menu') {
        menuSec.classList.remove('hidden');
        billSec.classList.add('hidden');
        controls.classList.remove('hidden');
        catWrap.classList.remove('hidden');
        btnMenu.className = 'flex flex-col items-center justify-center gap-0.5 text-amber-600 font-extrabold text-xs border-t-2 border-amber-500';
        btnBill.className = 'flex flex-col items-center justify-center gap-0.5 text-slate-500 font-bold text-xs border-t-2 border-transparent relative';
    } else {
        menuSec.classList.add('hidden');
        billSec.classList.remove('hidden');
        controls.classList.add('hidden');
        catWrap.classList.add('hidden');
        btnBill.className = 'flex flex-col items-center justify-center gap-0.5 text-amber-600 font-extrabold text-xs border-t-2 border-amber-500 relative';
        btnMenu.className = 'flex flex-col items-center justify-center gap-0.5 text-slate-500 font-bold text-xs border-t-2 border-transparent';
    }
    renderCustomerPage();
}

function toggleVegFilter() {
    vegOnly = !vegOnly;
    const btn = document.getElementById('vegFilterBtn');
    btn.className = vegOnly
        ? 'px-3 py-2 rounded-xl border border-emerald-500 bg-emerald-500/20 text-xs font-extrabold text-emerald-300 flex items-center gap-1.5 shrink-0 transition'
        : 'px-3 py-2 rounded-xl border border-slate-700 bg-slate-900 text-xs font-bold text-slate-200 flex items-center gap-1.5 shrink-0 transition';
    renderCustomerMenu();
}

function selectCategory(cat) {
    selectedCategory = cat;
    renderCategoryPills();
    renderCustomerMenu();
}

function updateCartQty(itemId, delta) {
    const next = (customerCart[itemId] || 0) + delta;
    if (next <= 0) delete customerCart[itemId];
    else customerCart[itemId] = next;
    renderCustomerMenu();
    renderCartBarAndDrawer();
}

function openCartDrawer() {
    renderCartBarAndDrawer();
    document.getElementById('cartDrawerModal').classList.remove('hidden');
}

function closeCartDrawer() {
    document.getElementById('cartDrawerModal').classList.add('hidden');
}

function placeOrderToKitchen() {
    const ids = Object.keys(customerCart);
    if (ids.length === 0) return;

    const orderItems = [];
    ids.forEach(id => {
        const item = appState.menuItems.find(m => m.id === id);
        if (item) {
            orderItems.push({
                id: item.id,
                name: item.name,
                price: item.price,
                qty: customerCart[id],
                veg: item.veg
            });
        }
    });

    const note = document.getElementById('kitchenNoteInput').value.trim();
    const timeStr = new Date().toTimeString().slice(0, 5);

    const newOrder = {
        orderId: `ORD-${appState.orderSequence++}`,
        time: timeStr,
        status: 'Order Sent',
        note,
        items: orderItems
    };

    if (appState.tablesData[selectedTable].status === 'Paid') {
        appState.tablesData[selectedTable].orders = [];
        appState.tablesData[selectedTable].paidVia = null;
    }

    appState.tablesData[selectedTable].status = 'Occupied';
    appState.tablesData[selectedTable].orders.push(newOrder);
    lastKnownOrderSeq = appState.orderSequence;
    saveState(appState);

    customerCart = {};
    document.getElementById('kitchenNoteInput').value = '';
    closeCartDrawer();
    showToast('✅ Order sent to Kitchen! Track status below.', 'success');
    switchCustomerTab('bill');
}

function openPaymentModal() {
    const bill = calculateTableBill(selectedTable);
    if (bill.grandTotal <= 0) return;
    document.getElementById('payModalTable').textContent = `Table ${selectedTable}`;
    document.getElementById('payModalAmount').textContent = `₹${bill.grandTotal}`;
    document.getElementById('upiPaymentModal').classList.remove('hidden');
}

function closePaymentModal() {
    document.getElementById('upiPaymentModal').classList.add('hidden');
}

function completeUpiPayment(appName) {
    const bill = calculateTableBill(selectedTable);
    if (bill.grandTotal <= 0) return;

    appState.settledRevenueToday += bill.grandTotal;
    appState.settledGstToday += bill.gst;
    appState.tablesData[selectedTable].status = 'Paid';
    appState.tablesData[selectedTable].paidVia = appName;
    saveState(appState);

    closePaymentModal();
    showToast(`🎉 ₹${bill.grandTotal} Paid via ${appName}!`, 'success');
    renderCustomerPage();
}

function renderCategoryPills() {
    const container = document.getElementById('categoryPills');
    if (!container) return;
    const categories = ['All', 'Starters', 'Main Course', 'Breads & Rice', 'Beverages'];
    container.innerHTML = categories.map(cat => `
        <button onclick="selectCategory('${cat}')" class="px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
            cat === selectedCategory
                ? 'bg-slate-950 text-amber-400 shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
        }">
            ${cat}
        </button>
    `).join('');
}

function renderCustomerMenu() {
    const list = document.getElementById('customerMenuList');
    if (!list) return;
    const query = (document.getElementById('menuSearchInput')?.value || '').toLowerCase().trim();

    const filtered = appState.menuItems.filter(item => {
        if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
        if (vegOnly && !item.veg) return false;
        if (query && !item.name.toLowerCase().includes(query) && !item.category.toLowerCase().includes(query)) return false;
        return true;
    });

    if (filtered.length === 0) {
        list.innerHTML = `<div class="text-center py-12 text-slate-400 text-sm font-semibold">No dishes found matching your search.</div>`;
        return;
    }

    list.innerHTML = filtered.map(item => {
        const qty = customerCart[item.id] || 0;
        const vegIcon = item.veg
            ? `<span class="w-4 h-4 rounded-xs border border-emerald-600 flex items-center justify-center"><span class="w-2 h-2 rounded-full bg-emerald-600"></span></span>`
            : `<span class="w-4 h-4 rounded-xs border border-rose-600 flex items-center justify-center"><span class="w-2 h-2 rounded-full bg-rose-600"></span></span>`;

        return `
            <div class="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between gap-3.5 ${!item.available ? 'opacity-50' : ''}">
                <div class="flex-1 min-w-0">
                    <div class="flex items-center gap-2">
                        ${vegIcon}
                        <span class="text-[11px] font-bold text-slate-400 uppercase">${item.category}</span>
                    </div>
                    <h3 class="font-extrabold text-sm sm:text-base text-slate-900 mt-1">${item.name}</h3>
                    <p class="text-xs text-slate-500 line-clamp-2 mt-0.5">${item.desc}</p>
                    <p class="font-extrabold text-sm text-slate-950 mt-2">₹${item.price}</p>
                </div>

                <div class="flex flex-col items-center shrink-0">
                    <div class="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-3xl mb-2">
                        ${item.emoji}
                    </div>
                    ${
                        !item.available
                            ? `<span class="px-3 py-1 rounded-xl bg-slate-200 text-slate-500 text-xs font-bold">Sold Out</span>`
                            : qty === 0
                                ? `<button onclick="updateCartQty('${item.id}', 1)" class="px-5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-300 font-extrabold text-xs transition shadow-2xs">
                                    ADD +
                                   </button>`
                                : `<div class="flex items-center bg-emerald-600 text-white rounded-xl overflow-hidden shadow">
                                    <button onclick="updateCartQty('${item.id}', -1)" class="px-2.5 py-1 text-sm font-extrabold hover:bg-emerald-700">−</button>
                                    <span class="px-2.5 text-xs font-extrabold">${qty}</span>
                                    <button onclick="updateCartQty('${item.id}', 1)" class="px-2.5 py-1 text-sm font-extrabold hover:bg-emerald-700">+</button>
                                   </div>`
                    }
                </div>
            </div>
        `;
    }).join('');
}

function renderCartBarAndDrawer() {
    const bar = document.getElementById('floatingCartBar');
    const drawerItems = document.getElementById('cartDrawerItems');
    if (!bar || !drawerItems) return;

    let totalQty = 0;
    let subtotal = 0;
    const rows = [];

    Object.keys(customerCart).forEach(id => {
        const item = appState.menuItems.find(m => m.id === id);
        if (item && customerCart[id] > 0) {
            const qty = customerCart[id];
            totalQty += qty;
            subtotal += item.price * qty;
            rows.push(`
                <div class="flex items-center justify-between bg-slate-50 p-3 rounded-2xl border border-slate-200">
                    <div class="min-w-0 pr-2">
                        <p class="text-xs sm:text-sm font-bold text-slate-900 truncate">${item.name}</p>
                        <p class="text-xs text-slate-500">₹${item.price} × ${qty}</p>
                    </div>
                    <div class="flex items-center gap-3 shrink-0">
                        <span class="text-xs sm:text-sm font-extrabold text-slate-900">₹${item.price * qty}</span>
                        <div class="flex items-center bg-emerald-600 text-white rounded-xl">
                            <button onclick="updateCartQty('${item.id}', -1)" class="px-2.5 py-1 text-xs font-bold">−</button>
                            <span class="px-2 text-xs font-extrabold">${qty}</span>
                            <button onclick="updateCartQty('${item.id}', 1)" class="px-2.5 py-1 text-xs font-bold">+</button>
                        </div>
                    </div>
                </div>
            `);
        }
    });

    if (totalQty > 0 && activeCustomerTab === 'menu') {
        bar.classList.remove('hidden');
        document.getElementById('cartItemCountBadge').textContent = `${totalQty} Item${totalQty > 1 ? 's' : ''}`;
        document.getElementById('cartSubtotalText').textContent = `₹${subtotal}`;
    } else {
        bar.classList.add('hidden');
    }

    drawerItems.innerHTML = rows.length ? rows.join('') : `<p class="text-center text-xs text-slate-400 py-8">Cart is empty</p>`;
    document.getElementById('drawerTotalAmount').textContent = `₹${subtotal}`;
    document.getElementById('drawerTableText').textContent = `Serving directly at Table ${selectedTable}`;
}

function renderCustomerBillSection() {
    const container = document.getElementById('customerBillSection');
    if (!container) return;
    const table = appState.tablesData[selectedTable];

    if (table.orders.length === 0) {
        container.innerHTML = `
            <div class="bg-white rounded-3xl p-8 text-center border border-slate-200 shadow-xs mt-4">
                <div class="w-16 h-16 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center text-3xl mx-auto mb-3">🧾</div>
                <h2 class="font-extrabold text-base text-slate-900">No Orders Placed Yet</h2>
                <p class="text-xs text-slate-500 mt-1">Select delicious dishes from the menu to start your order on Table ${selectedTable}.</p>
                <button onclick="switchCustomerTab('menu')" class="mt-5 px-6 py-3 rounded-2xl bg-slate-950 text-amber-400 font-extrabold text-xs shadow">
                    Browse Menu →
                </button>
            </div>
        `;
        return;
    }

    const bill = calculateTableBill(selectedTable);

    const batchesHtml = table.orders.map(ord => {
        const s2 = ord.status === 'Preparing' || ord.status === 'Served';
        const s3 = ord.status === 'Served';
        let badge = 'bg-amber-100 text-amber-800';
        if (ord.status === 'Preparing') badge = 'bg-sky-100 text-sky-800';
        if (ord.status === 'Served') badge = 'bg-emerald-100 text-emerald-800';

        return `
            <div class="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-3">
                <div class="flex items-center justify-between">
                    <span class="text-xs font-extrabold text-slate-900">${ord.orderId} • ${ord.time}</span>
                    <span class="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${badge}">${ord.status}</span>
                </div>
                <div class="grid grid-cols-3 gap-1.5 text-[11px] font-bold text-center">
                    <div class="py-1.5 rounded-xl bg-emerald-600 text-white">1. Sent</div>
                    <div class="py-1.5 rounded-xl ${s2 ? 'bg-amber-500 text-slate-950' : 'bg-slate-100 text-slate-400'}">2. Cooking</div>
                    <div class="py-1.5 rounded-xl ${s3 ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-400'}">3. Served</div>
                </div>
                <div class="text-xs text-slate-600 space-y-1 pt-2 border-t border-slate-100">
                    ${ord.items.map(i => `<div class="flex justify-between"><span>${i.qty}× ${i.name}</span><span class="font-bold">₹${i.price * i.qty}</span></div>`).join('')}
                </div>
            </div>
        `;
    }).join('');

    container.innerHTML = `
        <div class="flex items-center justify-between">
            <h2 class="text-xs font-extrabold uppercase tracking-wider text-slate-500">Live Order Tracking</h2>
            <button onclick="switchCustomerTab('menu')" class="text-xs font-extrabold text-emerald-600">+ Add More Food</button>
        </div>
        ${batchesHtml}

        <h2 class="text-xs font-extrabold uppercase tracking-wider text-slate-500 pt-2">Instant Tax Invoice</h2>
        <div class="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs space-y-3">
            <div class="flex items-center justify-between border-b border-dashed border-slate-300 pb-3">
                <div>
                    <h3 class="font-extrabold text-sm text-slate-950">ROYAL SPICE HOTEL</h3>
                    <p class="text-[11px] text-slate-400">Table ${selectedTable} • GSTIN: 27AAACR5055K1Z2</p>
                </div>
                ${
                    table.status === 'Paid'
                        ? `<span class="px-3 py-1 rounded-xl bg-emerald-600 text-white text-xs font-extrabold">PAID (${table.paidVia})</span>`
                        : `<span class="px-3 py-1 rounded-xl bg-amber-100 text-amber-800 text-xs font-extrabold">UNPAID</span>`
                }
            </div>

            <div class="space-y-1.5 text-xs sm:text-sm">
                ${bill.consolidatedItems.map(i => `
                    <div class="flex justify-between text-slate-700">
                        <span>${i.qty} × ${i.name}</span>
                        <span class="font-bold">₹${i.price * i.qty}</span>
                    </div>
                `).join('')}
            </div>

            <div class="pt-3 border-t border-slate-200 space-y-1.5 text-xs">
                <div class="flex justify-between text-slate-500"><span>Subtotal</span><span>₹${bill.subtotal}</span></div>
                <div class="flex justify-between text-slate-500"><span>GST (5%)</span><span>₹${bill.gst}</span></div>
                <div class="flex justify-between text-base font-extrabold text-slate-950 pt-2 border-t border-slate-200">
                    <span>Grand Total</span><span>₹${bill.grandTotal}</span>
                </div>
            </div>

            ${
                table.status === 'Paid'
                    ? `<div class="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 text-center text-xs text-emerald-800 font-extrabold">
                        🎉 Payment Complete! Thank you for dining with us.
                       </div>`
                    : `<button onclick="openPaymentModal()" class="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-lg transition">
                        Pay ₹${bill.grandTotal} via UPI
                       </button>`
            }
        </div>
    `;
}

function renderCustomerPage() {
    const select = document.getElementById('customerTableSelect');
    if (select) select.value = selectedTable;

    const badge = document.getElementById('activeOrderBadge');
    if (badge) {
        if (appState.tablesData[selectedTable].orders.length > 0) badge.classList.remove('hidden');
        else badge.classList.add('hidden');
    }

    renderCategoryPills();
    renderCustomerMenu();
    renderCartBarAndDrawer();
    if (activeCustomerTab === 'bill') renderCustomerBillSection();
}

// ==========================================
// 5. KITCHEN PAGE LOGIC (kitchen.html)
// ==========================================
function advanceOrderStatus(tableId, orderId, nextStatus) {
    const order = appState.tablesData[tableId]?.orders.find(o => o.orderId === orderId);
    if (!order) return;
    order.status = nextStatus;
    saveState(appState);
    showToast(`Table ${tableId} (${orderId}) marked as "${nextStatus}"`, 'info');
    renderKitchenPage();
}

function renderKitchenPage() {
    const grid = document.getElementById('kdsTicketsGrid');
    if (!grid) return;

    const activeTickets = [];
    Object.keys(appState.tablesData).forEach(tableId => {
        const table = appState.tablesData[tableId];
        if (table.status !== 'Vacant') {
            table.orders.forEach(order => {
                if (order.status !== 'Served') {
                    activeTickets.push({ tableId, ...order });
                }
            });
        }
    });

    document.getElementById('kdsSummaryCount').textContent = `${activeTickets.length} Active Ticket${activeTickets.length === 1 ? '' : 's'}`;

    if (activeTickets.length === 0) {
        grid.innerHTML = `
            <div class="col-span-full bg-slate-900 border border-slate-800 rounded-3xl p-12 text-center">
                <p class="text-4xl mb-2">✨</p>
                <h2 class="text-base font-extrabold text-white">All Kitchen Orders Completed!</h2>
                <p class="text-xs text-slate-400 mt-1">New orders placed by customers on index.html will appear here automatically.</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = activeTickets.map(ticket => {
        const isNew = ticket.status === 'Order Sent';
        return `
            <div class="bg-slate-900 rounded-3xl border-2 ${isNew ? 'border-amber-500 new-order-pulse' : 'border-sky-500/60'} p-5 flex flex-col justify-between gap-4 shadow-xl">
                <div>
                    <div class="flex items-center justify-between pb-3 border-b border-slate-800">
                        <div class="flex items-center gap-2.5">
                            <span class="px-3 py-1 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-sm">TABLE ${ticket.tableId}</span>
                            <span class="text-xs font-mono text-slate-400">${ticket.orderId}</span>
                        </div>
                        <span class="text-xs font-bold text-slate-400">🕒 ${ticket.time}</span>
                    </div>

                    <ul class="mt-4 space-y-2.5">
                        ${ticket.items.map(i => `
                            <li class="flex items-center justify-between text-sm">
                                <span class="text-white font-bold flex items-center gap-2.5">
                                    <span class="w-6 h-6 rounded-lg bg-slate-800 text-amber-400 font-extrabold text-xs flex items-center justify-center">${i.qty}</span>
                                    ${i.name}
                                </span>
                                <span class="text-[10px] font-bold px-2 py-0.5 rounded ${i.veg ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}">
                                    ${i.veg ? 'VEG' : 'NON-VEG'}
                                </span>
                            </li>
                        `).join('')}
                    </ul>

                    ${ticket.note ? `<div class="mt-4 px-3.5 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold">📝 Note: "${ticket.note}"</div>` : ''}
                </div>

                <div class="pt-3 border-t border-slate-800">
                    ${
                        isNew
                            ? `<button onclick="advanceOrderStatus('${ticket.tableId}', '${ticket.orderId}', 'Preparing')" class="w-full py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs sm:text-sm transition shadow">
                                🔥 Start Preparing
                               </button>`
                            : `<button onclick="advanceOrderStatus('${ticket.tableId}', '${ticket.orderId}', 'Served')" class="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs sm:text-sm transition shadow">
                                ✅ Mark as Served
                               </button>`
                    }
                </div>
            </div>
        `;
    }).join('');
}

// ==========================================
// 6. OWNER / ADMIN PAGE LOGIC (admin.html)
// ==========================================
function inspectTableInAdmin(tableId) {
    inspectedAdminTable = tableId;
    renderAdminPage();
}

function resetTableSession(tableId) {
    appState.tablesData[tableId] = { status: 'Vacant', orders: [], paidVia: null };
    saveState(appState);
    if (inspectedAdminTable === tableId) inspectedAdminTable = null;
    showToast(`🧹 Table ${tableId} cleared for new guests`, 'info');
    renderAdminPage();
}

function toggleAddDishForm() {
    document.getElementById('addDishForm').classList.toggle('hidden');
}

function handleAddNewDish(e) {
    e.preventDefault();
    const name = document.getElementById('newDishName').value.trim();
    const category = document.getElementById('newDishCategory').value;
    const price = parseInt(document.getElementById('newDishPrice').value, 10);
    const veg = document.getElementById('newDishVeg').value === 'true';

    const emojis = { 'Starters': '🍢', 'Main Course': '🍛', 'Breads & Rice': '🫓', 'Beverages': '🥤' };
    appState.menuItems.unshift({
        id: 'm' + Date.now(),
        name,
        category,
        price,
        veg,
        available: true,
        emoji: emojis[category] || '🍽️',
        desc: 'Chef special freshly prepared on order'
    });
    saveState(appState);

    e.target.reset();
    document.getElementById('addDishForm').classList.add('hidden');
    showToast(`✨ "${name}" added to live Customer Menu!`, 'success');
    renderAdminPage();
}

function toggleDishAvailability(itemId) {
    const item = appState.menuItems.find(m => m.id === itemId);
    if (!item) return;
    item.available = !item.available;
    saveState(appState);
    showToast(`${item.name} marked ${item.available ? 'In Stock' : 'Out of Stock'}`, 'info');
    renderAdminPage();
}

function renderAdminPage() {
    const tablesGrid = document.getElementById('adminTablesGrid');
    if (!tablesGrid) return;

    let activeTotal = 0;
    let activeGst = 0;
    let occupied = 0;

    tablesGrid.innerHTML = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6'].map(t => {
        const data = appState.tablesData[t];
        const bill = calculateTableBill(t);
        if (data.status === 'Occupied') {
            occupied++;
            activeTotal += bill.grandTotal;
            activeGst += bill.gst;
        }

        let cardStyle = 'bg-slate-950 border-slate-800 hover:border-slate-700';
        let badge = 'bg-slate-800 text-slate-400';
        if (data.status === 'Occupied') {
            cardStyle = 'bg-amber-500/10 border-amber-500/40';
            badge = 'bg-amber-500 text-slate-950';
        } else if (data.status === 'Paid') {
            cardStyle = 'bg-emerald-500/10 border-emerald-500/40';
            badge = 'bg-emerald-500 text-slate-950';
        }

        return `
            <div onclick="inspectTableInAdmin('${t}')" class="${cardStyle} border rounded-2xl p-4 cursor-pointer transition space-y-2">
                <div class="flex items-center justify-between">
                    <span class="font-extrabold text-base text-white">${t}</span>
                    <span class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${badge}">${data.status}</span>
                </div>
                <p class="text-sm font-extrabold ${data.status === 'Vacant' ? 'text-slate-500' : 'text-white'}">
                    ${data.status === 'Vacant' ? 'Available' : `₹${bill.grandTotal}`}
                </p>
                <a href="index.html?table=${t}" target="_blank" onclick="event.stopPropagation()" class="inline-block text-[11px] font-bold text-amber-400 hover:underline">
                    Open ${t} Customer QR ↗
                </a>
            </div>
        `;
    }).join('');

    document.getElementById('kpiRevenue').textContent = `₹${appState.settledRevenueToday + activeTotal}`;
    document.getElementById('kpiOccupied').textContent = `${occupied} / 6`;
    document.getElementById('kpiGst').textContent = `₹${appState.settledGstToday + activeGst}`;

    const inspector = document.getElementById('adminTableInspector');
    if (inspectedAdminTable) {
        const tData = appState.tablesData[inspectedAdminTable];
        const tBill = calculateTableBill(inspectedAdminTable);
        inspector.classList.remove('hidden');
        inspector.innerHTML = `
            <div class="flex items-center justify-between">
                <div>
                    <h4 class="text-sm font-extrabold text-white">Table ${inspectedAdminTable} • ${tData.status}</h4>
                    <p class="text-xs text-slate-400">${tData.status === 'Vacant' ? 'Empty table' : `Bill Amount: ₹${tBill.grandTotal} (incl. ₹${tBill.gst} GST)`}</p>
                </div>
                ${tData.status !== 'Vacant' ? `<button onclick="resetTableSession('${inspectedAdminTable}')" class="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs">Clear / Reset Table</button>` : ''}
            </div>
            ${tBill.consolidatedItems.length ? `<div class="text-xs text-slate-300 bg-slate-900 rounded-xl p-3 space-y-1">${tBill.consolidatedItems.map(i => `<div class="flex justify-between"><span>${i.qty}× ${i.name}</span><span>₹${i.price * i.qty}</span></div>`).join('')}</div>` : ''}
        `;
    } else {
        inspector.classList.add('hidden');
    }

    document.getElementById('adminMenuStockList').innerHTML = appState.menuItems.map(item => `
        <div class="flex items-center justify-between bg-slate-950 border border-slate-800 px-3.5 py-2.5 rounded-xl text-xs">
            <div class="flex items-center gap-2 min-w-0">
                <span>${item.veg ? '🟢' : '🔴'}</span>
                <span class="font-bold text-slate-200 truncate">${item.name}</span>
                <span class="text-slate-400">₹${item.price}</span>
            </div>
            <button onclick="toggleDishAvailability('${item.id}')" class="px-2.5 py-1 rounded-lg font-bold text-[11px] shrink-0 ${
                item.available ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
            }">
                ${item.available ? 'In Stock' : 'Out of Stock'}
            </button>
        </div>
    `).join('');
}

// ==========================================
// 7. AUTO-DETECT WHICH PAGE IS OPEN
// ==========================================
function renderCurrentPage() {
    if (document.getElementById('customerMenuList')) renderCustomerPage();
    if (document.getElementById('kdsTicketsGrid')) renderKitchenPage();
    if (document.getElementById('adminTablesGrid')) renderAdminPage();
}

window.addEventListener('DOMContentLoaded', renderCurrentPage);