const express = require('express');
const cors = require('cors');
const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.text({ limit: '50mb' }));

// Serve static files
app.use(express.static(path.join(__dirname)));

// Store current Firebase config in memory
let currentServiceAccount = null;
let firebaseApp = null;
let db = null;

// Load default service account key if exists
const defaultKeyPath = path.join(__dirname, 'serviceAccountKey.json');
if (fs.existsSync(defaultKeyPath)) {
  try {
    currentServiceAccount = require('./serviceAccountKey.json');
    initializeFirebase(currentServiceAccount);
    console.log('✓ Loaded default serviceAccountKey.json');
  } catch (error) {
    console.error('✗ Failed to load default serviceAccountKey.json:', error.message);
  }
}

function initializeFirebase(serviceAccount) {
  try {
    if (firebaseApp) {
      firebaseApp.delete();
    }
    firebaseApp = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
    db = firebaseApp.firestore();
    currentServiceAccount = serviceAccount;
    console.log('✓ Firebase initialized successfully');
    return true;
  } catch (error) {
    console.error('✗ Firebase initialization failed:', error.message);
    return false;
  }
}

// API: Upload/Update Firebase config
app.post('/api/config/upload', async (req, res) => {
  try {
    const configJson = req.body;

    // Validate config
    if (!configJson.project_id || !configJson.private_key || !configJson.client_email) {
      return res.status(400).json({
        success: false,
        error: 'Invalid Firebase service account key. Missing required fields.'
      });
    }

    // Try to initialize with new config
    const success = initializeFirebase(configJson);
    
    if (!success) {
      return res.status(400).json({
        success: false,
        error: 'Failed to initialize Firebase with provided config'
      });
    }

    res.json({
      success: true,
      message: 'Firebase config updated successfully',
      projectId: configJson.project_id
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

// API: Get current config info
app.get('/api/config/status', async (req, res) => {
  if (!currentServiceAccount) {
    return res.json({
      success: false,
      configured: false,
      message: 'No Firebase config loaded. Please upload serviceAccountKey.json'
    });
  }

  res.json({
    success: true,
    configured: true,
    projectId: currentServiceAccount.project_id,
    clientEmail: currentServiceAccount.client_email
  });
});

// Initialize Firebase Admin SDK
// ต้องใส่ service account key file

// API: ดึงรายชื่อ collection ทั้งหมด
app.get('/api/collections', async (req, res) => {
  if (!db) {
    return res.status(503).json({
      success: false,
      error: 'Firebase not configured. Please upload serviceAccountKey.json'
    });
  }

  try {
    const collections = await db.listCollections();
    const collectionNames = collections.map(col => col.id);
    res.json({
      success: true,
      collections: collectionNames,
      count: collectionNames.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// API: ดึงข้อมูลจาก collection พิเศษ
app.get('/api/collection/:collectionName', async (req, res) => {
  if (!db) {
    return res.status(503).json({
      success: false,
      error: 'Firebase not configured. Please upload serviceAccountKey.json'
    });
  }

  try {
    const { collectionName } = req.params;
    
    // ตรวจสอบชื่อ collection
    if (!collectionName || collectionName.includes('..') || collectionName.includes('/')) {
      return res.status(400).json({
        success: false,
        error: 'Invalid collection name'
      });
    }

    const snapshot = await db.collection(collectionName).get();
    const data = [];
    
    snapshot.forEach(doc => {
      data.push({
        id: doc.id,
        ...doc.data()
      });
    });

    res.json({
      success: true,
      collection: collectionName,
      data: data,
      count: data.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// API: ดึงข้อมูลจาก collection หลาย ๆ อัน
app.post('/api/export', async (req, res) => {
  if (!db) {
    return res.status(503).json({
      success: false,
      error: 'Firebase not configured. Please upload serviceAccountKey.json'
    });
  }

  try {
    const { collections } = req.body;

    if (!Array.isArray(collections) || collections.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'collections array is required'
      });
    }

    const allData = {};
    let totalDocs = 0;

    for (const collectionName of collections) {
      try {
        const snapshot = await db.collection(collectionName).get();
        allData[collectionName] = [];
        
        snapshot.forEach(doc => {
          allData[collectionName].push({
            id: doc.id,
            ...doc.data()
          });
        });

        totalDocs += allData[collectionName].length;
        console.log(`✓ ${collectionName}: ${allData[collectionName].length} documents`);
      } catch (error) {
        console.warn(`✗ ${collectionName}: ${error.message}`);
        allData[collectionName] = { error: error.message };
      }
    }

    res.json({
      success: true,
      data: allData,
      totalDocs: totalDocs,
      collectionsCount: collections.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🔥 Firestore Export Backend running on http://localhost:${PORT}`);
  console.log(`GET  http://localhost:${PORT}/api/collections - ดึงรายชื่อ collection ทั้งหมด`);
  console.log(`GET  http://localhost:${PORT}/api/collection/:collectionName - ดึงข้อมูล collection เดียว`);
  console.log(`POST http://localhost:${PORT}/api/export - ดึงข้อมูลหลาย collections`);
});
