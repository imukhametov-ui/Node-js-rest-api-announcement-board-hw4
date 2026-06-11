import { celebrate, Joi, Segments } from 'celebrate'

const idParam = {
  [Segments.PARAMS]: Joi.object({
    id: Joi.number().integer().positive().required()
  })
}

const createBody = Joi.object({
  title: Joi.string().min(5).max(100).required(),
  description: Joi.string().min(10).required(),
  price: Joi.number().positive().required(),
  category: Joi.string().valid('sale', 'service', 'job', 'other').required(),
  contactInfo: Joi.string().min(5).required()
})

const updateBody = Joi.object({
  title: Joi.string().min(5).max(100).optional(),
  description: Joi.string().min(10).optional(),
  price: Joi.number().positive().optional(),
  category: Joi.string().valid('sale', 'service', 'job', 'other').optional(),
  contactInfo: Joi.string().min(5).optional()
}).min(1)

export const getAnnouncementsValidator = celebrate({
  [Segments.QUERY]: Joi.object({
    search: Joi.string().allow('').optional(),
    sort: Joi.string().valid('newest', 'oldest').optional(),
    page: Joi.number().integer().positive().optional()
  })
})

export const idValidator = celebrate(idParam)

export const createAnnouncementValidator = celebrate({
  [Segments.BODY]: createBody
})

export const updateAnnouncementValidator = celebrate({
  ...idParam,
  [Segments.BODY]: updateBody
})