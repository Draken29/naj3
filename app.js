// Configuration
// Using relative path so it works on localhost and when deployed to the internet
const API_URL = '/api';

// State Management
let currentUser = null;
let isLoginMode = true;

// DOM Elements
const views = {
    login: document.getElementById('login-view'),
    admin: document.getElementById('admin-view'),
    store: document.getElementById('store-view')
};

const authForm = document.getElementById('auth-form');
const authTitle = document.getElementById('auth-title');
const authBtn = document.getElementById('auth-btn');
const authSwitchText = document.getElementById('auth-switch-text');
const switchAuthLink = document.getElementById('switch-auth-link');

const toast = document.getElementById('toast');
const bookingModal = document.getElementById('booking-modal');
const editModal = document.getElementById('edit-modal');
let selectedProductForBooking = null;

// Initialize App
function initApp() {
    // Check if user is already logged in (store token/info in localStorage temporarily for session)
    const storedUser = localStorage.getItem('najma_session');
    if (storedUser) {
        currentUser = JSON.parse(storedUser);
        switchView(currentUser.role === 'admin' ? 'admin' : 'store');
        loadData();
    } else {
        switchView('login');
    }
}

// Fetch Data from API
async function loadData() {
    await fetchProducts();
    if (currentUser && currentUser.role === 'admin') {
        await fetchBookings();
    }
}

async function fetchProducts() {
    try {
        const res = await fetch(`${API_URL}/products`);
        const products = await res.json();
        renderProducts(products);
    } catch (error) {
        showToast('خطأ في الاتصال بالخادم 😢');
    }
}

async function fetchBookings() {
    try {
        const res = await fetch(`${API_URL}/bookings`);
        const bookings = await res.json();
        renderBookings(bookings);
    } catch (error) {
        console.error(error);
    }
}

// Auth Switcher
switchAuthLink.addEventListener('click', (e) => {
    e.preventDefault();
    isLoginMode = !isLoginMode;
    
    if (isLoginMode) {
        authTitle.innerText = 'تسجيل الدخول';
        authBtn.innerText = 'دخول';
        authSwitchText.innerText = 'جديدة معانا؟';
        switchAuthLink.innerText = 'سجلي حساب جديد';
    } else {
        authTitle.innerText = 'إنشاء حساب جديد';
        authBtn.innerText = 'سجلي الآن';
        authSwitchText.innerText = 'عندك حساب؟';
        switchAuthLink.innerText = 'سجلي دخول';
    }
});

