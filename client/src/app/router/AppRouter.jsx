import { createBrowserRouter, Navigate } from "react-router-dom";

import ProtectedRoute from "./ProtectedRoute";
import PublicRoute from "./PublicRoute";
import OrganizationRoute from "./OrganizationRoute";

import AuthLayout from "../../layouts/AuthLayout";
import DashboardLayout from "../../layouts/DashboardLayout";

import LoginPage from "../../features/auth/pages/LoginPage";
import RegisterPage from "../../features/auth/pages/RegisterPage";
import DashboardPage from "../../features/dashboard/pages/DashboardPage";
import OrganizationSelectionPage from "../../features/organizations/pages/OrganizationSelectionPage";
import ProductsPage from "../../features/products/pages/ProductsPage";
import InventoryPage from "../../features/inventory/pages/InventoryPage";
import PurchaseOrdersPage from "../../features/purchase-orders/pages/PurchaseOrdersPage";
import ApiTestPage from "../../features/dashboard/pages/ApiTestPage";

const router = createBrowserRouter([
  {
    element: <PublicRoute />,
    children: [
      {
        element: <AuthLayout />,
        
        children: [
          { path: "/login", element: <LoginPage /> },
          { path: "/register", element: <RegisterPage /> },
        ],
      },
    ],
  },

  {
    element: <ProtectedRoute />,
    children: [
      {
        path: "/organizations",
        element: <OrganizationSelectionPage />,
      },

      {
        element: <OrganizationRoute />,
        children: [
          {
            element: <DashboardLayout />,
            children: [
              { path: "/dashboard", element: <DashboardPage /> },
              { path: "/products", element: <ProductsPage /> },
              { path: "/inventory", element: <InventoryPage /> },
              {
                path: "/purchase-orders",
                element: <PurchaseOrdersPage />,
              },
              {
                path: "/api-test",
                element: <ApiTestPage />,
              },
            ],
          },
        ],
      },
    ],
  },

  {
    path: "/",
    element: <Navigate to="/dashboard" replace />,
  },

  {
    path: "*",
    element: <Navigate to="/dashboard" replace />,
  },
]);

export default router;
