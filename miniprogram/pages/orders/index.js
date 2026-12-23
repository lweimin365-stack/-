const store = require('../../lib/store')
const { status } = require('../../lib/booking')
const { showError, goFind } = require('../../lib/ui')
const marketplace = require('../../lib/marketplace')
const filters = [
  { name: '全部', keys: [] },
  { name: '待确认', keys: ['pending'] },
  { name: '待服务', keys: ['ready'] },
  { name: '服务中', keys: ['active'] },
  { name: '待评价', keys: ['review'] },
  { name: '已完成', keys: ['done'] },
  { name: '已取消', keys: ['cancelled'] }
]
Page({
  data: { list: [], filters, current: 0, status, sample: !marketplace.isCloudMode(), notice: '' },
  onShow() { this.showList(0) },
  choose(e) { this.showList(Number(e.currentTarget.dataset.index)) },
  showList(current) {
    if (marketplace.isCloudMode()) {
      const token = (this._listToken || 0) + 1
      this._listToken = token
      marketplace.listOrders(filters[current].keys[0] || '', 0).then(orders => {
        if (token !== this._listToken) return
        const keys = filters[current].keys
        this.setData({ current, sample: false, notice: '', list: orders.filter(order => !keys.length || keys.includes(order.state)) })
      }).catch(error => {
        if (token === this._listToken) this.setData({ current, sample: false, notice: error.message, list: [] })
      })
      return
    }
    try {
      const keys = filters[current].keys
      const list = store.read().orders.filter(o => !keys.length || keys.includes(o.state))
      this.setData({ current, list })
    } catch (err) { showError(err) }
  },
  open(e) { wx.navigateTo({ url: '/pages/order/index?id=' + e.currentTarget.dataset.id }) },
  find() { goFind() }
})
