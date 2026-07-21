import { User } from '../models/user.model'
import { ApiError } from '../utilities/ApiError'
import { ApiResponse } from '../utilities/ApiResponse'
import { asyncHandler } from '../utilities/asyncHandler'
import { uploadOnCloudinary } from '../utilities/cloudinary'
import { jwt } from 'jsonwebtoken'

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

const options = {
  httpOnly: true,
  secure: true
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

  return res.
    status(200).
    clearCookie('accessToken', options).
    clearCookie('refreshToken', options).
    json(new ApiResponse(200, {}, 'User logged out Successfully'))
})

const refreshAccessToken = asyncHandler(async (req, res) => {
  const incomingRefreshToken = req.cookie.refreshToken || req.body.refreshToken

  if (!incomingRefreshToken) {
    throw new ApiError(401, 'Unauthorized request')
  }

  const decodedToken = jwt.verify(
    incomingRefreshToken,
    process.env.REFRESH_TOKEN_SECRET
  )

  const user = await User.findById(decodedToken?._id)

  if (!user) {
    throw new ApiError(401, 'Invalid Refresh Token')
  }

  if (incomingRefreshToken !== user.refreshToken) {
    throw new ApiError(401, 'Refresh Token is expired or used')
  }

  const { accessToken, refreshToken } = await generateAccessAndRefreshToken(user._id)

  return res.
    status(200).
    cookie('accessToken', accessToken, options).
    cookie('RefreshToken', refreshToken, options).
    json(
      new ApiResponse(
        200,
        {
          accessToken, refreshToken: refreshToken
        },
        'Access Token refreshed successfully'
      )
    )
})

const changeCurrentPassword = asyncHandler(async (req, res) => {
  const { oldPassword, newPassword } = req.body
  const user = await User.findById(req.user?._id)
  const isPasswordCorrect = await user.isPasswordCorrect(oldPassword)

  if (!isPasswordCorrect) {
    throw new ApiError(400, 'Incorrect Password')
  }

  user.password = newPassword
  await user.save({ validateBeforeSave: false })

  return res
    .status(200)
    .json(new ApiResponse(200, {}, 'Password changed successfully'))
})

const getCurrentUser = asyncHandler(async (req, res) => {
  return res
    .status(200)
    .json(new ApiResponse(200, req.user, 'Current user fetched successfully'))
})

const updateAccountDetails = asyncHandler(async function (req, res) {
  const { fullname, email } = req.body

  if (!(fullname && email)) {
    throw new ApiError(400, 'All fields are required')
  }

  const user = User.findOneAndUpdate(
    req.user?._id, {
    $set: {
      fullname,
      email
    }
  },
    {
      new: true
    }
  ).select('-password')

  return res
    .status(200)
    .json(new ApiResponse(200, user, 'Account details updated succesfully'))
})

const updateAvatar = asyncHandler(async (req, res) => {
  const avatarLocalPath = req.file?.path

  if (!avatarLocalPath) {
    throw new ApiError(400, 'avatar not updated')
  }

  const avatar = uploadOnCloudinary(avatarLocalPath)

  if (!avatar.url) {
    throw new ApiError(400, 'Error while uploading file to cloudinary')
  }

  const user = await User.findByIdAndUpdate(
    req.user?._id,
    {
      $set: {
        avatar: avatar.url
      }
    },
    {
      new: true
    }
  ).select('-password')

  return res
  .status(200)
  .json(new ApiResponse(200, user, 'avatar updates successfully'))
})

const updatecoverImage = asyncHandler(async (req, res) => {
  const coverImageLocalPath = req.file?.path

  if (!coverImageLocalPath) {
    throw new ApiError(400, 'cover image not updated')
  }

  const coverImage = uploadOnCloudinary(coverImageLocalPath)

  if (!coverImage.url) {
    throw new ApiError(400, 'Error while uploading file to cloudinary')
  }

  const user = await User.findByIdAndUpdate(
    req.user?._id,
    {
      $set: {
        coverImage: coverImage.url
      }
    },
    {
      new: true
    }
  ).select('-password')

  return res
  .status(200)
  .json(new ApiResponse(200, user, 'cover image updates successfully'))
})

export {
  registerUser,
  loginUser,
  logoutUser,
  refreshAccessToken,
  changeCurrentPassword,
  getCurrentUser,
  updateAccountDetails,
  updateAvatar,
  updatecoverImage
}
