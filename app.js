/* ════════════════════════════════════════════
   VRAI — Shared App Logic
   ════════════════════════════════════════════ */

const VRAI = {
  /* ── DATA STORE ─────────────────────── */
  store: {
    getBrands() {
      return JSON.parse(localStorage.getItem('vrai_brands') || '[]');
    },
    saveBrand(brand) {
      const brands = this.getBrands();
      brand.id = brand.id || 'brand_' + Date.now();
      brand.createdAt = new Date().toISOString();
      brands.push(brand);
      localStorage.setItem('vrai_brands', JSON.stringify(brands));
      return brand;
    },
    getCurrentBrand() {
      const id = localStorage.getItem('vrai_current_brand');
      if (!id) return null;
      return this.getBrands().find(b => b.id === id);
    },
    setCurrentBrand(id) {
      localStorage.setItem('vrai_current_brand', id);
    },
    logout() {
      localStorage.removeItem('vrai_current_brand');
    },

    getProducts(brandId = null) {
      const all = JSON.parse(localStorage.getItem('vrai_products') || '[]');
      return brandId ? all.filter(p => p.brandId === brandId) : all;
    },
    saveProduct(product) {
      const all = JSON.parse(localStorage.getItem('vrai_products') || '[]');
      product.id = product.id || 'sku_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
      product.createdAt = new Date().toISOString();
      product.scans = 0;
      all.push(product);
      localStorage.setItem('vrai_products', JSON.stringify(all));
      return product;
    },
    getProductById(id) {
      const all = JSON.parse(localStorage.getItem('vrai_products') || '[]');
      return all.find(p => p.id === id);
    },
    incrementScans(id) {
      const all = JSON.parse(localStorage.getItem('vrai_products') || '[]');
      const product = all.find(p => p.id === id);
      if (product) {
        product.scans = (product.scans || 0) + 1;
        product.lastScannedAt = new Date().toISOString();
        localStorage.setItem('vrai_products', JSON.stringify(all));
      }
      return product;
    },
    logScan(scanRecord) {
      const scans = JSON.parse(localStorage.getItem('vrai_scans') || '[]');
      scanRecord.timestamp = new Date().toISOString();
      scans.push(scanRecord);
      localStorage.setItem('vrai_scans', JSON.stringify(scans));
    },
    getScans(brandId = null) {
      const scans = JSON.parse(localStorage.getItem('vrai_scans') || '[]');
      if (!brandId) return scans;
      const products = this.getProducts(brandId);
      const productIds = products.map(p => p.id);
      return scans.filter(s => productIds.includes(s.productId));
    }
  },

  /* ── IMAGE PROCESSING ───────────────── */
  image: {
    fileToBase64(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    },

    // Perceptual hash via average-hash on 8x8 grayscale grid
    async perceptualHash(imageSource) {
      return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = 8;
          canvas.height = 8;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, 8, 8);
          const data = ctx.getImageData(0, 0, 8, 8).data;
          const gray = [];
          for (let i = 0; i < data.length; i += 4) {
            gray.push(0.299 * data[i] + 0.587 * data[i+1] + 0.114 * data[i+2]);
          }
          const avg = gray.reduce((a,b) => a+b, 0) / gray.length;
          const hash = gray.map(v => v > avg ? '1' : '0').join('');
          resolve(hash);
        };
        img.onerror = () => resolve(null);
        img.src = imageSource;
      });
    },

    hammingDistance(a, b) {
      if (!a || !b || a.length !== b.length) return Infinity;
      let d = 0;
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++;
      return d;
    },

    similarity(hashA, hashB) {
      const dist = this.hammingDistance(hashA, hashB);
      if (dist === Infinity) return 0;
      return Math.round((1 - dist / hashA.length) * 100);
    }
  },

  /* ── QR & VERIFICATION ───────────────── */
  qr: {
    generateVerifyUrl(productId) {
      const base = window.location.origin + window.location.pathname.replace(/[^/]+$/, '');
      return `${base}verify.html?id=${productId}`;
    }
  },

  /* ── UTILITIES ───────────────────────── */
  toast(msg, duration = 3000) {
    let el = document.querySelector('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), duration);
  },

  formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  },

  /* ── INIT ──────────────────────────── */
  initNav() {
    const nav = document.getElementById('nav');
    if (nav) {
      window.addEventListener('scroll', () => {
        nav.classList.toggle('scrolled', window.scrollY > 20);
      });
    }
    // Fade-up observer
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); });
    }, { threshold: 0.12 });
    document.querySelectorAll('.fade-up').forEach(el => observer.observe(el));
  }
};

document.addEventListener('DOMContentLoaded', () => VRAI.initNav());
