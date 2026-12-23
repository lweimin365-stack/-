const { areas: areaOptions, services: serviceOptions } = require('../../lib/catalog')
const staff = require('../../lib/staff')
const { showError } = require('../../lib/ui')
const defaults = { name: '', gender: '女', age: 40, years: 3, price: 40, rest: 2, areas: [areaOptions[0]], services: ['clinic'], starts: [8, 13] }
Page({
  data: { ...defaults, areaOptions, serviceOptions, genders: ['女', '男'], rests: ['日', '一', '二', '三', '四', '五', '六'], startOptions: [7, 8, 9, 10, 12, 13, 14, 16, 18, 20], busy: false, account: null, result: null },
  onShow() { this.load() },
  async load() {
    try { const account = await staff.me(); this.setData({ account, result: account.application || null }) }
    catch (err) { showError(err) }
  },
  input(e) { const key = e.currentTarget.dataset.key; const value = e.detail.value; this.setData({ [key]: ['age', 'years', 'price'].includes(key) ? Number(value) : value }) },
  chooseGender(e) { this.setData({ gender: this.data.genders[Number(e.currentTarget.dataset.index)] }) },
  toggleArea(e) { this.setData({ areas: [this.data.areaOptions[Number(e.currentTarget.dataset.index)]] }) },
  toggleService(e) {
    const id = e.currentTarget.dataset.id
    const services = this.data.services.includes(id) ? this.data.services.filter(x => x !== id) : this.data.services.concat(id)
    this.setData({ services })
  },
  chooseRest(e) { this.setData({ rest: Number(e.detail.value) }) },
  toggleStart(e) {
    const start = Number(e.currentTarget.dataset.value)
    const starts = this.data.starts.includes(start) ? this.data.starts.filter(x => x !== start) : this.data.starts.concat(start).sort((a, b) => a - b)
    this.setData({ starts })
  },
  submit() {
    if (this.data.busy) return
    this.setData({ busy: true })
    const profile = { name: this.data.name.trim(), gender: this.data.gender, age: this.data.age, years: this.data.years,
      price: this.data.price, rest: this.data.rest, areas: this.data.areas, services: this.data.services, starts: this.data.starts }
    staff.apply(profile).then(result => {
      this.setData({ result, busy: false })
      wx.showToast({ title: '申请已提交', icon: 'none' })
    }).catch(err => { this.setData({ busy: false }); showError(err) })
  }
})
