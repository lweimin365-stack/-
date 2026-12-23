const staff = require('../../lib/staff')
const { showError } = require('../../lib/ui')
Page({
  data: { list: [], busy: false, notice: '' },
  onShow() { this.load() },
  load() { staff.pending().then(list => this.setData({ list, notice: '' })).catch(err => this.setData({ list: [], notice: err.message })) },
  decide(e) {
    if (this.data.busy) return
    const { id, revision, decision } = e.currentTarget.dataset
    this.setData({ busy: true })
    staff.decide(id, Number(revision), decision).then(() => { this.setData({ busy: false }); this.load() })
      .catch(err => { this.setData({ busy: false }); showError(err) })
  }
})
