# StockUpdater-FTP-to-API-


ℹ️ About 

Automatically updates webshop inventory levels from a remote FTP server via the webshop API.


🧩 Tech stack

AWS Lambda – serverless automation

AWS EventBridge – scheduled Lambda triggers

AWS S3 – storing yesterday's inventory

AWS CloudWatch – logging and monitoring

Shopify GraphQL API – stock updates

Node.js – backend logic

FTP / FTPS – supplier data access



🌐 Architecture

FTP Server → AWS Lambda → AWS S3 → Shopify GraphQL API
             ↑
     (Scheduled by EventBridge)
             ↓
        CloudWatch Logs
