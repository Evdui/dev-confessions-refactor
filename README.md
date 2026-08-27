# Dev Confessions

An anonymous confession app for developers to share their bugs, deadline stress, imposter syndrome, and vibe-coding sessions.

## Project structure

- `routes/` maps HTTP endpoints to controllers.
- `controllers/` validates requests and formats HTTP responses.
- `services/` manages the in-memory confession collection.
- `constants/` contains the shared category list.
- `config.js` loads environment-based configuration.

## Setup

1. Run `npm install`.
2. Copy `.env.example` to `.env` and set `DELETE_TOKEN` to a private value.
3. Run `npm start`.

The `.env` file is ignored by Git. The application uses in-memory storage, so data is lost when the process stops.

## Environment variables

| Variable | Description | Default |
| --- | --- | --- |
| `PORT` | HTTP server port | `3000` |
| `MAX_TEXT_LENGTH` | Exclusive upper bound for confession text length | `500` |
| `MAX_CONFESSIONS` | Maximum number of in-memory confessions | `500` |
| `DELETE_TOKEN` | Token required by the delete endpoint | Required for deletion |

## API endpoints

- `GET /api/v1/confessions`
- `POST /api/v1/confessions`
- `GET /api/v1/confessions/:id`
- `GET /api/v1/confessions/category/:cat`
- `DELETE /api/v1/confessions/:id`

DELETE requests must include the configured token in the `x-delete-token` header.

## Tests

Run `npm test` to execute the API tests.