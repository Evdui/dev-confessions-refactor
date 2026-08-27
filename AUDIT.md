# Codebase Audit

This audit documents maintainability problems in the current codebase only. It does not propose or apply a refactor.

## `app.js`

### Unclear variable names

- Names such as `x`, `d`, `r`, `t`, `i`, `tmp`, `arr`, `cats`, `stuff`, `handler`, and `res2` do not communicate their purpose. Readers must infer whether a value is an ID, request data, route parameters, a confession, or an array of results.
- `info` and `fn` are also vague in the single-confession lookup. These names make ordinary changes harder to review because intent is hidden in surrounding control flow.

### Responsibilities currently handled by `handleAll()`

`handleAll()` currently performs all of the following:

- Dispatches behavior based on the string argument `t`.
- Reads and validates create-request input.
- Defines and validates categories.
- Generates IDs and timestamps.
- Creates and stores confession records.
- Sorts and formats the collection response.
- Parses IDs and retrieves individual records.
- Filters records by category.
- Checks the delete token and deletes records.
- Chooses HTTP status codes and response formats.
- Writes operation logs.
- Handles unsupported operation values.

This concentration makes the function difficult to understand, test, and change safely. A change to one endpoint requires navigating unrelated branches, and the string-based dispatch can silently become inconsistent with its route registration.

### Mixed routing, controller, and business logic

Route registration, request interpretation, validation, authorization, persistence, response serialization, and logging are all mixed in one file and largely inside `handleAll()`. This prevents the business rules from being reused independently of Express and makes focused unit tests difficult.

### Hardcoded configuration and secrets

- The server port `3000` is hardcoded in `app.listen()` and its log message.
- The API prefix and version are repeated directly in every route.
- The delete credential `supersecret123` is embedded in source code.
- The text limit of `500` and the category list are embedded in request logic.

Hardcoded operational values require code changes for deployment differences, while the embedded credential can be exposed through source access and cannot be rotated safely through configuration.

### Duplicated categories

The same category values are declared separately as `categories` during creation and `cats` during category lookup. The lists can diverge, causing a confession to be accepted on creation but rejected when queried, or vice versa.

### Excessive use of `var`

Most application state and temporary values use `var`, including `app`, `confessions`, the ID counter, request values, and branch-local variables. Function-scoped redeclaration and mutable bindings make it harder to see lifetimes and increase the risk of accidental reuse or mutation. `let` and `const` are used inconsistently alongside it.

### Deeply nested validation

Create validation is nested through body existence, text presence, maximum length, minimum length, and category membership. The resulting pyramid makes the success path hard to locate and makes it easy to introduce missing responses or inconsistent validation behavior when another field is added.

### Inconsistent error responses

Errors vary between JSON objects and plain text, with different property names and informal messages: `{msg: 'bad'}`, `{msg: 'need text'}`, `{ error: ... }`, plain strings such as `too short`, and different not-found messages. The category route also has no response when its parameter is absent, while the fallback operation returns a generic 500 error. Clients therefore need endpoint-specific error handling and cannot rely on a stable API contract.

### Magic strings

Operation selectors (`create`, `getAll`, `getOne`, `getCat`, and `del`), route fragments, header names, category values, response messages, and the delete token are scattered as literals. Their meaning and allowed values are not centralized, so spelling changes or contract changes can produce runtime-only failures.

### Mutation issues

- `confessions.sort(...)` sorts the shared in-memory collection in place whenever the list endpoint is called. A read operation therefore changes global state and can affect later operations.
- `confessions.splice(...)` intentionally mutates the collection during deletion, but mutation is performed directly inside the request-handling branch with no persistence abstraction or concurrency boundary.
- The collection and ID counter are process-local mutable state, so data disappears on restart and multiple processes do not share IDs or records.

These mutations make behavior order-dependent and prevent the application from scaling beyond a single process or storage strategy.

### Weak input and ID validation

- IDs are parsed with `parseInt`, so values such as `12abc`, decimals, negative numbers, and other malformed identifiers are not rejected consistently; they are merely coerced or truncated.
- There is no explicit requirement that an ID be a positive integer before lookup or deletion.
- The create path checks truthiness rather than type, so non-string `text` values can reach `.length` checks and be stored, and whitespace-only text is accepted.
- The body is not validated as an object with an exact schema, and unexpected fields are not handled deliberately.
- The delete authorization compares one static header value and has no stronger authentication or rate-limiting mechanism.

Weak validation allows malformed data into memory and produces ambiguous behavior for clients and operators.

### Misplaced logic

The `if (confessions.length > 500)` check runs once at startup, before any request can add records, so it cannot enforce a collection limit and is effectively misplaced dead logic. The create limit check is also embedded in the generic dispatcher rather than near a dedicated data or validation boundary.

### Unclear logging

Logs such as `added one info`, `fetching all data result`, and `deleted something` are vague and omit useful context such as the endpoint, category, outcome, or error details. Logging the length of confession text on lookup is not a meaningful record identifier and may expose information about user content patterns. There is also no structured logging or consistent logging for validation and authorization failures.

Unclear logs make production diagnosis and audit trails difficult, especially when multiple requests are handled concurrently.

### Missing useful comments

There are no comments explaining the API contract, validation rules, authorization expectation, in-memory storage limitation, or why results are ordered differently by endpoint. Without that context, maintainers must reverse-engineer intent from nested conditionals and literal values.

### Lack of tests

There are no test files, test dependencies, or test script in `package.json`. Endpoint behavior, validation boundaries, error contracts, authorization, ordering, ID handling, and mutation behavior are therefore unprotected from regression.

### Single-file structure

The entire server, route table, request validation, authorization, data operations, serialization, logging, and startup are in `app.js`. This makes the module difficult to test without starting a listener, encourages unrelated logic to accumulate in one function, and creates a large change surface for small feature requests.
