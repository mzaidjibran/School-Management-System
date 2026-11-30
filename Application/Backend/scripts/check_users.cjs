const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config({ path: 'C:/SMS/School-Management-System/Application/Backend/.env' });

async function checkUsers() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const users = await mongoose.connection.db.collection('users').find({}).toArray();
    console.log(`Total users: ${users.length}`);
    const roles = {};
    users.forEach(u => {
      roles[u.role] = (roles[u.role] || 0) + 1;
    });
    console.log('Roles breakdown:', roles);
    
    const admins = users.filter(u => u.role === 'admin' || u.role === 'superadmin' || u.isAdmin);
    console.log('Admins count:', admins.length);
    admins.forEach(a => {
      console.log(`Admin: ID=${a._id}, Email=${a.email}, Name=${a.name || a.Name}, Role=${a.role}`);
    });
    await mongoose.disconnect();
  } catch (err) {
    console.error('Error:', err);
  }
}
checkUsers();
