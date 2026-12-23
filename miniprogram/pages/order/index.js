const { status, labels } = require('../../lib/booking')
const { showError, toggleItem } = require('../../lib/ui')
const store = require('../../lib/store')
const marketplace = require('../../lib/marketplace')
const steps = {
  pending: { next: 'ready', label: '模拟护工确认' },
  ready: { next: 'active', label: '模拟开始服务' },
  active: { next: 'review', label: '模拟结束服务' }
}
Page({
  data: { order: null, status, steps, stars: 0, selected: [], options: labels.map(name => ({ name, checked: false })), sample: !marketplace.isCloudMode(), notice: '' },
  onLoad(q) { this.id = q.id },
  onShow() { this.reload() },
  reload() {
    if (marketplace.isCloudMode()) {
      marketplace.getOrder(this.id).then(order => this.setData({ order: order || null, notice: '', needs: order && order.needs.length ? order.needs.join('、') : '无', reviewTags: order && order.review ? order.review.tags.join('、') : '' }))
        .catch(error => this.setData({ order: null, notice: error.message }))
      return
    }
    try {
      const order = store.read().orders.find(o => o.id === this.id)
      this.setData({
        order: order || null, needs: order && order.needs.length ? order.needs.join('、') : '无',
        reviewTags: order && order.review ? order.review.tags.join('、') : ''
      })
    } catch (err) { showError(err) }
  },
  apply(next) {
    if (marketplace.isCloudMode()) {
      const action = next === 'cancelled' ? 'cancel' : next === 'done' ? 'review' : ''
      if (!action) return
      const request = action === 'review' ? { stars: this.data.stars, tags: this.data.selected } : null
      const run = action === 'cancel' ? marketplace.cancelBooking(this.id) : marketplace.submitReview(this.id, request)
      run.then(() => this.reload()).catch(showError)
      return
    }
    try {
      store.change(this.id, next, { stars: this.data.stars, tags: this.data.selected })
      this.reload()
      if (next === 'done') wx.showToast({ title: '评价已保存在本机', icon: 'none' })
    } catch (err) { showError(err) }
  },
  advance() {
    const step = steps[this.data.order.state]
    if (step) this.apply(step.next)
  },
  cancel() {
    wx.showModal({
      title: this.data.sample ? '取消这次模拟预约？' : '取消这次预约？', content: '取消后可重新预约该时段。', confirmText: '确认取消', cancelText: '保留订单',
      success: res => { if (res.confirm) this.apply('cancelled') }
    })
  },
  rate(e) { this.setData({ stars: Number(e.currentTarget.dataset.stars) }) },
  tag(e) {
    const selected = toggleItem(this.data.selected, e.currentTarget.dataset.name)
    this.setData({ selected, options: labels.map(name => ({ name, checked: selected.includes(name) })) })
  },
  review() { if (this.data.stars) this.apply('done') },
  orders() { wx.switchTab({ url: '/pages/orders/index' }) }
})
