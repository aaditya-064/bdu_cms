import express from "express";
import { authenticate } from "../middlewares/auth.middleware";
import User from "../models/user.model";
import { catchAsync } from "../utils/catchAsync.utils";
import AppError from "../utils/appError.utils";
import * as feed from "../controller/feed.controller";
import { deleteFormulation } from "../controller/feed.controller";

const router = express.Router();

router.use(authenticate());

router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "private, no-store");
  next();
});

const allow = (...roles: string[]) =>
  catchAsync(async (req, _res, next) => {
    const user = await User.findById(req.user._id).select("role");

    if (!user || !roles.includes(user.role)) {
      throw new AppError("Access denied", 403);
    }

    next();
  });

const staff = ["DIRECTOR", "ADMIN", "DIR_SUBASH", "USER", "STAFF"];
const management = ["DIRECTOR", "ADMIN"];
const viewers = ["DIRECTOR", "ADMIN", "DIR_SUBASH"];

router.delete("/recipes/:id", allow(...management), deleteFormulation);

router.get("/batches", allow(...staff), feed.listBatches);

router.get("/batches/:id/excel", allow(...management), feed.exportBatchExcel);

router.get("/batches/:id", allow(...staff), feed.getBatch);

router.get("/pl", allow(...viewers), feed.listProfitSheets);

router.get("/pl/:id/excel", allow(...management), feed.exportProfitExcel);

router.get("/pl/:id", allow(...viewers), feed.getProfitSheet);

router.get("/settings", allow(...viewers), feed.getSettings);
router.patch("/settings", allow(...management), feed.setSettings);

router.get("/rates", allow(...viewers), feed.getRates);
router.patch("/rates", allow(...management), feed.setRates);

// Keep your existing Director-only formulation editing.
router.get("/recipes", allow(...management), feed.listRecipes);
router.post("/recipes", allow(...management), feed.createRecipe);
router.get("/recipes/:id", allow(...management), feed.getRecipe);
router.post("/recipes/:id/calculate", allow(...management), feed.saveCalculation);

export default router;
