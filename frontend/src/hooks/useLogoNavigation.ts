import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../contexts/UserContext';
import { getStoredRole, isAdminRole, isGuestRole } from '../utils/authStorage';

export const ADMIN_DASHBOARD_PATH = '/dashboard';
export const GUEST_MY_STAY_PATH = '/guest/portal';
export const LOGO_SAFE_DEFAULT_PATH = '/login';

export function getLogoNavigationPath(role: unknown) {
  if (isAdminRole(role)) {
    return ADMIN_DASHBOARD_PATH;
  }

  if (isGuestRole(role)) {
    return GUEST_MY_STAY_PATH;
  }

  return LOGO_SAFE_DEFAULT_PATH;
}

export function useLogoNavigation() {
  const navigate = useNavigate();
  const { currentUser } = useUser();

  return useCallback(() => {
    const role = currentUser?.role || getStoredRole();
    navigate(getLogoNavigationPath(role));
  }, [currentUser?.role, navigate]);
}
