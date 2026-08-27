# Refactoring Changes

This document records the changes made during the refactoring of the Dev Confessions API.

## 1. Variable Renames

| Old name | New name | Reason |
| --- | --- | --- |
| `app` declared with `var` | `app` declared with `const` | The Express application binding is not reassigned. |
| `x` | `nextId` | Makes clear that the value tracks the next confession ID. |
| `d` | `body` | Identifies the parsed request body. |
| `r` | `request.params` | Removes the vague alias and uses the route parameters directly. |
| `t` | Route-specific controller functions | Removes the generic operation selector and its string-based dispatch. |
| `tmp` | `confession` | Describes the record being created. |
| `arr` | `confessions` | Describes the sorted collection returned by the service. |
| `i` | `id` | Identifies the parsed confession ID. |
| `info` | `confession` | Describes the record found by ID. |
| `fn` | `confession` | Describes each record examined during lookup. |
| `cat` | `category` | Describes the requested category value. |
| `cats` | `categories` | Uses the shared category list instead of a second local list. |
| `stuff` | Category-filtered confessions | Describes the filtered result rather than using a placeholder name. |
| `handler` | `confessionIndex` | Identifies the collection index used for deletion. |
| `res2` | `deletedConfession` | Describes the deleted record returned from the service. |
| `startStr` | Template log message | Removes a temporary name and includes the configured port in the message. |

The refactored code also replaces the previous `var` declarations with `const` and `let` according to whether bindings are reassigned.

## 2. Function Splitting

The monolithic `handleAll()` function was removed. Its responsibilities are now divided into focused controller functions:

- `createConfession()` validates the request body and returns the creation response.
- `getAllConfessions()` obtains and formats the collection response.
- `getOneConfession()` validates an ID, retrieves one record, and formats the response.
- `getConfessionsByCategory()` validates the category and returns matching records.
- `deleteOneConfession()` checks authorization, validates the ID, deletes a record, and formats the response.
- `sendError()` centralizes JSON error responses.
- `parseId()` centralizes positive-integer ID parsing.

The data operations formerly embedded in `handleAll()` are now service functions: `createConfession()`, `getAllConfessions()`, `getConfessionById()`, `getConfessionsByCategory()`, and `deleteConfession()`.

## 3. MVC-Style Structure

The application now has separate responsibilities without adding a database or changing the in-memory architecture:

- `routes/confessionRoutes.js` registers the existing endpoints and maps them to controllers.
- `controllers/confessionController.js` handles HTTP input validation, authorization checks, status codes, and response formatting.
- `services/confessionService.js` owns the in-memory collection, ID generation, creation, lookup, filtering, deletion, and collection-limit error.
- `constants/categories.js` defines the confession categories once for use by the controller.
- `config.js` loads and validates environment-based configuration.
- `app.js` creates the Express application, installs JSON parsing, mounts the route module, and starts the server only when run directly. It exports the app for tests.

## 4. Environment Variables

Configuration is loaded through `dotenv` in `config.js`:

- `PORT` controls the HTTP server port. The default is `3000`.
- `MAX_TEXT_LENGTH` controls the exclusive upper bound for confession text length. The default is `500`.
- `MAX_CONFESSIONS` controls the maximum number of in-memory confessions. The default is `500`.
- `DELETE_TOKEN` supplies the value required in the `x-delete-token` header for deletion.

`.env.example` documents these variables. The existing `.gitignore` already excludes `.env`, so local secrets remain out of Git.

## 5. Validation Improvements

- Request bodies must be objects rather than missing values or arrays.
- `text` must be a string and must not be empty.
- Text length is checked against the configured `MAX_TEXT_LENGTH` value.
- Categories are checked against the single shared category list.
- IDs must be positive, safe integers represented without extra characters; malformed values such as `1abc` are rejected instead of being truncated by `parseInt`.
- The in-memory collection limit is enforced when creating a confession through `MAX_CONFESSIONS`.

The controller uses early returns so invalid requests exit immediately instead of creating deeply nested branches.

## 6. Error Response Improvements

Controller errors now use a consistent JSON shape: `{ "error": "..." }`. The refactored responses cover missing or invalid bodies, required text, oversized text, invalid categories, invalid IDs, missing records, insufficient delete permission, and a full confession collection with clear messages and appropriate HTTP status codes.

Successful response payloads and all existing API endpoints remain available.

## 7. Logging Improvements

Logs now use `console.info()` with descriptive event names and structured context:

- `Confession created` includes the new ID and category.
- `Confessions listed` includes the result count.
- `Confession retrieved` includes the ID.
- `Confession deleted` includes the ID.
- Startup reports `Dev Confessions API listening on port ...` using the configured port.

The previous vague messages and text-length lookup log were removed.

## 8. Collection-Limit Check

The old `if (confessions.length > 500)` check ran once during startup, before requests could add records, so it could not enforce a limit. It was removed from `app.js`.

The limit is now checked inside `services/confessionService.js` before creation. When the configured `MAX_CONFESSIONS` limit has been reached, the service raises `ConfessionLimitError`, and the controller returns a `400` JSON error.

## 9. Tests Added

`test/confessions.test.js` uses Node's built-in test runner and `supertest` to cover:

- Creating and listing a confession.
- Retrieving a confession by ID.
- Filtering by category and preserving the existing reverse insertion order.
- Missing text, malformed IDs, and invalid categories.
- Delete-token authorization and successful deletion.

The service also exposes `resetConfessions()` so each test can start with a clean in-memory collection. The `package.json` test script is `node --test`.

## 10. README Changes

`README.md` now documents:

- The `routes/`, `controllers/`, `services/`, and `constants/` structure.
- Setup using `.env.example` and a private `DELETE_TOKEN`.
- All environment variables and their defaults.
- The existing API endpoints.
- The delete header requirement.
- The in-memory storage limitation.
- How to run the test suite with `npm test`.
