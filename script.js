const AppState = {
  cart: JSON.parse(localStorage.getItem('tb_cart')) || [],
  appliedCoupon: JSON.parse(localStorage.getItem('tb_coupon')) || null,
  anonymousMode: false,
  midnightSlot: false,
  giftWrapEnabled: false,
  waxSealEnabled: false,
  riderTip: 0,

  save() {
    localStorage.setItem('tb_cart', JSON.stringify(this.cart));
    localStorage.setItem('tb_coupon', JSON.stringify(this.appliedCoupon));
    this.updateUI();
  },

  getQty(id) {
    const item = this.cart.find(i => i.id === id);
    return item ? item.qty : 0;
  },

  addToCart(product) {
    const existing = this.cart.find(i => i.id === product.id);
    if (existing) {
      existing.qty += 1;
    } else {
      this.cart.push({ ...product, qty: 1 });
    }
    this.save();
    AppUI.showToast(`"${product.title}" added to bag!`);
  },

  updateQty(id, delta) {
    const item = this.cart.find(i => i.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      this.cart = this.cart.filter(i => i.id !== id);
    }
    this.save();
  },

  clearCart() {
    this.cart = [];
    this.appliedCoupon = null;
    this.save();
  },

  applyCoupon(code) {
    if (code === 'RAKHI50') {
      this.appliedCoupon = { code: 'RAKHI50', discount: 50, type: 'flat' };
      AppUI.showToast('🎉 RAKHI50 applied! ₹50 Saved');
    } else if (code === 'TOHFA15') {
      this.appliedCoupon = { code: 'TOHFA15', discount: 15, type: 'percent' };
      AppUI.showToast('🎉 TOHFA15 applied! 15% OFF');
    }
    this.save();
  },

  getPricing() {
    const subtotal = this.cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    let discount = 0;
    if (this.appliedCoupon && subtotal > 0) {
      if (this.appliedCoupon.type === 'percent') {
        discount = Math.round((subtotal * this.appliedCoupon.discount) / 100);
      } else {
        discount = Math.min(this.appliedCoupon.discount, subtotal);
      }
    }
    const addons = (this.giftWrapEnabled ? 29 : 0) + (this.waxSealEnabled ? 19 : 0) + this.riderTip;
    const grandTotal = Math.max(0, subtotal - discount + addons);
    return { subtotal, discount, addons, grandTotal };
  },

  updateUI() {
    const totalCount = this.cart.reduce((s, i) => s + i.qty, 0);
    const { subtotal, discount, addons, grandTotal } = this.getPricing();

    document.querySelectorAll('.cart-count-badge').forEach(el => el.textContent = totalCount);
    
    const navTotal = document.getElementById('navCartTotal');
    if (navTotal) navTotal.textContent = `₹${grandTotal.toLocaleString('en-IN')}`;

    const floatBar = document.getElementById('floatingBlinkitBar');
    const floatSub = document.getElementById('floatingCartSubtotal');
    if (floatBar) {
      if (totalCount > 0) {
        floatBar.classList.remove('hidden');
        setTimeout(() => floatBar.classList.remove('translate-y-24', 'opacity-0'), 10);
        if (floatSub) floatSub.textContent = `₹${grandTotal.toLocaleString('en-IN')} total`;
      } else {
        floatBar.classList.add('translate-y-24', 'opacity-0');
        setTimeout(() => floatBar.classList.add('hidden'), 300);
      }
    }

    // Render Drawer List
    const drawerList = document.getElementById('cartDrawerList');
    if (drawerList) {
      if (this.cart.length === 0) {
        drawerList.innerHTML = `<div class="text-center py-8 text-slate-500 font-bold text-xs">Aapka gift bag khali hai!</div>`;
      } else {
        drawerList.innerHTML = this.cart.map(item => `
          <div class="flex items-center justify-between gap-3 p-2.5 bg-[#090e17] rounded-2xl border border-slate-800">
            <img src="${item.image}" alt="${item.title}" class="w-12 h-12 rounded-xl object-cover" />
            <div class="flex-1 min-w-0">
              <h5 class="font-bold text-xs text-white truncate">${item.title}</h5>
              <p class="text-[11px] font-black text-amber-400">₹${item.price}</p>
            </div>
            <div class="flex items-center gap-2 bg-emerald-600 text-white px-2 py-1 rounded-xl text-xs font-black">
              <button onclick="AppState.updateQty('${item.id}', -1)" class="w-4 h-4 flex items-center justify-center">-</button>
              <span>${item.qty}</span>
              <button onclick="AppState.updateQty('${item.id}', 1)" class="w-4 h-4 flex items-center justify-center">+</button>
            </div>
          </div>
        `).join('');
      }
    }

    const drawerSub = document.getElementById('cartDrawerSubtotal');
    if (drawerSub) drawerSub.textContent = `₹${subtotal.toLocaleString('en-IN')}`;
    
    const discRow = document.getElementById('cartDiscountRow');
    const discVal = document.getElementById('cartDrawerDiscount');
    if (discRow && discVal) {
      if (discount > 0) {
        discRow.classList.remove('hidden');
        discVal.textContent = `-₹${discount.toLocaleString('en-IN')}`;
      } else {
        discRow.classList.add('hidden');
      }
    }

    const addRow = document.getElementById('cartAddonsRow');
    const addVal = document.getElementById('cartDrawerAddons');
    if (addRow && addVal) {
      if (addons > 0) {
        addRow.classList.remove('hidden');
        addVal.textContent = `+₹${addons.toLocaleString('en-IN')}`;
      } else {
        addRow.classList.add('hidden');
      }
    }

    const grandVal = document.getElementById('cartGrandTotal');
    if (grandVal) grandVal.textContent = `₹${grandTotal.toLocaleString('en-IN')}`;

    if (typeof renderStoreGrid === 'function') renderStoreGrid();
  }
};

