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
    "warehouses:archive",
    "inventory:read",
    "inventory:update",
    "inventory:adjust",
    "inventory:transfer",
    "stockMovements:read",
    "suppliers:read",
    "suppliers:create",
    "suppliers:update",
    "supplier:read",
    "supplier:create",
    "supplier:update",
    "supplier:archive",
    "customers:read",
    "customer:read",
    "purchaseOrders:read",
    "purchaseOrders:create",
    "purchaseOrders:update",
    "purchaseOrders:order",
    "purchaseOrders:receive",
    "purchaseOrders:cancel",
    "salesOrders:read",
    "salesOrders:confirm",
    "salesOrders:fulfill",
    "salesOrders:cancel",
    "dashboard:read",
    "reports:read",
  ],

  sales_staff: [
    "products:read",
    "categories:read",
    "warehouses:read",
    "inventory:read",
    "supplier:read",
    "customers:read",
    "customers:create",
    "customers:update",
    "customer:read",
    "customer:create",
    "customer:update",
    "customer:archive",
    "salesOrders:read",
    "salesOrders:create",
    "salesOrders:update",
    "salesOrders:confirm",
    "salesOrders:fulfill",
    "salesOrders:cancel",
    "dashboard:read",
  ],
};

const hasPermission = (permissions, requiredPermission) =>
  permissions.includes("*") || permissions.includes(requiredPermission);

export const requirePermission = (requiredPermission) => {
  return (req, res, next) => {
    if (!req.membership) {
      return res.status(403).json({
        success: false,
        message: "Organization membership is required.",
      });
    }

    const rolePermissions = ROLE_PERMISSIONS[req.membership.role] || [];

    // Membership overrides are additional grants only.
    // They cannot remove or weaken the Owner's permissions.
    const customPermissions = Array.isArray(req.membership.permissions)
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
