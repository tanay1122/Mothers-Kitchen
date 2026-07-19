import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Initialize Gemini Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "dummy-key",
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Mock/Simulated Firestore Database In-Memory
let menuItems = [
  {
    id: "m1",
    name: "Mom's Special Chicken Biryani",
    description: "Traditional hand-ground spices, aromatic basmati rice, tender chicken marinated overnight.",
    price: 12.99,
    image: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?q=80&w=600&auto=format&fit=crop",
    isActive: true,
    category: "meal",
    calories: 650,
    protein: 38,
    carbs: 75,
    fat: 18
  },
  {
    id: "m2",
    name: "High-Protein Paneer Bhurji",
    description: "Fresh crumbled cottage cheese sautéed with crisp bell peppers, onions, tomatoes, and home-milled turmeric.",
    price: 9.99,
    image: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?q=80&w=600&auto=format&fit=crop",
    isActive: true,
    category: "meal",
    calories: 420,
    protein: 24,
    carbs: 12,
    fat: 32
  },
  {
    id: "m3",
    name: "Low-Carb Avocado Quinoa Bowl",
    description: "Rich in healthy fats, quinoa base with smashed avocado, cherry tomatoes, and high-fiber flaxseeds.",
    price: 10.49,
    image: "https://images.unsplash.com/photo-1540420773420-3366772f4999?q=80&w=600&auto=format&fit=crop",
    isActive: true,
    category: "meal",
    calories: 350,
    protein: 10,
    carbs: 30,
    fat: 22
  },
  {
    id: "m4",
    name: "Detox Lentil Soup",
    description: "Slow-cooked brown and yellow lentils tempered with garlic, cumin, and spinach. Warm, comforting, and high-fiber.",
    price: 6.99,
    image: "https://images.unsplash.com/photo-1547592165-e1d17fed6005?q=80&w=600&auto=format&fit=crop",
    isActive: true,
    category: "meal",
    calories: 210,
    protein: 14,
    carbs: 28,
    fat: 3
  },
  {
    id: "m5",
    name: "Oatmeal Protein Bites",
    description: "No bake cookies with whole rolled oats, natural peanut butter, organic honey, and vanilla whey protein isolate.",
    price: 4.99,
    image: "https://images.unsplash.com/photo-1590080875515-8a3a8dc5735e?q=80&w=600&auto=format&fit=crop",
    isActive: true,
    category: "snack",
    calories: 180,
    protein: 12,
    carbs: 20,
    fat: 8
  }
];

let storeItems = [
  {
    id: "s1",
    name: "Organic Hass Avocados (2 pcs)",
    price: 3.49,
    image: "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?q=80&w=400&auto=format&fit=crop",
    weight: "300g",
    category: "Fruits & Veggies",
    stock: 15
  },
  {
    id: "s2",
    name: "Fresh Strawberries (Pack)",
    price: 4.99,
    image: "https://images.unsplash.com/photo-1464965911861-746a04b4bca6?q=80&w=400&auto=format&fit=crop",
    weight: "250g",
    category: "Fruits & Veggies",
    stock: 20
  },
  {
    id: "s3",
    name: "Organic Farm Eggs (Dozen)",
    price: 5.49,
    image: "https://images.unsplash.com/photo-1506976785307-8732e854ad03?q=80&w=400&auto=format&fit=crop",
    weight: "12 pcs",
    category: "Dairy & Eggs",
    stock: 30
  },
  {
    id: "s4",
    name: "Greek Yogurt (Sugar-Free)",
    price: 2.99,
    image: "https://images.unsplash.com/photo-1488477181946-6428a0291777?q=80&w=400&auto=format&fit=crop",
    weight: "400g",
    category: "Dairy & Eggs",
    stock: 25
  },
  {
    id: "s5",
    name: "Mixed Seed Power Mix",
    price: 6.49,
    image: "https://images.unsplash.com/photo-1511117833895-4b172cfa565c?q=80&w=400&auto=format&fit=crop",
    weight: "150g",
    category: "Healthy Snacks",
    stock: 40
  },
  {
    id: "s6",
    name: "Pure Chia Seeds",
    price: 3.99,
    image: "https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?q=80&w=400&auto=format&fit=crop",
    weight: "200g",
    category: "Organic Grains",
    stock: 50
  }
];

