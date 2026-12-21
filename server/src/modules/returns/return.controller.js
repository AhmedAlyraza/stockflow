
import {
  createReturn,
  listReturns,
  getReturnDetails,
} from "./return.service.js";

export async function createReturnController(req, res, next) {
  try {
    const result = await createReturn(req, req.validated.body);

    res.status(201).json({
      success: true,
      message: "Return processed successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function listReturnsController(req, res, next) {
  try {
    const result = await listReturns(req, req.validated.query);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getReturnController(req, res, next) {
  try {
    const result = await getReturnDetails(
      req,
      req.validated.params.returnId,
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}
