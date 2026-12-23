const { createOrder, transition } = require('./booking')
const { workers, services } = require('./catalog')
const backend = require('../config/backend')
const key = 'huerjian.preview.v1'
function storageKey() { return backend.mode === 'cloud' ? 'huerjian.cloud.local.' + backend.envId : key }
function read() {
  const data = wx.getStorageSync(storageKey())
  if (!data) return { orders: [], saved: [], goods: [] }
  if (![data.orders, data.saved, data.goods].every(Array.isArray)) throw new Error('体验数据异常，请在我的页面清空')
  return data
}
function save(data) {
  try { wx.setStorageSync(storageKey(), data) } catch (e) { throw new Error('本机保存失败，请检查剩余空间') }
}
function toggle(group, id) {
  const data = read()
  const list = data[group]
  const add = !list.includes(id)
  data[group] = add ? list.concat(id) : list.filter(x => x !== id)
  save(data)
  return add
}
function submit(form) {
  if (backend.mode === 'cloud') throw new Error('云端订单不能写入演示数据')
  const data = read()
  const order = createOrder(form, data.orders, new Date(), directory(data))
  data.orders.unshift(order)
  save(data)
  return order
}
function change(id, state, review, actor) {
  if (backend.mode === 'cloud') throw new Error('云端订单不能在本机修改')
  const data = read()
  const i = data.orders.findIndex(o => o.id === id)
  if (actor === 'worker' && state === 'cancelled' && data.orders[i].state !== 'pending') throw new Error('订单状态已变化')
  data.orders[i] = transition(data.orders[i], state, review)
  if (actor && state === 'cancelled') data.orders[i].cancelledBy = actor
  save(data)
}
function directory(data = read()) {
  const app = data.application
  if (!app || app.status !== 'approved') return workers
  const p = app.profile
  return workers.concat({ ...p, id: 'preview-join', avatar: '/assets/me-on.png', zones: p.areas, count: 0,
    rating: '', types: services.filter(s => p.services.includes(s.id)), intro: '本机模拟入驻档案' })
}
function saveApplication(application) {
  if (backend.mode === 'cloud') throw new Error('云端申请不能在本机修改')
  save({ ...read(), application })
}
function clear() { wx.removeStorageSync(storageKey()) }
module.exports = { read, toggle, submit, change, clear, directory, saveApplication }