let orders = [
  {
    id: "o1",
    userEmail: "buyer@mothersfood.com",
    userName: "Sarah Smith",
    items: [
      { itemId: "m1", name: "Mom's Special Chicken Biryani", price: 12.99, quantity: 1, type: "dish" }
    ],
    total: 12.99,
    status: "New",
    kitchenId: "k1",
    kitchenName: "Mother's Kitchen",
    timestamp: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
    deliveryAddress: "Apt 4B, Sunflower Residency, Sector 62"
  },
  {
    id: "o2",
    userEmail: "buyer@mothersfood.com",
    userName: "Sarah Smith",
    items: [
      { itemId: "m2", name: "High-Protein Paneer Bhurji", price: 9.99, quantity: 2, type: "dish" },
      { itemId: "s3", name: "Organic Farm Eggs (Dozen)", price: 5.49, quantity: 1, type: "store" }
    ],
    total: 25.47,
    status: "Preparing",
    kitchenId: "k1",
    kitchenName: "Mother's Kitchen",
    timestamp: new Date(Date.now() - 1000 * 60 * 20).toISOString(),
    deliveryAddress: "72 Pine Hill Road, Emerald Greens"
  },
  {
    id: "o3",
    userEmail: "buyer@mothersfood.com",
    userName: "Sarah Smith",
    items: [
      { itemId: "m3", name: "Low-Carb Avocado Quinoa Bowl", price: 10.49, quantity: 1, type: "dish" }
    ],
    total: 10.49,
    status: "Ready",
    kitchenId: "k1",
    kitchenName: "Mother's Kitchen",
    timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    deliveryAddress: "Block C, Rosewood Villa"
  },
  {
    id: "o4",
    userEmail: "another@user.com",
    userName: "David Miller",
    items: [
      { itemId: "m4", name: "Detox Lentil Soup", price: 6.99, quantity: 1, type: "dish" }
    ],
    total: 6.99,
    status: "Completed",
    kitchenId: "k1",
    kitchenName: "Mother's Kitchen",
    timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    deliveryName: "Rider Robin",
    ratingTaste: 5,
    ratingDelivery: 4,
    ratingComment: "The lentil soup tasted exactly like my mom's. Fast delivery too!",
    deliveryAddress: "Suite 201, Techhub Office Tower"
  }
];

let users = [
  { email: "mom@mothersfood.com", name: "Mother Mary", role: "mother" },
  { email: "delivery@mothersfood.com", name: "Rider Robin", role: "delivery" },
  { email: "buyer@mothersfood.com", name: "Sarah Smith", role: "user" }
];

// Helper to update stock / create ID
const generateId = () => Math.random().toString(36).substring(2, 9);

// API Endpoints

// Authentication Simulation
app.post("/api/auth/login", (req, res) => {
  const { email, name, role } = req.body;
  if (!email) {
    return res.status(400).json({ error: "Email is required" });
  }

  let user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    // Auto register new user with specified or default role
    user = { email: email.toLowerCase(), name: name || email.split('@')[0], role: role || "user" };
    users.push(user);
  }
  res.json(user);
});

// Menu Endpoints
app.get("/api/menu", (req, res) => {
  res.json(menuItems);
});

app.post("/api/menu/toggle", (req, res) => {
  const { id } = req.body;
  const dish = menuItems.find(m => m.id === id);
  if (!dish) {
    return res.status(404).json({ error: "Dish not found" });
  }
  dish.isActive = !dish.isActive;
  res.json(dish);
});

