# Verification results

**21 integration tests passed**  ·  **13 Postman requests completed**  ·  **19 Postman assertions passed**

The API ran locally on Linux with Node.js 26.13.1, MySQL Community Server 8.0.46 and Postman CLI 1.99.0. A fresh copy was extracted into a folder with spaces in its path. The dependency install, MySQL setup, HTTP server, admin promotion and test suite ran from that copy. The Windows launcher itself was not executed on Windows.

## Integration checks

Run `npm test` after setup to repeat these checks. They use real HTTP requests and a MySQL database. Each run uses unique test emails and removes its temporary records.

| Check | Result |
| --- | --- |
| Registration defaults to student even if the body requests admin | Pass |
| MySQL stores a bcrypt hash and never the original password | Pass |
| A duplicate email with different casing returns 409 | Pass |
| Invalid email, short password, oversized password and malformed JSON return 400 | Pass |
| Incorrect password returns 401 | Pass |
| Student login issues a signed one-hour JWT without a password hash | Pass |
| Missing, invalid and expired tokens return 401 | Pass |
| Local admin command promotes a registered user, who can log in | Pass |
| Admin creates all six fields and receives a unique ID for each record | Pass |
| Duplicate student email returns 409 | Pass |
| Student cannot add, update or delete a record | Pass |
| Students can list records and view an individual record | Pass |
| City and department filters work alone and together | Pass |
| Marks threshold is strict, both age endpoints are inclusive | Pass |
| Both sort directions preserve a stable order for ties | Pass |
| Pagination returns filtered totals, distinct pages and an empty last page | Pass |
| Invalid pagination, age ranges, repeated fields and sort values return 400 | Pass |
| Invalid names, email, marks, age, missing fields and extra fields return 400 | Pass |
| Admin can update one or all fields and students can see the changes | Pass |
| Deleting a record makes further reads, updates and deletes return 404 | Pass |
| Revoking admin rights takes effect even with an existing JWT | Pass |

## Postman collection

The v3 collection passed schema validation. The recorded run reused two existing demo accounts, so duplicate registrations correctly returned 409. Fresh registrations returned 201 on the initial run. The 403, 404 and 401 responses below confirm the expected access and deletion rules.

| Request | Method | Observed status |
| --- | --- | --- |
| 01 Register student | POST | 409 |
| 02 Login student | POST | 200 |
| 03 List students | GET | 200 |
| 04 Student write denied | POST | 403 |
| 05 Register for admin access | POST | 409 |
| 06 Login admin | POST | 200 |
| 07 Create student | POST | 201 |
| 08 Get by ID | GET | 200 |
| 09 Update marks | PUT | 200 |
| 10 Filter sort and paginate | GET | 200 |
| 11 Delete student | DELETE | 200 |
| 12 Confirm deletion | GET | 404 |
| 13 No token denied | GET | 401 |
