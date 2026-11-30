const mongoose = require('mongoose');
require('dotenv').config({ path: 'C:/SMS/School-Management-System/Application/Backend/.env' });

async function testHw() {
  await mongoose.connect(process.env.MONGO_URI);
  const asgar = await mongoose.connection.db.collection('students').findOne({ firstName: 'Asgar' });
  console.log(`Asgar's Class: ${asgar.currentClass}`);
  
  const hwForAsgar = await mongoose.connection.db.collection('homeworks').find({ class: asgar.currentClass }).toArray();
  console.log(`Homeworks for Asgar's Class: ${hwForAsgar.length}`);

  const zain = await mongoose.connection.db.collection('students').findOne({ firstName: 'Muhammad' });
  console.log(`Zain's Class: ${zain.currentClass}`);

  const hwForZain = await mongoose.connection.db.collection('homeworks').find({ class: zain.currentClass }).toArray();
  console.log(`Homeworks for Zain's Class: ${hwForZain.length}`);

  await mongoose.disconnect();
}
testHw();
