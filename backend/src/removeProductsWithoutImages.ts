import mongoose from "mongoose";
import dotenv from "dotenv";
import Product from "./models/Product";
import Order from "./models/Order";
import { mkdirSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";

dotenv.config();

async function main() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI missing");
  }

  await mongoose.connect(uri);

  const before = await Product.countDocuments();

  const filter = {
    $or: [
      { image: { $exists: false } },
      { image: null },
      { image: /^\s*$/ }
    ]
  };

  const missing = await Product.find(filter).lean();

  const orderedIds = new Set(
    (await Order.distinct("items.product"))
      .map(id => String(id))
  );

  const removable = missing.filter(
    product => !orderedIds.has(String(product._id))
  );

  console.log("------------------------------");
  console.log(`Total products: ${before}`);
  console.log(`Products without images: ${missing.length}`);
  console.log(`Protected by orders: ${missing.length - removable.length}`);
  console.log(`Products eligible for deletion: ${removable.length}`);
  console.log("------------------------------");

  console.table(
    removable.map(product => ({
      name: product.name,
      category: product.category,
      price: product.price
    }))
  );

  if (!removable.length) {
    console.log("No eligible products to delete.");
    return;
  }

  const rl = createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const answer = await rl.question(
    "Type DELETE to confirm product removal: "
  );

  rl.close();

  if (answer.trim() !== "DELETE") {
    console.log("Cancelled. No products deleted.");
    return;
  }

  mkdirSync("backups", { recursive: true });

  const backupFile =
    `backups/removed-products-${Date.now()}.json`;

  writeFileSync(
    backupFile,
    JSON.stringify(removable, null, 2),
    { flag: "wx" }
  );

  console.log(`Backup created: ${backupFile}`);

  const result = await Product.deleteMany({
    _id: { $in: removable.map(product => product._id) },
    ...filter
  });

  const after = await Product.countDocuments();
  const remaining = await Product.countDocuments(filter);

  console.log("------------------------------");
  console.log("Product removal completed");
  console.log(`Products deleted: ${result.deletedCount}`);
  console.log(`Products before: ${before}`);
  console.log(`Products after: ${after}`);
  console.log(`Products without images: ${remaining}`);
  console.log(`Image coverage: ${after ? ((after - remaining) / after * 100).toFixed(2) : "0"}%`);
  console.log("------------------------------");
}

main()
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
