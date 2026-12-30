/* Appex Studio — Panel Privado conectado a Supabase (Auth + DB + Storage) */
(function () {
  const root = document.getElementById('adminRoot');
  const sb = window.createSupabaseClient ? window.createSupabaseClient() : null;
  const bucket = (window.APPEX_CONFIG && window.APPEX_CONFIG.storageBucket) || 'portfolio-images';

  const state = {
    user: null,
    tab: 'resumen',
    notice: '',
    error: '',
    leads: [],
    clients: [],
    projects: [],
    payments: [],
    portfolio: [],
    plans: [],
    addons: [],
  };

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

  function slugify(str) {
    return (
      String(str || 'item')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48) +
      '-' +
      Date.now().toString(36)
    );
  }

  function statusCls(status) {
    if (['Pagado', 'Activo', 'Lanzado', 'Convertida'].includes(status)) return 'status-ok';
    if (['Pendiente', 'En pausa', 'Revisión', 'Contactada'].includes(status)) return 'status-warn';
    if (['Nueva', 'Desarrollo', 'Diseño UI/UX', 'Descubrimiento', 'Prospecto'].includes(status)) return 'status-info';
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
    }, 3200);
  }

  async function loadAll() {
    if (!sb || !state.user) return;
    state.error = '';
    try {
      const [leadsR, cliR, projR, payR, portR, planR, addR] = await Promise.all([
        sb.from('leads').select('*').order('created_at', { ascending: false }),
        sb.from('clients').select('*').order('updated_at', { ascending: false }),
        sb.from('projects').select('*').order('updated_at', { ascending: false }),
        sb.from('payments').select('*').order('created_at', { ascending: false }),
        sb.from('portfolio_items').select('*').order('sort_order', { ascending: true }),
        sb.from('agency_plans').select('*').order('sort_order', { ascending: true }),
        sb.from('agency_addons').select('*').order('sort_order', { ascending: true }),
      ]);
      if (leadsR.error) throw leadsR.error;
      state.leads = leadsR.data || [];
      state.clients = cliR.data || [];
      state.projects = projR.data || [];
      state.payments = payR.data || [];
      state.portfolio = portR.data || [];
      state.plans = planR.data || [];
      state.addons = addR.data || [];
    } catch (err) {
      state.error = err.message || 'No se pudieron leer las tablas de Supabase.';
    }
    render();
  }

  // Upload image directly to Supabase Storage bucket `portfolio-images`
  async function uploadToStorage(file) {
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const filePath = `proyectos/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await sb.storage.from(bucket).upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });
    if (error) throw new Error('Error subiendo imagen a Storage: ' + error.message);
    const { data } = sb.storage.from(bucket).getPublicUrl(filePath);
    return data.publicUrl;
  }

  function renderSetupPending() {
    root.innerHTML = `
      <div class="bg-section" style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:32px 20px;">
        <img class="bg-img" src="assets/images/vision-bg.jpg" alt="" style="opacity:0.35;" />
        <div class="bg-scrim" style="background:linear-gradient(135deg,#0b1a33 0%,#1d4ed8 100%);"></div>
        <div class="container" style="max-width:560px;position:relative;z-index:2;">
          <div class="card-glass" style="padding:36px;">
            <p class="kicker">Conexión Pendiente</p>
            <h1 style="font-size:1.75rem;">Panel listo para conectar Supabase</h1>
            <p style="margin-top:12px;color:#334155;font-size:0.94rem;line-height:1.65;">
              En cuanto configures <strong>supabaseUrl</strong> y <strong>supabaseAnonKey</strong> en
              <code class="tabular" style="color:#1d4ed8;">js/config.js</code> y ejecutes
              <code class="tabular" style="color:#1d4ed8;">supabase/schema.sql</code> en tu proyecto,
              podrás iniciar sesión aquí para subir imágenes de proyectos, cambiar precios y gestionar clientes.
            </p>
            <div style="margin-top:24px;display:flex;flex-wrap:wrap;gap:12px;">
              <a class="btn btn-primary" href="index.html">← Volver al sitio web</a>
            </div>
          </div>
        </div>
      </div>`;
  }

  function renderLogin() {
    root.innerHTML = `
      <div class="bg-section" style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:32px 20px;">
        <img class="bg-img" src="assets/images/vision-bg.jpg" alt="" style="opacity:0.35;" />
        <div class="bg-scrim" style="background:linear-gradient(135deg,#0b1a33 0%,#1d4ed8 100%);"></div>
        <div class="container" style="max-width:440px;position:relative;z-index:2;">
          <form class="card-glass" id="loginForm" style="padding:34px;">
            <p class="kicker">Appex Studio</p>
            <h1 style="font-size:1.65rem;">Iniciar sesión en el panel</h1>
            <p style="font-size:0.86rem;color:#64748b;margin-top:8px;">
              Usa tu usuario administrador creado en Supabase Authentication.
            </p>
            <div id="loginErr" style="margin-top:14px;"></div>
            <div class="field" style="margin-top:16px;">
              <label>Correo electrónico</label>
              <input class="input" type="email" required name="email" placeholder="tu@correo.com" />
            </div>
            <div class="field">
              <label>Contraseña</label>
              <input class="input" type="password" required name="password" placeholder="••••••••" />
            </div>
            <button type="submit" class="btn btn-primary btn-full" style="margin-top:6px;">Entrar al panel →</button>
            <a class="text-link" href="index.html" style="display:block;text-align:center;margin-top:18px;">← Volver al sitio público</a>
          </form>
        </div>
      </div>`;

    document.getElementById('loginForm').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const errBox = document.getElementById('loginErr');
      errBox.innerHTML = '';
      const { data, error } = await sb.auth.signInWithPassword({
        email: String(fd.get('email') || '').trim(),
        password: String(fd.get('password') || ''),
      });
      if (error) {
        errBox.innerHTML = `<div class="alert alert-error">${esc(error.message)}</div>`;
        return;
      }
      state.user = data.user;
      await loadAll();
    };
  }

  function renderSummary() {
    const cobrado = state.payments
      .filter((p) => p.status === 'Pagado')
      .reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const pendiente = state.payments
      .filter((p) => p.status !== 'Pagado')
      .reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const activos = state.projects.filter((p) => p.status !== 'Lanzado').length;
    const nuevas = state.leads.filter((l) => l.status === 'Nueva').length;

    const maxBar = Math.max(cobrado, pendiente, 100);
    const paidH = Math.round((cobrado / maxBar) * 100);
    const pendH = Math.round((pendiente / maxBar) * 100);

    return `
      <div class="grid-4">
        <div class="card"><small style="color:#64748b;">Ingresos cobrados</small><div class="kpi-val status-ok">${money(cobrado)}</div></div>
        <div class="card"><small style="color:#64748b;">Saldo pendiente</small><div class="kpi-val status-warn">${money(pendiente)}</div></div>
        <div class="card"><small style="color:#64748b;">Proyectos activos</small><div class="kpi-val status-info">${activos}</div></div>
        <div class="card"><small style="color:#64748b;">Nuevas cotizaciones</small><div class="kpi-val" style="color:#0f172a;">${nuevas}</div></div>
      </div>
      <div class="grid-12" style="margin-top:24px;">
        <div class="card col-7">
          <h2 style="font-size:1.05rem;">Balance financiero actual</h2>
          <p style="font-size:0.8rem;color:#64748b;margin-top:4px;">Cobrado vs Pendiente en USD</p>
          <div class="bar-chart" style="margin-top:16px;">
            <div class="bar-group">
              <div class="bar-pair"><div class="bar-col paid" style="height:${paidH}%;"></div></div>
              <span class="bar-lbl">Cobrado (${money(cobrado)})</span>
            </div>
            <div class="bar-group">
              <div class="bar-pair"><div class="bar-col pending" style="height:${pendH}%;"></div></div>
              <span class="bar-lbl">Pendiente (${money(pendiente)})</span>
            </div>
          </div>
        </div>
        <div class="card col-5">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
            <h2 style="font-size:1.05rem;">Últimas cotizaciones</h2>
            <button type="button" class="text-link" data-tab="leads">Ver todas →</button>
          </div>
          ${
            state.leads.length
              ? state.leads
                  .slice(0, 5)
                  .map(
                    (l) => `
                  <div style="display:flex;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid #e2e8f0;">
                    <div><strong style="font-size:0.9rem;color:#0f172a;">${esc(l.name)}</strong><div style="font-size:0.76rem;color:#64748b;">${esc(l.plan_name)} · <span class="${statusCls(l.status)}">${esc(l.status)}</span></div></div>
                    <span class="tabular" style="color:#1d4ed8;font-weight:700;">${l.estimated_total > 0 ? money(l.estimated_total) : '—'}</span>
                  </div>`,
                  )
                  .join('')
              : '<p style="padding:24px 0;text-align:center;color:#64748b;">Sin solicitudes aún.</p>'
          }
        </div>
      </div>`;
  }

  function renderPortfolioTab() {
    return `
      <div class="grid-3">
        ${state.portfolio
          .map(
            (p) => `
          <div class="card" style="padding:0;overflow:hidden;display:flex;flex-direction:column;">
            <div class="img-preview-box" style="border:none;border-radius:0;">
              ${p.image_url ? `<img src="${esc(p.image_url)}" alt="${esc(p.title)}" />` : '<span>Sin imagen</span>'}
            </div>
            <div style="padding:18px;display:flex;flex-direction:column;flex:1;">
              <small style="color:#64748b;">${esc(p.category)} · ${esc(p.year)}</small>
              <h3 style="font-size:1.05rem;margin-top:6px;">${esc(p.title)}</h3>
              <p style="font-size:0.8rem;color:#64748b;margin-top:8px;flex:1;">${esc(p.summary)}</p>
              <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px;padding-top:12px;border-top:1px solid var(--border);">
                <button type="button" class="btn btn-ghost btn-sm" data-edit-port="${p.id}">Editar / Imagen</button>
                <button type="button" class="icon-btn danger" data-del-port="${p.id}">✕</button>
              </div>
            </div>
          </div>`,
          )
          .join('')}
      </div>`;
  }

  function renderPlansTab() {
    return `
      <div class="grid-3">
        ${state.plans
          .map(
            (p) => `
          <div class="card ${p.featured ? 'card-featured' : ''}">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;">
              <h3 style="font-size:1.2rem;">${esc(p.name)}</h3>
              <div style="display:flex;gap:6px;">
                <button type="button" class="btn btn-ghost btn-sm" data-edit-plan="${p.id}">Editar</button>
                <button type="button" class="icon-btn danger" data-del-plan="${p.id}">✕</button>
              </div>
            </div>
            <p style="font-size:0.82rem;color:#64748b;margin-top:8px;">${esc(p.tagline)}</p>
            <div class="grid-2" style="gap:10px;margin-top:16px;background:#070c17;padding:12px;border-radius:10px;border:1px solid var(--border);">
              <div><small style="color:#64748b;">Proyecto</small><div class="tabular" style="font-size:1.35rem;font-weight:700;color:#0f172a;">${money(p.project_price)}</div></div>
              <div><small style="color:#64748b;">Mensual</small><div class="tabular" style="font-size:1.35rem;font-weight:700;color:#1d4ed8;">${money(p.monthly_price)}</div></div>
            </div>
          </div>`,
          )
          .join('')}
      </div>
      <div style="margin-top:36px;padding-top:24px;border-top:1px solid var(--border);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
          <h2 style="font-size:1.15rem;">Complementos del cotizador</h2>
          <button type="button" class="btn btn-ghost btn-sm" id="btnNewAddon">+ Agregar complemento</button>
        </div>
        <div class="grid-4">
          ${state.addons
            .map(
              (a) => `
            <div class="card" style="padding:18px;">
              <div style="display:flex;justify-content:space-between;gap:8px;">
                <strong style="font-size:0.9rem;color:#0f172a;">${esc(a.name)}</strong>
                <span class="tabular" style="color:#1d4ed8;font-weight:700;">+${money(a.price)}</span>
              </div>
              <p style="font-size:0.78rem;color:#64748b;margin-top:6px;">${esc(a.description)}</p>
              <div style="display:flex;justify-content:flex-end;gap:6px;margin-top:12px;">
                <button type="button" class="btn btn-ghost btn-sm" data-edit-addon="${a.id}">Editar</button>
                <button type="button" class="icon-btn danger" data-del-addon="${a.id}">✕</button>
              </div>
            </div>`,
            )
            .join('')}
        </div>
      </div>`;
  }

  function renderLeadsTab() {
    return `
      <div class="table-wrap">
        <table>
          <thead><tr><th>Prospecto</th><th>Origen</th><th>Plan</th><th class="text-right">Total</th><th>Estado</th><th class="text-right">Acciones</th></tr></thead>
          <tbody>
            ${
              state.leads.length
                ? state.leads
                    .map(
                      (l) => `
                  <tr>
                    <td><strong style="color:#0f172a;">${esc(l.name)}</strong><div style="font-size:0.76rem;color:#64748b;">${esc(l.email)} ${l.company ? '· ' + esc(l.company) : ''}</div></td>
                    <td style="text-transform:capitalize;color:#334155;">${esc(l.source)}</td>
                    <td>${esc(l.plan_name)}</td>
                    <td class="text-right tabular" style="color:#0f172a;font-weight:600;">${l.estimated_total > 0 ? money(l.estimated_total) : '—'}</td>
                    <td><span class="${statusCls(l.status)}">${esc(l.status)}</span></td>
                    <td class="text-right">
                      <button type="button" class="btn btn-ghost btn-sm" data-view-lead="${l.id}">Ver</button>
                      <button type="button" class="icon-btn danger" data-del-lead="${l.id}">✕</button>
                    </td>
                  </tr>`,
                    )
                    .join('')
                : '<tr><td colspan="6" style="text-align:center;color:#64748b;padding:32px;">Aún no hay cotizaciones.</td></tr>'
            }
          </tbody>
        </table>
      </div>`;
  }

  function renderClientsTab() {
    return `
      <div class="table-wrap">
        <table>
          <thead><tr><th>Cliente</th><th>Correo / Teléfono</th><th>Sector</th><th>Estado</th><th class="text-right">Acciones</th></tr></thead>
          <tbody>
            ${
              state.clients.length
                ? state.clients
                    .map(
                      (c) => `
                  <tr>
                    <td><strong style="color:#0f172a;">${esc(c.name)}</strong><div style="font-size:0.76rem;color:#64748b;">${esc(c.company || 'Independiente')}</div></td>
                    <td style="font-size:0.82rem;">${esc(c.email)}<div style="color:#64748b;">${esc(c.phone)}</div></td>
                    <td>${esc(c.sector || '—')}</td>
                    <td><span class="${statusCls(c.status)}">${esc(c.status)}</span></td>
                    <td class="text-right">
                      <button type="button" class="btn btn-ghost btn-sm" data-edit-client="${c.id}">Editar</button>
                      <button type="button" class="icon-btn danger" data-del-client="${c.id}">✕</button>
                    </td>
                  </tr>`,
                    )
                    .join('')
                : '<tr><td colspan="5" style="text-align:center;color:#64748b;padding:32px;">No hay clientes registrados.</td></tr>'
            }
          </tbody>
        </table>
      </div>`;
  }

  function renderProjectsTab() {
    return `
      <div class="grid-2">
        ${
          state.projects.length
            ? state.projects
                .map(
                  (p) => `
              <div class="card">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
                  <div>
                    <small class="${statusCls(p.status)}">${esc(p.status)} · ${esc(p.plan)}</small>
                    <h3 style="font-size:1.1rem;margin-top:4px;">${esc(p.title)}</h3>
                  </div>
                  <div style="display:flex;gap:6px;">
                    <button type="button" class="btn btn-ghost btn-sm" data-edit-proj="${p.id}">Editar</button>
                    <button type="button" class="icon-btn danger" data-del-proj="${p.id}">✕</button>
                  </div>
                </div>
                <div style="margin-top:16px;">
                  <div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:6px;">
                    <span style="color:#64748b;">Avance</span><span class="tabular">${Number(p.progress)}%</span>
                  </div>
                  <div class="progress-track"><div class="progress-fill" style="width:${Number(p.progress)}%;"></div></div>
                </div>
                <div style="display:flex;justify-content:space-between;font-size:0.8rem;margin-top:16px;padding-top:12px;border-top:1px solid var(--border);color:#64748b;">
                  <span>Cobrado: <strong class="tabular status-ok">${money(p.paid_amount)}</strong></span>
                  <span>Presupuesto: <strong class="tabular" style="color:#0f172a;">${money(p.budget)}</strong></span>
                </div>
              </div>`,
                )
                .join('')
            : '<div class="card" style="grid-column:span 2;text-align:center;color:#64748b;">No hay proyectos activos.</div>'
        }
      </div>`;
  }

  function renderPaymentsTab() {
    return `
      <div class="table-wrap">
        <table>
          <thead><tr><th>Concepto</th><th>Método</th><th class="text-right">Monto</th><th>Estado</th><th class="text-right">Acciones</th></tr></thead>
          <tbody>
            ${
              state.payments.length
                ? state.payments
                    .map(
                      (p) => `
                  <tr>
                    <td><strong style="color:#0f172a;">${esc(p.concept)}</strong><div style="font-size:0.76rem;color:#64748b;">${esc(p.paid_date || '')}</div></td>
                    <td>${esc(p.method)}</td>
                    <td class="text-right tabular" style="color:#0f172a;font-weight:700;">${money(p.amount)}</td>
                    <td><span class="${statusCls(p.status)}">${esc(p.status)}</span></td>
                    <td class="text-right">
                      <button type="button" class="btn btn-ghost btn-sm" data-toggle-pay="${p.id}">
                        ${p.status === 'Pagado' ? 'Marcar pendiente' : 'Marcar pagado'}
                      </button>
                      <button type="button" class="icon-btn danger" data-del-pay="${p.id}">✕</button>
                    </td>
                  </tr>`,
                    )
                    .join('')
                : '<tr><td colspan="5" style="text-align:center;color:#64748b;padding:32px;">No hay pagos registrados.</td></tr>'
            }
          </tbody>
        </table>
      </div>`;
  }

  function render() {
    if (!sb) return renderSetupPending();
    if (!state.user) return renderLogin();

    const tabs = [
      ['resumen', 'Resumen', ''],
      ['leads', 'Cotizaciones', state.leads.filter((l) => l.status === 'Nueva').length],
      ['portafolio', 'Portafolio & Fotos', state.portfolio.length],
      ['planes', 'Planes & Precios', state.plans.length],
      ['clientes', 'Clientes', state.clients.length],
      ['proyectos', 'Proyectos', state.projects.length],
      ['pagos', 'Pagos', state.payments.length],
    ];

    let body = '';
    if (state.tab === 'resumen') body = renderSummary();
    if (state.tab === 'leads') body = renderLeadsTab();
    if (state.tab === 'portafolio') body = renderPortfolioTab();
    if (state.tab === 'planes') body = renderPlansTab();
    if (state.tab === 'clientes') body = renderClientsTab();
    if (state.tab === 'proyectos') body = renderProjectsTab();
    if (state.tab === 'pagos') body = renderPaymentsTab();

    let actionBtn = '';
    if (state.tab === 'portafolio') actionBtn = '<button type="button" class="btn btn-primary btn-sm" id="btnNewPort">+ Agregar proyecto</button>';
    if (state.tab === 'planes') actionBtn = '<button type="button" class="btn btn-primary btn-sm" id="btnNewPlan">+ Nuevo plan</button>';
    if (state.tab === 'clientes') actionBtn = '<button type="button" class="btn btn-primary btn-sm" id="btnNewClient">+ Nuevo cliente</button>';
    if (state.tab === 'proyectos') actionBtn = '<button type="button" class="btn btn-primary btn-sm" id="btnNewProj">+ Nuevo proyecto</button>';
    if (state.tab === 'pagos') actionBtn = '<button type="button" class="btn btn-primary btn-sm" id="btnNewPay">+ Registrar pago</button>';

    const currentLabel = tabs.find((t) => t[0] === state.tab)?.[1] || 'Resumen';

    root.innerHTML = `
      <div class="admin-shell">
        <aside class="admin-sidebar">
          <a class="brand" href="index.html">Appex <span class="accent">Studio</span></a>
          <p style="font-size:0.74rem;color:#64748b;margin-top:6px;">${esc(state.user.email)}</p>
          <nav class="admin-nav">
            ${tabs
              .map(
                ([id, label, count]) => `
              <button type="button" class="${state.tab === id ? 'active' : ''}" data-tab="${id}">
                <span>${esc(label)}</span>
                ${count ? `<span class="tabular" style="font-size:0.74rem;">${count}</span>` : ''}
              </button>`,
              )
              .join('')}
          </nav>
          <div style="margin-top:auto;padding-top:20px;border-top:1px solid var(--border);display:flex;flex-direction:column;gap:8px;">
            <a class="btn btn-ghost btn-sm btn-full" href="index.html">← Ver sitio web</a>
            <button type="button" class="btn btn-ghost btn-sm btn-full" id="btnLogout">Cerrar sesión</button>
          </div>
        </aside>
        <main class="admin-main">
          <div class="admin-topbar">
            <div>
              <h1 style="font-size:1.65rem;">${esc(currentLabel)}</h1>
              <p style="font-size:0.78rem;color:#64748b;">Conectado en tiempo real a Supabase</p>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:10px;">
              <button type="button" class="btn btn-ghost btn-sm" id="btnRefresh">Actualizar</button>
              ${actionBtn}
            </div>
          </div>
          ${state.error ? `<div class="alert alert-error">${esc(state.error)}</div>` : ''}
          ${state.notice ? `<div class="alert alert-ok">${esc(state.notice)}</div>` : ''}
          ${body}
        </main>
      </div>`;

    bindEvents();
  }

  function openPortfolioEditor(item) {
    const isEdit = Boolean(item);
    let currentUrl = item?.image_url || '';
    openModal({
      title: isEdit ? 'Editar proyecto e imagen' : 'Nuevo proyecto del portafolio',
      size: 'lg',
      bodyHtml: `
        <form id="portForm">
          <div class="grid-12" style="gap:16px;margin-bottom:18px;padding:16px;border-radius:12px;border:1px solid var(--border);background:#080e1a;">
            <div class="col-5">
              <div class="img-preview-box" id="portPreview">${currentUrl ? `<img src="${esc(currentUrl)}" alt="" />` : 'Vista previa'}</div>
            </div>
            <div class="col-7" style="display:flex;flex-direction:column;justify-content:center;gap:10px;">
              <label class="btn btn-primary btn-sm" style="width:fit-content;">
                Subir imagen a Supabase Storage
                <input type="file" accept="image/*" id="portFile" class="sr-only" />
              </label>
              <div class="field" style="margin:0;">
                <label>O pega la URL de la imagen</label>
                <input class="input" name="image_url" id="portUrlInput" value="${esc(currentUrl)}" placeholder="https://..." />
              </div>
              <small id="uploadStatus" style="color:#64748b;"></small>
            </div>
          </div>
          <div class="grid-2" style="gap:14px;">
            <div class="field"><label>Título *</label><input class="input" required name="title" value="${esc(item?.title || '')}" /></div>
            <div class="field"><label>Cliente</label><input class="input" name="client" value="${esc(item?.client || '')}" /></div>
            <div class="field"><label>Categoría</label>
              <select class="select" name="category">
                ${['E-Commerce', 'Sitio Corporativo', 'Landing Page', 'Plataforma & Cloud']
                  .map((c) => `<option value="${c}" ${item?.category === c ? 'selected' : ''}>${c}</option>`)
                  .join('')}
              </select>
            </div>
            <div class="field"><label>Año</label><input class="input" name="year" value="${esc(item?.year || '2026')}" /></div>
            <div class="field"><label>Métrica principal</label><input class="input" name="highlight_metric" value="${esc(item?.highlight_metric || '')}" /></div>
            <div class="field"><label>Métrica secundaria</label><input class="input" name="secondary_metric" value="${esc(item?.secondary_metric || '')}" /></div>
          </div>
          <div class="field"><label>Resumen</label><textarea class="textarea" name="summary">${esc(item?.summary || '')}</textarea></div>
          <div class="grid-2" style="gap:14px;">
            <div class="field"><label>El reto</label><textarea class="textarea" name="challenge">${esc(item?.challenge || '')}</textarea></div>
            <div class="field"><label>Solución</label><textarea class="textarea" name="solution">${esc(item?.solution || '')}</textarea></div>
            <div class="field"><label>Tecnologías (una por línea)</label><textarea class="textarea" name="stack">${esc(item?.stack || '')}</textarea></div>
            <div class="field"><label>Resultados (uno por línea)</label><textarea class="textarea" name="results">${esc(item?.results || '')}</textarea></div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:10px;">
            <button type="button" class="btn btn-ghost" id="mCancel">Cancelar</button>
            <button type="submit" class="btn btn-primary">Guardar proyecto</button>
          </div>
        </form>`,
    });

    document.getElementById('mCancel').onclick = closeModal;
    const urlInput = document.getElementById('portUrlInput');
    const preview = document.getElementById('portPreview');
    const status = document.getElementById('uploadStatus');

    urlInput.oninput = () => {
      currentUrl = urlInput.value.trim();
      preview.innerHTML = currentUrl ? `<img src="${esc(currentUrl)}" alt="" />` : 'Vista previa';
    };

    document.getElementById('portFile').onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      status.textContent = 'Subiendo imagen a Supabase Storage...';
      try {
        const publicUrl = await uploadToStorage(file);
        currentUrl = publicUrl;
        urlInput.value = publicUrl;
        preview.innerHTML = `<img src="${esc(publicUrl)}" alt="" />`;
        status.textContent = 'Imagen subida correctamente.';
      } catch (err) {
        status.textContent = err.message;
      }
    };

    document.getElementById('portForm').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = {
        title: String(fd.get('title') || '').trim(),
        client: String(fd.get('client') || '').trim(),
        category: String(fd.get('category') || 'Sitio Corporativo'),
        year: String(fd.get('year') || '2026').trim(),
        highlight_metric: String(fd.get('highlight_metric') || '').trim(),
        secondary_metric: String(fd.get('secondary_metric') || '').trim(),
        image_url: String(fd.get('image_url') || '').trim(),
        summary: String(fd.get('summary') || '').trim(),
        challenge: String(fd.get('challenge') || '').trim(),
        solution: String(fd.get('solution') || '').trim(),
        stack: String(fd.get('stack') || '').trim(),
        results: String(fd.get('results') || '').trim(),
      };
      const res = isEdit
        ? await sb.from('portfolio_items').update(payload).eq('id', item.id)
        : await sb.from('portfolio_items').insert([{ ...payload, slug: slugify(payload.title), sort_order: state.portfolio.length + 1 }]);
      if (res.error) {
        state.error = res.error.message;
        render();
        return;
      }
      closeModal();
      await loadAll();
      toast(isEdit ? 'Proyecto actualizado.' : 'Proyecto agregado al portafolio.');
    };
  }

  function openPlanEditor(plan) {
    const isEdit = Boolean(plan);
    openModal({
      title: isEdit ? 'Editar plan: ' + plan.name : 'Nuevo plan',
      bodyHtml: `
        <form id="planForm">
          <div class="grid-2" style="gap:14px;">
            <div class="field"><label>Nombre *</label><input class="input" required name="name" value="${esc(plan?.name || '')}" /></div>
            <div class="field"><label>Entrega</label><input class="input" name="delivery_days" value="${esc(plan?.delivery_days || '10 – 15 días')}" /></div>
            <div class="field"><label>Precio por proyecto (USD) *</label><input class="input tabular" required type="number" min="0" name="project_price" value="${esc(plan?.project_price ?? 90)}" /></div>
            <div class="field"><label>Precio mensual (USD) *</label><input class="input tabular" required type="number" min="0" name="monthly_price" value="${esc(plan?.monthly_price ?? 18)}" /></div>
          </div>
          <div class="field"><label>Descripción corta</label><input class="input" name="tagline" value="${esc(plan?.tagline || '')}" /></div>
          <div class="field"><label>Soporte</label><input class="input" name="support_days" value="${esc(plan?.support_days || '30 días de soporte incluido')}" /></div>
          <div class="field"><label>Beneficios (uno por línea)</label><textarea class="textarea" name="features" rows="5">${esc(plan?.features || '')}</textarea></div>
          <label style="display:flex;align-items:center;gap:8px;font-size:0.88rem;margin-bottom:16px;">
            <input type="checkbox" name="featured" ${plan?.featured ? 'checked' : ''} /> Marcar como plan destacado
          </label>
          <div style="display:flex;justify-content:flex-end;gap:10px;">
            <button type="button" class="btn btn-ghost" id="mCancel">Cancelar</button>
            <button type="submit" class="btn btn-primary">Guardar plan</button>
          </div>
        </form>`,
    });
    document.getElementById('mCancel').onclick = closeModal;
    document.getElementById('planForm').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = {
        name: String(fd.get('name') || '').trim(),
        tagline: String(fd.get('tagline') || '').trim(),
        project_price: Number(fd.get('project_price')) || 0,
        monthly_price: Number(fd.get('monthly_price')) || 0,
        delivery_days: String(fd.get('delivery_days') || '').trim(),
        support_days: String(fd.get('support_days') || '').trim(),
        features: String(fd.get('features') || '').trim(),
        featured: Boolean(fd.get('featured')),
      };
      const res = isEdit
        ? await sb.from('agency_plans').update(payload).eq('id', plan.id)
        : await sb.from('agency_plans').insert([{ ...payload, plan_key: slugify(payload.name), sort_order: state.plans.length + 1 }]);
      if (res.error) {
        state.error = res.error.message;
        render();
        return;
      }
      closeModal();
      await loadAll();
      toast('Plan y precios guardados en Supabase.');
    };
  }

  function openAddonEditor(addon) {
    const isEdit = Boolean(addon);
    openModal({
      title: isEdit ? 'Editar complemento' : 'Nuevo complemento',
      size: 'sm',
      bodyHtml: `
        <form id="addonForm">
          <div class="field"><label>Nombre *</label><input class="input" required name="name" value="${esc(addon?.name || '')}" /></div>
          <div class="field"><label>Precio adicional (USD) *</label><input class="input tabular" required type="number" min="0" name="price" value="${esc(addon?.price ?? 20)}" /></div>
          <div class="field"><label>Descripción</label><textarea class="textarea" name="description">${esc(addon?.description || '')}</textarea></div>
          <div style="display:flex;justify-content:flex-end;gap:10px;">
            <button type="button" class="btn btn-ghost" id="mCancel">Cancelar</button>
            <button type="submit" class="btn btn-primary">Guardar</button>
          </div>
        </form>`,
    });
    document.getElementById('mCancel').onclick = closeModal;
    document.getElementById('addonForm').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = {
        name: String(fd.get('name') || '').trim(),
        price: Number(fd.get('price')) || 0,
        description: String(fd.get('description') || '').trim(),
      };
      const res = isEdit
        ? await sb.from('agency_addons').update(payload).eq('id', addon.id)
        : await sb.from('agency_addons').insert([{ ...payload, addon_key: slugify(payload.name), sort_order: state.addons.length + 1 }]);
      if (res.error) {
        state.error = res.error.message;
        render();
        return;
      }
      closeModal();
      await loadAll();
      toast('Complemento actualizado.');
    };
  }

  function openClientEditor(client) {
    const isEdit = Boolean(client);
    openModal({
      title: isEdit ? 'Editar cliente' : 'Nuevo cliente',
      bodyHtml: `
        <form id="clientForm">
          <div class="grid-2" style="gap:14px;">
            <div class="field"><label>Nombre *</label><input class="input" required name="name" value="${esc(client?.name || '')}" /></div>
            <div class="field"><label>Empresa</label><input class="input" name="company" value="${esc(client?.company || '')}" /></div>
            <div class="field"><label>Correo *</label><input class="input" required type="email" name="email" value="${esc(client?.email || '')}" /></div>
            <div class="field"><label>Teléfono</label><input class="input" name="phone" value="${esc(client?.phone || '')}" /></div>
            <div class="field"><label>Sector</label><input class="input" name="sector" value="${esc(client?.sector || '')}" /></div>
            <div class="field"><label>Estado</label>
              <select class="select" name="status">
                ${['Prospecto', 'Activo', 'En pausa', 'Cerrado'].map((s) => `<option value="${s}" ${client?.status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:10px;">
            <button type="button" class="btn btn-ghost" id="mCancel">Cancelar</button>
            <button type="submit" class="btn btn-primary">Guardar cliente</button>
          </div>
        </form>`,
    });
    document.getElementById('mCancel').onclick = closeModal;
    document.getElementById('clientForm').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = {
        owner_uid: state.user.id,
        name: String(fd.get('name') || '').trim(),
        company: String(fd.get('company') || '').trim(),
        email: String(fd.get('email') || '').trim(),
        phone: String(fd.get('phone') || '').trim(),
        sector: String(fd.get('sector') || '').trim(),
        status: String(fd.get('status') || 'Activo'),
      };
      const res = isEdit
        ? await sb.from('clients').update(payload).eq('id', client.id)
        : await sb.from('clients').insert([payload]);
      if (res.error) { state.error = res.error.message; render(); return; }
      closeModal();
      await loadAll();
      toast('Cliente guardado.');
    };
  }

  function openProjectEditor(proj) {
    const isEdit = Boolean(proj);
    openModal({
      title: isEdit ? 'Editar proyecto' : 'Nuevo proyecto',
      bodyHtml: `
        <form id="projForm">
          <div class="field"><label>Título *</label><input class="input" required name="title" value="${esc(proj?.title || '')}" /></div>
          <div class="grid-2" style="gap:14px;">
            <div class="field"><label>Plan</label><input class="input" name="plan" value="${esc(proj?.plan || 'Pro Corporate')}" /></div>
            <div class="field"><label>Estado</label>
              <select class="select" name="status">
                ${['Descubrimiento', 'Diseño UI/UX', 'Desarrollo', 'Revisión', 'Lanzado'].map((s) => `<option value="${s}" ${proj?.status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
            <div class="field"><label>Presupuesto (USD)</label><input class="input tabular" type="number" name="budget" value="${esc(proj?.budget ?? 90)}" /></div>
            <div class="field"><label>Avance (%)</label><input class="input tabular" type="number" min="0" max="100" name="progress" value="${esc(proj?.progress ?? 15)}" /></div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:10px;">
            <button type="button" class="btn btn-ghost" id="mCancel">Cancelar</button>
            <button type="submit" class="btn btn-primary">Guardar proyecto</button>
          </div>
        </form>`,
    });
    document.getElementById('mCancel').onclick = closeModal;
    document.getElementById('projForm').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = {
        owner_uid: state.user.id,
        title: String(fd.get('title') || '').trim(),
        plan: String(fd.get('plan') || 'Pro Corporate').trim(),
        status: String(fd.get('status') || 'Descubrimiento'),
        budget: Number(fd.get('budget')) || 0,
        progress: Math.min(100, Math.max(0, Number(fd.get('progress')) || 0)),
      };
      const res = isEdit
        ? await sb.from('projects').update(payload).eq('id', proj.id)
        : await sb.from('projects').insert([payload]);
      if (res.error) { state.error = res.error.message; render(); return; }
      closeModal();
      await loadAll();
      toast('Proyecto guardado.');
    };
  }

  function openPaymentEditor() {
    if (!state.projects.length) {
      state.error = 'Crea primero un proyecto para registrar pagos.';
      render();
      return;
    }
    openModal({
      title: 'Registrar pago',
      size: 'sm',
      bodyHtml: `
        <form id="payForm">
          <div class="field"><label>Proyecto *</label>
            <select class="select" name="project_id">
              ${state.projects.map((p) => `<option value="${p.id}">${esc(p.title)}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Concepto *</label><input class="input" required name="concept" value="Anticipo inicial (50%)" /></div>
          <div class="grid-2" style="gap:14px;">
            <div class="field"><label>Monto (USD)</label><input class="input tabular" required type="number" min="1" name="amount" value="45" /></div>
            <div class="field"><label>Estado</label><select class="select" name="status"><option value="Pendiente">Pendiente</option><option value="Pagado">Pagado</option></select></div>
          </div>
          <div class="field"><label>Método</label><select class="select" name="method"><option>Transferencia</option><option>PayPal</option><option>Binance Pay</option><option>Zelle</option><option>Stripe / Tarjeta</option></select></div>
          <div style="display:flex;justify-content:flex-end;gap:10px;">
            <button type="button" class="btn btn-ghost" id="mCancel">Cancelar</button>
            <button type="submit" class="btn btn-primary">Guardar pago</button>
          </div>
        </form>`,
    });
    document.getElementById('mCancel').onclick = closeModal;
    document.getElementById('payForm').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const status = String(fd.get('status'));
      const res = await sb.from('payments').insert([{
        owner_uid: state.user.id,
        project_id: Number(fd.get('project_id')),
        concept: String(fd.get('concept')).trim(),
        amount: Number(fd.get('amount')) || 0,
        method: String(fd.get('method')),
        status,
        paid_date: status === 'Pagado' ? new Date().toISOString().slice(0, 10) : '',
      }]);
      if (res.error) { state.error = res.error.message; render(); return; }
      closeModal();
      await loadAll();
      toast('Pago registrado.');
    };
  }

  function bindEvents() {
    document.querySelectorAll('[data-tab]').forEach((b) => {
      b.onclick = () => {
        state.tab = b.getAttribute('data-tab');
        render();
      };
    });
    const refresh = document.getElementById('btnRefresh');
    if (refresh) refresh.onclick = () => void loadAll();
    const logout = document.getElementById('btnLogout');
    if (logout) logout.onclick = async () => { await sb.auth.signOut(); state.user = null; render(); };

    const bNewPort = document.getElementById('btnNewPort');
    if (bNewPort) bNewPort.onclick = () => openPortfolioEditor(null);
    const bNewPlan = document.getElementById('btnNewPlan');
    if (bNewPlan) bNewPlan.onclick = () => openPlanEditor(null);
    const bNewAddon = document.getElementById('btnNewAddon');
    if (bNewAddon) bNewAddon.onclick = () => openAddonEditor(null);
    const bNewClient = document.getElementById('btnNewClient');
    if (bNewClient) bNewClient.onclick = () => openClientEditor(null);
    const bNewProj = document.getElementById('btnNewProj');
    if (bNewProj) bNewProj.onclick = () => openProjectEditor(null);
    const bNewPay = document.getElementById('btnNewPay');
    if (bNewPay) bNewPay.onclick = openPaymentEditor;

    document.querySelectorAll('[data-edit-port]').forEach((b) => {
      b.onclick = () => openPortfolioEditor(state.portfolio.find((x) => String(x.id) === b.getAttribute('data-edit-port')));
    });
    document.querySelectorAll('[data-del-port]').forEach((b) => {
      b.onclick = async () => {
        await sb.from('portfolio_items').delete().eq('id', Number(b.getAttribute('data-del-port')));
        await loadAll();
        toast('Proyecto eliminado.');
      };
    });

    document.querySelectorAll('[data-edit-plan]').forEach((b) => {
      b.onclick = () => openPlanEditor(state.plans.find((x) => String(x.id) === b.getAttribute('data-edit-plan')));
    });
    document.querySelectorAll('[data-del-plan]').forEach((b) => {
      b.onclick = async () => {
        await sb.from('agency_plans').delete().eq('id', Number(b.getAttribute('data-del-plan')));
        await loadAll();
        toast('Plan eliminado.');
      };
    });

    document.querySelectorAll('[data-edit-addon]').forEach((b) => {
      b.onclick = () => openAddonEditor(state.addons.find((x) => String(x.id) === b.getAttribute('data-edit-addon')));
    });
    document.querySelectorAll('[data-del-addon]').forEach((b) => {
      b.onclick = async () => {
        await sb.from('agency_addons').delete().eq('id', Number(b.getAttribute('data-del-addon')));
        await loadAll();
        toast('Complemento eliminado.');
      };
    });

    document.querySelectorAll('[data-view-lead]').forEach((b) => {
      b.onclick = () => {
        const l = state.leads.find((x) => String(x.id) === b.getAttribute('data-view-lead'));
        if (!l) return;
        openModal({
          title: l.name,
          desc: `${l.plan_name} · ${l.status}`,
          bodyHtml: `
            <p style="font-size:0.88rem;color:#334155;"><strong>Correo:</strong> ${esc(l.email)}</p>
            <p style="font-size:0.88rem;color:#334155;margin-top:6px;"><strong>WhatsApp:</strong> ${esc(l.phone || '—')}</p>
            <p style="font-size:0.88rem;color:#334155;margin-top:6px;"><strong>Total estimado:</strong> ${money(l.estimated_total)}</p>
            <p style="font-size:0.88rem;color:#334155;margin-top:12px;line-height:1.6;">${esc(l.details || 'Sin notas.')}</p>`,
          footHtml: `<button type="button" class="btn btn-primary" id="leadMark">Marcar contactada</button>`,
        });
        document.getElementById('leadMark').onclick = async () => {
          await sb.from('leads').update({ status: 'Contactada' }).eq('id', l.id);
          closeModal();
          await loadAll();
          toast('Estado actualizado.');
        };
      };
    });
    document.querySelectorAll('[data-del-lead]').forEach((b) => {
      b.onclick = async () => { await sb.from('leads').delete().eq('id', Number(b.getAttribute('data-del-lead'))); await loadAll(); toast('Lead eliminado.'); };
    });

    document.querySelectorAll('[data-edit-client]').forEach((b) => {
      b.onclick = () => openClientEditor(state.clients.find((x) => String(x.id) === b.getAttribute('data-edit-client')));
    });
    document.querySelectorAll('[data-del-client]').forEach((b) => {
      b.onclick = async () => { await sb.from('clients').delete().eq('id', Number(b.getAttribute('data-del-client'))); await loadAll(); toast('Cliente eliminado.'); };
    });

    document.querySelectorAll('[data-edit-proj]').forEach((b) => {
      b.onclick = () => openProjectEditor(state.projects.find((x) => String(x.id) === b.getAttribute('data-edit-proj')));
    });
    document.querySelectorAll('[data-del-proj]').forEach((b) => {
      b.onclick = async () => { await sb.from('projects').delete().eq('id', Number(b.getAttribute('data-del-proj'))); await loadAll(); toast('Proyecto eliminado.'); };
    });

    document.querySelectorAll('[data-toggle-pay]').forEach((b) => {
      b.onclick = async () => {
        const pay = state.payments.find((x) => String(x.id) === b.getAttribute('data-toggle-pay'));
        if (!pay) return;
        const next = pay.status === 'Pagado' ? 'Pendiente' : 'Pagado';
        await sb.from('payments').update({ status: next, paid_date: next === 'Pagado' ? new Date().toISOString().slice(0, 10) : '' }).eq('id', pay.id);
        await loadAll();
        toast('Pago actualizado.');
      };
    });
    document.querySelectorAll('[data-del-pay]').forEach((b) => {
      b.onclick = async () => { await sb.from('payments').delete().eq('id', Number(b.getAttribute('data-del-pay'))); await loadAll(); toast('Pago eliminado.'); };
    });
  }

  async function init() {
    if (!sb) {
      renderSetupPending();
      return;
    }
    const { data } = await sb.auth.getSession();
    state.user = data?.session?.user || null;
    if (state.user) {
      await loadAll();
    } else {
      renderLogin();
    }
  }

  void init();
})();
