const { maxConfessions } = require('../config')

const confessions = []
let nextId = 0

class ConfessionLimitError extends Error {
  constructor() {
    super('confession limit reached')
    this.code = 'CONFESSION_LIMIT_REACHED'
  }
}

function createConfession({ text, category }) {
  if (confessions.length >= maxConfessions) {
    throw new ConfessionLimitError()
  }

  const confession = {
    id: ++nextId,
    text,
    category,
    created_at: new Date()
  }
  confessions.push(confession)
  console.info('Confession created', { id: confession.id, category })
  return confession
}

function getAllConfessions() {
  return [...confessions].sort((first, second) => second.created_at - first.created_at)
}

function getConfessionById(id) {
  return confessions.find(confession => confession.id === id)
}

function getConfessionsByCategory(category) {
  return confessions.filter(confession => confession.category === category).reverse()
}

function deleteConfession(id) {
  const confessionIndex = confessions.findIndex(confession => confession.id === id)
  if (confessionIndex === -1) {
    return undefined
  }

  const [deletedConfession] = confessions.splice(confessionIndex, 1)
  console.info('Confession deleted', { id })
  return deletedConfession
}

function resetConfessions() {
  confessions.length = 0
  nextId = 0
}

module.exports = {
  ConfessionLimitError,
  createConfession,
  getAllConfessions,
  getConfessionById,
  getConfessionsByCategory,
  deleteConfession,
  resetConfessions
}