
import * as productService from "./product.service.js";

function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

export const createProduct = asyncHandler(async (req, res) => {
  const product = await productService.createProduct(
    req.validated.body,
    req
  );

  res.status(201).json({
    success: true,
    message: "Product created successfully",
    data: { product },
  });
});

export const listProducts = asyncHandler(async (req, res) => {
  const result = await productService.listProducts(
    req.validated.query,
    req
  );

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const getProduct = asyncHandler(async (req, res) => {
  const product = await productService.getProductById(
    req.validated.params.productId,
    req
  );

  res.status(200).json({
    success: true,
    data: { product },
  });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await productService.updateProduct(
    req.validated.params.productId,
    req.validated.body,
    req
  );

  res.status(200).json({
    success: true,
    message: "Product updated successfully",
    data: { product },
  });
});

export const archiveProduct = asyncHandler(async (req, res) => {
  const product = await productService.archiveProduct(
    req.validated.params.productId,
    req
  );

  res.status(200).json({
    success: true,
    message: "Product archived successfully",
    data: { product },
  });
});
