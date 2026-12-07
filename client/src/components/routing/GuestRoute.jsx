
import { Navigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";

export default function GuestRoute() {
  const { isAuthenticated, status } = useSelector(
    (state) => state.auth
  );

  if (status === "checking" || status === "idle") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-slate-500">Checking authentication...</p>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
