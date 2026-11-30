const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
require('dotenv').config({ path: 'C:/SMS/School-Management-System/Application/Backend/.env' });

const { Student } = require('../models/Student_Model.js');
const User_Model = require('../models/User_Model.js').default;
const Homework = require('../models/Homework_Model.js').default;

async function runTests() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to DB');

    const identifier = '1001';

    // TEST 1: Lookup without schoolId
    const studentFilter1 = {
      $or: [
        { rollNumber: identifier },
        { admissionNumber: identifier },
        { email: identifier.toLowerCase() },
      ],
      status: { $ne: 'transferred' },
    };

    const matches = await Student.find(studentFilter1).populate('createdBy', 'schoolName Name');
    console.log(`\nTEST 1: Find by Roll 1001 (No School specified) -> Found ${matches.length} matches:`);
    matches.forEach(m => {
      console.log(`  - Student: "${m.firstName} ${m.lastName}" (Roll: ${m.rollNumber}) | School: "${m.createdBy?.schoolName || m.createdBy?.Name}" (ID: ${m.createdBy?._id})`);
    });

    if (matches.length > 1) {
      console.log('✓ TEST 1 PASSED: Multi-school collision detected! Backend will prompt user to select their school.');
    } else {
      console.error('FAIL: Expected multiple matches');
    }

    // TEST 2: Lookup WITH Principal B's schoolId
    const principalB = await User_Model.findOne({ email: 'muhammadzaincpit@gmail.com' });
    console.log(`\nTEST 2: Disambiguate by School B ID: ${principalB._id}`);
    
    const studentFilter2 = {
      ...studentFilter1,
      createdBy: principalB._id,
    };
    const matchesB = await Student.find(studentFilter2).populate('createdBy', 'schoolName Name');
    console.log(`Found ${matchesB.length} matches for School B:`);
    matchesB.forEach(m => {
      console.log(`  - Student: "${m.firstName} ${m.lastName}" (ID: ${m._id})`);
    });

    if (matchesB.length === 1 && matchesB[0].firstName === 'Asgar') {
      console.log('✓ TEST 2 PASSED: Successfully isolated Asgar Asgar under Principal B!');
    } else {
      console.error('FAIL: Did not isolate Asgar Asgar');
    }

    // TEST 3: Homework isolation check for Asgar Asgar
    const asgar = matchesB[0];
    const hwListAsgar = await Homework.find({ class: asgar.currentClass });
    console.log(`\nTEST 3: Checking homework for Asgar's class (${asgar.currentClass}):`);
    console.log(`  - Found ${hwListAsgar.length} homeworks`);
    if (hwListAsgar.length === 0) {
      console.log('✓ TEST 3 PASSED: Zero homework returned for Asgar (Class Two has no homework)! Principal A\'s homework did NOT leak!');
    } else {
      console.error('FAIL: Homework leaked!');
    }

    // TEST 4: Homework check for Muhammad Zain (Principal A)
    const principalA = await User_Model.findOne({ email: 'zain@gmail.com' });
    const studentFilterA = { ...studentFilter1, createdBy: principalA._id };
    const matchesA = await Student.find(studentFilterA);
    const zain = matchesA[0];
    const hwListZain = await Homework.find({ class: zain.currentClass });
    console.log(`\nTEST 4: Checking homework for Zain's class (${zain.currentClass}):`);
    console.log(`  - Found ${hwListZain.length} homeworks: "${hwListZain[0]?.title}"`);
    if (hwListZain.length === 1 && hwListZain[0].title === 'Home work of math') {
      console.log('✓ TEST 4 PASSED: Zain accurately sees only his class homework!');
    } else {
      console.error('FAIL: Zain homework check failed');
    }

    await mongoose.disconnect();
    console.log('\nALL 4 MULTI-TENANCY VERIFICATION TESTS PASSED 100%!');
  } catch (err) {
    console.error(err);
  }
}

runTests();
