import { body } from 'express-validator'

export const createProjectValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('项目名称是必填项')
    .isLength({ min: 1, max: 100 })
    .withMessage('项目名称长度必须在1-100个字符之间'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('项目描述长度不能超过500个字符'),

  body('status')
    .optional()
    .isIn(['ACTIVE', 'ON_HOLD', 'COMPLETED', 'CANCELLED'])
    .withMessage('无效的项目状态'),

  body('targetDate')
    .optional()
    .isISO8601()
    .withMessage('目标日期必须是有效的ISO8601日期格式'),
]

export const updateProjectValidator = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('项目名称长度必须在1-100个字符之间'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('项目描述长度不能超过500个字符'),

  body('status')
    .optional()
    .isIn(['ACTIVE', 'ON_HOLD', 'COMPLETED', 'CANCELLED'])
    .withMessage('无效的项目状态'),

  body('targetDate')
    .optional()
    .isISO8601()
    .withMessage('目标日期必须是有效的ISO8601日期格式'),

  body('completedAt')
    .optional()
    .isISO8601()
    .withMessage('完成日期必须是有效的ISO8601日期格式'),
]