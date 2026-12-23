const d = require('./domain')

class RequestError extends Error {}
function check(condition, message) {
  if (!condition) throw new RequestError(message)
}
const doc = (db, table, key) => db.collection(table).doc(key)
const read = async (db, table, key) => (await doc(db, table, key).get()).data
const set = (db, table, key, data) => doc(db, table, key).set({ data })
const update = (db, table, key, data) => doc(db, table, key).update({ data })
const isOperator = record => !!record && record.role === 'operator' && record.enabled === true
const validKey = key => typeof key === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(key)
const applicationView = a => a && ({
  id: a._id, status: a.status, profile: a.profile, revision: a.revision, submittedAt: a.submittedAt
})

async function getWorker(db, id) {
  check(validKey(id), '未找到护工资料')
  const worker = await read(db, 'workers', id)
  const error = d.validateWorker(worker)
  check(!error, error)
  return worker
}
async function myWorker(db, uid) {
  const w = await getWorker(db, d.workerId(uid))
  check(w.accountId === uid, '护工身份尚未生效')
  return w
}
function availability(worker, data, now) {
  const { date, hours } = data
  check(d.validDate(date, now) && d.durations.includes(hours), '预约日期或时长无效')
  if (new Date(date + 'T00:00:00Z').getUTCDay() === worker.rest) return []
  const clock = n => String(n).padStart(2, '0') + ':00'
  return worker.starts.filter(start => start + hours <= 24 &&
    !d.overlaps({ date, start, hours }, worker.activeSlots || []))
    .map(start => ({ start, label: clock(start) + ' – ' + clock(start + hours) }))
}

