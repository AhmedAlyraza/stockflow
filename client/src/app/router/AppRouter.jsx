import { createBrowserRouter, Navigate } from "react-router-dom";

import ProtectedRoute from "./ProtectedRoute";
import PublicRoute from "./PublicRoute";
import OrganizationRoute from "./OrganizationRoute";

import AuthLayout from "../../layouts/AuthLayout";
import DashboardLayout from "../../layouts/DashboardLayout";

import LoginPage from "../../features/auth/pages/LoginPage";
import RegisterPage from "../../features/auth/pages/RegisterPage";
import ForgotPasswordPage from "../../features/auth/pages/ForgotPasswordPage";
import ResetPasswordPage from "../../features/auth/pages/ResetPasswordPage";
import VerifyEmailPage from "../../features/auth/pages/VerifyEmailPage";
import AccountSecurityPage from "../../features/auth/pages/AccountSecurityPage";

import DashboardPage from "../../features/dashboard/pages/DashboardPage";
import OrganizationSelectionPage from "../../features/organizations/pages/OrganizationSelectionPage";
import TeamPage from "../../features/organizations/TeamPage";
import AcceptInvitationPage from "../../features/organizations/AcceptInvitationPage";
import ProductsPage from "../../pages/products/ProductsPage";
import CategoriesPage from "../../pages/categories/CategoriesPage";
import WarehousesPage from "../../pages/warehouses/WarehousesPage";
import InventoryPage from "../../pages/inventory/InventoryPage";
import StockAdjustmentPage from "../../pages/inventory/StockAdjustmentPage";
import StockMovementsPage from "../../pages/inventory/StockMovementsPage";
import SuppliersPage from "../../pages/suppliers/SuppliersPage";
import CustomersPage from "../../pages/customers/CustomersPage";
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
          { path: "/forgot-password", element: <ForgotPasswordPage /> },
          { path: "/reset-password", element: <ResetPasswordPage /> },
        ],
      },
    ],
  },

  {
    element: <AuthLayout />,
    children: [
      { path: "/verify-email", element: <VerifyEmailPage /> },
      { path: "/accept-invitation", element: <AcceptInvitationPage /> },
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
              { path: "/categories", element: <CategoriesPage /> },
              { path: "/warehouses", element: <WarehousesPage /> },
              { path: "/inventory", element: <InventoryPage /> },
              {
                path: "/inventory/adjustments",
                element: <StockAdjustmentPage />,
              },
              {
                path: "/inventory/movements",
                element: <StockMovementsPage />,
              },
              { path: "/suppliers", element: <SuppliersPage /> },
              { path: "/customers", element: <CustomersPage /> },
              {
                path: "/purchase-orders",
                element: <PurchaseOrdersPage />,
              },
              {
                path: "/settings/security",
                element: <AccountSecurityPage />,
              },
              {
                path: "/settings/team",
                element: <TeamPage />,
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
