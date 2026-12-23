const staff = require('../../lib/staff')
const { status } = require('../../lib/booking')
const { showError } = require('../../lib/ui')
Page({
  data: { list: [], status, filter: '', busy: false, notice: '' },
  onShow() { this.load() },
  async load() {
    try {
      const account = await staff.me()
      if (!account.worker) throw new Error('当前账号还没有通过审核的护工档案')
      const list = await staff.assigned(this.data.filter, 0)
      this.setData({ list, notice: '' })
    } catch (err) { this.setData({ list: [], notice: err.message }) }
  },
  choose(e) { this.setData({ filter: e.currentTarget.dataset.state || '' }); this.load() },
  process(e) {
    const { id, action } = e.currentTarget.dataset
    if (this.data.busy) return
    this.setData({ busy: true })
    staff.processOrder(id, action).then(() => { this.setData({ busy: false }); this.load() })
      .catch(err => { this.setData({ busy: false }); showError(err) })
  }
})
