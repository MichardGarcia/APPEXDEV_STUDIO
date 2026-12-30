/* Appex — Vanilla JS (HTML/CSS/JS puro + Supabase en vivo: cuentas reales, visitas, notificaciones, ciclo 30+5 días) */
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
    faqOpenIdx: 0,
    sessionUser: null,
    clientOrders: [],
    clientNotifs: [],
    hireMode: 'trial',
    authMode: 'login',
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

  function fmtDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('es-VE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  function daysRemaining(iso) {
    if (!iso) return null;
    const diff = new Date(iso).getTime() - Date.now();
    return Math.ceil(diff / 86400000);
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

  function slugify(str) {
    return String(str || 'cliente')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'cliente';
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

  // Real suspended site check (?site_slug=mi-negocio)
  async function checkSiteSuspensionParam() {
    if (!supabaseClient || typeof window.URLSearchParams !== 'function') return false;
    const params = new URLSearchParams(window.location.search || '');
    const slug = (params.get('site_slug') || '').trim();
    if (!slug) return false;
    try {
      const { data, error } = await supabaseClient.rpc('get_site_status', { p_slug: slug });
      if (!error && data && data.found && data.site_disabled) {
        document.body.innerHTML = `
          <div class="suspended-screen">
            <div class="suspended-card">
              <p class="kicker" style="color:#93c5fd;">Sitio temporalmente deshabilitado</p>
              <h1 style="font-size:1.75rem;color:#fff;margin-bottom:12px;">${esc(data.service_name || 'Entorno Digital')}</h1>
              <p style="color:#cbd5e1;line-height:1.6;font-size:0.95rem;">
                Esta web se encuentra pausada temporalmente tras cumplirse el período de 30 días y los 5 días calendario de gracia sin confirmación de pago.
              </p>
              <p style="color:#94a3b8;font-size:0.86rem;margin-top:14px;">
                Vencimiento: ${esc(fmtDate(data.due_at))} · Fin de gracia: ${esc(fmtDate(data.grace_until))}
              </p>
              <div style="margin-top:24px;display:flex;flex-wrap:wrap;gap:10px;">
                <a class="btn btn-primary" href="${esc(waUrl('Hola Appex, quiero reactivar mi web (' + slug + ') enviando mi comprobante de pago.'))}" target="_blank" rel="noopener noreferrer">
                  Reactivar por WhatsApp
                </a>
                <a class="btn btn-outline-light" href="index.html">Ir a Appex</a>
              </div>
            </div>
          </div>`;
        return true;
      }
    } catch {}
    return false;
  }

  // Real visit tracking (once per session, 0% fake data)
  async function trackRealVisit() {
    if (!supabaseClient) return;
    try {
      const sessKey = 'appex_visit_logged_v1';
      if (window.sessionStorage && window.sessionStorage.getItem(sessKey)) return;
      let vid = '';
      if (window.localStorage) {
        vid = window.localStorage.getItem('appex_visitor_id') || '';
        if (!vid) {
          vid = 'v-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
          window.localStorage.setItem('appex_visitor_id', vid);
        }
      } else {
        vid = 'v-' + Date.now().toString(36);
      }
      const { error } = await supabaseClient.from('page_visits').insert([
        { visitor_id: vid, path: state.route || 'inicio' },
      ]);
      if (!error && window.sessionStorage) {
        window.sessionStorage.setItem(sessKey, '1');
      }
    } catch {}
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

  // Notifications & Profile popovers (real client notifications from Supabase!)
  const notifPanel = document.getElementById('notifPanel');
  const profilePanel = document.getElementById('profilePanel');
  const notifDot = document.getElementById('notifDot');

  function closePopovers() {
    notifPanel.classList.remove('open');
    profilePanel.classList.remove('open');
  }

  function renderNotifPanel() {
    const unread = state.clientNotifs.filter((n) => !n.is_read).length;
    if (notifDot) {
      notifDot.style.display = state.sessionUser ? (unread > 0 ? 'block' : 'none') : 'none';
    }
    if (!state.sessionUser) {
      notifPanel.innerHTML = `
        <div class="popover-head">
          <strong>Notificaciones</strong>
        </div>
        <p style="font-size:0.85rem;color:var(--muted);line-height:1.5;">
          Inicia sesión o regístrate para recibir en tiempo real el estado de tu proyecto, fecha de entrega y avisos de renovación.
        </p>
        <button type="button" class="btn btn-primary btn-sm btn-full" style="margin-top:12px;" id="notifSignInBtn">Iniciar sesión / Registrarme</button>`;
      const b = document.getElementById('notifSignInBtn');
      if (b) b.onclick = () => { closePopovers(); openAuthModal('login'); };
      return;
    }

    if (!state.clientNotifs.length) {
      notifPanel.innerHTML = `
        <div class="popover-head"><strong>Tus notificaciones</strong></div>
        <p style="font-size:0.85rem;color:var(--muted);">Aún no tienes avisos nuevos.</p>`;
      return;
    }

    notifPanel.innerHTML = `
      <div class="popover-head">
        <strong>Tus notificaciones (${unread} sin leer)</strong>
        <button type="button" class="copy-mini" id="notifMarkAllBtn">Marcar leídas</button>
      </div>
      <div style="max-height:280px;overflow-y:auto;">
        ${state.clientNotifs
          .map(
            (n) => `
          <div class="notif-item" style="opacity:${n.is_read ? '0.7' : '1'};">
            <strong>${n.is_read ? '' : '● '}${esc(n.title)}</strong>
            <p>${esc(n.message)}</p>
            <div style="font-size:0.72rem;color:var(--dim);margin-top:4px;" class="tabular">${esc(fmtDate(n.created_at))}</div>
          </div>`,
          )
          .join('')}
      </div>`;

    const markAll = document.getElementById('notifMarkAllBtn');
    if (markAll && supabaseClient) {
      markAll.onclick = async () => {
        const ids = state.clientNotifs.filter((n) => !n.is_read).map((n) => n.id);
        if (ids.length) {
          await supabaseClient.from('client_notifications').update({ is_read: true }).in('id', ids);
          state.clientNotifs.forEach((n) => { n.is_read = true; });
          renderNotifPanel();
        }
      };
    }
  }

  function renderProfilePanel() {
    const body = document.getElementById('profilePanelBody');
    if (!body) return;
    if (state.sessionUser) {
      const isAdminEmail = (state.sessionUser.email || '').toLowerCase() === 'garciamichard7@gmail.com';
      body.innerHTML = `
        <p style="font-size:0.8rem;color:var(--muted);margin-bottom:2px;">Sesión activa</p>
        <strong style="display:block;font-size:0.9rem;color:var(--text-strong);word-break:break-all;">${esc(state.sessionUser.email || 'Usuario')}</strong>
        <div style="display:flex;flex-direction:column;gap:8px;margin-top:14px;">
          <button type="button" class="btn btn-primary btn-sm btn-full" id="openMyAccountBtn">Mis servicios y conteo (30 días)</button>
          ${isAdminEmail ? `<a class="btn btn-outline btn-sm btn-full" href="admin.html">Abrir Panel Admin</a>` : ''}
          <button type="button" class="btn btn-outline btn-sm btn-full" id="profileSignOutBtn">Cerrar sesión</button>
        </div>`;
      document.getElementById('openMyAccountBtn').onclick = () => {
        closePopovers();
        openMyAccountModal();
      };
      const so = document.getElementById('profileSignOutBtn');
      if (so && supabaseClient) {
        so.onclick = async () => {
          await supabaseClient.auth.signOut();
          state.sessionUser = null;
          state.clientOrders = [];
          state.clientNotifs = [];
          renderNotifPanel();
          renderProfilePanel();
        };
      }
    } else {
      body.innerHTML = `
        <p style="font-size:0.85rem;color:var(--muted);line-height:1.5;margin-bottom:14px;">
          Crea tu cuenta o inicia sesión para seguir el desarrollo de tu web, tus notificaciones y tu conteo de 30 días.
        </p>
        <div style="display:flex;flex-direction:column;gap:8px;">
          <button type="button" class="btn btn-primary btn-sm btn-full" id="profileLoginBtn">Iniciar sesión</button>
          <button type="button" class="btn btn-outline btn-sm btn-full" id="profileRegisterBtn">Crear cuenta gratis</button>
          <a class="btn btn-ghost btn-sm btn-full" href="admin.html">Acceso Administrador</a>
        </div>`;
      document.getElementById('profileLoginBtn').onclick = () => { closePopovers(); openAuthModal('login'); };
      document.getElementById('profileRegisterBtn').onclick = () => { closePopovers(); openAuthModal('signup'); };
    }
  }

  document.getElementById('notifToggleBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = notifPanel.classList.contains('open');
    closePopovers();
    closeChat();
    if (!isOpen) {
      renderNotifPanel();
      notifPanel.classList.add('open');
    }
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
    openHireModal(state.plans[0].id, 'trial');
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

  // Real Auth Modal (Client Sign In / Sign Up -> saved into public.client_accounts)
  function openAuthModal(initialMode = 'login') {
    state.authMode = initialMode;
    const drawAuth = () => {
      const isSignup = state.authMode === 'signup';
      openModal({
        title: isSignup ? 'Crear cuenta de cliente' : 'Iniciar sesión',
        desc: isSignup
          ? 'Tu cuenta aparecerá en el sistema para seguir tus servicios, notificaciones y fechas de renovación.'
          : 'Accede para ver tus servicios activos, conteo de 30 días y notificaciones de Appex.',
        size: 'sm',
        bodyHtml: `
          <form id="clientAuthForm" style="display:flex;flex-direction:column;gap:12px;">
            <div class="tab-switch">
              <button type="button" class="tab-btn ${!isSignup ? 'active' : ''}" id="authTabLogin">Iniciar sesión</button>
              <button type="button" class="tab-btn ${isSignup ? 'active' : ''}" id="authTabSignup">Registrarme</button>
            </div>
            ${isSignup ? `
              <div class="field">
                <label for="auName">Nombre completo *</label>
                <input id="auName" name="fullName" class="input" required placeholder="Ej. Ana Gómez" />
              </div>
              <div class="field">
                <label for="auPhone">Teléfono (+58) *</label>
                <input id="auPhone" name="phone" class="input tabular" required placeholder="+58 412-000-0000" />
              </div>
              <div class="field">
                <label for="auCompany">Negocio o proyecto (opcional)</label>
                <input id="auCompany" name="company" class="input" placeholder="Ej. Estudio Digital" />
              </div>
            ` : ''}
            <div class="field">
              <label for="auEmail">Correo electrónico *</label>
              <input id="auEmail" name="email" type="email" class="input" required placeholder="tu@correo.com" />
            </div>
            <div class="field">
              <label for="auPass">Contraseña *</label>
              <input id="auPass" name="password" type="password" minlength="6" class="input" required placeholder="Mínimo 6 caracteres" />
            </div>
            <div id="auErr"></div>
            <button type="submit" class="btn btn-primary btn-full" id="auSubmitBtn">
              ${isSignup ? 'Crear mi cuenta' : 'Entrar a mi cuenta'}
            </button>
          </form>`,
      });

      document.getElementById('authTabLogin').onclick = () => { state.authMode = 'login'; drawAuth(); };
      document.getElementById('authTabSignup').onclick = () => { state.authMode = 'signup'; drawAuth(); };

      document.getElementById('clientAuthForm').onsubmit = async (e) => {
        e.preventDefault();
        const errBox = document.getElementById('auErr');
        errBox.innerHTML = '';
        if (!supabaseClient) {
          errBox.innerHTML = '<div class="alert alert-error">Supabase no está configurado.</div>';
          return;
        }
        const fd = new FormData(e.target);
        const email = String(fd.get('email') || '').trim();
        const password = String(fd.get('password') || '');
        const btn = document.getElementById('auSubmitBtn');
        btn.disabled = true;

        try {
          if (isSignup) {
            const fullName = String(fd.get('fullName') || '').trim();
            const phone = String(fd.get('phone') || '').trim();
            const company = String(fd.get('company') || '').trim();
            const { data, error } = await supabaseClient.auth.signUp({
              email,
              password,
              options: { data: { full_name: fullName, phone, company } },
            });
            if (error) throw error;
            if (data && data.user) {
              state.sessionUser = data.user;
              // Insert real client account record so it appears in admin dashboard
              await supabaseClient.from('client_accounts').upsert([{
                user_id: data.user.id,
                email,
                full_name: fullName,
                phone,
                company,
              }], { onConflict: 'user_id' });
            }
            await loadClientData();
            openModal({
              title: 'Cuenta creada',
              size: 'sm',
              bodyHtml: `<div class="alert alert-ok">Tu cuenta <strong>${esc(email)}</strong> ya está registrada${data && !data.session ? '. Revisa tu correo si Supabase solicita confirmar el enlace.' : ' y lista para usar.'}</div>`,
              footHtml: `<button type="button" class="btn btn-primary btn-sm" id="auOkBtn">Continuar</button>`,
            });
            document.getElementById('auOkBtn').onclick = closeModal;
          } else {
            const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
            if (error) throw error;
            state.sessionUser = data.user;
            await loadClientData();
            closeModal();
            openMyAccountModal();
          }
        } catch (err) {
          errBox.innerHTML = `<div class="alert alert-error">${esc(err.message || 'No se pudo completar el acceso.')}</div>`;
          btn.disabled = false;
        }
      };
    };
    drawAuth();
  }

  // Real "Mi Cuenta" Modal showing live orders, 30-day cycle, 5-day grace, disabled status & notifications
  async function openMyAccountModal() {
    if (!state.sessionUser) { openAuthModal('login'); return; }
    await loadClientData();
    const ordersHtml = state.clientOrders.length
      ? state.clientOrders
          .map((o) => {
            const left = daysRemaining(o.due_at);
            const graceLeft = daysRemaining(o.grace_until);
            let cycleNote = 'El conteo de 30 días iniciará cuando se concluya la entrega.';
            if (o.site_disabled) {
              cycleNote = 'Web deshabilitada temporalmente por pago pendiente. Envía tu comprobante para reactivar.';
            } else if (o.completed_at && o.due_at) {
              if (left > 0) cycleNote = 'Entrega: ' + fmtDate(o.completed_at) + ' · Quedan ' + left + ' días para renovar (' + fmtDate(o.due_at) + ').';
              else if (graceLeft !== null && graceLeft >= 0) cycleNote = 'En período de gracia: quedan ' + graceLeft + ' días antes de suspensión (' + fmtDate(o.grace_until) + ').';
              else cycleNote = 'Período de gracia vencido (' + fmtDate(o.grace_until) + '). Regulariza tu pago para evitar suspensión.';
            }
            return `
              <div class="order-card">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                  <strong style="color:var(--text-strong);font-size:0.98rem;">${esc(o.service_name)}</strong>
                  <span class="${o.site_disabled ? 'status-warn' : o.status === 'Concluido' ? 'status-ok' : 'status-info'}" style="font-size:0.82rem;font-weight:600;">
                    ${o.site_disabled ? 'Web suspendida' : esc(o.status)}
                  </span>
                </div>
                <p style="font-size:0.83rem;color:var(--muted);margin-top:6px;">${esc(o.company || '')} · Solicitado ${esc(fmtDate(o.created_at))}</p>
                <p style="font-size:0.84rem;color:var(--text);margin-top:8px;">${esc(cycleNote)}</p>
                ${o.site_url ? `<a href="${esc(o.site_url)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:8px;font-size:0.82rem;color:var(--blue);font-weight:600;">Ver mi web ↗</a>` : ''}
              </div>`;
          })
          .join('')
      : `<div class="alert alert-info">Aún no tienes solicitudes registradas con esta cuenta.</div>`;

    const notifsHtml = state.clientNotifs.length
      ? state.clientNotifs
          .map(
            (n) => `
          <div class="notif-item">
            <strong>${esc(n.title)}</strong>
            <p>${esc(n.message)}</p>
            <div class="tabular" style="font-size:0.72rem;color:var(--dim);margin-top:3px;">${esc(fmtDate(n.created_at))}</div>
          </div>`,
          )
          .join('')
      : `<p style="font-size:0.85rem;color:var(--muted);">No has recibido notificaciones todavía.</p>`;

    openModal({
      title: 'Mi Cuenta Appex',
      desc: state.sessionUser.email || '',
      size: 'lg',
      bodyHtml: `
        <h3 style="font-size:1rem;margin-bottom:10px;">Tus servicios y conteo de 30 días</h3>
        ${ordersHtml}
        <h3 style="font-size:1rem;margin:20px 0 8px;">Notificaciones recibidas</h3>
        <div style="border-top:1px solid var(--border);">${notifsHtml}</div>`,
      footHtml: `
        <button type="button" class="btn btn-outline btn-sm" id="accCloseBtn">Cerrar</button>
        <button type="button" class="btn btn-primary btn-sm" id="accNewOrderBtn">Solicitar nuevo servicio</button>`,
    });
    document.getElementById('accCloseBtn').onclick = closeModal;
    document.getElementById('accNewOrderBtn').onclick = () => openHireModal(state.plans[0].id, 'trial');
  }

  async function loadClientData() {
    if (!supabaseClient || !state.sessionUser) return;
    try {
      const [ordRes, notRes] = await Promise.all([
        supabaseClient.from('client_orders').select('*').order('created_at', { ascending: false }),
        supabaseClient.from('client_notifications').select('*').order('created_at', { ascending: false }),
      ]);
      if (!ordRes.error && Array.isArray(ordRes.data)) state.clientOrders = ordRes.data;
      if (!notRes.error && Array.isArray(notRes.data)) state.clientNotifs = notRes.data;
      renderNotifPanel();
    } catch {}
  }

  // Supabase live sync for editable carousel plans + current session
  async function syncSupabase() {
    if (!supabaseClient) return;
    try {
      const { data: sessionData } = await supabaseClient.auth.getSession();
      if (sessionData && sessionData.session && sessionData.session.user) {
        state.sessionUser = sessionData.session.user;
        await loadClientData();
      } else {
        renderNotifPanel();
      }

      const planRes = await supabaseClient
        .from('agency_plans')
        .select('*')
        .order('sort_order', { ascending: true });

      if (!planRes.error && Array.isArray(planRes.data)) {
        const entornoRows = planRes.data.filter((r) => String(r.plan_key || '').startsWith('entorno-'));
        if (entornoRows.length > 0) {
          state.plans = entornoRows.map((row) => ({
            id: row.plan_key,
            dbId: row.id,
            name: row.name,
            slugExample: row.slug_example || 'entorno-digital-tunegocio',
            tagline: row.tagline || '',
            monthly_price: Number(row.monthly_price) || 0,
            project_price: Number(row.project_price) || Number(row.monthly_price) || 0,
            billing_label: 'Mensual · Renovación cada 30 días',
            trial_label: row.trial_label || 'Primer mes gratis ($0,00 USD)',
            slots_label: row.slots_label || '15/15 cupos · Mensual',
            subadmins: Number(row.subadmins) || 3,
            storage_quota: row.storage_quota || '5 GB',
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

  // Save lead + client_order safely under RLS
  async function saveOrderAndLead({ leadPayload, orderPayload }) {
    const ref = 'APX-' + Math.floor(1000 + Math.random() * 9000);
    if (!supabaseClient) return { savedToCloud: false, ref };

    const { error: leadErr } = await supabaseClient.from('leads').insert([leadPayload]);
    if (leadErr) throw new Error(leadErr.message || 'No se pudo registrar tu solicitud.');

    // Also store in real client_orders (non-fatal if schema_v2.sql not yet executed)
    try {
      await supabaseClient.from('client_orders').insert([orderPayload]);
    } catch {}

    // If user is authenticated, ensure client_accounts row exists
    if (state.sessionUser) {
      try {
        await supabaseClient.from('client_accounts').upsert([{
          user_id: state.sessionUser.id,
          email: orderPayload.client_email || state.sessionUser.email,
          full_name: orderPayload.client_name || '',
          phone: orderPayload.phone || '',
          company: orderPayload.company || '',
          doc_id: orderPayload.doc_id || '',
        }], { onConflict: 'user_id' });
      } catch {}
    }

    return { savedToCloud: true, ref };
  }

  // Horizontal Carousel for Entornos Digitales (100% live editable from Admin Dashboard)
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
                <p class="plan-sub">${esc(p.trial_label)} · Renueva cada 30 días</p>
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
        <div class="carousel-swipe-hint">Desliza para ver todos los planes <span>→</span></div>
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

  function renderFaqSection() {
    return `
      <div class="faq-list" id="faqMount">
        ${DATA.faqs
          .map(
            (item, idx) => `
          <div class="faq-item">
            <button type="button" class="faq-q" data-faq-toggle="${idx}" aria-expanded="${state.faqOpenIdx === idx ? 'true' : 'false'}">
              <span>${esc(item.q)}</span>
              <span class="faq-sign">${state.faqOpenIdx === idx ? '−' : '+'}</span>
            </button>
            ${state.faqOpenIdx === idx ? `<p class="faq-a">${esc(item.a)}</p>` : ''}
          </div>`,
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

  // VIEWS — Full-bleed background images with crisp gradient overlays behind text!
  function renderHeroMarquee() {
    const items = [
      'Entornos Digitales administrables',
      'Web Pro & Landings de conversión',
      'Tienda Exprés (< 3 días)',
      'Software a Medida & CRM',
      'Modernización de plataformas',
      'Blog con SEO técnico',
      'Notificaciones en tiempo real',
      'Ciclo 30 días + 5 de gracia',
      'Pago Móvil Banco de Venezuela (0102)',
      'Conexión directa a WhatsApp',
    ];
    const groupHtml = items
      .map((t) => `<span class="hero-marquee-item"><span class="hero-marquee-dot" aria-hidden="true"></span>${esc(t)}</span>`)
      .join('');
    return `
      <div class="hero-marquee" aria-label="Capacidades de Appex">
        <div class="hero-marquee-track">
          <div class="hero-marquee-group">${groupHtml}</div>
          <div class="hero-marquee-group" aria-hidden="true">${groupHtml}</div>
        </div>
      </div>`;
  }

  function viewInicio() {
    return `
      <div class="view-enter">
        <!-- Cinta superior estilo Apple Developer -->
        <div class="apple-ribbon">
          <div class="apple-ribbon-inner">
            <span>Entornos Digitales con primer mes gratis ($0,00 USD) · 15/15 cupos abiertos</span>
            <button type="button" class="apple-ribbon-link" data-hire-plan="${esc(state.plans[0].id)}">Activar ahora ›</button>
          </div>
        </div>

        <!-- Hero principal a pantalla completa con imagen de fondo, degradado y entrada escalonada -->
        <section class="hero bg-band hero-on-photo">
          <img class="bg-band-img" src="${esc(DATA.images.hero)}" alt="" aria-hidden="true" />
          <div class="bg-band-scrim scrim-hero-dark"></div>
          <div class="container">
            <div style="max-width:760px;">
              <p class="kicker hero-anim hero-anim-1">Desarrollo de Software · Sistemas Digitales</p>
              <h1 class="hero-anim hero-anim-2">Plataformas web y entornos digitales <span class="accent">listos para escalar</span></h1>
              <p class="lead hero-anim hero-anim-3">
                Crea tu sistema propio sin aprender a programar: marca personalizable, WhatsApp, blog con SEO, agenda, CRM, notificaciones en vivo y conteo real de renovación en una sola plataforma web.
              </p>
              <div class="hero-ctas hero-anim hero-anim-4">
                <button type="button" class="btn btn-primary" data-hire-plan="${esc(state.plans[0].id)}">
                  Empezar prueba de 30 días ($0)
                </button>
                <button type="button" class="btn btn-outline-light" data-nav="servicios">
                  Ver servicios y planes
                </button>
              </div>
              <p class="hero-meta hero-anim hero-anim-5" style="margin-top:16px;font-size:0.84rem;">
                Solicitud en menos de 5 minutos · Validación manual para mes gratis (hasta 24 h hábiles) o activación prioritaria pagando el primer mes.
              </p>
            </div>

            <div class="hero-strip hero-anim hero-anim-6">
              <div class="strip-item">
                <strong class="tabular">Desde $${Number(state.plans[0].monthly_price)}/mes</strong>
                <span>Entornos Digitales · 1er mes gratis</span>
              </div>
              <div class="strip-item">
                <strong class="tabular">30 días + 5</strong>
                <span>Ciclo tras entrega + días de gracia</span>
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

        <!-- Cinta infinita suave de capacidades (estilo entornos-digitales) -->
        ${renderHeroMarquee()}

        <!-- Carrusel de Entornos Digitales sobre fondo sutil con degradado -->
        <section class="section bg-band">
          <img class="bg-band-img" src="${esc(DATA.images.vision)}" alt="" aria-hidden="true" />
          <div class="bg-band-scrim scrim-soft-light"></div>
          <div class="container">
            <div class="section-head reveal" style="margin-bottom:26px;">
              <div>
                <p class="kicker">Planes Recurrentes</p>
                <h2 class="section-title">Entornos Digitales</h2>
                <p class="section-lead">
                  Desliza para comparar planes editables en tiempo real desde nuestro panel. Renovación cada 30 días con primer mes gratis ($0,00 USD).
                </p>
              </div>
              <button type="button" class="btn btn-outline" data-nav="servicios">Ver todos los servicios</button>
            </div>
            <div class="reveal" style="--reveal-delay:0.08s;">
              ${renderPlansCarousel('homePlansTrack')}
            </div>
          </div>
        </section>

        <!-- Bento Showcase estilo Apple Developer -->
        <section class="section section-soft">
          <div class="container">
            <div class="section-head reveal" style="margin-bottom:28px;">
              <div>
                <p class="kicker">Ingeniería y Diseño</p>
                <h2 class="section-title">Construimos sistemas que se sienten sólidos</h2>
                <p class="section-lead">Plataformas web rápidas, claras y administrables desde el primer día.</p>
              </div>
            </div>
            <div class="bento-showcase">
              <article class="bento-tile reveal" style="--reveal-delay:0.04s;" data-nav="portafolio">
                <img class="bento-tile-img" src="${esc(DATA.images.showcase)}" alt="Plataformas web y catálogos" loading="lazy" />
                <div class="bento-tile-scrim"></div>
                <div class="bento-tile-content">
                  <p class="kicker">Portafolio real</p>
                  <h3>Experiencias web con rendimiento real</h3>
                  <p>Explora sitios Web Pro, sistemas digitales, tiendas exprés y arquitectura cloud entregada por Appex.</p>
                  <button type="button" class="apple-link-cta" data-nav="portafolio">Explorar portafolio ›</button>
                </div>
              </article>
              <article class="bento-tile reveal" style="--reveal-delay:0.12s;" data-nav="servicios">
                <img class="bento-tile-img" src="${esc(DATA.images.systems)}" alt="Software a medida y paneles administrativos" loading="lazy" />
                <div class="bento-tile-scrim"></div>
                <div class="bento-tile-content">
                  <p class="kicker">Control total</p>
                  <h3>Panel administrativo, cobros y avisos en vivo</h3>
                  <p>Gestiona clientes registrados, notificaciones, estados de desarrollo, fechas de corte y acceso web desde un solo lugar.</p>
                  <button type="button" class="apple-link-cta" data-nav="servicios">Ver catálogo de servicios ›</button>
                </div>
              </article>
            </div>
          </div>
        </section>

        <!-- Narrativa con fondo arquitectónico oscuro y degradado azul -->
        <section class="section bg-band section-on-photo">
          <img class="bg-band-img" src="${esc(DATA.images.systems)}" alt="" aria-hidden="true" />
          <div class="bg-band-scrim scrim-blue-deep"></div>
          <div class="container">
            <div class="section-head reveal">
              <div>
                <p class="kicker">Por qué Appex</p>
                <h2 class="section-title">Orden real para tu operación digital</h2>
                <p class="section-lead">
                  Unificamos historia de marca, blog con SEO, conexión directa a WhatsApp, cotizaciones, facturación interna y cobros en un solo sistema.
                </p>
              </div>
            </div>

            <div class="narrative-list" style="border-top-color:rgba(255,255,255,0.2);">
              ${DATA.narrativeBlocks
                .map(
                  (b, i) => `
                <article class="narrative-row reveal" style="border-bottom-color:rgba(255,255,255,0.16);--reveal-delay:${(i * 0.06).toFixed(2)}s;">
                  <div class="narrative-num tabular" style="color:#93c5fd;">${esc(b.index)}.</div>
                  <h3 style="color:#fff;">${esc(b.title)}</h3>
                  <p style="color:rgba(226,232,240,0.9);">${esc(b.desc)}</p>
                </article>`,
                )
                .join('')}
            </div>
          </div>
        </section>

        <!-- Onboarding de 4 pasos con fondo cloud sutil -->
        <section class="section bg-band">
          <img class="bg-band-img" src="${esc(DATA.images.cloud)}" alt="" aria-hidden="true" />
          <div class="bg-band-scrim scrim-hero-light"></div>
          <div class="container">
            <div class="section-head reveal">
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
                  (s, i) => `
                <article class="step-card reveal" style="background:rgba(255,255,255,0.92);backdrop-filter:blur(10px);--reveal-delay:${(i * 0.07).toFixed(2)}s;">
                  <div class="step-num tabular">Paso ${esc(s.number)}</div>
                  <h3>${esc(s.title)}</h3>
                  <p>${esc(s.desc)}</p>
                </article>`,
                )
                .join('')}
            </div>
          </div>
        </section>

        <!-- Proceso de 5 pasos con imagen de fondo -->
        <section class="section bg-band section-on-photo">
          <img class="bg-band-img" src="${esc(DATA.images.process)}" alt="" aria-hidden="true" />
          <div class="bg-band-scrim scrim-blue-deep"></div>
          <div class="container">
            <div class="section-head reveal">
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
                  (s, i) => `
                <article class="step-card reveal" style="--reveal-delay:${(i * 0.06).toFixed(2)}s;">
                  <div class="step-num tabular">${esc(s.number)}.</div>
                  <h3>${esc(s.title)}</h3>
                  <p>${esc(s.desc)}</p>
                </article>`,
                )
                .join('')}
            </div>
          </div>
        </section>

        <!-- FAQ reales (0% falsas) -->
        <section class="section">
          <div class="container">
            <div class="section-head reveal" style="justify-content:center;text-align:center;flex-direction:column;align-items:center;">
              <p class="kicker">Preguntas Frecuentes</p>
              <h2 class="section-title">Respuestas claras sobre precios, entrega y pagos</h2>
              <p class="section-lead">Condiciones reales de Appex: sin letra pequeña ni datos inventados.</p>
            </div>
            <div class="reveal" style="--reveal-delay:0.08s;">
              ${renderFaqSection()}
            </div>
          </div>
        </section>
      </div>`;
  }

  function viewServicios() {
    return `
      <div class="view-enter">
        <section class="page-hero bg-band hero-on-photo" style="padding:72px 0 56px;">
          <img class="bg-band-img" src="${esc(DATA.images.vision)}" alt="" aria-hidden="true" />
          <div class="bg-band-scrim scrim-hero-dark"></div>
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
            <div class="section-head" style="margin-bottom:26px;">
              <div>
                <p class="kicker">Suscripción mensual · 30 días</p>
                <h2 class="section-title">Entornos Digitales</h2>
                <p class="section-lead">Los precios, cupos y descripciones de este carrusel se sincronizan en tiempo real con nuestro panel.</p>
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
        <section class="page-hero bg-band hero-on-photo" style="padding:72px 0 56px;">
          <img class="bg-band-img" src="${esc(DATA.images.cloud)}" alt="" aria-hidden="true" />
          <div class="bg-band-scrim scrim-hero-dark"></div>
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
        <section class="page-hero bg-band hero-on-photo" style="padding:72px 0 56px;">
          <img class="bg-band-img" src="${esc(DATA.images.systems)}" alt="" aria-hidden="true" />
          <div class="bg-band-scrim scrim-hero-dark"></div>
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
        <section class="page-hero bg-band hero-on-photo" style="padding:72px 0 56px;">
          <img class="bg-band-img" src="${esc(DATA.images.process)}" alt="" aria-hidden="true" />
          <div class="bg-band-scrim scrim-hero-dark"></div>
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

  function viewTerminos() {
    return `
      <div class="view-enter">
        <section class="page-hero bg-band hero-on-photo" style="padding:72px 0 56px;">
          <img class="bg-band-img" src="${esc(DATA.images.vision)}" alt="" aria-hidden="true" />
          <div class="bg-band-scrim scrim-hero-dark"></div>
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
        <section class="page-hero bg-band hero-on-photo" style="padding:72px 0 56px;">
          <img class="bg-band-img" src="${esc(DATA.images.cloud)}" alt="" aria-hidden="true" />
          <div class="bg-band-scrim scrim-hero-dark"></div>
          <div class="container legal-wrap">
            <p class="kicker">Privacidad y Retención</p>
            <h1>Política de Privacidad y Manejo de Fotos</h1>
            <p class="lead">
              Transparencia sobre cómo resguardamos tus datos fiscales, fotos de validación y comprobantes de Pago Móvil.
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

  // MODAL: Contratación de Entorno Digital (vinculado a client_orders + leads + cuenta de cliente)
  function openHireModal(planId, initialMode = 'trial') {
    const plan = state.plans.find((p) => p.id === planId) || state.plans[0];
    state.hireMode = initialMode;
    const ves = fmtNum(usdToVes(plan.monthly_price));

    const draw = () => {
      const isTrial = state.hireMode === 'trial';
      const uEmail = state.sessionUser ? state.sessionUser.email || '' : '';
      openModal({
        title: 'Solicitar ' + plan.name,
        desc: isTrial
          ? 'Primer mes gratis ($0,00 USD) · Luego renueva a $' + plan.monthly_price + ',00 USD cada 30 días'
          : 'Activación prioritaria pagando el primer mes ($' + plan.monthly_price + ',00 USD)',
        size: 'lg',
        bodyHtml: `
          <form id="hireForm">
            <div class="tab-switch">
              <button type="button" class="tab-btn ${isTrial ? 'active' : ''}" id="modeTrialBtn">Mes gratis ($0,00 USD)</button>
              <button type="button" class="tab-btn ${!isTrial ? 'active' : ''}" id="modePayBtn">Pagar ahora (Pago Móvil)</button>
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
                <input id="hEmail" name="email" type="email" class="input" required value="${esc(uEmail)}" placeholder="correo@ejemplo.com" />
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
                <button type="button" class="btn btn-ghost btn-sm" id="switchToPayLink" style="margin-top:6px;">Prefiero pagar ahora</button>
              </div>`
                : `
              <div style="margin-top:16px;display:flex;flex-direction:column;gap:14px;">
                <div class="pago-box">
                  <strong style="display:block;font-size:0.92rem;color:var(--text-strong);margin-bottom:6px;">Datos para Pago Móvil</strong>
                  <div class="pago-row"><span>Banco</span><strong>${esc(DATA.pagoMovil.bankName)} (${esc(DATA.pagoMovil.bankCode)})</strong></div>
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
                  <div class="pago-row"><span>Monto a transferir (ref.)</span><strong>$${fmtNum(plan.monthly_price)} USD ≈ Bs. ${ves}</strong></div>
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
          </form>`,
      });

      document.getElementById('modeTrialBtn').onclick = () => { state.hireMode = 'trial'; draw(); };
      document.getElementById('modePayBtn').onclick = () => { state.hireMode = 'pay'; draw(); };
      const sw = document.getElementById('switchToPayLink');
      if (sw) sw.onclick = () => { state.hireMode = 'pay'; draw(); };
      document.getElementById('hireCancelBtn').onclick = closeModal;
      document.getElementById('openTermsFromModal').onclick = () => { closeModal(); navigate('terminos'); };
      document.getElementById('hPlan').onchange = (e) => openHireModal(e.target.value, state.hireMode);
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
        const btn = document.getElementById('hireSubmitBtn');
        btn.disabled = true;
        btn.textContent = 'Enviando...';

        const brand = String(fd.get('brand') || '').trim();
        const name = String(fd.get('name') || '').trim();
        const email = String(fd.get('email') || '').trim();
        const phone = String(fd.get('phone') || '').trim();
        const docId = String(fd.get('docId') || '').trim();
        const payRef = String(fd.get('payRef') || '').trim();
        const detailsLines = [
          'Modalidad: ' + (state.hireMode === 'trial' ? 'Mes gratis ($0,00 USD) con validación por foto' : 'Pago Móvil inmediato'),
          'Tipo: ' + String(fd.get('personType') || ''),
          'Cédula/RIF: ' + docId,
          'Domicilio fiscal: ' + String(fd.get('address') || 'No indicado'),
          'Renovación aceptada: $' + plan.monthly_price + '/mes (gracia 5 días)',
          'Términos aceptados: ' + DATA.termsMeta.date,
        ];
        if (selfieFile) detailsLines.push('Foto validación: ' + selfieFile.name);
        if (state.hireMode === 'pay') {
          detailsLines.push('Referencia Pago Móvil: ' + payRef);
          detailsLines.push('Equivalente ref.: Bs. ' + ves + ' VES');
          if (receiptFile) detailsLines.push('Comprobante adjunto: ' + receiptFile.name);
        }

        try {
          const res = await saveOrderAndLead({
            leadPayload: {
              source: state.hireMode === 'trial' ? 'entorno-trial' : 'entorno-pago-movil',
              name, email, phone, company: brand,
              sector: String(fd.get('personType') || ''),
              location: String(fd.get('address') || '').trim(),
              plan_name: plan.name,
              addons: state.hireMode === 'pay' ? 'Pago Móvil Ref: ' + payRef : 'Prueba 30 días ($0)',
              is_express: state.hireMode === 'pay',
              estimated_total: state.hireMode === 'pay' ? Number(plan.monthly_price) : 0,
              timeline: state.hireMode === 'pay' ? 'Prioridad mismo día' : 'Validación hasta 24 h hábiles',
              details: detailsLines.join(' | '),
              status: 'Nueva',
            },
            orderPayload: {
              user_id: state.sessionUser ? state.sessionUser.id : null,
              client_email: email,
              client_name: name,
              phone,
              company: brand,
              doc_id: docId,
              service_name: plan.name,
              plan_key: plan.id,
              billing_mode: state.hireMode,
              amount_usd: Number(plan.monthly_price) || 0,
              payment_ref: payRef,
              details: detailsLines.join(' | '),
              status: 'En revisión',
              site_slug: slugify(brand),
            },
          });

          const waText =
            'Hola Appex, envié mi solicitud (' + res.ref + ') para ' + plan.name +
            '. Marca: ' + brand +
            '. Modalidad: ' + (state.hireMode === 'trial' ? 'Mes gratis (foto de validación)' : 'Pago Móvil Ref: ' + payRef);

          openModal({
            title: 'Solicitud registrada',
            desc: 'Referencia ' + res.ref,
            size: 'sm',
            bodyHtml: `<div class="alert alert-ok">Recibimos tu solicitud en tiempo real. Cuando comience el desarrollo y cuando concluya te enviaremos una notificación a tu cuenta.</div>`,
            footHtml: `
              <a class="btn btn-outline btn-sm" href="${esc(waUrl(waText))}" target="_blank" rel="noopener noreferrer">Enviar soporte por WhatsApp</a>
              <button type="button" class="btn btn-primary btn-sm" id="hireDoneOk">Entendido</button>`,
          });
          document.getElementById('hireDoneOk').onclick = closeModal;
        } catch (err) {
          errBox.innerHTML = `<div class="alert alert-error">${esc(err.message)}</div>`;
          btn.disabled = false;
          btn.textContent = state.hireMode === 'trial' ? 'Enviar solicitud de mes gratis' : 'Confirmar pago y activar';
        }
      };
    };

    draw();
  }

  function openQuoteServiceModal(serviceId) {
    const svc = DATA.projectServices.find((s) => s.id === serviceId) || DATA.projectServices[0];
    const uEmail = state.sessionUser ? state.sessionUser.email || '' : '';
    openModal({
      title: 'Cotizar: ' + svc.title,
      desc: svc.rangeLabel + ' · ' + svc.slots,
      size: 'sm',
      bodyHtml: `
        <form id="svcQuoteForm" style="display:flex;flex-direction:column;gap:12px;">
          <div class="field"><label for="sqName">Nombre *</label><input id="sqName" name="name" class="input" required /></div>
          <div class="field"><label for="sqEmail">Correo *</label><input id="sqEmail" name="email" type="email" class="input" required value="${esc(uEmail)}" /></div>
          <div class="field"><label for="sqPhone">Teléfono (+58) *</label><input id="sqPhone" name="phone" class="input" required placeholder="+58 412-000-0000" /></div>
          <div class="field"><label for="sqBrand">Marca o negocio *</label><input id="sqBrand" name="brand" class="input" required /></div>
          <div class="field"><label for="sqDetails">Resumen del proyecto *</label><textarea id="sqDetails" name="details" class="textarea" required placeholder="¿Qué necesitas construir o modernizar?"></textarea></div>
          <div id="sqErr"></div>
          <button type="submit" class="btn btn-primary btn-full">Solicitar primer vistazo gratuito</button>
        </form>`,
    });
    document.getElementById('svcQuoteForm').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const name = String(fd.get('name') || '').trim();
      const email = String(fd.get('email') || '').trim();
      const phone = String(fd.get('phone') || '').trim();
      const brand = String(fd.get('brand') || '').trim();
      const details = String(fd.get('details') || '').trim();
      try {
        const res = await saveOrderAndLead({
          leadPayload: {
            source: 'servicio-proyecto', name, email, phone, company: brand,
            sector: svc.title, location: '', plan_name: svc.title,
            addons: svc.rangeLabel, is_express: svc.id === 'tienda-expres',
            estimated_total: svc.basePrice, timeline: svc.timeline, details, status: 'Nueva',
          },
          orderPayload: {
            user_id: state.sessionUser ? state.sessionUser.id : null,
            client_email: email, client_name: name, phone, company: brand,
            service_name: svc.title, plan_key: svc.id, billing_mode: 'project',
            amount_usd: svc.basePrice, details, status: 'En revisión',
            site_slug: slugify(brand),
          },
        });
        openModal({
          title: 'Cotización recibida',
          desc: 'Referencia ' + res.ref,
          size: 'sm',
          bodyHtml: `<div class="alert alert-ok">Revisaremos tu proyecto de <strong>${esc(svc.title)}</strong> y te notificaremos cuando inicie el desarrollo.</div>`,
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
    initMotionEngine();
  }

  let revealObserver = null;
  let scrollTicking = false;

  function updateScrollEffects() {
    scrollTicking = false;
    const header = document.getElementById('siteHeader');
    const y = window.scrollY || window.pageYOffset || 0;
    if (header) header.classList.toggle('scrolled', y > 24);

    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const vh = window.innerHeight || 800;
    document.querySelectorAll('.bg-band').forEach((band) => {
      const img = band.querySelector('.bg-band-img');
      if (!img) return;
      const rect = band.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > vh + 120) return;
      const progress = (rect.top + rect.height / 2 - vh / 2) / vh;
      const shift = Math.max(-28, Math.min(28, progress * -26));
      img.style.setProperty('--parallax-y', shift.toFixed(1) + 'px');
    });
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!scrollTicking) {
        scrollTicking = true;
        if (window.requestAnimationFrame) {
          window.requestAnimationFrame(updateScrollEffects);
        } else {
          updateScrollEffects();
        }
      }
    },
    { passive: true },
  );

  function initMotionEngine() {
    const items = Array.from(document.querySelectorAll('.reveal'));
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof IntersectionObserver === 'undefined') {
      items.forEach((el) => el.classList.add('is-visible'));
    } else {
      if (revealObserver) revealObserver.disconnect();
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -32px 0px' },
      );
      items.forEach((el) => revealObserver.observe(el));
    }
    updateScrollEffects();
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
    function bindFaqToggles() {
      document.querySelectorAll('[data-faq-toggle]').forEach((b) => {
        b.onclick = () => {
          const idx = Number(b.getAttribute('data-faq-toggle'));
          state.faqOpenIdx = state.faqOpenIdx === idx ? -1 : idx;
          const mount = document.getElementById('faqMount');
          if (mount && mount.parentElement) {
            mount.outerHTML = renderFaqSection();
            bindFaqToggles();
          } else {
            render();
          }
        };
      });
    }
    bindFaqToggles();

    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
      contactForm.onsubmit = async (e) => {
        e.preventDefault();
        const fd = new FormData(contactForm);
        const errBox = document.getElementById('contactErr');
        errBox.innerHTML = '';
        const name = String(fd.get('name') || '').trim();
        const email = String(fd.get('email') || '').trim();
        const phone = String(fd.get('phone') || '').trim();
        const topic = String(fd.get('topic') || '');
        const details = String(fd.get('details') || '').trim();
        try {
          const res = await saveOrderAndLead({
            leadPayload: {
              source: 'contacto-appex', name, email, phone, company: '',
              sector: topic, location: '', plan_name: topic, addons: '',
              is_express: false, estimated_total: 0, timeline: '< 24 h hábiles',
              details, status: 'Nueva',
            },
            orderPayload: {
              user_id: state.sessionUser ? state.sessionUser.id : null,
              client_email: email, client_name: name, phone, company: '',
              service_name: topic, plan_key: slugify(topic), billing_mode: 'contact',
              amount_usd: 0, details, status: 'En revisión', site_slug: slugify(name),
            },
          });
          contactForm.reset();
          openModal({
            title: 'Mensaje enviado',
            desc: 'Referencia ' + res.ref,
            size: 'sm',
            bodyHtml: `<div class="alert alert-ok">Recibimos tu solicitud en tiempo real. Te responderemos en menos de 24 h hábiles.</div>`,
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

  (async function boot() {
    const isSuspended = await checkSiteSuspensionParam();
    if (isSuspended) return;
    render();
    void trackRealVisit();
    void syncSupabase();
  })();
})();
