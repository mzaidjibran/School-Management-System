const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config({ path: 'C:/SMS/School-Management-System/Application/Backend/.env' });

async function inspectAll() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    
    console.log('=== USERS ===');
    const users = await mongoose.connection.db.collection('users').find({}).toArray();
    users.forEach(u => console.log(`User: ${u._id} | Role: ${u.role} | Email: "${u.email}" | Name: "${u.Name || u.name}" | createdBy: ${u.createdBy} | studentRef: ${u.studentRef}`));

    console.log('\n=== STUDENTS ===');
    const students = await mongoose.connection.db.collection('students').find({}).toArray();
    students.forEach(s => console.log(`Student: ${s._id} | Roll: "${s.rollNumber}" | Name: "${s.firstName} ${s.lastName}" | Class: ${s.currentClass} | createdBy: ${s.createdBy} | Branch: ${s.branch}`));

    console.log('\n=== CLASSES ===');
    const classes = await mongoose.connection.db.collection('classes').find({}).toArray();
    classes.forEach(c => console.log(`Class: ${c._id} | Name: "${c.name}" | Section: "${c.section}" | createdBy: ${c.createdBy} | Branch: ${c.branch}`));

    console.log('\n=== TEACHERS ===');
    const teachers = await mongoose.connection.db.collection('teachers').find({}).toArray();
    teachers.forEach(t => console.log(`Teacher: ${t._id} | Name: "${t.name}" | Email: "${t.email}" | createdBy: ${t.createdBy} | Branch: ${t.branch}`));

    console.log('\n=== HOMEWORKS ===');
    const homeworks = await mongoose.connection.db.collection('homeworks').find({}).toArray();
    homeworks.forEach(h => console.log(`Homework: ${h._id} | Title: "${h.title}" | Class: ${h.class} | Teacher: ${h.teacher} | createdBy: ${h.createdBy} | Branch: ${h.branch}`));

    await mongoose.disconnect();
  } catch (err) {
    console.error(err);
  }
}
inspectAll();
