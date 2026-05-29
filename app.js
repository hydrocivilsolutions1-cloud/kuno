// BookHive App.js - Shared functionality

const { createClient } = supabase

const supabaseClient = createClient(
  'https://vnqkkhjftoayfwqilaxg.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZucWtraGpmdG9heWZ3cWlsYXhnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc0NTI4NDMsImV4cCI6MjA5MzAyODg0M30.Md7lo_-WMr_XWddtJJcqgMqRFBqqjNvO8jWHjmBnWvs'
)

// User session management
async function getUser() {
  const { data: { user } } = await supabaseClient.auth.getUser()
  return user
}

async function getUserProfile() {
  const user = await getUser()
  if (!user) return null
  const { data: profile, error } = await supabaseClient
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single()
  return profile
}

function requireAuth() {
  const user = supabaseClient.auth.getUser()
  if (!user) {
    window.location.href = 'auth.html'
    return false
  }
  return true
}

async function requireSeller() {
  const { data: { user } } = await supabaseClient.auth.getUser()
  if (!user) {
    window.location.href = 'auth.html'
    return false
  }
  const { data: profile } = await supabaseClient
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single()
  if (!profile || !['seller', 'admin'].includes(profile.role)) {
    window.location.href = 'index.html'
    return false
  }
  return true
}

async function requireAdmin() {
  const { data: { user } } = await supabaseClient.auth.getUser()
  if (!user) {
    window.location.href = 'auth.html'
    return false
  }
  const { data: profile } = await supabaseClient
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single()
  if (!profile || profile.role !== 'admin') {
    window.location.href = 'index.html'
    return false
  }
  return true
}

// Admin guard function for admin pages
async function adminGuard() {
  const { data: { user } } = await supabaseClient.auth.getUser()
  if (!user) { window.location.href = '/auth.html'; return false; }
  const { data: profile } = await supabaseClient
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single()
  if (!profile || profile.role !== 'admin') {
    window.location.href = '/index.html'
    return false
  }
  return true
}

// Formatting utilities
function formatPrice(amount) {
  return 'MWK ' + Number(amount).toLocaleString('en-MW')
}

function formatDate(date) {
  if (!date) return ''
  const d = new Date(date)
  const day = d.getDate().toString().padStart(2, '0')
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const month = months[d.getMonth()]
  const year = d.getFullYear()
  return day + ' ' + month + ' ' + year
}

// Toast notifications
let toastContainer = null

function getToastContainer() {
  if (!toastContainer) {
    toastContainer = document.createElement('div')
    toastContainer.className = 'toast-container'
    document.body.appendChild(toastContainer)
  }
  return toastContainer
}

function showToast(message, type = 'info') {
  const container = getToastContainer()
  const toast = document.createElement('div')
  toast.className = 'toast ' + type
  toast.innerHTML = '<div>' + message + '</div>'
  container.appendChild(toast)
  
  setTimeout(() => {
    toast.remove()
  }, 5000)
}

// Cart management
function getCart() {
  const cart = localStorage.getItem('bookhive_cart')
  return cart ? JSON.parse(cart) : []
}

function setCart(cart) {
  localStorage.setItem('bookhive_cart', JSON.stringify(cart))
  updateCartBadge()
}

function addToCart(book) {
  const cart = getCart()
  const existing = cart.find(item => item.id === book.id)
  if (!existing) {
    cart.push({
      id: book.id,
      title: book.title,
      author: book.author,
      price: book.price,
      format: book.format,
      cover_url: book.cover_url
    })
    setCart(cart)
    showToast('Added to cart', 'success')
  }
}

function removeFromCart(bookId) {
  const cart = getCart()
  const filtered = cart.filter(item => item.id !== bookId)
  setCart(filtered)
}

function clearCart() {
  setCart([])
}

function getCartTotal() {
  const cart = getCart()
  return cart.reduce((sum, item) => sum + Number(item.price), 0)
}

