const prisma = require('../utils/db');
const { isAdminRole } = require('../utils/userDto');

const DEFAULT_NOTIFICATION_PREFERENCES = {
  bookingAlerts: true,
  paymentAlerts: true,
  supportAlerts: true,
  housekeepingAlerts: true,
};

const SUPPORTED_CURRENCIES = new Set(['USD', 'VND', 'EUR']);
const SUPPORTED_LANGUAGES = new Set(['en-US', 'vi-VN']);

const USER_SETTING_FIELDS = [
  'HotelName',
  'Email',
  'Phone',
  'Address',
  'Theme',
  'DefaultRoomPrice',
];

const getAuthenticatedUserId = (req) => {
  // authMiddleware sets both: req.user.userId and req.user.UserID
  const userId = Number(req.user?.userId ?? req.user?.UserID ?? req.user?.id);
  return Number.isInteger(userId) && userId > 0 ? userId : null;
};

const hasOwnDefinedValue = (source, key) => (
  source &&
  typeof source === 'object' &&
  Object.prototype.hasOwnProperty.call(source, key) &&
  source[key] !== undefined
);

const containsProtectedSettingsFields = (body) => {
  const protectedRootFields = [
    'hotelName',
    'HotelName',
    'email',
    'Email',
    'phone',
    'Phone',
    'address',
    'Address',
    'defaultBaseRate',
    'defaultRoomPrice',
    'DefaultRoomPrice',
  ];

  return protectedRootFields.some((field) => hasOwnDefinedValue(body, field)) ||
    hasOwnDefinedValue(body?.profile, 'hotelName') ||
    hasOwnDefinedValue(body?.profile, 'email') ||
    hasOwnDefinedValue(body?.profile, 'phone') ||
    hasOwnDefinedValue(body?.profile, 'address');
};

const parseJsonObject = (value) => {
  if (!value) return {};
  if (typeof value === 'object' && !Array.isArray(value)) return value;
  if (typeof value !== 'string') return {};

  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
};

const normalizeNotificationPreferences = (value) => {
  const parsed = parseJsonObject(value);

  return {
    bookingAlerts: Boolean(parsed.bookingAlerts ?? parsed.booking ?? DEFAULT_NOTIFICATION_PREFERENCES.bookingAlerts),
    paymentAlerts: Boolean(parsed.paymentAlerts ?? parsed.payment ?? DEFAULT_NOTIFICATION_PREFERENCES.paymentAlerts),
    supportAlerts: Boolean(parsed.supportAlerts ?? parsed.support ?? DEFAULT_NOTIFICATION_PREFERENCES.supportAlerts),
    housekeepingAlerts: Boolean(
      parsed.housekeepingAlerts ?? parsed.housekeeping ?? parsed.maintenance ?? DEFAULT_NOTIFICATION_PREFERENCES.housekeepingAlerts
    ),
  };
};

const normalizeCurrency = (value) => {
  const currency = String(value || 'USD').trim().toUpperCase();
  return SUPPORTED_CURRENCIES.has(currency) ? currency : 'USD';
};

const parseSupportedLanguage = (value) => {
  const language = String(value || '').trim().toLowerCase();
  if (language === 'vi' || language === 'vi-vn') return 'vi-VN';
  if (language === 'en' || language === 'en-us') return 'en-US';
  return null;
};

const normalizeLanguage = (value) => {
  const supportedLanguage = parseSupportedLanguage(value);
  if (supportedLanguage) return supportedLanguage;
  return 'en-US';
};

const formatSettings = (settingsRow) => {
  const notifications = normalizeNotificationPreferences(settingsRow.Notifications);
  const currency = normalizeCurrency(settingsRow.Currency);
  const language = normalizeLanguage(settingsRow.Language);

  // Map Prisma columns to the frontend-required semantic names,
  // while still including existing columns for compatibility.
  return {
    ...settingsRow,
    Currency: currency,
    Language: language,
    // Required by task
    baseCurrency: currency,
    defaultBaseRate: settingsRow.DefaultRoomPrice,
    notificationPreferences: notifications,

    // Regional preferences (based on existing columns)
    regionalPreferences: {
      currency,
      language,
      theme: settingsRow.Theme,
    },

    // Profile/security (not modeled separately in DB; include existing profile fields)
    profile: {
      hotelName: settingsRow.HotelName,
      email: settingsRow.Email,
      phone: settingsRow.Phone,
      address: settingsRow.Address,
    },

    // Keep legacy shape used by current UI
    Notifications: notifications,
  };
};

const getTemplateSettings = () =>
  prisma.settings.findFirst({
    where: { UserID: null },
    orderBy: { SettingID: 'asc' },
  });

const buildInitialUserSettings = async (userId) => {
  const template = await getTemplateSettings();

  const data = {
    UserID: userId,
    Currency: 'USD',
    Language: 'en-US',
    Notifications: JSON.stringify(normalizeNotificationPreferences(template?.Notifications)),
  };

  if (!template) return data;

  USER_SETTING_FIELDS.forEach((field) => {
    if (template[field] !== undefined && template[field] !== null) data[field] = template[field];
  });

  return data;
};

