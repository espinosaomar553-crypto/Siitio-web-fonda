/* =========================================================
   FONDA TRADICIONAL — script.js
   Conectado al backend Node.js/Express en localhost:3000
   ========================================================= */

const API_URL = 'api';

document.addEventListener('DOMContentLoaded', () => {

  /* ---------- 1. MENÚ HAMBURGUESA (MÓVIL) ---------- */
  const burgerBtn  = document.getElementById('burgerBtn');
  const navLinksEl = document.getElementById('navLinks');

  burgerBtn.addEventListener('click', () => {
    const isOpen = navLinksEl.classList.toggle('is-open');
    burgerBtn.classList.toggle('is-open', isOpen);
    burgerBtn.setAttribute('aria-expanded', isOpen);
    burgerBtn.setAttribute('aria-label', isOpen ? 'Cerrar menú' : 'Abrir menú');
  });

  document.querySelectorAll('[data-nav]').forEach(link => {
    link.addEventListener('click', () => {
      navLinksEl.classList.remove('is-open');
      burgerBtn.classList.remove('is-open');
      burgerBtn.setAttribute('aria-expanded', 'false');
    });
  });

  /* ---------- 2. SOMBRA EN NAV AL HACER SCROLL ---------- */
  const navEl = document.getElementById('nav');
  const onScrollNav = () => {
    navEl.classList.toggle('is-scrolled', window.scrollY > 12);
  };
  window.addEventListener('scroll', onScrollNav, { passive: true });
  onScrollNav();

  /* ---------- 3. ANIMACIONES SUAVES AL HACER SCROLL ---------- */
  const revealEls = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const delay = (entry.target.dataset.revealIndex || 0) * 40;
          setTimeout(() => entry.target.classList.add('is-visible'), delay);
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -60px 0px' });

    revealEls.forEach((el, i) => {
      el.dataset.revealIndex = i % 12;
      revealObserver.observe(el);
    });
  } else {
    revealEls.forEach(el => el.classList.add('is-visible'));
  }

  /* ---------- 4. BOTÓN "VOLVER ARRIBA" ---------- */
  const backToTopBtn = document.getElementById('backToTop');
  const onScrollBackToTop = () => {
    backToTopBtn.classList.toggle('is-visible', window.scrollY > 500);
  };
  window.addEventListener('scroll', onScrollBackToTop, { passive: true });
  onScrollBackToTop();
  backToTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  /* ---------- 5. RESALTADO AUTOMÁTICO DE SECCIÓN ACTIVA ---------- */
  const sections     = document.querySelectorAll('section[id]');
  const navLinkItems = document.querySelectorAll('.nav__link[data-nav]');

  const setActiveLink = (id) => {
    navLinkItems.forEach(link => {
      link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
    });
  };

  if ('IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) setActiveLink(entry.target.id);
      });
    }, { rootMargin: '-40% 0px -50% 0px', threshold: 0 });

    sections.forEach(section => sectionObserver.observe(section));
  }

  /* ---------- 6. TABS DEL MENÚ — carga desde el backend ---------- */
  const menuTabs   = document.querySelectorAll('.menu__tab');
  const menuPanels = document.querySelectorAll('.menu__panel');

  // Renderiza tarjetas con imagen en el panel indicado
  function renderItems(panelId, items) {
    const panel = document.getElementById(panelId);
    if (!panel) return;

    if (!items || items.length === 0) {
      panel.innerHTML = '<p style="color:rgba(255,255,255,.6);padding:1rem 0">Sin productos disponibles.</p>';
      return;
    }

    const toImgPath = (nombre) =>
      `imagenes/${nombre.toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')  // quita tildes: á→a, é→e…
        .replace(/\s*\(.*?\)/g, '')
        .trim()}.jpg`;

    const grid = panel.querySelector('.menu__cards') || document.createElement('div');
    grid.className = 'menu__cards';
    grid.innerHTML = items.map(item => {
      const nombreEsc = item.nombre.replace(/'/g, "\\'");
      const precio    = parseFloat(item.precio);
      return `
      <div class="menu__card reveal is-visible">
        <div class="menu__card-img">
          <img src="${toImgPath(item.nombre)}" alt="${item.nombre}" loading="lazy"
               onerror="this.style.display='none'">
        </div>
        <div class="menu__card-body">
          <div class="menu__card-body-row">
            <span class="menu__card-name">${item.nombre}</span>
            <span class="menu__card-price">$${precio.toFixed(2)}</span>
          </div>
          <button class="menu__card-add"
                  onclick="window._addToCart('${nombreEsc}', ${precio})"
                  aria-label="Agregar ${item.nombre} al pedido">+ Agregar</button>
        </div>
      </div>`;
    }).join('');

    if (!panel.querySelector('.menu__cards')) panel.appendChild(grid);
  }

  // Cargar menú desde el backend
  async function cargarMenu() {
    try {
      const res  = await fetch(`${API_URL}/menu.php`);
      const json = await res.json();

      if (json.ok) {
        renderItems('comidas', json.data.comidas);
        renderItems('bebidas', json.data.bebidas);
      }
    } catch {
      // Si el backend no responde, el HTML estático del menú sigue visible
      console.warn('Backend no disponible — mostrando menú estático del HTML.');
    }
  }

  cargarMenu();

  // Lógica de tabs (igual que antes)
  menuTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const targetId = tab.dataset.target;

      menuTabs.forEach(t => {
        t.classList.toggle('active', t === tab);
        t.setAttribute('aria-selected', t === tab);
      });

      menuPanels.forEach(panel => {
        const isTarget = panel.id === targetId;
        panel.classList.toggle('active', isTarget);
        panel.hidden = !isTarget;

        if (isTarget) {
          panel.querySelectorAll('.reveal').forEach(item => item.classList.add('is-visible'));
        }
      });
    });
  });

  /* ---------- 7. FORMULARIO DE CONTACTO — envía al backend ---------- */
  const contactForm = document.getElementById('contactForm');
  const formNote    = document.getElementById('formNote');

  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name    = contactForm.name.value.trim();
    const phone   = contactForm.phone.value.trim();
    const message = contactForm.message.value.trim();

    if (!name || !phone || !message) {
      formNote.textContent = 'Por favor completa todos los campos antes de enviar.';
      formNote.classList.remove('is-success');
      return;
    }

    const submitBtn = contactForm.querySelector('button[type="submit"]');
    submitBtn.disabled     = true;
    submitBtn.textContent  = 'Enviando…';

    try {
      const res  = await fetch(`${API_URL}/contactos.php`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ name, phone, message })
      });
      const json = await res.json();

      formNote.textContent = json.mensaje;
      formNote.classList.toggle('is-success', json.ok);
      if (json.ok) contactForm.reset();

    } catch {
      formNote.textContent = 'No se pudo conectar al servidor. Inténtalo de nuevo.';
      formNote.classList.remove('is-success');
    } finally {
      submitBtn.disabled    = false;
      submitBtn.textContent = 'Enviar mensaje';
    }
  });

  /* ---------- 8. AÑO ACTUAL EN EL FOOTER ---------- */
  document.getElementById('year').textContent = new Date().getFullYear();

  /* ---------- 9. CARRITO ---------- */
  const cart = {};

  const cartFab     = document.getElementById('cartFab');
  const cartCount   = document.getElementById('cartCount');
  const cartPanel   = document.getElementById('cartPanel');
  const cartOverlay = document.getElementById('cartOverlay');
  const cartClose   = document.getElementById('cartClose');
  const cartList    = document.getElementById('cartList');
  const cartEmpty   = document.getElementById('cartEmpty');
  const cartFooter  = document.getElementById('cartFooter');
  const cartTotal   = document.getElementById('cartTotal');
  const cartClear   = document.getElementById('cartClear');

  // Inyectar botón "Agregar" en cada tarjeta estática
  document.querySelectorAll('.menu__card').forEach(card => {
    const nameEl  = card.querySelector('.menu__card-name');
    const priceEl = card.querySelector('.menu__card-price');
    if (!nameEl || !priceEl) return;

    const nombre = nameEl.textContent.trim();
    const precio = parseFloat(priceEl.textContent.replace('$', ''));

    const btn = document.createElement('button');
    btn.className   = 'menu__card-add';
    btn.textContent = '+ Agregar';
    btn.setAttribute('aria-label', `Agregar ${nombre} al pedido`);
    btn.addEventListener('click', () => addToCart(nombre, precio));
    card.querySelector('.menu__card-body').appendChild(btn);
  });

  function addToCart(nombre, precio) {
    if (cart[nombre]) {
      cart[nombre].cantidad++;
    } else {
      cart[nombre] = { precio, cantidad: 1 };
    }
    renderCart();
    cartFab.classList.add('cart-fab--bump');
    cartFab.addEventListener('animationend', () => cartFab.classList.remove('cart-fab--bump'), { once: true });
  }

  // Exponer globalmente para los botones generados por renderItems()
  window._addToCart = addToCart;

  function renderCart() {
    const items    = Object.entries(cart);
    const total    = items.reduce((sum, [, v]) => sum + v.precio * v.cantidad, 0);
    const totalQty = items.reduce((sum, [, v]) => sum + v.cantidad, 0);

    cartCount.textContent = totalQty;
    cartTotal.textContent = `$${total.toFixed(2)}`;

    cartEmpty.style.display  = items.length === 0 ? 'flex' : 'none';
    cartFooter.style.display = items.length === 0 ? 'none'  : 'block';

    cartList.innerHTML = items.map(([nombre, { precio, cantidad }]) => `
      <li class="cart-item">
        <div class="cart-item__info">
          <span class="cart-item__name">${nombre}</span>
          <span class="cart-item__unit">$${precio.toFixed(2)} c/u</span>
        </div>
        <div class="cart-item__controls">
          <button class="cart-item__btn" data-action="dec" data-name="${nombre}">−</button>
          <span class="cart-item__qty">${cantidad}</span>
          <button class="cart-item__btn" data-action="inc" data-name="${nombre}">+</button>
          <button class="cart-item__btn cart-item__btn--del" data-action="del" data-name="${nombre}">✕</button>
        </div>
      </li>`).join('');

    cartList.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        const name   = btn.dataset.name;
        const action = btn.dataset.action;
        if (action === 'inc') { cart[name].cantidad++; }
        if (action === 'dec') { cart[name].cantidad--; if (cart[name].cantidad <= 0) delete cart[name]; }
        if (action === 'del') { delete cart[name]; }
        renderCart();
      });
    });
  }

  function openCart()  { cartPanel.classList.add('is-open'); cartOverlay.classList.add('is-open'); document.body.style.overflow = 'hidden'; }
  function closeCart() { cartPanel.classList.remove('is-open'); cartOverlay.classList.remove('is-open'); document.body.style.overflow = ''; }

  cartFab.addEventListener('click', openCart);
  cartClose.addEventListener('click', closeCart);
  cartOverlay.addEventListener('click', closeCart);

  cartClear.addEventListener('click', () => {
    Object.keys(cart).forEach(k => delete cart[k]);
    renderCart();
  });

  /* --- Botón "Confirmar pedido" (se inyecta dinámicamente) --- */
  async function confirmarPedido() {
    const items = Object.entries(cart).map(([nombre, { precio, cantidad }]) => ({
      nombre, precio, cantidad
    }));

    if (items.length === 0) return;

    const btnConfirmar = document.getElementById('cartConfirmar');
    if (btnConfirmar) {
      btnConfirmar.disabled    = true;
      btnConfirmar.textContent = 'Enviando…';
    }

    try {
      const res  = await fetch(`${API_URL}/pedidos.php`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ items })
      });
      const json = await res.json();

      if (json.ok) {
        Object.keys(cart).forEach(k => delete cart[k]);
        renderCart();
        closeCart();
        mostrarToast('✅ Pedido #' + json.data.numero + ' recibido. ¡Te atendemos enseguida!');
      } else {
        mostrarToast('❌ ' + json.mensaje);
      }
    } catch {
      mostrarToast('❌ No se pudo conectar. Revisa tu conexión.');
    } finally {
      if (btnConfirmar) {
        btnConfirmar.disabled    = false;
        btnConfirmar.textContent = 'Confirmar pedido';
      }
    }
  }

    /* --- Toast de notificación --- */
  function mostrarToast(msg) {
    let toast = document.getElementById('fondaToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'fondaToast';
      toast.style.cssText = `
        position:fixed;bottom:24px;left:50%;transform:translateX(-50%) translateY(80px);
        background:var(--color-charcoal);color:var(--color-paper);
        padding:14px 24px;border-radius:var(--radius-md);
        box-shadow:0 8px 24px rgba(0,0,0,.4);font-size:.95rem;font-weight:600;
        z-index:2000;transition:transform .35s cubic-bezier(.4,0,.2,1),opacity .35s ease;
        opacity:0;white-space:nowrap;border:1px solid rgba(255,243,223,.15);
      `;
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.style.transform = 'translateX(-50%) translateY(0)';
    toast.style.opacity   = '1';
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
      toast.style.transform = 'translateX(-50%) translateY(80px)';
      toast.style.opacity   = '0';
    }, 3500);
  }

  renderCart();

  // Exponer al onclick del HTML
  window.confirmarPedidoGlobal = confirmarPedido;

});
