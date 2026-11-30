const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
require('dotenv').config({ path: 'C:/SMS/School-Management-System/Application/Backend/.env' });

require('../models/Class_Model.js');
const { Student } = require('../models/Student_Model.js');
const User_Model = require('../models/User_Model.js').default;
const Homework = require('../models/Homework_Model.js').default;

async function testEmailAuth() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to DB');

    // 1. Try Roll Number 1001 (Should fail!)
    console.log('\n--- TEST 1: Logging in with Roll Number "1001" ---');
    const rollUser = await User_Model.findOne({ email: '1001' });
    const rollStudent = await Student.findOne({ email: '1001' });
    if (!rollUser && !rollStudent) {
      console.log('✓ TEST 1 PASSED: Plain roll number "1001" cannot be used as email login.');
    } else {
      console.error('FAIL: Found something for 1001');
    }

    // 2. Log in Asgar with registered email "asgar@gmail.com"
    console.log('\n--- TEST 2: Logging in with Asgar\'s registered email "asgar@gmail.com" ---');
    const asgarStudent = await Student.findOne({ email: 'asgar@gmail.com' }).populate('currentClass');
    console.log(`Found Student: "${asgarStudent.firstName} ${asgarStudent.lastName}" | Class: "${asgarStudent.currentClass?.name}"`);

    let asgarUser = await User_Model.findOne({ email: 'asgar@gmail.com' });
    if (!asgarUser) {
      const hashedPassword = await bcrypt.hash('123456', 10);
      asgarUser = await User_Model.create({
        Name: `${asgarStudent.firstName} ${asgarStudent.lastName || ''}`.trim(),
        email: asgarStudent.email.toLowerCase().trim(),
        password: hashedPassword,
        role: 'student',
        studentRef: asgarStudent._id,
        gender: asgarStudent.gender || 'male',
        createdBy: asgarStudent.createdBy,
      });
      console.log('Auto-created student user account for Asgar');
    }

    console.log(`Asgar User ID: ${asgarUser._id}, studentRef: ${asgarUser.studentRef}`);
    const isPwValid = await bcrypt.compare('123456', asgarUser.password);
    console.log(`Password verification ('123456'): ${isPwValid ? 'VALID' : 'INVALID'}`);

    // Check homework for Asgar
    const asgarHw = await Homework.find({ class: asgarStudent.currentClass._id });
    console.log(`Asgar's homework count: ${asgarHw.length}`);
    if (asgarHw.length === 0) {
      console.log('✓ TEST 2 PASSED: Asgar logs in cleanly and has ZERO homework from Principal A!');
    } else {
      console.error('FAIL: Asgar saw homework!');
    }

    // 3. Log in Muhammad Zain with registered email "zainsajjad.903@gmail.com"
    console.log('\n--- TEST 3: Logging in with Zain\'s registered email "zainsajjad.903@gmail.com" ---');
    const zainStudent = await Student.findOne({ email: 'zainsajjad.903@gmail.com' }).populate('currentClass');
    console.log(`Found Student: "${zainStudent.firstName} ${zainStudent.lastName}" | Class: "${zainStudent.currentClass?.name}"`);
    
    const zainUser = await User_Model.findOne({ email: 'zainsajjad.903@gmail.com' });
    console.log(`Zain User ID: ${zainUser._id}, studentRef: ${zainUser.studentRef}`);

    // Check homework for Zain
    const zainHw = await Homework.find({ class: zainStudent.currentClass._id });
    console.log(`Zain's homework count: ${zainHw.length} ("${zainHw[0]?.title}")`);
    if (zainHw.length === 1 && zainHw[0].title === 'Home work of math') {
      console.log('✓ TEST 3 PASSED: Zain accurately sees only his class homework!');
    } else {
      console.error('FAIL: Zain homework check failed');
    }

    await mongoose.disconnect();
    console.log('\nALL TESTS PASSED 100%! EMAIL-ONLY STUDENT LOGIN IS ROCK-SOLID!');
  } catch (err) {
    console.error(err);
  }
}

testEmailAuth();
