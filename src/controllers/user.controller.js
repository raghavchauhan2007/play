import { asyncHandler } from '../utilities/asyncHandler'

const registerUser = asyncHandler( async (req, res) => {
  res.status(200).json({
    message: 'ok'
  })
})

export { registerUser }
