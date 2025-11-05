const { S3Client, GetObjectCommand, PutObjectCommand} = require("@aws-sdk/client-s3");
const s3 = new S3Client({ region: "eu-north-1" });

const bucketName = "yesterdaystock";
const key = "oldJson.json";

async function getYesterdayBucket(){
  try {
    const command = new GetObjectCommand({
      Bucket: bucketName,
      Key: key,
    });

    const response = await s3.send(command);

    const streamToString = (stream) =>
      new Promise((resolve, reject) => {
        const chunks = [];
        stream.on("data", (chunk) => chunks.push(chunk));
        stream.on("error", reject);
        stream.on("end", () =>
          resolve(Buffer.concat(chunks).toString("utf-8"))
        );
      });

    const fileContent = await streamToString(response.Body);
    return JSON.parse(fileContent);
  }
catch (error) {
    console.error("Error:", error);
  }
};


async function putBucket(jsonData, fileKey = key) {
  try {
    const body = JSON.stringify(jsonData, null, 2);
    const input = {
      Body: body,
      Bucket: bucketName,
      Key: fileKey,
      ContentType: "application/json"
    };
    
    const command = new PutObjectCommand(input);
    const response = await s3.send(command);
    console.log("✅ File uploaded successfully:", response);
  } catch (error) {
    console.error("❌ Error uploading file:", error);
    return { success: false, error };
  }
}

module.exports = { 
  getYesterdayBucket, putBucket, handler
};
