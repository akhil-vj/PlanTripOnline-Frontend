const PROFILE_KEY = 'userProfile';

export function saveUserProfile(user = {}, fallbackLoginId = '') {
  const fullName = user.full_name || user.name || localStorage.getItem('userName') || fallbackLoginId || '';
  const parts = String(fullName).trim().split(/\s+/).filter(Boolean);
  const firstName = user.first_name || parts[0] || '';
  const lastName = user.last_name || (parts.length > 1 ? parts.slice(1).join(' ') : '');
  const email = user.email || localStorage.getItem('userEmail') || (String(fallbackLoginId).includes('@') ? fallbackLoginId : '');
  const phone = user.phone || user.telephone || user.mobile || '';
  const whatsapp = user.whatsapp || phone || '';
  const countryCode = user.country_code || '+91';
  const nationality = user.nationality || 'India';

  const profile = {
    fullName,
    firstName,
    lastName,
    email,
    phone,
    whatsapp,
    countryCode,
    nationality,
  };
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  return profile;
}

export function getLoggedInUserProfile() {
  const token = localStorage.getItem('token');
  if (!token) return null;

  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        fullName: parsed.fullName || localStorage.getItem('userName') || '',
        firstName: parsed.firstName || '',
        lastName: parsed.lastName || '',
        email: parsed.email || localStorage.getItem('userEmail') || '',
        phone: parsed.phone || '',
        whatsapp: parsed.whatsapp || parsed.phone || '',
        countryCode: parsed.countryCode || '+91',
        nationality: parsed.nationality || 'India',
      };
    }
  } catch {
    // ignore parse errors and fall back to individual keys
  }

  const fullName = localStorage.getItem('userName') || '';
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const email = localStorage.getItem('userEmail') || '';
  return {
    fullName,
    firstName: parts[0] || '',
    lastName: parts.length > 1 ? parts.slice(1).join(' ') : '',
    email,
    phone: '',
    whatsapp: '',
    countryCode: '+91',
    nationality: 'India',
  };
}

export function clearUserAuth() {
  ['token', 'userRole', 'userName', 'userEmail', PROFILE_KEY].forEach(k => localStorage.removeItem(k));
}
