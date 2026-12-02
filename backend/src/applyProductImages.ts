import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "node:path";
import {
  readFileSync,
  writeFileSync,
  existsSync
} from "node:fs";
import Product from "./models/Product";

dotenv.config();

type ImageRecord = {
  productId: string;
  productName: string;
  image: string;
  approved: boolean;
};

function readJson(file: string) {
  return JSON.parse(
    readFileSync(file, "utf8").replace(/^\uFEFF/, "")
  );
}

async function main() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI missing");
  }

  const manifestPath = "src/data/image-manifest.json";

  const manifest = readJson(
    manifestPath
  ) as ImageRecord[];

  const approved = readJson(
    "src/data/approved-images.json"
  );

  if (
    !Array.isArray(approved) ||
    !approved.every(id => typeof id === "string")
  ) {
    throw new Error("Invalid approval file");
  }

  const approvedIds = new Set<string>(approved);

  await mongoose.connect(uri);

  console.log("MongoDB connected successfully");

  const before = await Product.countDocuments();

  let updated = 0;
  let skipped = 0;

  for (const item of manifest) {
    if (!approvedIds.has(item.productId)) continue;

    if (!mongoose.isValidObjectId(item.productId)) {
      skipped++;
      continue;
    }

    const allowedPaths = [
      `/products/catalogue/${item.productId}.jpg`,
      `/products/catalogue/${item.productId}.png`,
      `/products/catalogue/${item.productId}.webp`
    ];

    if (!allowedPaths.includes(item.image)) {
      skipped++;
      continue;
    }

    const localFile = path.resolve(
      "../frontend/public/products/catalogue",
      path.basename(item.image)
    );

    if (!existsSync(localFile)) {
      console.log(`Missing file: ${item.productName}`);
      skipped++;
      continue;
    }

    const result = await Product.updateOne(
      {
        _id: item.productId,
        name: item.productName,
        $or: [
          { image: "" },
          { image: null }
        ]
      },
      {
        $set: {
          image: item.image
        }
      }
    );

    if (result.modifiedCount === 1) {
      updated++;
      item.approved = true;

      console.log(`Updated: ${item.productName}`);
    } else {
      skipped++;
    }
  }

  writeFileSync(
    manifestPath,
    JSON.stringify(manifest, null, 2)
  );

  const after = await Product.countDocuments();

  const withImages = await Product.countDocuments({
    image: {
      $type: "string",
      $ne: ""
    }
  });

  console.log("------------------------------");
  console.log("Image update completed");
  console.log(`Approved images: ${approvedIds.size}`);
  console.log(`New images applied: ${updated}`);
  console.log(`Skipped images: ${skipped}`);
  console.log(`Products before: ${before}`);
  console.log(`Products after: ${after}`);
  console.log(`Products with images: ${withImages}`);
  console.log(`Products without images: ${after - withImages}`);
  console.log("------------------------------");
}

main()
  .catch(error => {
    console.error("Image update failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