app.post("/api/menu/add", (req, res) => {
  const { name, description, price, image, category, calories, protein, carbs, fat } = req.body;
  if (!name || !price) {
    return res.status(400).json({ error: "Name and price are required" });
  }

  const newDish = {
    id: "m_" + generateId(),
    name,
    description: description || "Homemade delicious meals made with love.",
    price: parseFloat(price),
    image: image || "https://images.unsplash.com/photo-1498837167922-ddd27525d352?q=80&w=600&auto=format&fit=crop",
    isActive: true,
    category: category || "meal",
    calories: parseInt(calories) || 300,
    protein: parseInt(protein) || 15,
    carbs: parseInt(carbs) || 25,
    fat: parseInt(fat) || 10
  };

  menuItems.push(newDish);
  res.json(newDish);
});

// Healthy Store Endpoints
app.get("/api/store", (req, res) => {
  res.json(storeItems);
});

// Orders Endpoints
app.get("/api/orders", (req, res) => {
  const { email, role } = req.query;
  if (role === "mother") {
    // Show all kitchen orders
    return res.json(orders);
  } else if (role === "delivery") {
    // Show all orders except private details or show available pickups
    return res.json(orders);
  } else if (email) {
    // User orders
    return res.json(orders.filter(o => o.userEmail === email));
  }
  res.json(orders);
});

app.post("/api/orders/create", (req, res) => {
  const { userEmail, userName, items, total, deliveryAddress } = req.body;
  if (!userEmail || !items || items.length === 0) {
    return res.status(400).json({ error: "Invalid order payload" });
  }

  const newOrder = {
    id: "o_" + generateId(),
    userEmail,
    userName: userName || userEmail.split("@")[0],
    items,
    total: parseFloat(total),
    status: "New" as const,
    kitchenId: "k1",
    kitchenName: "Mother's Kitchen",
    timestamp: new Date().toISOString(),
    deliveryAddress: deliveryAddress || "123 Main St, Tech City"
  };

  // Deplete stock of store items if any
  items.forEach((item: any) => {
    if (item.type === "store") {
      const sItem = storeItems.find(s => s.id === item.itemId);
      if (sItem) {
        sItem.stock = Math.max(0, sItem.stock - item.quantity);
      }
    }
  });

  orders.unshift(newOrder);
  res.json(newOrder);
});

app.post("/api/orders/update-status", (req, res) => {
  const { id, status } = req.body;
  const order = orders.find(o => o.id === id);
  if (!order) {
    return res.status(404).json({ error: "Order not found" });
  }
  order.status = status;
  res.json(order);
});

app.post("/api/orders/assign-delivery", (req, res) => {
  const { id, deliveryName } = req.body;
  const order = orders.find(o => o.id === id);
  if (!order) {
    return res.status(404).json({ error: "Order not found" });
  }
  order.deliveryName = deliveryName;
  res.json(order);
});

app.post("/api/orders/rate", (req, res) => {
  const { id, ratingTaste, ratingDelivery, ratingComment } = req.body;
  const order = orders.find(o => o.id === id);
  if (!order) {
    return res.status(404).json({ error: "Order not found" });
  }
  order.ratingTaste = parseInt(ratingTaste);
  order.ratingDelivery = parseInt(ratingDelivery);
  if (ratingComment) order.ratingComment = ratingComment;
  res.json(order);
});

