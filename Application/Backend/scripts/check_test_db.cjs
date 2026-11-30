const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config({ path: 'C:/SMS/School-Management-System/Application/Backend/.env' });

async function checkTestDb() {
  try {
    const testUri = process.env.MONGO_URI.replace('/PBHS?', '/test?');
    const conn = await mongoose.createConnection(testUri).asPromise();
    const cols = await conn.db.listCollections().toArray();
    console.log('Collections in "test" DB:');
    for (const c of cols) {
      const count = await conn.db.collection(c.name).countDocuments();
      console.log(`- ${c.name}: ${count}`);
    }
    await conn.close();
  } catch (err) {
    console.error(err);
  }
}
checkTestDb();
