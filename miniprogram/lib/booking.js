const { find, city } = require('./catalog')
const family = ['母亲', '父亲', '本人', '其他家人']
const durations = [2, 4, 8]
const needs = ['用餐协助', '行动辅助', '日常陪伴', '到达后联系家属']
const labels = ['耐心细心', '沟通顺畅', '准时到达', '经验丰富']
const status = { pending: '待确认', ready: '待服务', active: '服务中', review: '待评价', done: '已完成', cancelled: '已取消' }
const transitions = { pending: ['ready', 'cancelled'], ready: ['active', 'cancelled'], active: ['review'], review: ['done'] }
function two(n) { return ('0' + n).slice(-2) }
function clock(n) { return two(n) + ':00' }
function dates(worker, now = new Date()) {
  const result = []
  for (let i = 1; i <= 14; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 12)
    if (d.getDay() === worker.rest) continue
    const date = [d.getFullYear(), two(d.getMonth() + 1), two(d.getDate())].join('-')
    result.push({ date, label: date.slice(5).replace('-', '/') + '  ' + (i === 1 ? '明天' : '周' + '日一二三四五六'[d.getDay()]) })
  }
  return result
}
function slots(worker, date, hours, orders) {
  return worker.starts.filter(start => start + hours <= 24 && !orders.some(o =>
    o.city === city && o.workerId === worker.id && o.date === date && ['pending', 'ready', 'active'].includes(o.state) &&
    start < o.start + o.hours && o.start < start + hours
  )).map(start => ({ start, label: clock(start) + ' – ' + clock(start + hours) }))
}
function createOrder(form, orders, now = new Date(), directory) {
  const w = find(form.workerId, directory)
  if (!w) throw new Error('未找到这位护工')
  const service = w.types.find(t => t.id === form.service)
  if (!service || !family.includes(form.family) || !w.zones.includes(form.zone) ||
      !durations.includes(form.hours) || !Array.isArray(form.needs) || !form.needs.every(n => needs.includes(n))) {
    throw new Error('请检查预约信息')
  }
  const slot = slots(w, form.date, form.hours, orders).find(s => s.start === form.start)
  if (!dates(w, now).some(d => d.date === form.date) || !slot) throw new Error('该时段不可用，请重新选择')
  return {
    id: 'HJ' + now.getTime() + '-' + orders.length, workerId: w.id, name: w.name, avatar: w.avatar,
    service: service.name, city, place: city + ' · ' + form.zone + ' · 示例' + service.place, family: form.family,
    date: form.date, start: form.start, time: slot.label, hours: form.hours, price: w.price,
    total: w.price * form.hours, needs: form.needs.slice(), state: 'pending'
  }
}
function transition(order, next, review) {
  if (!order || !(transitions[order.state] || []).includes(next)) throw new Error('当前订单状态已变化')
  if (next !== 'done') return { ...order, state: next }
  if (!review || !Number.isInteger(review.stars) || review.stars < 1 || review.stars > 5 ||
    !Array.isArray(review.tags) || !review.tags.every(t => labels.includes(t))) throw new Error('请选择星级')
  return { ...order, state: next, review: { stars: review.stars, tags: review.tags.slice() } }
}
module.exports = { dates, slots, createOrder, transition, family, durations, needs, status, labels, clock }
