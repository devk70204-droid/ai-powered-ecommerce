import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "node:path";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  copyFileSync
} from "node:fs";
import Product from "./models/Product";

dotenv.config();

async function main() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI missing");
  }

  await mongoose.connect(uri);

  const products = await Product.find()
    .sort({ category: 1, name: 1 })
    .lean();

  if (!products.length) {
    throw new Error("Catalogue is empty. Export cancelled.");
  }

  const publicDir = path.resolve("../frontend/public");

  const missing: string[] = [];
  const names = new Set<string>();

  const dataset = products.map(product => {
    const name = product.name.trim();
    const key = name.toLowerCase();

    if (names.has(key)) {
      throw new Error(`Duplicate product name: ${name}`);
    }

    names.add(key);

    const image = product.image || "";

    if (!image.startsWith("/products/")) {
      missing.push(name);
    } else {
      const file = path.resolve(
        publicDir,
        image.slice(1)
      );

      if (
        !file.startsWith(publicDir + path.sep) ||
        !existsSync(file)
      ) {
        missing.push(name);
      }
    }

    return {
      name,
      description: product.description,
      category: product.category,
      price: product.price,
      originalPrice: product.originalPrice,
      image,
      emoji: product.emoji || "📦",
      rating: product.rating,
      stock: product.stock
    };
  });

  if (missing.length) {
    console.log("Products with missing or unsupported images:");
    console.table(missing);

    throw new Error(
      "Fix missing image files before exporting."
    );
  }

  mkdirSync("backups", { recursive: true });

  const stamp = Date.now();
  const datasetFile = "src/data/products.json";

  if (existsSync(datasetFile)) {
    copyFileSync(
      datasetFile,
      `backups/products-before-sync-${stamp}.json`
    );
  }

  writeFileSync(
    `backups/catalogue-snapshot-${stamp}.json`,
    JSON.stringify(products, null, 2)
  );

  writeFileSync(
    datasetFile,
    JSON.stringify(dataset, null, 2)
  );

  const categories: Record<string, number> = {};

  for (const product of dataset) {
    categories[product.category] =
      (categories[product.category] || 0) + 1;
  }

  const report = {
    totalProducts: dataset.length,
    productsWithImages: dataset.length,
    productsWithoutImages: 0,
    imageCoverage: "100%",
    categories
  };

  writeFileSync(
    "src/data/catalogue-report.json",
    JSON.stringify(report, null, 2)
  );

  console.log("------------------------------");
  console.log("Catalogue synchronization completed");
  console.log(`Database products: ${products.length}`);
  console.log(`Exported seed products: ${dataset.length}`);
  console.log("Missing image files: 0");
  console.log("Duplicate product names: 0");
  console.log("Database records modified: 0");
  console.log("------------------------------");

  console.table(categories);
}

main()
  .catch(error => {
    console.error("Synchronization failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
