const { find, areas, city } = require('../../lib/catalog')
const { family, needs, dates, slots, durations } = require('../../lib/booking')
const { showError, toggleItem } = require('../../lib/ui')
const store = require('../../lib/store')
const marketplace = require('../../lib/marketplace')
Page({
  data: { city, worker: null, family, durations, days: [], day: 0, slots: [], slot: -1, options: [], busy: false, form: {}, sample: !marketplace.isCloudMode() },
  onLoad(q) {
    this.query = q
    if (marketplace.isCloudMode()) {
      marketplace.getWorker(q.id).then(worker => this.setWorker(worker, q)).catch(showError)
      return
    }
    this.setWorker(find(q.id), q)
  },
  setWorker(worker, q) {
    if (!worker) return
    const type = worker.types.find(t => t.id === q.service) || worker.types[0]
    const requestedZone = areas[Number(q.area)]
    const zone = worker.zones.includes(requestedZone) ? requestedZone : worker.zones[0]
    const form = { workerId: worker.id, service: type.id, zone, family: family[0], hours: 4, needs: [] }
    this.setData({ worker, type, form, options: needs.map(name => ({ name, selected: false })) })
    if (marketplace.isCloudMode()) this.refresh()
  },
  onShow() { if (this.data.worker) this.refresh() },
  refresh() {
    const { worker, form, days, day, slot, slots: old } = this.data
    if (marketplace.isCloudMode()) {
      const choices = dates(worker)
      const dateIndex = Math.max(0, choices.findIndex(d => days[day] && d.date === days[day].date))
      const date = choices[dateIndex] && choices[dateIndex].date
      const token = (this._availabilityToken || 0) + 1
      this._availabilityToken = token
      this.setData({ days: choices, day: dateIndex, slots: [], slot: -1 })
      if (!date) return
      marketplace.availability(worker, date, form.hours).then(available => {
        if (token === this._availabilityToken) this.setData({ slots: available, slot: -1 })
      }).catch(error => {
        if (token === this._availabilityToken) { this.setData({ slots: [], slot: -1 }); showError(error) }
      })
      return
    }
    const choices = dates(worker)
    const dateIndex = Math.max(0, choices.findIndex(d => days[day] && d.date === days[day].date))
    try {
      const available = slots(worker, choices[dateIndex].date, form.hours, store.read().orders)
      const sameDay = days[day] && choices[dateIndex].date === days[day].date
      const index = sameDay && old[slot] ? available.findIndex(s => s.start === old[slot].start) : -1
      this.setData({ days: choices, day: dateIndex, slots: available, slot: index })
    } catch (err) { this.setData({ slots: [], slot: -1 }); showError(err) }
  },
  choose(e) {
    const { key, value } = e.currentTarget.dataset
    const form = { ...this.data.form, [key]: key === 'hours' ? Number(value) : value }
    const type = this.data.worker.types.find(t => t.id === form.service)
    this.setData({ form, type })
    if (key === 'hours') this.refresh()
  },
  pick(e) {
    this.setData({ day: Number(e.detail.value), slot: -1 })
    this.refresh()
  },
  pickTime(e) { this.setData({ slot: Number(e.currentTarget.dataset.index) }) },
  toggleNeed(e) {
    const selected = toggleItem(this.data.form.needs, e.currentTarget.dataset.name)
    this.setData({ 'form.needs': selected, options: needs.map(name => ({ name, selected: selected.includes(name) })) })
  },
  submit() {
    const { worker, type, days, day, slots, slot, form, busy } = this.data
    if (busy || !slots[slot] || !days[day]) return
    const request = { ...form, date: days[day].date, start: slots[slot].start, quotedPrice: worker.price }
    this.setData({ busy: true })
    wx.showModal({
      title: this.data.sample ? '确认模拟预约' : '确认预约请求',
      content: [worker.name + ' · ' + type.name + ' · ' + city + form.zone, request.date + '  ' + slots[slot].label,
        this.data.sample ? '预计 ¥' + worker.price * form.hours + '，仅保存在本机，不会扣款或派单。' : '预估 ¥' + worker.price * form.hours + '。提交后由服务端复核档期，当前不收款。'].join('\n'),
      confirmText: this.data.sample ? '模拟提交' : '提交预约', confirmColor: '#087e6c',
      success: result => {
        if (!result.confirm) { this.setData({ busy: false }); return }
        if (marketplace.isCloudMode()) {
          marketplace.createBooking(request).then(order => wx.redirectTo({
            url: '/pages/order/index?id=' + order.id,
            fail: () => wx.switchTab({ url: '/pages/orders/index' })
          })).catch(err => { this.setData({ busy: false }); this.refresh(); showError(err) })
          return
        }
        try {
          const order = store.submit(request)
          wx.redirectTo({
            url: '/pages/order/index?id=' + order.id,
            fail: () => wx.switchTab({ url: '/pages/orders/index' })
          })
        } catch (err) { this.setData({ busy: false }); this.refresh(); showError(err) }
      },
      fail: () => { this.setData({ busy: false }); showError(new Error('未能打开确认窗口')) }
    })
  }
})
