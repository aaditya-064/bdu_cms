// import { Requisition, RequisitionCounter } from "../models/requisition.model";
import mongoose from "mongoose";
import {
  requisitionModels,
  RequisitionCounter,
  type RequisitionArea,
} from "../models/requisition.model";
import { catchAsync } from "../utils/catchAsync.utils";
import AppError from "../utils/appError.utils";
import { sendResponse } from "../utils/sendResponse.utils";

function readText(value: unknown, label: string, max: number) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max) {
    throw new AppError(`Enter a valid ${label}`, 400);
  }
  return value.trim();
}

function readBSDate(value: unknown) {
  const date = readText(value, "BS date", 10)
    .replace(/[०-९]/g, (digit) => String("०१२३४५६७८९".indexOf(digit)))
    .replace(/[./]/g, "-");

  if (!/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[0-2])$/.test(date)) {
    throw new AppError("Enter the BS date as YYYY-MM-DD", 400);
  }
  return date;
}

function readArea(value: unknown): RequisitionArea {
  if (value === "office" || value === "company" || value === "vehicles") {
    return value;
  }
  throw new AppError("Invalid workbook area", 400);
}

function readRequestFields(
  body: Record<string, unknown>,
  area: RequisitionArea,
) {
  const subject = readText(body.subject, "subject", 100);
  const department = readText(body.department, "department", 100);
  const reason = readText(body.reason, "reason", 1500);
  const dateBS = readBSDate(body.dateBS);
  const neededBS = readBSDate(body.neededBS);

  const vehicle =
    area === "vehicles"
      ? readText(body.vehicle, "vehicle number or name", 60)
      : "";

  if (neededBS < dateBS) {
    throw new AppError(
      "Required date must be on or after the request date",
      400,
    );
  }

  if (
    !Array.isArray(body.items) ||
    body.items.length < 1 ||
    body.items.length > 20
  ) {
    throw new AppError("Enter between 1 and 20 items or services", 400);
  }

  const items = body.items.map((item) => {
    const description = readText(item?.description, "item description", 200);
    const unit = readText(item?.unit, "unit", 30);
    const quantity = item?.quantity;

    if (
      typeof quantity !== "number" ||
      !Number.isFinite(quantity) ||
      quantity < 0.001 ||
      quantity > 1_000_000
    ) {
      throw new AppError(`Enter a valid quantity for ${description}`, 400);
    }

    return { description, unit, quantity };
  });

  return { subject, department, reason, dateBS, neededBS, vehicle, items };
}

function activeRequest(id: unknown) {
  if (typeof id !== "string" || !mongoose.isObjectIdOrHexString(id)) {
    throw new AppError("Invalid request ID", 400);
  }

  return { _id: id, deletedAt: null };
}

export const createRequisition = catchAsync(async (req, res) => {
  const body = req.body ?? {};
  const area = readArea(body.area);
  const fields = readRequestFields(body, area);

  const counter = await RequisitionCounter.findOneAndUpdate(
    { _id: "material-requisition" },
    { $inc: { value: 1 } },
    { upsert: true, new: true },
  ).orFail();

  const saved = await requisitionModels[area].create({
    ...fields,
    area,
    status: "pending",
    number: counter.value,
    requestedBy: req.user._id,
  });

  sendResponse(res, {
    statusCode: 201,
    message: "Requisition saved",
    data: saved,
  });
});

export const listRequisitions = catchAsync(async (req, res) => {
  const area = readArea(req.params.area);

  const rows = await requisitionModels[area]
    .find({ deletedAt: null })
    .sort({ number: -1 })
    .limit(100)
    .lean();

  sendResponse(res, {
    statusCode: 200,
    message: "Requests fetched",
    data: rows,
  });
});

export const editRequisition = catchAsync(async (req, res) => {
  const area = readArea(req.params.area);
  const filter = activeRequest(req.params.id);
  const fields = readRequestFields(req.body ?? {}, area);

  const saved = await requisitionModels[area].findOneAndUpdate(
    filter,
    { $set: { ...fields, updatedBy: req.user._id } },
    { new: true, runValidators: true },
  );

  if (!saved) throw new AppError("Request not found", 404);

  sendResponse(res, {
    statusCode: 200,
    message: "Requisition updated",
    data: saved,
  });
});

export const updateRequisitionStatus = catchAsync(async (req, res) => {
  const area = readArea(req.params.area);
  const filter = activeRequest(req.params.id);
  const status = req.body?.status;

  if (!["incomplete", "pending", "completed"].includes(status)) {
    throw new AppError("Invalid request status", 400);
  }

  const saved = await requisitionModels[area].findOneAndUpdate(
    filter,
    { $set: { status, updatedBy: req.user._id } },
    { new: true, runValidators: true },
  );

  if (!saved) throw new AppError("Request not found", 404);

  sendResponse(res, {
    statusCode: 200,
    message: "Status updated",
    data: saved,
  });
});

export const deleteRequisition = catchAsync(async (req, res) => {
    const area = readArea(req.params.area);
    const filter = activeRequest(req.params.id);
  
    const deleted = await requisitionModels[area]
      .findOneAndUpdate(
        filter,
        {
          $set: {
            deletedAt: new Date(),
            deletedBy: req.user._id,
          },
        },
        { new: true, runValidators: true },
      )
      .select("_id deletedAt")
      .lean();
  
    if (!deleted) {
      throw new AppError("Request not found or already deleted", 404);
    }
  
    if (!deleted.deletedAt) {
      throw new AppError("The request was found, but deletion was not saved", 500);
    }
  
    sendResponse(res, {
      statusCode: 200,
      message: "Request deleted",
      data: { _id: deleted._id, deletedAt: deleted.deletedAt },
    });
  });
