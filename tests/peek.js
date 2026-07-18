import mongoose from "mongoose";
import { User } from "../src/models/user.model.js"; // Adjust path if needed
import { DB_NAME } from "../src/constants.js";

// Connect using your exact .env variable
await mongoose.connect(`${process.env.MONGODB_URI}/${DB_NAME}`);

// Find all users, but exclude the password field for cleaner reading
const users = await User.find().select("-password");

console.log(`Found ${users.length} users in the database:`);
console.log(users);

process.exit(0);
