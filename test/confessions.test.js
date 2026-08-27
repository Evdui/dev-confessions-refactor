process.env.DELETE_TOKEN = 'test-delete-token'

const assert = require('node:assert/strict')
const test = require('node:test')
const request = require('supertest')
const app = require('../app')
const confessionService = require('../services/confessionService')

test.beforeEach(() => {
  confessionService.resetConfessions()
})

test('creates and lists confessions', async () => {
  const createResponse = await request(app)
    .post('/api/v1/confessions')
    .send({ text: 'A test confession', category: 'bug' })

  assert.equal(createResponse.status, 201)
  assert.equal(createResponse.body.id, 1)
  assert.equal(createResponse.body.category, 'bug')

  const listResponse = await request(app).get('/api/v1/confessions')
  assert.equal(listResponse.status, 200)
  assert.equal(listResponse.body.count, 1)
  assert.equal(listResponse.body.data[0].text, 'A test confession')
})

test('retrieves by ID and category', async () => {
  await request(app).post('/api/v1/confessions').send({ text: 'First', category: 'deadline' })
  const createResponse = await request(app)
    .post('/api/v1/confessions')
    .send({ text: 'Second', category: 'deadline' })

  const oneResponse = await request(app).get(`/api/v1/confessions/${createResponse.body.id}`)
  const categoryResponse = await request(app).get('/api/v1/confessions/category/deadline')

  assert.equal(oneResponse.status, 200)
  assert.equal(oneResponse.body.text, 'Second')
  assert.deepEqual(categoryResponse.body.map(confession => confession.text), ['Second', 'First'])
})

test('validates input and IDs consistently', async () => {
  const missingTextResponse = await request(app)
    .post('/api/v1/confessions')
    .send({ category: 'bug' })
  const invalidIdResponse = await request(app).get('/api/v1/confessions/1abc')
  const invalidCategoryResponse = await request(app).get('/api/v1/confessions/category/unknown')

  assert.equal(missingTextResponse.status, 400)
  assert.equal(missingTextResponse.body.error, 'text is required')
  assert.equal(invalidIdResponse.status, 400)
  assert.equal(invalidCategoryResponse.status, 400)
})

test('requires the configured token to delete a confession', async () => {
  const createResponse = await request(app)
    .post('/api/v1/confessions')
    .send({ text: 'Remove me', category: 'imposter' })
  const confessionId = createResponse.body.id

  const forbiddenResponse = await request(app).delete(`/api/v1/confessions/${confessionId}`)
  const deleteResponse = await request(app)
    .delete(`/api/v1/confessions/${confessionId}`)
    .set('x-delete-token', 'test-delete-token')

  assert.equal(forbiddenResponse.status, 403)
  assert.equal(deleteResponse.status, 200)
  assert.equal(deleteResponse.body.item.id, confessionId)
})