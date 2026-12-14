export const requireOrganizationOwner = (req, res, next) => {
  if (!req.membership || req.membership.role !== "owner") {
    return res.status(403).json({
      success: false,
      message: "Only the organization Owner can perform this action.",
    });
  }

  next();
};
