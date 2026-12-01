import mongoose from "mongoose";
import dotenv from "dotenv";
import Product from "./models/Product";

dotenv.config();

const images = {
  "Wireless Headphones": "/products/headphones.jpg",
  "Premium Sneakers": "/products/sneakers.jpg",
  "Smart Watch": "/products/watch.jpg",
  "Classic Backpack": "/products/backpack.jpg",
  "Modern Table Lamp": "/products/lamp.jpg",
  "Digital Camera": "/products/camera.jpg",
  "Classic Sunglasses": "/products/sunglasses.jpg",
  "Premium Hoodie": "/products/hoodie.jpg"
};

async function updateImages() {
  try {
    await mongoose.connect(
      process.env.MONGODB_URI ||
      "mongodb://127.0.0.1:27017/ecommerce"
    );

    for (const [name, image] of Object.entries(images)) {
      const result = await Product.updateOne(
        { name },
        { $set: { image } }
      );

      console.log(name, result.matchedCount ? "Updated" : "Not found");
    }

    console.log("Product images updated successfully!");
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

updateImages();
