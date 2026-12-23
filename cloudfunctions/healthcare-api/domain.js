const crypto = require('crypto')
const areas = ['颍州区', '颍泉区', '颍东区']
const services = [
  { id: 'hospital', name: '医院陪护', place: '医院' },
  { id: 'house', name: '居家照护', place: '住宅' },
  { id: 'support', name: '失能照护', place: '住宅' },
  { id: 'rehab', name: '康复陪护', place: '康复中心' },
  { id: 'clinic', name: '陪诊服务', place: '医院' }
]

const families = ['母亲', '父亲', '本人', '其他家人']
const durations = [2, 4, 8]
const needs = ['用餐协助', '行动辅助', '日常陪伴', '到达后联系家属']
const activeStates = ['pending', 'ready', 'active']
const statusLabels = { pending: '待确认', ready: '待服务', active: '服务中', review: '待评价', done: '已完成', cancelled: '已取消' }

function fail(message) { return { ok: false, message } }
function success(data) { return { ok: true, data } }
function isPlainObject(value) { return value !== null && typeof value === 'object' && !Array.isArray(value) }
function stableId(openid, requestId) {
  return 'HJ' + crypto.createHash('sha256').update(openid + '\0' + requestId).digest('hex').slice(0, 32).toUpperCase()
}
function todayShanghai(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(now)
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]))
  return `${values.year}-${values.month}-${values.day}`
}
function validDate(date, now = new Date()) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false
  const parsed = new Date(date + 'T12:00:00Z')
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) return false
  const min = new Date(todayShanghai(now) + 'T00:00:00Z')
  const max = new Date(min.getTime() + 14 * 86400000)
  const day = new Date(date + 'T00:00:00Z')
  return day > min && day <= max
}
function publicWorker(worker) {
  const visible = {
    id: worker._id || worker.id,
    name: worker.name,
    age: worker.age,
    gender: worker.gender,
    years: worker.years,
    rating: worker.rating,
    count: worker.count,
    price: worker.price,
    areas: worker.areas,
    services: worker.services,
    rest: worker.rest,
    starts: worker.starts,
    intro: worker.intro,
    comment: worker.comment,
    avatar: worker.avatar
  }
  visible.zones = (visible.areas || []).filter(area => areas.includes(area))
  visible.types = (visible.services || []).map(id => services.find(service => service.id === id)).filter(Boolean)
  return visible
}
function validateWorker(worker) {
  if (!worker || worker.status !== 'approved' || worker.enabled !== true) return '该护工暂未开放预约'
  if (typeof worker.name !== 'string' || !Array.isArray(worker.areas) || !worker.areas.length ||
    !worker.areas.every(area => areas.includes(area)) || !Array.isArray(worker.services) || !worker.services.length ||
    !worker.services.every(id => services.some(service => service.id === id)) ||
    !Number.isSafeInteger(worker.price) || worker.price < 1 || worker.price > 10000 ||
    !Array.isArray(worker.starts) || !worker.starts.every(start => Number.isInteger(start) && start >= 0 && start < 24) ||
    !Number.isInteger(worker.rest) || worker.rest < 0 || worker.rest > 6) return '护工资料不完整，暂时无法预约'
  return null
}
function orderView(order) {
  if (!order) return null
  const view = { ...order }
  delete view.openid
  return view
}
function canBook(worker, form, now = new Date()) {
  const workerError = validateWorker(worker)
  if (workerError) return workerError
  const id = worker._id || worker.id
  if (!isPlainObject(form) || form.workerId !== id || !worker.services.includes(form.service) ||
      !families.includes(form.family) || !worker.areas.includes(form.zone) ||
      !durations.includes(form.hours) || !Array.isArray(form.needs) || form.needs.length > needs.length ||
      !form.needs.every(item => needs.includes(item)) || !validDate(form.date, now) ||
      !Number.isInteger(form.start) || !worker.starts.includes(form.start) || form.start + form.hours > 24 ||
      !/^[a-zA-Z0-9_-]{12,80}$/.test(form.requestId || '')) return '请检查预约信息后重试'
  const day = new Date(form.date + 'T00:00:00Z').getUTCDay()
  if (day === worker.rest) return '护工当日休息，请重新选择日期'
  return null
}
function overlaps(form, activeSlots) {
  return activeSlots.some(slot => slot.date === form.date && slot.start < form.start + form.hours && form.start < slot.start + slot.hours)
}
function makeOrder(worker, form, id, now = new Date()) {
  const service = services.find(item => item.id === form.service)
  const time = n => `${String(n).padStart(2, '0')}:00`
  return {
    id,
    workerId: worker._id || worker.id,
    name: worker.name,
    avatar: worker.avatar || '',
    service: service.name,
    city: '阜阳',
    place: `阜阳 · ${form.zone} · ${service.place}`,
    family: form.family,
    date: form.date,
    start: form.start,
    time: `${time(form.start)} – ${time(form.start + form.hours)}`,
    hours: form.hours,
    price: worker.price,
    total: worker.price * form.hours,
    needs: form.needs.slice(),
    state: 'pending',
    createdAt: now.toISOString()
  }
}
function isActive(order) { return activeStates.includes(order.state) }

module.exports = {
  families, durations, needs, statusLabels, success, fail, stableId, todayShanghai, validDate, publicWorker,
  validateWorker, orderView, canBook, overlaps, makeOrder, isActive
}
