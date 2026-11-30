const mongoose = require('mongoose');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');
dotenv.config({ path: 'C:/SMS/School-Management-System/Application/Backend/.env' });

async function clearSmsData() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const dbName = mongoose.connection.name;
    
    // SAFETY CHECK: Ensure we are ONLY in PBHS
    if (dbName !== 'PBHS') {
      throw new Error(`SAFETY ABORT: Current database is "${dbName}". Expected "PBHS". Aborting!`);
    }

    console.log(`Connected safely to database: "${dbName}"`);
    console.log('SAFETY VERIFIED: Target is strictly PBHS. Other databases (such as "test") will NOT be touched.');

    const collectionsToClear = [
      'attendances',
      'staffattendances',
      'fees',
      'results',
      'exams',
      'students',
      'teachers',
      'payrolls',
      'expenses',
      'homeworks',
      'teacherdiaries',
      'timetables',
      'leaves',
      'notices',
      'notifications',
      'refreshtokens',
      'classes',
      'subjects',
      'branches',
      'certificates',
      'otps'
    ];

    const results = {};

    for (const colName of collectionsToClear) {
      try {
        const col = mongoose.connection.db.collection(colName);
        const countBefore = await col.countDocuments();
        const deleteRes = await col.deleteMany({});
        results[colName] = { before: countBefore, deleted: deleteRes.deletedCount };
        console.log(`✓ Cleared collection "${colName}": ${deleteRes.deletedCount} documents deleted.`);
      } catch (e) {
        console.warn(`Could not clear collection "${colName}":`, e.message);
      }
    }

    // Handle 'users' collection carefully: PRESERVE ADMINS
    const usersCol = mongoose.connection.db.collection('users');
    const adminCount = await usersCol.countDocuments({ role: 'admin' });
    const nonAdminCount = await usersCol.countDocuments({ role: { $ne: 'admin' } });
    console.log(`\nUsers Collection: Found ${adminCount} Admins (KEEPING), ${nonAdminCount} non-admins (DELETING).`);
    
    const userDeleteRes = await usersCol.deleteMany({ role: { $ne: 'admin' } });
    results['users (non-admin)'] = { before: nonAdminCount, deleted: userDeleteRes.deletedCount };
    console.log(`✓ Deleted ${userDeleteRes.deletedCount} non-admin user accounts.`);
    
    const remainingAdmins = await usersCol.find({}).project({ password: 0 }).toArray();
    console.log('Preserved Admin accounts in database:');
    remainingAdmins.forEach(a => console.log(`  - ${a.Name || a.name} (${a.email}) [role: ${a.role}]`));

    console.log('\n=============================================');
    console.log('CLEANUP SUMMARY:');
    console.log(JSON.stringify(results, null, 2));
    console.log('=============================================');

    await mongoose.disconnect();
    console.log('Database disconnected cleanly.');
  } catch (err) {
    console.error('Error during data cleanup:', err);
    process.exit(1);
  }
}

clearSmsData();
