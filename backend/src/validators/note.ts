import { body } from 'express-validator'

export const createNoteValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('笔记标题是必填项')
    .isLength({ min: 1, max: 200 })
    .withMessage('笔记标题长度必须在1-200个字符之间'),
  body('content')
    .optional()
    .trim(),
]

export const updateNoteValidator = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('笔记标题长度必须在1-200个字符之间'),
  body('content')
    .optional()
    .trim(),
]
