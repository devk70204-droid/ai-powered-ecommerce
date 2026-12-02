import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "node:path";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  renameSync,
  statSync
} from "node:fs";
import Product from "./models/Product";
import Order from "./models/Order";

dotenv.config();

async function main() {
  const uri = process.env.MONGODB_URI;

  if (!uri) throw new Error("MONGODB_URI missing");

  await mongoose.connect(uri);

  const products = await Product.find().lean();

  if (!products.length) {
    throw new Error("Empty catalogue. Cleanup cancelled.");
  }

  const used = new Set(
    products.map(product => product.image)
  );

  const orderImages = await Order.distinct("items.image");

  for (const image of orderImages) {
    if (typeof image === "string") {
      used.add(image);
    }
  }

  const root = path.resolve(
    "../frontend/public/products"
  );

  const backup = path.resolve(
    `backups/unused-images-${Date.now()}`
  );

  const folders = [
    "catalogue",
    "catalogue-v2"
  ];

  let moved = 0;
  let retained = 0;
  let bytes = 0;

  for (const folder of folders) {
    const dir = path.join(root, folder);

    if (!existsSync(dir)) continue;

    for (const entry of readdirSync(
      dir,
      { withFileTypes: true }
    )) {
      if (!entry.isFile()) continue;

      if (!/\.(jpg|jpeg|png|webp)$/i.test(entry.name)) {
        continue;
      }

      const publicPath =
        `/products/${folder}/${entry.name}`;

      if (used.has(publicPath)) {
        retained++;
        continue;
      }

      const source = path.join(dir, entry.name);
      const destination = path.join(
        backup,
        folder,
        entry.name
      );

      mkdirSync(
        path.dirname(destination),
        { recursive: true }
      );

      bytes += statSync(source).size;

      renameSync(source, destination);

      moved++;
      console.log(`Archived: ${publicPath}`);
    }
  }

  console.log("------------------------------");
  console.log("Unused image cleanup completed");
  console.log(`Catalogue products: ${products.length}`);
  console.log(`Managed images retained: ${retained}`);
  console.log(`Unused images archived: ${moved}`);
  console.log(`Public folder space saved: ${(bytes / 1048576).toFixed(2)} MB`);
  console.log(`Backup location: ${backup}`);
  console.log("Database records modified: 0");
}

main()
  .catch(error => {
    console.error("Cleanup failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
