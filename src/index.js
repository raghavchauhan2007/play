import { app } from './app.js';
import connectDB from './db/connect_db.js';

const PORT = process.env.PORT || 8000

connectDB()
  .then(() => {
    const server = app.listen(PORT, () => {
      console.log(`Server is UP at port ${PORT}`)
    })

    server.on('error', () => {
      console.log('Server couldn\'t start')
      process.exit(1)
    })

    server.on('connection', () => {
      console.log('Someone Connected')
    })
  })
  .catch((err) => {
    console.error(`MONGODB CONNECTION FAILED :(`, err)
  })
