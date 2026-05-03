import cron from 'node-cron'

/**
 * 后台调度器
 * 每 5 分钟执行一次，用于检查和管理任务提醒
 * 后续可扩展：自动标记过期、发送邮件通知等
 */
export function startScheduler() {
  console.log('⏰ 调度器已启动（每 5 分钟执行一次）')

  cron.schedule('*/5 * * * *', async () => {
    try {
      // 未来扩展点：在此处添加自动任务
      // 例如：检查过期任务、发送提醒通知等
    } catch (err) {
      console.error('调度器执行错误:', err)
    }
  })
}
