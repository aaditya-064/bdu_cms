import { Router, type RequestHandler } from "express";
import { authenticate } from "../middlewares/auth.middleware";
import AppError from "../utils/appError.utils";
import {
  createRequisition,
  listRequisitions,
  editRequisition,
  deleteRequisition,
  updateRequisitionStatus,
} from "../controller/requisition.controller";

const router = Router();

function allowRoles(...roles: string[]): RequestHandler {
  return (req, _res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(new AppError("Access denied", 403));
    }

    next();
  };
}

const managers = allowRoles("ADMIN", "DIRECTOR");
const statusEditors = allowRoles("ADMIN", "DIRECTOR", "STAFF");

router.use(authenticate());

router.post("/", createRequisition);
router.get("/:area", listRequisitions);

router.patch("/:area/:id/status", statusEditors, updateRequisitionStatus);
router.patch("/:area/:id", managers, editRequisition);
router.delete("/:area/:id", managers, deleteRequisition);

export default router;
