const { createOrder, transition } = require('./booking')
const key = 'huerjian.preview.v1'
function read() {
  const data = wx.getStorageSync(key)
  if (!data) return { orders: [], saved: [], goods: [] }
  if (![data.orders, data.saved, data.goods].every(Array.isArray)) throw new Error('体验数据异常，请在我的页面清空')
  return data
}
function save(data) {
  try { wx.setStorageSync(key, data) } catch (e) { throw new Error('本机保存失败，请检查剩余空间') }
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
  const data = read()
  const order = createOrder(form, data.orders)
  data.orders.unshift(order)
  save(data)
  return order
}
function change(id, state, review) {
  const data = read()
  const i = data.orders.findIndex(o => o.id === id)
  data.orders[i] = transition(data.orders[i], state, review)
  save(data)
}
function clear() { wx.removeStorageSync(key) }
module.exports = { read, toggle, submit, change, clear }
