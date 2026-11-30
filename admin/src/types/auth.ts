export type AdminUser = {
  id: number;
  name: string;
  email: string;
  type: string;
  status: string;
  staff_role: string | null;
  permissions: string[];
  last_login_at?: string | null;
};

export type AuthState = {
  user: AdminUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
};
