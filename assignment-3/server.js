const express = require("express");
const expressLayouts = require("express-ejs-layouts");
const products = require("./public/products.json");

const app = express();

app.set("view engine", "ejs");
app.engine("html", require("ejs").renderFile);
app.set("views", "./views");
app.use(expressLayouts);
app.set("layout", "layout");
app.use(express.static("public"));

// Homepage
app.get("/", (req, res) => {
  res.render("index", {
    title: "Crimson Cup Cafe",
  });
});

// Product detail page
app.get("/products/:id", (req, res) => {
  const product = products.find((p) => p.id === Number(req.params.id));

  if (!product) {
    return res.status(404).render("not-found", {
      title: "Product Not Found",
    });
  }

  res.render("product", {
    title: `${product.name} | Crimson Cup`,
    product,
  });
});

// Cart page
app.get("/cart.html", (req, res) => {
  res.render("cart.html", {
    title: "Cart | Crimson Cup",
  });
});

// 404 error handling
app.use((req, res) => {
  res.status(404).render("not-found", {
    title: "Page Not Found",
  });
});

// Start server
const PORT = 3003;

app.listen(PORT, () => {
  console.log(
    `Crimson Cup (Express + EJS) listening on http://localhost:${PORT}`,
  );
});
