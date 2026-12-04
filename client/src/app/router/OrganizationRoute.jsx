import { Navigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";

function OrganizationRoute() {
  const organization = useSelector(
    (state) => state.organization?.currentOrganization,
  );

  if (!organization) {
    return <Navigate to="/organizations" replace />;
  }

  return <Outlet />;
}

export default OrganizationRoute;
