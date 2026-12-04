import { Router } from "express";
import productRouter from "../modules/products/product.routes.js";

const router = Router();

router.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "StockFlow API v1",
    version: "1.0.0",
  });
});

router.use("/products", productRouter);

export default router;
