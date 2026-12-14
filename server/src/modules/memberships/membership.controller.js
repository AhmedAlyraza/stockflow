import {
  getOrganizationMembers,
  changeMemberRole,
  updateMemberStatus,
  removeMember,
} from "./membership.service.js";

export const getMembersController = async (req, res, next) => {
  try {
    const members = await getOrganizationMembers(
      req.organizationId,
    );

    res.status(200).json({
      success: true,
      data: { members },
    });
  } catch (error) {
    next(error);
  }
};

export const changeMemberRoleController = async (
  req,
  res,
  next,
) => {
  try {
    const membership = await changeMemberRole({
      membershipId: req.params.membershipId,
      organizationId: req.organizationId,
      role: req.validated.body.role,
    });

    res.status(200).json({
      success: true,
      message: "Member role updated successfully.",
      data: { membership },
    });
  } catch (error) {
    next(error);
  }
};

export const updateMemberStatusController = async (
  req,
  res,
  next,
) => {
  try {
    const membership = await updateMemberStatus({
      membershipId: req.params.membershipId,
      organizationId: req.organizationId,
      status: req.validated.body.status,
    });

    res.status(200).json({
      success: true,
      message: "Member status updated successfully.",
      data: { membership },
    });
  } catch (error) {
    next(error);
  }
};

export const removeMemberController = async (
  req,
  res,
  next,
) => {
  try {
    const membership = await removeMember({
      membershipId: req.params.membershipId,
      organizationId: req.organizationId,
    });

    res.status(200).json({
      success: true,
      message: "Member access revoked successfully.",
      data: { membership },
    });
  } catch (error) {
    next(error);
  }
};
