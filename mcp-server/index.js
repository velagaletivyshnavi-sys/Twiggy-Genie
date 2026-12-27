
const { z } = require("zod");
const express = require("express");

const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js");

const {
  StreamableHTTPServerTransport
} = require("@modelcontextprotocol/sdk/server/streamableHttp.js");

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3001;
const BACKEND_URL =
  process.env.BACKEND_URL || "http://localhost:5000";

// COMMON HELPERS

function errorResult(message) {
  return {
    isError: true,
    content: [
      {
        type: "text",
        text: message
      }
    ]
  };
}

function successResult(data) {
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(data, null, 2)
      }
    ]
  };
}

async function readResponse(response) {
  return response.json();
}

// VERIFY USER TOKEN

async function verifyUserToken(token) {
  try {
    const response = await fetch(`${BACKEND_URL}/api/profile`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    return response.ok;
  } catch (error) {
    console.error("Token verification failed:", error.message);
    return false;
  }
}

// GET AUTHENTICATED USER PROFILE

async function getUserProfile(token) {
  const response = await fetch(`${BACKEND_URL}/api/profile`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (!response.ok) {
    throw new Error("Unable to retrieve authenticated user profile.");
  }

  const data = await readResponse(response);

  if (!data.user) {
    throw new Error("User profile is missing.");
  }

  return data.user;
}

// NORMALIZE ALLERGEN NAMES

function normalizeAllergen(value) {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[\s-]+/g, "_")
    .replace(/s$/, "");
}

// CREATE MCP SERVER

function createMcpServer(token) {
  const server = new McpServer({
    name: "twiggy-genie",
    version: "1.0.0"
  });

  // TOOL 1: SEARCH RESTAURANTS

  server.registerTool(
    "search_restaurants",
    {
      description:
        "Search restaurants by city, cuisine, vegetarian availability, price and rating.",

      inputSchema: {
        city: z.string().optional(),
        cuisine: z.string().optional(),
        veg: z.boolean().optional(),
        maxPrice: z.number().optional(),
        minRating: z.number().optional()
      }
    },

    async ({ city, cuisine, veg, maxPrice, minRating }) => {
      try {
        const params = new URLSearchParams();

        if (city) params.set("city", city);
        if (cuisine) params.set("cuisine", cuisine);

        if (veg !== undefined) {
          params.set("veg", String(veg));
        }

        if (maxPrice !== undefined) {
          params.set("maxPrice", String(maxPrice));
        }

        if (minRating !== undefined) {
          params.set("minRating", String(minRating));
        }

        const response = await fetch(
          `${BACKEND_URL}/api/restaurants/search?${params}`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await readResponse(response);

        if (!response.ok) {
          return errorResult(JSON.stringify(data));
        }

        return successResult(data);

      } catch (error) {
        return errorResult(
          `Restaurant search failed: ${error.message}`
        );
      }
    }
  );

  // TOOL 2: GET SAFE MENU
  // Enforces authenticated user's diet and allergies.

  server.registerTool(
    "get_menu",
    {
      description:
        "Retrieve a restaurant menu filtered by the authenticated user's dietary preferences and allergies. Never returns dishes containing declared allergens.",

      inputSchema: {
        restaurantId: z.string()
      }
    },

    async ({ restaurantId }) => {
      try {
        // Retrieve authenticated profile
        const profile = await getUserProfile(token);

        const userDiet = String(profile.diet || "any")
          .toLowerCase()
          .trim();

        let userAllergens;

        try {
          userAllergens = Array.isArray(profile.allergens)
            ? profile.allergens
            : JSON.parse(profile.allergens || "[]");
        } catch {
          throw new Error("Invalid allergy profile format. Menu blocked for safety.");
        }

        if (!Array.isArray(userAllergens)) {
          throw new Error("Invalid allergy profile. Menu blocked for safety.");
        }

        const blockedAllergens = new Set(
          userAllergens.map(normalizeAllergen)
        );

        // Retrieve complete restaurant menu
        const response = await fetch(
          `${BACKEND_URL}/api/menus/${encodeURIComponent(restaurantId)}`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await readResponse(response);

        if (!response.ok) {
          return errorResult(JSON.stringify(data));
        }

        if (!Array.isArray(data.dishes)) {
          throw new Error("Invalid restaurant menu response.");
        }

        // Filter menu using profile restrictions
        const safeDishes = data.dishes.filter((dish) => {

          // Vegetarian restriction
          if (
            userDiet === "veg" &&
            dish.veg_type !== "veg"
          ) {
            return false;
          }

          // Jain restriction
          if (
            userDiet === "jain" &&
            Number(dish.jain_friendly) !== 1
          ) {
            return false;
          }

          // Parse dish allergens
          let dishAllergens;

          try {
            dishAllergens = Array.isArray(dish.allergens)
              ? dish.allergens
              : JSON.parse(dish.allergens || "[]");
          } catch {
            // Fail closed if allergen information is invalid
            return false;
          }

          if (!Array.isArray(dishAllergens)) {
            return false;
          }

          const normalizedDishAllergens =
            dishAllergens.map(normalizeAllergen);

          // Exclude dishes containing blocked allergens
          const containsBlockedAllergen =
            normalizedDishAllergens.some((allergen) =>
              blockedAllergens.has(allergen)
            );

          return !containsBlockedAllergen;
        });

        return successResult({
          success: true,
          restaurant: data.restaurant,
          originalCount: data.dishes.length,
          count: safeDishes.length,
          appliedDiet: userDiet,
          excludedAllergens: userAllergens,
          dishes: safeDishes
        });

      } catch (error) {
        return errorResult(
          `Safe menu retrieval failed: ${error.message}`
        );
      }
    }
  );

  // TOOL 3: ADD TO CART

  server.registerTool(
    "add_to_cart",
    {
      description:
        "Add a dish to the authenticated user's active cart.",

      inputSchema: {
        dishId: z.string(),
        quantity: z.number().int().min(1)
      }
    },

    async ({ dishId, quantity }) => {
      try {
        const response = await fetch(
          `${BACKEND_URL}/api/cart/add`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({ dishId, quantity })
          }
        );

        const data = await readResponse(response);

        if (!response.ok) {
          return errorResult(JSON.stringify(data));
        }

        return successResult(data);

      } catch (error) {
        return errorResult(
          `Add to cart failed: ${error.message}`
        );
      }
    }
  );

  // TOOL 4: VIEW CART

  server.registerTool(
    "view_cart",
    {
      description:
        "View the authenticated user's active shopping cart.",

      inputSchema: {}
    },

    async () => {
      try {
        const response = await fetch(
          `${BACKEND_URL}/api/cart/`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await readResponse(response);

        if (!response.ok) {
          return errorResult(JSON.stringify(data));
        }

        return successResult(data);

      } catch (error) {
        return errorResult(
          `View cart failed: ${error.message}`
        );
      }
    }
  );

  // TOOL 5: PREVIEW ORDER

  server.registerTool(
    "preview_order",
    {
      description:
        "Preview the authenticated user's order and generate a confirmation ID. Does not place the order.",

      inputSchema: {}
    },

    async () => {
      try {
        const response = await fetch(
          `${BACKEND_URL}/api/orders/preview`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json"
            }
          }
        );

        const data = await readResponse(response);

        if (!response.ok) {
          return errorResult(JSON.stringify(data));
        }

        return successResult(data);

      } catch (error) {
        return errorResult(
          `Preview order failed: ${error.message}`
        );
      }
    }
  );

  // TOOL 6: PLACE ORDER

  server.registerTool(
    "place_order",
    {
      description:
        "Place an order using a valid, unexpired confirmation ID generated by preview_order. The user must explicitly confirm before this tool is called.",

      inputSchema: {
        confirmationId: z.string().uuid(),
        confirmHighValue: z.boolean().optional()
      }
    },

    async ({ confirmationId, confirmHighValue }) => {
      try {
        const response = await fetch(
          `${BACKEND_URL}/api/orders/place`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              confirmationId,
              confirmHighValue: confirmHighValue || false
            })
          }
        );

        const data = await readResponse(response);

        if (!response.ok) {
          return errorResult(JSON.stringify(data));
        }

        return successResult(data);

      } catch (error) {
        return errorResult(
          `Place order failed: ${error.message}`
        );
      }
    }
  );

  // TOOL 7: TRACK ORDER

  server.registerTool(
    "track_order",
    {
      description:
        "Track an order belonging to the authenticated user using its order ID.",

      inputSchema: {
        orderId: z.number().int().positive()
      }
    },

    async ({ orderId }) => {
      try {
        const response = await fetch(
          `${BACKEND_URL}/api/orders/track/${orderId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await readResponse(response);

        if (!response.ok) {
          return errorResult(JSON.stringify(data));
        }

        return successResult(data);

      } catch (error) {
        return errorResult(
          `Track order failed: ${error.message}`
        );
      }
    }
  );

  // TOOL 8: CANCEL ORDER

  server.registerTool(
    "cancel_order",
    {
      description:
        "Cancel an authenticated user's order. Only PLACED or ACCEPTED orders can be cancelled.",

      inputSchema: {
        orderId: z.number().int().positive()
      }
    },

    async ({ orderId }) => {
      try {
        const response = await fetch(
          `${BACKEND_URL}/api/orders/cancel/${orderId}`,
          {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json"
            }
          }
        );

        const data = await readResponse(response);

        if (!response.ok) {
          return errorResult(JSON.stringify(data));
        }

        return successResult(data);

      } catch (error) {
        return errorResult(
          `Cancel order failed: ${error.message}`
        );
      }
    }
  );

  console.log(
    "MCP tools registered:",
    Object.keys(server._registeredTools || {})
  );

  return server;
}

// HEALTH CHECK

app.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Twiggy Genie MCP server is running"
  });
});

// MCP ENDPOINT

app.post("/mcp", async (req, res) => {
  let transport;
  let server;

  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Bearer token required"
      });
    }

    const token = authHeader.substring(7);

    const isValid = await verifyUserToken(token);

    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token"
      });
    }

    server = createMcpServer(token);

    transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined
    });

    await server.connect(transport);

    await transport.handleRequest(req, res, req.body);

  } catch (error) {
    console.error("MCP Server Error:", error);

    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        message: "MCP server error"
      });
    }

  } finally {
    if (transport) {
      await transport.close();
    }

    if (server) {
      await server.close();
    }
  }
});

// START SERVER

app.listen(PORT, () => {
  console.log(`Twiggy Genie MCP server running on port ${PORT}`);
  console.log(`MCP endpoint: http://localhost:${PORT}/mcp`);
});
