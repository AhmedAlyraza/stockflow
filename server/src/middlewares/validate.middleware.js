
export const validate = (bodySchema) => {
  return (req, res, next) => {
    const result = bodySchema.safeParse(req.body);

    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));

      return res.status(422).json({
        success: false,
        message: "Validation failed",
        errors,
      });
    }

    req.validated = {
      ...req.validated,
      body: result.data,
    };

    next();
  };
};
