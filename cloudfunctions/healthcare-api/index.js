const cloud = require('wx-server-sdk')
const domain = require('./domain')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

function own(value) { return value !== null && typeof value === 'object' && !Array.isArray(value) }
function publicError(error) {
  if (error && error.publicMessage) return error.publicMessage
  return '服务暂时不可用，请稍后重试'
}
function reject(message) { const error = new Error(message); error.publicMessage = message; return error }
function validWorkerId(id) { return typeof id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(id) }
function validOrderId(id) { return typeof id === 'string' && /^HJ[A-F0-9]{32}$/.test(id) }
function slotLabel(start, hours) {
  const clock = value => String(value).padStart(2, '0') + ':00'
  return clock(start) + ' – ' + clock(start + hours)
}
function availability(worker, date, hours) {
  const message = domain.validateWorker(worker)
  if (message) throw reject(message)
  if (!domain.validDate(date) || !domain.durations.includes(hours)) throw reject('预约日期或时长无效')
  if (new Date(date + 'T00:00:00Z').getUTCDay() === worker.rest) return []
  const current = Array.isArray(worker.activeSlots) ? worker.activeSlots : []
  return worker.starts.filter(start => start + hours <= 24 && !domain.overlaps({ date, start, hours }, current))
    .map(start => ({ start, label: slotLabel(start, hours) }))
}

async function workerAction(action, data) {
  if (action === 'list') {
    const result = await db.collection('workers').where({ status: 'approved', enabled: true }).limit(100).get()
    return domain.success(result.data.map(domain.publicWorker))
  }
  if (action === 'get') {
    if (!validWorkerId(data.workerId)) throw reject('护工资料不存在')
    const result = await db.collection('workers').doc(data.workerId).get()
    const worker = result.data
    if (!worker || worker.status !== 'approved' || worker.enabled !== true) throw reject('护工资料不存在或暂未开放预约')
    return domain.success(domain.publicWorker(worker))
  }
  throw reject('不支持的操作')
}

async function bookingAction(action, data, openid) {
  if (action === 'availability') {
    if (!validWorkerId(data.workerId)) throw reject('护工资料不存在')
    const result = await db.collection('workers').doc(data.workerId).get()
    return domain.success(availability(result.data, data.date, data.hours))
  }

  if (action === 'list') {
    const result = await db.collection('bookings').where({ openid }).orderBy('createdAt', 'desc').limit(50).get()
    return domain.success(result.data.map(domain.orderView))
  }

  if (action === 'get') {
    if (!validOrderId(data.orderId)) throw reject('订单不存在')
    const result = await db.collection('bookings').doc(data.orderId).get()
    if (!result.data || result.data.openid !== openid) throw reject('订单不存在')
    return domain.success(domain.orderView(result.data))
  }

  if (action === 'create') {
    if (!own(data) || !validWorkerId(data.workerId)) throw reject('请检查预约信息后重试')
    const id = domain.stableId(openid, data.requestId)
    const ref = db.collection('workers').doc(data.workerId)
    const bookingRef = db.collection('bookings').doc(id)
    let outcome
    await db.runTransaction(async transaction => {
      const result = await transaction.collection('workers').doc(data.workerId).get()
      const worker = result.data
      const error = domain.canBook(worker, data)
      if (error) { outcome = { error }; return }

      const now = new Date()
      const activeSlots = Array.isArray(worker.activeSlots) ? worker.activeSlots.filter(slot => slot.date >= domain.todayShanghai(now)) : []
      const requests = Array.isArray(worker.recentRequests) ? worker.recentRequests.filter(item => now.getTime() - item.createdAt < 30 * 86400000) : []
      const previous = requests.find(item => item.key === id)
      if (previous) { outcome = { order: previous.order }; return }
      if (domain.overlaps(data, activeSlots)) { outcome = { error: '该时段刚被预约，请重新选择' }; return }

      const order = domain.makeOrder(worker, data, id, now)
      const internal = { ...order, openid }
      activeSlots.push({ bookingId: id, date: order.date, start: order.start, hours: order.hours })
      requests.push({ key: id, createdAt: now.getTime(), order: internal })
      await transaction.collection('workers').doc(data.workerId).update({ activeSlots, recentRequests: requests })
      await transaction.collection('bookings').doc(id).set(internal)
      outcome = { order: internal }
    })
    if (!outcome || outcome.error) throw reject((outcome && outcome.error) || '预约未能提交，请重试')
    return domain.success(domain.orderView(outcome.order))
  }

  if (action === 'cancel') {
    if (!validOrderId(data.orderId)) throw reject('订单不存在')
    const bookingRef = db.collection('bookings').doc(data.orderId)
    let outcome
    await db.runTransaction(async transaction => {
      const result = await transaction.collection('bookings').doc(data.orderId).get()
      const order = result.data
      if (!order || order.openid !== openid) { outcome = { error: '订单不存在' }; return }
      if (order.state === 'cancelled') { outcome = { order }; return }
      if (order.state !== 'pending') { outcome = { error: '当前订单状态不支持取消' }; return }

      const workerRef = db.collection('workers').doc(order.workerId)
      const workerResult = await transaction.collection('workers').doc(order.workerId).get()
      const worker = workerResult.data
      const activeSlots = Array.isArray(worker.activeSlots) ? worker.activeSlots.filter(slot => slot.bookingId !== order.id) : []
      const cancelled = { ...order, state: 'cancelled', cancelledAt: new Date().toISOString() }
      const requests = Array.isArray(worker.recentRequests) ? worker.recentRequests.map(item =>
        item.order && item.order.id === order.id ? { ...item, order: cancelled } : item
      ) : []
      await transaction.collection('workers').doc(order.workerId).update({ activeSlots, recentRequests: requests })
      await transaction.collection('bookings').doc(data.orderId).update({ state: 'cancelled', cancelledAt: cancelled.cancelledAt })
      outcome = { order: cancelled }
    })
    if (!outcome || outcome.error) throw reject((outcome && outcome.error) || '取消未成功，请重试')
    return domain.success(domain.orderView(outcome.order))
  }

  throw reject('不支持的操作')
}

exports.main = async event => {
  try {
    const context = cloud.getWXContext()
    const openid = context && context.OPENID
    if (!openid) throw reject('请在微信中重新登录后操作')
    if (!own(event) || !own(event.data)) throw reject('请求格式无效')
    if (event.module === 'workers') return await workerAction(event.action, event.data)
    if (event.module === 'bookings') return await bookingAction(event.action, event.data, openid)
    throw reject('不支持的操作')
  } catch (error) {
    return { ok: false, message: publicError(error) }
  }
}
