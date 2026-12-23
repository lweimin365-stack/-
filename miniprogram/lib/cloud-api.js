const config = require('../config/backend')

function enabled() {
  return config.mode === 'cloud' && typeof config.envId === 'string' && config.envId.trim().length > 0
}

async function call(moduleName, action, data = {}) {
  if (!enabled()) throw new Error('云环境未配置，操作已停止')
  const { cloudError } = getApp().globalData
  if (cloudError) throw new Error(cloudError)
  if (!wx.cloud || typeof wx.cloud.callFunction !== 'function') {
    return Promise.reject(new Error('当前微信基础库未启用云开发'))
  }
  let response
  try {
    response = await wx.cloud.callFunction({
      name: 'healthcare-api', config: { env: config.envId },
      data: { module: moduleName, action, data }
    })
  } catch (error) { throw new Error('连接失败，请检查网络后重试') }
  const result = response && response.result
  if (!result || result.ok !== true) throw new Error((result && result.message) || '云端操作失败，请稍后重试')
  return result.data
}

module.exports = { enabled, call }
