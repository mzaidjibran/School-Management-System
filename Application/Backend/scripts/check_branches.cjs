const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config({ path: 'C:/SMS/School-Management-System/Application/Backend/.env' });

async function checkBranches() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const branches = await mongoose.connection.db.collection('branches').find({}).toArray();
    console.log('Branches:', branches.map(b => ({ id: b._id, name: b.name, code: b.code })));
    await mongoose.disconnect();
  } catch (err) {
    console.error('Error:', err);
  }
}
checkBranches();
