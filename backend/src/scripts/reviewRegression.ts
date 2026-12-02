import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import { randomUUID } from "node:crypto";
import { writeFileSync, unlinkSync, existsSync } from "node:fs";

import User from "../models/User";
import Product from "../models/Product";
import Order from "../models/Order";
import Review from "../models/Review";

dotenv.config();

const API = "http://127.0.0.1:3001";
const manifest = ".review-advanced-fixtures.json";

let passed = 0;

function check(condition: boolean, name: string) {
  if (!condition) {
    throw new Error(`FAIL: ${name}`);
  }

  passed++;
  console.log(`PASS: ${name}`);
}

async function request(
  path: string,
  method = "GET",
  token?: string,
  body?: unknown
) {
  const headers: Record<string, string> = {};

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API}${path}`, {
    method,
    headers,
    body: body === undefined
      ? undefined
      : JSON.stringify(body),
    signal: AbortSignal.timeout(30000)
  });

  const data = await response.json().catch(() => null);

  return {
    status: response.status,
    data
  };
}

async function main() {
  const uri = process.env.MONGODB_URI || "";

  if (
    !uri.startsWith("mongodb://127.0.0.1:27017/ecommerce?") &&
    !uri.startsWith("mongodb://localhost:27017/ecommerce?")
  ) {
    throw new Error("Only local development database is allowed.");
  }

  if (existsSync(manifest)) {
    throw new Error("Previous fixture manifest exists. Inspect it before continuing.");
  }

  await mongoose.connect(uri);

  const suffix = randomUUID().slice(0, 12);

  const productId = new mongoose.Types.ObjectId();

  const userIds = Array.from(
    { length: 7 },
    () => new mongoose.Types.ObjectId()
  );

  const orderIds = Array.from(
    { length: 7 },
    () => new mongoose.Types.ObjectId()
  );

  const emails = userIds.map(
    (_, index) => `review-advanced-${suffix}-${index}@nexora.example`
  );

  const password = randomUUID() + "Aa@9";

  const productName = `DEV Advanced Review ${suffix}`;

  let manifestCreated = false;

  try {
    const health = await request("/health");

    check(
      health.status === 200,
      "Backend health"
    );

    await Promise.all([
      User.init(),
      Product.init(),
      Order.init(),
      Review.init()
    ]);

    const passwordHash = await bcrypt.hash(password, 12);

    writeFileSync(
      manifest,
      JSON.stringify({
        productId,
        productName,
        userIds,
        orderIds,
        emails
      }, null, 2),
      { flag: "wx" }
    );

    manifestCreated = true;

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
        description: "Temporary advanced review fixture.",
        category: "Development Fixtures",
        price: 100,
        originalPrice: 100,
        rating: 0,
        reviewCount: 0,
        stock: 10,
        image: "",
        emoji: "TEST"
      }], { session });

      await Order.create(
        userIds.map((user, index) => ({
          _id: orderIds[index],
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
          status: index === 6 ? "placed" : "delivered"
        })),
        { session }
      );
    });

    check(true, "Isolated fixtures created");

    const tokens: string[] = [];

    for (const email of emails) {
      const login = await request(
        "/api/auth/login",
        "POST",
        undefined,
        { email, password }
      );

      if (login.status !== 200 || !login.data?.token) {
        throw new Error(`Fixture login failed: HTTP ${login.status}`);
      }

      tokens.push(login.data.token);
    }

    check(tokens.length === 7, "Seven customers authenticated");

    const path = `/api/reviews/${productId}`;

    const reviewBody = (rating: number) => ({
      rating,
      title: "Development review",
      comment: "Temporary automated review regression test."
    });

    const eligible = await request(
      `${path}/eligibility`,
      "GET",
      tokens[0]
    );

    check(
      eligible.data?.canReview === true,
      "Delivered customer eligible"
    );

    const ineligible = await request(
      `${path}/eligibility`,
      "GET",
      tokens[6]
    );

    check(
      ineligible.data?.canReview === false,
      "Undelivered customer ineligible"
    );

    const blocked = await request(
      path,
      "POST",
      tokens[6],
      reviewBody(5)
    );

    check(
      blocked.status === 403,
      "Undelivered order review blocked"
    );

    const duplicateResults = await Promise.all([
      request(path, "POST", tokens[0], reviewBody(5)),
      request(path, "POST", tokens[0], reviewBody(5))
    ]);

    const statuses = duplicateResults
      .map(result => result.status)
      .sort((a, b) => a - b);

    check(
      statuses[0] === 201 && statuses[1] === 409,
      "Concurrent duplicate submission prevented"
    );

    check(
      await Review.countDocuments({
        product: productId,
        user: userIds[0]
      }) === 1,
      "Unique review enforced in MongoDB"
    );

    const concurrentRatings = [4, 3, 2, 1, 5];

    const concurrentResults = await Promise.all(
      concurrentRatings.map((rating, index) =>
        request(
          path,
          "POST",
          tokens[index + 1],
          reviewBody(rating)
        )
      )
    );

    check(
      concurrentResults.every(result => result.status === 201),
      "Concurrent independent reviews created"
    );

    const all = await request(path);

    check(
      all.data?.summary.total === 6,
      "Six reviews counted correctly"
    );

    check(
      all.data?.summary.average === 3.3,
      "Concurrent average rating is correct"
    );

    check(
      all.data?.summary.distribution["5"] === 2,
      "Rating distribution correct"
    );

    const product = await Product.findById(productId).lean();

    check(
      product?.rating === 3.3 &&
      product?.reviewCount === 6,
      "No lost product rating updates"
    );

    const first = await request(
      `${path}?page=1&limit=5&sort=newest`
    );

    const second = await request(
      `${path}?page=2&limit=5&sort=newest`
    );

    check(
      first.data?.reviews.length === 5,
      "First pagination page contains five reviews"
    );

    check(
      second.data?.reviews.length === 1,
      "Second pagination page contains one review"
    );

    check(
      first.data?.pagination.totalPages === 2,
      "Total pagination pages correct"
    );

    check(
      first.data?.pagination.hasNextPage === true &&
      second.data?.pagination.hasNextPage === false,
      "Pagination navigation metadata correct"
    );

    const combinedIds = [
      ...first.data.reviews,
      ...second.data.reviews
    ].map(review => review._id);

    check(
      new Set(combinedIds).size === 6,
      "No duplicate records across pages"
    );

    const filtered = await request(
      `${path}?rating=5`
    );

    check(
      filtered.data?.reviews.length === 2 &&
      filtered.data.reviews.every(
        (review: { rating: number }) => review.rating === 5
      ),
      "Five-star filter correct"
    );

    check(
      filtered.data?.summary.total === 6,
      "Filtered results preserve overall rating summary"
    );

    const highest = await request(
      `${path}?sort=highest`
    );

    const lowest = await request(
      `${path}?sort=lowest`
    );

    check(
      highest.data?.reviews[0].rating === 5,
      "Highest rating sorting"
    );

    check(
      lowest.data?.reviews[0].rating === 1,
      "Lowest rating sorting"
    );

    if (process.argv.includes("--pagination-preview")) {
      console.log(`Open: http://localhost:3000/products/${productId}`);
      console.log("Test both review pages, then press Enter.");

      await new Promise<void>(resolve => {
        process.stdin.resume();
        process.stdin.once("data", () => {
          process.stdin.pause();
          resolve();
        });
      });
    }

