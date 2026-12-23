const backend = require('./config/backend')

App({
  globalData: { nextFilter: null, cloudError: '' },
  onLaunch() {
    if (backend.mode !== 'cloud') return
    if (!backend.envId || !wx.cloud || typeof wx.cloud.init !== 'function') {
      this.globalData.cloudError = '请先在 miniprogram/config/backend.js 配置 CloudBase 环境编号'
      return
    }
    try { wx.cloud.init({ env: backend.envId, traceUser: true }) } catch (error) {
      this.globalData.cloudError = '云端初始化失败，请检查 CloudBase 环境编号'
    }
  }
})
