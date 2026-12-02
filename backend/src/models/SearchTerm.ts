import mongoose, { Schema } from "mongoose";

const searchTermSchema = new Schema(
  {
    term: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 80
    },
    count: {
      type: Number,
      default: 0,
      min: 0
    },
    lastSearchedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

searchTermSchema.index({
  count: -1,
  lastSearchedAt: -1
});

export default mongoose.model(
  "SearchTerm",
  searchTermSchema
);
