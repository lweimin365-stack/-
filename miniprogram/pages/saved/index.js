const { workers } = require('../../lib/catalog')
const { goFind, showError, openWorker } = require('../../lib/ui')
const store = require('../../lib/store')
const marketplace = require('../../lib/marketplace')
Page({
  data: { list: [], sample: !marketplace.isCloudMode(), notice: '' },
  onShow() {
    try {
      const saved = store.read().saved
      if (!marketplace.isCloudMode()) {
        this.setData({ list: workers.filter(w => saved.includes(w.id)), sample: true, notice: '' })
        return
      }
      marketplace.listWorkers().then(all => {
        this.setData({ list: all.filter(w => saved.includes(w.id)), sample: false, notice: '' })
      }).catch(error => this.setData({ list: [], sample: false, notice: error.message || '收藏加载失败' }))
    } catch (err) { showError(err) }
  },
  openWorker,
  find() { goFind() }
})
