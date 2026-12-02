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

  if (!uri) throw new Error("MONGODB_URI missing");

  const manifestPath = "src/data/image-manifest-v2.json";

  const manifest = readJson(
    manifestPath
  ) as ImageRecord[];

  const approved = readJson(
    "src/data/approved-images-v2.json"
  );

  if (
    !Array.isArray(approved) ||
    !approved.every(id =>
      typeof id === "string" &&
      /^[a-f0-9]{24}$/i.test(id)
    )
  ) {
    throw new Error("Invalid approval file");
  }

  const ids = new Set<string>(approved);

  await mongoose.connect(uri);

  const before = await Product.countDocuments();

  const protectedBefore = await Product.find({
    image: { $type: "string", $ne: "" }
  }).select("_id image").lean();

  let updated = 0;

  for (const item of manifest) {
    if (!ids.has(item.productId)) continue;

    const allowed = ["jpg", "png", "webp"].map(
      extension =>
        `/products/catalogue-v2/${item.productId}.${extension}`
    );

    if (!allowed.includes(item.image)) continue;

    const file = path.resolve(
      "../frontend/public/products/catalogue-v2",
      path.basename(item.image)
    );

    if (!existsSync(file)) {
      console.log(`Missing file: ${item.productName}`);
      continue;
    }

    const result = await Product.updateOne(
      {
        _id: item.productId,
        name: item.productName,
        $or: [{ image: "" }, { image: null }]
      },
      {
        $set: { image: item.image }
      }
    );

    if (result.modifiedCount === 1) {
      updated++;
      item.approved = true;

      console.log(`Updated: ${item.productName}`);
    }
  }

  writeFileSync(
    manifestPath,
    JSON.stringify(manifest, null, 2)
  );

  const after = await Product.countDocuments();

  const protectedAfter = await Product.find({
    _id: { $in: protectedBefore.map(item => item._id) }
  }).select("_id image").lean();

  const current = new Map(
    protectedAfter.map(item => [
      item._id.toString(), item.image
    ])
  );

  const unchanged = protectedBefore.every(item =>
    current.get(item._id.toString()) === item.image
  );

  const withImages = await Product.countDocuments({
    image: { $type: "string", $ne: "" }
  });

  console.log("------------------------------");
  console.log("V2 image update completed");
  console.log(`Approved V2 images: ${ids.size}`);
  console.log(`New images applied: ${updated}`);
  console.log(`Products before: ${before}`);
  console.log(`Products after: ${after}`);
  console.log(`Existing photographs protected: ${unchanged}`);
  console.log(`Products with images: ${withImages}`);
  console.log(`Products without images: ${after - withImages}`);
  console.log(
    `Coverage: ${(withImages / after * 100).toFixed(2)}%`
  );
}

main()
  .catch(error => {
    console.error("V2 update failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
