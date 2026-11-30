const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config({ path: 'C:/SMS/School-Management-System/Application/Backend/.env' });

async function listDbs() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const admin = mongoose.connection.db.admin();
    const dbs = await admin.listDatabases();
    console.log('Databases on MongoDB cluster:', dbs.databases.map(d => `${d.name} (${d.sizeOnDisk} bytes)`));
    await mongoose.disconnect();
  } catch (err) {
    console.error('Error listing DBs:', err);
  }
}
listDbs();
