const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const catalog = require('../miniprogram/lib/catalog')
const { dates, slots, createOrder, transition } = require('../miniprogram/lib/booking')
const store = require('../miniprogram/lib/store')
const lin = catalog.find('lin')
const now = new Date(2026, 11, 29, 16)
const form = {
  workerId: lin.id, family: '父亲', zone: lin.zones[1], service: 'clinic', needs: ['用餐协助'],
  date: dates(lin, now)[0].date, start: 8, hours: 4
}

test('阜阳各示例城区都能筛选护工并生成对应地点的订单', () => {
  assert.equal(catalog.city, '阜阳')
  assert.deepEqual(catalog.areas, ['颍州区', '颍泉区', '颍东区'])
  for (const w of catalog.workers) {
    assert.ok(w.zones.length > 0 && w.zones.every(zone => catalog.areas.includes(zone)))
    assert.equal(new Set(w.zones).size, w.zones.length)
  }
  for (const area of catalog.areas) {
    const matches = catalog.search({ area })
    assert.ok(matches.length && matches.every(w => w.zones.includes(area)))
    const w = matches[0]
    const order = createOrder({
      ...form, workerId: w.id, service: w.types[0].id, zone: area,
      date: dates(w, now)[0].date, start: w.starts[0]
    }, [], now)
    assert.equal(order.city, '阜阳')
    assert.equal(order.place, '阜阳 · ' + area + ' · 示例' + w.types[0].place)
  }
})
test('旧版无城市的订单和外地订单不占用本地时段', () => {
  const order = createOrder(form, [], now)
  const legacy = { ...order }
  delete legacy.city
  const previous = [legacy, { ...order, city: '其他城市' }]
  assert.doesNotThrow(() => createOrder(form, previous, now))
  assert.throws(() => createOrder(form, [order], now), /该时段不可用/)
})
test('每种服务均可找到样例，区域、价格、性别和经验可组合筛选', () => {
  for (const type of catalog.services) assert.ok(catalog.search({ service: type.id }).length)
  assert.deepEqual(catalog.search({ area: '颍东区', gender: '男', years: 9, max: 42, keyword: '周' }).map(w => w.id), ['zhou'])
  assert.equal(catalog.search({ area: '颍东区', gender: '男', max: 41 }).length, 0)
  assert.equal(catalog.search({ sort: 1 })[0].price, 35)
  assert.equal(catalog.search({ sort: 2 })[0].id, 'wang')
  assert.equal(catalog.workers[0].id, 'lin')
})
test('日期跨年，排除休息日，不提供跨午夜时段', () => {
  const list = dates(lin, now)
  assert.equal(list.length, 12)
  assert.equal(list[0].date, '2026-12-30')
  assert.equal(list.at(-1).date, '2027-01-11')
  assert.ok(!list.some(d => d.date === '2027-01-05'))
  assert.deepEqual(slots(lin, form.date, 8, []).map(s => s.start), [8, 13])
})
test('订单按资料重新计价，只保存预设信息', () => {
  const order = createOrder({ ...form, price: 0, total: -1, phone: 'fake', address: 'fake' }, [], now)
  assert.equal(order.total, 152)
  assert.equal(order.price, 38)
  assert.equal(order.time, '08:00 – 12:00')
  assert.equal(order.service, '陪诊服务')
  assert.equal(Object.hasOwn(order, 'phone'), false)
  assert.equal(Object.hasOwn(order, 'address'), false)
})
test('无效地点、服务、时段和自由输入均被拒绝', () => {
  for (const data of [{ zone: '颍东区' }, { family: '张三' }, { service: 'support' }, { start: 9 },
    { hours: -1 }, { needs: ['abc'] }, { date: '2027-01-05' }, { date: '2026-12-29' }, { workerId: 'n/a' }]) {
    assert.throws(() => createOrder({ ...form, ...data }, [], now))
  }
})
test('拦截重叠预约，取消后立即释放，首尾相接可预约', () => {
  const order = createOrder({ ...form, hours: 8 }, [], now)
  for (const state of ['pending', 'ready', 'active']) {
    assert.throws(() => createOrder(form, [{ ...order, state }], now), /该时段不可用/)
    assert.throws(() => createOrder({ ...form, start: 13 }, [{ ...order, state }], now))
  }
  assert.ok(createOrder(form, [transition(order, 'cancelled')], now))
  const man = catalog.find('zhou')
  const m = { ...form, workerId: man.id, service: 'hospital' }
  assert.ok(createOrder({ ...m, start: 12 }, [createOrder(m, [], now)], now))
})
test('不能跳过服务直接评价，已服务不能取消，不能重复评价', () => {
  const order = createOrder(form, [], now)
  assert.throws(() => transition(order, 'done'))
  const ready = transition(order, 'ready')
  assert.equal(transition(ready, 'cancelled').state, 'cancelled')
  const active = transition(ready, 'active')
  assert.throws(() => transition(active, 'cancelled'))
  const review = transition(active, 'review')
  assert.throws(() => transition(review, 'done', { stars: 6, tags: [] }))
  const done = transition(review, 'done', { stars: 5, tags: ['准时到达'] })
  assert.equal(done.review.stars, 5)
  assert.throws(() => transition(done, 'done', { stars: 4, tags: [] }))
})
test('页面注册、底栏图标及示例人物资源齐全', () => {
  const config = require('../miniprogram/app.json')
  const root = path.join(__dirname, '..', 'miniprogram')
  const exists = f => assert.ok(fs.existsSync(path.join(root, f)), f)
  for (const page of config.pages) {
    for (const ext of ['js', 'json', 'wxss', 'wxml']) exists(page + '.' + ext)
    JSON.parse(fs.readFileSync(path.join(root, page + '.json'), 'utf8'))
  }
  for (const t of config.tabBar.list) {
    assert.ok(config.pages.includes(t.pagePath))
    exists(t.iconPath)
    exists(t.selectedIconPath)
  }
  for (const w of catalog.workers) exists(w.avatar)
  for (const s of catalog.services) exists('assets/' + s.id + '.png')
})

