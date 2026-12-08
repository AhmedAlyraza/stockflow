
import { Router } from "express";

import { authenticate } from "../auth/auth.middleware.js";
import { requireOrganization } from "../../middlewares/organization.middleware.js";
import { requirePermission } from "../../middlewares/permission.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";

import {
  createCategorySchema,
  updateCategorySchema,
  categoryIdParamSchema,
  categoryListQuerySchema,
} from "./category.validator.js";

import {
  createCategory,
  listCategories,
  getCategory,
  updateCategory,
  archiveCategory,
} from "./category.controller.js";

const router = Router();

router.use(authenticate, requireOrganization);

router
  .route("/")
  .get(
    requirePermission("category:read"),
    validate({ query: categoryListQuerySchema }),
    listCategories
  )
  .post(
    requirePermission("category:create"),
    validate({ body: createCategorySchema }),
    createCategory
  );

router
  .route("/:categoryId")
  .get(
    requirePermission("category:read"),
    validate({ params: categoryIdParamSchema }),
    getCategory
  )
  .patch(
    requirePermission("category:update"),
    validate({
      params: categoryIdParamSchema,
      body: updateCategorySchema,
    }),
    updateCategory
  )
  .delete(
    requirePermission("category:delete"),
    validate({ params: categoryIdParamSchema }),
    archiveCategory
  );

export default router;
