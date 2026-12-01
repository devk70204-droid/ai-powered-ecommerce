import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import Order from "../models/Order";
import Product from "../models/Product";
import User from "../models/User";
import { authenticate } from "../middleware/authenticate";

const router = Router();

router.use(authenticate);

const addressSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  phone: z.string().regex(/^[6-9]\d{9}$/),
  addressLine: z.string().trim().min(10).max(300),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  pinCode: z.string().regex(/^[1-9]\d{5}$/),
  country: z.literal("India")
});

const orderSchema = z.object({
  requestId: z.string().uuid(),

  items: z.array(
    z.object({
      productId: z.string().regex(/^[a-fA-F0-9]{24}$/),
      quantity: z.number().int().min(1).max(100)
    })
  ).min(1).max(50),

  shippingAddress: addressSchema,

  paymentMethod: z.literal("COD")
});

class OrderError extends Error {
  constructor(
    public statusCode: number,
    message: string
  ) {
    super(message);
  }
}

router.post("/", async (req, res) => {
  const parsed = orderSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Invalid order or delivery details"
    });
  }

  const userId = res.locals.userId;
  const data = parsed.data;

  const uniqueIds = new Set(
    data.items.map(item => item.productId.toLowerCase())
  );

  if (uniqueIds.size !== data.items.length) {
    return res.status(400).json({
      message: "Duplicate products are not allowed"
    });
  }

  let session: mongoose.ClientSession | undefined;

  try {
    await Order.init();

    session = await mongoose.startSession();

    const result = await session.withTransaction(async () => {

      const existing = await Order.findOne({
        user: userId,
        requestId: data.requestId
      }).session(session!);

      if (existing) {
        return {
          order: existing,
          repeated: true
        };
      }

      const customer = await User.exists({
        _id: userId
      }).session(session!);

      if (!customer) {
        throw new OrderError(401, "Customer not found");
      }

      const orderItems = [];
      let subtotalPaise = 0;

      for (const item of data.items) {

        const product = await Product.findOneAndUpdate(
          {
            _id: item.productId,
            stock: { $gte: item.quantity }
          },
          {
            $inc: { stock: -item.quantity }
          },
          {
            new: true,
            session
          }
        );

        if (!product) {
          throw new OrderError(
            409,
            "A product is unavailable or has insufficient stock"
          );
        }

        const pricePaise = Math.round(product.price * 100);

        if (
          !Number.isSafeInteger(pricePaise) ||
          pricePaise < 0
        ) {
          throw new OrderError(500, "Invalid product price");
        }

        subtotalPaise += pricePaise * item.quantity;

        orderItems.push({
          product: product._id,
          name: product.name,
          image: product.image || "",
          price: pricePaise / 100,
          quantity: item.quantity
        });
      }

      if (!Number.isSafeInteger(subtotalPaise)) {
        throw new OrderError(400, "Order total is too large");
      }

      const subtotal = subtotalPaise / 100;
      const shippingFee = 0;

      const [order] = await Order.create(
        [
          {
            user: userId,
            requestId: data.requestId,
            items: orderItems,
            shippingAddress: data.shippingAddress,
            subtotal,
            shippingFee,
            totalAmount: subtotal + shippingFee,
            paymentMethod: "COD",
            paymentStatus: "pending",
            status: "placed"
          }
        ],
        { session }
      );

      return {
        order,
        repeated: false
      };
    });

    return res.status(result.repeated ? 200 : 201).json({
      message: "Order placed successfully",
      order: result.order
    });

  } catch (error) {

    if (error instanceof OrderError) {
      return res.status(error.statusCode).json({
        message: error.message
      });
    }

    if ((error as { code?: number }).code === 11000) {
      try {
        const existing = await Order.findOne({
          user: userId,
          requestId: data.requestId
        });

        if (existing) {
          return res.json({
            message: "Order already placed",
            order: existing
          });
        }
      } catch {
        // The customer can retry using the same request ID.
      }
    }

    console.error("Order creation failed:", error);

    return res.status(500).json({
      message: "Unable to confirm order. Please retry."
    });

  } finally {
    if (session) {
      await session.endSession();
    }
  }
});

router.get("/", async (req, res) => {
  try {
    const orders = await Order.find({
      user: res.locals.userId
    })
      .sort({ createdAt: -1 })
      .limit(100);

    return res.json(orders);

  } catch {
    return res.status(500).json({
      message: "Unable to retrieve orders"
    });
  }
});

router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid order ID"
      });
    }

    const order = await Order.findOne({
      _id: req.params.id,
      user: res.locals.userId
    });

    if (!order) {
      return res.status(404).json({
        message: "Order not found"
      });
    }

    return res.json(order);

  } catch {
    return res.status(500).json({
      message: "Unable to retrieve order"
    });
  }
});

export default router;
