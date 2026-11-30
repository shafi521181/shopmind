import { useAuth } from "@/context/AuthContext";

/** Compatibility hook used by routes — backed by AuthContext. */
export function useAuthBoundary() {
  const auth = useAuth();
  return {
    user: auth.user,
    token: null as string | null,
    isAuthenticated: auth.isAuthenticated,
    isLoading: auth.isLoading,
  };
}
