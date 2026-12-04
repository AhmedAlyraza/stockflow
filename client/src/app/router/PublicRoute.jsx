import { Navigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";

function PublicRoute() {
  const { isAuthenticated, isCheckingAuth } = useSelector(
    (state) => state.auth,
  );

  if (isCheckingAuth) {
    return <p>Checking authentication...</p>;
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

export default PublicRoute;