// Auth Submit
authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value.trim();
    
    if (!email || !password) {
        showToast('الرجاء إدخال البريد الإلكتروني وكلمة المرور');
        return;
    }

    try {
        const endpoint = isLoginMode ? '/login' : '/register';
        const res = await fetch(`${API_URL}${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        const data = await res.json();

        if (!res.ok) {
            showToast(data.error || 'حدث خطأ ما 🚫');
            return;
        }

        currentUser = data.user;
        localStorage.setItem('najma_session', JSON.stringify(currentUser));
        
        showToast(data.message + ' ✨');
        
        authForm.reset();
        switchView(currentUser.role === 'admin' ? 'admin' : 'store');
        loadData();

    } catch (error) {
        showToast('لا يمكن الاتصال بالخادم. تأكد من تشغيل الـ API 🛠️');
    }
});

// Logout
function logout() {
    currentUser = null;
    localStorage.removeItem('najma_session');
    switchView('login');
    showToast('تم تسجيل الخروج. نراكِ قريباً! 👋');
}

// Admin Add Product
document.getElementById('add-product-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('prod-name').value;
    const imageFile = document.getElementById('prod-image').files[0];
    const price = document.getElementById('prod-price').value;

    const formData = new FormData();
    formData.append('name', name);
    formData.append('price', price);
    if (imageFile) {
        formData.append('image', imageFile);
    }

    try {
        await fetch(`${API_URL}/products`, {
            method: 'POST',
            body: formData // No headers required for FormData
        });
        
        document.getElementById('add-product-form').reset();
        fetchProducts();
        showToast('تمت إضافة المنتج بنجاح! 🎀');
    } catch (error) {
        showToast('حدث خطأ أثناء إضافة المنتج.');
    }
});

// Edit Product Functions
function openEditModal(id, name, price) {
    document.getElementById('edit-prod-id').value = id;
    document.getElementById('edit-prod-name').value = name;
    document.getElementById('edit-prod-price').value = price;
    document.getElementById('edit-prod-image').value = '';
    editModal.classList.remove('hidden');
}

function closeEditModal() {
    editModal.classList.add('hidden');
}

document.getElementById('edit-product-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('edit-prod-id').value;
    const name = document.getElementById('edit-prod-name').value;
    const price = document.getElementById('edit-prod-price').value;
    const imageFile = document.getElementById('edit-prod-image').files[0];

    const formData = new FormData();
    formData.append('name', name);
    formData.append('price', price);
    if (imageFile) {
        formData.append('image', imageFile);
    }

    try {
        await fetch(`${API_URL}/products/${id}`, {
            method: 'PUT',
            body: formData
        });
        
        closeEditModal();
        fetchProducts();
        showToast('تم تعديل المنتج بنجاح! ✨');
    } catch (error) {
        showToast('حدث خطأ أثناء تعديل المنتج.');
    }
});

async function deleteProduct(id) {
    try {
        await fetch(`${API_URL}/products/${id}`, {
            method: 'DELETE'
        });
        fetchProducts();
        showToast('تم حذف المنتج بنجاح 🗑️');
    } catch (error) {
        showToast('خطأ أثناء الحذف.');
    }
}

// Rendering Products
function renderProducts(products) {
    const adminGrid = document.getElementById('admin-products-grid');
    const customerGrid = document.getElementById('customer-products-grid');
    
    let adminHTML = '';
    let customerHTML = '';

    if (products.length === 0) {
        const emptyMsg = '<p style="grid-column: 1/-1; text-align: center; color: var(--text-light);">لا توجد منتجات حالياً 🥺</p>';
        adminGrid.innerHTML = emptyMsg;
        customerGrid.innerHTML = emptyMsg;
        return;
    }

    products.forEach(p => {
        const imgSrc = p.image ? p.image : 'https://via.placeholder.com/400x250?text=صورة+غير+متاحة';
        const safeName = p.name ? p.name : 'بدون اسم';
        const safePrice = p.price ? p.price : '';
        const escapedName = safeName.replace(/'/g, "\\'");
        
        // Admin Card
        adminHTML += `
            <div class="product-card">
                <img src="${imgSrc}" alt="${safeName}" class="product-image" onerror="this.onerror=null; this.style.display='none';">
                <div class="product-info">
                    <h4 class="product-name">${safeName}</h4>
                    <div class="product-price">${safePrice}</div>
                    <div class="admin-controls">
                        <button class="btn" style="background: #FFE4E1; color: #FF6B6B; padding: 10px; border-radius: 10px; flex: 1;" onclick="deleteProduct(${p.id})"><i class="fa-solid fa-trash"></i> حذف</button>
                        <button class="btn" style="background: #E0F2FE; color: var(--primary-dark); padding: 10px; border-radius: 10px; flex: 1;" onclick="openEditModal(${p.id}, '${escapedName}', '${safePrice}')"><i class="fa-solid fa-pen"></i> تعديل</button>
                    </div>
                </div>
            </div>
        `;

        // Customer Card
        customerHTML += `
            <div class="product-card">
                <img src="${imgSrc}" alt="${safeName}" class="product-image" onerror="this.onerror=null; this.style.display='none';">
                <div class="product-info">
                    <h4 class="product-name">${safeName}</h4>
                    <div class="product-price">${safePrice}</div>
                    <button class="btn primary-btn" onclick="openBookingModal('${escapedName}')"><i class="fa-solid fa-bag-shopping"></i> احجزي الآن</button>
                </div>
            </div>
        `;
    });

    adminGrid.innerHTML = adminHTML;
    customerGrid.innerHTML = customerHTML;
}

// Rendering Bookings (Admin only)
function renderBookings(bookings) {
    const tbody = document.getElementById('bookings-body');
    if (!bookings || bookings.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" style="text-align: center;">لا توجد حجوزات حالياً</td></tr>';
        return;
    }

    tbody.innerHTML = bookings.map(b => `
        <tr>
            <td>${b.email}</td>
            <td>${b.productName}</td>
            <td dir="ltr">${new Date(b.date).toLocaleDateString('ar-EG')}</td>
        </tr>
    `).join('');
}

// View Management
function switchView(viewName) {
    Object.keys(views).forEach(k => {
        if(views[k]) {
            views[k].classList.add('hidden');
            views[k].classList.remove('active');
        }
    });
    
    if(views[viewName]) {
        views[viewName].classList.remove('hidden');
        // slight delay for animation
        setTimeout(() => views[viewName].classList.add('active'), 50);
    }

    if (viewName === 'admin' && currentUser) {
        document.getElementById('admin-name').innerText = `أهلاً، ${currentUser.email}`;
    } else if (viewName === 'store' && currentUser) {
        document.getElementById('customer-name').innerText = `أهلاً، ${currentUser.email} الجميلة 🎀`;
    }
}

// Booking System
function openBookingModal(productName) {
    selectedProductForBooking = productName;
    document.getElementById('booking-item-name').innerText = productName;
    bookingModal.classList.remove('hidden');
}

function closeBookingModal() {
    bookingModal.classList.add('hidden');
    selectedProductForBooking = null;
}

async function confirmBooking() {
    try {
        await fetch(`${API_URL}/bookings`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: currentUser.email, productName: selectedProductForBooking })
        });
        
        const itemName = selectedProductForBooking;
        closeBookingModal();
        showToast(`تم حجز "${itemName}" بنجاح! سيتم التواصل معكِ قريباً 🎉`);
    } catch (error) {
        showToast('حدث خطأ أثناء الحجز. حاولي مرة أخرى.');
    }
}

// Toast Notifications
let toastTimeout;
function showToast(message) {
    toast.innerText = message;
    toast.classList.remove('hidden');
    
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
        toast.classList.add('hidden');
    }, 3000);
}

// Start app
initApp();
