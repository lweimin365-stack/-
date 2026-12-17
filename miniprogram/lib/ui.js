function showError(error) {
  wx.showToast({ title: error.message || '操作失败，请稍后重试', icon: 'none', duration: 2400 })
}
function openWorker(e) {
  const { id, service } = e.currentTarget.dataset
  wx.navigateTo({ url: '/pages/detail/index?id=' + id + '&service=' + (service || '') })
}
function goFind(filter = {}) {
  getApp().globalData.nextFilter = filter
  wx.switchTab({ url: '/pages/find/index' })
}
function toggleItem(list, item) {
  return list.includes(item) ? list.filter(t => t !== item) : list.concat(item)
}
module.exports = { showError, openWorker, goFind, toggleItem }
