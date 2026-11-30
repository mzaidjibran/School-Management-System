const mongoose = require('mongoose');
require('dotenv').config({ path: 'C:/SMS/School-Management-System/Application/Backend/.env' });

async function check() {
  await mongoose.connect(process.env.MONGO_URI);
  const s = await mongoose.connection.db.collection('students').findOne({ firstName: 'Asgar' });
  console.log(s);
  await mongoose.disconnect();
}
check();
