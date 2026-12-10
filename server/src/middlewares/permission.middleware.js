const ROLE_PERMISSIONS = {
  owner: ["*"],

  inventory_manager: [
    "products:read",
    "products:create",
    "products:update",
    "categories:read",
    "categories:create",
    "categories:update",
    "warehouses:read",
    "warehouses:create",
    "warehouses:update",
    "warehouses:archive", // <--- Yeh naya permission add kiya gaya hai
    "inventory:read",
    "inventory:update",
    "inventory:adjust",
    "inventory:transfer",
    "stockMovements:read",
    "suppliers:read",
    "suppliers:create",
    "suppliers:update",
    "customers:read",
    "purchaseOrders:read",
    "purchaseOrders:create",
    "purchaseOrders:update",
    "purchaseOrders:receive",
    "salesOrders:read",
    "reports:read",
  ],

  sales_staff: [
    "products:read",
    "categories:read",
    "warehouses:read", // <--- Yeh pehle se mojood hai
    "inventory:read",
    "customers:read",
    "customers:create",
    "customers:update",
    "salesOrders:read",
    "salesOrders:create",
    "salesOrders:update",
  ],
};

const hasPermission = (permissions, requiredPermission) =>
  permissions.includes("*") ||
  permissions.includes(requiredPermission);

export const requirePermission = (requiredPermission) => {
  return (req, res, next) => {
    if (!req.membership) {
      return res.status(403).json({
        success: false,
        message: "Organization membership is required.",
      });
    }

    const rolePermissions =
      ROLE_PERMISSIONS[req.membership.role] || [];

    // Membership overrides are additional grants only.
    // They cannot remove or weaken the Owner's permissions.
    const customPermissions = Array.isArray(
      req.membership.permissions,
    )
      ? req.membership.permissions
      : [];

    const effectivePermissions = [
      ...new Set([...rolePermissions, ...customPermissions]),
    ];

    if (!hasPermission(effectivePermissions, requiredPermission)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to perform this action.",
      });
    }

    req.permissions = effectivePermissions;

    next();
  };
};
