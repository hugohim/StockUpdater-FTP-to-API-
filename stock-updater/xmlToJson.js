const fs = require("fs");
const { XMLParser} = require("fast-xml-parser");

//not used yet
async function parseInventoryXML(filePath) {
    const parser = new xml2js.Parser({ explicitArray: false });

    try {
        const xmlData = fs.readFileSync(filePath, "utf8");
        const jsonResult = await parser.parseStringPromise(xmlData);

        const inventTables = jsonResult?.Export?.Service?.Body?.InventTable || [];

        const parsedInventory = inventTables.map(item => {
            return {
                sku: item.ItemId,
                stock: parseFloat(item.OnHandAvailPhysical) || 0
            };
        });
        console.log(parsedInventory);
        
        return parsedInventory;
    } catch (err) {
        console.error("❌ Error in parsing", err);
        return [];
    }
}


function parseXMLFULL(xmlFilePath) {
    const xml = fs.readFileSync(xmlFilePath, "utf8");
    const parser = new XMLParser();
    

    const json = parser.parse(xml);
    jsonCleaned = formatJson(json);

    return jsonCleaned;
}


function formatJson(jsonRaw) {
    try {
        const data = jsonRaw;

        const items = data?.Export?.Service?.Body?.InventTable || [];
        
        const result = items
        .filter(item => item.ItemId.toString() !== "999.12111")//faulty item
        .map(item => ({
          ItemId: item.ItemId.toString(),
          OnHandAvailPhysical: item.OnHandAvailPhysical.toString()
        }));
      
        return result;
    } catch (error) {
        console.error("❌ Error handling JSON:", error.message);
    }
}


module.exports = {
    parseXMLFULL
};

//formatJson("stock-updater/stockData/full_stock.json", "stock-updater/stockData/formatted_stock.json");
//parseXMLFULL("stock-updater/stockData/web_stockstatus_newitemid.xml", "stock-updater/stockData/full_stock.json");

