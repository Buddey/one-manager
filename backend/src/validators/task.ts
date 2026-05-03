import { body } from 'express-validator'

export const createTaskValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('任务标题是必填项')
    .isLength({ min: 1, max: 200 })
    .withMessage('任务标题长度必须在1-200个字符之间'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('任务描述长度不能超过1000个字符'),

  body('status')
    .optional()
    .isIn(['INBOX', 'NEXT_ACTION', 'WAITING', 'SCHEDULED', 'SOMEDAY', 'COMPLETED', 'DELETED'])
    .withMessage('无效的任务状态'),

  body('priority')
    .optional()
    .isIn(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
    .withMessage('无效的优先级'),

  body('dueDate')
    .optional()
    .isISO8601()
    .withMessage('截止日期必须是有效的ISO8601日期格式'),

  body('projectId')
    .optional()
    .isString()
    .withMessage('项目ID必须是字符串'),

  body('contextId')
    .optional()
    .isString()
    .withMessage('上下文ID必须是字符串'),

  body('waitingFor')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('等待描述长度不能超过200个字符'),

  body('nextAction')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('下一步行动描述长度不能超过200个字符'),

  body('isRecurring')
    .optional()
    .isBoolean()
    .withMessage('重复任务标志必须是布尔值'),

  body('recurrenceRule')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('重复规则长度不能超过100个字符'),

  body('assigneeId')
    .optional()
    .isString()
    .withMessage('指派对象ID必须是字符串'),
]

export const updateTaskValidator = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('任务标题长度必须在1-200个字符之间'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('任务描述长度不能超过1000个字符'),

  body('status')
    .optional()
    .isIn(['INBOX', 'NEXT_ACTION', 'WAITING', 'SCHEDULED', 'SOMEDAY', 'COMPLETED', 'DELETED'])
    .withMessage('无效的任务状态'),

  body('priority')
    .optional()
    .isIn(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
    .withMessage('无效的优先级'),

  body('dueDate')
    .optional()
    .isISO8601()
    .withMessage('截止日期必须是有效的ISO8601日期格式'),

  body('projectId')
    .optional()
    .isString()
    .withMessage('项目ID必须是字符串'),

  body('contextId')
    .optional()
    .isString()
    .withMessage('上下文ID必须是字符串'),

  body('waitingFor')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('等待描述长度不能超过200个字符'),

  body('nextAction')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('下一步行动描述长度不能超过200个字符'),

  body('isRecurring')
    .optional()
    .isBoolean()
    .withMessage('重复任务标志必须是布尔值'),

  body('recurrenceRule')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('重复规则长度不能超过100个字符'),

  body('assigneeId')
    .optional()
    .isString()
    .withMessage('指派对象ID必须是字符串'),
]

export const taskFiltersValidator = [
  body('status')
    .optional()
    .isArray()
    .withMessage('状态必须是数组'),

  body('status.*')
    .optional()
    .isIn(['INBOX', 'NEXT_ACTION', 'WAITING', 'SCHEDULED', 'SOMEDAY', 'COMPLETED', 'DELETED'])
    .withMessage('无效的任务状态'),

  body('priority')
    .optional()
    .isArray()
    .withMessage('优先级必须是数组'),

  body('priority.*')
    .optional()
    .isIn(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
    .withMessage('无效的优先级'),

  body('projectId')
    .optional()
    .isString()
    .withMessage('项目ID必须是字符串'),

  body('contextId')
    .optional()
    .isString()
    .withMessage('上下文ID必须是字符串'),

  body('tagIds')
    .optional()
    .isArray()
    .withMessage('标签ID必须是数组'),

  body('tagIds.*')
    .optional()
    .isString()
    .withMessage('标签ID必须是字符串'),

  body('search')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('搜索关键词长度不能超过100个字符'),

  body('dueDateFrom')
    .optional()
    .isISO8601()
    .withMessage('起始日期必须是有效的ISO8601日期格式'),

  body('dueDateTo')
    .optional()
    .isISO8601()
    .withMessage('结束日期必须是有效的ISO8601日期格式'),
]