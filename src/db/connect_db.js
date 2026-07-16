import mongoose from 'mongoose'

import { DB_NAME } from '../constants.js'

const connectDB = async () => {
  try {
    console.log('TRYING TO CONNECT TO MONGO...')
    const connectionInstance = await mongoose.connect(`${process.env.MONGODB_URI}/${DB_NAME}`)
    console.log(`DB Connected :) DB_HOST: ${connectionInstance.connection.host}`)
  } catch (error) {
    console.error('MONGODB CONNECTION ERROR')
    console.error(error)
    process.exit(1)
  }
}

export default connectDB