const AppUI = {
  showToast(msg) {
    const existing = document.getElementById('globalToast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = 'globalToast';
    toast.className = 'fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-2.5 rounded-full border border-amber-500/50 shadow-2xl transition-all duration-300 transform translate-y-4 opacity-0 flex items-center gap-2';
    toast.innerHTML = `<span>✨</span><span>${msg}</span>`;
    document.body.appendChild(toast);

    setTimeout(() => toast.classList.remove('translate-y-4', 'opacity-0'), 10);
    setTimeout(() => {
      toast.classList.add('opacity-0');
      setTimeout(() => toast.remove(), 300);
    }, 2500);
  }
};

function triggerOrderCelebration() {
  const canvas = document.getElementById('confettiCanvas');
  if (!canvas) return;
  canvas.classList.remove('hidden');
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const particles = Array.from({ length: 60 }).map(() => ({
    x: canvas.width / 2,
    y: canvas.height / 2,
    vx: (Math.random() - 0.5) * 12,
    vy: (Math.random() - 0.5) * 12 - 4,
    color: ['#f59e0b', '#f43f5e', '#10b981', '#38bdf8'][Math.floor(Math.random() * 4)],
    size: Math.random() * 6 + 3,
    alpha: 1
  }));

  let frame = 0;
  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.2;
      p.alpha -= 0.015;
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    frame++;
    if (frame < 60) requestAnimationFrame(animate);
    else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      canvas.classList.add('hidden');
    }
  }
  animate();
}

function toggleAiBot() {
  const bot = document.getElementById('aiBotWidget');
  if (bot) bot.classList.toggle('hidden');
}

function sendAiMessage() {
  const input = document.getElementById('aiUserInput');
  const text = input.value.trim().toLowerCase();
  if (!text) return;
  
  const box = document.getElementById('aiChatMessages');
  box.innerHTML += `<div class="text-right"><span class="bg-amber-500 text-slate-950 font-bold px-3 py-1.5 rounded-2xl inline-block text-xs">${text}</span></div>`;
  input.value = '';

  setTimeout(() => {
    let reply = "Yeh lijiye aapke liye curated hampers! ✨";
    if (text.includes('rakhi')) reply = "Raksha Bandhan special: Silver Rakhi Combos 12 mins me dispatch ho rahe hain! 🪢";
    else if (text.includes('birthday')) reply = "Birthday Special: Confetti Mug & Truffle Boxes instant delivery available! 🎂";
    
    box.innerHTML += `<div class="bg-[#121926] p-3 rounded-2xl border border-slate-800 text-slate-300 leading-relaxed text-xs">🤖 ${reply}</div>`;
    box.scrollTop = box.scrollHeight;
  }, 500);
}

let wheelSpinning = false;
function spinLuckyWheel() {
  if (wheelSpinning) return;
  wheelSpinning = true;
  const wheel = document.getElementById('conicWheelGraphic');
  const randomDeg = 1440 + Math.floor(Math.random() * 360);
  wheel.style.transform = `rotate(${randomDeg}deg)`;

  setTimeout(() => {
    wheelSpinning = false;
    AppState.applyCoupon('RAKHI50');
    document.getElementById('wheelResultText').innerHTML = `🎉 Congratulations! Aapne <strong>₹50 Flat OFF</strong> jeeta!`;
  }, 4600);
}

window.AppState = AppState;
window.AppUI = AppUI;
window.triggerOrderCelebration = triggerOrderCelebration;
window.toggleAiBot = toggleAiBot;
window.sendAiMessage = sendAiMessage;
window.spinLuckyWheel = spinLuckyWheel;

document.addEventListener('DOMContentLoaded', () => {
  const loader = document.getElementById('tohfaLoader');
  if (loader) {
    setTimeout(() => {
      loader.classList.add('opacity-0');
      setTimeout(() => loader.remove(), 700);
    }, 600);
  }
  AppState.updateUI();
});