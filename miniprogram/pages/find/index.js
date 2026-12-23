const { city, services, areas, search } = require('../../lib/catalog')
const marketplace = require('../../lib/marketplace')
const choices = {
  area: ['全部区域', ...areas], gender: ['不限性别', '女', '男'],
  years: ['经验不限', '6年以上', '8年以上', '10年以上'],
  max: ['价格不限', '35元/时以内', '38元/时以内', '40元/时以内'],
  sort: ['综合排序', '价格最低', '评分最高', '经验最多']
}
const initial = { keyword: '', service: '', area: 0, gender: 0, years: 0, max: 0, sort: 0 }
Page({
  data: {
    city, services: [{ id: '', name: '全部' }].concat(services),
    choices, filter: initial, results: [], more: false, sample: !marketplace.isCloudMode(), notice: ''
  },
  onShow() {
    const global = getApp().globalData
    if (marketplace.isCloudMode()) this.workers = []
    if (global.nextFilter) {
      this.apply({ ...initial, ...global.nextFilter })
      global.nextFilter = null
      this.setData({ more: false })
      wx.pageScrollTo({ scrollTop: 0, duration: 0 })
    } else this.apply(this.data.filter)
    if (marketplace.isCloudMode()) {
      marketplace.listWorkers().then(workers => {
        this.workers = workers
        this.setData({ sample: false, notice: '' })
        this.apply(this.data.filter)
      }).catch(error => {
        this.workers = []
        this.setData({ sample: false, notice: error.message, results: [] })
      })
    } else this.workers = require('../../lib/catalog').workers
  },
  apply(filter) {
    const results = search({
      ...filter, area: areas[filter.area - 1], gender: filter.gender ? choices.gender[filter.gender] : '',
      years: [0, 6, 8, 10][filter.years], max: [0, 35, 38, 40][filter.max]
    }, this.workers || require('../../lib/catalog').workers)
    this.setData({ filter, results })
  },
  type(e) { this.apply({ ...this.data.filter, keyword: e.detail.value }) },
  choose(e) { this.apply({ ...this.data.filter, service: e.currentTarget.dataset.id }) },
  select(e) { this.apply({ ...this.data.filter, [e.currentTarget.dataset.key]: Number(e.detail.value) }) },
  expand() { this.setData({ more: !this.data.more }) },
  reset() { this.apply({ ...initial }) },
  openWorker(e) {
    const { filter } = this.data
    const area = filter.area ? '&area=' + (filter.area - 1) : ''
    wx.navigateTo({ url: '/pages/detail/index?id=' + e.currentTarget.dataset.id + '&service=' + filter.service + area })
  }
})
