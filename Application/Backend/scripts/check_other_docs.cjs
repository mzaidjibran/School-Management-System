const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config({ path: 'C:/SMS/School-Management-System/Application/Backend/.env' });

async function checkOtherDocs() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const cols = ['students', 'teachers', 'classes', 'subjects', 'notifications', 'fees', 'attendances'];
    for (const c of cols) {
      const docs = await mongoose.connection.db.collection(c).find({}).toArray();
      if (docs.length > 0) {
        console.log(`${c} count: ${docs.length}, branches:`, docs.map(d => d.branch));
      }
    }
    await mongoose.disconnect();
  } catch (err) {
    console.error(err);
  }
}
checkOtherDocs();
