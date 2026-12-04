export const sendSuccess = (
  res,
  {
    statusCode = 200,
    message = "Request successful",
    data = null,
  } = {},
) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

export const sendCreated = (
  res,
  {
    message = "Resource created successfully",
    data = null,
  } = {},
) => {
  return sendSuccess(res, {
    statusCode: 201,
    message,
    data,
  });
};
