import { body } from 'express-validator'

export const registerValidator = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('邮箱地址是必填项')
    .isEmail()
    .withMessage('请输入有效的邮箱地址')
    .normalizeEmail(),

  body('username')
    .trim()
    .notEmpty()
    .withMessage('用户名是必填项')
    .isLength({ min: 3, max: 20 })
    .withMessage('用户名长度必须在3-20个字符之间')
    .matches(/^[a-zA-Z0-9_-]+$/)
    .withMessage('用户名只能包含字母、数字、下划线和连字符'),

  body('password')
    .trim()
    .notEmpty()
    .withMessage('密码是必填项')
    .isLength({ min: 6 })
    .withMessage('密码长度至少6个字符')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('密码必须包含至少一个大写字母、一个小写字母和一个数字'),

  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 30 })
    .withMessage('姓名长度必须在2-30个字符之间'),
]

export const loginValidator = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('邮箱地址是必填项')
    .isEmail()
    .withMessage('请输入有效的邮箱地址')
    .normalizeEmail(),

  body('password')
    .trim()
    .notEmpty()
    .withMessage('密码是必填项'),
]

export const updateProfileValidator = [
  body('username')
    .optional()
    .trim()
    .isLength({ min: 3, max: 20 })
    .withMessage('用户名长度必须在3-20个字符之间')
    .matches(/^[a-zA-Z0-9_-]+$/)
    .withMessage('用户名只能包含字母、数字、下划线和连字符'),

  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 30 })
    .withMessage('姓名长度必须在2-30个字符之间'),

  body('avatar')
    .optional()
    .trim()
    .isURL()
    .withMessage('头像必须是有效的URL地址'),
]