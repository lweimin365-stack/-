const cloud = require('wx-server-sdk')
const { createService } = require('./service')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const handle = createService(cloud.database({ throwOnNotFound: false }))

exports.main = async event => {
  const { OPENID } = cloud.getWXContext()
  return handle(event, OPENID)
}
