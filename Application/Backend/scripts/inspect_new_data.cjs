const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config({ path: 'C:/SMS/School-Management-System/Application/Backend/.env' });

async function inspectData() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    
    console.log('--- BRANCHES ---');
    const branches = await mongoose.connection.db.collection('branches').find({}).toArray();
    console.log(branches);

    console.log('\n--- CLASSES ---');
    const classes = await mongoose.connection.db.collection('classes').find({}).toArray();
    console.log(classes);

    console.log('\n--- STUDENTS ---');
    const students = await mongoose.connection.db.collection('students').find({}).toArray();
    console.log(students);

    console.log('\n--- TEACHERS ---');
    const teachers = await mongoose.connection.db.collection('teachers').find({}).toArray();
    console.log(teachers);

    await mongoose.disconnect();
  } catch (err) {
    console.error(err);
  }
}
inspectData();
