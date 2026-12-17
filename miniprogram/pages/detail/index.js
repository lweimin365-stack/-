const { find, city, areas } = require('../../lib/catalog')
const { clock } = require('../../lib/booking')
const store = require('../../lib/store')
const { showError } = require('../../lib/ui')
Page({
  data: { worker: null, city, saved: false, type: null, area: -1 },
  onLoad(query) {
    const w = find(query.id)
    if (!w) return
    const area = w.areas.includes(Number(query.area)) ? Number(query.area) : w.areas[0]
    this.setData({
      worker: w, area, zone: areas[area], zones: w.zones.join('、'),
      rest: '日一二三四五六'[w.rest], times: w.starts.map(clock).join('、'),
      type: w.types.find(s => s.id === query.service) || w.types[0]
    })
    try { this.setData({ saved: store.read().saved.includes(w.id) }) } catch (err) { showError(err) }
  },
  choose(e) { this.setData({ type: this.data.worker.types[e.currentTarget.dataset.index] }) },
  favorite() {
    try {
      const saved = store.toggle('saved', this.data.worker.id)
      this.setData({ saved })
      wx.showToast({ title: saved ? '已收藏' : '已取消收藏', icon: 'none' })
    } catch (err) { showError(err) }
  },
  book() {
    const { worker, type, area } = this.data
    wx.navigateTo({ url: '/pages/book/index?id=' + worker.id + '&service=' + type.id + '&area=' + area })
  }
})
