const axios = require("axios");
require("dotenv").config();

const SHOP = process.env.SHOPIFY_DOMAIN;
const TOKEN = process.env.SHOPIFY_ACCESSTOKEN;
const SHOP_LOCATION =  process.env.SHOPIFY_LOCATION;


async function getFirstLocationId() {
  const query = `
    {
      locations(first: 1) {
        edges {
          node {
            id
            name
          }
        }
      }
    }
  `;

  const res = await axios.post(`https://${SHOP}/admin/api/2024-07/graphql.json`, { query }, {
    headers: {
      'X-Shopify-Access-Token': TOKEN,
      'Content-Type': 'application/json'
    }
  });

  const location = res.data.data.locations.edges[0]?.node;
  if (!location) throw new Error("No location found");

  console.log(`Location: "${location.name}" (${location.id})`);
  return location.id;
}


async function getInventoryItemIdFromSKU(sku) {
  const query = `
    {
      productVariants(first: 1, query: "sku:${sku}") {
        edges {
          node {
            sku
            inventoryItem {
              id
            }
          }
        }
      }
    }
  `;

  const res = await axios.post(`https://${SHOP}/admin/api/2024-07/graphql.json`, { query }, {
    headers: {
      'X-Shopify-Access-Token': TOKEN,
      'Content-Type': 'application/json'
    }
  });

  const variants = res.data.data.productVariants.edges;
  if (variants.length === 0) throw new Error(`SKU ${sku} not found`);

  return variants[0].node.inventoryItem.id;
}

async function getInventoryQuantities(inventoryItemId) {
  const query = `
    {
      inventoryItem(id: "${inventoryItemId}") {
        inventoryLevels(first: 5) {
          edges {
            node {
              location {
                name
              }
              quantities(names: ["available"]) {
                name
                quantity
              }
            }
          }
        }
      }
    }
  `;

  const res = await axios.post(`https://${SHOP}/admin/api/2024-07/graphql.json`, { query }, {
    headers: {
      'X-Shopify-Access-Token': TOKEN,
      'Content-Type': 'application/json'
    }
  });
if (!res.data.data.inventoryItem) {
  console.error("InventoryItem not found:", inventoryItemId);
  console.error("Hela svaret:", JSON.stringify(res.data, null, 2));
  throw new Error("InventoryItem not found");
}

  const levels = res.data.data.inventoryItem.inventoryLevels.edges.map(edge => {
    const available = edge.node.quantities.find(q => q.name === "available")?.quantity;
    return {
      location: edge.node.location.name,
      available
    };
  });

  return levels;
}

async function setInventoryLevelFromSKU(sku, newQuantity) {
  const inventoryItemId = await getInventoryItemIdFromSKU(sku);
  const locationId = SHOP_LOCATION;

  const mutation = `
    mutation {
      inventorySetQuantities(
        input: {
          name: "available",
          reason: "correction",
          ignoreCompareQuantity: true,
          quantities: [
            {
              inventoryItemId: "${inventoryItemId}",
              locationId: "${locationId}",
              quantity: ${newQuantity},
            }
          ]
        }
      ) {
        userErrors {
          field
          message
        }
      }
    }
  `;

  const res = await axios.post(`https://${SHOP}/admin/api/2024-07/graphql.json`, { query: mutation }, {
    headers: {
      'X-Shopify-Access-Token': TOKEN,
      'Content-Type': 'application/json'
    }
  });


// Debugging prints
if (res.data.errors) {
  console.error("❌ GraphQL errors:", JSON.stringify(res.data.errors, null, 2));
}
if (!res.data.data || !res.data.data.inventorySetQuantities) {
  console.error("❌ Mutation failed. Full response:");
  console.error(JSON.stringify(res.data, null, 2));
  throw new Error("inventorySetQuantities missing in response");
}

  const result = res.data.data.inventorySetQuantities;
  if (result.userErrors.length > 0) {
    console.error("❌ API Errors:", result.userErrors);
    throw new Error("Failed to update quantity");
  }

}

module.exports = {
  setInventoryLevelFromSKU
};