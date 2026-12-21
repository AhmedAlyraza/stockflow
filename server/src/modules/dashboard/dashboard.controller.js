import { getDashboardOverview } from "./dashboard.service.js";

export async function dashboardOverviewController(req, res, next) {
  try {
    const result = await getDashboardOverview(
      req,
      req.validated.query,
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}
