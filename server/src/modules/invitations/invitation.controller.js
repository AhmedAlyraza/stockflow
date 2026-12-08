import {
  createInvitation,
  getOrganizationInvitations,
  acceptInvitation,
  revokeInvitation,
} from "./invitation.service.js";

export const createInvitationController = async (
  req,
  res,
  next,
) => {
  try {
    const invitation = await createInvitation({
      organizationId: req.organizationId,
      invitedBy: req.user._id,
      ...req.validated.body,
    });

    res.status(201).json({
      success: true,
      message: "Invitation sent successfully.",
      data: { invitation },
    });
  } catch (error) {
    next(error);
  }
};

export const getInvitationsController = async (
  req,
  res,
  next,
) => {
  try {
    const invitations = await getOrganizationInvitations(
      req.organizationId,
    );

    res.status(200).json({
      success: true,
      data: { invitations },
    });
  } catch (error) {
    next(error);
  }
};

export const acceptInvitationController = async (
  req,
  res,
  next,
) => {
  try {
    const membership = await acceptInvitation({
      token: req.validated.body.token,
      userId: req.user._id,
    });

    res.status(200).json({
      success: true,
      message: "You have joined the organization successfully.",
      data: {
        membership: {
          _id: membership._id,
          organizationId: membership.organizationId,
          role: membership.role,
          status: membership.status,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const revokeInvitationController = async (
  req,
  res,
  next,
) => {
  try {
    const invitation = await revokeInvitation({
      invitationId: req.params.invitationId,
      organizationId: req.organizationId,
    });

    res.status(200).json({
      success: true,
      message: "Invitation revoked successfully.",
      data: { invitation },
    });
  } catch (error) {
    next(error);
  }
};
