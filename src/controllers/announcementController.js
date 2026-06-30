import createHttpError from 'http-errors'
import prisma from '../../prisma/client.js'

export const getAnnouncements = async (req, res) => {
  const { search = '', sort = 'newest', page = 1 } = req.query

  const perPage = 10
  const pageNum = Number(page)
  const skip = (pageNum - 1) * perPage

  const where = {}

  if (search.trim()) {
    where.title = {
      contains: search.trim()
    }
  }

  const orderBy = {
    createdAt: sort === 'oldest' ? 'asc' : 'desc'
  }

  const [data, total] = await Promise.all([
    prisma.announcement.findMany({ where, orderBy, skip, take: perPage }),
    prisma.announcement.count({ where })
  ])

  res.json({
    data,
    pagination: {
      total,
      page: pageNum,
      totalPages: Math.ceil(total / perPage),
      perPage
    }
  })
}

export const getAnnouncementById = async (req, res) => {
  const announcement = await prisma.announcement.findUniqueOrThrow({
    where: { id: Number(req.params.id) }
  })

  res.json(announcement)
}

export const createAnnouncement = async (req, res) => {
  const announcement = await prisma.announcement.create({
    data: {
      title: req.body.title,
      description: req.body.description,
      price: req.body.price,
      category: req.body.category,
      contactInfo: req.body.contactInfo,
      user: {
        connect: {
          id: req.user.id
        }
      }
    }
  })
  

  res.status(201).json(announcement)
}

export const updateAnnouncement = async (req, res) => {
  const id = Number(req.params.id)

  const existingAnnouncement = await prisma.announcement.findUniqueOrThrow({
    where: { id }
  })

  if (existingAnnouncement.userId !== req.user.id) {
    throw createHttpError(403, 'Access denied')
  }

  const announcement = await prisma.announcement.update({
    where: { id },
    data: req.body
  })

  res.json(announcement)
}

export const deleteAnnouncement = async (req, res) => {
  const id = Number(req.params.id)

  const existingAnnouncement = await prisma.announcement.findUniqueOrThrow({
    where: { id }
  })

  if (existingAnnouncement.userId !== req.user.id) {
    throw createHttpError(403, 'Access denied')
  }

  await prisma.announcement.delete({
    where: { id }
  })

  res.status(204).end()
}