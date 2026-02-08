export async function register() {
  // 仅在服务端运行 cron 调度器
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { initCronScheduler } = await import('@/lib/cron/scheduler')
    initCronScheduler()
  }
}
