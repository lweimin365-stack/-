const store = require('../../lib/store')
const { showError } = require('../../lib/ui')
const marketplace = require('../../lib/marketplace')
const staff = require('../../lib/staff')
Page({
  data: { orders: 0, saved: 0, goods: 0, sample: !marketplace.isCloudMode(), account: null, notice: '' },
  onShow() {
    try {
      const data = store.read()
      this.setData({ orders: this.data.sample ? data.orders.length : '', saved: data.saved.length, goods: data.goods.length })
    } catch (err) { showError(err) }
    return this.refresh()
  },
  async refresh() {
    const token = this.token = (this.token || 0) + 1
    try {
      const account = await staff.me()
      if (this.token === token) this.setData({ account, notice: '' })
    } catch (err) {
      if (this.token === token) this.setData({ account: null, notice: err.message })
    }
  },
  copyId() {
    if (this.data.account && this.data.account.id) wx.setClipboardData({ data: this.data.account.id })
  },
  viewGoods() {
    getApp().globalData.showSavedGoods = true
    wx.switchTab({ url: '/pages/shop/index' })
  },
  clear() {
    if (!this.data.sample) return
    wx.showModal({
      title: '清空本机体验数据？', content: '模拟订单、评价、入驻申请、收藏和用品清单都将被删除，清空后无法恢复。',
      confirmColor: '#ba4d31', confirmText: '确认清空',
      success: res => {
        if (!res.confirm) return
        try {
          store.clear()
          this.onShow()
          wx.showToast({ title: '已清空' })
        } catch (err) { showError(err) }
      }
    })
  }
})
