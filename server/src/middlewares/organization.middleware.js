import mongoose from "mongoose";

import Organization from "../modules/organizations/organization.model.js";
import Membership from "../modules/memberships/membership.model.js";

export const requireOrganization = async (req, res, next) => {
  try {
    const organizationId = req.headers["x-organization-id"];

    if (!organizationId) {
      return res.status(400).json({
        success: false,
        message: "X-Organization-Id header is required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(organizationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid organization ID.",
      });
    }

    const membership = await Membership.findOne({
      userId: req.user._id,
      organizationId,
      status: "active",
    }).lean();

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You do not have active access to this organization.",
      });
    }

    const organization = await Organization.findOne({
      _id: organizationId,
      status: "active",
    }).lean();

    if (!organization) {
      return res.status(404).json({
        success: false,
        message: "Organization not found or unavailable.",
      });
    }

    req.organization = organization;
    req.organizationId = organization._id;
    req.membership = membership;

    next();
  } catch (error) {
    next(error);
  }
};
