const store = require('../../lib/store')
const { showError } = require('../../lib/ui')
Page({
  data: { orders: 0, saved: 0, goods: 0 },
  onShow() {
    try {
      const data = store.read()
      this.setData({ orders: data.orders.length, saved: data.saved.length, goods: data.goods.length })
    } catch (err) { showError(err) }
  },
  viewGoods() {
    getApp().globalData.showSavedGoods = true
    wx.switchTab({ url: '/pages/shop/index' })
  },
  clear() {
    wx.showModal({
      title: '清空本机体验数据？', content: '所有模拟订单、评价、收藏和用品清单都将被删除，清空后无法恢复。',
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