const getOrCreateUserSettings = async (userId) => {
  let settings = await prisma.settings.findUnique({ where: { UserID: userId } });
  if (!settings) {
    settings = await prisma.settings.create({ data: await buildInitialUserSettings(userId) });
  }
  return settings;
};

const getMySettings = async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, error: 'Unauthorized', message: 'Authentication is required' });
    }

    const settings = await getOrCreateUserSettings(userId);

    return res.json({
      success: true,
      settings: formatSettings(settings),
    });
  } catch (error) {
    console.error('getMySettings error:', error);
    return res.status(500).json({ success: false, error: 'InternalServerError', message: 'Failed to load settings' });
  }
};

const updateMySettings = async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, error: 'Unauthorized', message: 'Authentication is required' });
    }

    const body = req.body || {};
    const dataToUpdate = {};
    const isAdmin = isAdminRole(req.user?.role);

    if (!isAdmin && containsProtectedSettingsFields(body)) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden',
        message: 'Hotel configuration and room defaults can only be updated by an administrator',
      });
    }

    // Accept both semantic + legacy keys from the existing UI
    const hotelName = body.hotelName ?? body.HotelName ?? body.profile?.hotelName;
    const email = body.email ?? body.Email ?? body.profile?.email;
    const phone = body.phone ?? body.Phone ?? body.profile?.phone;
    const address = body.address ?? body.Address ?? body.profile?.address;

    const currency = body.baseCurrency ?? body.currency ?? body.Currency;
    const language = body.language ?? body.Language ?? body.regionalPreferences?.language;
    const theme = body.theme ?? body.Theme ?? body.regionalPreferences?.theme;

    const defaultBaseRate = body.defaultBaseRate ?? body.defaultRoomPrice ?? body.DefaultRoomPrice;

    // notification preferences from UI: settings.Notifications
    const notifications = body.notificationPreferences ?? body.notifications ?? body.Notifications;

    if (isAdmin && hotelName !== undefined) dataToUpdate.HotelName = String(hotelName).trim();
    if (isAdmin && email !== undefined) dataToUpdate.Email = String(email).trim();
    if (isAdmin && phone !== undefined) dataToUpdate.Phone = String(phone).trim();
    if (isAdmin && address !== undefined) dataToUpdate.Address = String(address).trim();

    if (currency !== undefined) {
      const normalizedCurrency = String(currency).trim().toUpperCase();
      if (!SUPPORTED_CURRENCIES.has(normalizedCurrency)) {
        return res.status(400).json({
          success: false,
          error: 'ValidationError',
          message: 'Currency must be USD, VND, or EUR',
        });
      }
      dataToUpdate.Currency = normalizedCurrency;
    }
    if (language !== undefined) {
      const normalizedLanguage = parseSupportedLanguage(language);
      if (!normalizedLanguage || !SUPPORTED_LANGUAGES.has(normalizedLanguage)) {
        return res.status(400).json({
          success: false,
          error: 'ValidationError',
          message: 'Language must be en-US or vi-VN',
        });
      }
      dataToUpdate.Language = normalizedLanguage;
    }
    if (theme !== undefined) dataToUpdate.Theme = String(theme).trim() || 'light';

    if (isAdmin && defaultBaseRate !== undefined) {
      const parsedPrice = Number(defaultBaseRate);

      // Requirement: DefaultRoomPrice/defaultBaseRate must be > 0
      if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
        return res.status(400).json({
          success: false,
          error: 'ValidationError',
          message: 'Default base rate must be a positive number (> 0)',
        });
      }

      dataToUpdate.DefaultRoomPrice = parsedPrice;
    }

    if (notifications !== undefined) {
      dataToUpdate.Notifications = JSON.stringify(normalizeNotificationPreferences(notifications));
    }

    const currentSettings = await getOrCreateUserSettings(userId);

    const updatedSettings =
      Object.keys(dataToUpdate).length > 0
        ? await prisma.settings.update({
            where: { SettingID: currentSettings.SettingID },
            data: dataToUpdate,
          })
        : currentSettings;

    return res.json({
      success: true,
      settings: formatSettings(updatedSettings),
    });
  } catch (error) {
    // Log the real backend/Prisma error in terminal logs (no sensitive payload)
    const userId = getAuthenticatedUserId(req);
    console.error('updateMySettings error:', {
      userId,
      name: error?.name,
      code: error?.code,
      message: error?.message,
      stack: error?.stack,
      meta: error?.meta,
    });

    return res.status(500).json({
      success: false,
      error: error?.code || error?.name || 'InternalServerError',
      message: error?.message || 'Failed to save settings',
    });
  }
};

module.exports = {
  getMySettings,
  updateMySettings,
};
