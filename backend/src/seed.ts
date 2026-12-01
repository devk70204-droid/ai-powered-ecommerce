import mongoose from "mongoose";
import dotenv from "dotenv";
import Product from "./models/Product";

dotenv.config();

const products = [
  { name: "Wireless Headphones", description: "Premium wireless audio", category: "Electronics", price: 2499, originalPrice: 3999, emoji: "🎧", rating: 4.5, stock: 50 },
  { name: "Premium Sneakers", description: "Comfortable everyday sneakers", category: "Fashion", price: 3299, originalPrice: 4999, emoji: "👟", rating: 4.7, stock: 30 },
  { name: "Smart Watch", description: "Fitness and activity tracking", category: "Electronics", price: 4999, originalPrice: 6999, emoji: "⌚", rating: 4.6, stock: 25 },
  { name: "Classic Backpack", description: "Stylish everyday backpack", category: "Accessories", price: 1499, originalPrice: 2199, emoji: "🎒", rating: 4.3, stock: 40 },
  { name: "Modern Table Lamp", description: "Minimalist ambient lighting", category: "Home", price: 1899, originalPrice: 2499, emoji: "💡", rating: 4.4, stock: 20 },
  { name: "Digital Camera", description: "Capture beautiful memories", category: "Electronics", price: 24999, originalPrice: 29999, emoji: "📷", rating: 4.8, stock: 15 },
  { name: "Classic Sunglasses", description: "Stylish everyday eyewear", category: "Accessories", price: 999, originalPrice: 1499, emoji: "🕶️", rating: 4.2, stock: 60 },
  { name: "Premium Hoodie", description: "Soft and comfortable cotton hoodie", category: "Fashion", price: 1999, originalPrice: 2999, emoji: "👕", rating: 4.6, stock: 35 }
];

async function seed() {
  try {
    await mongoose.connect(
      process.env.MONGODB_URI ||
      "mongodb://127.0.0.1:27017/ecommerce"
    );

    for (const product of products) {
      await Product.updateOne(
        { name: product.name },
        { $setOnInsert: product },
        { upsert: true }
      );
    }

    console.log("Sample products seeded successfully!");
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
