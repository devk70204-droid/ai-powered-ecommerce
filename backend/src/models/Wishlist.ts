import mongoose, { Schema } from "mongoose";

const wishlistSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true
    }
  },
  {
    timestamps: true
  }
);

wishlistSchema.index(
  { user: 1, product: 1 },
  { unique: true }
);

wishlistSchema.index(
  { user: 1, createdAt: -1 }
);

export default mongoose.model(
  "Wishlist",
  wishlistSchema
);
