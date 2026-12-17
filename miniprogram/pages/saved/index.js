const { workers } = require('../../lib/catalog')
const { goFind, showError, openWorker } = require('../../lib/ui')
const store = require('../../lib/store')
Page({
  data: { list: [] },
  onShow() {
    try {
      const saved = store.read().saved
      this.setData({ list: workers.filter(w => saved.includes(w.id)) })
    } catch (err) { showError(err) }
  },
  openWorker,
  find() { goFind() }
})
