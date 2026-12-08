
import * as categoryService from "./category.service.js";

function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

export const createCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.createCategory(
    req.validated.body,
    req
  );

  res.status(201).json({
    success: true,
    message: "Category created successfully",
    data: { category },
  });
});

export const listCategories = asyncHandler(async (req, res) => {
  const result = await categoryService.listCategories(
    req.validated.query,
    req
  );

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const getCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.getCategoryById(
    req.validated.params.categoryId,
    req
  );

  res.status(200).json({
    success: true,
    data: { category },
  });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.updateCategory(
    req.validated.params.categoryId,
    req.validated.body,
    req
  );

  res.status(200).json({
    success: true,
    message: "Category updated successfully",
    data: { category },
  });
});

export const archiveCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.archiveCategory(
    req.validated.params.categoryId,
    req
  );

  res.status(200).json({
    success: true,
    message: "Category archived successfully",
    data: { category },
  });
});
