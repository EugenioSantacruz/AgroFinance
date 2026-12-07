export const APP_CONFIG = {
  APP_NAME: 'AgroFinance PY',
  SUBTITLE: 'Control Simple de Stock & Mercadería',
  /**
   * Modo simplificado: muestra solo el módulo de Stock en el menú
   * manteniendo las pantallas financieras listas para habilitar más adelante.
   */
  STOCK_ONLY_MODE: true,
  GAS_URL: process.env.EXPO_PUBLIC_GAS_URL || '',
  MASTER_PIN: process.env.EXPO_PUBLIC_MASTER_PIN || '246810',
  DEFAULT_LOCALE: 'es-PY',
  DEFAULT_EXCHANGE_RATE: 7835,
  STORAGE_KEYS: {
    THEME_MODE: '@agrofinance:theme_mode',
    PRIVACY_MASK: '@agrofinance:privacy_mask',
    ACTIVE_CAMPANA: '@agrofinance:active_campana',
    ACTIVE_AMBITO: '@agrofinance:active_ambito',
    DISPLAY_CURRENCY: '@agrofinance:display_currency',
    WEBAUTHN_CREDENTIAL_ID: '@agrofinance:webauthn_cred_id',
    PIN_ENABLED: '@agrofinance:pin_enabled',
    REMEMBER_DEVICE_UNTIL: '@agrofinance:remember_device_until',
    LAST_ACCOUNT_ID: '@agrofinance:last_account_id',
    MOCK_STATE_CACHE: '@agrofinance:mock_state_v2',
    STOCK_STATE_CACHE: '@agrofinance:stock_state_v1',
  },
} as const;
