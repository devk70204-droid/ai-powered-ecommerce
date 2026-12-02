import { Router } from "express";
import Product from "../models/Product";

const router = Router();

router.get("/", async (_req, res) => {
  try {
    const categories = await Product.aggregate([
      {
        $match: {
          category: {
            $type: "string",
            $ne: ""
          }
        }
      },
      {
        $group: {
          _id: "$category",
          count: { $sum: 1 }
        }
      },
      {
        $sort: { _id: 1 }
      },
      {
        $project: {
          _id: 0,
          name: "$_id",
          count: 1
        }
      }
    ]);

    const total = await Product.countDocuments();

    res.json({
      total,
      categories
    });

  } catch (error) {
    console.error("Category API failed:", error);

    res.status(500).json({
      message: "Unable to load categories"
    });
  }
});

export default router;
