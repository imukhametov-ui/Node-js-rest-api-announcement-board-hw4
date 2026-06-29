import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import createHttpError from 'http-errors'
import prisma from '../../prisma/client.js'

const ACCESS_EXPIRES_IN = '15m'
const REFRESH_EXPIRES_IN = '7d'

const cookieOptions = {
  httpOnly: true,
  sameSite: 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000
}

const createTokens = (user) => {
  const accessToken = jwt.sign(
    {
      id: user.id,
      username: user.username
    },
    process.env.JWT_SECRET,
    { expiresIn: ACCESS_EXPIRES_IN }
  )

  const refreshToken = jwt.sign(
    {
      id: user.id,
      username: user.username
    },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: REFRESH_EXPIRES_IN }
  )

  return { accessToken, refreshToken }
}

const publicUser = (user) => ({
  id: user.id,
  username: user.username,
  name: user.name,
  createdAt: user.createdAt
})

export const register = async (req, res) => {
  const { username, password, name } = req.body

  const existingUser = await prisma.user.findUnique({
    where: { username }
  })

  if (existingUser) {
    throw createHttpError(409, 'User with this username already exists')
  }

  const hashedPassword = await bcrypt.hash(password, 10)

  const user = await prisma.user.create({
    data: {
      username,
      password: hashedPassword,
      name
    }
  })

  const { accessToken, refreshToken } = createTokens(user)

  await prisma.refreshToken.create({
    data: {
      token: refreshToken,
      userId: user.id
    }
  })

  res.cookie('refreshToken', refreshToken, cookieOptions)

  res.status(201).json({
    user: publicUser(user),
    accessToken,
    refreshToken
  })
}

export const login = async (req, res) => {
  const { username, password } = req.body

  const user = await prisma.user.findUnique({
    where: { username }
  })

  if (!user) {
    throw createHttpError(401, 'Invalid credentials')
  }

  const isPasswordValid = await bcrypt.compare(password, user.password)

  if (!isPasswordValid) {
    throw createHttpError(401, 'Invalid credentials')
  }

  const { accessToken, refreshToken } = createTokens(user)

  await prisma.refreshToken.deleteMany({
    where: { userId: user.id }
  })

  await prisma.refreshToken.create({
    data: {
      token: refreshToken,
      userId: user.id
    }
  })

  res.cookie('refreshToken', refreshToken, cookieOptions)

  res.json({
    user: publicUser(user),
    accessToken,
    refreshToken
  })
}

export const refresh = async (req, res) => {
  const token = req.cookies?.refreshToken || req.body.refreshToken

  if (!token) {
    throw createHttpError(401, 'Refresh token is required')
  }

  let payload

  try {
    payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET)
  } catch {
    throw createHttpError(401, 'Invalid refresh token')
  }

  const storedToken = await prisma.refreshToken.findUnique({
    where: { token },
    include: { user: true }
  })

  if (!storedToken) {
    throw createHttpError(401, 'Invalid refresh token')
  }

  await prisma.refreshToken.delete({
    where: { token }
  })

  const { accessToken, refreshToken } = createTokens(storedToken.user)

  await prisma.refreshToken.create({
    data: {
      token: refreshToken,
      userId: payload.id
    }
  })

  res.cookie('refreshToken', refreshToken, cookieOptions)

  res.json({
    accessToken,
    refreshToken
  })
}

export const logout = async (req, res) => {
  await prisma.refreshToken.deleteMany({
    where: { userId: req.user.id }
  })

  res.clearCookie('refreshToken')

  res.json({
    message: 'Logged out successfully'
  })
}

export const me = async (req, res) => {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: req.user.id },
    select: {
      id: true,
      username: true,
      name: true,
      createdAt: true
    }
  })

  res.json(user)
}