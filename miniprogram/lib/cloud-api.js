const config = require('../config/backend')

function enabled() {
  return config.mode === 'cloud' && typeof config.envId === 'string' && config.envId.trim().length > 0
}

function call(moduleName, action, data = {}) {
  if (!enabled()) return Promise.reject(new Error('云端服务尚未配置，当前仍是本机体验模式'))
  if (!wx.cloud || typeof wx.cloud.callFunction !== 'function') {
    return Promise.reject(new Error('当前微信基础库未启用云开发'))
  }
  return wx.cloud.callFunction({
    name: 'healthcare-api',
    data: { module: moduleName, action, data }
  }).then(response => {
    const result = response && response.result
    if (!result || result.ok !== true) throw new Error((result && result.message) || '云端操作失败，请稍后重试')
    return result.data
  }).catch(error => {
    if (error && error.message) throw error
    throw new Error('云端连接失败，请检查网络和云函数部署状态')
  })
}

module.exports = { enabled, call }
