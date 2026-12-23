const cloud = require('./cloud-api')
const store = require('./store')
const { isCloudMode } = require('./marketplace')
const { services } = require('./catalog')
const { clock } = require('./booking')

function summary(profile) {
  return {
    ...profile, zones: profile.areas.join('、'),
    types: services.filter(s => profile.services.includes(s.id)).map(s => s.name).join('、'),
    times: profile.starts.map(clock).join('、'), day: '日一二三四五六'[profile.rest]
  }
}
async function me() {
  if (isCloudMode()) return cloud.call('account', 'me')
  const data = store.read()
  return { operator: true, application: data.application || null,
    worker: store.directory(data).find(w => w.id === 'preview-join') || null }
}
async function apply(profile) {
  if (isCloudMode()) return cloud.call('account', 'apply', { profile })
  const last = store.read().application
  if (last && last.status !== 'rejected') throw new Error('已提交申请，请刷新')
  const app = { profile, revision: last ? last.revision + 1 : 1, id: 'preview', status: 'pending' }
  store.saveApplication(app)
  return app
}
async function pending() {
  if (isCloudMode()) return cloud.call('account', 'pending')
  const app = store.read().application
  return app && app.status === 'pending' ? [app] : []
}
async function decide(id, revision, decision) {
  if (isCloudMode()) return cloud.call('account', 'decide', { id, revision, decision })
  const app = store.read().application
  if (!app || app.status !== 'pending' || app.id !== id || app.revision !== revision) throw new Error('请刷新审核列表')
  store.saveApplication({ ...app, status: decision })
}
async function assigned(state, offset) {
  if (isCloudMode()) return cloud.call('bookings', 'assigned', { state, offset })
  return store.read().orders.filter(o => !state || o.state === state).slice(offset, offset + 50)
}
async function processOrder(orderId, action) {
  if (isCloudMode()) return cloud.call('bookings', action, { orderId })
  const next = { accept: 'ready', decline: 'cancelled', start: 'active', finish: 'review' }
  store.change(orderId, next[action], null, 'worker')
}
module.exports = { me, apply, pending, decide, assigned, processOrder, summary }
