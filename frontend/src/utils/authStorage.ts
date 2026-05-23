export type UserRole = string;

export interface CurrentUser {
  id: number;
  UserID?: number;
  username: string;
  Username?: string;
  email: string;
  Email?: string;
  fullName: string;
  FullName?: string;
  role: UserRole;
  Role?: UserRole;
  avatar: string;
  Avatar?: string;
  dateOfBirth: string | null;
  DateOfBirth?: string | null;
  phoneNumber: string | null;
  PhoneNumber?: string | null;
  identityNumber: string | null;
  IdentityNumber?: string | null;
  address: string | null;
  Address?: string | null;
}

const ACCESS_TOKEN_KEY = 'accessToken';
const USER_ROLE_KEY = 'userRole';
const CURRENT_USER_KEY = 'currentUser';
const LEGACY_PROFILE_KEY = 'dua_leo_user_profile';

export const authStorageKeys = {
  accessToken: ACCESS_TOKEN_KEY,
  userRole: USER_ROLE_KEY,
  currentUser: CURRENT_USER_KEY,
  legacyProfile: LEGACY_PROFILE_KEY,
};

export function normalizeRole(value: unknown): UserRole | null {
  const role = String(value || '').trim().toUpperCase();
  return role || null;
}

export function isAdminRole(value: unknown) {
  return normalizeRole(value) === 'ADMIN';
}

export function isGuestRole(value: unknown) {
  const role = normalizeRole(value);
  return Boolean(role && role !== 'ADMIN');
}

export function normalizeCurrentUser(raw: any): CurrentUser | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }

  const id = Number(raw.id ?? raw.UserID ?? raw.userId);
  const username = String(raw.username ?? raw.Username ?? '').trim();
  const email = String(raw.email ?? raw.Email ?? username).trim();
  const role = normalizeRole(raw.role ?? raw.Role);

  if (!Number.isInteger(id) || id <= 0 || !username || !role) {
    return null;
  }

  const fullName = String(raw.fullName ?? raw.FullName ?? raw.name ?? username).trim();
  const avatar = String(raw.avatar ?? raw.Avatar ?? raw.avatarUrl ?? '').trim();
  const dateOfBirth = String(raw.dateOfBirth ?? raw.DateOfBirth ?? '').trim() || null;
  const phoneNumber = String(raw.phoneNumber ?? raw.PhoneNumber ?? raw.phone ?? '').trim() || null;
  const identityNumber = String(raw.identityNumber ?? raw.IdentityNumber ?? '').trim() || null;
  const address = String(raw.address ?? raw.Address ?? '').trim() || null;

  return {
    id,
    UserID: id,
    username,
    Username: username,
    email: email || username,
    Email: email || username,
    fullName: fullName || username,
    FullName: fullName || username,
    role,
    Role: role,
    avatar,
    Avatar: avatar,
    dateOfBirth,
    DateOfBirth: dateOfBirth,
    phoneNumber,
    PhoneNumber: phoneNumber,
    identityNumber,
    IdentityNumber: identityNumber,
    address,
    Address: address,
  };
}

export function getAuthToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getStoredRole() {
  return normalizeRole(localStorage.getItem(USER_ROLE_KEY));
}

export function getStoredCurrentUser(): CurrentUser | null {
  const saved = localStorage.getItem(CURRENT_USER_KEY);
  if (!saved) {
    return null;
  }

  try {
    return normalizeCurrentUser(JSON.parse(saved));
  } catch (error) {
    console.error('Failed to parse current user from localStorage', error);
    localStorage.removeItem(CURRENT_USER_KEY);
    return null;
  }
}

export function clearStaleProfileStorage() {
  localStorage.removeItem(USER_ROLE_KEY);
  localStorage.removeItem(CURRENT_USER_KEY);
  localStorage.removeItem(LEGACY_PROFILE_KEY);
}

export function clearAuthStorage() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  clearStaleProfileStorage();
}

export function persistCurrentUser(user: CurrentUser) {
  localStorage.removeItem(LEGACY_PROFILE_KEY);
  localStorage.setItem(USER_ROLE_KEY, user.role);
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
}

export function persistAuthSession(token: string, user: CurrentUser) {
  clearStaleProfileStorage();
  localStorage.setItem(ACCESS_TOKEN_KEY, token);
  persistCurrentUser(user);
}

export function hasStoredUserMismatch(user: CurrentUser) {
  const storedUser = getStoredCurrentUser();
  const storedRole = getStoredRole();

  return Boolean(
    (storedRole && storedRole !== user.role) ||
    (storedUser && (
      storedUser.id !== user.id ||
      storedUser.username !== user.username ||
      storedUser.role !== user.role
    ))
  );
}
