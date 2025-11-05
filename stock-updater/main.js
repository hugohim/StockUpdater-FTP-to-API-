
const ftp = require('./ftpFull');
const xmltojson = require('./xmlToJson');
const shopify = require('./shopifyConnection');
const s3 = require('./s3Connection');
let products = [];
const xmlFilePath  = "/tmp/web_stockstatus_newitemid.xml";  
const oldProductsPath = "./stockData/oldJson.json";

exports.handler = async (event) => {
  console.log("Lambda running updateInventoryChange()");
  await updateInventoryChange();
  return { statusCode: 200, body: "Done" };
};

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function testPrintJSon() {
  for (let i = 0; i < products.length; i++) {
    console.log(`Product SKU: ${products[i].ItemId}, Inventory Status: ${products[i].OnHandAvailPhysical}, Index: ${i}`);
  }
}

async function updateInventoryFull() {
  try {
    await ftp.downloadStockFile();
     products = await xmltojson.parseXMLFULL(xmlFilePath);
    console.log("✅ Inventory full update completed.");
  } catch (err) {
    console.error("❌ Error in inventory update:", err);
    return;
  }

  for (let i = 0; i < products.length; i++) {
    const sku = products[i].ItemId;
    const stock = Number(products[i].OnHandAvailPhysical);

    try {
      console.log(`🔄 Uppdaterar produkt ${i + 1}/${products.length}: SKU ${sku}`);
      await shopify.setInventoryLevelFromSKU(sku, stock);
    } catch (err) {
      console.error(`❌ Failed for SKU: ${sku}:`, err.message);
    }
    await sleep(7);//prevent rate limiting
  }

  console.log('✅ All products updated!');
}

async function updateInventoryChange() {
  try {
    let oldProducts = [];
    try {
     oldProducts = await s3.getYesterdayBucket();
      console.log(`📁 Read ${oldProducts.length} products from oldProducts.json`);
    } catch (err) {
      console.warn("⚠️ Could not read oldProducts.json", err.message);
      return;
    }


    await ftp.downloadStockFile();            
    const currentProducts = await xmltojson.parseXMLFULL(xmlFilePath);
    console.log("✅ New stock data fetched and formatted.");

    const changedProducts = getChanged(oldProducts, currentProducts);
    console.log("Number of products to update: " + changedProducts.length)

    for (let i = 0; i < changedProducts.length; i++) {
      const product = changedProducts[i];
      const sku = product.ItemId;
      const stock = Number(product.OnHandAvailPhysical);
      
      try {
        await shopify.setInventoryLevelFromSKU(sku, stock);
      } catch (err) {
        console.error(`❌ Failed for SKU: ${sku}:`, err.message);
      }
      await sleep();
    }
    
    await s3.putBucket(currentProducts);
    console.log(`✅ All done ${changedProducts.length} products updated! `);

  } catch (err) {
    console.error("❌ Error in inventory change update:", err);
  }
}

function getChanged(oldJson, newJson) { 
    const oldProductsMap = new Map();
    oldJson.forEach(product => {
      oldProductsMap.set(product.ItemId, product.OnHandAvailPhysical);
    });

    const changedProducts = [];
    newJson.forEach(currentProduct => {
      const itemId = currentProduct.ItemId;
      const currentStock = currentProduct.OnHandAvailPhysical;
      const lastStock = oldProductsMap.get(itemId);
      
      if (lastStock === undefined || lastStock !== currentStock) {
        changedProducts.push({
          ItemId: itemId,
          OnHandAvailPhysical: currentStock,
          previousStock: lastStock || '0'
        });
      }
    });

    console.log(`🔍 Found ${changedProducts.length} products with changed inventory levels`);
    
    if (changedProducts.length === 0) {
      console.log("✅ No changes needed!");
      return changedProducts;
    }
    return changedProducts;
}

//updateInventoryFull(); 
//updateInventoryChange();