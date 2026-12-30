/* Appex — Vanilla JS (HTML/CSS/JS puro + Supabase en vivo) */
(function () {
  const DATA = window.APPEX_DATA;
  const supabaseClient = window.createSupabaseClient ? window.createSupabaseClient() : null;

  const VALID_ROUTES = new Set([
    'inicio',
    'servicios',
    'portafolio',
    'blog',
    'contacto',
    'terminos',
    'privacidad',
  ]);

  const ROUTE_ALIASES = {
    planes: 'servicios',
    cotizador: 'servicios',
    proyectos: 'portafolio',
    proceso: 'inicio',
    faq: 'inicio',
    'get-started': 'servicios',
  };

  function readRoute() {
    const raw = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
    if (VALID_ROUTES.has(raw)) return raw;
    if (ROUTE_ALIASES[raw]) return ROUTE_ALIASES[raw];
    return 'inicio';
  }

  const state = {
    route: readRoute(),
    portfolioFilter: 'Todos',
    converterUsd: 5,
    plans: DATA.plans.slice(),
    portfolio: DATA.portfolio.slice(),
    activePlanSlide: 0,
    sessionUser: null,
    notifUnread: true,
    hireMode: 'trial', // 'trial' | 'pay'
  };

  function esc(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtNum(val, decimals = 2) {
    return Number(val || 0).toLocaleString('es-VE', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }

  function usdToVes(usd) {
    return Number(usd || 0) * DATA.exchangeRates.usdToVes;
  }

  function usdToEur(usd) {
    return Number(usd || 0) / DATA.exchangeRates.eurToUsd;
  }

  function waUrl(message) {
    return 'https://wa.me/' + DATA.contact.whatsappNumber + '?text=' + encodeURIComponent(message);
  }

  function copyText(text, btn) {
    const done = () => {
      if (!btn) return;
      const prev = btn.textContent;
      btn.textContent = 'Copiado';
      setTimeout(() => { btn.textContent = prev; }, 1400);
    };
    if (window.navigator && window.navigator.clipboard && window.navigator.clipboard.writeText) {
      window.navigator.clipboard.writeText(String(text)).then(done).catch(done);
    } else {
      done();
    }
  }

  // Modal helpers
  const overlay = document.getElementById('modalOverlay');
  const modalBox = document.getElementById('modalBox');
  const modalTitle = document.getElementById('modalTitle');
  const modalDesc = document.getElementById('modalDesc');
  const modalBody = document.getElementById('modalBody');
  const modalFoot = document.getElementById('modalFoot');

  function openModal({ title, desc = '', bodyHtml = '', footHtml = '', size = '' }) {
    closePopovers();
    modalBox.className = 'modal-box' + (size ? ' ' + size : '');
    modalTitle.textContent = title;
    modalDesc.textContent = desc;
    modalDesc.style.display = desc ? 'block' : 'none';
    modalBody.innerHTML = bodyHtml;
    if (footHtml) {
      modalFoot.innerHTML = footHtml;
      modalFoot.classList.remove('hidden');
    } else {
      modalFoot.innerHTML = '';
      modalFoot.classList.add('hidden');
    }
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    overlay.classList.remove('open');
    document.body.style.overflow = '';
  }

  document.getElementById('modalClose').addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal();
      closePopovers();
      closeChat();
      closeDrawer();
    }
  });

  // Drawer helpers
  const drawer = document.getElementById('mobileDrawer');
  const drawerBackdrop = document.getElementById('drawerBackdrop');
  function openDrawer() {
    closePopovers();
    closeChat();
    drawer.classList.add('open');
    drawerBackdrop.classList.add('open');
  }
  function closeDrawer() {
    drawer.classList.remove('open');
    drawerBackdrop.classList.remove('open');
  }
  document.getElementById('menuToggle').addEventListener('click', openDrawer);
  document.getElementById('drawerClose').addEventListener('click', closeDrawer);
  drawerBackdrop.addEventListener('click', closeDrawer);
  document.getElementById('drawerHireBtn').addEventListener('click', () => {
    closeDrawer();
    openHireModal(state.plans[0].id, 'trial');
  });

  // Header Popovers (Notifications & Profile)
  const notifPanel = document.getElementById('notifPanel');
  const profilePanel = document.getElementById('profilePanel');
  const notifDot = document.getElementById('notifDot');

  function closePopovers() {
    notifPanel.classList.remove('open');
    profilePanel.classList.remove('open');
  }

  function renderProfilePanel() {
    const body = document.getElementById('profilePanelBody');
    if (!body) return;
    if (state.sessionUser) {
      body.innerHTML = `
        <p style="font-size:0.86rem;color:#334155;margin-bottom:4px;">Sesión activa</p>
        <strong style="display:block;font-size:0.9rem;color:#0b1a33;word-break:break-all;">${esc(state.sessionUser.email || 'Usuario')}</strong>
        <div style="display:flex;flex-direction:column;gap:8px;margin-top:14px;">
          <a class="btn btn-primary btn-sm btn-full" href="admin.html">Abrir Panel Administrativo</a>
          <button type="button" class="btn btn-outline btn-sm btn-full" id="profileSignOutBtn">Cerrar sesión</button>
        </div>`;
      const so = document.getElementById('profileSignOutBtn');
      if (so && supabaseClient) {
        so.onclick = async () => {
          await supabaseClient.auth.signOut();
          state.sessionUser = null;
          renderProfilePanel();
        };
      }
    } else {
      body.innerHTML = `
        <p style="font-size:0.86rem;color:#475569;line-height:1.5;margin-bottom:14px;">
          Accede al panel de administración o solicita tu Entorno Digital.
        </p>
        <div style="display:flex;flex-direction:column;gap:8px;">
          <a class="btn btn-primary btn-sm btn-full" href="admin.html">Iniciar sesión (Admin)</a>
          <button type="button" class="btn btn-outline btn-sm btn-full" id="profileHireBtn">Solicitar Entorno Digital</button>
        </div>`;
      const hb = document.getElementById('profileHireBtn');
      if (hb) {
        hb.onclick = () => {
          closePopovers();
          openHireModal(state.plans[0].id, 'trial');
        };
      }
    }
  }

  document.getElementById('notifToggleBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = notifPanel.classList.contains('open');
    closePopovers();
    closeChat();
    if (!isOpen) notifPanel.classList.add('open');
  });

  document.getElementById('notifClearBtn').addEventListener('click', () => {
    state.notifUnread = false;
    if (notifDot) notifDot.style.display = 'none';
    closePopovers();
  });

  document.getElementById('profileToggleBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = profilePanel.classList.contains('open');
    closePopovers();
    closeChat();
    if (!isOpen) {
      renderProfilePanel();
      profilePanel.classList.add('open');
    }
  });

  document.getElementById('profileCloseBtn').addEventListener('click', closePopovers);

  // Non-invasive Floating Chat
  const chatPanel = document.getElementById('chatPanel');
  function closeChat() { chatPanel.classList.remove('open'); }
  document.getElementById('chatFab').addEventListener('click', (e) => {
    e.stopPropagation();
    closePopovers();
    chatPanel.classList.toggle('open');
  });
  document.getElementById('chatCloseBtn').addEventListener('click', closeChat);
  document.getElementById('chatHireEntorno').addEventListener('click', () => {
    closeChat();
    openHireModal('entorno-basico', 'trial');
  });
  document.getElementById('chatGoServices').addEventListener('click', () => {
    closeChat();
    navigate('servicios');
  });
  document.getElementById('chatGoPortfolio').addEventListener('click', () => {
    closeChat();
    navigate('portafolio');
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.popover-panel') && !e.target.closest('.header-icon-btn')) {
      closePopovers();
    }
    if (!e.target.closest('.chat-panel') && !e.target.closest('.chat-fab')) {
      closeChat();
    }
  });

  // Scroll header shadow
  const header = document.getElementById('siteHeader');
  window.addEventListener(
    'scroll',
    () => { header.classList.toggle('scrolled', window.scrollY > 12); },
    { passive: true },
  );

  function navigate(next) {
    if (!VALID_ROUTES.has(next)) next = ROUTE_ALIASES[next] || 'inicio';
    state.route = next;
    const targetHash = next === 'inicio' ? '#/' : '#/' + next;
    if (window.location.hash !== targetHash) window.location.hash = targetHash;
    closeDrawer();
    closePopovers();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Supabase live sync
  async function syncSupabase() {
    if (!supabaseClient) return;
    try {
      const { data: sessionData } = await supabaseClient.auth.getSession();
      if (sessionData && sessionData.session && sessionData.session.user) {
        state.sessionUser = sessionData.session.user;
      }

      const planRes = await supabaseClient
        .from('agency_plans')
        .select('*')
        .order('sort_order', { ascending: true });

      if (!planRes.error && Array.isArray(planRes.data)) {
        const entornoRows = planRes.data.filter((r) => String(r.plan_key || '').startsWith('entorno-'));
        if (entornoRows.length >= 3) {
          state.plans = entornoRows.map((row) => ({
            id: row.plan_key,
            name: row.name,
            slugExample: 'entorno-digital-tunegocio',
            tagline: row.tagline || '',
            monthly_price: Number(row.monthly_price) || 5,
            project_price: Number(row.project_price) || Number(row.monthly_price) || 5,
            billing_label: 'Mensual · Renovación cada 30 días',
            trial_label: 'Primer mes gratis ($0,00 USD)',
            slots_label: '15/15 cupos · Mensual',
            subadmins: row.plan_key === 'entorno-empresarial' ? 15 : row.plan_key === 'entorno-profesional' ? 5 : 3,
            storage_quota: row.plan_key === 'entorno-empresarial' ? '100 GB (uso justo)' : row.plan_key === 'entorno-profesional' ? '25 GB' : '5 GB',
            featured: Boolean(row.featured),
            ideal_for: row.ideal_for || '',
            features: String(row.features || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean),
          }));
          render();
        }
      }
    } catch (err) {
      console.warn('Supabase sync info:', err);
    }
  }

  // Insert lead safely under public RLS (no .select())
  async function saveLeadToSupabase(payload) {
    const ref = 'APX-' + Math.floor(1000 + Math.random() * 9000);
    if (!supabaseClient) {
      return { savedToCloud: false, ref };
    }
    const { error } = await supabaseClient.from('leads').insert([payload]);
    if (error) {
      throw new Error(error.message || 'No se pudo registrar tu solicitud.');
    }
    return { savedToCloud: true, ref };
  }

  // Horizontal Carousel for Entornos Digitales (keeps page sleek and compact!)
  function renderPlansCarousel(instanceId = 'plansTrack') {
    return `
      <div class="plans-carousel-wrap" data-carousel-id="${esc(instanceId)}">
        <div class="plans-carousel-bar">
          <div class="plans-carousel-dots" role="tablist" aria-label="Seleccionar plan">
            ${state.plans
              .map(
                (p, idx) => `
              <button type="button" class="carousel-pill ${idx === state.activePlanSlide ? 'active' : ''}" data-slide-to="${idx}" data-target="${esc(instanceId)}">
                ${esc(p.name)} · $${Number(p.monthly_price)}
              </button>`,
              )
              .join('')}
          </div>
          <div class="carousel-nav">
            <button type="button" class="carousel-arrow" data-carousel-prev="${esc(instanceId)}" aria-label="Plan anterior">‹</button>
            <button type="button" class="carousel-arrow" data-carousel-next="${esc(instanceId)}" aria-label="Siguiente plan">›</button>
          </div>
        </div>

        <div class="plans-carousel-track" id="${esc(instanceId)}">
          ${state.plans
            .map(
              (p) => `
            <div class="plans-carousel-slide">
              <article class="card plan-card ${p.featured ? 'card-featured' : ''}">
                <div class="meta-line">
                  <span style="color:var(--blue);font-weight:600;">${esc(p.slots_label)}</span>
                </div>
                <h3 style="margin-top:6px;font-size:1.3rem;color:var(--text-strong);">${esc(p.name)}</h3>
                <p style="margin-top:5px;font-size:0.88rem;color:var(--muted);line-height:1.48;">${esc(p.tagline)}</p>
                <div class="plan-price">
                  <span class="amount tabular">$${Number(p.monthly_price)}</span>
                  <span class="period">/mes USD</span>
                </div>
                <p class="plan-sub">Primer mes gratis ($0,00 USD) · Renueva cada 30 días</p>
                <p style="margin-top:3px;font-size:0.78rem;color:var(--muted);" class="tabular">Ref. guía: ≈ Bs. ${fmtNum(usdToVes(p.monthly_price))} VES</p>
                <hr class="plan-divider" />
                <ul class="check-list">
                  ${p.features.map((f) => `<li>${esc(f)}</li>`).join('')}
                </ul>
                <div class="plan-foot">
                  <button type="button" class="btn ${p.featured ? 'btn-primary' : 'btn-navy'} btn-full" data-hire-plan="${esc(p.id)}">
                    Solicitar ${esc(p.name)}
                  </button>
                </div>
              </article>
            </div>`,
            )
            .join('')}
        </div>
      </div>`;
  }

  function wirePlansCarousels() {
    document.querySelectorAll('.plans-carousel-wrap').forEach((wrap) => {
      const id = wrap.getAttribute('data-carousel-id');
      const track = document.getElementById(id);
      if (!track) return;
      const slides = Array.from(track.querySelectorAll('.plans-carousel-slide'));
      const pills = Array.from(wrap.querySelectorAll('.carousel-pill'));

      const setActive = (idx) => {
        const clamped = Math.max(0, Math.min(slides.length - 1, idx));
        state.activePlanSlide = clamped;
        pills.forEach((p, i) => p.classList.toggle('active', i === clamped));
      };

      const scrollToSlide = (idx) => {
        const clamped = Math.max(0, Math.min(slides.length - 1, idx));
        setActive(clamped);
        const slide = slides[clamped];
        if (slide && track.scrollTo) {
          track.scrollTo({ left: slide.offsetLeft - track.offsetLeft, behavior: 'smooth' });
        }
      };

      pills.forEach((pill) => {
        pill.onclick = () => scrollToSlide(Number(pill.getAttribute('data-slide-to')) || 0);
      });

      const prevBtn = wrap.querySelector('[data-carousel-prev]');
      const nextBtn = wrap.querySelector('[data-carousel-next]');
      if (prevBtn) prevBtn.onclick = () => scrollToSlide(state.activePlanSlide - 1);
      if (nextBtn) nextBtn.onclick = () => scrollToSlide(state.activePlanSlide + 1);

      track.addEventListener(
        'scroll',
        () => {
          const left = track.scrollLeft + 40;
          let current = 0;
          slides.forEach((s, i) => {
            if (s.offsetLeft - track.offsetLeft <= left) current = i;
          });
          setActive(current);
        },
        { passive: true },
      );
    });
  }

  function renderProjectServicesGrid() {
    return `<div class="grid-2">
      ${DATA.projectServices
        .map(
          (s) => `
        <article class="card service-card">
          <div class="meta-line">
            <span class="tabular" style="color:var(--blue);font-weight:600;">${esc(s.number)}</span>
            <span class="meta-sep">·</span>
            <span>${esc(s.slots)}</span>
            <span class="meta-sep">·</span>
            <span>${esc(s.timeline)}</span>
          </div>
          <h3 style="margin-top:8px;font-size:1.22rem;color:var(--text-strong);">${esc(s.title)}</h3>
          <div class="service-range tabular">${esc(s.rangeLabel)}</div>
          <p style="margin-top:10px;font-size:0.92rem;color:var(--text);line-height:1.54;">${esc(s.desc)}</p>
          <hr class="plan-divider" />
          <ul class="check-list">
            ${s.features.map((f) => `<li>${esc(f)}</li>`).join('')}
          </ul>
          ${s.footnote ? `<p class="service-note">${esc(s.footnote)}</p>` : ''}
          <div class="plan-foot" style="padding-top:10px;">
            <button type="button" class="btn btn-outline btn-full" data-quote-service="${esc(s.id)}">
              Solicitar cotización
            </button>
          </div>
        </article>`,
        )
        .join('')}
    </div>`;
  }

  function renderConverterWidget(amountUsd, inputId = 'convUsdInput') {
    const val = Number(amountUsd) || 0;
    return `
      <div class="pago-box">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
          <strong style="font-size:0.9rem;color:var(--text-strong);">Conversor guía (USD / EUR / VES)</strong>
          <span class="tabular" style="font-size:0.75rem;color:var(--muted);">Tasa ref. ${esc(DATA.exchangeRates.referenceDate)}</span>
        </div>
        <div style="margin-top:10px;display:flex;align-items:center;gap:10px;">
          <label for="${esc(inputId)}" style="font-size:0.84rem;color:var(--text);white-space:nowrap;">Monto en USD:</label>
          <input id="${esc(inputId)}" type="number" min="0" step="0.5" class="input tabular" style="max-width:140px;min-height:38px;" value="${val}" />
        </div>
        <div class="converter-grid">
          <div class="converter-tile">
            <span>Dólar (USD)</span>
            <strong id="${esc(inputId)}_usd">$${fmtNum(val)}</strong>
          </div>
          <div class="converter-tile">
            <span>Euro (EUR ref.)</span>
            <strong id="${esc(inputId)}_eur">€${fmtNum(usdToEur(val))}</strong>
          </div>
          <div class="converter-tile">
            <span>Bolívares (VES ref.)</span>
            <strong id="${esc(inputId)}_ves">Bs. ${fmtNum(usdToVes(val))}</strong>
          </div>
        </div>
        <p style="margin-top:10px;font-size:0.76rem;color:var(--muted);line-height:1.45;">
          ${esc(DATA.exchangeRates.note)}
        </p>
      </div>`;
  }

  function wireConverter(inputId) {
    const inp = document.getElementById(inputId);
    if (!inp) return;
    inp.oninput = () => {
      const v = Math.max(0, Number(inp.value) || 0);
      state.converterUsd = v;
      const u = document.getElementById(inputId + '_usd');
      const e = document.getElementById(inputId + '_eur');
      const b = document.getElementById(inputId + '_ves');
      if (u) u.textContent = '$' + fmtNum(v);
      if (e) e.textContent = '€' + fmtNum(usdToEur(v));
      if (b) b.textContent = 'Bs. ' + fmtNum(usdToVes(v));
    };
  }

  // VIEWS
  function viewInicio() {
    return `
      <div class="view-enter">
        <section class="hero">
          <div class="container">
            <div class="hero-grid">
              <div class="hero-copy">
                <p class="kicker">Desarrollo de Software · Sistemas Digitales</p>
                <h1>Plataformas web y entornos digitales <span class="accent">listos para escalar</span></h1>
                <p class="lead">
                  Crea tu sistema propio sin aprender a programar: marca personalizable, WhatsApp, blog con SEO, agenda, CRM y control de cobros en una sola arquitectura web.
                </p>
                <div class="hero-ctas">
                  <button type="button" class="btn btn-primary" data-hire-plan="entorno-basico">
                    Empezar prueba de 30 días ($0)
                  </button>
                  <button type="button" class="btn btn-outline" data-nav="servicios">
                    Ver servicios y planes
                  </button>
                </div>
                <p style="margin-top:14px;font-size:0.82rem;color:var(--muted);">
                  Solicitud en menos de 5 minutos · Validación manual para mes gratis (hasta 24 h hábiles) o activación prioritaria pagando el primer mes.
                </p>
              </div>

              <div class="hero-visual">
                <img src="${esc(DATA.images.hero)}" alt="Entorno de ingeniería de software Appex" />
                <div class="hero-visual-scrim">
                  <strong>Ingeniería de software con foco real</strong>
                  <p>Entornos Digitales administrables, Tiendas Exprés, Web Pro y sistemas a medida conectados en tiempo real.</p>
                </div>
              </div>
            </div>

            <div class="hero-strip">
              <div class="strip-item">
                <strong class="tabular">Desde $5/mes</strong>
                <span>Entornos Digitales · 1er mes gratis</span>
              </div>
              <div class="strip-item">
                <strong class="tabular">5 días</strong>
                <span>Período de gracia unificado</span>
              </div>
              <div class="strip-item">
                <strong class="tabular">15/15 cupos</strong>
                <span>Abiertos en planes recurrentes</span>
              </div>
              <div class="strip-item">
                <strong class="tabular">10/10 cupos</strong>
                <span>Proyectos a medida este mes</span>
              </div>
            </div>
          </div>
        </section>

        <!-- Planes Entornos Digitales (Carrusel horizontal compacto) -->
        <section class="section">
          <div class="container">
            <div class="section-head" style="margin-bottom:28px;">
              <div>
                <p class="kicker">Planes Recurrentes</p>
                <h2 class="section-title">Entornos Digitales</h2>
                <p class="section-lead">
                  Desliza para comparar Básico ($5), Profesional ($15) y Empresarial ($45). Renovación cada 30 días con primer mes gratis ($0,00 USD).
                </p>
              </div>
              <button type="button" class="btn btn-outline" data-nav="servicios">Ver todos los servicios</button>
            </div>
            ${renderPlansCarousel('homePlansTrack')}
          </div>
        </section>

        <!-- Narrativa: 5 bloques de valor -->
        <section class="section section-soft">
          <div class="container">
            <div class="section-head">
              <div>
                <p class="kicker">Por qué Appex</p>
                <h2 class="section-title">Orden real para tu operación digital</h2>
                <p class="section-lead">
                  Unificamos historia de marca, blog con SEO, conexión directa a WhatsApp, cotizaciones, facturación interna y cobros en un solo sistema.
                </p>
              </div>
            </div>

            <div class="narrative-list">
              ${DATA.narrativeBlocks
                .map(
                  (b) => `
                <article class="narrative-row">
                  <div class="narrative-num tabular">${esc(b.index)}.</div>
                  <h3>${esc(b.title)}</h3>
                  <p>${esc(b.desc)}</p>
                </article>`,
                )
                .join('')}
            </div>
          </div>
        </section>

        <!-- Onboarding de 4 pasos -->
        <section class="section">
          <div class="container">
            <div class="section-head">
              <div>
                <p class="kicker">Alta de Entornos Digitales</p>
                <h2 class="section-title">Tu entorno activo en 4 pasos claros</h2>
                <p class="section-lead">
                  Llenas tus datos en menos de 5 minutos, validas por foto (mes gratis con revisión en hasta 24 h hábiles) o eliges pago inmediato, y personalizamos tu plataforma contigo.
                </p>
              </div>
            </div>
            <div class="grid-4">
              ${DATA.onboardingSteps
                .map(
                  (s) => `
                <article class="step-card">
                  <div class="step-num tabular">Paso ${esc(s.number)}</div>
                  <h3>${esc(s.title)}</h3>
                  <p>${esc(s.desc)}</p>
                </article>`,
                )
                .join('')}
            </div>
          </div>
        </section>

        <!-- Proceso de 5 pasos -->
        <section class="section section-navy">
          <div class="container">
            <div class="section-head">
              <div>
                <p class="kicker">Proyectos a Medida</p>
                <h2 class="section-title">Nuestro proceso en 5 pasos</h2>
                <p class="section-lead">
                  Aplica para Web Pro, Tienda Exprés, Software a Medida y modernización de plataformas digitales.
                </p>
              </div>
            </div>
            <div class="process-5">
              ${DATA.projectProcessSteps
                .map(
                  (s) => `
                <article class="step-card">
                  <div class="step-num tabular">${esc(s.number)}.</div>
                  <h3>${esc(s.title)}</h3>
                  <p>${esc(s.desc)}</p>
                </article>`,
                )
                .join('')}
            </div>
          </div>
        </section>
      </div>`;
  }

  function viewServicios() {
    return `
      <div class="view-enter">
        <section class="page-hero">
          <div class="container">
            <p class="kicker">Planes y Servicios</p>
            <h1>Entornos Digitales y desarrollo a medida</h1>
            <p class="lead">
              Desliza por nuestros planes recurrentes con primer mes gratis ($0,00 USD) o contrata un proyecto puntual de desarrollo web, software o modernización.
            </p>
          </div>
        </section>

        <section class="section">
          <div class="container">
            <div class="section-head" style="margin-bottom:28px;">
              <div>
                <p class="kicker">Suscripción mensual · 30 días</p>
                <h2 class="section-title">Entornos Digitales</h2>
                <p class="section-lead">Blog con SEO, servicios, WhatsApp, CRM y panel de consumo. Período de gracia unificado: 5 días calendario.</p>
              </div>
            </div>
            ${renderPlansCarousel('svcPlansTrack')}
          </div>
        </section>

        <section class="section section-soft">
          <div class="container">
            <div class="section-head">
              <div>
                <p class="kicker">Catálogo por proyecto · 10/10 cupos mensuales</p>
                <h2 class="section-title">Servicios de desarrollo y modernización</h2>
                <p class="section-lead">Presupuestos transparentes con primer vistazo gratuito antes de cerrar el proyecto.</p>
              </div>
            </div>
            ${renderProjectServicesGrid()}
          </div>
        </section>

        <section class="section">
          <div class="container">
            <div class="grid-2" style="align-items:start;">
              <div>
                <p class="kicker">Referencia de pago</p>
                <h2 class="section-title">Conversor guía y Pago Móvil</h2>
                <p class="section-lead">
                  Consulta el equivalente aproximado en Dólares, Euros o Bolívares antes de emitir tu pago en Banco de Venezuela.
                </p>
              </div>
              ${renderConverterWidget(state.converterUsd, 'svcConvInput')}
            </div>
          </div>
        </section>
      </div>`;
  }

  function viewPortafolio() {
    const cats = ['Todos', 'Software a Medida', 'Sistemas Digitales', 'Tienda Exprés', 'Web Pro'];
    const items =
      state.portfolioFilter === 'Todos'
        ? state.portfolio
        : state.portfolio.filter((p) => p.category === state.portfolioFilter);
    return `
      <div class="view-enter">
        <section class="page-hero">
          <div class="container">
            <p class="kicker">Portafolio</p>
            <h1>Plataformas web y sistemas construidos</h1>
            <p class="lead">
              Ejemplos reales de entornos administrativos, catálogos web rápidos, arquitectura cloud y sitios de conversión desarrollados por Appex.
            </p>
          </div>
        </section>

        <section class="section">
          <div class="container">
            <div class="filter-bar">
              ${cats
                .map(
                  (c) => `
                <button type="button" class="filter-btn ${state.portfolioFilter === c ? 'active' : ''}" data-port-filter="${esc(c)}">
                  ${esc(c)}
                </button>`,
                )
                .join('')}
            </div>

            <div class="grid-2">
              ${items
                .map(
                  (item) => `
                <article class="project-card">
                  <div class="project-media">
                    <img src="${esc(item.image_url)}" alt="${esc(item.title)}" loading="lazy" />
                  </div>
                  <div class="project-body">
                    <div class="meta-line">
                      <span>${esc(item.category)}</span>
                      <span class="meta-sep">·</span>
                      <span>${esc(item.year)}</span>
                      <span class="meta-sep">·</span>
                      <span style="color:var(--blue);font-weight:600;">${esc(item.metric)}</span>
                    </div>
                    <h3>${esc(item.title)}</h3>
                    <p>${esc(item.summary)}</p>
                    <ul class="check-list" style="margin-top:14px;margin-bottom:12px;">
                      ${(item.specs || []).map((sp) => `<li>${esc(sp)}</li>`).join('')}
                    </ul>
                    <div style="margin-top:auto;">
                      <button type="button" class="btn btn-outline btn-sm" data-nav="contacto">Solicitar algo similar</button>
                    </div>
                  </div>
                </article>`,
                )
                .join('')}
            </div>
          </div>
        </section>
      </div>`;
  }

  function viewBlog() {
    return `
      <div class="view-enter">
        <section class="page-hero">
          <div class="container">
            <p class="kicker">Blog y SEO</p>
            <h1>Guías prácticas sobre software y sistemas digitales</h1>
            <p class="lead">
              Artículos directos sobre organización digital, velocidad web y validación de software a medida antes de invertir.
            </p>
          </div>
        </section>

        <section class="section">
          <div class="container">
            <div class="grid-3">
              ${DATA.blogPosts
                .map(
                  (post) => `
                <article class="card blog-card">
                  <div class="meta-line">
                    <span style="color:var(--blue);font-weight:600;">${esc(post.category)}</span>
                    <span class="meta-sep">·</span>
                    <span class="tabular">${esc(post.date)}</span>
                    <span class="meta-sep">·</span>
                    <span>${esc(post.readTime)}</span>
                  </div>
                  <h3>${esc(post.title)}</h3>
                  <p>${esc(post.excerpt)}</p>
                  <div style="margin-top:auto;padding-top:18px;">
                    <button type="button" class="btn btn-outline btn-sm" data-read-blog="${esc(post.id)}">Leer artículo</button>
                  </div>
                </article>`,
                )
                .join('')}
            </div>
          </div>
        </section>
      </div>`;
  }

  function viewContacto() {
    return `
      <div class="view-enter">
        <section class="page-hero">
          <div class="container">
            <p class="kicker">Contacto Directo</p>
            <h1>Empecemos tu proyecto o resuelve tus dudas</h1>
            <p class="lead">
              Escríbenos para activar un Entorno Digital o cotizar tu sitio Web Pro, Tienda Exprés, software a medida o modernización.
            </p>
          </div>
        </section>

        <section class="section">
          <div class="container">
            <div class="grid-2" style="align-items:start;">
              <form id="contactForm" class="card-glass">
                <h2 style="font-size:1.3rem;margin-bottom:6px;">Envíanos un mensaje</h2>
                <p style="font-size:0.88rem;color:var(--muted);margin-bottom:18px;">Respondemos en menos de 24 h hábiles.</p>
                <div class="form-grid">
                  <div class="field">
                    <label for="cName">Nombre completo *</label>
                    <input id="cName" name="name" class="input" required placeholder="Tu nombre" />
                  </div>
                  <div class="field">
                    <label for="cPhone">Teléfono (+58) *</label>
                    <input id="cPhone" name="phone" class="input" required placeholder="+58 412-000-0000" />
                  </div>
                  <div class="field full">
                    <label for="cEmail">Correo electrónico *</label>
                    <input id="cEmail" name="email" type="email" class="input" required placeholder="tu@correo.com" />
                  </div>
                  <div class="field full">
                    <label for="cTopic">¿Qué necesitas?</label>
                    <select id="cTopic" name="topic" class="select">
                      <option value="Entorno Digital">Entorno Digital ($5 / $15 / $45 al mes)</option>
                      <option value="Web Pro">Web Pro ($350 – $750 USD)</option>
                      <option value="Tienda Exprés">Tienda Exprés ($650 – $1.800 USD)</option>
                      <option value="Software a Medida">Software a Medida ($500 – $2.500 USD)</option>
                      <option value="Modernización">Modernización y mantenimiento ($100 – $450 USD)</option>
                    </select>
                  </div>
                  <div class="field full">
                    <label for="cDetails">Cuéntanos brevemente tu caso *</label>
                    <textarea id="cDetails" name="details" class="textarea" required placeholder="¿Qué plataforma o sistema digital necesitas construir?"></textarea>
                  </div>
                </div>
                <div id="contactErr" style="margin-top:12px;"></div>
                <button type="submit" class="btn btn-primary btn-full" style="margin-top:16px;">Enviar solicitud</button>
              </form>

              <div style="display:flex;flex-direction:column;gap:20px;">
                <div class="card">
                  <h3 style="font-size:1.1rem;margin-bottom:10px;">Canales directos</h3>
                  <div class="pago-row">
                    <span>WhatsApp</span>
                    <a href="${esc(waUrl('Hola Appex, quiero información sobre sus servicios de desarrollo.'))}" target="_blank" rel="noopener noreferrer" style="color:var(--blue);font-weight:600;">${esc(DATA.contact.whatsappDisplay)}</a>
                  </div>
                  <div class="pago-row">
                    <span>Correo</span>
                    <a href="mailto:${esc(DATA.contact.email)}" style="color:var(--blue);font-weight:500;word-break:break-all;">${esc(DATA.contact.email)}</a>
                  </div>
                  <div class="pago-row">
                    <span>Horario</span>
                    <span style="color:var(--text-strong);font-weight:500;text-align:right;">${esc(DATA.contact.schedule)}</span>
                  </div>
                  <div class="pago-row">
                    <span>Identificación fiscal</span>
                    <strong>${esc(DATA.contact.taxDoc)}</strong>
                  </div>
                </div>

                <div class="pago-box">
                  <h3 style="font-size:1.05rem;margin-bottom:8px;">Datos oficiales de Pago Móvil</h3>
                  <div class="pago-row">
                    <span>Banco</span>
                    <strong>${esc(DATA.pagoMovil.bankName)} (${esc(DATA.pagoMovil.bankCode)})</strong>
                  </div>
                  <div class="pago-row">
                    <span>Teléfono</span>
                    <strong>${esc(DATA.pagoMovil.phone)}</strong>
                  </div>
                  <div class="pago-row">
                    <span>Cédula / Doc.</span>
                    <strong>${esc(DATA.pagoMovil.idNumber)}</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>`;
  }

  // Términos y Condiciones — Una sola cabecera limpia, 14 cláusulas, fecha 12/10/2026
  function viewTerminos() {
    return `
      <div class="view-enter">
        <section class="page-hero">
          <div class="container legal-wrap">
            <p class="kicker">Documento Legal · Fecha de referencia ${esc(DATA.termsMeta.date)}</p>
            <h1>Términos y Condiciones de Uso</h1>
            <p class="lead">
              ${esc(DATA.termsMeta.entity)} · Período de gracia unificado: <strong>${esc(DATA.termsMeta.gracePeriod)}</strong>.
            </p>
          </div>
        </section>
        <section class="section">
          <div class="container legal-wrap">
            ${DATA.termsClauses
              .map(
                (c) => `
              <article class="clause-item">
                <h3>${esc(c.number)}. ${esc(c.title)}</h3>
                <p>${esc(c.body)}</p>
              </article>`,
              )
              .join('')}
          </div>
        </section>
      </div>`;
  }

  function viewPrivacidad() {
    return `
      <div class="view-enter">
        <section class="page-hero">
          <div class="container legal-wrap">
            <p class="kicker">Privacidad y Retención</p>
            <h1>Política de Privacidad y Manejo de Fotos</h1>
            <p class="lead">
              Transparencia sobre cómo resguardamos tus datos fiscales, fotos de validación de emprendimiento y comprobantes de Pago Móvil.
            </p>
          </div>
        </section>
        <section class="section">
          <div class="container legal-wrap">
            ${DATA.legalPrivacy
              .map(
                (c) => `
              <article class="clause-item">
                <h3>${esc(c.title)}</h3>
                <p>${esc(c.body)}</p>
              </article>`,
              )
              .join('')}
          </div>
        </section>
      </div>`;
  }

  // MODAL: Contratación de Entorno Digital (Prueba 30 días con selfie O Pago Móvil inmediato)
  function openHireModal(planId, initialMode = 'trial') {
    const plan = state.plans.find((p) => p.id === planId) || state.plans[0];
    state.hireMode = initialMode;
    const ves = fmtNum(usdToVes(plan.monthly_price));

    const draw = () => {
      const isTrial = state.hireMode === 'trial';
      openModal({
        title: 'Solicitar ' + plan.name,
        desc: isTrial
          ? 'Primer mes gratis ($0,00 USD) · Luego renueva a $' + plan.monthly_price + ',00 USD cada 30 días'
          : 'Activación prioritaria pagando el primer mes ($' + plan.monthly_price + ',00 USD)',
        size: 'lg',
        bodyHtml: `
          <form id="hireForm">
            <div class="tab-switch">
              <button type="button" class="tab-btn ${isTrial ? 'active' : ''}" id="modeTrialBtn">
                Mes gratis ($0,00 USD)
              </button>
              <button type="button" class="tab-btn ${!isTrial ? 'active' : ''}" id="modePayBtn">
                Pagar ahora (Pago Móvil)
              </button>
            </div>

            <div class="form-grid">
              <div class="field">
                <label for="hPlan">Plan seleccionado</label>
                <select id="hPlan" name="plan" class="select">
                  ${state.plans
                    .map(
                      (p) => `<option value="${esc(p.id)}" ${p.id === plan.id ? 'selected' : ''}>${esc(p.name)} — $${p.monthly_price}/mes</option>`,
                    )
                    .join('')}
                </select>
              </div>
              <div class="field">
                <label for="hPersonType">Tipo de cliente *</label>
                <select id="hPersonType" name="personType" class="select">
                  <option value="Persona natural">Persona natural</option>
                  <option value="Empresa">Empresa / Persona jurídica</option>
                </select>
              </div>
              <div class="field">
                <label for="hName">Nombre o razón social *</label>
                <input id="hName" name="name" class="input" required placeholder="Ej. María Pérez / Estudio Norte" />
              </div>
              <div class="field">
                <label for="hDoc">Cédula o RIF *</label>
                <input id="hDoc" name="docId" class="input tabular" required placeholder="V-00000000 / J-00000000-0" />
              </div>
              <div class="field">
                <label for="hBrand">Proyecto / Marca *</label>
                <input id="hBrand" name="brand" class="input" required placeholder="Ej. Mi Negocio" />
              </div>
              <div class="field">
                <label for="hPhone">Teléfono (+58) *</label>
                <input id="hPhone" name="phone" class="input tabular" required placeholder="+58 412-000-0000" />
              </div>
              <div class="field">
                <label for="hEmail">Correo electrónico *</label>
                <input id="hEmail" name="email" type="email" class="input" required placeholder="correo@ejemplo.com" />
              </div>
              <div class="field">
                <label for="hAddress">Domicilio fiscal (opcional)</label>
                <input id="hAddress" name="address" class="input" placeholder="Ciudad, estado o dirección" />
              </div>
            </div>

            ${
              isTrial
                ? `
              <div class="upload-zone" style="margin-top:16px;">
                <strong style="display:block;font-size:0.9rem;color:var(--text-strong);margin-bottom:4px;">Validación para el mes gratis (Selfie en tu emprendimiento)</strong>
                <p style="font-size:0.8rem;color:var(--muted);margin-bottom:10px;">
                  Sube una foto en tu oficina o espacio de trabajo para prevenir cuentas duplicadas. Revisión manual en hasta 24 h hábiles.
                </p>
                <input type="file" id="hSelfieInput" accept="image/*" />
                <img id="hSelfiePreview" class="upload-preview hidden" alt="Vista previa de validación" />
                <p style="font-size:0.75rem;color:var(--text-strong);margin-top:10px;line-height:1.45;">
                  <strong>Privacidad y retención:</strong> tu foto se usa solo para validar esta solicitud y se elimina tras aprobar la activación o en un máximo de 90 días a tu solicitud.
                </p>
                <button type="button" class="btn btn-ghost btn-sm" id="switchToPayLink" style="margin-top:6px;">
                  Prefiero pagar ahora
                </button>
              </div>`
                : `
              <div style="margin-top:16px;display:flex;flex-direction:column;gap:14px;">
                <div class="pago-box">
                  <strong style="display:block;font-size:0.92rem;color:var(--text-strong);margin-bottom:6px;">Datos para Pago Móvil</strong>
                  <div class="pago-row">
                    <span>Banco</span>
                    <strong>${esc(DATA.pagoMovil.bankName)} (${esc(DATA.pagoMovil.bankCode)})</strong>
                  </div>
                  <div class="pago-row">
                    <span>Teléfono</span>
                    <div style="display:flex;align-items:center;gap:8px;">
                      <strong>${esc(DATA.pagoMovil.phone)}</strong>
                      <button type="button" class="copy-mini" data-copy-val="${esc(DATA.pagoMovil.phone)}">Copiar</button>
                    </div>
                  </div>
                  <div class="pago-row">
                    <span>Cédula / Doc.</span>
                    <div style="display:flex;align-items:center;gap:8px;">
                      <strong>${esc(DATA.pagoMovil.idNumber)}</strong>
                      <button type="button" class="copy-mini" data-copy-val="${esc(DATA.pagoMovil.idNumber)}">Copiar</button>
                    </div>
                  </div>
                  <div class="pago-row">
                    <span>Monto a transferir (ref.)</span>
                    <strong>$${fmtNum(plan.monthly_price)} USD ≈ Bs. ${ves}</strong>
                  </div>
                </div>

                ${renderConverterWidget(plan.monthly_price, 'hireConvInput')}

                <div class="form-grid">
                  <div class="field">
                    <label for="hPayRef">Número de referencia *</label>
                    <input id="hPayRef" name="payRef" class="input tabular" required placeholder="Últimos 6–8 dígitos" />
                  </div>
                  <div class="field">
                    <label for="hReceiptInput">Captura del comprobante (opcional)</label>
                    <input id="hReceiptInput" type="file" accept="image/*" class="input" style="padding:8px;" />
                  </div>
                </div>
                <img id="hReceiptPreview" class="upload-preview hidden" alt="Vista previa del comprobante" />
              </div>`
            }

            <div style="margin-top:18px;display:flex;flex-direction:column;gap:10px;padding-top:14px;border-top:1px solid var(--border);">
              <label class="checkbox-row">
                <input type="checkbox" id="chkTerms" required />
                <span>Acepto los <button type="button" class="inline-link" id="openTermsFromModal">Términos y Condiciones (12/10/2026)</button> y la política de privacidad y retención de imágenes.</span>
              </label>
              <label class="checkbox-row">
                <input type="checkbox" id="chkRenewal" required />
                <span>Confirmo que solo el primer mes es gratis ($0,00 USD) y luego el plan renueva a <strong>$${fmtNum(plan.monthly_price)} USD cada 30 días</strong>, con un período de gracia unificado de <strong>${DATA.contact.gracePeriodDays} días calendario</strong> tras el vencimiento.</span>
              </label>
            </div>

            <div id="hireErr" style="margin-top:12px;"></div>
            <div style="margin-top:16px;display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;">
              <button type="button" class="btn btn-outline" id="hireCancelBtn">Cancelar</button>
              <button type="submit" class="btn btn-primary" id="hireSubmitBtn">
                ${isTrial ? 'Enviar solicitud de mes gratis' : 'Confirmar pago y activar'}
              </button>
            </div>
          </form>
        `,
      });

      document.getElementById('modeTrialBtn').onclick = () => { state.hireMode = 'trial'; draw(); };
      document.getElementById('modePayBtn').onclick = () => { state.hireMode = 'pay'; draw(); };
      const sw = document.getElementById('switchToPayLink');
      if (sw) sw.onclick = () => { state.hireMode = 'pay'; draw(); };
      document.getElementById('hireCancelBtn').onclick = closeModal;
      document.getElementById('openTermsFromModal').onclick = () => { closeModal(); navigate('terminos'); };

      document.getElementById('hPlan').onchange = (e) => {
        openHireModal(e.target.value, state.hireMode);
      };

      document.querySelectorAll('[data-copy-val]').forEach((b) => {
        b.onclick = () => copyText(b.getAttribute('data-copy-val'), b);
      });

      wireConverter('hireConvInput');

      const selfieInput = document.getElementById('hSelfieInput');
      let selfieFile = null;
      if (selfieInput) {
        selfieInput.onchange = () => {
          selfieFile = selfieInput.files && selfieInput.files[0] ? selfieInput.files[0] : null;
          const prev = document.getElementById('hSelfiePreview');
          if (selfieFile && prev) {
            const reader = new FileReader();
            reader.onload = () => { prev.src = String(reader.result); prev.classList.remove('hidden'); };
            reader.readAsDataURL(selfieFile);
          }
        };
      }

      const receiptInput = document.getElementById('hReceiptInput');
      let receiptFile = null;
      if (receiptInput) {
        receiptInput.onchange = () => {
          receiptFile = receiptInput.files && receiptInput.files[0] ? receiptInput.files[0] : null;
          const prev = document.getElementById('hReceiptPreview');
          if (receiptFile && prev) {
            const reader = new FileReader();
            reader.onload = () => { prev.src = String(reader.result); prev.classList.remove('hidden'); };
            reader.readAsDataURL(receiptFile);
          }
        };
      }

      const form = document.getElementById('hireForm');
      form.onsubmit = async (e) => {
        e.preventDefault();
        const errBox = document.getElementById('hireErr');
        errBox.innerHTML = '';
        if (state.hireMode === 'trial' && !selfieFile) {
          errBox.innerHTML = '<div class="alert alert-warn">Sube una foto en tu emprendimiento para validar el mes gratis, o pulsa "Prefiero pagar ahora".</div>';
          return;
        }
        const fd = new FormData(form);
        const submitBtn = document.getElementById('hireSubmitBtn');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Enviando...';

        const detailsLines = [
          'Modalidad: ' + (state.hireMode === 'trial' ? 'Mes gratis ($0,00 USD) con validación por foto' : 'Pago Móvil inmediato'),
          'Tipo: ' + String(fd.get('personType') || ''),
          'Cédula/RIF: ' + String(fd.get('docId') || ''),
          'Domicilio fiscal: ' + String(fd.get('address') || 'No indicado'),
          'Renovación aceptada: $' + plan.monthly_price + '/mes (gracia 5 días)',
          'Términos aceptados: ' + DATA.termsMeta.date,
        ];
        if (state.hireMode === 'trial' && selfieFile) {
          detailsLines.push('Foto validación: ' + selfieFile.name);
        }
        if (state.hireMode === 'pay') {
          detailsLines.push('Referencia Pago Móvil: ' + String(fd.get('payRef') || ''));
          detailsLines.push('Equivalente ref.: Bs. ' + ves + ' VES');
          if (receiptFile) detailsLines.push('Comprobante adjunto: ' + receiptFile.name);
        }

        try {
          const res = await saveLeadToSupabase({
            source: state.hireMode === 'trial' ? 'entorno-trial' : 'entorno-pago-movil',
            name: String(fd.get('name') || '').trim(),
            email: String(fd.get('email') || '').trim(),
            phone: String(fd.get('phone') || '').trim(),
            company: String(fd.get('brand') || '').trim(),
            sector: String(fd.get('personType') || ''),
            location: String(fd.get('address') || '').trim(),
            plan_name: plan.name,
            addons: state.hireMode === 'pay' ? 'Pago Móvil Ref: ' + String(fd.get('payRef') || '') : 'Prueba 30 días ($0)',
            is_express: state.hireMode === 'pay',
            estimated_total: state.hireMode === 'pay' ? Number(plan.monthly_price) : 0,
            timeline: state.hireMode === 'pay' ? 'Prioridad mismo día' : 'Validación hasta 24 h hábiles',
            details: detailsLines.join(' | '),
            status: 'Nueva',
          });

          const waText =
            'Hola Appex, envié mi solicitud (' + res.ref + ') para ' + plan.name +
            '. Marca: ' + String(fd.get('brand') || '') +
            '. Modalidad: ' + (state.hireMode === 'trial' ? 'Mes gratis (envío foto de validación)' : 'Pago Móvil Ref: ' + String(fd.get('payRef') || ''));

          openModal({
            title: 'Solicitud registrada',
            desc: 'Referencia ' + res.ref,
            size: 'sm',
            bodyHtml: `
              <div class="alert alert-ok">
                ${res.savedToCloud ? 'Guardamos tu solicitud en Supabase correctamente.' : 'Solicitud lista.'}
                ${state.hireMode === 'trial'
                  ? ' Validaremos tu identidad en hasta 24 h hábiles para activar tu mes gratis.'
                  : ' Verificaremos tu referencia de Pago Móvil para priorizar la activación hoy.'}
              </div>
              <p style="margin-top:12px;font-size:0.86rem;color:var(--text);">
                Si deseas enviar tu foto o comprobante también de inmediato, pulsa abajo para abrir WhatsApp con tu referencia lista.
              </p>`,
            footHtml: `
              <a class="btn btn-outline btn-sm" href="${esc(waUrl(waText))}" target="_blank" rel="noopener noreferrer">Enviar soporte por WhatsApp</a>
              <button type="button" class="btn btn-primary btn-sm" id="hireDoneOk">Entendido</button>`,
          });
          document.getElementById('hireDoneOk').onclick = closeModal;
        } catch (err) {
          errBox.innerHTML = `<div class="alert alert-error">${esc(err.message)}</div>`;
          submitBtn.disabled = false;
          submitBtn.textContent = state.hireMode === 'trial' ? 'Enviar solicitud de mes gratis' : 'Confirmar pago y activar';
        }
      };
    };

    draw();
  }

  function openQuoteServiceModal(serviceId) {
    const svc = DATA.projectServices.find((s) => s.id === serviceId) || DATA.projectServices[0];
    openModal({
      title: 'Cotizar: ' + svc.title,
      desc: svc.rangeLabel + ' · ' + svc.slots,
      size: 'sm',
      bodyHtml: `
        <form id="svcQuoteForm" style="display:flex;flex-direction:column;gap:12px;">
          <div class="field">
            <label for="sqName">Nombre *</label>
            <input id="sqName" name="name" class="input" required />
          </div>
          <div class="field">
            <label for="sqEmail">Correo *</label>
            <input id="sqEmail" name="email" type="email" class="input" required />
          </div>
          <div class="field">
            <label for="sqPhone">Teléfono (+58) *</label>
            <input id="sqPhone" name="phone" class="input" required placeholder="+58 412-000-0000" />
          </div>
          <div class="field">
            <label for="sqDetails">Resumen del proyecto *</label>
            <textarea id="sqDetails" name="details" class="textarea" required placeholder="¿Qué necesitas construir o modernizar?"></textarea>
          </div>
          <div id="sqErr"></div>
          <button type="submit" class="btn btn-primary btn-full">Solicitar primer vistazo gratuito</button>
        </form>`,
    });
    document.getElementById('svcQuoteForm').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        const res = await saveLeadToSupabase({
          source: 'servicio-proyecto',
          name: String(fd.get('name') || '').trim(),
          email: String(fd.get('email') || '').trim(),
          phone: String(fd.get('phone') || '').trim(),
          company: '',
          sector: svc.title,
          location: '',
          plan_name: svc.title,
          addons: svc.rangeLabel,
          is_express: svc.id === 'tienda-expres',
          estimated_total: svc.basePrice,
          timeline: svc.timeline,
          details: String(fd.get('details') || '').trim(),
          status: 'Nueva',
        });
        openModal({
          title: 'Cotización recibida',
          desc: 'Referencia ' + res.ref,
          size: 'sm',
          bodyHtml: `<div class="alert alert-ok">Revisaremos tu proyecto de <strong>${esc(svc.title)}</strong> y coordinaremos la reunión para el primer vistazo gratuito.</div>`,
          footHtml: `<button type="button" class="btn btn-primary btn-sm" id="sqOk">Cerrar</button>`,
        });
        document.getElementById('sqOk').onclick = closeModal;
      } catch (err) {
        document.getElementById('sqErr').innerHTML = `<div class="alert alert-error">${esc(err.message)}</div>`;
      }
    };
  }

  function openBlogModal(postId) {
    const post = DATA.blogPosts.find((p) => p.id === postId);
    if (!post) return;
    openModal({
      title: post.title,
      desc: post.category + ' · ' + post.date + ' · ' + post.readTime,
      bodyHtml: post.content
        .map((p) => `<p style="font-size:0.95rem;color:var(--text);line-height:1.7;margin-bottom:14px;">${esc(p)}</p>`)
        .join(''),
      footHtml: `<button type="button" class="btn btn-primary btn-sm" id="blogCloseBtn">Cerrar lectura</button>`,
    });
    document.getElementById('blogCloseBtn').onclick = closeModal;
  }

  function render() {
    document.querySelectorAll('.nav-link[data-nav], .drawer-link[data-nav]').forEach((el) => {
      el.classList.toggle('active', el.getAttribute('data-nav') === state.route);
    });

    const app = document.getElementById('app');
    if (state.route === 'servicios') app.innerHTML = viewServicios();
    else if (state.route === 'portafolio') app.innerHTML = viewPortafolio();
    else if (state.route === 'blog') app.innerHTML = viewBlog();
    else if (state.route === 'contacto') app.innerHTML = viewContacto();
    else if (state.route === 'terminos') app.innerHTML = viewTerminos();
    else if (state.route === 'privacidad') app.innerHTML = viewPrivacidad();
    else app.innerHTML = viewInicio();

    bindViewEvents();
  }

  function bindViewEvents() {
    wirePlansCarousels();
    wireConverter('svcConvInput');

    document.querySelectorAll('[data-hire-plan]').forEach((b) => {
      b.onclick = () => openHireModal(b.getAttribute('data-hire-plan'), 'trial');
    });
    document.querySelectorAll('[data-quote-service]').forEach((b) => {
      b.onclick = () => openQuoteServiceModal(b.getAttribute('data-quote-service'));
    });
    document.querySelectorAll('[data-port-filter]').forEach((b) => {
      b.onclick = () => { state.portfolioFilter = b.getAttribute('data-port-filter'); render(); };
    });
    document.querySelectorAll('[data-read-blog]').forEach((b) => {
      b.onclick = () => openBlogModal(b.getAttribute('data-read-blog'));
    });

    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
      contactForm.onsubmit = async (e) => {
        e.preventDefault();
        const fd = new FormData(contactForm);
        const errBox = document.getElementById('contactErr');
        errBox.innerHTML = '';
        try {
          const res = await saveLeadToSupabase({
            source: 'contacto-appex',
            name: String(fd.get('name') || '').trim(),
            email: String(fd.get('email') || '').trim(),
            phone: String(fd.get('phone') || '').trim(),
            company: '',
            sector: String(fd.get('topic') || ''),
            location: '',
            plan_name: String(fd.get('topic') || 'Consulta general'),
            addons: '',
            is_express: false,
            estimated_total: 0,
            timeline: '< 24 h hábiles',
            details: String(fd.get('details') || '').trim(),
            status: 'Nueva',
          });
          contactForm.reset();
          openModal({
            title: 'Mensaje enviado',
            desc: 'Referencia ' + res.ref,
            size: 'sm',
            bodyHtml: `<div class="alert alert-ok">${res.savedToCloud ? 'Recibimos tu mensaje en Supabase. Te responderemos en menos de 24 h hábiles.' : 'Mensaje listo para seguimiento.'}</div>`,
            footHtml: `<button type="button" class="btn btn-primary btn-sm" id="cOkBtn">Listo</button>`,
          });
          document.getElementById('cOkBtn').onclick = closeModal;
        } catch (err) {
          errBox.innerHTML = `<div class="alert alert-error">${esc(err.message)}</div>`;
        }
      };
    }
  }

  document.addEventListener('click', (e) => {
    const navBtn = e.target.closest('[data-nav]');
    if (navBtn) {
      e.preventDefault();
      navigate(navBtn.getAttribute('data-nav'));
    }
  });

  window.addEventListener('hashchange', () => {
    state.route = readRoute();
    render();
  });

  render();
  void syncSupabase();
})();
