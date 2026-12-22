import express from "express";
import cors from "cors";
import { supabase } from "./db.js";

const app = express();

app.use(cors());
app.use(express.json());

// Health check
app.get("/", (req, res) => {
  res.json({ message: "Noor's Bake Box API is running!" });
});

// 1. GET all products or search by name (/api/products?search=...)
app.get("/api/products", async (req, res) => {
  try {
    const search = req.query.search || "";
    let query = supabase.from("products").select("*").order("id");

    if (search.trim() !== "") {
      query = query.ilike("name", `%${search.trim()}%`);
    }

    const { data, error } = await query;
    if (error) throw error;

    // Map snake_case DB column to camelCase expected by React
    const formatted = data.map((p) => ({
      id: p.id,
      name: p.name,
      price: p.price,
      inStock: p.in_stock,
      left: p.left,
      description: p.description,
      image: p.image,
    }));

    res.json(formatted);
  } catch (err) {
    res.status(500).json({
      error: String(err),
      cause: err?.cause ? String(err.cause) : null,
      code: err?.cause?.code || null,
      urlStartsWith: process.env.SUPABASE_URL?.slice(0, 20) || "MISSING",
    });
  }
});

// 2. GET single product by ID (/api/products/:id)
app.get("/api/products/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("id", id)
      .single();

    if (error || !data) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json({
      id: data.id,
      name: data.name,
      price: data.price,
      inStock: data.in_stock,
      left: data.left,
      description: data.description,
      image: data.image,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. GET baking timetable (/api/timetable)
app.get("/api/timetable", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("timetable")
      .select("*")
      .order("id");

    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. GET customer reviews (/api/reviews)
app.get("/api/reviews", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("reviews")
      .select("*")
      .order("id");

    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. POST a new order (/api/orders)
app.post("/api/orders", async (req, res) => {
  try {
    const { customerName, items, total } = req.body;

    if (!customerName || !Array.isArray(items) || typeof total !== "number") {
      return res.status(400).json({ message: "Invalid order payload" });
    }

    const { data, error } = await supabase
      .from("orders")
      .insert([{ customer_name: customerName, items, total }])
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default app;