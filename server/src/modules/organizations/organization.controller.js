import {
  createOrganization,
  getUserOrganizations,
  getOrganizationById,
  updateOrganization,
} from "./organization.service.js";

export const createOrganizationController = async (req, res, next) => {
  try {
    const organization = await createOrganization(
      req.user._id,
      req.validated.body,
    );

    res.status(201).json({
      success: true,
      message: "Organization created successfully.",
      data: { organization },
    });
  } catch (error) {
    next(error);
  }
};

export const getMyOrganizationsController = async (req, res, next) => {
  try {
    const organizations = await getUserOrganizations(req.user._id);

    res.status(200).json({
      success: true,
      data: { organizations },
    });
  } catch (error) {
    next(error);
  }
};

export const getCurrentOrganizationController = async (
  req,
  res,
  next,
) => {
  try {
    const organization = await getOrganizationById(
      req.organizationId,
    );

    res.status(200).json({
      success: true,
      data: { organization },
    });
  } catch (error) {
    next(error);
  }
};

export const updateCurrentOrganizationController = async (
  req,
  res,
  next,
) => {
  try {
    const organization = await updateOrganization(
      req.organizationId,
      req.validated.body,
    );

    res.status(200).json({
      success: true,
      message: "Organization updated successfully.",
      data: { organization },
    });
  } catch (error) {
    next(error);
  }
};
