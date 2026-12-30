// Configuración pública de Supabase para Appex Studio.
// Reemplaza estos dos valores con los datos PÚBLICOS de tu proyecto de Supabase
// (Project Settings -> API). NUNCA pongas aquí la clave "service_role" ni tu contraseña.
window.APPEX_CONFIG = {
  supabaseUrl: 'https://xaxxfounpzuppjozvtmd.supabase.co',
  supabaseAnonKey: 'sb_publishable_Ad66NNW91GCFCQ1a1xb0IQ_O9S4JreI',
  storageBucket: 'portfolio-images',
};

window.createSupabaseClient = function () {
  const cfg = window.APPEX_CONFIG || {};
  if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) return null;
  if (!window.supabase || typeof window.supabase.createClient !== 'function') return null;
  return window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
};
