const { city, services, search } = require('../../lib/catalog')
const { goFind, openWorker } = require('../../lib/ui')
Page({
  data: { city, services, workers: search({}), top: 28, height: 44, sort: 0, sorts: ['综合推荐', '价格最低', '评分最高', '经验最多'] },
  onLoad() {
    const rect = wx.getMenuButtonBoundingClientRect()
    if (rect && rect.height) this.setData({ top: Math.max(0, rect.top - 6), height: rect.height + 12 })
  },
  choose(e) { goFind({ service: e.currentTarget.dataset.id || '' }) },
  sortBy(e) {
    const sort = Number(e.currentTarget.dataset.index)
    this.setData({ sort, workers: search({ sort }) })
  },
  openWorker
})
