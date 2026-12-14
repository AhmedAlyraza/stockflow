import AppError from "../utils/AppError.js";

export function validate(schemas = {}) {
  return (req, res, next) => {
    try {
      const validated = {
        body: req.body,
        query: req.query,
        params: req.params,
      };

      for (const key of ["body", "query", "params"]) {
        if (!schemas[key]) continue;

        const result = schemas[key].safeParse(req[key]);

        if (!result.success) {
          const message = result.error.issues
            .map((issue) => {
              const path = issue.path.join(".");
              return path ? `${path}: ${issue.message}` : issue.message;
            })
            .join(", ");

          return next(new AppError(message, 400));
        }

        validated[key] = result.data;
      }

      req.validated = {
        ...(req.validated || {}),
        ...validated,
      };

      next();
    } catch (error) {
      next(error);
    }
  };
}
