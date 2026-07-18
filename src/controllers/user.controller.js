import { User } from '../models/user.model'
import { ApiError } from '../utilities/ApiError'
import { ApiResponse } from '../utilities/ApiResponse'
import { asyncHandler } from '../utilities/asyncHandler'
import { uploadOnCloudinary } from '../utilities/cloudinary'

async function generateAccessAndRefreshToken(userID) {
  try {
    const user = await User.findById(userID)
    const accessToken = user.generateAccessToken()
    const refreshToken = user.generateRefreshToken()

    user.refreshToken = refreshToken
    await user.save({ validateBeforeSave: false })

    return { accessToken, refreshToken }
  } catch (error) {
    throw new ApiError(500, 'Something went wrong while generating access and refresh tokens')
  }
}

const registerUser = asyncHandler(async (req, res) => {
  const { username, email, fullname, password } = req.body

  if (
    [fullname, email, username, password].some((field) => field?.trim() === '')
  ) {
    throw new ApiError(400, 'All fields are compulsory')
  }

  const userExists = await User.findOne({
    $or: [{ username }, { email }]
  })

  if (userExists) {
    throw new ApiError(409, 'User with email or username already exists')
  }

  const avatarLocalPath = req.files?.avatar[0]?.path
  const coverImageLocalPath = req.files?.coverImage?.[0]?.path

  if (!avatarLocalPath) {
    throw new ApiError(400, 'Avatar is needed')
  }

  const avatar = await uploadOnCloudinary(avatarLocalPath)
  const coverImage = await uploadOnCloudinary(coverImageLocalPath)

  if (!avatar) {
    throw new ApiError(400, 'Avatar is needed')
  }

  const user = await User.create({
    fullname,
    avatar: avatar.url,
    coverImage: coverImage?.url || '',
    email,
    password,
    username: username.toLowerCase()
  })

  const createdUser = await User.findById(user._id).select(
    '-password -refreshToken'
  )

  if (!createdUser) {
    throw new ApiError(500, 'Something went wrong while creating the User')
  }

  return res.status(201).json(
    new ApiResponse(200, createdUser, 'User created Successfully')
  )
})

const loginUser = asyncHandler(async (req, res) => {
  const { username, email, password } = req.body

  if (!username && !email) {
    throw new ApiError(400, 'username or email is required')
  }

  const user = await User.findOne({
    $or: [{ username }, { email }]
  })

  if (!user) {
    throw new ApiError(404, "User doesn't exist")
  }

  const passwordValid = await user.isPasswordCorrect(password)

  if (!passwordValid) {
    throw new ApiError(404, 'Incorrect credentials')
  }

  const { accessToken, refreshToken } = await generateAccessAndRefreshToken(user._id)

  const loggedInUser = await User.findById(user._id).select('-password -refreshToken')

  const options = {
    httpOnly: true,
    secure: true
  }

  return res.
    status(200).
    cookie('accessToken', accessToken, options).
    cookie('refreshToken', refreshToken, options).
    json(
      new ApiResponse(
        200,
        {
          user: loggedInUser, accessToken, refreshToken
        },
        'User Logged In Successfully'
      )
    )
})

const logoutUser = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(
    req.user._id,
    {
      $set: {
        refreshToken: undefined
      }
    },
    {
      new: true
    }
  )


  const options = {
    httpOnly: true,
    secure: true
  }

  return res.
    status(200).
    clearCookie('accessToken', options).
    clearCookie('refreshToken', options).
    json(new ApiResponse(200, {}, 'User logged out Successfully'))
})

export { registerUser, loginUser, logoutUser }
