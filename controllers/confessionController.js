const categories = require('../constants/categories')
const { deleteToken, maxTextLength } = require('../config')
const confessionService = require('../services/confessionService')

function sendError(response, status, message) {
  return response.status(status).json({ error: message })
}

function parseId(rawId) {
  if (!/^[1-9]\d*$/.test(rawId)) {
    return undefined
  }

  const id = Number(rawId)
  return Number.isSafeInteger(id) ? id : undefined
}

function createConfession(request, response) {
  const body = request.body
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return sendError(response, 400, 'request body is required')
  }
  if (typeof body.text !== 'string' || body.text.length === 0) {
    return sendError(response, 400, 'text is required')
  }
  if (body.text.length >= maxTextLength) {
    return sendError(response, 400, `text must be less than ${maxTextLength} characters`)
  }
  if (!categories.includes(body.category)) {
    return sendError(response, 400, 'invalid category')
  }

  try {
    const confession = confessionService.createConfession({
      text: body.text,
      category: body.category
    })
    return response.status(201).json(confession)
  } catch (error) {
    if (error instanceof confessionService.ConfessionLimitError) {
      return sendError(response, 400, error.message)
    }
    throw error
  }
}

function getAllConfessions(request, response) {
  const confessions = confessionService.getAllConfessions()
  console.info('Confessions listed', { count: confessions.length })
  return response.json({ data: confessions, count: confessions.length })
}

function getOneConfession(request, response) {
  const id = parseId(request.params.id)
  if (id === undefined) {
    return sendError(response, 400, 'id must be a positive integer')
  }

  const confession = confessionService.getConfessionById(id)
  if (!confession) {
    return sendError(response, 404, 'confession not found')
  }

  console.info('Confession retrieved', { id })
  return response.json(confession)
}

function getConfessionsByCategory(request, response) {
  const { cat: category } = request.params
  if (!categories.includes(category)) {
    return sendError(response, 400, 'invalid category')
  }

  return response.json(confessionService.getConfessionsByCategory(category))
}

function deleteOneConfession(request, response) {
  if (request.headers['x-delete-token'] !== deleteToken) {
    return sendError(response, 403, 'no permission')
  }

  const id = parseId(request.params.id)
  if (id === undefined) {
    return sendError(response, 400, 'id must be a positive integer')
  }

  const deletedConfession = confessionService.deleteConfession(id)
  if (!deletedConfession) {
    return sendError(response, 404, 'confession not found')
  }

  return response.json({ msg: 'ok', item: deletedConfession })
}

module.exports = {
  createConfession,
  getAllConfessions,
  getOneConfession,
  getConfessionsByCategory,
  deleteOneConfession
}