
import { adjustStock } from "./inventory.service.js";

export async function adjustInventory(req, res, next) {
  try {
    const result = await adjustStock(req, req.validated.body);

    res.status(200).json({
      success: true,
      message: "Inventory adjusted successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}