const owner = await request(
      `${path}/eligibility`,
      "GET",
      tokens[0]
    );

    const reviewId = owner.data.existingReview._id;

    const reviewPath = `${path}/${reviewId}`;

    const unauthorizedEdit = await request(
      reviewPath,
      "PATCH",
      tokens[6],
      reviewBody(1)
    );

    check(
      unauthorizedEdit.status === 404,
      "Cross-account review edit blocked"
    );

    const unauthorizedDelete = await request(
      reviewPath,
      "DELETE",
      tokens[6]
    );

    check(
      unauthorizedDelete.status === 404,
      "Cross-account review deletion blocked"
    );

    const invalidRating = await request(
      reviewPath,
      "PATCH",
      tokens[0],
      reviewBody(5.5)
    );

    check(
      invalidRating.status === 400,
      "Fractional rating rejected"
    );

    const spoofed = await request(
      reviewPath,
      "PATCH",
      tokens[0],
      {
        ...reviewBody(5),
        verifiedPurchase: true,
        user: userIds[6].toString()
      }
    );

    check(
      spoofed.status === 400,
      "Unexpected identity fields rejected"
    );

    const updated = await request(
      reviewPath,
      "PATCH",
      tokens[0],
      reviewBody(1)
    );

    check(
      updated.status === 200 &&
      updated.data?.summary.average === 2.7,
      "Rating recalculated after edit"
    );

    const deleted = await request(
      reviewPath,
      "DELETE",
      tokens[0]
    );

    check(
      deleted.status === 200 &&
      deleted.data?.summary.total === 5 &&
      deleted.data?.summary.average === 3,
      "Rating recalculated after deletion"
    );

    const publicResult = await request(path);

    check(
      publicResult.data.reviews.every(
        (review: Record<string, unknown>) =>
          !("email" in review) &&
          !("password" in review) &&
          !("order" in review) &&
          !("user" in review)
      ),
      "Private customer information excluded"
    );

    const finalProduct = await Product.findById(productId).lean();

    check(
      finalProduct?.rating === 3 &&
      finalProduct?.reviewCount === 5,
      "Final product aggregation consistent"
    );

    console.log(`TOTAL PASSED: ${passed} / 30`);

    if (passed !== 30) {
      throw new Error("Unexpected test count.");
    }

    console.log("ALL ADVANCED REVIEW TESTS PASSED");

    if (process.argv.includes("--pause")) {
      console.log(`Fixture product: ${productId}`);
      console.log("Press Enter to remove fixtures.");

      await new Promise<void>(resolve => {
        process.stdin.resume();
        process.stdin.once("data", () => {
          process.stdin.pause();
          resolve();
        });
      });
    }

  } finally {
    try {
      if (manifestCreated) {
        await mongoose.connection.transaction(async session => {
          await Review.deleteMany({
            product: productId,
            user: { $in: userIds }
          }).session(session);

          await Order.deleteMany({
            _id: { $in: orderIds },
            user: { $in: userIds }
          }).session(session);

          await Product.deleteOne({
            _id: productId,
            name: productName
          }).session(session);

          await User.deleteMany({
            _id: { $in: userIds },
            email: { $in: emails }
          }).session(session);
        });

        unlinkSync(manifest);

        console.log("PASS: All advanced fixtures removed.");
      }
    } finally {
      await mongoose.disconnect();
    }
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
