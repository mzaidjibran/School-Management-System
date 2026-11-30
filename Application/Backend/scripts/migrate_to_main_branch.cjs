const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config({ path: 'C:/SMS/School-Management-System/Application/Backend/.env' });

async function linkToMainBranch() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    
    // Find the latest branch
    const branch = await mongoose.connection.db.collection('branches').findOne({});
    if (!branch) {
      console.error('No branch found!');
      process.exit(1);
    }

    console.log(`Target Branch: "${branch.name}" (ID: ${branch._id})`);

    const classRes = await mongoose.connection.db.collection('classes').updateMany(
      {},
      { $set: { branch: branch._id } }
    );
    console.log(`Updated classes: ${classRes.modifiedCount}`);

    const studentRes = await mongoose.connection.db.collection('students').updateMany(
      {},
      { $set: { branch: branch._id } }
    );
    console.log(`Updated students: ${studentRes.modifiedCount}`);

    const teacherRes = await mongoose.connection.db.collection('teachers').updateMany(
      {},
      { $set: { branch: branch._id } }
    );
    console.log(`Updated teachers: ${teacherRes.modifiedCount}`);

    await mongoose.disconnect();
    console.log('Migration completed successfully!');
  } catch (err) {
    console.error(err);
  }
}

linkToMainBranch();
