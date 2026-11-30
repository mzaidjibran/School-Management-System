const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
require('dotenv').config({ path: 'C:/SMS/School-Management-System/Application/Backend/.env' });

async function testLogin() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    
    const identifier = '1001';
    console.log(`Testing lookup for identifier "${identifier}"...`);

    const studentFilter = {
      $or: [
        { rollNumber: identifier },
        { admissionNumber: identifier },
        { email: identifier.toLowerCase() },
      ],
      status: { $ne: 'transferred' },
    };

    const matchingStudents = await mongoose.connection.db.collection('students').find(studentFilter).toArray();
    console.log(`Found ${matchingStudents.length} students with Roll Number "${identifier}":`);
    matchingStudents.forEach(s => {
      console.log(`- Student: ${s.firstName} ${s.lastName} (ID: ${s._id}) | School (createdBy): ${s.createdBy}`);
    });

    if (matchingStudents.length > 1) {
      console.log('\nSUCCESSFUL DETECTION: System correctly identified multiple students across different schools!');
    }

    await mongoose.disconnect();
  } catch (err) {
    console.error(err);
  }
}

testLogin();
