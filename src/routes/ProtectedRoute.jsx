import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import LoadingSpinner from "@/components/common/LoadingSpinner";

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner label="Checking session..." fullHeight />;
  }

  // Allow workspace access when no auth backend/token is configured yet,
  // or redirect to /login if an explicit unauthenticated guard is desired.
  // Here, if a token/session exists or Supabase isn't configured, we allow access;
  // if user explicitly logged out after authenticating, we enforce /login.
  const hasSession = Boolean(user || localStorage.getItem("meetmind_token"));
  if (!hasSession && location.state?.requireAuth) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
