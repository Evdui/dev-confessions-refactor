require('dotenv').config()

const port = Number.parseInt(process.env.PORT || '3000', 10)
const maxTextLength = Number.parseInt(process.env.MAX_TEXT_LENGTH || '500', 10)
const maxConfessions = Number.parseInt(process.env.MAX_CONFESSIONS || '500', 10)
const deleteToken = process.env.DELETE_TOKEN

module.exports = {
  port: Number.isInteger(port) && port > 0 ? port : 3000,
  maxTextLength: Number.isInteger(maxTextLength) && maxTextLength > 0 ? maxTextLength : 500,
  maxConfessions: Number.isInteger(maxConfessions) && maxConfessions > 0 ? maxConfessions : 500,
  deleteToken
}