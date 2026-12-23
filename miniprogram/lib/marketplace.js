const config = require('../config/backend')
const cloud = require('./cloud-api')
const catalog = require('./catalog')
const demoStore = require('./store')
const { slots } = require('./booking')

function isCloudMode() { return config.mode === 'cloud' }

function listWorkers() {
  if (isCloudMode()) return cloud.call('workers', 'list')
  return Promise.resolve(demoStore.directory())
}

function getWorker(id) {
  if (isCloudMode()) return cloud.call('workers', 'get', { workerId: id }).then(worker => ({
    ...worker, types: worker.services.map(key => catalog.services.find(s => s.id === key)).filter(Boolean)
  }))
  return Promise.resolve(catalog.find(id, demoStore.directory()))
}

function availability(worker, date, hours) {
  if (isCloudMode()) return cloud.call('bookings', 'availability', { workerId: worker.id, date, hours })
  return Promise.resolve(slots(worker, date, hours, demoStore.read().orders))
}

function listOrders(state = '', offset = 0) {
  if (isCloudMode()) return cloud.call('bookings', 'list', { state, offset })
  return Promise.resolve(demoStore.read().orders)
}

function getOrder(id) {
  if (isCloudMode()) return cloud.call('bookings', 'get', { orderId: id })
  return Promise.resolve(demoStore.read().orders.find(order => order.id === id))
}

function makeRequestId() {
  return 'r' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e12).toString().padStart(12, '0')
}

function createBooking(form) {
  if (!isCloudMode()) return Promise.resolve(demoStore.submit(form))
  return cloud.call('bookings', 'create', { ...form, requestId: form.requestId || makeRequestId() })
}

function cancelBooking(id) {
  if (!isCloudMode()) {
    demoStore.change(id, 'cancelled')
    return Promise.resolve()
  }
  return cloud.call('bookings', 'cancel', { orderId: id })
}

function submitReview(id, review) {
  return cloud.call('bookings', 'review', { orderId: id, review })
}
module.exports = { isCloudMode, listWorkers, getWorker, availability, listOrders, getOrder,
  createBooking, cancelBooking, makeRequestId, submitReview }
