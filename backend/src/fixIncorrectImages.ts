import mongoose from "mongoose";
import dotenv from "dotenv";
import Product from "./models/Product";

dotenv.config();

async function main() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI missing");
  }

  await mongoose.connect(uri);

  const incorrect = [
    "Cotton A-Line Kurti",
    "Travel Grooming Kit",
    "Travel Organizer Pouch"
  ];

  const before = await Product.countDocuments();

  for (const name of incorrect) {
    const result = await Product.updateOne(
      {
        name,
        image: /^\/products\/catalogue-v2\//
      },
      {
        $set: { image: "" }
      }
    );

    console.log(
      `${name}: ${result.modifiedCount === 1
        ? "Incorrect image removed"
        : "No change"}`
    );
  }

  const after = await Product.countDocuments();

  const withImages = await Product.countDocuments({
    image: { $type: "string", $ne: "" }
  });

  console.log("-------------------------");
  console.log(`Products before: ${before}`);
  console.log(`Products after: ${after}`);
  console.log(`Products with images: ${withImages}`);
  console.log(`Products without images: ${after - withImages}`);
}

main()
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