function updateCartBadge() {
  const badges = document.querySelectorAll('.cart-count')
  const count = getCart().length
  badges.forEach(badge => {
    badge.textContent = count
    badge.style.display = count > 0 ? 'flex' : 'none'
  })
}

// Navbar rendering
function renderNavbar() {
  const navbar = document.createElement('nav')
  navbar.className = 'navbar'
  navbar.innerHTML = `
    <div class="navbar-container">
      <a href="index.html" class="navbar-logo">BookHive</a>
      <div class="navbar-links" id="navbar-links">
      </div>
      <div class="navbar-actions">
        <a href="cart.html" class="navbar-link cart-badge">
          <i class="ti ti-shopping-cart"></i>
          <span class="cart-count">0</span>
        </a>
        <a href="dashboard.html" class="navbar-link" id="nav-dashboard" style="display: none;">
          <i class="ti ti-user"></i> Dashboard
        </a>
        <a href="auth.html" class="navbar-link" id="nav-auth">
          <i class="ti ti-login"></i> Login
        </a>
      </div>
    </div>
  `
  
  document.body.insertBefore(navbar, document.body.firstChild)
  
  // Load auth state and render links
  loadAuthState()
}

async function loadAuthState() {
  const { data: { user } } = await supabaseClient.auth.getUser()
  const navLinks = document.getElementById('navbar-links')
  const mobileMenu = document.getElementById('mobile-menu')
  const navDashboard = document.getElementById('nav-dashboard')
  const navAuth = document.getElementById('nav-auth')
  
  const publicLinks = `
    <a href="index.html" class="navbar-link">Home</a>
    <a href="shop.html" class="navbar-link">Browse</a>
    <a href="donate.html" class="navbar-link">Donate</a>
  `
  
  if (user) {
    const { data: profile } = await supabaseClient
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single()
    
    navDashboard.style.display = 'inline-flex'
    
    let dashboardLink = 'dashboard.html'
    if (profile?.role === 'admin') {
      dashboardLink = 'admin/index.html'
    } else if (profile?.role === 'seller') {
      dashboardLink = 'seller/dashboard.html'
    }
    navDashboard.href = dashboardLink
    
    navAuth.innerHTML = '<i class="ti ti-logout"></i> Logout'
    navAuth.href = '#'
    navAuth.addEventListener('click', async (e) => {
      e.preventDefault()
      await supabaseClient.auth.signOut()
      window.location.href = 'index.html'
    })
  } else {
    navLinks.innerHTML = publicLinks
    mobileMenu.innerHTML = `
      <a href="index.html" class="navbar-link">Home</a>
      <a href="shop.html" class="navbar-link">Browse</a>
      <a href="donate.html" class="navbar-link">Donate</a>
      <a href="auth.html" class="navbar-link">Login</a>
    `
  }
  
  updateCartBadge()
}

// Footer rendering
function renderFooter() {
  const footer = document.createElement('footer')
  footer.className = 'footer'
  footer.innerHTML = `
    <div class="footer-container">
      <div class="footer-col">
        <h4>BookHive</h4>
        <p style="color: #cbd5e1; font-size: 0.9rem;">Knowledge lives here. Your premier marketplace for books in Malawi.</p>
      </div>
      <div class="footer-col">
        <h4>Quick Links</h4>
        <div class="footer-links">
          <a href="index.html" class="footer-link">Home</a>
          <a href="shop.html" class="footer-link">Browse Books</a>
          <a href="donate.html" class="footer-link">Donate</a>
        </div>
      </div>
      <div class="footer-col">
        <h4>Contact</h4>
        <div class="footer-links">
          <a href="https://wa.me/265887942211" class="footer-link">WhatsApp Support</a>
          <a href="mailto:kambirinyawellington@gmail.com" class="footer-link">Email Us</a>
        </div>
      </div>
    </div>
    <div class="footer-bottom">
      &copy; 2024 BookHive. All rights reserved.
    </div>
  `
  
  document.body.appendChild(footer)
}