function createService(db, clock = () => new Date()) {
  async function account(action, data, uid) {
    if (action === 'me') {
      const [user, app, worker] = await Promise.all([
        read(db, 'users', uid), read(db, 'workerApplications', uid), read(db, 'workers', d.workerId(uid))
      ])
      return { id: uid, operator: isOperator(user), application: applicationView(app),
        worker: worker && worker.accountId === uid && !d.validateWorker(worker) ? d.publicWorker(worker) : null }
    }
    if (action === 'apply') {
      const profile = d.applicationProfile(data.profile)
      check(profile, '请检查称呼、年龄、经验、价格和排班')
      return db.runTransaction(async tx => {
        const previous = await read(tx, 'workerApplications', uid)
        check(!previous || previous.status === 'rejected', '已经提交过申请，请刷新查看进度')
        const app = { profile, revision: (previous ? previous.revision : 0) + 1,
          status: 'pending', submittedAt: clock().toISOString() }
        await set(tx, 'workerApplications', uid, app)
        return applicationView({ ...app, _id: uid })
      })
    }
    if (action === 'pending') {
      check(isOperator(await read(db, 'users', uid)), '仅限运营人员审核')
      const list = await db.collection('workerApplications').where({ status: 'pending' })
        .orderBy('submittedAt', 'asc').limit(50).get()
      return list.data.map(applicationView)
    }
    if (action === 'decide') {
      const { id, revision, decision } = data
      check(typeof id === 'string' && /^u[a-f0-9]{28}$/.test(id) &&
        ['approved', 'rejected'].includes(decision), '审核参数无效')
      return db.runTransaction(async tx => {
        check(isOperator(await read(tx, 'users', uid)), '仅限运营人员审核')
        check(id !== uid, '请由其他运营人员审核自己的申请')
        const app = await read(tx, 'workerApplications', id)
        check(app && app.status === 'pending' && app.revision === revision, '申请已变更，请刷新后重试')
        if (decision === 'approved') {
          const profile = d.applicationProfile(app.profile)
          check(profile, '申请资料不完整，请退回补充')
          const workerId = d.workerId(id)
          check(!await read(tx, 'workers', workerId), '已存在护工档案，请核对后处理')
          await set(tx, 'workers', workerId, { ...profile, accountId: id, status: 'approved', enabled: true,
            count: 0, reviewCount: 0, starTotal: 0, activeSlots: [] })
        }
        await update(tx, 'workerApplications', id, { status: decision, reviewedBy: uid, reviewedAt: clock().toISOString() })
        return { status: decision }
      })
    }
    throw new RequestError('不支持的操作')
  }

  async function create(data, openid, uid) {
    check(d.validRequest(data.requestId) && validKey(data.workerId), '请检查预约信息后重试')
    const id = d.stableId(openid, data.requestId)
    return db.runTransaction(async tx => {
      // The order itself is the durable idempotency record, across all workers and states.
      const existing = await read(tx, 'bookings', id)
      if (existing) {
        check(existing.openid === openid && d.sameRequest(existing, data), '请求号已用于其他预约，请重新提交')
        return d.orderView(existing)
      }
      const worker = await getWorker(tx, data.workerId)
      check(worker.accountId !== uid, '不能预约自己的服务')
      const now = clock()
      const error = d.canBook(worker, data, now)
      check(!error, error)
      check(data.quotedPrice === undefined || data.quotedPrice === worker.price, '价格已调整，请返回详情页重新确认')
      const today = d.todayShanghai(now)
      const activeSlots = (worker.activeSlots || []).filter(slot => slot.date >= today)
      check(!d.overlaps(data, activeSlots), '该时段刚被预约，请重新选择')
      const order = d.makeOrder(worker, data, id, now)
      activeSlots.push({ bookingId: id, date: order.date, start: order.start, hours: order.hours })
      await update(tx, 'workers', worker._id, { activeSlots })
      await set(tx, 'bookings', id, { ...order, openid })
      return d.orderView(order)
    })
  }

  async function change(action, data, openid, uid) {
    const staff = ['accept', 'decline', 'start', 'finish'].includes(action)
    return db.runTransaction(async tx => {
      const order = await read(tx, 'bookings', data.orderId)
      check(order && (staff ? order.workerId === d.workerId(uid) : order.openid === openid), '订单不存在')
      const w = staff ? await myWorker(tx, uid) : await read(tx, 'workers', order.workerId)
      const next = { accept: 'ready', decline: 'cancelled', start: 'active', finish: 'review', cancel: 'cancelled', review: 'done' }
      const from = { start: 'ready', finish: 'active', review: 'review' }
      if (action === 'cancel' && order.state === 'cancelled') return d.orderView(order)
      check(order.state === (from[action] || 'pending'), '订单状态已变化，请刷新后重试')
      const now = clock()
      const patch = { state: next[action], updatedAt: now.toISOString() }
      const workerPatch = {}
      if (action === 'start') {
        const start = Date.parse(order.date + 'T00:00:00+08:00') + order.start * 3600000
        check(now.getTime() >= start, '还没到预约开始时间')
        patch.startedAt = patch.updatedAt
      }
      if (patch.state === 'cancelled' || action === 'finish') {
        if (w) workerPatch.activeSlots = (w.activeSlots || []).filter(slot => slot.bookingId !== order.id)
        if (action === 'finish') {
          workerPatch.count = (w.count || 0) + 1
          patch.finishedAt = patch.updatedAt
        } else {
          patch.cancelledBy = staff ? 'worker' : 'family'
          patch.cancelledAt = patch.updatedAt
        }
      }
      if (action === 'review') {
        patch.review = d.reviewOf(data.review)
        check(patch.review, '请选择有效星级和评价标签')
        if (w) {
          workerPatch.reviewCount = (w.reviewCount || 0) + 1
          workerPatch.starTotal = (w.starTotal || 0) + patch.review.stars
          workerPatch.rating = (workerPatch.starTotal / workerPatch.reviewCount).toFixed(1)
        }
      }
      if (Object.keys(workerPatch).length) await update(tx, 'workers', order.workerId, workerPatch)
      await update(tx, 'bookings', order.id, patch)
      return d.orderView({ ...order, ...patch })
    })
  }

  async function route(event, openid) {
    check(typeof openid === 'string' && openid, '请在微信中重新登录后操作')
    check(d.isPlainObject(event) && d.isPlainObject(event.data), '请求格式无效')
    const { module: group, action, data } = event
    const uid = d.accountId(openid)
    if (group === 'account') return account(action, data, uid)
    if (group === 'workers' && action === 'list') {
      const list = await db.collection('workers').where({ status: 'approved', enabled: true }).limit(100).get()
      return list.data.filter(w => !d.validateWorker(w)).map(d.publicWorker)
    }
    if (group === 'workers' && action === 'get') {
      return { ...d.publicWorker(await getWorker(db, data.workerId)), today: d.todayShanghai(clock()) }
    }
    check(group === 'bookings', '不支持的操作')
    if (action === 'availability') return availability(await getWorker(db, data.workerId), data, clock())
    if (action === 'create') return create(data, openid, uid)
    if (action === 'list' || action === 'assigned') {
      const filter = action === 'list' ? { openid } : { workerId: (await myWorker(db, uid))._id }
      if (data.state) {
        check(['pending', 'ready', 'active', 'review', 'done', 'cancelled'].includes(data.state), '订单状态无效')
        filter.state = data.state
      }
      const offset = data.offset === undefined ? 0 : data.offset
      check(Number.isSafeInteger(offset) && offset >= 0, '页码无效')
      const result = await db.collection('bookings').where(filter).orderBy('createdAt', 'desc')
        .orderBy('_id', 'desc').skip(offset).limit(50).get()
      return result.data.map(d.orderView)
    }
    check(typeof data.orderId === 'string' && /^HJ[A-F0-9]{32}$/.test(data.orderId), '订单不存在')
    if (action === 'get') {
      const order = await read(db, 'bookings', data.orderId)
      check(order && order.openid === openid, '订单不存在')
      return d.orderView(order)
    }
    check(['accept', 'decline', 'start', 'finish', 'cancel', 'review'].includes(action), '不支持的操作')
    return change(action, data, openid, uid)
  }
  return async (event, openid) => {
    try { return d.success(await route(event, openid)) } catch (error) {
      if (error instanceof RequestError) return d.fail(error.message)
      console.error('healthcare-api', error && (error.errCode || error.code) || 'INTERNAL')
      return d.fail('服务暂时不可用，请稍后重试')
    }
  }
}

module.exports = { createService }
