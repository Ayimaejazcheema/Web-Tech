require("dotenv").config();

const mongoose = require("mongoose");
const Product = require("./models/Product");

const products = [
  {
    name: "Espresso",
    price: 350,
    category: "Hot Coffee",
    image:
      "https://images.unsplash.com/photo-1510707577719-ae7c14805e3a?auto=format&fit=crop&w=600&q=85",
    description: "A small, rich and bold coffee.",
    stock: 10,
  },
  {
    name: "Classic Latte",
    price: 450,
    category: "Hot Coffee",
    image:
      "https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?auto=format&fit=crop&w=600&q=85",
    description: "Smooth espresso with steamed milk.",
    stock: 10,
  },
  {
    name: "Cappuccino",
    price: 425,
    category: "Hot Coffee",
    image:
      "https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&w=600&q=85",
    description: "Espresso topped with creamy foam.",
    stock: 8,
  },
  {
    name: "Americano",
    price: 375,
    category: "Hot Coffee",
    image:
      "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=600&q=85",
    description: "A classic coffee with a bold flavour.",
    stock: 12,
  },
  {
    name: "Iced Coffee",
    price: 500,
    category: "Iced Coffee",
    image:
      "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=600&q=85",
    description: "Chilled coffee for a refreshing break.",
    stock: 10,
  },
  {
    name: "Iced Mocha",
    price: 525,
    category: "Blended Coffee",
    image:
      "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=600&q=85",
    description: "Chocolate and coffee blended with ice.",
    stock: 2,
  },
  {
    name: "Caramel Iced Coffee",
    price: 550,
    category: "Blended Coffee",
    image:
      "https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=600&q=85",
    description: "Sweet caramel blended with chilled coffee.",
    stock: 10,
  },
  {
    name: "Iced Latte",
    price: 475,
    category: "Iced Coffee",
    image:
      "https://images.unsplash.com/photo-1442512595331-e89e73853f31?auto=format&fit=crop&w=600&q=85",
    description: "Cold milk blended with rich espresso.",
    stock: 0,
  },
];

async function seedDatabase() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("Connected to MongoDB");

    // Delete old products to prevent duplicates
    await Product.deleteMany({});

    console.log("Old products deleted");

    // Insert exactly 8 products
    const insertedProducts = await Product.insertMany(products);

    console.log(`${insertedProducts.length} products inserted successfully`);
  } catch (error) {
    console.error("Seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log("Database connection closed");
  }
}

seedDatabase();
