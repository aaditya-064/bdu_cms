import mongoose from "mongoose";

const itemSchema = new mongoose.Schema(
  {
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    unit: {
      type: String,
      required: true,
      trim: true,
      maxlength: 30,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0.001,
      max: 1_000_000,
    },
  },
  { _id: false },
);

const requisitionSchema = new mongoose.Schema(
  {
    number: {
      type: Number,
      required: true,
      unique: true,
    },
    area: {
      type: String,
      enum: ["office", "company", "vehicles"],
      required: true,
    },
    status: {
      type: String,
      enum: ["incomplete", "pending", "completed"],
      default: "pending",
      required: true,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    department: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    vehicle: {
      type: String,
      trim: true,
      maxlength: 60,
      default: "",
    },
    dateBS: {
      type: String,
      required: true,
    },
    neededBS: {
      type: String,
      required: true,
    },
    items: {
      type: [itemSchema],
      required: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1500,
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true },
);

const counterSchema = new mongoose.Schema({
  _id: {
    type: String,
    required: true,
  },
  value: {
    type: Number,
    required: true,
  },
});

export const requisitionModels = {
  office: mongoose.model(
    "OfficeRequisition",
    requisitionSchema,
    "office_requisitions",
  ),
  company: mongoose.model(
    "CompanyRequisition",
    requisitionSchema,
    "company_requisitions",
  ),
  vehicles: mongoose.model(
    "VehicleRequisition",
    requisitionSchema,
    "vehicle_requisitions",
  ),
};

export type RequisitionArea = keyof typeof requisitionModels;
export const RequisitionCounter = mongoose.model(
  "RequisitionCounter",
  counterSchema,
);
