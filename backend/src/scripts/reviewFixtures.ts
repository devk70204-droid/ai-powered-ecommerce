import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import { randomUUID } from "node:crypto";
import { writeFileSync, readFileSync, existsSync, unlinkSync } from "node:fs";

import User from "../models/User";
import Product from "../models/Product";
import Order from "../models/Order";
import Review from "../models/Review";

dotenv.config();

const fixtureFile = ".review-test-fixtures.json";

async function main() {
  const uri = process.env.MONGODB_URI || "";

  if (
    !uri.startsWith("mongodb://127.0.0.1:27017/ecommerce?") &&
    !uri.startsWith("mongodb://localhost:27017/ecommerce?")
  ) {
    throw new Error("Only the local development database is allowed.");
  }

  await mongoose.connect(uri);

  try {
    const mode = process.argv[2];

    if (mode === "cleanup") {
      if (!existsSync(fixtureFile)) {
        console.log("No review test fixtures found.");
        return;
      }

      const fixture = JSON.parse(
        readFileSync(fixtureFile, "utf8")
      );

      await mongoose.connection.transaction(async session => {
        await Review.deleteMany({
          product: fixture.productId,
          user: { $in: fixture.userIds }
        }).session(session);

        await Order.deleteMany({
          user: { $in: fixture.userIds },
          "items.product": fixture.productId
        }).session(session);

        await Product.deleteOne({
          _id: fixture.productId,
          name: fixture.productName
        }).session(session);

        await User.deleteMany({
          _id: { $in: fixture.userIds },
          email: { $in: fixture.emails }
        }).session(session);
      });

      unlinkSync(fixtureFile);

      console.log("PASS: Temporary review fixtures removed.");
      return;
    }

    if (mode !== "create") {
      throw new Error("Use create or cleanup.");
    }

    if (existsSync(fixtureFile)) {
      throw new Error("Existing fixtures found. Clean them up first.");
    }

    await Promise.all([
      User.init(),
      Product.init(),
      Order.init(),
      Review.init()
    ]);

    const suffix = randomUUID().slice(0, 12);

    const password = randomUUID() + "Aa@9";

    const passwordHash = await bcrypt.hash(password, 12);

    const productId = new mongoose.Types.ObjectId();

    const userIds = [
      new mongoose.Types.ObjectId(),
      new mongoose.Types.ObjectId()
    ];

    const emails = [
      `review-a-${suffix}@nexora.example`,
      `review-b-${suffix}@nexora.example`
    ];

    const productName = `DEV Review Fixture ${suffix}`;

    const fixture = {
      productId: productId.toString(),
      productName,
      userIds: userIds.map(id => id.toString()),
      emails,
      password
    };

    writeFileSync(
      fixtureFile,
      JSON.stringify(fixture, null, 2),
      { flag: "wx" }
    );

    await mongoose.connection.transaction(async session => {
      await User.create(
        userIds.map((id, index) => ({
          _id: id,
          name: `Development Reviewer ${index + 1}`,
          email: emails[index],
          password: passwordHash,
          role: "customer"
        })),
        { session }
      );

      await Product.create([{
        _id: productId,
        name: productName,
        description: "Temporary local review test product.",
        category: "Development Fixtures",
        price: 100,
        originalPrice: 100,
        image: "",
        emoji: "TEST",
        rating: 0,
        reviewCount: 0,
        stock: 10
      }], { session });

      const makeOrder = (
        user: mongoose.Types.ObjectId,
        status: string
      ) => ({
        user,
        requestId: randomUUID(),
        items: [{
          product: productId,
          name: productName,
          image: "",
          price: 100,
          quantity: 1
        }],
        shippingAddress: {
          fullName: "Development Fixture",
          phone: "9999999999",
          addressLine: "Development test address",
          city: "Test City",
          state: "Uttarakhand",
          pinCode: "247667",
          country: "India"
        },
        subtotal: 100,
        shippingFee: 0,
        totalAmount: 100,
        paymentMethod: "COD",
        paymentStatus: "pending",
        status
      });

      await Order.create([
        makeOrder(userIds[0], "delivered"),
        makeOrder(userIds[1], "delivered"),
        makeOrder(userIds[0], "placed")
      ], { session });
    });

    console.log("PASS: Isolated development fixtures created.");

  } finally {
    await mongoose.disconnect();
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
