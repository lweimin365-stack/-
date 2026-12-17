const store = require('../../lib/store')
const { showError } = require('../../lib/ui')
const goods = [
  { id: 'pad', name: '一次性护理垫', spec: '60 × 90 厘米，10 片装', category: '护理用品' },
  { id: 'walker', name: '折叠助行器', spec: '铝合金框架，高度可调', category: '康复辅助' },
  { id: 'mat', name: '浴室防滑垫', spec: '背面吸盘，60 × 40 厘米', category: '生活用品' },
  { id: 'scale', name: '大屏体重秤', spec: '加大数字显示，圆角秤面', category: '健康监测' },
  { id: 'chair', name: '带靠背洗澡椅', spec: '防滑脚垫，六档调节', category: '适老改造' }
]
Page({
  data: { list: [], only: false, count: 0 },
  onShow() {
    const global = getApp().globalData
    this.refresh(Boolean(global.showSavedGoods) || this.data.only)
    global.showSavedGoods = false
  },
  refresh(only) {
    try {
      const ids = store.read().goods
      const list = goods.map(g => ({ ...g, saved: ids.includes(g.id) })).filter(g => !only || g.saved)
      this.setData({ only, list, count: ids.length })
    } catch (err) { showError(err) }
  },
  all() { this.refresh(false) },
  saved() { this.refresh(true) },
  toggle(e) {
    try {
      store.toggle('goods', e.currentTarget.dataset.id)
      this.refresh(this.data.only)
    } catch (err) { showError(err) }
  }
})
