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
    v3Missing: false,
    v4Missing: false,
    v5Missing: false,
    v8Missing: false,
    resumenRange: 'month',
    settings: {
      usd_to_ves: 948.966,
      eur_to_usd: 1.08,
      rate_date: '01/01/2027',
      rate_note: 'Tasa guía configurable desde el Panel Administrativo. Confirma el monto en Bs. antes de emitir tu Pago Móvil.',
      pm_bank_code: '0102',
      pm_bank_name: 'Banco de Venezuela',
      pm_phone: '04120230496',
      pm_id_number: '31647096',
    },
    orders: [],
    payments: [],
    revenue: [],
    accounts: [],
    visits: [],
    plans: [],
    leads: [],
    portfolio: [],
    blog: [],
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

  function safeUrl(raw, allowDataImage = false) {
    const s = String(raw || '').trim();
    if (!s || s.includes('..') || s.includes('\\')) return '';
    if (allowDataImage && /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(s)) return s;
    if (/^assets\/[A-Za-z0-9/_.-]+$/.test(s)) return s;
    if (!/^https?:\/\//i.test(s)) return '';
    try {
      const parsed = new URL(s);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.href;
    } catch {}
    return '';
  }

  const ALLOWED_IMG_EXTS = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
  const MAX_IMG_BYTES = 5 * 1024 * 1024;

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

  function normKey(val) {
    return String(val || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function resolveOrderBasePrice(order) {
    if (!order) return 0;
    const planKey = normKey(order.plan_key);
    const svcName = normKey(order.service_name);
    let matched = state.plans.find((pl) => {
      const pk = normKey(pl.plan_key);
      const pn = normKey(pl.name);
      return (planKey && (pk === planKey || pn === planKey)) || (svcName && (pn === svcName || pk === svcName));
    });
    if (!matched && svcName) {
      const sorted = state.plans.slice().sort((a, b) => normKey(b.name).length - normKey(a.name).length);
      matched = sorted.find((pl) => {
        const pn = normKey(pl.name);
        return pn.length >= 4 && (svcName.includes(pn) || pn.includes(svcName));
      });
    }
    if (matched && Number(matched.monthly_price) > 0) return Number(matched.monthly_price);
    const stored = Number(order.amount_usd || 0);
    if (stored > 0) return stored;
    return 0;
  }

  function statusCls(status, disabled) {
    if (disabled) return 'status-err';
    if (['Concluido', 'Desplegado', 'Reactivada', 'Contactada', 'Convertida', 'Verificado', 'Finalizado', 'Aceptada'].includes(status)) return 'status-ok';
    if (['En proceso de desarrollo', 'En revisión', 'Nueva', 'Pendiente'].includes(status)) return 'status-info';
    if (['Suspendida', 'En pausa', 'Rechazado', 'Rechazada', 'Cancelado'].includes(status)) return 'status-warn';
    return 'status-muted';
  }

  function isPendingRequest(o) {
    if (!o) return false;
    if (o.accepted_at) return false;
    if (o.site_disabled || o.completed_at) return false;
    return ['En revisión', 'Pendiente', 'Rechazada', 'Nueva'].includes(o.status || 'En revisión');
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

  let toastTimer = null;
  function toast(msg) {
    state.notice = msg;
    render();
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      state.notice = '';
      render();
    }, 3400);
  }

  async function loadAll() {
    if (!sb || !state.user) return;
    state.error = '';
    state.v2Missing = false;
    state.v3Missing = false;
    state.v4Missing = false;
    state.v5Missing = false;
    state.v8Missing = false;

    const [leadsR, planR, portR, ordR, accR, visR, setR, payR, revR, blogR] = await Promise.all([
      sb.from('leads').select('*').order('created_at', { ascending: false }),
      sb.from('agency_plans').select('*').order('sort_order', { ascending: true }),
      sb.from('portfolio_items').select('*').order('sort_order', { ascending: true }),
      sb.from('client_orders').select('*').order('created_at', { ascending: false }),
      sb.from('client_accounts').select('*').order('created_at', { ascending: false }),
      sb.from('page_visits').select('*').order('visited_at', { ascending: false }).limit(2500),
      sb.from('app_settings').select('*').eq('id', 1).maybeSingle(),
      sb.from('payment_reports').select('*').order('created_at', { ascending: false }),
      sb.from('revenue_ledger').select('*').order('recorded_at', { ascending: false }),
      sb.from('blog_posts').select('*').order('sort_order', { ascending: true }).order('id', { ascending: false }),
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

    if (setR.error) {
      state.v3Missing = true;
    } else if (setR.data) {
      state.settings = Object.assign({}, state.settings, setR.data);
    }

    if (payR.error) {
      state.v4Missing = true;
      state.payments = [];
    } else {
      state.payments = payR.data || [];
    }

    if (revR.error) {
      state.v5Missing = true;
      state.revenue = [];
    } else {
      state.revenue = revR.data || [];
    }

    if (blogR.error) {
      state.v8Missing = true;
      state.blog = [];
    } else {
      state.blog = blogR.data || [];
    }

    // Limpieza automática mensual segura (solo una vez cada 30 días, en solicitudes finalizadas/contacto > 30d)
    try {
      const key = 'appex_last_cleanup_ts';
      const last = Number((window.localStorage && window.localStorage.getItem(key)) || 0);
      if (!state.v5Missing && Date.now() - last > 30 * 86400000) {
        const { data: delCount } = await sb.rpc('cleanup_old_orders', { p_days: 30 });
        if (window.localStorage) window.localStorage.setItem(key, String(Date.now()));
        if (Number(delCount) > 0) {
          const ordReload = await sb.from('client_orders').select('*').order('created_at', { ascending: false });
          if (!ordReload.error && Array.isArray(ordReload.data)) state.orders = ordReload.data;
          state.notice = 'Limpieza automática mensual: se eliminaron ' + delCount + ' solicitud(es) antigua(s).';
        }
      }
    } catch {}

    render();
  }

  async function uploadToStorage(file) {
    if (!file || !ALLOWED_IMG_EXTS[file.type]) {
      throw new Error('Formato no permitido. Solo se aceptan imágenes JPG, PNG o WebP.');
    }
    if (file.size > MAX_IMG_BYTES) {
      throw new Error('La imagen excede el tamaño máximo permitido (5 MB).');
    }
    const ext = ALLOWED_IMG_EXTS[file.type];
    const filePath = `proyectos/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await sb.storage.from(bucket).upload(filePath, file, { contentType: file.type, cacheControl: '3600', upsert: false });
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
              <div class="brand" style="cursor:default;">
                <img class="brand-logo-img brand-login-logo" src="assets/images/${state.theme === 'dark' ? 'logo-light.png' : 'logo.png'}?v=20261236" alt="Appex Studio" />
                <span style="font-size:1.22rem;color:var(--adm-text-strong);">Appex <span class="brand-studio">Studio</span></span>
              </div>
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
                <div class="password-wrap">
                  <input id="admPass" name="password" type="password" class="input" required placeholder="••••••••" />
                  <button type="button" class="pwd-toggle-btn" id="admPassToggle" aria-label="Mostrar u ocultar contraseña" aria-pressed="false"></button>
                </div>
              </div>
              <div id="loginErr"></div>
              <button type="submit" class="btn btn-primary btn-full" id="loginSubmitBtn">Entrar al panel</button>
              <a class="btn btn-outline btn-full btn-sm" href="index.html">← Volver a la web</a>
            </form>
          </div>
        </div>
      </div>`;

    const eyeOpenSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
    const eyeOffSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
    const admPassInp = document.getElementById('admPass');
    const admPassTog = document.getElementById('admPassToggle');
    if (admPassInp && admPassTog) {
      admPassTog.innerHTML = eyeOpenSvg;
      admPassTog.onclick = () => {
        const show = admPassInp.type === 'password';
        admPassInp.type = show ? 'text' : 'password';
        admPassTog.innerHTML = show ? eyeOffSvg : eyeOpenSvg;
        admPassTog.setAttribute('aria-pressed', show ? 'true' : 'false');
        admPassTog.setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña');
      };
    }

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
      const allowed = await verifyAdminAccess();
      if (!allowed) {
        state.user = null;
        renderAccessDenied(data.user.email || '');
        return;
      }
      state.user = data.user;
      await loadAll();
    };
  }

  async function verifyAdminAccess() {
    if (!sb) return false;
    try {
      const { data, error } = await sb.rpc('is_appex_admin');
      if (error) return false;
      return data === true;
    } catch {
      return false;
    }
  }

  function renderAccessDenied(email) {
    root.innerHTML = `
      <div class="bg-band" style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;">
        <img class="bg-band-img" src="assets/images/hero-studio.jpg" alt="" aria-hidden="true" />
        <div class="bg-band-scrim scrim-blue-deep"></div>
        <div style="position:relative;z-index:2;width:min(100%,440px);">
          <div class="card" style="padding:36px;text-align:center;">
            <div class="brand" style="cursor:default;justify-content:center;margin-bottom:14px;">
              <img class="brand-logo-img brand-login-logo" src="assets/images/${state.theme === 'dark' ? 'logo-light.png' : 'logo.png'}?v=20261236" alt="Appex Studio" />
              <span style="font-size:1.22rem;color:var(--adm-text-strong);">Appex <span class="brand-studio">Studio</span></span>
            </div>
            <h1 style="font-size:1.45rem;margin-bottom:10px;">Acceso restringido</h1>
            <p class="muted-text" style="font-size:0.9rem;line-height:1.55;margin-bottom:22px;">
              La cuenta <strong>${esc(email || 'actual')}</strong> no tiene permisos de administrador. Este panel es exclusivo para la dirección de Appex Studio.
            </p>
            <div style="display:flex;flex-direction:column;gap:10px;">
              <a class="btn btn-primary btn-full" href="index.html">← Volver a la web</a>
              <button type="button" class="btn btn-outline btn-full btn-sm" id="deniedSwitchBtn">Cerrar sesión e ingresar como administrador</button>
            </div>
          </div>
        </div>
      </div>`;
    const sw = document.getElementById('deniedSwitchBtn');
    if (sw) {
      sw.onclick = async () => {
        if (sb) await sb.auth.signOut();
        state.user = null;
        renderLogin();
      };
    }
  }

  function getRangeStart(range) {
    const now = Date.now();
    if (range === 'week') return now - 7 * 86400000;
    if (range === 'month') {
      const d = new Date();
      return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
    }
    return 0;
  }

  function renderVisitsChart(visitsList, range) {
    if (!visitsList.length) {
      return `<p class="muted-text" style="font-size:0.88rem;padding:20px 0;">Aún no hay visitas registradas para este período en Supabase.</p>`;
    }
    let buckets = [];
    let labels = [];
    if (range === 'week') {
      buckets = [0, 0, 0, 0, 0, 0, 0];
      labels = [];
      const dayMs = 86400000;
      const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
      for (let i = 6; i >= 0; i--) {
        const d = new Date(todayStart.getTime() - i * dayMs);
        labels.push(d.toLocaleDateString('es-VE', { weekday: 'short' }));
      }
      visitsList.forEach((v) => {
        const d = new Date(v.visited_at); d.setHours(0, 0, 0, 0);
        const diffDays = Math.round((todayStart.getTime() - d.getTime()) / dayMs);
        if (diffDays >= 0 && diffDays <= 6) buckets[6 - diffDays] += 1;
      });
    } else {
      buckets = [0, 0, 0, 0, 0];
      labels = ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4', 'Sem 5'];
      visitsList.forEach((v) => {
        const day = new Date(v.visited_at).getDate();
        const idx = Math.min(4, Math.floor((day - 1) / 7));
        buckets[idx] += 1;
      });
    }
    const maxVal = Math.max(1, ...buckets);
    return `
      <div class="bar-chart">
        ${buckets.map((val, i) => `
          <div class="bar-col">
            <span class="tabular muted-text" style="font-size:0.76rem;">${val}</span>
            <div class="bar-track">
              <div class="bar-fill" style="height:${Math.round((val / maxVal) * 100)}%;"></div>
            </div>
            <span class="muted-text" style="font-size:0.74rem;">${labels[i]}</span>
          </div>`).join('')}
      </div>`;
  }

  function computeMergedIncome() {
    const safeTs = (isoA, isoB) => {
      const a = isoA ? new Date(isoA).getTime() : NaN;
      if (!Number.isNaN(a)) return a;
      const b = isoB ? new Date(isoB).getTime() : NaN;
      return !Number.isNaN(b) ? b : Date.now();
    };
    const coveredIds = new Set();
    const ledger = state.revenue.map((r) => {
      if (r.payment_report_id) coveredIds.add(Number(r.payment_report_id));
      return {
        usd: Number(r.amount_usd || 0),
        ves: Number(r.amount_ves || 0),
        ts: safeTs(r.recorded_at, r.created_at),
        ref: r.payment_ref,
        name: r.client_name || r.client_email,
        service: r.service_name,
        days: Number(r.days_credited || 30),
      };
    });
    const extraVerified = state.payments
      .filter((p) => p.status === 'Verificado' && !coveredIds.has(Number(p.id)))
      .map((p) => ({
        usd: Number(p.amount_usd || 0),
        ves: Number(p.amount_ves || 0),
        ts: safeTs(p.reviewed_at, p.created_at),
        ref: p.payment_ref,
        name: p.client_name || p.client_email,
        service: p.service_name,
        days: Number(p.days_credited || 30),
      }));
    return [...ledger, ...extraVerified].sort((a, b) => b.ts - a.ts);
  }

  function viewResumen() {
    const range = state.resumenRange || 'month';
    const startTs = getRangeStart(range);
    const rangeLabel = range === 'week' ? 'esta semana' : range === 'month' ? 'este mes' : 'histórico total';

    const filteredVisits = state.visits.filter((v) => new Date(v.visited_at).getTime() >= startTs);
    const uniqueVisitors = new Set(filteredVisits.map((v) => v.visitor_id)).size;

    const incomeSource = computeMergedIncome();
    const filteredIncome = incomeSource.filter((i) => i.ts >= startTs);
    const totalUsd = filteredIncome.reduce((s, i) => s + i.usd, 0);
    const totalVes = filteredIncome.reduce((s, i) => s + i.ves, 0);

    const filteredOrders = state.orders.filter((o) => new Date(o.created_at).getTime() >= startTs);
    const oldOrdersCount = state.orders.filter((o) => Date.now() - new Date(o.created_at).getTime() > 30 * 86400000).length;
    const disabledCount = state.orders.filter((o) => o.site_disabled).length;
    const inDevCount = state.orders.filter((o) => o.status === 'En proceso de desarrollo').length;

    return `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:18px;">
        <p class="muted-text" style="font-size:0.88rem;">Mostrando estadísticas reales de <strong>${rangeLabel}</strong>.</p>
        <div class="tab-switch" style="margin:0;">
          <button type="button" class="tab-btn ${range === 'week' ? 'active' : ''}" data-res-range="week">Por semana</button>
          <button type="button" class="tab-btn ${range === 'month' ? 'active' : ''}" data-res-range="month">Por mes</button>
          <button type="button" class="tab-btn ${range === 'all' ? 'active' : ''}" data-res-range="all">Todo</button>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <span>Recaudado (USD) · ${rangeLabel}</span>
          <strong class="tabular" style="color:#15803d;">$${totalUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
          <small class="muted-text">${filteredIncome.length} pago(s) verificado(s)</small>
        </div>
        <div class="kpi-card">
          <span>Recaudado (Bs.) · ${rangeLabel}</span>
          <strong class="tabular" style="color:var(--adm-accent);">Bs. ${totalVes.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
          <small class="muted-text">Tasa actual: Bs. ${Number(state.settings.usd_to_ves || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</small>
        </div>
        <div class="kpi-card">
          <span>Visitas reales · ${rangeLabel}</span>
          <strong class="tabular">${filteredVisits.length}</strong>
          <small class="muted-text">${uniqueVisitors} visitantes únicos</small>
        </div>
        <div class="kpi-card">
          <span>Clientes registrados</span>
          <strong class="tabular">${state.accounts.length}</strong>
          <small class="muted-text">${inDevCount} en desarrollo · ${disabledCount} bloqueada(s)</small>
        </div>
      </div>

      <div class="grid-2" style="align-items:start;">
        <div class="card">
          <h2 style="font-size:1.1rem;margin-bottom:4px;">Tráfico real (${rangeLabel})</h2>
          <p class="muted-text" style="font-size:0.83rem;">Registrado directamente desde las visitas reales de tu web (0% datos ficticios).</p>
          ${renderVisitsChart(filteredVisits, range)}
        </div>

        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
            <div>
              <h2 style="font-size:1.1rem;">Solicitudes recientes (${filteredOrders.length})</h2>
              <small class="muted-text">Limpieza mensual automática (+30 días)</small>
            </div>
            <button type="button" class="btn btn-outline btn-sm" id="cleanupOldOrdersBtn">
              Limpiar +30d${oldOrdersCount > 0 ? ' (' + oldOrdersCount + ')' : ''}
            </button>
          </div>
          ${filteredOrders.length
            ? filteredOrders.slice(0, 6).map((o) => `
              <div style="display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--adm-border);">
                <div style="min-width:0;">
                  <strong class="strong-text" style="font-size:0.9rem;display:block;">${esc(o.client_name)} · ${esc(o.service_name)}</strong>
                  <small class="muted-text">${esc(o.client_email)} · ${esc(fmtDate(o.created_at))}</small>
                </div>
                <span class="${statusCls(o.status, o.site_disabled)}" style="font-size:0.78rem;white-space:nowrap;">
                  ${o.site_disabled ? 'Web suspendida' : esc(o.status)}
                </span>
              </div>`).join('')
            : `<p class="muted-text" style="font-size:0.88rem;">Sin solicitudes en este período.</p>`}
        </div>
      </div>

      ${filteredIncome.length ? `
        <div class="card" style="margin-top:18px;">
          <h2 style="font-size:1.05rem;margin-bottom:10px;">Detalle de ingresos verificados (${rangeLabel})</h2>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Cliente / Servicio</th><th>Referencia</th><th>Días acreditados</th><th>USD</th><th>Bolívares</th></tr></thead>
              <tbody>
                ${filteredIncome.slice(0, 12).map((i) => `
                  <tr>
                    <td><strong class="strong-text">${esc(i.name)}</strong><div class="muted-text" style="font-size:0.78rem;">${esc(i.service)}</div></td>
                    <td class="tabular">${esc(i.ref || '—')}</td>
                    <td class="tabular">+${Number(i.days || 30)} días</td>
                    <td class="tabular"><strong>$${i.usd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></td>
                    <td class="tabular">Bs. ${i.ves.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>` : ''}`;
  }

  function viewOrders() {
    const pendingList = state.orders.filter((o) => isPendingRequest(o));
    if (!pendingList.length) {
      return `<div class="card"><p class="muted-text">No hay solicitudes nuevas pendientes de revisión. Cuando un cliente envíe un formulario desde la web, aparecerá aquí con sus datos e imagen de validación para <strong>Aceptar</strong> o <strong>Rechazar</strong>. Los proyectos ya aceptados están en <strong>Administrador de proyectos</strong>.</p></div>`;
    }
    return `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Cliente y Servicio</th>
              <th>Detalles</th>
              <th>Imagen de validación</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            ${pendingList.map((o) => {
              const imgUrl = safeUrl(o.validation_image_url, true);
              const modeLabel = o.billing_mode === 'trial' ? 'Mes gratis (validación)' : o.billing_mode === 'pay' ? 'Pago Móvil inmediato' : o.billing_mode === 'project' ? 'Proyecto / Cotización' : 'Contacto';
              return `
                <tr>
                  <td>
                    <strong class="strong-text">${esc(o.client_name)}</strong>
                    <div class="muted-text" style="font-size:0.78rem;">${esc(o.client_email)}</div>
                    ${o.phone ? `<div class="muted-text tabular" style="font-size:0.76rem;">Tel: ${esc(o.phone)}</div>` : ''}
                    ${o.doc_id ? `<div class="muted-text tabular" style="font-size:0.75rem;">CI/RIF: ${esc(o.doc_id)}</div>` : ''}
                    ${o.company ? `<div class="muted-text" style="font-size:0.75rem;">Marca: ${esc(o.company)}</div>` : ''}
                  </td>
                  <td style="font-size:0.8rem;max-width:260px;">
                    <strong class="strong-text">${esc(o.service_name)}</strong>
                    <div class="muted-text" style="font-size:0.75rem;">${esc(modeLabel)}${Number(o.amount_usd || 0) > 0 ? ' · $' + Number(o.amount_usd).toFixed(2) + ' USD' : ''}</div>
                    ${o.payment_ref ? `<div class="tabular" style="font-size:0.75rem;">Ref: <strong>${esc(o.payment_ref)}</strong></div>` : ''}
                    ${o.details ? `<div class="muted-text" style="font-size:0.74rem;margin-top:4px;word-break:break-word;">${esc(o.details.slice(0, 140))}${o.details.length > 140 ? '…' : ''}</div>` : ''}
                    ${o.rejection_reason ? `<div style="font-size:0.74rem;color:#b91c1c;margin-top:4px;">Motivo rechazo: ${esc(o.rejection_reason)}</div>` : ''}
                  </td>
                  <td>
                    ${imgUrl
                      ? `<div style="display:flex;flex-direction:column;gap:6px;align-items:flex-start;">
                          <img src="${esc(imgUrl)}" alt="Validación ${esc(o.client_name)}" class="receipt-thumb" data-view-valimg="${o.id}" />
                          <button type="button" class="btn btn-outline btn-sm" data-del-valimg="${o.id}">Eliminar imagen</button>
                        </div>`
                      : `<span class="muted-text" style="font-size:0.76rem;">${o.validation_image_deleted ? 'Imagen eliminada' : 'Sin imagen adjunta'}</span>`}
                  </td>
                  <td>
                    <span class="${statusCls(o.status, false)}">${esc(o.status)}</span>
                    <div class="muted-text tabular" style="font-size:0.72rem;margin-top:4px;">${esc(fmtDate(o.created_at))}</div>
                  </td>
                  <td>
                    <div style="display:flex;flex-wrap:wrap;gap:6px;">
                      <button type="button" class="btn btn-outline btn-sm" data-ord-detail="${o.id}">Ver detalles</button>
                      ${o.status !== 'Rechazada' ? `
                        <button type="button" class="btn btn-primary btn-sm" data-req-accept="${o.id}">Aceptar solicitud</button>
                        <button type="button" class="btn btn-danger btn-sm" data-req-reject="${o.id}">Rechazar</button>
                      ` : `
                        <button type="button" class="btn btn-primary btn-sm" data-req-accept="${o.id}">Aceptar de todos modos</button>
                        <button type="button" class="btn btn-danger btn-sm" data-ord-end="${o.id}">Eliminar</button>
                      `}
                    </div>
                  </td>
                </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>`;
  }

  function viewProyectos() {
    const projectList = state.orders.filter((o) => !isPendingRequest(o));
    if (!projectList.length) {
      return `<div class="card"><p class="muted-text">Aún no hay proyectos aceptados. Ve a la pestaña <strong>Solicitudes</strong> y pulsa <strong>Aceptar solicitud</strong> para mover un proyecto aquí junto con el conteo de 30+5 días y todas sus acciones.</p></div>`;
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
            ${projectList.map((o) => {
              const left = daysLeft(o.due_at);
              const gLeft = daysLeft(o.grace_until);
              let cycle = 'Pendiente de entrega';
              if (o.completed_at) {
                if (left > 0) cycle = 'Desplegado ' + fmtDate(o.completed_at) + ' · ' + left + ' d restantes';
                else if (gLeft !== null && gLeft >= 0) cycle = 'Gracia: ' + gLeft + ' d restantes';
                else cycle = 'Vencido (' + fmtDate(o.grace_until) + ')';
              }
              return `
                <tr>
                  <td>
                    <strong class="strong-text">${esc(o.client_name)}</strong>
                    <div class="muted-text" style="font-size:0.78rem;">${esc(o.client_email)} · ${esc(o.service_name)}</div>
                    ${o.payment_ref ? `<div class="tabular muted-text" style="font-size:0.75rem;">Ref. Pago Móvil: ${esc(o.payment_ref)}</div>` : ''}
                    ${Number(o.balance_usd || 0) > 0 ? `<div class="tabular" style="font-size:0.76rem;color:#15803d;font-weight:600;">Saldo a favor: $${Number(o.balance_usd).toFixed(2)} USD</div>` : ''}
                  </td>
                  <td>
                    <span class="${statusCls(o.status, o.site_disabled)}">${o.site_disabled ? 'Deshabilitada' : esc(o.status)}</span>
                  </td>
                  <td class="tabular" style="font-size:0.8rem;">${esc(cycle)}</td>
                  <td style="font-size:0.78rem;">
                    ${o.site_slug ? `<div>Slug: <code>${esc(o.site_slug)}</code></div>` : '—'}
                    ${safeUrl(o.site_url) ? `<a href="${esc(safeUrl(o.site_url))}" target="_blank" rel="noopener noreferrer" style="color:var(--adm-accent);">Abrir web ↗</a>` : ''}
                  </td>
                  <td>
                    <div style="display:flex;flex-wrap:wrap;gap:6px;">
                      <button type="button" class="btn btn-outline btn-sm" data-ord-detail="${o.id}">Ver detalles</button>
                      <button type="button" class="btn btn-outline btn-sm" data-ord-dev="${o.id}">En desarrollo</button>
                      <button type="button" class="btn btn-primary btn-sm" data-ord-done="${o.id}">Desplegado</button>
                      <button type="button" class="btn btn-outline btn-sm" data-ord-msg="${o.id}">Notificar</button>
                      <button type="button" class="btn btn-outline btn-sm" data-ord-cfg="${o.id}">Web</button>
                      <button type="button" class="btn btn-outline btn-sm" data-ord-guard="${o.id}">Código bloqueo</button>
                      <button type="button" class="btn ${o.site_disabled ? 'btn-primary' : 'btn-danger'} btn-sm" data-ord-toggle="${o.id}">
                        ${o.site_disabled ? 'Reactivar web' : 'Deshabilitar web'}
                      </button>
                      <button type="button" class="btn btn-danger btn-sm" data-ord-end="${o.id}">Finalizar / Eliminar</button>
                    </div>
                  </td>
                </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>`;
  }

  function viewPayments() {
    if (state.v4Missing) {
      return `<div class="alert alert-warn">Ejecuta <strong>supabase/schema_v4.sql</strong> en tu SQL Editor de Supabase para recibir y verificar comprobantes de Pago Móvil desde el chatbot de Soporte Técnico.</div>`;
    }
    const monthStart = getRangeStart('month');
    const monthIncome = computeMergedIncome().filter((i) => i.ts >= monthStart);
    const monthUsd = monthIncome.reduce((s, i) => s + i.usd, 0);
    const monthVes = monthIncome.reduce((s, i) => s + i.ves, 0);
    const pendingCount = state.payments.filter((p) => p.status === 'Pendiente').length;
    const verifiedCount = state.payments.filter((p) => p.status === 'Verificado').length;

    const kpiStrip = `
      <div class="kpi-grid" style="margin-bottom:18px;">
        <div class="kpi-card">
          <span>Dinero recaudado este mes (USD)</span>
          <strong class="tabular" style="color:#15803d;">$${monthUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
          <small class="muted-text">${monthIncome.length} pago(s) verificado(s) este mes</small>
        </div>
        <div class="kpi-card">
          <span>Recaudado este mes (Bs.)</span>
          <strong class="tabular" style="color:var(--adm-accent);">Bs. ${monthVes.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
          <small class="muted-text">Suma automática al verificar cada pago</small>
        </div>
        <div class="kpi-card">
          <span>Pendientes por verificar</span>
          <strong class="tabular" style="color:${pendingCount > 0 ? '#b45309' : 'var(--adm-text-strong)'};">${pendingCount}</strong>
          <small class="muted-text">${verifiedCount} verificado(s) en total</small>
        </div>
      </div>`;

    if (!state.payments.length) {
      return `${kpiStrip}<div class="card"><p class="muted-text">Aún no hay comprobantes de pago enviados desde Soporte Técnico o la pestaña Pagos. Cuando un cliente reporte su Pago Móvil y suba la captura, aparecerá aquí para que lo verifiques.</p></div>`;
    }
    return `
      ${kpiStrip}
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Cliente / Servicio</th>
              <th>Monto</th>
              <th>Referencia</th>
              <th>Comprobante</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            ${state.payments.map((p) => `
              <tr>
                <td>
                  <strong class="strong-text">${esc(p.client_name || p.client_email)}</strong>
                  <div class="muted-text" style="font-size:0.78rem;">${esc(p.client_email)}</div>
                  <div style="font-size:0.8rem;margin-top:2px;">${esc(p.service_name || 'Servicio')}${p.site_slug ? ' · <code>' + esc(p.site_slug) + '</code>' : ''}</div>
                  ${p.days_credited ? `<div class="tabular" style="font-size:0.74rem;color:#15803d;font-weight:600;">+${p.days_credited} días acreditados</div>` : ''}
                  ${p.notes ? `<div class="muted-text" style="font-size:0.75rem;margin-top:3px;">Nota: ${esc(p.notes)}</div>` : ''}
                </td>
                <td class="tabular" style="font-size:0.84rem;">
                  <strong>$${Number(p.amount_usd || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
                  <div class="muted-text" style="font-size:0.76rem;">Bs. ${Number(p.amount_ves || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                </td>
                <td class="tabular" style="font-size:0.86rem;">
                  <strong>${esc(p.payment_ref)}</strong>
                  <div class="muted-text" style="font-size:0.74rem;">${esc(fmtDate(p.created_at))}</div>
                </td>
                <td>
                  ${safeUrl(p.receipt_url, true)
                    ? `<img src="${esc(safeUrl(p.receipt_url, true))}" alt="Comprobante ${esc(p.payment_ref)}" class="receipt-thumb" data-view-receipt="${p.id}" />`
                    : `<span class="muted-text" style="font-size:0.76rem;">${p.receipt_deleted ? 'Imagen eliminada (ingreso guardado)' : 'Sin imagen'}</span>`}
                </td>
                <td>
                  <span class="${statusCls(p.status, false)}">${esc(p.status)}</span>
                </td>
                <td>
                  <div style="display:flex;flex-wrap:wrap;gap:6px;">
                    ${p.status !== 'Verificado' ? `<button type="button" class="btn btn-primary btn-sm" data-pay-approve="${p.id}">Verificar y activar</button>` : ''}
                    ${p.status === 'Pendiente' ? `<button type="button" class="btn btn-danger btn-sm" data-pay-reject="${p.id}">Rechazar</button>` : ''}
                    ${p.status === 'Verificado' && p.receipt_url ? `<button type="button" class="btn btn-outline btn-sm" data-pay-del-img="${p.id}">Eliminar captura</button>` : ''}
                  </div>
                </td>
              </tr>`).join('')}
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
              <th>Nombre / Doc.</th>
              <th>Correo</th>
              <th>Teléfono</th>
              <th>Marca / Empresa</th>
              <th>Registro</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            ${state.accounts.map((a) => `
              <tr>
                <td>
                  <strong class="strong-text">${esc(a.full_name || 'Cliente')}</strong>
                  ${a.doc_id ? `<div class="muted-text tabular" style="font-size:0.75rem;">${esc(a.doc_id)}</div>` : ''}
                </td>
                <td>${esc(a.email)}</td>
                <td class="tabular">${esc(a.phone || '—')}</td>
                <td>${esc(a.company || '—')}</td>
                <td class="tabular">${esc(fmtDate(a.created_at))}</td>
                <td>
                  <div style="display:flex;flex-wrap:wrap;gap:6px;">
                    <button type="button" class="btn btn-outline btn-sm" data-acc-edit="${a.id}">Ver / Editar</button>
                    <button type="button" class="btn btn-outline btn-sm" data-acc-pass="${a.id}">Contraseña</button>
                    <button type="button" class="btn btn-outline btn-sm" data-acc-notify="${a.id}">Notificar</button>
                    <button type="button" class="btn btn-danger btn-sm" data-acc-del="${a.id}">Eliminar</button>
                  </div>
                </td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  }

  function viewPlans() {
    const legacyKeys = new Set(['essential', 'pro', 'enterprise']);
    return `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:18px;">
        <p class="muted-text" style="font-size:0.9rem;">
          Cada tarjeta que edites aquí se actualiza <strong>1:1 en vivo en el carrusel y catálogo</strong> de la web principal. Si ves planes antiguos (Essential, Pro, Enterprise) puedes editarlos o borrarlos.
        </p>
        <button type="button" class="btn btn-primary btn-sm" id="addPlanBtn">+ Agregar plan al carrusel</button>
      </div>
      <div class="grid-3">
        ${state.plans.map((p) => {
          const isLegacy = legacyKeys.has(String(p.plan_key || ''));
          return `
          <article class="card" style="display:flex;flex-direction:column;">
            <div class="meta-line" style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
              <span style="color:var(--adm-accent);font-weight:600;">${esc(p.slots_label || 'Cupos abiertos')}</span>
              <span class="${isLegacy ? 'status-warn' : 'status-ok'}" style="font-size:0.72rem;font-weight:700;">${isLegacy ? 'Antiguo · Visible' : 'En web'}</span>
            </div>
            <h3 style="margin-top:8px;font-size:1.18rem;">${esc(p.name)}</h3>
            <p class="muted-text" style="font-size:0.84rem;margin-top:6px;">${esc(p.tagline)}</p>
            <div class="tabular strong-text" style="font-size:1.9rem;font-weight:700;margin-top:14px;">${money(p.monthly_price)}<span class="muted-text" style="font-size:0.85rem;font-weight:400;"> /mes</span></div>
            <p class="muted-text" style="font-size:0.78rem;margin-top:4px;">${esc(p.trial_label || 'Primer mes gratis ($0,00 USD)')}</p>
            <div style="margin-top:auto;padding-top:16px;display:flex;gap:8px;">
              <button type="button" class="btn btn-outline btn-sm" style="flex:1;" data-edit-plan="${p.id}">Editar</button>
              <button type="button" class="btn btn-danger btn-sm" data-del-plan="${p.id}">Borrar</button>
            </div>
          </article>`;
        }).join('')}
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

  function getPortImages(p) {
    if (Array.isArray(p.images) && p.images.length) return p.images.filter(Boolean);
    if (typeof p.images === 'string' && p.images.trim()) {
      try {
        const parsed = JSON.parse(p.images);
        if (Array.isArray(parsed) && parsed.length) return parsed.filter(Boolean);
      } catch {}
    }
    return p.image_url ? [p.image_url] : [];
  }

  function viewPortfolio() {
    return `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:16px;">
        <p class="muted-text" style="font-size:0.88rem;">
          Puedes subir <strong>3, 4 o más imágenes</strong> por proyecto en cualquier tamaño (9:19, 5:4, 16:9, etc.) y añadir el link real de la web.
        </p>
        <button type="button" class="btn btn-primary btn-sm" id="addPortBtn">+ Agregar proyecto</button>
      </div>
      ${state.portfolio.length ? `
        <div class="grid-3">
          ${state.portfolio.map((p) => {
            const imgs = getPortImages(p);
            const cover = imgs[0] || '';
            return `
              <article class="card" style="display:flex;flex-direction:column;">
                ${safeUrl(cover, true) ? `<div style="width:100%;height:150px;background:#0b1322;border-radius:10px;overflow:hidden;margin-bottom:12px;display:flex;align-items:center;justify-content:center;"><img src="${esc(safeUrl(cover, true))}" alt="${esc(p.title)}" style="max-width:100%;max-height:100%;object-fit:contain;" /></div>` : ''}
                <small class="muted-text">${esc(p.category)} · ${esc(p.year || '2027')} · ${imgs.length} foto(s)</small>
                <h3 style="margin-top:4px;font-size:1.06rem;">${esc(p.title)}</h3>
                <p class="muted-text" style="font-size:0.84rem;margin-top:6px;flex:1;">${esc(p.summary)}</p>
                ${safeUrl(p.project_url) ? `<a href="${esc(safeUrl(p.project_url))}" target="_blank" rel="noopener noreferrer" style="font-size:0.8rem;color:var(--adm-accent);margin-top:8px;word-break:break-all;">${esc(safeUrl(p.project_url))} ↗</a>` : ''}
                <div style="display:flex;gap:8px;margin-top:14px;">
                  <button type="button" class="btn btn-outline btn-sm" style="flex:1;" data-edit-port="${p.id}">Editar</button>
                  <button type="button" class="btn btn-danger btn-sm" data-del-port="${p.id}">Borrar</button>
                </div>
              </article>`;
          }).join('')}
        </div>` : `<div class="card"><p class="muted-text">Aún no has cargado proyectos reales. Pulsa <strong>+ Agregar proyecto</strong> para publicar tus primeros trabajos en la web.</p></div>`}`;
  }

  function viewBlog() {
    return `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:16px;">
        <p class="muted-text" style="font-size:0.88rem;">
          Publica, edita o elimina artículos. Todo cambio se refleja automáticamente en la pestaña <strong>Blog</strong> del sitio web.
        </p>
        <button type="button" class="btn btn-primary btn-sm" id="addBlogBtn" ${state.v8Missing ? 'disabled' : ''}>+ Nuevo artículo</button>
      </div>
      ${state.v8Missing ? `<div class="alert alert-warn" style="margin-bottom:16px;">Ejecuta <strong>supabase/schema_v8_blog.sql</strong> en tu SQL Editor de Supabase para crear la tabla de artículos y habilitar agregar, editar y borrar blogs desde aquí.</div>` : ''}
      ${state.blog.length ? `
        <div class="grid-3">
          ${state.blog.map((post) => `
            <article class="card" style="display:flex;flex-direction:column;">
              <small class="muted-text">${esc(post.category || 'Sistemas Digitales')} · ${esc(post.published_date || '')} · ${esc(post.read_time || '4 min')}</small>
              <h3 style="margin-top:6px;font-size:1.06rem;line-height:1.35;">${esc(post.title)}</h3>
              <p class="muted-text" style="font-size:0.84rem;margin-top:8px;flex:1;line-height:1.5;">${esc(post.excerpt)}</p>
              <div style="display:flex;gap:8px;margin-top:14px;">
                <button type="button" class="btn btn-outline btn-sm" style="flex:1;" data-edit-blog="${post.id}">Editar</button>
                <button type="button" class="btn btn-danger btn-sm" data-del-blog="${post.id}">Borrar</button>
              </div>
            </article>
          `).join('')}
        </div>` : `<div class="card"><p class="muted-text">${state.v8Missing ? 'Primero ejecuta la migración SQL indicada arriba para administrar los artículos.' : 'Aún no hay artículos en la base de datos. Pulsa <strong>+ Nuevo artículo</strong> para publicar el primero.'}</p></div>`}`;
  }

  function buildInlineGuardScript(slug, webOrigin) {
    const sbCfg = window.APPEX_CONFIG || {};
    const sbUrl = String(sbCfg.supabaseUrl || 'https://xaxxfounpzuppjozvtmd.supabase.co').replace(/\/+$/, '');
    const sbKey = String(sbCfg.supabaseAnonKey || '').trim();
    const safeOrigin = String(webOrigin || 'https://TU-WEB-APPEX').replace(/\/+$/, '');
    return `<script>
(function(){
  var SLUG=${JSON.stringify(String(slug || '').trim().toLowerCase())};
  var SB=${JSON.stringify(sbUrl)};
  var KEY=${JSON.stringify(sbKey)};
  var APPEX=${JSON.stringify(safeOrigin)};
  var ID='appex-lock-overlay';
  function lock(){
    if(document.getElementById(ID))return;
    var el=document.createElement('div');
    el.id=ID;
    el.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(7,17,36,.62);backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display",Arial,sans-serif;';
    el.innerHTML='<div style="width:min(100%,460px);background:#fff;color:#1d1d1f;border-radius:24px;padding:34px 28px;text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.42);"><div style="font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#64748b;margin-bottom:10px;">Appex <span style="color:#1d4ed8;">Studio</span></div><div style="width:54px;height:54px;border-radius:16px;margin:0 auto 16px;display:flex;align-items:center;justify-content:center;background:#eff6ff;color:#1d4ed8;font-size:26px;font-weight:700;">!</div><h2 style="margin:0 0 12px;font-size:22px;line-height:1.25;color:#0b1a33;">Ups, lo siento. Tu servicio ha sido deshabilitado.</h2><p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:#475569;">Para reactivarlo, contáctanos a través de nuestra web iniciando sesión y contactando al soporte técnico desde el menú.</p><a href="'+APPEX+'/#/soporte" target="_top" style="display:inline-flex;align-items:center;justify-content:center;width:100%;padding:13px 20px;border-radius:12px;background:#0071e3;color:#fff;font-size:15px;font-weight:600;text-decoration:none;">Ir a Soporte Técnico y reactivar</a></div>';
    document.documentElement.style.overflow='hidden';
    if(document.body)document.body.style.overflow='hidden';
    (document.body||document.documentElement).appendChild(el);
  }
  function unlock(){
    var el=document.getElementById(ID);
    if(el)el.remove();
    document.documentElement.style.overflow='';
    if(document.body)document.body.style.overflow='';
  }
  function check(){
    if(!SLUG)return;
    fetch(SB+'/rest/v1/rpc/get_site_status',{
      method:'POST',
      headers:{'Content-Type':'application/json','apikey':KEY,'Authorization':'Bearer '+KEY},
      body:JSON.stringify({p_slug:SLUG}),
      cache:'no-store'
    }).then(function(r){return r.ok?r.json():null;}).then(function(d){
      if(!d)return;
      var ge=Boolean(d.grace_until&&Date.now()>new Date(d.grace_until).getTime());
      if(d.is_locked||d.site_disabled||ge)lock();else unlock();
    }).catch(function(){});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',check);else check();
  setInterval(check,15000);
  window.addEventListener('focus',check);
})();
</script>`;
  }

  function viewSettings() {
    const s = state.settings;
    const sampleOrder = state.orders[0];
    const sampleSlug = (sampleOrder && (sampleOrder.site_slug || slugify(sampleOrder.company || sampleOrder.client_name))) || 'mi-cliente';
    const webOrigin = (window.location && window.location.origin && !window.location.origin.startsWith('file')) ? window.location.origin : 'https://TU-WEB-APPEX';
    const webSnippet = buildInlineGuardScript(sampleSlug, webOrigin);

    return `
      <div class="grid-2" style="align-items:start;">
        <form id="settingsForm" class="card" style="display:flex;flex-direction:column;gap:14px;">
          <div>
            <h2 style="font-size:1.15rem;margin-bottom:4px;">Tasa USD → Bolívares y Pago Móvil</h2>
            <p class="muted-text" style="font-size:0.84rem;">Lo que guardes aquí actualiza en vivo todos los precios en Bs. del carrusel, el conversor y el checkout.</p>
          </div>
          <div class="form-grid">
            <div class="field">
              <label for="stVes">Tasa USD a Bs. *</label>
              <input id="stVes" name="usd_to_ves" type="number" step="0.001" min="0.01" class="input tabular" required value="${esc(s.usd_to_ves)}" />
            </div>
            <div class="field">
              <label for="stEur">Relación EUR / USD</label>
              <input id="stEur" name="eur_to_usd" type="number" step="0.001" min="0.1" class="input tabular" value="${esc(s.eur_to_usd)}" />
            </div>
            <div class="field">
              <label for="stDate">Fecha de referencia</label>
              <input id="stDate" name="rate_date" class="input" value="${esc(s.rate_date || '01/01/2027')}" />
            </div>
            <div class="field">
              <label for="stBankCode">Código Banco</label>
              <input id="stBankCode" name="pm_bank_code" class="input tabular" value="${esc(s.pm_bank_code || '0102')}" />
            </div>
            <div class="field">
              <label for="stBankName">Banco</label>
              <input id="stBankName" name="pm_bank_name" class="input" value="${esc(s.pm_bank_name || 'Banco de Venezuela')}" />
            </div>
            <div class="field">
              <label for="stPhone">Teléfono Pago Móvil</label>
              <input id="stPhone" name="pm_phone" class="input tabular" value="${esc(s.pm_phone || '04120230496')}" />
            </div>
            <div class="field full">
              <label for="stIdNum">Cédula / Doc. (sin puntos)</label>
              <input id="stIdNum" name="pm_id_number" class="input tabular" value="${esc(s.pm_id_number || '31647096')}" />
            </div>
            <div class="field full">
              <label for="stNote">Nota debajo del conversor</label>
              <textarea id="stNote" name="rate_note" class="textarea" rows="3">${esc(s.rate_note || '')}</textarea>
            </div>
          </div>
          <button type="submit" class="btn btn-primary btn-full">Guardar tasa y Pago Móvil en vivo</button>
        </form>

        <div class="card" style="display:flex;flex-direction:column;gap:14px;">
          <div>
            <h2 style="font-size:1.15rem;margin-bottom:4px;">Sistema de bloqueo autónomo (Web & Android)</h2>
            <p class="muted-text" style="font-size:0.84rem;">
              Este código es <strong>100% autónomo</strong> (no depende de ningún archivo externo). Pégalo antes de <code>&lt;/body&gt;</code> en cualquier web del cliente y se bloqueará en máximo 15 segundos cuando venza el período de gracia o pulses <strong>Deshabilitar web</strong>.
            </p>
          </div>
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong class="strong-text" style="font-size:0.84rem;">Código todo-en-uno (slug ejemplo: ${esc(sampleSlug)}):</strong>
              <button type="button" class="copy-mini" id="copyInlineSettingsGuard">Copiar</button>
            </div>
            <pre class="code-snippet" style="max-height:220px;">${esc(webSnippet)}</pre>
          </div>
          <p class="muted-text" style="font-size:0.82rem;">
            Para obtener el código personalizado exacto de cada cliente (Web y Android Kotlin) y comprobar su estado real en Supabase, ve a <strong>Solicitudes → Código bloqueo</strong>.
          </p>
          <div style="border-top:1px solid var(--adm-border);padding-top:12px;">
            <strong class="strong-text" style="font-size:0.84rem;">Logotipos oficiales activos</strong>
            <p class="muted-text" style="font-size:0.82rem;margin-top:4px;">
              Emblema oscuro (<code>logo.png</code>) en cabecera, menú, favicon y acceso claro; emblema claro (<code>logo-light.png</code>) en barra lateral y modo oscuro; logotipo horizontal (<code>logo-wordmark-light.png</code>) en el pie de página.
            </p>
          </div>
        </div>
      </div>`;
  }

  function render() {
    applyTheme();
    if (!state.user) { renderLogin(); return; }

    const pendingPayments = state.payments.filter((p) => p.status === 'Pendiente').length;
    const pendingRequestsCount = state.orders.filter((o) => isPendingRequest(o) && o.status !== 'Rechazada').length;
    const activeProjectsCount = state.orders.filter((o) => !isPendingRequest(o)).length;
    const titles = {
      resumen: 'Resumen en tiempo real',
      orders: 'Solicitudes recibidas',
      proyectos: 'Administrador de proyectos',
      payments: 'Pagos y Comprobantes',
      accounts: 'Clientes',
      plans: 'Carrusel y Planes',
      leads: 'Leads y Contactos',
      portfolio: 'Portafolio real (Multi-imagen)',
      blog: 'Blog y artículos',
      settings: 'Tasa Bs., Pago Móvil y Bloqueo',
    };

    let body = '';
    if (state.tab === 'orders') body = viewOrders();
    else if (state.tab === 'proyectos') body = viewProyectos();
    else if (state.tab === 'payments') body = viewPayments();
    else if (state.tab === 'accounts') body = viewAccounts();
    else if (state.tab === 'plans') body = viewPlans();
    else if (state.tab === 'leads') body = viewLeads();
    else if (state.tab === 'portfolio') body = viewPortfolio();
    else if (state.tab === 'blog') body = viewBlog();
    else if (state.tab === 'settings') body = viewSettings();
    else body = viewResumen();

    root.innerHTML = `
      <div class="admin-shell">
        <aside class="admin-side">
          <div class="brand">
            <img class="brand-logo-img" id="adminSideLogo" src="assets/images/logo-light.png?v=20261236" alt="Appex Studio" />
            <span>Appex <span class="brand-studio">Studio</span></span>
          </div>
          <button type="button" class="admin-nav-btn ${state.tab === 'resumen' ? 'active' : ''}" data-tab="resumen">Resumen y visitas</button>
          <button type="button" class="admin-nav-btn ${state.tab === 'orders' ? 'active' : ''}" data-tab="orders">Solicitudes${pendingRequestsCount > 0 ? ' (' + pendingRequestsCount + ' pend.)' : ''}</button>
          <button type="button" class="admin-nav-btn ${state.tab === 'proyectos' ? 'active' : ''}" data-tab="proyectos">Administrador de proyectos (${activeProjectsCount})</button>
          <button type="button" class="admin-nav-btn ${state.tab === 'payments' ? 'active' : ''}" data-tab="payments">Pagos${pendingPayments > 0 ? ' (' + pendingPayments + ' pend.)' : ' (' + state.payments.length + ')'}</button>
          <button type="button" class="admin-nav-btn ${state.tab === 'accounts' ? 'active' : ''}" data-tab="accounts">Clientes (${state.accounts.length})</button>
          <button type="button" class="admin-nav-btn ${state.tab === 'plans' ? 'active' : ''}" data-tab="plans">Carrusel y Planes</button>
          <button type="button" class="admin-nav-btn ${state.tab === 'portfolio' ? 'active' : ''}" data-tab="portfolio">Portafolio (${state.portfolio.length})</button>
          <button type="button" class="admin-nav-btn ${state.tab === 'blog' ? 'active' : ''}" data-tab="blog">Blog (${state.blog.length})</button>
          <button type="button" class="admin-nav-btn ${state.tab === 'settings' ? 'active' : ''}" data-tab="settings">Tasa Bs. y Bloqueo</button>
          <button type="button" class="admin-nav-btn ${state.tab === 'leads' ? 'active' : ''}" data-tab="leads">Leads (${state.leads.length})</button>
          <div style="margin-top:auto;padding-top:18px;display:flex;flex-direction:column;gap:8px;">
            <a class="admin-nav-btn" href="index.html">← Ver sitio web</a>
            <button type="button" class="admin-nav-btn" id="adminLogoutBtn">Cerrar sesión</button>
          </div>
        </aside>

        <main class="admin-main">
          <div class="admin-top">
            <div>
              <h1>${esc(titles[state.tab])}</h1>
              <p class="muted-text" style="font-size:0.86rem;">Conectado como ${esc(state.user.email || '')} · Tasa: Bs. ${Number(state.settings.usd_to_ves || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              <button type="button" class="btn btn-outline btn-sm" id="toggleThemeBtn">
                ${state.theme === 'dark' ? 'Tema claro' : 'Tema oscuro'}
              </button>
              <button type="button" class="btn btn-outline btn-sm" id="refreshBtn">Actualizar</button>
            </div>
          </div>

          ${state.v2Missing ? `<div class="alert alert-warn" style="margin-bottom:16px;">Ejecuta <strong>supabase/schema_v2.sql</strong> en tu SQL Editor de Supabase para habilitar clientes registrados, notificaciones, ciclo de 30+5 días, bloqueo web y visitas reales del mes.</div>` : ''}
          ${state.v3Missing ? `<div class="alert alert-warn" style="margin-bottom:16px;">Ejecuta <strong>supabase/schema_v3.sql</strong> en tu SQL Editor de Supabase para guardar la tasa USD→Bs, Pago Móvil, portafolio multi-imagen con link real y bloqueo automático Web/Android.</div>` : ''}
          ${state.v4Missing ? `<div class="alert alert-warn" style="margin-bottom:16px;">Ejecuta <strong>supabase/schema_v4.sql</strong> en tu SQL Editor de Supabase para recibir comprobantes de pago en la sección <strong>Pagos</strong> desde el chatbot de Soporte Técnico.</div>` : ''}
          ${state.v5Missing ? `<div class="alert alert-warn" style="margin-bottom:16px;">Ejecuta <strong>supabase/schema_v5.sql</strong> en tu SQL Editor de Supabase para conservar ingresos USD/Bs. permanentes al borrar capturas, saldo a favor, doble pago automático y limpieza mensual (+30 días).</div>` : ''}
          ${state.v8Missing && state.tab !== 'blog' ? `<div class="alert alert-warn" style="margin-bottom:16px;">Ejecuta <strong>supabase/schema_v8_blog.sql</strong> en tu SQL Editor de Supabase para activar la gestión del <strong>Blog</strong>.</div>` : ''}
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
          <div id="pfErr" class="full"></div>
          <div class="full" style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="btn btn-outline btn-sm" id="pfCancel">Cancelar</button>
            <button type="submit" class="btn btn-primary btn-sm" id="pfSaveBtn">Guardar cambios en vivo</button>
          </div>
        </form>`,
    });
    document.getElementById('pfCancel').onclick = closeModal;
    document.getElementById('planForm').onsubmit = async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('pfErr');
      const saveBtn = document.getElementById('pfSaveBtn');
      if (errEl) errEl.innerHTML = '';
      if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = 'Guardando...'; }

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
        updated_at: new Date().toISOString(),
      };
      const baseSlug = 'entorno-' + slugify(payload.name);
      const uniqueSlug = state.plans.some((x) => x.plan_key === baseSlug)
        ? baseSlug + '-' + Date.now().toString(36).slice(-4)
        : baseSlug;

      const res = plan
        ? await sb.from('agency_plans').update(payload).eq('id', plan.id).select('id')
        : await sb.from('agency_plans').insert([{ ...payload, plan_key: uniqueSlug, sort_order: state.plans.length + 1 }]).select('id');

      if (res.error || !res.data || !res.data.length) {
        const msg = res.error
          ? res.error.message
          : 'No se pudo guardar el cambio (verifica que tu cuenta esté autorizada en public.admin_users).';
        if (errEl) errEl.innerHTML = `<div class="alert alert-error">${esc(msg)}</div>`;
        if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = 'Guardar cambios en vivo'; }
        return;
      }
      closeModal();
      await loadAll();
      toast('Plan actualizado en vivo en la web.');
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
      const { data, error } = await sb.from('client_orders').update({
        site_slug: slugify(String(fd.get('site_slug') || '')),
        site_url: String(fd.get('site_url') || '').trim(),
      }).eq('id', order.id).select('id');
      if (error || !data || !data.length) {
        closeModal();
        state.error = error
          ? error.message
          : 'No se pudo guardar el slug (verifica que tu correo esté registrado en public.admin_users).';
        render();
        return;
      }
      closeModal();
      await loadAll();
      toast('Configuración web guardada.');
    };
  }

  function copyAdminText(text, btn) {
    const done = () => {
      if (!btn) return;
      const prev = btn.textContent;
      btn.textContent = 'Copiado';
      setTimeout(() => { btn.textContent = prev; }, 1400);
    };
    if (window.navigator && window.navigator.clipboard && window.navigator.clipboard.writeText) {
      window.navigator.clipboard.writeText(String(text)).then(done).catch(done);
    } else done();
  }

  async function openGuardModal(order) {
    const slug = (order.site_slug || slugify(order.company || order.client_name)).toLowerCase();
    const webOrigin = (window.location && window.location.origin && !window.location.origin.startsWith('file')) ? window.location.origin : 'https://TU-WEB-APPEX';
    const sbCfg = window.APPEX_CONFIG || {};
    const htmlCode = buildInlineGuardScript(slug, webOrigin);
    const androidKotlin = `// AppexGuard.kt — Verificar estado al abrir la App Android
suspend fun checkAppexLock(slug: String = "${slug}"): Boolean = withContext(Dispatchers.IO) {
  val url = URL("${sbCfg.supabaseUrl || 'https://xaxxfounpzuppjozvtmd.supabase.co'}/rest/v1/rpc/get_site_status")
  val conn = (url.openConnection() as HttpURLConnection).apply {
    requestMethod = "POST"
    setRequestProperty("Content-Type", "application/json")
    setRequestProperty("apikey", "${sbCfg.supabaseAnonKey || ''}")
    setRequestProperty("Authorization", "Bearer ${sbCfg.supabaseAnonKey || ''}")
    doOutput = true
  }
  conn.outputStream.use { it.write("{\\"p_slug\\":\\"$slug\\"}".toByteArray()) }
  val json = conn.inputStream.bufferedReader().readText()
  JSONObject(json).optBoolean("is_locked", false)
}
// Si devuelve true -> muestra un AlertDialog no cancelable con fondo desenfocado (RenderEffect/Blur):
// "Ups, lo siento. Tu servicio ha sido deshabilitado. Para reactivarlo, contáctanos
//  a través de nuestra web iniciando sesión y contactando al soporte técnico desde el menú."`;

    let liveBadge = '<div class="alert alert-info" id="guardLiveStatus">Consultando estado real en Supabase...</div>';

    openModal({
      title: 'Código de bloqueo · Web y Android',
      desc: order.client_name + ' · slug: ' + slug,
      size: 'lg',
      bodyHtml: `
        <div style="display:flex;flex-direction:column;gap:16px;">
          ${liveBadge}
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="font-size:0.88rem;">1. Cualquier web (todo-en-uno · pegar antes de &lt;/body&gt;)</strong>
              <button type="button" class="copy-mini" id="copyHtmlGuard">Copiar</button>
            </div>
            <pre class="code-snippet" style="max-height:210px;">${esc(htmlCode)}</pre>
          </div>
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="font-size:0.88rem;">2. App Android nativa (Kotlin / Android Studio)</strong>
              <button type="button" class="copy-mini" id="copyKtGuard">Copiar</button>
            </div>
            <pre class="code-snippet" style="max-height:190px;">${esc(androidKotlin)}</pre>
          </div>
          <div class="alert alert-info" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
            <span>Probar en vivo: <code>index.html?site_slug=${esc(slug)}</code></span>
            <a class="btn btn-primary btn-sm" href="index.html?site_slug=${esc(slug)}" target="_blank" rel="noopener noreferrer">Probar bloqueo ↗</a>
          </div>
        </div>`,
      footHtml: `<button type="button" class="btn btn-primary btn-sm" id="guardCloseBtn">Cerrar</button>`,
    });
    document.getElementById('copyHtmlGuard').onclick = (e) => copyAdminText(htmlCode, e.target);
    document.getElementById('copyKtGuard').onclick = (e) => copyAdminText(androidKotlin, e.target);
    document.getElementById('guardCloseBtn').onclick = closeModal;

    try {
      const { data, error } = await sb.rpc('get_site_status', { p_slug: slug });
      const box = document.getElementById('guardLiveStatus');
      if (!box) return;
      if (error || !data) {
        box.className = 'alert alert-error';
        box.textContent = 'Error consultando Supabase: ' + (error ? error.message : 'sin respuesta');
      } else if (!data.found) {
        box.className = 'alert alert-warn';
        box.innerHTML = 'Este pedido aún no tiene guardado el slug <code>' + esc(slug) + '</code> en Supabase. Pulsa <strong>Web → Guardar configuración</strong> o <strong>Deshabilitar web</strong> para guardarlo automáticamente.';
      } else if (data.is_locked || data.site_disabled) {
        box.className = 'alert alert-error';
        box.innerHTML = 'Estado real en Supabase: <strong>BLOQUEO ACTIVO (is_locked: true)</strong>. Cualquier web/app con este código mostrará la pantalla desenfocada.';
      } else {
        box.className = 'alert alert-ok';
        box.innerHTML = 'Estado real en Supabase: <strong>WEB ACTIVA (is_locked: false)</strong>. Pulsa <strong>Deshabilitar web</strong> para bloquearla al instante.';
      }
    } catch {}
  }

  function openPortModal(item = null) {
    let imgs = item ? getPortImages(item).slice() : [];
    const renderImgList = () => {
      const box = document.getElementById('portImgPreview');
      if (!box) return;
      if (!imgs.length) {
        box.innerHTML = `<p class="muted-text" style="font-size:0.8rem;">Aún no has agregado imágenes a este proyecto.</p>`;
        return;
      }
      box.innerHTML = `<div class="admin-img-grid">${imgs.map((u, i) => `
        <div class="admin-img-tile">
          <img src="${esc(safeUrl(u, true))}" alt="" />
          <button type="button" class="admin-img-del" data-rm-img="${i}" aria-label="Quitar imagen">✕</button>
        </div>`).join('')}</div>`;
      box.querySelectorAll('[data-rm-img]').forEach((b) => {
        b.onclick = () => {
          imgs.splice(Number(b.getAttribute('data-rm-img')), 1);
          renderImgList();
        };
      });
    };

    openModal({
      title: item ? 'Editar proyecto del portafolio' : 'Nuevo proyecto del portafolio',
      desc: 'Sube 3, 4 o más imágenes de cualquier tamaño (9:19, 5:4, 16:9, etc.) y añade el enlace web real.',
      size: 'lg',
      bodyHtml: `
        <form id="portForm" class="form-grid">
          <div class="field"><label>Título *</label><input name="title" class="input" required value="${esc(item ? item.title : '')}" placeholder="Ej. Sistema de Ventas Zulia" /></div>
          <div class="field"><label>Categoría</label><input name="category" class="input" value="${esc(item ? item.category : 'Sistemas Digitales')}" placeholder="Web Pro / Sistemas Digitales / App" /></div>
          <div class="field"><label>Link de la web real (opcional)</label><input name="project_url" type="url" class="input" value="${esc(item ? item.project_url || '' : '')}" placeholder="https://web-del-cliente.com" /></div>
          <div class="field"><label>Etiqueta / Logro corto</label><input name="metric" class="input" value="${esc(item ? item.metric || '' : '')}" placeholder="Ej. Entrega 3 días · SEO" /></div>
          <div class="field"><label>Año</label><input name="year" class="input tabular" value="${esc(item ? item.year || '2027' : '2027')}" /></div>
          <div class="field full"><label>Resumen del proyecto *</label><textarea name="summary" class="textarea" rows="3" required>${esc(item ? item.summary : '')}</textarea></div>
          <div class="field full"><label>Características clave (una por línea)</label><textarea name="specs" class="textarea" rows="3" placeholder="Diseño adaptable&#10;Panel de administración&#10;Integración con WhatsApp">${esc(item ? (Array.isArray(item.specs) ? item.specs.join('\n') : item.specs || '') : '')}</textarea></div>
          <div class="field full">
            <label>Subir varias imágenes (cualquier proporción: 9:19, 5:4, 16:9...)</label>
            <input type="file" id="portFiles" accept="image/jpeg,image/png,image/webp" multiple />
            <div id="portUploadStatus" class="muted-text" style="font-size:0.78rem;margin-top:4px;"></div>
          </div>
          <div class="field full">
            <label>O agregar URL de imagen manualmente</label>
            <div style="display:flex;gap:8px;">
              <input id="portAddUrlInp" type="url" class="input" placeholder="https://.../imagen.jpg" />
              <button type="button" class="btn btn-outline btn-sm" id="portAddUrlBtn">Añadir</button>
            </div>
          </div>
          <div class="field full">
            <label>Galería del proyecto (${imgs.length} / sin recorte forzado)</label>
            <div id="portImgPreview"></div>
          </div>
          <div class="full" style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="btn btn-outline btn-sm" id="portCancelBtn">Cancelar</button>
            <button type="submit" class="btn btn-primary btn-sm">Guardar proyecto</button>
          </div>
        </form>`,
    });

    renderImgList();
    document.getElementById('portCancelBtn').onclick = closeModal;

    document.getElementById('portAddUrlBtn').onclick = () => {
      const inp = document.getElementById('portAddUrlInp');
      const val = safeUrl((inp.value || '').trim());
      if (!val) {
        const st = document.getElementById('portUploadStatus');
        if (st) st.textContent = 'Ingresa una URL válida que empiece por https:// o http://.';
        return;
      }
      imgs.push(val);
      inp.value = '';
      renderImgList();
    };

    const fileInp = document.getElementById('portFiles');
    fileInp.onchange = async () => {
      const files = Array.from(fileInp.files || []);
      if (!files.length) return;
      const st = document.getElementById('portUploadStatus');
      st.textContent = 'Subiendo ' + files.length + ' imagen(es)...';
      try {
        for (const f of files) {
          const url = await uploadToStorage(f);
          imgs.push(url);
        }
        st.textContent = files.length + ' imagen(es) agregadas correctamente.';
        renderImgList();
      } catch (err) {
        st.textContent = err.message;
      }
      fileInp.value = '';
    };

    document.getElementById('portForm').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = {
        title: String(fd.get('title') || '').trim(),
        category: String(fd.get('category') || 'Sistemas Digitales').trim(),
        summary: String(fd.get('summary') || '').trim(),
        project_url: safeUrl(String(fd.get('project_url') || '').trim()),
        metric: String(fd.get('metric') || '').trim(),
        specs: String(fd.get('specs') || '').trim(),
        year: String(fd.get('year') || '2027').trim(),
        image_url: safeUrl(imgs[0] || '', true),
        images: imgs.map((u) => safeUrl(u, true)).filter(Boolean),
      };
      const res = item
        ? await sb.from('portfolio_items').update(payload).eq('id', item.id)
        : await sb.from('portfolio_items').insert([{ ...payload, slug: slugify(payload.title) + '-' + Date.now().toString(36), sort_order: state.portfolio.length + 1 }]);
      if (res.error) { state.error = res.error.message; render(); return; }
      closeModal();
      await loadAll();
      toast('Proyecto guardado con ' + imgs.length + ' imagen(es).');
    };
  }

  function openBlogModal(post = null) {
    const todayStr = new Date().toLocaleDateString('es-VE', { day: '2-digit', month: '2-digit', year: 'numeric' });
    openModal({
      title: post ? 'Editar artículo del blog' : 'Nuevo artículo del blog',
      desc: 'Separa los párrafos con una línea en blanco para una lectura limpia.',
      size: 'lg',
      bodyHtml: `
        <form id="blogForm" class="form-grid">
          <div class="field form-full">
            <label for="bfTitle">Título del artículo *</label>
            <input id="bfTitle" name="title" class="input" required value="${esc(post ? post.title : '')}" placeholder="Ej: Cómo automatizar cotizaciones en tu negocio" />
          </div>
          <div class="field">
            <label for="bfCategory">Categoría *</label>
            <input id="bfCategory" name="category" class="input" required value="${esc(post ? post.category : 'Sistemas Digitales')}" placeholder="Sistemas Digitales" />
          </div>
          <div class="field">
            <label for="bfDate">Fecha publicada</label>
            <input id="bfDate" name="published_date" class="input" value="${esc(post ? post.published_date : todayStr)}" placeholder="05/01/2027" />
          </div>
          <div class="field">
            <label for="bfRead">Tiempo de lectura</label>
            <input id="bfRead" name="read_time" class="input" value="${esc(post ? post.read_time : '4 min')}" placeholder="4 min" />
          </div>
          <div class="field">
            <label for="bfOrder">Orden (menor sale primero)</label>
            <input id="bfOrder" name="sort_order" type="number" min="0" class="input tabular" value="${esc(post ? (post.sort_order ?? 1) : state.blog.length + 1)}" />
          </div>
          <div class="field form-full">
            <label for="bfExcerpt">Resumen corto (tarjeta) *</label>
            <textarea id="bfExcerpt" name="excerpt" class="textarea" rows="2" required placeholder="Breve descripción que se ve en la tarjeta del blog...">${esc(post ? post.excerpt : '')}</textarea>
          </div>
          <div class="field form-full">
            <label for="bfContent">Contenido completo del artículo *</label>
            <textarea id="bfContent" name="content" class="textarea" rows="7" required placeholder="Escribe el artículo completo. Deja una línea en blanco entre párrafos.">${esc(post ? post.content : '')}</textarea>
          </div>
          <div class="form-full" id="bfErr"></div>
          <div class="form-full" style="display:flex;justify-content:flex-end;gap:10px;">
            <button type="button" class="btn btn-outline btn-sm" id="bfCancel">Cancelar</button>
            <button type="submit" class="btn btn-primary btn-sm">${post ? 'Guardar cambios' : 'Publicar artículo'}</button>
          </div>
        </form>`,
    });
    document.getElementById('bfCancel').onclick = closeModal;
    document.getElementById('blogForm').onsubmit = async (ev) => {
      ev.preventDefault();
      const errBox = document.getElementById('bfErr');
      errBox.innerHTML = '';
      const fd = new FormData(ev.currentTarget);
      const title = String(fd.get('title') || '').trim();
      const excerpt = String(fd.get('excerpt') || '').trim();
      const content = String(fd.get('content') || '').trim();
      if (!title || !excerpt || !content) {
        errBox.innerHTML = '<div class="alert alert-error">Completa título, resumen y contenido.</div>';
        return;
      }
      const payload = {
        title,
        category: String(fd.get('category') || 'Sistemas Digitales').trim() || 'Sistemas Digitales',
        published_date: String(fd.get('published_date') || todayStr).trim() || todayStr,
        read_time: String(fd.get('read_time') || '4 min').trim() || '4 min',
        sort_order: Math.max(0, Number(fd.get('sort_order') || 0)),
        excerpt,
        content,
        updated_at: new Date().toISOString(),
      };
      const slug = slugify(title) + '-' + Date.now().toString(36);
      const { data: savedRows, error: saveErr } = post
        ? await sb.from('blog_posts').update(payload).eq('id', post.id).select('id')
        : await sb.from('blog_posts').insert([{ ...payload, slug }]).select('id');
      if (saveErr || !savedRows || !savedRows.length) {
        errBox.innerHTML = `<div class="alert alert-error">${esc(saveErr ? saveErr.message : 'No se pudo guardar el artículo (revisa permisos de admin en Supabase).')}</div>`;
        return;
      }
      closeModal();
      await loadAll();
      toast(post ? 'Artículo actualizado y sincronizado.' : 'Artículo publicado en el Blog.');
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
        const pid = Number(b.getAttribute('data-del-plan'));
        const { data: delRows, error: delErr } = await sb.from('agency_plans').delete().eq('id', pid).select('id');
        if (delErr || !delRows || !delRows.length) {
          state.error = delErr ? delErr.message : 'No se pudo eliminar el plan (revisa permisos en public.admin_users).';
          render();
          return;
        }
        await loadAll();
        toast('Plan eliminado del carrusel.');
      };
    });

    const sideLogo = document.getElementById('adminSideLogo');
    if (sideLogo) {
      sideLogo.addEventListener('error', () => { sideLogo.style.display = 'none'; });
      if (sideLogo.complete && sideLogo.naturalWidth === 0) sideLogo.style.display = 'none';
    }

    // Solicitudes: ver/eliminar imagen de validación, aceptar y rechazar
    document.querySelectorAll('[data-view-valimg]').forEach((img) => {
      img.onclick = () => {
        const o = state.orders.find((x) => x.id === Number(img.getAttribute('data-view-valimg')));
        const url = o ? safeUrl(o.validation_image_url, true) : '';
        if (!o || !url) return;
        openModal({
          title: 'Imagen de validación · ' + o.client_name,
          desc: o.service_name + (o.payment_ref ? ' · Ref. ' + o.payment_ref : ''),
          size: 'lg',
          bodyHtml: `<img src="${esc(url)}" alt="Imagen de validación" class="receipt-preview-lg" />`,
          footHtml: `
            <button type="button" class="btn btn-danger btn-sm" id="viDelBtn">Eliminar imagen</button>
            <button type="button" class="btn btn-primary btn-sm" id="viCloseBtn">Cerrar</button>`,
        });
        document.getElementById('viCloseBtn').onclick = closeModal;
        document.getElementById('viDelBtn').onclick = async () => {
          closeModal();
          const upd = { validation_image_url: '', validation_image_deleted: true, updated_at: new Date().toISOString() };
          const { error } = await sb.from('client_orders').update(upd).eq('id', o.id);
          if (error) {
            state.error = /validation_image/i.test(error.message || '')
              ? 'Ejecuta supabase/schema_v7_workflow.sql en Supabase para borrar imágenes de validación.'
              : error.message;
            render();
            return;
          }
          await loadAll();
          toast('Imagen de validación eliminada.');
        };
      };
    });

    document.querySelectorAll('[data-del-valimg]').forEach((b) => {
      b.onclick = async () => {
        const o = state.orders.find((x) => x.id === Number(b.getAttribute('data-del-valimg')));
        if (!o) return;
        const { error } = await sb.from('client_orders').update({
          validation_image_url: '',
          validation_image_deleted: true,
          updated_at: new Date().toISOString(),
        }).eq('id', o.id);
        if (error) {
          state.error = /validation_image/i.test(error.message || '')
            ? 'Ejecuta supabase/schema_v7_workflow.sql en Supabase para borrar imágenes de validación.'
            : error.message;
          render();
          return;
        }
        await loadAll();
        toast('Imagen de validación eliminada.');
      };
    });

    document.querySelectorAll('[data-req-accept]').forEach((b) => {
      b.onclick = async () => {
        const o = state.orders.find((x) => x.id === Number(b.getAttribute('data-req-accept')));
        if (!o) return;
        const nowIso = new Date().toISOString();
        const upd = {
          status: 'Aceptada',
          accepted_at: nowIso,
          rejection_reason: '',
          updated_at: nowIso,
        };
        let { data, error } = await sb.from('client_orders').update(upd).eq('id', o.id).select('id');
        if (error && /accepted_at|rejection_reason/i.test(error.message || '')) {
          const retry = await sb.from('client_orders').update({ status: 'Aceptada', updated_at: nowIso }).eq('id', o.id).select('id');
          data = retry.data;
          error = retry.error;
        }
        if (error || !data || !data.length) {
          state.error = error ? error.message : 'No se pudo aceptar la solicitud (verifica public.admin_users).';
          render();
          return;
        }

        // Asegurar que los datos del cliente aparezcan automáticamente en la pestaña Clientes
        if (o.user_id) {
          try {
            await sb.from('client_accounts').upsert([{
              user_id: o.user_id,
              email: o.client_email || '',
              full_name: o.client_name || '',
              phone: o.phone || '',
              company: o.company || '',
              doc_id: o.doc_id || '',
              updated_at: nowIso,
            }], { onConflict: 'user_id' });
          } catch {}
        }

        try {
          await sendNotification({
            user_id: o.user_id,
            client_email: o.client_email,
            order_id: o.id,
            title: 'Tu solicitud fue aceptada',
            message: '¡Buenas noticias! Aceptamos tu solicitud de "' + o.service_name + '". Tu proyecto ya está en nuestro Administrador de proyectos.',
            kind: 'success',
          });
        } catch {}

        await loadAll();
        toast('Solicitud aceptada: cliente registrado en Clientes y proyecto movido a Administrador de proyectos.');
      };
    });

    document.querySelectorAll('[data-req-reject]').forEach((b) => {
      b.onclick = () => {
        const o = state.orders.find((x) => x.id === Number(b.getAttribute('data-req-reject')));
        if (!o) return;
        openModal({
          title: 'Rechazar solicitud',
          desc: o.client_name + ' · ' + o.service_name,
          size: 'sm',
          bodyHtml: `
            <form id="rejectReqForm" style="display:flex;flex-direction:column;gap:12px;">
              <div class="field">
                <label for="rejReason">Motivo (opcional, se notificará al cliente)</label>
                <textarea id="rejReason" name="reason" class="textarea" rows="3" placeholder="Ej. La foto de validación no se distingue claramente."></textarea>
              </div>
              <div style="display:flex;justify-content:flex-end;gap:8px;">
                <button type="button" class="btn btn-outline btn-sm" id="rejCancel">Cancelar</button>
                <button type="submit" class="btn btn-danger btn-sm">Confirmar rechazo</button>
              </div>
            </form>`,
        });
        document.getElementById('rejCancel').onclick = closeModal;
        document.getElementById('rejectReqForm').onsubmit = async (e) => {
          e.preventDefault();
          const reason = String(new FormData(e.target).get('reason') || '').trim();
          closeModal();
          const nowIso = new Date().toISOString();
          let { data, error } = await sb.from('client_orders').update({
            status: 'Rechazada',
            rejection_reason: reason,
            updated_at: nowIso,
          }).eq('id', o.id).select('id');
          if (error && /rejection_reason/i.test(error.message || '')) {
            const retry = await sb.from('client_orders').update({ status: 'Rechazada', updated_at: nowIso }).eq('id', o.id).select('id');
            data = retry.data;
            error = retry.error;
          }
          if (error || !data || !data.length) {
            state.error = error ? error.message : 'No se pudo rechazar la solicitud.';
            render();
            return;
          }
          try {
            await sendNotification({
              user_id: o.user_id,
              client_email: o.client_email,
              order_id: o.id,
              title: 'Solicitud rechazada',
              message: 'No pudimos aprobar tu solicitud de "' + o.service_name + '".' + (reason ? ' Motivo: ' + reason : ' Contáctanos por Soporte Técnico para revisarla.'),
              kind: 'warn',
            });
          } catch {}
          await loadAll();
          toast('Solicitud marcada como rechazada y cliente notificado.');
        };
      };
    });

    // Order lifecycle controls (with real error checking & live RPC verification)
    document.querySelectorAll('[data-ord-dev]').forEach((b) => {
      b.onclick = async () => {
        const o = state.orders.find((x) => x.id === Number(b.getAttribute('data-ord-dev')));
        if (!o) return;
        const { data, error } = await sb.from('client_orders').update({
          status: 'En proceso de desarrollo',
          updated_at: new Date().toISOString(),
        }).eq('id', o.id).select('id');
        if (error || !data || !data.length) {
          state.error = error ? error.message : 'No se pudo actualizar (verifica que tu correo esté en public.admin_users).';
          render();
          return;
        }
        try {
          await sendNotification({
            user_id: o.user_id, client_email: o.client_email, order_id: o.id,
            title: 'Tu proyecto está en desarrollo',
            message: 'El equipo de Appex Studio ya inició el desarrollo de "' + o.service_name + '". Te avisaremos cuando esté concluido.',
          });
        } catch {}
        await loadAll();
        toast('Marcado en desarrollo y cliente notificado.');
      };
    });

    document.querySelectorAll('[data-ord-done]').forEach((b) => {
      b.onclick = async () => {
        const o = state.orders.find((x) => x.id === Number(b.getAttribute('data-ord-done')));
        if (!o) return;
        const slug = (o.site_slug || slugify(o.company || o.client_name)).toLowerCase();
        const completed = new Date();
        const due = new Date(completed.getTime() + 30 * 86400000);
        const grace = new Date(due.getTime() + 5 * 86400000);
        const { data, error } = await sb.from('client_orders').update({
          status: 'Concluido',
          site_slug: slug,
          completed_at: completed.toISOString(),
          due_at: due.toISOString(),
          grace_until: grace.toISOString(),
          site_disabled: false,
          updated_at: new Date().toISOString(),
        }).eq('id', o.id).select('id');
        if (error || !data || !data.length) {
          state.error = error ? error.message : 'No se pudo concluir (verifica que tu correo esté en public.admin_users).';
          render();
          return;
        }
        try {
          await sendNotification({
            user_id: o.user_id, client_email: o.client_email, order_id: o.id,
            title: 'Proyecto desplegado · Inicia conteo de 30 días',
            message: 'Tu servicio "' + o.service_name + '" fue desplegado el ' + fmtDate(completed) + '. Tu próximo corte es el ' + fmtDate(due) + ' (+5 días de gracia hasta ' + fmtDate(grace) + ').',
            kind: 'success',
          });
        } catch {}
        await loadAll();
        toast('Proyecto desplegado: inició el conteo real de 30 días + 5 de gracia.');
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

    document.querySelectorAll('[data-ord-guard]').forEach((b) => {
      b.onclick = () => {
        const o = state.orders.find((x) => x.id === Number(b.getAttribute('data-ord-guard')));
        if (o) void openGuardModal(o);
      };
    });

    const copySettingsBtn = document.getElementById('copyInlineSettingsGuard');
    if (copySettingsBtn) {
      copySettingsBtn.onclick = () => {
        const sampleOrder = state.orders[0];
        const sampleSlug = (sampleOrder && (sampleOrder.site_slug || slugify(sampleOrder.company || sampleOrder.client_name))) || 'mi-cliente';
        const webOrigin = (window.location && window.location.origin && !window.location.origin.startsWith('file')) ? window.location.origin : 'https://TU-WEB-APPEX';
        copyAdminText(buildInlineGuardScript(sampleSlug, webOrigin), copySettingsBtn);
      };
    }

    const settingsForm = document.getElementById('settingsForm');
    if (settingsForm) {
      settingsForm.onsubmit = async (e) => {
        e.preventDefault();
        const fd = new FormData(settingsForm);
        const payload = {
          id: 1,
          usd_to_ves: Math.max(0.01, Number(fd.get('usd_to_ves')) || state.settings.usd_to_ves),
          eur_to_usd: Math.max(0.1, Number(fd.get('eur_to_usd')) || 1.08),
          rate_date: String(fd.get('rate_date') || '').trim() || '01/01/2027',
          rate_note: String(fd.get('rate_note') || '').trim(),
          pm_bank_code: String(fd.get('pm_bank_code') || '0102').trim(),
          pm_bank_name: String(fd.get('pm_bank_name') || 'Banco de Venezuela').trim(),
          pm_phone: String(fd.get('pm_phone') || '04120230496').trim(),
          pm_id_number: String(fd.get('pm_id_number') || '31647096').trim(),
          updated_at: new Date().toISOString(),
        };
        const { error } = await sb.from('app_settings').upsert([payload], { onConflict: 'id' });
        if (error) { state.error = error.message; render(); return; }
        state.settings = payload;
        toast('Tasa USD→Bs y datos de Pago Móvil actualizados en vivo.');
      };
    }

    document.querySelectorAll('[data-ord-toggle]').forEach((b) => {
      b.onclick = async () => {
        const o = state.orders.find((x) => x.id === Number(b.getAttribute('data-ord-toggle')));
        if (!o) return;
        const disableNow = !o.site_disabled;
        const slug = (o.site_slug || slugify(o.company || o.client_name)).toLowerCase();
        const { data, error } = await sb.from('client_orders').update({
          site_slug: slug,
          site_disabled: disableNow,
          status: disableNow ? 'Suspendida' : 'Concluido',
          updated_at: new Date().toISOString(),
        }).eq('id', o.id).select('id,site_slug,site_disabled');
        if (error || !data || !data.length) {
          state.error = error
            ? 'Error guardando bloqueo en Supabase: ' + error.message
            : 'Supabase rechazó el cambio (0 filas). Verifica que tu correo esté registrado en public.admin_users.';
          render();
          return;
        }
        try {
          await sendNotification({
            user_id: o.user_id, client_email: o.client_email, order_id: o.id,
            title: disableNow ? 'Web deshabilitada por pago pendiente' : 'Web reactivada',
            message: disableNow
              ? 'Ups, lo siento. Tu servicio "' + o.service_name + '" ha sido deshabilitado. Para reactivarlo, inicia sesión en nuestra web y contacta al soporte técnico desde el menú.'
              : 'Confirmamos tu estado al día: tu web "' + o.service_name + '" ya está activa nuevamente.',
            kind: disableNow ? 'warn' : 'success',
          });
        } catch {}
        const verify = await sb.rpc('get_site_status', { p_slug: slug });
        const confirmed = verify && verify.data && (verify.data.is_locked || verify.data.site_disabled);
        await loadAll();
        if (disableNow && !confirmed) {
          state.error = 'Se guardó, pero get_site_status aún no devolvió is_locked: true para "' + slug + '". Revisa el slug en el botón Web.';
          render();
        } else {
          toast(
            disableNow
              ? 'BLOQUEO CONFIRMADO para "' + slug + '". Pruébalo en index.html?site_slug=' + slug
              : 'Web "' + slug + '" reactivada correctamente.',
          );
        }
      };
    });

    // Resumen range filters & monthly cleanup button
    document.querySelectorAll('[data-res-range]').forEach((b) => {
      b.onclick = () => {
        state.resumenRange = b.getAttribute('data-res-range') || 'month';
        render();
      };
    });

    const cleanupBtn = document.getElementById('cleanupOldOrdersBtn');
    if (cleanupBtn) {
      cleanupBtn.onclick = () => {
        openModal({
          title: 'Limpiar solicitudes (+30 días)',
          desc: 'Libera espacio en la base de datos de forma segura.',
          size: 'sm',
          bodyHtml: `<p style="font-size:0.9rem;line-height:1.55;">Se eliminarán las solicitudes con más de <strong>30 días</strong> que estén marcadas como <strong>Finalizado / Cancelado</strong> o sean consultas de contacto sin servicio activo. Las suscripciones activas y bloqueadas NO se borran.</p>`,
          footHtml: `
            <button type="button" class="btn btn-outline btn-sm" id="clCancel">Cancelar</button>
            <button type="button" class="btn btn-danger btn-sm" id="clConfirm">Ejecutar limpieza</button>`,
        });
        document.getElementById('clCancel').onclick = closeModal;
        document.getElementById('clConfirm').onclick = async () => {
          closeModal();
          if (!state.v5Missing) {
            const { data, error } = await sb.rpc('cleanup_old_orders', { p_days: 30 });
            if (error) { state.error = error.message; render(); return; }
            await loadAll();
            toast('Limpieza completada: ' + (Number(data) || 0) + ' solicitud(es) eliminada(s).');
          } else {
            const cutoff = new Date(Date.now() - 30 * 86400000).toISOString();
            const { data, error } = await sb.from('client_orders').delete().lt('created_at', cutoff).in('status', ['Finalizado', 'Cancelado', 'Completado']).eq('site_disabled', false).select('id');
            if (error) { state.error = error.message; render(); return; }
            await loadAll();
            toast('Limpieza completada: ' + ((data && data.length) || 0) + ' solicitud(es) eliminada(s).');
          }
        };
      };
    }

    // Order Details & Finalize/Delete modals
    document.querySelectorAll('[data-ord-detail]').forEach((b) => {
      b.onclick = () => {
        const o = state.orders.find((x) => x.id === Number(b.getAttribute('data-ord-detail')));
        if (!o) return;
        openModal({
          title: 'Detalles del servicio',
          desc: o.service_name + ' · ID #' + o.id,
          size: 'md',
          bodyHtml: `
            <div style="display:flex;flex-direction:column;gap:8px;font-size:0.9rem;line-height:1.55;">
              <div><strong>Cliente:</strong> ${esc(o.client_name)} (${esc(o.client_email)})</div>
              <div><strong>Teléfono:</strong> ${esc(o.phone || '—')} · <strong>Cédula/RIF:</strong> ${esc(o.doc_id || '—')}</div>
              <div><strong>Marca / Empresa:</strong> ${esc(o.company || '—')}</div>
              <div><strong>Estado:</strong> ${o.site_disabled ? 'Deshabilitada (bloqueada)' : esc(o.status)}</div>
              <div><strong>Monto mensual / base:</strong> $${resolveOrderBasePrice(o).toFixed(2)} USD · <strong>Saldo a favor:</strong> $${Number(o.balance_usd || 0).toFixed(2)} USD</div>
              <div><strong>Referencia Pago Móvil:</strong> ${esc(o.payment_ref || '—')}</div>
              <div><strong>Creada:</strong> ${esc(fmtDate(o.created_at))} · <strong>Entregada:</strong> ${esc(fmtDate(o.completed_at))}</div>
              <div><strong>Vence:</strong> ${esc(fmtDate(o.due_at))} · <strong>Fin de gracia:</strong> ${esc(fmtDate(o.grace_until))}</div>
              <div><strong>Slug:</strong> <code>${esc(o.site_slug || '—')}</code> ${safeUrl(o.site_url) ? `· <a href="${esc(safeUrl(o.site_url))}" target="_blank" rel="noopener noreferrer" style="color:var(--adm-accent);">Abrir web ↗</a>` : ''}</div>
              <div style="margin-top:6px;padding:12px;border-radius:10px;background:var(--adm-surface-2);border:1px solid var(--adm-border);">
                <strong>Notas / Especificaciones:</strong><br/>${esc(o.details || 'Sin notas adicionales.')}
              </div>
            </div>`,
          footHtml: `<button type="button" class="btn btn-primary btn-sm" id="odClose">Cerrar</button>`,
        });
        document.getElementById('odClose').onclick = closeModal;
      };
    });

    document.querySelectorAll('[data-ord-end]').forEach((b) => {
      b.onclick = () => {
        const o = state.orders.find((x) => x.id === Number(b.getAttribute('data-ord-end')));
        if (!o) return;
        openModal({
          title: 'Finalizar o eliminar servicio',
          desc: o.client_name + ' · ' + o.service_name,
          size: 'sm',
          bodyHtml: `<p style="font-size:0.9rem;line-height:1.55;">Puedes marcar este servicio como <strong>Finalizado</strong> (conserva historial para limpieza mensual) o <strong>Eliminarlo definitivamente</strong> de Supabase para liberar espacio.</p>`,
          footHtml: `
            <button type="button" class="btn btn-outline btn-sm" id="oeCancel">Cancelar</button>
            <button type="button" class="btn btn-primary btn-sm" id="oeFinish">Finalizar servicio</button>
            <button type="button" class="btn btn-danger btn-sm" id="oeDelete">Eliminar ahora</button>`,
        });
        document.getElementById('oeCancel').onclick = closeModal;
        document.getElementById('oeFinish').onclick = async () => {
          const { data, error } = await sb.from('client_orders').update({
            status: 'Finalizado',
            site_disabled: false,
            updated_at: new Date().toISOString(),
          }).eq('id', o.id).select('id');
          closeModal();
          if (error || !data || !data.length) {
            state.error = error ? error.message : 'No se pudo finalizar el servicio.';
            render();
            return;
          }
          await loadAll();
          toast('Servicio marcado como Finalizado.');
        };
        document.getElementById('oeDelete').onclick = async () => {
          const { data, error } = await sb.from('client_orders').delete().eq('id', o.id).select('id');
          closeModal();
          if (error || !data || !data.length) {
            state.error = error ? error.message : 'No se pudo eliminar la solicitud.';
            render();
            return;
          }
          await loadAll();
          toast('Solicitud eliminada de la base de datos.');
        };
      };
    });

    // Client account management (Ver/Editar, Contraseña, Notificar, Eliminar)
    document.querySelectorAll('[data-acc-edit]').forEach((b) => {
      b.onclick = () => {
        const a = state.accounts.find((x) => x.id === Number(b.getAttribute('data-acc-edit')));
        if (!a) return;
        openModal({
          title: 'Verificar / Editar cliente',
          desc: a.email,
          size: 'sm',
          bodyHtml: `
            <form id="accEditForm" style="display:flex;flex-direction:column;gap:10px;">
              <div class="field"><label>Nombre completo</label><input name="full_name" class="input" value="${esc(a.full_name || '')}" /></div>
              <div class="field"><label>Correo</label><input name="email" type="email" class="input" value="${esc(a.email || '')}" /></div>
              <div class="field"><label>Teléfono</label><input name="phone" class="input tabular" value="${esc(a.phone || '')}" /></div>
              <div class="field"><label>Marca / Empresa</label><input name="company" class="input" value="${esc(a.company || '')}" /></div>
              <div class="field"><label>Cédula / RIF</label><input name="doc_id" class="input tabular" value="${esc(a.doc_id || '')}" /></div>
              <div class="field"><label>Dirección</label><input name="address" class="input" value="${esc(a.address || '')}" /></div>
              <button type="submit" class="btn btn-primary btn-full">Guardar datos verificados</button>
            </form>`,
        });
        document.getElementById('accEditForm').onsubmit = async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const { data, error } = await sb.from('client_accounts').update({
            full_name: String(fd.get('full_name') || '').trim(),
            email: String(fd.get('email') || '').trim(),
            phone: String(fd.get('phone') || '').trim(),
            company: String(fd.get('company') || '').trim(),
            doc_id: String(fd.get('doc_id') || '').trim(),
            address: String(fd.get('address') || '').trim(),
            updated_at: new Date().toISOString(),
          }).eq('id', a.id).select('id');
          closeModal();
          if (error || !data || !data.length) {
            state.error = error ? error.message : 'No se pudo actualizar el cliente.';
            render();
            return;
          }
          await loadAll();
          toast('Datos del cliente actualizados.');
        };
      };
    });

    document.querySelectorAll('[data-acc-pass]').forEach((b) => {
      b.onclick = () => {
        const a = state.accounts.find((x) => x.id === Number(b.getAttribute('data-acc-pass')));
        if (!a) return;
        const resetRedirect = (window.location && window.location.origin && !window.location.origin.startsWith('file'))
          ? window.location.origin + '/index.html'
          : undefined;
        openModal({
          title: 'Gestión de contraseña',
          desc: a.full_name + ' · ' + a.email,
          size: 'sm',
          bodyHtml: `
            <div style="display:flex;flex-direction:column;gap:12px;font-size:0.88rem;line-height:1.55;">
              <p><strong>Opción 1 (Recomendada):</strong> envía al cliente un enlace oficial de Supabase para que cree su nueva contraseña de forma segura.</p>
              <button type="button" class="btn btn-primary btn-full" id="sendPwdResetBtn">Enviar correo para cambiar contraseña</button>
              <div id="pwdResetMsg"></div>
              <div style="border-top:1px solid var(--adm-border);padding-top:10px;">
                <p><strong>Opción 2 (Cambio manual forzado):</strong> por seguridad, las contraseñas no se pueden ver ni sobrescribir desde el navegador. Si el cliente perdió acceso a su correo, cámbiala directamente en <strong>Supabase → Authentication → Users → ${esc(a.email)}</strong>.</p>
              </div>
            </div>`,
          footHtml: `<button type="button" class="btn btn-outline btn-sm" id="pwdCloseBtn">Cerrar</button>`,
        });
        document.getElementById('pwdCloseBtn').onclick = closeModal;
        document.getElementById('sendPwdResetBtn').onclick = async () => {
          const msg = document.getElementById('pwdResetMsg');
          const { error } = await sb.auth.resetPasswordForEmail(a.email, resetRedirect ? { redirectTo: resetRedirect } : undefined);
          msg.innerHTML = error
            ? `<div class="alert alert-error">${esc(error.message)}</div>`
            : `<div class="alert alert-ok">Correo de cambio de contraseña enviado a <strong>${esc(a.email)}</strong>.</div>`;
        };
      };
    });

    document.querySelectorAll('[data-acc-del]').forEach((b) => {
      b.onclick = () => {
        const a = state.accounts.find((x) => x.id === Number(b.getAttribute('data-acc-del')));
        if (!a) return;
        openModal({
          title: 'Eliminar usuario',
          desc: a.email,
          size: 'sm',
          bodyHtml: `<p style="font-size:0.9rem;line-height:1.55;">¿Confirmas eliminar el registro de <strong>${esc(a.full_name || a.email)}</strong> de la lista de clientes? Para eliminar también sus credenciales de acceso definitivamente, hazlo en <strong>Supabase → Authentication → Users</strong>.</p>`,
          footHtml: `
            <button type="button" class="btn btn-outline btn-sm" id="adCancel">Cancelar</button>
            <button type="button" class="btn btn-danger btn-sm" id="adConfirm">Eliminar cliente</button>`,
        });
        document.getElementById('adCancel').onclick = closeModal;
        document.getElementById('adConfirm').onclick = async () => {
          const { data, error } = await sb.from('client_accounts').delete().eq('id', a.id).select('id');
          closeModal();
          if (error || !data || !data.length) {
            state.error = error ? error.message : 'No se pudo eliminar el usuario.';
            render();
            return;
          }
          await loadAll();
          toast('Cliente eliminado del dashboard.');
        };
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

    const addBlogBtn = document.getElementById('addBlogBtn');
    if (addBlogBtn) addBlogBtn.onclick = () => openBlogModal(null);
    document.querySelectorAll('[data-edit-blog]').forEach((b) => {
      b.onclick = () => openBlogModal(state.blog.find((p) => p.id === Number(b.getAttribute('data-edit-blog'))));
    });
    document.querySelectorAll('[data-del-blog]').forEach((b) => {
      b.onclick = async () => {
        const bid = Number(b.getAttribute('data-del-blog'));
        const { data: delRows, error: delErr } = await sb.from('blog_posts').delete().eq('id', bid).select('id');
        if (delErr || !delRows || !delRows.length) {
          state.error = delErr ? delErr.message : 'No se pudo eliminar el artículo (revisa permisos en public.admin_users).';
          render();
          return;
        }
        await loadAll();
        toast('Artículo eliminado del Blog.');
      };
    });

    // Payment verification handlers (Pagos tab + doble pago automático + borrado de captura)
    document.querySelectorAll('[data-view-receipt]').forEach((img) => {
      img.onclick = () => {
        const p = state.payments.find((x) => x.id === Number(img.getAttribute('data-view-receipt')));
        if (!p || !p.receipt_url) return;
        openModal({
          title: 'Comprobante · Ref. ' + p.payment_ref,
          desc: (p.client_name || p.client_email) + ' · ' + (p.service_name || '') + ' · $' + Number(p.amount_usd || 0).toFixed(2) + ' USD (Bs. ' + Number(p.amount_ves || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ')',
          size: 'lg',
          bodyHtml: `<img src="${esc(safeUrl(p.receipt_url, true))}" alt="Comprobante" class="receipt-preview-lg" />`,
          footHtml: `<button type="button" class="btn btn-primary btn-sm" id="rcCloseBtn">Cerrar</button>`,
        });
        document.getElementById('rcCloseBtn').onclick = closeModal;
      };
    });

    document.querySelectorAll('[data-pay-approve]').forEach((b) => {
      b.onclick = () => {
        const p = state.payments.find((x) => x.id === Number(b.getAttribute('data-pay-approve')));
        if (!p) return;
        const linkedOrder = p.order_id ? state.orders.find((x) => x.id === p.order_id) : null;
        const resolvedBase = linkedOrder ? resolveOrderBasePrice(linkedOrder) : 0;
        const planPrice = resolvedBase > 0 ? resolvedBase : Math.max(1, Number(p.amount_usd || 5));
        const paidUsd = Number(p.amount_usd || 0);
        const monthsCredited = paidUsd + 0.01 >= planPrice ? Math.floor((paidUsd + 0.01) / planPrice) : 0;
        const daysCredited = monthsCredited * 30;
        const excessUsd = Math.max(0, Number((paidUsd - monthsCredited * planPrice).toFixed(2)));

        const baseMs = (linkedOrder && linkedOrder.due_at && new Date(linkedOrder.due_at).getTime() > Date.now())
          ? new Date(linkedOrder.due_at).getTime()
          : Date.now();
        const newDue = new Date(baseMs + daysCredited * 86400000);
        const newGrace = new Date(newDue.getTime() + 5 * 86400000);

        openModal({
          title: 'Confirmar verificación de pago',
          desc: (p.client_name || p.client_email) + ' · Ref. ' + p.payment_ref,
          size: 'sm',
          bodyHtml: `
            <div style="display:flex;flex-direction:column;gap:12px;font-size:0.88rem;line-height:1.55;">
              <div class="alert alert-info">
                Pago recibido: <strong>$${paidUsd.toFixed(2)} USD</strong> (<strong>Bs. ${Number(p.amount_ves || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>)<br/>
                Plan base: $${planPrice.toFixed(2)}/mes → <strong>${monthsCredited} mes(es) = +${daysCredited} días</strong>${excessUsd > 0 ? `<br/>Excedente al saldo a favor: <strong>+$${excessUsd.toFixed(2)} USD</strong>` : ''}${linkedOrder ? `<br/>Nuevo vencimiento: <strong>${fmtDate(newDue)}</strong> (+5 días de gracia)` : ''}
              </div>
              <label class="checkbox-row">
                <input type="checkbox" id="chkDelReceipt" checked />
                <span>Eliminar la imagen del comprobante después de guardar el dinero en la base de datos (libera espacio).</span>
              </label>
            </div>`,
          footHtml: `
            <button type="button" class="btn btn-outline btn-sm" id="pvCancel">Cancelar</button>
            <button type="button" class="btn btn-primary btn-sm" id="pvConfirm">Confirmar y acreditar</button>`,
        });
        document.getElementById('pvCancel').onclick = closeModal;
        document.getElementById('pvConfirm').onclick = async () => {
          const deleteImg = Boolean(document.getElementById('chkDelReceipt') && document.getElementById('chkDelReceipt').checked);
          const now = new Date();
          closeModal();

          // 0. Preferir verificación atómica en el servidor (schema_v6_security.sql)
          try {
            const { data: rpcRes, error: rpcErr } = await sb.rpc('verify_payment_report', {
              p_payment_id: p.id,
              p_delete_receipt: deleteImg,
            });
            if (!rpcErr && rpcRes && rpcRes.ok) {
              const rDays = Number(rpcRes.days_credited || 0);
              const rExcess = Number(rpcRes.excess_usd || 0);
              const rDue = rpcRes.due_at ? fmtDate(rpcRes.due_at) : fmtDate(newDue);
              try {
                await sendNotification({
                  user_id: p.user_id,
                  client_email: p.client_email,
                  order_id: p.order_id || null,
                  title: 'Pago verificado · ' + (rDays > 0 ? '+' + rDays + ' días' : 'Saldo acreditado'),
                  message: 'Verificamos tu Pago Móvil (Ref. ' + p.payment_ref + '). Se acreditaron ' + rDays + ' día(s)' + (rExcess > 0 ? ' y $' + rExcess.toFixed(2) + ' USD de saldo a favor' : '') + ' en "' + (p.service_name || '') + '". Nuevo vencimiento: ' + rDue + '.',
                  kind: 'success',
                });
              } catch {}
              await loadAll();
              toast('Pago verificado en el servidor: +' + rDays + ' días acreditados' + (deleteImg ? ' (imagen eliminada).' : '.'));
              return;
            }
            if (rpcErr && !/function public\.verify_payment_report/i.test(rpcErr.message || '') && !/Could not find the function/i.test(rpcErr.message || '')) {
              state.error = 'No se pudo verificar el pago: ' + rpcErr.message;
              render();
              return;
            }
          } catch {}

          // Respaldo mientras se ejecuta schema_v6_security.sql
          if (!state.v5Missing) {
            const { error: revErr } = await sb.from('revenue_ledger').insert([{
              payment_report_id: p.id,
              order_id: p.order_id || null,
              client_email: p.client_email || '',
              client_name: p.client_name || '',
              service_name: p.service_name || '',
              payment_ref: p.payment_ref || '',
              amount_usd: paidUsd,
              amount_ves: Number(p.amount_ves || 0),
              usd_rate: Number(p.usd_rate || state.settings.usd_to_ves || 0),
              months_credited: monthsCredited,
              days_credited: daysCredited,
              recorded_at: now.toISOString(),
            }]);
            if (revErr) {
              state.error = 'No se pudo registrar el ingreso en revenue_ledger (la captura no fue borrada): ' + revErr.message;
              render();
              return;
            }
          }

          // 2. Actualizar reporte de pago (y borrar imagen si fue seleccionado)
          const updPay = {
            status: 'Verificado',
            reviewed_at: now.toISOString(),
          };
          if (!state.v5Missing) {
            updPay.months_credited = monthsCredited;
            updPay.days_credited = daysCredited;
            if (deleteImg) {
              updPay.receipt_url = '';
              updPay.receipt_deleted = true;
            }
          } else if (deleteImg) {
            updPay.receipt_url = '';
          }

          const { data: pUpd, error: pErr } = await sb.from('payment_reports').update(updPay).eq('id', p.id).select('id');
          if (pErr || !pUpd || !pUpd.length) {
            state.error = pErr ? pErr.message : 'No se pudo verificar el pago (revisa public.admin_users).';
            render();
            return;
          }

          // 3. Activar servicio, sumar días por doble/triple pago y acreditar excedente al saldo
          if (p.order_id && linkedOrder) {
            const ordUpd = {
              site_disabled: false,
              status: 'Concluido',
              payment_ref: p.payment_ref,
              updated_at: now.toISOString(),
            };
            if (daysCredited > 0) {
              if (!linkedOrder.completed_at) ordUpd.completed_at = now.toISOString();
              ordUpd.due_at = newDue.toISOString();
              ordUpd.grace_until = newGrace.toISOString();
            }
            if (!state.v5Missing && excessUsd > 0) {
              ordUpd.balance_usd = Number((Number(linkedOrder.balance_usd || 0) + excessUsd).toFixed(2));
            }
            await sb.from('client_orders').update(ordUpd).eq('id', p.order_id);
          }

          try {
            await sendNotification({
              user_id: p.user_id,
              client_email: p.client_email,
              order_id: p.order_id || null,
              title: 'Pago verificado · ' + (daysCredited > 0 ? '+' + daysCredited + ' días' : 'Saldo acreditado'),
              message: 'Verificamos tu Pago Móvil (Ref. ' + p.payment_ref + '). Se acreditaron ' + daysCredited + ' día(s)' + (excessUsd > 0 ? ' y $' + excessUsd.toFixed(2) + ' USD de saldo a favor' : '') + ' en "' + (p.service_name || '') + '". Nuevo vencimiento: ' + fmtDate(newDue) + '.',
              kind: 'success',
            });
          } catch {}

          await loadAll();
          toast('Pago verificado: +' + daysCredited + ' días acreditados y registrado en ingresos' + (deleteImg ? ' (imagen eliminada).' : '.'));
        };
      };
    });

    document.querySelectorAll('[data-pay-del-img]').forEach((b) => {
      b.onclick = async () => {
        const p = state.payments.find((x) => x.id === Number(b.getAttribute('data-pay-del-img')));
        if (!p) return;
        const upd = { receipt_url: '' };
        if (!state.v5Missing) upd.receipt_deleted = true;
        const { error } = await sb.from('payment_reports').update(upd).eq('id', p.id);
        if (error) { state.error = error.message; render(); return; }
        await loadAll();
        toast('Captura eliminada. El ingreso permanece guardado.');
      };
    });

    document.querySelectorAll('[data-pay-reject]').forEach((b) => {
      b.onclick = async () => {
        const p = state.payments.find((x) => x.id === Number(b.getAttribute('data-pay-reject')));
        if (!p) return;
        const { data: pUpd, error: pErr } = await sb.from('payment_reports').update({
          status: 'Rechazado',
          reviewed_at: new Date().toISOString(),
        }).eq('id', p.id).select('id');
        if (pErr || !pUpd || !pUpd.length) {
          state.error = pErr ? pErr.message : 'No se pudo rechazar el pago.';
          render();
          return;
        }
        try {
          await sendNotification({
            user_id: p.user_id,
            client_email: p.client_email,
            order_id: p.order_id || null,
            title: 'Pago no verificado',
            message: 'No pudimos confirmar tu referencia ' + p.payment_ref + '. Por favor revisa el comprobante y vuelve a enviarlo desde Pagos o Soporte Técnico.',
            kind: 'warn',
          });
        } catch {}
        await loadAll();
        toast('Pago marcado como rechazado y cliente notificado.');
      };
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
      const allowed = await verifyAdminAccess();
      if (!allowed) {
        state.user = null;
        renderAccessDenied(data.session.user.email || '');
        return;
      }
      state.user = data.session.user;
      await loadAll();
    } else {
      renderLogin();
    }
  })();
})();
