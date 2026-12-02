import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import Product from "../models/Product";
import SearchTerm from "../models/SearchTerm";

const router = Router();

const searchLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false
});

const trackingLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false
});

function escapeRegex(value: string) {
  return value.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );
}

const querySchema = z.string()
  .trim()
  .min(2)
  .max(80);

router.get(
  "/suggestions",
  searchLimiter,
  async (req, res) => {
    try {
      const parsed = querySchema.safeParse(
        req.query.q
      );

      if (!parsed.success) {
        return res.json({
          suggestions: []
        });
      }

      const query = parsed.data;

      const pattern = new RegExp(
        escapeRegex(query),
        "i"
      );

      const products = await Product.find({
        $or: [
          { name: pattern },
          { category: pattern },
          { description: pattern }
        ]
      })
        .select(
          "_id name category price image emoji rating stock"
        )
        .limit(100)
        .lean();

      const normalized = query.toLowerCase();

      const ranked = products.map(product => {
        const name = product.name.toLowerCase();

        const category =
          product.category.toLowerCase();

        let score = 0;

        if (name === normalized) {
          score += 100;
        } else if (
          name.startsWith(normalized)
        ) {
          score += 70;
        } else if (
          name.includes(normalized)
        ) {
          score += 40;
        }

        if (
          category.includes(normalized)
        ) {
          score += 15;
        }

        if (product.stock > 0) {
          score += 5;
        }

        score += product.rating || 0;

        return {
          product,
          score
        };
      });

      ranked.sort((a, b) =>
        b.score - a.score ||
        a.product.name.localeCompare(
          b.product.name
        )
      );

      res.json({
        query,
        suggestions: ranked
          .slice(0, 8)
          .map(item => item.product)
      });

    } catch (error) {
      console.error(
        "Search suggestions failed:",
        error
      );

      res.status(500).json({
        message: "Unable to load suggestions"
      });
    }
  }
);

router.get(
  "/trending",
  searchLimiter,
  async (_req, res) => {
    try {
      const since = new Date(
        Date.now() - 30 * 24 * 60 * 60 * 1000
      );

      const terms = await SearchTerm.find({
        lastSearchedAt: { $gte: since }
      })
        .sort({
          count: -1,
          lastSearchedAt: -1
        })
        .limit(8)
        .select("term count -_id")
        .lean();

      if (terms.length > 0) {
        return res.json({
          source: "search-analytics",
          trending: terms
        });
      }

      const categories = await Product.aggregate([
        {
          $group: {
            _id: "$category",
            total: { $sum: 1 }
          }
        },
        {
          $sort: { total: -1 }
        },
        {
          $limit: 6
        }
      ]);

      res.json({
        source: "catalogue-fallback",
        trending: categories.map(item => ({
          term: item._id,
          count: 0
        }))
      });

    } catch (error) {
      console.error(
        "Trending searches failed:",
        error
      );

      res.status(500).json({
        message: "Unable to load trending searches"
      });
    }
  }
);

router.post(
  "/track",
  trackingLimiter,
  async (req, res) => {
    try {
      const parsed = z.object({
        term: querySchema
      }).safeParse(req.body);

      if (!parsed.success) {
        return res.status(400).json({
          message: "Invalid search term"
        });
      }

      const term = parsed.data.term
        .toLowerCase()
        .replace(/\s+/g, " ");

      if (
        /@|https?:|www\.|\d{7,}/i.test(term)
      ) {
        return res.json({
          tracked: false
        });
      }

      const pattern = new RegExp(
        escapeRegex(term),
        "i"
      );

      const matchingProduct =
        await Product.exists({
          $or: [
            { name: pattern },
            { category: pattern }
          ]
        });

      if (!matchingProduct) {
        return res.json({
          tracked: false
        });
      }

      await SearchTerm.updateOne(
        { term },
        {
          $inc: { count: 1 },
          $set: {
            lastSearchedAt: new Date()
          }
        },
        {
          upsert: true
        }
      );

      res.json({
        tracked: true
      });

    } catch (error) {
      console.error(
        "Search tracking failed:",
        error
      );

      res.status(500).json({
        message: "Unable to record search"
      });
    }
  }
);

export default router;
