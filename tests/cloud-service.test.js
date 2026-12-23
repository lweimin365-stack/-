const test = require('node:test')
const assert = require('node:assert/strict')
const { createService } = require('../cloudfunctions/healthcare-api/service')
const domain = require('../cloudfunctions/healthcare-api/domain')

class MemoryDb {
  constructor(seed = {}) { this.data = structuredClone(seed) }
  collection(name) {
    const db = this
    return {
      doc(id) {
        return {
          async get() { return { data: db.data[name] && db.data[name][id] ? structuredClone({ ...db.data[name][id], _id: id }) : null } },
          async set(options) { db.data[name] = db.data[name] || {}; db.data[name][id] = structuredClone(options.data); return { errMsg: 'ok' } },
          async update(options) { db.data[name] = db.data[name] || {}; db.data[name][id] = { ...(db.data[name][id] || {}), ...structuredClone(options.data) }; return { errMsg: 'ok' } }
        }
      },
      where(filter) {
        return {
          orderBy() { return this },
          skip() { return this },
          limit() { return this },
          async get() {
            const rows = Object.entries(db.data[name] || {}).filter(([, value]) =>
              Object.entries(filter).every(([key, wanted]) => value[key] === wanted)
            ).map(([id, value]) => ({ ...structuredClone(value), _id: id }))
            return { data: rows }
          }
        }
      }
    }
  }
  async runTransaction(callback) { return callback(this) }
}

const clock = () => new Date('2026-12-23T04:00:00.000Z')
const familyOpenid = 'family-openid'
const workerOpenid = 'worker-openid'
const operatorOpenid = 'operator-openid'
const workerAccount = domain.accountId(workerOpenid)
const operatorAccount = domain.accountId(operatorOpenid)
const workerKey = domain.workerId(workerAccount)
const profile = { name: '测试护工', gender: '女', age: 40, years: 5, price: 40, rest: 2, areas: ['颍州区'], services: ['clinic'], starts: [8, 13] }

test('入驻申请、运营审核、护工接单和家属取消均按身份隔离', async () => {
  const db = new MemoryDb({ users: { [operatorAccount]: { role: 'operator', enabled: true } } })
  const service = createService(db, clock)
  const apply = await service({ module: 'account', action: 'apply', data: { profile } }, workerOpenid)
  assert.equal(apply.data.status, 'pending')
  const pending = await service({ module: 'account', action: 'pending', data: {} }, operatorOpenid)
  assert.equal(pending.data.length, 1)
  const decision = await service({ module: 'account', action: 'decide', data: { id: domain.accountId(workerOpenid), revision: 1, decision: 'approved' } }, operatorOpenid)
  assert.equal(decision.data.status, 'approved')
  const workers = await service({ module: 'workers', action: 'list', data: {} }, familyOpenid)
  assert.equal(workers.data.length, 1)
  const date = '2026-12-24'
  const created = await service({ module: 'bookings', action: 'create', data: {
    workerId: workerKey, service: 'clinic', zone: '颍州区', family: '父亲', date, start: 8, hours: 4,
    needs: [], quotedPrice: 40, requestId: 'r123456789012'
  } }, familyOpenid)
  assert.equal(created.ok, true, JSON.stringify(created))
  assert.equal(created.data.state, 'pending')
  const assigned = await service({ module: 'bookings', action: 'assigned', data: {} }, workerOpenid)
  assert.equal(assigned.data.length, 1)
  const accepted = await service({ module: 'bookings', action: 'accept', data: { orderId: created.data.id } }, workerOpenid)
  assert.equal(accepted.data.state, 'ready')
  const cancelled = await service({ module: 'bookings', action: 'cancel', data: { orderId: created.data.id } }, familyOpenid)
  assert.equal(cancelled.ok, false)
  assert.match(cancelled.message, /状态/)
})
