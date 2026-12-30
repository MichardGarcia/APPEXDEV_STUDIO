/* Appex — Panel Administrativo (100% datos reales de Supabase, Tema Claro/Oscuro, Ciclo 30+5 días, Visitas reales y Carrusel editable) */
(function () {
  const root = document.getElementById('adminRoot');
  const sb = window.createSupabaseClient ? window.createSupabaseClient() : null;
  const bucket = (window.APPEX_CONFIG && window.APPEX_CONFIG.storageBucket) || 'portfolio-images';
  const THEME_KEY = 'appex_admin_theme_v1';

  const state = {
    user: null,
    theme: loadTheme(),
    tab: 'resumen',
    notice: '',
    error: '',
    v2Missing: false,
    orders: [],
    accounts: [],
    visits: [],
    plans: [],
    leads: [],
    portfolio: [],
  };

  function loadTheme() {
    try {
      return window.localStorage && window.localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  }

  function applyTheme() {
    if (!document.body) return;
    document.body.classList.add('admin-page');
    document.body.classList.toggle('theme-dark', state.theme === 'dark');
    try {
      if (window.localStorage) window.localStorage.setItem(THEME_KEY, state.theme);
    } catch {}
  }

  function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
    render();
  }

  function esc(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function money(n) {
    return '$' + (Number(n) || 0).toLocaleString('en-US');
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('es-VE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  function daysLeft(iso) {
    if (!iso) return null;
    return Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
  }

  function slugify(str) {
    return (
      String(str || 'item')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 44) || 'item'
    );
  }

  function statusCls(status, disabled) {
    if (disabled) return 'status-err';
    if (['Concluido', 'Reactivada', 'Contactada', 'Convertida'].includes(status)) return 'status-ok';
    if (['En proceso de desarrollo', 'En revisión', 'Nueva'].includes(status)) return 'status-info';
    if (['Suspendida', 'En pausa'].includes(status)) return 'status-warn';
    return 'status-muted';
  }

  // Modal helpers
  const mOverlay = document.getElementById('adminModalOverlay');
  const mBox = document.getElementById('adminModalBox');
  const mTitle = document.getElementById('adminModalTitle');
  const mDesc = document.getElementById('adminModalDesc');
  const mBody = document.getElementById('adminModalBody');
  const mFoot = document.getElementById('adminModalFoot');

  function openModal({ title, desc = '', bodyHtml = '', footHtml = '', size = '' }) {
    mBox.className = 'modal-box' + (size ? ' ' + size : '');
    mTitle.textContent = title;
    mDesc.textContent = desc;
    mDesc.style.display = desc ? 'block' : 'none';
    mBody.innerHTML = bodyHtml;
    if (footHtml) {
      mFoot.innerHTML = footHtml;
      mFoot.classList.remove('hidden');
    } else {
      mFoot.innerHTML = '';
      mFoot.classList.add('hidden');
    }
    mOverlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    mOverlay.classList.remove('open');
    document.body.style.overflow = '';
  }

  document.getElementById('adminModalClose').onclick = closeModal;
  mOverlay.addEventListener('click', (e) => {
    if (e.target === mOverlay) closeModal();
  });

  function toast(msg) {
    state.notice = msg;
    render();
    setTimeout(() => {
      state.notice = '';
      render();
    }, 3400);
  }

  async function loadAll() {
    if (!sb || !state.user) return;
    state.error = '';
    state.v2Missing = false;

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

    const [leadsR, planR, portR, ordR, accR, visR] = await Promise.all([
      sb.from('leads').select('*').order('created_at', { ascending: false }),
      sb.from('agency_plans').select('*').order('sort_order', { ascending: true }),
      sb.from('portfolio_items').select('*').order('sort_order', { ascending: true }),
      sb.from('client_orders').select('*').order('created_at', { ascending: false }),
      sb.from('client_accounts').select('*').order('created_at', { ascending: false }),
      sb.from('page_visits').select('*').gte('visited_at', monthStart).order('visited_at', { ascending: false }),
    ]);

    if (leadsR.error) state.error = leadsR.error.message;
    state.leads = leadsR.data || [];
    state.plans = planR.data || [];
    state.portfolio = portR.data || [];

    if (ordR.error || accR.error || visR.error) {
      state.v2Missing = true;
      state.orders = [];
      state.accounts = [];
      state.visits = [];
    } else {
      state.orders = ordR.data || [];
      state.accounts = accR.data || [];
      state.visits = visR.data || [];
    }
    render();
  }

  async function uploadToStorage(file) {
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const filePath = `proyectos/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await sb.storage.from(bucket).upload(filePath, file, { cacheControl: '3600', upsert: false });
    if (error) throw new Error('Error subiendo imagen: ' + error.message);
    const { data } = sb.storage.from(bucket).getPublicUrl(filePath);
    return data.publicUrl;
  }

  async function sendNotification({ user_id = null, client_email, order_id = null, title, message, kind = 'info' }) {
    const { error } = await sb.from('client_notifications').insert([{
      user_id,
      client_email,
      order_id,
      title,
      message,
      kind,
      is_read: false,
    }]);
    if (error) throw new Error(error.message);
  }

  function renderLogin() {
    root.innerHTML = `
      <div class="bg-band" style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:32px 20px;">
        <img class="bg-band-img" src="assets/images/hero-studio.jpg" alt="" aria-hidden="true" />
        <div class="bg-band-scrim scrim-blue-deep"></div>
        <div style="position:relative;z-index:2;width:min(100%,440px);">
          <div class="card" style="padding:36px;">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:18px;">
              <strong style="font-size:1.25rem;color:var(--adm-text-strong);">Appex Panel</strong>
              <button type="button" class="btn btn-outline btn-sm" id="loginThemeBtn">${state.theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}</button>
            </div>
            <p class="kicker">Acceso privado</p>
            <h1 style="font-size:1.55rem;margin-bottom:8px;">Iniciar sesión</h1>
            <p class="muted-text" style="font-size:0.88rem;margin-bottom:20px;">
              Entra con tu correo y contraseña de administrador de Supabase para ver visitas reales, clientes, notificaciones y editar el carrusel.
            </p>
            <form id="adminLoginForm" style="display:flex;flex-direction:column;gap:14px;">
              <div class="field">
                <label for="admEmail">Correo electrónico</label>
                <input id="admEmail" name="email" type="email" class="input" required placeholder="garciamichard7@gmail.com" />
              </div>
              <div class="field">
                <label for="admPass">Contraseña</label>
                <input id="admPass" name="password" type="password" class="input" required placeholder="••••••••" />
              </div>
              <div id="loginErr"></div>
              <button type="submit" class="btn btn-primary btn-full" id="loginSubmitBtn">Entrar al panel</button>
              <a class="btn btn-outline btn-full btn-sm" href="index.html">← Volver a la web</a>
            </form>
          </div>
        </div>
      </div>`;

    document.getElementById('loginThemeBtn').onclick = toggleTheme;
    document.getElementById('adminLoginForm').onsubmit = async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('loginErr');
      errBox.innerHTML = '';
      if (!sb) {
        errBox.innerHTML = '<div class="alert alert-error">Falta configurar js/config.js.</div>';
        return;
      }
      const fd = new FormData(e.target);
      const btn = document.getElementById('loginSubmitBtn');
      btn.disabled = true;
      const { data, error } = await sb.auth.signInWithPassword({
        email: String(fd.get('email') || '').trim(),
        password: String(fd.get('password') || ''),
      });
      if (error) {
        errBox.innerHTML = `<div class="alert alert-error">${esc(error.message)}</div>`;
        btn.disabled = false;
        return;
      }
      state.user = data.user;
      await loadAll();
    };
  }

  function renderVisitsChart() {
    const total = state.visits.length;
    if (!total) {
      return `<p class="muted-text" style="font-size:0.88rem;padding:20px 0;">Aún no hay visitas registradas este mes en Supabase. En cuanto alguien entre a index.html aparecerán aquí en tiempo real.</p>`;
    }
    const buckets = [0, 0, 0, 0, 0];
    state.visits.forEach((v) => {
      const day = new Date(v.visited_at).getDate();
      const idx = Math.min(4, Math.floor((day - 1) / 7));
      buckets[idx] += 1;
    });
    const maxVal = Math.max(1, ...buckets);
    const labels = ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4', 'Sem 5'];
    return `
      <div class="bar-chart">
        ${buckets
          .map(
            (val, i) => `
          <div class="bar-col">
            <span class="tabular muted-text" style="font-size:0.76rem;">${val}</span>
            <div class="bar-track">
              <div class="bar-fill" style="height:${Math.round((val / maxVal) * 100)}%;"></div>
            </div>
            <span class="muted-text" style="font-size:0.74rem;">${labels[i]}</span>
          </div>`,
          )
          .join('')}
      </div>`;
  }

  function viewResumen() {
    const uniqueVisitors = new Set(state.visits.map((v) => v.visitor_id)).size;
    const disabledCount = state.orders.filter((o) => o.site_disabled).length;
    const inDevCount = state.orders.filter((o) => o.status === 'En proceso de desarrollo').length;

    return `
      <div class="kpi-grid">
        <div class="kpi-card">
          <span>Visitas reales del mes</span>
          <strong class="tabular">${state.visits.length}</strong>
          <small class="muted-text">${uniqueVisitors} visitantes únicos</small>
        </div>
        <div class="kpi-card">
          <span>Clientes registrados</span>
          <strong class="tabular">${state.accounts.length}</strong>
          <small class="muted-text">Cuentas reales en Supabase</small>
        </div>
        <div class="kpi-card">
          <span>En desarrollo</span>
          <strong class="tabular">${inDevCount}</strong>
          <small class="muted-text">${state.orders.length} solicitudes totales</small>
        </div>
        <div class="kpi-card">
          <span>Webs deshabilitadas</span>
          <strong class="tabular ${disabledCount > 0 ? 'status-warn' : ''}">${disabledCount}</strong>
          <small class="muted-text">Control por pago vencido</small>
        </div>
      </div>

      <div class="grid-2" style="align-items:start;">
        <div class="card">
          <h2 style="font-size:1.1rem;margin-bottom:4px;">Tráfico real del mes actual</h2>
          <p class="muted-text" style="font-size:0.83rem;">Registrado directamente desde las visitas reales de tu web (0% datos ficticios).</p>
          ${renderVisitsChart()}
        </div>

        <div class="card">
          <h2 style="font-size:1.1rem;margin-bottom:12px;">Solicitudes recientes</h2>
          ${state.orders.length
            ? state.orders.slice(0, 5).map((o) => `
              <div style="display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--adm-border);">
                <div style="min-width:0;">
                  <strong class="strong-text" style="font-size:0.9rem;display:block;">${esc(o.client_name)} · ${esc(o.service_name)}</strong>
                  <small class="muted-text">${esc(o.client_email)} · ${esc(fmtDate(o.created_at))}</small>
                </div>
                <span class="${statusCls(o.status, o.site_disabled)}" style="font-size:0.78rem;white-space:nowrap;">
                  ${o.site_disabled ? 'Web suspendida' : esc(o.status)}
                </span>
              </div>`).join('')
            : `<p class="muted-text" style="font-size:0.88rem;">Sin solicitudes registradas todavía.</p>`}
        </div>
      </div>`;
  }

  function viewOrders() {
    if (!state.orders.length) {
      return `<div class="card"><p class="muted-text">Cuando un visitante solicite un Entorno Digital o servicio en la web, aparecerá aquí para que inicies desarrollo, marques concluido (arrancando los 30 días), envíes notificaciones o deshabilites la web.</p></div>`;
    }
    return `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Cliente / Servicio</th>
              <th>Estado</th>
              <th>Entrega / Ciclo 30+5</th>
              <th>Web del cliente</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            ${state.orders.map((o) => {
              const left = daysLeft(o.due_at);
              const gLeft = daysLeft(o.grace_until);
              let cycle = 'Pendiente de entrega';
              if (o.completed_at) {
                if (left > 0) cycle = 'Entregado ' + fmtDate(o.completed_at) + ' · ' + left + ' d restantes';
                else if (gLeft !== null && gLeft >= 0) cycle = 'Gracia: ' + gLeft + ' d restantes';
                else cycle = 'Vencido (' + fmtDate(o.grace_until) + ')';
              }
              return `
                <tr>
                  <td>
                    <strong class="strong-text">${esc(o.client_name)}</strong>
                    <div class="muted-text" style="font-size:0.78rem;">${esc(o.client_email)} · ${esc(o.service_name)}</div>
                    ${o.payment_ref ? `<div class="tabular muted-text" style="font-size:0.75rem;">Ref. Pago Móvil: ${esc(o.payment_ref)}</div>` : ''}
                  </td>
                  <td>
                    <span class="${statusCls(o.status, o.site_disabled)}">${o.site_disabled ? 'Deshabilitada' : esc(o.status)}</span>
                  </td>
                  <td class="tabular" style="font-size:0.8rem;">${esc(cycle)}</td>
                  <td style="font-size:0.78rem;">
                    ${o.site_slug ? `<div>Slug: <code>${esc(o.site_slug)}</code></div>` : '—'}
                    ${o.site_url ? `<a href="${esc(o.site_url)}" target="_blank" rel="noopener noreferrer" style="color:var(--adm-accent);">Abrir web ↗</a>` : ''}
                  </td>
                  <td>
                    <div style="display:flex;flex-wrap:wrap;gap:6px;">
                      <button type="button" class="btn btn-outline btn-sm" data-ord-dev="${o.id}">En desarrollo</button>
                      <button type="button" class="btn btn-primary btn-sm" data-ord-done="${o.id}">Concluir (30d)</button>
                      <button type="button" class="btn btn-outline btn-sm" data-ord-msg="${o.id}">Notificar</button>
                      <button type="button" class="btn btn-outline btn-sm" data-ord-cfg="${o.id}">Web</button>
                      <button type="button" class="btn ${o.site_disabled ? 'btn-primary' : 'btn-danger'} btn-sm" data-ord-toggle="${o.id}">
                        ${o.site_disabled ? 'Reactivar web' : 'Deshabilitar web'}
                      </button>
                    </div>
                  </td>
                </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>`;
  }

  function viewAccounts() {
    if (!state.accounts.length) {
      return `<div class="card"><p class="muted-text">Aún no hay clientes registrados. Cuando alguien cree una cuenta desde la cabecera de tu web o solicite un servicio con sesión iniciada, aparecerá automáticamente aquí.</p></div>`;
    }
    return `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Correo</th>
              <th>Teléfono</th>
              <th>Marca / Empresa</th>
              <th>Registro</th>
              <th>Acción</th>
            </tr>
          </thead>
          <tbody>
            ${state.accounts.map((a) => `
              <tr>
                <td><strong class="strong-text">${esc(a.full_name || 'Cliente')}</strong></td>
                <td>${esc(a.email)}</td>
                <td class="tabular">${esc(a.phone || '—')}</td>
                <td>${esc(a.company || '—')}</td>
                <td class="tabular">${esc(fmtDate(a.created_at))}</td>
                <td>
                  <button type="button" class="btn btn-outline btn-sm" data-acc-notify="${a.id}">Enviar notificación</button>
                </td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  }

  function viewPlans() {
    return `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:18px;">
        <p class="muted-text" style="font-size:0.9rem;">
          Todo lo que edites aquí actualiza <strong>en tiempo real el carrusel de Entornos Digitales</strong> en la web principal.
        </p>
        <button type="button" class="btn btn-primary btn-sm" id="addPlanBtn">+ Agregar plan al carrusel</button>
      </div>
      <div class="grid-3">
        ${state.plans.map((p) => `
          <article class="card" style="display:flex;flex-direction:column;">
            <div class="meta-line">
              <span style="color:var(--adm-accent);font-weight:600;">${esc(p.slots_label || 'Cupos abiertos')}</span>
            </div>
            <h3 style="margin-top:8px;font-size:1.18rem;">${esc(p.name)}</h3>
            <p class="muted-text" style="font-size:0.84rem;margin-top:6px;">${esc(p.tagline)}</p>
            <div class="tabular strong-text" style="font-size:1.9rem;font-weight:700;margin-top:14px;">${money(p.monthly_price)}<span class="muted-text" style="font-size:0.85rem;font-weight:400;"> /mes</span></div>
            <p class="muted-text" style="font-size:0.78rem;margin-top:4px;">${esc(p.trial_label || 'Primer mes gratis ($0,00 USD)')}</p>
            <div style="margin-top:auto;padding-top:16px;display:flex;gap:8px;">
              <button type="button" class="btn btn-outline btn-sm" style="flex:1;" data-edit-plan="${p.id}">Editar</button>
              <button type="button" class="btn btn-danger btn-sm" data-del-plan="${p.id}">Borrar</button>
            </div>
          </article>`).join('')}
      </div>`;
  }

  function viewLeads() {
    if (!state.leads.length) return `<div class="card"><p class="muted-text">No hay leads registrados.</p></div>`;
    return `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr><th>Contacto</th><th>Origen</th><th>Plan / Servicio</th><th>Total ref.</th><th>Estado</th><th>Acción</th></tr>
          </thead>
          <tbody>
            ${state.leads.map((l) => `
              <tr>
                <td>
                  <strong class="strong-text">${esc(l.name)}</strong>
                  <div class="muted-text" style="font-size:0.78rem;">${esc(l.email)} · ${esc(l.phone || '—')}</div>
                </td>
                <td>${esc(l.source)}</td>
                <td>${esc(l.plan_name)}</td>
                <td class="tabular">${l.estimated_total ? money(l.estimated_total) : '—'}</td>
                <td><span class="${statusCls(l.status)}">${esc(l.status)}</span></td>
                <td>
                  <div style="display:flex;gap:6px;">
                    <button type="button" class="btn btn-outline btn-sm" data-lead-view="${l.id}">Ver</button>
                    <button type="button" class="btn btn-danger btn-sm" data-lead-del="${l.id}">Borrar</button>
                  </div>
                </td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  }

  function viewPortfolio() {
    return `
      <div style="display:flex;justify-content:flex-end;margin-bottom:16px;">
        <button type="button" class="btn btn-primary btn-sm" id="addPortBtn">+ Agregar proyecto</button>
      </div>
      <div class="grid-3">
        ${state.portfolio.map((p) => `
          <article class="card" style="display:flex;flex-direction:column;">
            ${p.image_url ? `<img src="${esc(p.image_url)}" alt="${esc(p.title)}" style="width:100%;height:140px;object-fit:cover;border-radius:10px;margin-bottom:12px;" />` : ''}
            <small class="muted-text">${esc(p.category)} · ${esc(p.year)}</small>
            <h3 style="margin-top:4px;font-size:1.06rem;">${esc(p.title)}</h3>
            <p class="muted-text" style="font-size:0.84rem;margin-top:6px;flex:1;">${esc(p.summary)}</p>
            <div style="display:flex;gap:8px;margin-top:14px;">
              <button type="button" class="btn btn-outline btn-sm" style="flex:1;" data-edit-port="${p.id}">Editar</button>
              <button type="button" class="btn btn-danger btn-sm" data-del-port="${p.id}">Borrar</button>
            </div>
          </article>`).join('')}
      </div>`;
  }

  function render() {
    applyTheme();
    if (!state.user) { renderLogin(); return; }

    const titles = {
      resumen: 'Resumen en tiempo real',
      orders: 'Solicitudes y Ciclo 30+5',
      accounts: 'Clientes registrados',
      plans: 'Carrusel y Planes',
      leads: 'Leads y Contactos',
      portfolio: 'Portafolio y Fotos',
    };

    let body = '';
    if (state.tab === 'orders') body = viewOrders();
    else if (state.tab === 'accounts') body = viewAccounts();
    else if (state.tab === 'plans') body = viewPlans();
    else if (state.tab === 'leads') body = viewLeads();
    else if (state.tab === 'portfolio') body = viewPortfolio();
    else body = viewResumen();

    root.innerHTML = `
      <div class="admin-shell">
        <aside class="admin-side">
          <div class="brand"><span>Appex Admin</span></div>
          <button type="button" class="admin-nav-btn ${state.tab === 'resumen' ? 'active' : ''}" data-tab="resumen">Resumen y visitas</button>
          <button type="button" class="admin-nav-btn ${state.tab === 'orders' ? 'active' : ''}" data-tab="orders">Solicitudes (${state.orders.length})</button>
          <button type="button" class="admin-nav-btn ${state.tab === 'accounts' ? 'active' : ''}" data-tab="accounts">Clientes (${state.accounts.length})</button>
          <button type="button" class="admin-nav-btn ${state.tab === 'plans' ? 'active' : ''}" data-tab="plans">Carrusel y Planes</button>
          <button type="button" class="admin-nav-btn ${state.tab === 'leads' ? 'active' : ''}" data-tab="leads">Leads (${state.leads.length})</button>
          <button type="button" class="admin-nav-btn ${state.tab === 'portfolio' ? 'active' : ''}" data-tab="portfolio">Portafolio</button>
          <div style="margin-top:auto;padding-top:18px;display:flex;flex-direction:column;gap:8px;">
            <a class="admin-nav-btn" href="index.html">← Ver sitio web</a>
            <button type="button" class="admin-nav-btn" id="adminLogoutBtn">Cerrar sesión</button>
          </div>
        </aside>

        <main class="admin-main">
          <div class="admin-top">
            <div>
              <h1>${esc(titles[state.tab])}</h1>
              <p class="muted-text" style="font-size:0.86rem;">Conectado como ${esc(state.user.email || '')}</p>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              <button type="button" class="btn btn-outline btn-sm" id="toggleThemeBtn">
                ${state.theme === 'dark' ? 'Tema claro' : 'Tema oscuro'}
              </button>
              <button type="button" class="btn btn-outline btn-sm" id="refreshBtn">Actualizar</button>
            </div>
          </div>

          ${state.v2Missing ? `<div class="alert alert-warn" style="margin-bottom:16px;">Ejecuta <strong>supabase/schema_v2.sql</strong> en tu SQL Editor de Supabase para habilitar clientes registrados, notificaciones, ciclo de 30+5 días, bloqueo web y visitas reales del mes.</div>` : ''}
          ${state.error ? `<div class="alert alert-error" style="margin-bottom:16px;">${esc(state.error)}</div>` : ''}
          ${state.notice ? `<div class="alert alert-ok" style="margin-bottom:16px;">${esc(state.notice)}</div>` : ''}

          ${body}
        </main>
      </div>`;

    bindEvents();
  }

  function openPlanModal(plan = null) {
    openModal({
      title: plan ? 'Editar plan del carrusel' : 'Nuevo plan del carrusel',
      size: 'lg',
      bodyHtml: `
        <form id="planForm" class="form-grid">
          <div class="field">
            <label for="pfName">Nombre del plan *</label>
            <input id="pfName" name="name" class="input" required value="${esc(plan ? plan.name : '')}" placeholder="Entorno Básico" />
          </div>
          <div class="field">
            <label for="pfPrice">Precio mensual USD *</label>
            <input id="pfPrice" name="monthly_price" type="number" min="0" class="input tabular" required value="${esc(plan ? plan.monthly_price : 5)}" />
          </div>
          <div class="field full">
            <label for="pfTagline">Descripción corta *</label>
            <input id="pfTagline" name="tagline" class="input" required value="${esc(plan ? plan.tagline : '')}" />
          </div>
          <div class="field">
            <label for="pfSlots">Etiqueta de cupos</label>
            <input id="pfSlots" name="slots_label" class="input" value="${esc(plan ? plan.slots_label || '' : '15/15 cupos · Mensual')}" />
          </div>
          <div class="field">
            <label for="pfTrial">Texto de prueba / mes gratis</label>
            <input id="pfTrial" name="trial_label" class="input" value="${esc(plan ? plan.trial_label || '' : 'Primer mes gratis ($0,00 USD)')}" />
          </div>
          <div class="field">
            <label for="pfStorage">Cuota de almacenamiento</label>
            <input id="pfStorage" name="storage_quota" class="input" value="${esc(plan ? plan.storage_quota || '' : '5 GB')}" />
          </div>
          <div class="field">
            <label for="pfSubs">Sub-administradores</label>
            <input id="pfSubs" name="subadmins" type="number" min="1" class="input tabular" value="${esc(plan ? plan.subadmins || 3 : 3)}" />
          </div>
          <div class="field full">
            <label for="pfFeatures">Beneficios (uno por línea) *</label>
            <textarea id="pfFeatures" name="features" class="textarea" rows="6" required>${esc(plan ? plan.features || '' : '')}</textarea>
          </div>
          <label class="checkbox-row full">
            <input type="checkbox" name="featured" ${plan && plan.featured ? 'checked' : ''} />
            <span>Marcar como plan destacado en el carrusel</span>
          </label>
          <div class="full" style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="btn btn-outline btn-sm" id="pfCancel">Cancelar</button>
            <button type="submit" class="btn btn-primary btn-sm">Guardar cambios en vivo</button>
          </div>
        </form>`,
    });
    document.getElementById('pfCancel').onclick = closeModal;
    document.getElementById('planForm').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const price = Math.max(0, Number(fd.get('monthly_price')) || 0);
      const payload = {
        name: String(fd.get('name') || '').trim(),
        monthly_price: price,
        project_price: price,
        tagline: String(fd.get('tagline') || '').trim(),
        slots_label: String(fd.get('slots_label') || '').trim(),
        trial_label: String(fd.get('trial_label') || '').trim(),
        storage_quota: String(fd.get('storage_quota') || '').trim(),
        subadmins: Math.max(1, Number(fd.get('subadmins')) || 3),
        features: String(fd.get('features') || '').trim(),
        featured: Boolean(fd.get('featured')),
      };
      const res = plan
        ? await sb.from('agency_plans').update(payload).eq('id', plan.id)
        : await sb.from('agency_plans').insert([{ ...payload, plan_key: 'entorno-' + slugify(payload.name), sort_order: state.plans.length + 1 }]);
      if (res.error) { state.error = res.error.message; render(); return; }
      closeModal();
      await loadAll();
      toast('Carrusel actualizado en vivo.');
    };
  }

  function openNotifyModal({ user_id, client_email, order_id = null, defaultTitle = 'Actualización de tu proyecto', defaultMsg = '' }) {
    openModal({
      title: 'Enviar notificación al cliente',
      desc: client_email,
      size: 'sm',
      bodyHtml: `
        <form id="notifyForm" style="display:flex;flex-direction:column;gap:12px;">
          <div class="field">
            <label for="nfTitle">Título *</label>
            <input id="nfTitle" name="title" class="input" required value="${esc(defaultTitle)}" />
          </div>
          <div class="field">
            <label for="nfMsg">Mensaje *</label>
            <textarea id="nfMsg" name="message" class="textarea" required>${esc(defaultMsg)}</textarea>
          </div>
          <button type="submit" class="btn btn-primary btn-full">Enviar notificación ahora</button>
        </form>`,
    });
    document.getElementById('notifyForm').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        await sendNotification({
          user_id, client_email, order_id,
          title: String(fd.get('title') || '').trim(),
          message: String(fd.get('message') || '').trim(),
        });
        closeModal();
        toast('Notificación enviada al cliente.');
      } catch (err) {
        state.error = err.message;
        render();
      }
    };
  }

  function openSiteConfigModal(order) {
    openModal({
      title: 'Configurar web del cliente',
      desc: order.client_name + ' · ' + order.service_name,
      size: 'sm',
      bodyHtml: `
        <form id="siteCfgForm" style="display:flex;flex-direction:column;gap:12px;">
          <div class="field">
            <label for="scSlug">Identificador / Slug único</label>
            <input id="scSlug" name="site_slug" class="input tabular" value="${esc(order.site_slug || slugify(order.company || order.client_name))}" />
            <small class="muted-text">Para verificar bloqueo en vivo: <code>?site_slug=${esc(order.site_slug || 'mi-negocio')}</code></small>
          </div>
          <div class="field">
            <label for="scUrl">URL pública de la web del cliente</label>
            <input id="scUrl" name="site_url" type="url" class="input" placeholder="https://ejemplo.com" value="${esc(order.site_url || '')}" />
          </div>
          <button type="submit" class="btn btn-primary btn-full">Guardar configuración</button>
        </form>`,
    });
    document.getElementById('siteCfgForm').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const { error } = await sb.from('client_orders').update({
        site_slug: slugify(String(fd.get('site_slug') || '')),
        site_url: String(fd.get('site_url') || '').trim(),
      }).eq('id', order.id);
      if (error) { state.error = error.message; render(); return; }
      closeModal();
      await loadAll();
      toast('Configuración web guardada.');
    };
  }

  function openPortModal(item = null) {
    openModal({
      title: item ? 'Editar proyecto' : 'Nuevo proyecto',
      size: 'sm',
      bodyHtml: `
        <form id="portForm" style="display:flex;flex-direction:column;gap:12px;">
          <div class="field"><label>Título *</label><input name="title" class="input" required value="${esc(item ? item.title : '')}" /></div>
          <div class="field"><label>Categoría</label><input name="category" class="input" value="${esc(item ? item.category : 'Sistemas Digitales')}" /></div>
          <div class="field"><label>Resumen *</label><textarea name="summary" class="textarea" required>${esc(item ? item.summary : '')}</textarea></div>
          <div class="field"><label>URL imagen (o sube archivo abajo)</label><input name="image_url" id="portImgUrl" class="input" value="${esc(item ? item.image_url : '')}" /></div>
          <div class="field"><label>Subir imagen a Supabase Storage</label><input type="file" id="portFile" accept="image/*" /></div>
          <button type="submit" class="btn btn-primary btn-full">Guardar proyecto</button>
        </form>`,
    });
    const fileInp = document.getElementById('portFile');
    fileInp.onchange = async () => {
      const f = fileInp.files && fileInp.files[0];
      if (!f) return;
      try {
        const url = await uploadToStorage(f);
        document.getElementById('portImgUrl').value = url;
        toast('Imagen subida correctamente.');
      } catch (err) {
        state.error = err.message;
        render();
      }
    };
    document.getElementById('portForm').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = {
        title: String(fd.get('title') || '').trim(),
        category: String(fd.get('category') || 'Sistemas Digitales').trim(),
        summary: String(fd.get('summary') || '').trim(),
        image_url: String(fd.get('image_url') || '').trim(),
        year: '2026',
      };
      const res = item
        ? await sb.from('portfolio_items').update(payload).eq('id', item.id)
        : await sb.from('portfolio_items').insert([{ ...payload, slug: slugify(payload.title) + '-' + Date.now().toString(36), sort_order: state.portfolio.length + 1 }]);
      if (res.error) { state.error = res.error.message; render(); return; }
      closeModal();
      await loadAll();
      toast('Portafolio actualizado.');
    };
  }

  function bindEvents() {
    document.querySelectorAll('[data-tab]').forEach((b) => {
      b.onclick = () => { state.tab = b.getAttribute('data-tab'); render(); };
    });
    document.getElementById('toggleThemeBtn').onclick = toggleTheme;
    document.getElementById('refreshBtn').onclick = loadAll;
    document.getElementById('adminLogoutBtn').onclick = async () => {
      await sb.auth.signOut();
      state.user = null;
      render();
    };

    const addPlanBtn = document.getElementById('addPlanBtn');
    if (addPlanBtn) addPlanBtn.onclick = () => openPlanModal(null);
    document.querySelectorAll('[data-edit-plan]').forEach((b) => {
      b.onclick = () => openPlanModal(state.plans.find((p) => p.id === Number(b.getAttribute('data-edit-plan'))));
    });
    document.querySelectorAll('[data-del-plan]').forEach((b) => {
      b.onclick = async () => {
        await sb.from('agency_plans').delete().eq('id', Number(b.getAttribute('data-del-plan')));
        await loadAll();
        toast('Plan eliminado del carrusel.');
      };
    });

    // Order lifecycle controls
    document.querySelectorAll('[data-ord-dev]').forEach((b) => {
      b.onclick = async () => {
        const o = state.orders.find((x) => x.id === Number(b.getAttribute('data-ord-dev')));
        if (!o) return;
        await sb.from('client_orders').update({ status: 'En proceso de desarrollo' }).eq('id', o.id);
        await sendNotification({
          user_id: o.user_id, client_email: o.client_email, order_id: o.id,
          title: 'Tu proyecto está en desarrollo',
          message: 'El equipo de Appex ya inició el desarrollo de "' + o.service_name + '". Te avisaremos cuando esté concluido.',
        });
        await loadAll();
        toast('Marcado en desarrollo y cliente notificado.');
      };
    });

    document.querySelectorAll('[data-ord-done]').forEach((b) => {
      b.onclick = async () => {
        const o = state.orders.find((x) => x.id === Number(b.getAttribute('data-ord-done')));
        if (!o) return;
        const completed = new Date();
        const due = new Date(completed.getTime() + 30 * 86400000);
        const grace = new Date(due.getTime() + 5 * 86400000);
        await sb.from('client_orders').update({
          status: 'Concluido',
          completed_at: completed.toISOString(),
          due_at: due.toISOString(),
          grace_until: grace.toISOString(),
          site_disabled: false,
        }).eq('id', o.id);
        await sendNotification({
          user_id: o.user_id, client_email: o.client_email, order_id: o.id,
          title: 'Proyecto concluido · Inicia conteo de 30 días',
          message: 'Tu servicio "' + o.service_name + '" fue entregado el ' + fmtDate(completed) + '. Tu próximo corte es el ' + fmtDate(due) + ' (+5 días de gracia hasta ' + fmtDate(grace) + ').',
          kind: 'success',
        });
        await loadAll();
        toast('Proyecto concluido: inició el conteo real de 30 días + 5 de gracia.');
      };
    });

    document.querySelectorAll('[data-ord-msg]').forEach((b) => {
      b.onclick = () => {
        const o = state.orders.find((x) => x.id === Number(b.getAttribute('data-ord-msg')));
        if (o) openNotifyModal({ user_id: o.user_id, client_email: o.client_email, order_id: o.id });
      };
    });

    document.querySelectorAll('[data-ord-cfg]').forEach((b) => {
      b.onclick = () => {
        const o = state.orders.find((x) => x.id === Number(b.getAttribute('data-ord-cfg')));
        if (o) openSiteConfigModal(o);
      };
    });

    document.querySelectorAll('[data-ord-toggle]').forEach((b) => {
      b.onclick = async () => {
        const o = state.orders.find((x) => x.id === Number(b.getAttribute('data-ord-toggle')));
        if (!o) return;
        const disableNow = !o.site_disabled;
        await sb.from('client_orders').update({
          site_disabled: disableNow,
          status: disableNow ? 'Suspendida' : 'Concluido',
        }).eq('id', o.id);
        await sendNotification({
          user_id: o.user_id, client_email: o.client_email, order_id: o.id,
          title: disableNow ? 'Web deshabilitada por pago pendiente' : 'Web reactivada',
          message: disableNow
            ? 'Tu web "' + o.service_name + '" fue pausada temporalmente hasta confirmar el pago correspondiente.'
            : 'Confirmamos tu estado al día: tu web "' + o.service_name + '" ya está activa nuevamente.',
          kind: disableNow ? 'warn' : 'success',
        });
        await loadAll();
        toast(disableNow ? 'Web del cliente deshabilitada y aviso enviado.' : 'Web del cliente reactivada.');
      };
    });

    document.querySelectorAll('[data-acc-notify]').forEach((b) => {
      b.onclick = () => {
        const a = state.accounts.find((x) => x.id === Number(b.getAttribute('data-acc-notify')));
        if (a) openNotifyModal({ user_id: a.user_id, client_email: a.email });
      };
    });

    document.querySelectorAll('[data-lead-view]').forEach((b) => {
      b.onclick = () => {
        const l = state.leads.find((x) => x.id === Number(b.getAttribute('data-lead-view')));
        if (!l) return;
        openModal({
          title: l.name,
          desc: l.email + ' · ' + (l.phone || '—'),
          size: 'sm',
          bodyHtml: `<p style="font-size:0.9rem;line-height:1.6;"><strong>Servicio:</strong> ${esc(l.plan_name)}<br/><strong>Detalle:</strong> ${esc(l.details || 'Sin notas')}</p>`,
          footHtml: `<button type="button" class="btn btn-primary btn-sm" id="lvOk">Cerrar</button>`,
        });
        document.getElementById('lvOk').onclick = closeModal;
      };
    });
    document.querySelectorAll('[data-lead-del]').forEach((b) => {
      b.onclick = async () => {
        await sb.from('leads').delete().eq('id', Number(b.getAttribute('data-lead-del')));
        await loadAll();
        toast('Lead eliminado.');
      };
    });

    const addPortBtn = document.getElementById('addPortBtn');
    if (addPortBtn) addPortBtn.onclick = () => openPortModal(null);
    document.querySelectorAll('[data-edit-port]').forEach((b) => {
      b.onclick = () => openPortModal(state.portfolio.find((p) => p.id === Number(b.getAttribute('data-edit-port'))));
    });
    document.querySelectorAll('[data-del-port]').forEach((b) => {
      b.onclick = async () => {
        await sb.from('portfolio_items').delete().eq('id', Number(b.getAttribute('data-del-port')));
        await loadAll();
        toast('Proyecto eliminado.');
      };
    });
  }

  (async function boot() {
    applyTheme();
    if (!sb) { renderLogin(); return; }
    const { data } = await sb.auth.getSession();
    if (data && data.session && data.session.user) {
      state.user = data.session.user;
      await loadAll();
    } else {
      renderLogin();
    }
  })();
})();
