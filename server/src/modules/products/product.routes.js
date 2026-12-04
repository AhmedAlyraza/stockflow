import { Router } from "express";

const router = Router();

// Temporary route for checking module registration
router.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Products module is working",
    data: [],
  });
});

export default router;
