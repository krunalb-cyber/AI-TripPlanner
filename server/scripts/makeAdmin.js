require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");

const email = process.argv[2];
if (!email) {
  console.error("Usage: node scripts/makeAdmin.js your-email@example.com");
  process.exit(1);
}

(async () => {
  try {
    const uri = process.env.MONGODB_URI_PROD || process.env.MONGODB_URI;
    if (!uri) throw new Error("MONGODB_URI is not configured in server/.env");
    await mongoose.connect(uri);
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) throw new Error(`User not found: ${email}`);
    user.role = "admin";
    await user.save({ validateModifiedOnly: true });
    console.log(`Admin role assigned successfully to ${user.email}`);
  } catch (error) {
    console.error("Could not make admin:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
