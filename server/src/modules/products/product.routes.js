
import { Router } from "express";

import { authenticate } from "../auth/auth.middleware.js";
import { requireOrganization } from "../../middlewares/organization.middleware.js";
import { requirePermission } from "../../middlewares/permission.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";

import {
  createProductSchema,
  updateProductSchema,
  productIdParamSchema,
  productListQuerySchema,
} from "./product.validator.js";

import {
  createProduct,
  listProducts,
  getProduct,
  updateProduct,
  archiveProduct,
} from "./product.controller.js";

const router = Router();

router.use(authenticate, requireOrganization);

router
  .route("/")
  .get(
    requirePermission("product:read"),
    validate({ query: productListQuerySchema }),
    listProducts
  )
  .post(
    requirePermission("product:create"),
    validate({ body: createProductSchema }),
    createProduct
  );

router
  .route("/:productId")
  .get(
    requirePermission("product:read"),
    validate({ params: productIdParamSchema }),
    getProduct
  )
  .patch(
    requirePermission("product:update"),
    validate({
      params: productIdParamSchema,
      body: updateProductSchema,
    }),
    updateProduct
  )
  .delete(
    requirePermission("product:delete"),
    validate({ params: productIdParamSchema }),
    archiveProduct
  );

export default router;
