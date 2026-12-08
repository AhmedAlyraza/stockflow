
export const tenantFilter = (req, additionalFilters = {}) => {
  if (!req.organizationId) {
    const error = new Error(
      "Organization context is required for this operation.",
    );

    error.statusCode = 400;
    throw error;
  }

  // organizationId is applied last so a caller cannot override it
  // through additionalFilters.
  return {
    ...additionalFilters,
    organizationId: req.organizationId,
  };
};

export const tenantUpdate = (req, updateData = {}) => {
  if (!req.organizationId) {
    const error = new Error(
      "Organization context is required for this operation.",
    );

    error.statusCode = 400;
    throw error;
  }

  // Never allow updates to move a record to another organization.
  const safeData = { ...updateData };

  delete safeData.organizationId;
  delete safeData._id;
  delete safeData.createdBy;

  return safeData;
};
