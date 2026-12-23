const test = require('node:test')
const assert = require('node:assert/strict')
const domain = require('../cloudfunctions/healthcare-api/domain')

const worker = {
  _id: 'w-real', status: 'approved', enabled: true, name: '测试护工', age: 40, gender: '女', years: 5,
  rating: '5.0', count: 1, price: 40, areas: ['颍州区'], services: ['clinic'], rest: 2, starts: [8, 13], avatar: ''
}
const form = { workerId: 'w-real', service: 'clinic', zone: '颍州区', family: '父亲', date: '2026-12-25', start: 8, hours: 4, needs: [], requestId: 'r123456789012' }

test('云端领域校验只接受审核护工和服务端允许的预约字段', () => {
  assert.equal(domain.validateWorker(worker), null)
  assert.equal(domain.canBook(worker, form, new Date('2026-12-23T00:00:00+08:00')), null)
  assert.match(domain.canBook({ ...worker, status: 'pending' }, form), /暂未开放/)
  assert.equal(domain.canBook(worker, { ...form, price: 1 }), null)
  assert.match(domain.canBook(worker, { ...form, requestId: 'short' }), /请检查/)
})

test('订单号由用户和请求号共同派生，公开订单不带 OPENID', () => {
  assert.equal(domain.stableId('openid-a', 'r123456789012'), domain.stableId('openid-a', 'r123456789012'))
  assert.notEqual(domain.stableId('openid-a', 'r123456789012'), domain.stableId('openid-b', 'r123456789012'))
  const order = domain.makeOrder(worker, form, domain.stableId('openid-a', form.requestId), new Date('2026-12-23T00:00:00Z'))
  assert.equal(order.total, 160)
  assert.equal(domain.orderView({ ...order, openid: 'private' }).openid, undefined)
})

test('并发时段使用半开区间判断，首尾相接可以预约', () => {
  assert.equal(domain.overlaps({ date: form.date, start: 10, hours: 2 }, [{ date: form.date, start: 8, hours: 2 }]), false)
  assert.equal(domain.overlaps({ date: form.date, start: 9, hours: 2 }, [{ date: form.date, start: 8, hours: 2 }]), true)
})
