import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true
    },

    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true
    },

    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: Number.isInteger
    },

    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 100
    },

    comment: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 2000
    },

    verifiedPurchase: {
      type: Boolean,
      default: true,
      immutable: true
    }
  },

  { timestamps: true }
);

reviewSchema.index(
  { user: 1, product: 1 },
  { unique: true }
);

reviewSchema.index({
  product: 1,
  createdAt: -1
});

reviewSchema.index({
  product: 1,
  rating: -1,
  createdAt: -1
});

export default mongoose.model("Review", reviewSchema);
