export type UserRole = 'ADMIN' | 'GUEST';

export interface CurrentUser {
  id: number;
  username: string;
  fullName: string;
  role: UserRole;
  avatar: string;
}

const ACCESS_TOKEN_KEY = 'accessToken';
const USER_ROLE_KEY = 'userRole';
const CURRENT_USER_KEY = 'currentUser';
const LEGACY_PROFILE_KEY = 'dua_leo_user_profile';

export function normalizeRole(value: unknown): UserRole | null {
  const role = String(value || '').toUpperCase();
  return role === 'ADMIN' || role === 'GUEST' ? role : null;
}

export function normalizeCurrentUser(raw: any): CurrentUser | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }

  const id = Number(raw.id ?? raw.UserID ?? raw.userId);
  const username = String(raw.username ?? raw.Username ?? '').trim();
  const role = normalizeRole(raw.role ?? raw.Role);

  if (!Number.isInteger(id) || id <= 0 || !username || !role) {
    return null;
  }

  const fullName = String(raw.fullName ?? raw.FullName ?? raw.name ?? username).trim();
  const avatar = String(raw.avatar ?? raw.Avatar ?? raw.avatarUrl ?? '').trim();

  return {
    id,
    username,
    fullName: fullName || username,
    role,
    avatar,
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
