require("dotenv").config();
const ftp = require("basic-ftp");
const path = require("path");
const fs = require("fs");

async function downloadStockFile() {
    const client = new ftp.Client();

    try {
        await client.access({
            host: process.env.FTP_HOST,
            user: process.env.FTP_USER,
            password: process.env.FTP_PASSWORD,
            secure: false,
        });

        const remoteFilePath = process.env.FTP_REMOTE_PATH_FULL;
        const fileName = path.basename(remoteFilePath);

        const localDir = path.join(__dirname, "stockData");
        if (!fs.existsSync(localDir)) {
            fs.mkdirSync(localDir);
        }

        const localFilePath = "/tmp/web_stockstatus_newitemid.xml"; 
    

        await client.downloadTo(localFilePath, remoteFilePath);
        console.log(`✅File downloaded to: ${localFilePath}`);
    } catch (err) {
        console.error("❌ Error in download: ", err.message);
    }

    client.close();
}
module.exports = {
    downloadStockFile,
};

//downloadStockFile();