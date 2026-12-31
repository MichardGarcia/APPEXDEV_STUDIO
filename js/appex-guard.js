/*!
 * Appex Studio Guard v2.0
 * Script universal de bloqueo automático para webs y apps híbridas (WebView / Capacitor).
 * Verifica cada 15 segundos y al volver a la pestaña.
 */
(function () {
  var SUPABASE_URL = 'https://xaxxfounpzuppjozvtmd.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_Ad66NNW91GCFCQ1a1xb0IQ_O9S4JreI';
  var LOCK_ID = 'appex-studio-lock-overlay';
  var STYLE_ID = 'appex-studio-lock-style';
  var POLL_MS = 15 * 1000;

  var scriptEl = document.currentScript || document.querySelector('script[data-appex-slug]');
  var cfg = window.APPEX_GUARD_CONFIG || {};
  var slug = String((scriptEl && scriptEl.getAttribute('data-appex-slug')) || cfg.slug || '').trim().toLowerCase();
  var appexUrl = String((scriptEl && scriptEl.getAttribute('data-appex-url')) || cfg.appexUrl || 'https://appex-studio.netlify.app').trim();
  var sbUrl = String((scriptEl && scriptEl.getAttribute('data-supabase-url')) || cfg.supabaseUrl || SUPABASE_URL).replace(/\/+$/, '');
  var sbKey = String((scriptEl && scriptEl.getAttribute('data-supabase-key')) || cfg.supabaseKey || SUPABASE_KEY).trim();
  var lockObserver = null;

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent =
      '#' + LOCK_ID + '{' +
      'position:fixed;inset:0;width:100vw;height:100vh;z-index:2147483647;' +
      'display:flex;align-items:center;justify-content:center;padding:20px;' +
      'background:rgba(7,17,36,0.62);pointer-events:all;' +
      'backdrop-filter:blur(22px) saturate(120%);' +
      '-webkit-backdrop-filter:blur(22px) saturate(120%);' +
      'font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","Helvetica Neue",Arial,sans-serif;' +
      'box-sizing:border-box;' +
      '}' +
      '#' + LOCK_ID + ' *{box-sizing:border-box;}' +
      '#' + LOCK_ID + ' .apx-lock-card{' +
      'width:min(100%,460px);background:rgba(255,255,255,0.97);color:#1d1d1f;' +
      'border:1px solid rgba(15,23,42,0.12);border-radius:24px;padding:34px 28px;' +
      'text-align:center;box-shadow:0 30px 80px rgba(0,0,0,0.42);' +
      '}' +
      '#' + LOCK_ID + ' .apx-lock-badge{' +
      'width:56px;height:56px;border-radius:16px;margin:0 auto 18px;' +
      'display:flex;align-items:center;justify-content:center;' +
      'background:#eff6ff;color:#1d4ed8;font-size:26px;font-weight:700;' +
      '}' +
      '#' + LOCK_ID + ' h2{' +
      'margin:0 0 12px;font-size:1.38rem;font-weight:700;letter-spacing:-0.025em;line-height:1.25;color:#0b1a33;' +
      '}' +
      '#' + LOCK_ID + ' p{' +
      'margin:0 0 22px;font-size:0.95rem;line-height:1.6;color:#475569;' +
      '}' +
      '#' + LOCK_ID + ' .apx-lock-brand{' +
      'font-size:0.8rem;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;color:#64748b;margin-bottom:10px;' +
      '}' +
      '#' + LOCK_ID + ' .apx-lock-brand span{color:#1d4ed8;}' +
      '#' + LOCK_ID + ' .apx-lock-btn{' +
      'display:inline-flex;align-items:center;justify-content:center;width:100%;' +
      'padding:13px 20px;border-radius:12px;background:#0071e3;color:#fff;' +
      'font-size:0.94rem;font-weight:600;text-decoration:none;border:none;cursor:pointer;' +
      '}' +
      '#' + LOCK_ID + ' .apx-lock-btn:hover{background:#005cc5;}' +
      'html.apx-locked,body.apx-locked{overflow:hidden !important;touch-action:none !important;}';
    (document.head || document.documentElement).appendChild(style);
  }

  function blockKeys(e) {
    if (document.getElementById(LOCK_ID) && e.key !== 'Enter') {
      e.stopPropagation();
    }
  }

  function showLock(data) {
    injectStyles();
    document.documentElement.classList.add('apx-locked');
    if (document.body) document.body.classList.add('apx-locked');
    if (document.getElementById(LOCK_ID)) return data;

    var overlay = document.createElement('div');
    overlay.id = LOCK_ID;
    overlay.setAttribute('role', 'alertdialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Servicio deshabilitado');
    var safeAppexBase = /^https?:\/\//i.test(appexUrl) ? appexUrl.replace(/\/+$/, '') : 'https://appex-studio.netlify.app';
    overlay.innerHTML =
      '<div class="apx-lock-card">' +
      '<div class="apx-lock-brand">Appex <span>Studio</span></div>' +
      '<div class="apx-lock-badge" aria-hidden="true">!</div>' +
      '<h2>Ups, lo siento. Tu servicio ha sido deshabilitado.</h2>' +
      '<p>Para reactivarlo, contáctanos a través de nuestra web iniciando sesión y contactando al soporte técnico desde el menú.</p>' +
      '<a class="apx-lock-btn" href="' + safeAppexBase.replace(/"/g, '&quot;') + '/#/soporte" target="_top" rel="noopener noreferrer">Ir a Soporte Técnico y reactivar</a>' +
      '</div>';

    (document.body || document.documentElement).appendChild(overlay);
    document.addEventListener('keydown', blockKeys, true);

    if (!lockObserver && typeof MutationObserver !== 'undefined') {
      lockObserver = new MutationObserver(function () {
        if (!document.getElementById(LOCK_ID)) {
          (document.body || document.documentElement).appendChild(overlay);
        }
      });
      lockObserver.observe(document.documentElement, { childList: true, subtree: true });
    }
    return data;
  }

  function clearLock() {
    if (lockObserver) {
      lockObserver.disconnect();
      lockObserver = null;
    }
    document.removeEventListener('keydown', blockKeys, true);
    var existing = document.getElementById(LOCK_ID);
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    document.documentElement.classList.remove('apx-locked');
    if (document.body) document.body.classList.remove('apx-locked');
  }

  function check(customSlug) {
    var targetSlug = String(customSlug || slug || '').trim().toLowerCase();
    if (!targetSlug) {
      console.info('[AppexGuard] Falta data-appex-slug.');
      return Promise.resolve({ is_locked: false, error: 'missing_slug' });
    }
    if (!window.fetch) return Promise.resolve({ is_locked: false });
    return fetch(sbUrl + '/rest/v1/rpc/get_site_status', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: sbKey,
        Authorization: 'Bearer ' + sbKey,
      },
      body: JSON.stringify({ p_slug: targetSlug }),
      cache: 'no-store',
    })
      .then(function (r) {
        if (!r.ok) {
          console.info('[AppexGuard] Error HTTP:', r.status);
          return null;
        }
        return r.json();
      })
      .then(function (data) {
        if (!data) return { is_locked: false };
        var graceExpired = Boolean(data.grace_until && Date.now() > new Date(data.grace_until).getTime());
        var locked = Boolean(data.is_locked || data.site_disabled || graceExpired);
        if (locked) showLock(data);
        else clearLock();
        return Object.assign({}, data, { is_locked: locked });
      })
      .catch(function (err) {
        console.info('[AppexGuard] Error de conexión:', err && err.message);
        return { is_locked: false };
      });
  }

  window.AppexGuard = { check: check, showLock: showLock, clearLock: clearLock };

  if (slug) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { check(); });
    } else {
      check();
    }
    setInterval(function () { check(); }, POLL_MS);
    window.addEventListener('focus', function () { check(); });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') check();
    });
  }
})();