// AI Diet Hub suggest meal with Gemini 3.1 Flash Lite
app.post("/api/diet-hub/suggest", async (req, res) => {
  const { goal } = req.body;
  if (!goal) {
    return res.status(400).json({ error: "Goal is required" });
  }

  if (!process.env.GEMINI_API_KEY) {
    // Return mock suggest response if API key is not configured to avoid crashing and display clean fallback
    return res.json({
      suggestions: [
        {
          id: "m2",
          reason: "High protein (24g) crumbled cottage cheese sautéed with bell peppers - matches your goals perfectly for lean muscle synthesis."
        },
        {
          id: "m3",
          reason: "Low-carb meal with fresh avocado and fiber-rich quinoa which helps sustain long term energy and support fat loss goals."
        }
      ],
      comment: "A highly balanced protein-dense & clean fat intake plan designed to power you through your workouts while maintaining optimal calories. Drink plenty of water!"
    });
  }

  try {
    // Format active dishes list for Gemini
    const activeDishes = menuItems.filter(d => d.isActive).map(d => ({
      id: d.id,
      name: d.name,
      description: d.description,
      calories: d.calories,
      protein: d.protein,
      carbs: d.carbs,
      fat: d.fat,
      category: d.category
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `You are an expert nutritionist assisting the user with their gym goals: "${goal}".
Recommend 2-3 specific dishes from the following local kitchen menu:
${JSON.stringify(activeDishes, null, 2)}

Provide a constructive explanation of why these meals fit their gym goals. Your output must be valid JSON in the following format:
{
  "suggestions": [
    { "id": "m1", "reason": "Detailed healthy explanation here..." }
  ],
  "comment": "An overall expert tip for their workout goals."
}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            suggestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  reason: { type: Type.STRING }
                },
                required: ["id", "reason"]
              }
            },
            comment: { type: Type.STRING }
          },
          required: ["suggestions", "comment"]
        }
      }
    });

    const parsedData = JSON.parse(response.text.trim());
    res.json(parsedData);
  } catch (error: any) {
    console.error("Gemini suggestion error:", error);
    if (error.status === 429 || error.message?.includes('429') || error.message?.includes('quota')) {
      return res.status(429).json({ error: "I'm experiencing high traffic right now and hit my API rate limits. Please try again in a minute!" });
    }
    res.status(500).json({ error: "Failed to generate suggestions via Gemini. Check server logs." });
  }
});

// AI Chatbot with Gemini 3.1 Pro Preview and Google Maps
app.post("/api/chat", async (req, res) => {
  const { messages } = req.body;
  if (!process.env.GEMINI_API_KEY) {
    return res.json({ reply: "Please configure your Gemini API Key to enable the AI assistant." });
  }

  try {
    const formattedMessages = messages.map((m: any) => ({
      role: m.role,
      parts: [{ text: m.content }]
    }));

    // If it mentions location/places, use 3.5-flash with Maps Grounding
    const lastMessage = formattedMessages[formattedMessages.length - 1].parts[0].text.toLowerCase();
    const isLocationQuery = lastMessage.includes("where") || lastMessage.includes("location") || lastMessage.includes("address") || lastMessage.includes("find") || lastMessage.includes("near");

    if (isLocationQuery) {
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: formattedMessages,
        config: {
          systemInstruction: "You are an AI assistant for Mother's Food. Use Google Maps to answer questions about locations.",
          tools: [{ googleMaps: {} }]
        }
      });
      return res.json({ reply: response.text });
    } else {
      let response;
      try {
        response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: formattedMessages,
          config: {
            systemInstruction: "You are an AI nutritionist and support assistant for Mother's Food. Provide deep, well-thought-out answers."
          }
        });
      } catch (error: any) {
        if (error.status === 429 || error.message?.includes('429')) {
          console.warn("gemini-3.5-flash rate limited, falling back to basic retry...");
          response = await ai.models.generateContent({
            model: "gemini-3.5-flash",
            contents: formattedMessages,
            config: {
              systemInstruction: "You are an AI nutritionist and support assistant for Mother's Food. Provide helpful answers."
            }
          });
        } else {
          throw error;
        }
      }
      return res.json({ reply: response.text });
    }
  } catch (error: any) {
    console.error("Chat error:", error);
    if (error.status === 429 || error.message?.includes('429') || error.message?.includes('quota')) {
       return res.json({ reply: "I'm experiencing high traffic right now and hit my API rate limits. Please try again in a minute!" });
    }
    res.status(500).json({ error: "Failed to generate chat response." });
  }
});

// Serve frontend assets
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
