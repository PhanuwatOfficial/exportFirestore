# Firestore Export Tool

## วิธีการติดตั้ง

### 1. ดาวน์โหลด Service Account Key
- ไปที่ [Firebase Console](https://console.firebase.google.com/)
- เลือก Project `pdtn-4f7ce`
- ไปที่ **Project Settings** > **Service Accounts** > **Firebase Admin SDK**
- คลิก **Generate New Private Key**
- Save ไฟล์ไว้ชื่อ `serviceAccountKey.json` ในโฟลเดอร์ `exp_firestore`

### 2. ติดตั้ง Dependencies
```bash
npm install
```

### 3. รัน Backend Server
```bash
npm start
```

ถ้าสำเร็จจะเห็น:
```
🔥 Firestore Export Backend running on http://localhost:5000
```

### 4. เปิด index.html
- เปิดไฟล์ `index.html` ในเบราว์เซอร์
- ระบบจะ auto-detect collection ทั้งหมด
- คลิก **Export All Collections** เพื่อดึงข้อมูล

---

## API Endpoints

### ดึงรายชื่อ Collection ทั้งหมด
```
GET http://localhost:5000/api/collections
```

**Response:**
```json
{
  "success": true,
  "collections": ["audit_trail", "users", "products"],
  "count": 3
}
```

### ดึงข้อมูล Collection เดียว
```
GET http://localhost:5000/api/collection/audit_trail
```

**Response:**
```json
{
  "success": true,
  "collection": "audit_trail",
  "data": [...],
  "count": 100
}
```

### ดึงข้อมูลหลาย Collections
```
POST http://localhost:5000/api/export
Content-Type: application/json

{
  "collections": ["audit_trail", "users", "products"]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "audit_trail": [...],
    "users": [...],
    "products": [...]
  },
  "totalDocs": 500,
  "collectionsCount": 3
}
```

---

## ไฟล์โครงสร้าง
```
exp_firestore/
├── index.html                (Frontend UI)
├── package.json              (Dependencies)
├── server.js                 (Backend Server)
├── serviceAccountKey.json    (Firebase Credentials - ต้องทำเอง)
├── .env.example              (Config example)
└── README.md                 (This file)
```

---

## Troubleshooting

### ❌ Error: Cannot find module 'firebase-admin'
```bash
npm install
```

### ❌ Error: Cannot find 'serviceAccountKey.json'
- ต้องดาวน์โหลด Service Account Key จาก Firebase Console
- ต้องตั้งชื่อเป็น `serviceAccountKey.json` พอดี

### ❌ Backend ไม่เชื่อมต่อ
- ตรวจสอบว่า backend รันที่ port 5000 (`npm start`)
- ตรวจสอบ CORS settings ใน browser console

---

## Security Note
⚠️ **ไม่ควร commit `serviceAccountKey.json` ออกมา** เพราะมี credentials ที่ไวต่อการป้องกัน
