const { find, areas, city } = require('../../lib/catalog')
const { family, needs, dates, slots, durations } = require('../../lib/booking')
const { showError, toggleItem } = require('../../lib/ui')
const store = require('../../lib/store')
Page({
  data: { city, worker: null, family, durations, days: [], day: 0, slots: [], slot: -1, options: [], busy: false, form: {} },
  onLoad(q) {
    const worker = find(q.id)
    if (!worker) return
    const type = worker.types.find(t => t.id === q.service) || worker.types[0]
    const zone = worker.zones.includes(areas[Number(q.area)]) ? areas[Number(q.area)] : worker.zones[0]
    const form = { workerId: worker.id, service: type.id, zone, family: family[0], hours: 4, needs: [] }
    this.setData({ worker, type, form, options: needs.map(name => ({ name, selected: false })) })
  },
  onShow() { if (this.data.worker) this.refresh() },
  refresh() {
    const { worker, form, days, day, slot, slots: old } = this.data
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
    const request = { ...form, date: days[day].date, start: slots[slot].start }
    this.setData({ busy: true })
    wx.showModal({
      title: '确认模拟预约',
      content: [worker.name + ' · ' + type.name + ' · ' + city + form.zone, request.date + '  ' + slots[slot].label,
        '预计 ¥' + worker.price * form.hours + '，仅保存在本机，不会扣款或派单。'].join('\n'),
      confirmText: '模拟提交', confirmColor: '#087e6c',
      success: result => {
        if (!result.confirm) { this.setData({ busy: false }); return }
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
