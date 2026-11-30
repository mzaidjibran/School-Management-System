const mongoose = require('mongoose');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');
dotenv.config({ path: 'C:/SMS/School-Management-System/Application/Backend/.env' });

async function backupDb() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const dbName = mongoose.connection.name;
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupDir = path.join(__dirname, '..', 'backup', `PBHS_backup_${timestamp}`);
    
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }

    console.log(`Starting backup of DB "${dbName}" to ${backupDir}...`);
    const collections = await mongoose.connection.db.listCollections().toArray();
    
    const summary = {};
    for (const col of collections) {
      const docs = await mongoose.connection.db.collection(col.name).find({}).toArray();
      const filePath = path.join(backupDir, `${col.name}.json`);
      fs.writeFileSync(filePath, JSON.stringify(docs, null, 2), 'utf8');
      summary[col.name] = docs.length;
      console.log(`✓ Backed up ${col.name}: ${docs.length} documents`);
    }

    const summaryPath = path.join(backupDir, 'summary.json');
    fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2), 'utf8');
    console.log('--- ALL COLLECTIONS BACKED UP SUCCESSFULLY ---');
    console.log('Backup saved at:', backupDir);

    await mongoose.disconnect();
    return backupDir;
  } catch (err) {
    console.error('Backup failed:', err);
    throw err;
  }
}

backupDb();
