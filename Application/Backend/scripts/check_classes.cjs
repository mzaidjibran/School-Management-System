const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config({ path: 'C:/SMS/School-Management-System/Application/Backend/.env' });

async function checkClasses() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const classes = await mongoose.connection.db.collection('classes').find({}).toArray();
    console.log('Classes count:', classes.length);
    console.log('Sample classes:', classes.slice(0, 5).map(c => ({ name: c.name || c.className, branch: c.branch })));
    await mongoose.disconnect();
  } catch (err) {
    console.error(err);
  }
}
checkClasses();
