require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/User');

/**
 * Controlled setup script to create the initial admin account.
 * Run with: npm run seed
 */
const seedAdmin = async () => {
  try {
    const adminName = process.env.ADMIN_NAME || 'System Admin';
    const adminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
    const adminPassword = process.env.ADMIN_PASSWORD;
    if (!adminEmail || !adminPassword?.trim()) {
      throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD before running npm run seed.');
    }
    await connectDB();

    const existingUser = await User.findOne({ email: adminEmail });

    if (existingUser) {
      console.log(`Admin account already exists for email: ${adminEmail} (role: ${existingUser.role})`);
      await mongoose.connection.close();
      process.exit(0);
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(adminPassword, salt);

    const adminUser = await User.create({
      name: adminName,
      email: adminEmail,
      password: hashedPassword,
      role: 'admin'
    });

    console.log('Initial admin account created successfully:');
    console.log(`  ID:    ${adminUser._id}`);
    console.log(`  Name:  ${adminUser.name}`);
    console.log(`  Email: ${adminUser.email}`);
    console.log(`  Role:  ${adminUser.role}`);

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error(`Admin Seeding Error: ${error.message}`);
    await mongoose.connection.close();
    process.exit(1);
  }
};

seedAdmin();
