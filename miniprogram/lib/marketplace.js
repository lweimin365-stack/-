const config = require('../config/backend')
const cloud = require('./cloud-api')
const catalog = require('./catalog')
const demoStore = require('./store')
const { slots } = require('./booking')

function isCloudMode() { return config.mode === 'cloud' }

function listWorkers() {
  if (isCloudMode()) return cloud.call('workers', 'list')
  return Promise.resolve(catalog.workers)
}

function getWorker(id) {
  if (isCloudMode()) return cloud.call('workers', 'get', { workerId: id })
  return Promise.resolve(catalog.find(id))
}

function availability(worker, date, hours) {
  if (isCloudMode()) return cloud.call('bookings', 'availability', { workerId: worker.id, date, hours })
  return Promise.resolve(slots(worker, date, hours, demoStore.read().orders))
}

function listOrders() {
  if (isCloudMode()) return cloud.call('bookings', 'list')
  return Promise.resolve(demoStore.read().orders)
}

function getOrder(id) {
  if (isCloudMode()) return cloud.call('bookings', 'get', { orderId: id })
  return Promise.resolve(demoStore.read().orders.find(order => order.id === id))
}

function makeRequestId() {
  return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12)
}

function createBooking(form) {
  if (!isCloudMode()) return Promise.resolve(demoStore.submit(form))
  return cloud.call('bookings', 'create', { ...form, requestId: makeRequestId() })
}

function cancelBooking(id) {
  if (!isCloudMode()) {
    demoStore.change(id, 'cancelled')
    return Promise.resolve()
  }
  return cloud.call('bookings', 'cancel', { orderId: id })
}

module.exports = { isCloudMode, listWorkers, getWorker, availability, listOrders, getOrder, createBooking, cancelBooking }