// Page initialization
function initPage() {
  renderNavbar()
  renderFooter()
  updateCartBadge()
}

// Enhanced mobile menu toggle with better DOM handling
function setupMobileMenu() {
  const hamburger = document.getElementById('hamburger')
  const mobileMenu = document.getElementById('mobile-menu')
  
  if (hamburger && mobileMenu) {
    hamburger.addEventListener('click', function() {
      mobileMenu.classList.toggle('active')
    })
    
    // Close menu when clicking on a link
    const mobileLinks = mobileMenu.querySelectorAll('.navbar-link')
    mobileLinks.forEach(link => {
      link.addEventListener('click', function() {
        mobileMenu.classList.remove('active')
      })
    })
  }
}

// Star rating helper
function renderStars(rating, interactive = false) {
  let html = ''
  for (let i = 1; i <= 5; i++) {
    let starClass = 'star ti ti-star'
    if (i <= Math.floor(rating)) {
      starClass += ' star-filled'
    } else if (i === Math.ceil(rating) && rating % 1 !== 0) {
      starClass = 'star ti ti-star-half star-filled'
    } else {
      starClass += ' star-empty'
    }
    html += '<i class="' + starClass + '"></i>'
  }
  return html
}

// BookCard component
function createBookCard(book) {
  const card = document.createElement('div')
  card.className = 'book-card'
  card.dataset.id = book.id
  
  card.innerHTML = `
    <div style="position: relative;">
      <img src="${book.cover_url || ''}" alt="${book.title}" class="book-cover" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect width=%22100%22 height=%22100%22 fill=%22%230f172a%22/><text x=%2250%25%22 y=%2255%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 fill=%22%23ffffff%22 font-size=%2212%22>Book</text></svg'">
      <span class="book-badge">${book.format === 'digital' ? 'Digital' : book.format === 'physical' ? 'Physical' : 'Both'}</span>
    </div>
    <div class="book-content">
      <h3 class="book-title">${book.title}</h3>
      <p class="book-author">${book.author}</p>
      ${book.categories?.name ? `<p class="book-category">${book.categories.name}</p>` : ''}
      <div class="book-rating">${renderStars(book.average_rating || 0)}</div>
      <div class="book-price">${formatPrice(book.price)}</div>
      <div class="book-actions">
        <button class="btn btn-primary" onclick="event.stopPropagation(); addToCart(${JSON.stringify(book).replace(/"/g, '&quot;')})"><i class="ti ti-shopping-cart"></i> Cart</button>
        <button class="btn btn-outline btn-icon" onclick="event.stopPropagation(); toggleWishlist('${book.id}')"><i class="ti ti-heart"></i></button>
      </div>
    </div>
  `
  
  card.addEventListener('click', () => {
    window.location.href = 'book.html?id=' + book.id
  })
  
  return card
}

async function toggleWishlist(bookId) {
  const user = await getUser()
  if (!user) {
    showToast('Please login to add to wishlist', 'info')
    return
  }
  
  const { data: existing } = await supabaseClient
    .from('wishlists')
    .select('id')
    .eq('user_id', user.id)
    .eq('book_id', bookId)
    .single()
  
  if (existing) {
    await supabaseClient.from('wishlists').delete().eq('id', existing.id)
    showToast('Removed from wishlist', 'info')
  } else {
    await supabaseClient.from('wishlists').insert({
      user_id: user.id,
      book_id: bookId
    })
    showToast('Added to wishlist', 'success')
  }
}

// Helper to get URL parameters
function getUrlParam(param) {
  const urlParams = new URLSearchParams(window.location.search)
  return urlParams.get(param)
}

// Image fallback handler
function handleImageError(img) {
  img.src = 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect width=%22100%22 height=%22100%22 fill=%22%230f172a%22/><text x=%2250%25%22 y=%2255%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 fill=%22%23ffffff%22 font-size=%2212%22>Book</text></svg>'
}