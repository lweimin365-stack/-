// 仅供本地体验。价格单位为元/小时，id 仅在演示数据内使用。
const city = '阜阳'
const areas = ['颍州区', '颍泉区', '颍东区']
const services = [
  { id: 'hospital', name: '医院陪护', place: '医院', desc: '住院期间的生活陪伴与照料' },
  { id: 'house', name: '居家照护', place: '住宅', desc: '日常起居、用餐和出行陪伴' },
  { id: 'support', name: '失能照护', place: '住宅', desc: '协助行动不便的长者日常起居' },
  { id: 'rehab', name: '康复陪护', place: '康复中心', desc: '陪同前往康复中心，协助日常活动' },
  { id: 'clinic', name: '陪诊服务', place: '医院', desc: '陪同挂号、就诊、检查和取药' }
]
const workers = [
  {
    id: 'lin', name: '林阿姨', age: 46, gender: '女', years: 8, rating: '4.9', count: 326, price: 38,
    areas: [0, 1], services: ['hospital', 'house', 'clinic'], rest: 2, starts: [8, 13, 18],
    intro: '我习惯先了解长者的作息和饮食偏好，陪伴住院时也会把每天的生活情况整理给家属。',
    comment: '每天都会和我们说说爸爸的情况，做事很细心。'
  },
  {
    id: 'chen', name: '陈阿姨', age: 39, gender: '女', years: 6, rating: '4.8', count: 218, price: 35,
    areas: [2, 0], services: ['house', 'support', 'rehab'], rest: 4, starts: [9, 14],
    intro: '我擅长居家生活照料，喜欢陪长者在小区里散步，也能陪同前往康复中心。',
    comment: '妈妈很喜欢和她聊天，约好的时间也很准。'
  },
  {
    id: 'zhou', name: '周师傅', age: 43, gender: '男', years: 9, rating: '4.9', count: 352, price: 42,
    areas: [1, 2], services: ['support', 'rehab', 'hospital'], rest: 1, starts: [8, 12, 16],
    intro: '我有多年陪护行动不便长者的经验，服务前会和家属一起确认需要协助的事项和生活习惯。',
    comment: '出门前会提前确认路线，陪同出行很有耐心。'
  },
  {
    id: 'wang', name: '王阿姨', age: 52, gender: '女', years: 12, rating: '5.0', count: 480, price: 40,
    areas: [2, 0, 1], services: ['clinic', 'hospital', 'house'], rest: 0, starts: [8, 10, 14],
    intro: '我经常陪长者就诊，熟悉就诊流程。见面前会和家属核对时间、地点及随身物品。',
    comment: '陪妈妈去医院，来回的安排都交代得很清楚。'
  }
].map(w => ({
  ...w, avatar: '/assets/' + w.id + '.jpg',
  zones: w.areas.map(i => areas[i]),
  types: w.services.map(id => services.find(s => s.id === id))
}))

function search(filter, source = workers) {
  const q = (filter.keyword || '').trim()
  const result = source.filter(w =>
    (!filter.service || w.services.includes(filter.service)) &&
    (!filter.area || w.zones.includes(filter.area)) &&
    (!filter.gender || w.gender === filter.gender) &&
    (!filter.years || w.years >= filter.years) &&
    (!filter.max || w.price <= filter.max) &&
    (!q || [w.name, ...w.zones, ...w.types.map(s => s.name)].some(val => val.includes(q)))
  )
  if (filter.sort === 1) result.sort((a, b) => a.price - b.price)
  if (filter.sort === 2) result.sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0))
  if (filter.sort === 3) result.sort((a, b) => b.years - a.years)
  return result
}
function find(id, source = workers) { return source.find(w => w.id === id) }
module.exports = { city, areas, services, workers, search, find }