const cache = new Map()
const app = { globalData: {} }
let destination, confirm = true
const navigate = ({ url }) => { destination = url }
global.getApp = () => app
global.wx = {
  getStorageSync: key => structuredClone(cache.get(key)),
  setStorageSync: (key, data) => cache.set(key, structuredClone(data)),
  removeStorageSync: key => cache.delete(key),
  redirectTo: navigate, switchTab: navigate, navigateTo: navigate,
  getMenuButtonBoundingClientRect: () => ({ top: 40, height: 32 }),
  showModal: opts => opts.success({ confirm }), showToast() {}, pageScrollTo() {}
}
function page(name, query = {}) {
  let config
  global.Page = p => { config = p }
  const filename = require.resolve('../miniprogram/pages/' + name + '/index')
  delete require.cache[filename]
  require(filename)
  const p = { ...config, data: structuredClone(config.data), setData(values) {
    for (const [key, value] of Object.entries(values)) {
      const keys = key.split('.')
      const last = keys.pop()
      const target = keys.reduce((obj, part) => obj[part], this.data)
      target[last] = value
    }
  } }
  if (p.onLoad) p.onLoad(query)
  if (p.onShow) p.onShow()
  return p
}
const event = (dataset, value) => ({ currentTarget: { dataset }, detail: { value } })
const query = () => Object.fromEntries(new URL(destination, 'https://example.invalid').searchParams)

test('页面联动，从陪诊服务选区域到模拟预约、持久化、订单和评价', () => {
  store.clear()
  page('home').choose(event({ id: 'clinic' }))
  const find = page('find')
  find.select(event({ key: 'area' }, '2'))
  assert.equal(find.data.filter.service, 'clinic')
  find.openWorker(event({ id: 'lin' }))
  const detail = page('detail', query())
  detail.favorite()
  assert.equal(page('saved').data.list.length, 1)
  detail.book()
  const book = page('book', query())
  assert.equal(book.data.form.zone, '颍泉区')
  assert.equal(book.data.form.service, 'clinic')
  book.choose(event({ key: 'hours', value: 8 }))
  book.toggleNeed(event({ name: '用餐协助' }))
  book.pickTime(event({ index: 0 }))
  confirm = false
  book.submit()
  assert.equal(store.read().orders.length, 0)
  confirm = true
  book.submit()
  book.submit()
  assert.equal(page('orders').data.list.length, 1)
  const id = query().id
  const order = page('order', { id })
  assert.equal(order.data.order.total, 304)
  assert.equal(order.data.order.place, '阜阳 · 颍泉区 · 示例医院')
  assert.deepEqual(order.data.order.needs, ['用餐协助'])
  order.advance()
  order.advance()
  order.advance()
  assert.equal(order.data.order.state, 'review')
  order.rate(event({ stars: 5 }))
  order.tag(event({ name: '耐心细心' }))
  order.review()
  assert.equal(page('order', { id }).data.order.review.stars, 5)
  const orders = page('orders')
  orders.choose(event({ index: 5 }))
  assert.equal(orders.data.list.length, 1)
  const shop = page('shop')
  shop.toggle(event({ id: 'pad' }))
  shop.saved()
  assert.equal(shop.data.list.length, 1)
  assert.equal(page('me').data.goods, 1)
  page('me').viewGoods()
  assert.equal(page('shop').data.list.length, 1)
  cache.set('other', true)
  page('me').clear()
  assert.equal(cache.get('other'), true)
  assert.equal(page('orders').data.list.length, 0)
  assert.equal(page('me').data.saved, 0)
})
test('存储写入失败时没有产生成功订单', () => {
  const save = wx.setStorageSync
  try {
    wx.setStorageSync = () => { throw new Error('full') }
    assert.throws(() => store.submit({ ...form, date: dates(lin)[0].date }), /保存失败/)
    assert.deepEqual(store.read().orders, [])
  } finally { wx.setStorageSync = save }
})
