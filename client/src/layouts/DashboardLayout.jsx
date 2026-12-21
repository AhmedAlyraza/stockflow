import { NavLink, Outlet } from "react-router-dom";
import {
  Package,
  FolderTree,
  Warehouse,
  Boxes,
  ClipboardPlus,
  History,
  Truck,
  Users,
} from "lucide-react";

const navLinkClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive
      ? "bg-cyan-50 text-cyan-700"
      : "text-slate-600 hover:bg-slate-100"
  }`;

function DashboardLayout() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="border-b bg-white px-6 py-4">
        <h1 className="text-xl font-bold text-gray-900">StockFlow</h1>
      </header>

      <div className="flex flex-1">
        <aside className="w-64 border-r bg-white p-4">
          <nav className="space-y-1">
            <NavLink to="/dashboard" className={navLinkClass}>
              Dashboard
            </NavLink>
            <NavLink to="/products" className={navLinkClass}>
              <Package size={19} />
              Products
            </NavLink>
            <NavLink to="/categories" className={navLinkClass}>
              <FolderTree size={19} />
              Categories
            </NavLink>
            <NavLink to="/warehouses" className={navLinkClass}>
              <Warehouse size={19} />
              Warehouses
            </NavLink>
            <NavLink to="/inventory" end className={navLinkClass}>
              <Boxes size={19} />
              Inventory
            </NavLink>
            <NavLink to="/inventory/adjustments" className={navLinkClass}>
              <ClipboardPlus size={19} />
              Stock Adjustments
            </NavLink>
            <NavLink to="/inventory/movements" className={navLinkClass}>
              <History size={19} />
              Stock Movements
            </NavLink>
            <NavLink to="/suppliers" className={navLinkClass}>
              <Truck size={19} />
              Suppliers
            </NavLink>
            <NavLink to="/purchase-orders" className={navLinkClass}>
              Purchase Orders
            </NavLink>
            <NavLink to="/customers" className={navLinkClass}>
              <Users size={19} />
              Customers
            </NavLink>

            <div className="pt-4 mt-4 border-t border-slate-200">
              <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Settings
              </p>
              <NavLink to="/settings/security" className={navLinkClass}>
                Account Security
              </NavLink>
            </div>
          </nav>
        </aside>

        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
