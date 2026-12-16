# Student Management API

A Node.js and Express REST API that stores student records in MySQL. Both roles can read records. Only admins can add, edit or delete them. The server listens locally on port 5000.

## Run on Windows

You need Node.js with npm, a running MySQL 8 server on port 3306 and internet access for the first dependency install. Postman is optional.

1. Extract the ZIP into a **new folder**. If another API already uses port 5000, press Ctrl+C in its terminal first.
2. Open the extracted `Student_API` folder. Double-click **START.cmd**.
3. On the first run, enter the local MySQL root password and press Enter. Typing is hidden. The setup uses this password once and creates a separate MySQL account for the app.
4. Wait for the tests to pass and the server to start. Open [http://localhost:5000](http://localhost:5000) to see the status message. Keep the terminal open.

The launcher installs dependencies, sets up the database, runs the tests and starts the API. It stores the generated app credentials and JWT secret in a private local `.env` file. It keeps an existing `.env` file unchanged. Do not upload that file.

## Run from a terminal

Open a terminal in the folder containing `package.json` and run these commands in order. The first two are for setup.

```sh
npm ci
npm run setup
npm test
npm start
```

Use `npm run dev` when you want nodemon to restart the server after code changes. Run only one server at a time. The test suite uses a temporary HTTP port and can also run while the main API is open.

## How to test in Postman

The project includes a **v3 YAML collection** under `postman/collections/Student API`. Keep the `.resources` folder with the request files. In Postman Local mode, open the extracted project folder and select the numbered requests. You can also create HTTP requests manually using the examples below.

1. Edit the two example password variables for local testing. Use new test passwords, never your MySQL password. Use the same email and password for registration and login.
2. Send **01–04** in order. The student can list records. Request 04 should return **403** because a student cannot add a record.
3. Send **05** to register the second account. Open a second terminal in the project folder and promote that account with the command below. Substitute its email if you changed it.

   ```sh
   npm run admin -- admin@example.com
   ```

4. Send **06–13** in order. The login scripts save the two tokens. Request 07 saves the new student ID. The later requests read, update, filter and delete that record.
5. After deleting the record, request 12 returns **404**. Request 13 returns **401** because it omits the token. On repeat runs, an already registered email returns **409**. Log in with the original credentials.

The Postman requests use two example accounts in your local database. The automated tests (`npm test`) create their own temporary accounts and records and remove them at the end. The automated tests require no manual promotions or Postman configuration.

## Routes

Base URL is `http://127.0.0.1:5000`. Send JSON bodies using `Content-Type: application/json`. All student routes require an `Authorization: Bearer <token>` header.

| Method | Path | Access | Success |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | 201, student account |
| POST | `/api/auth/login` | Public | 200, user and JWT |
| GET | `/api/students` | Both roles | 200, paginated results |
| GET | `/api/students/:id` | Both roles | 200, student |
| POST | `/api/students` | Admin | 201, student with ID |
| PUT | `/api/students/:id` | Admin | 200, updated student |
| DELETE | `/api/students/:id` | Admin | 200, deletion confirmation |

### Register and log in

In Postman choose **POST**, enter `http://127.0.0.1:5000/api/auth/register`, select **Body → raw → JSON** and send a test account.

```json
{
  "email": "reader@example.com",
  "password": "ReplaceThisExample!78"
}
```

Send the same body to `POST /api/auth/login`. Copy the returned `token` into the **Authorization → Bearer Token** field of a student request. Log in again when the token expires after one hour.

Registration always assigns the student role. Login email addresses are unique. Passwords must be at least 8 characters and at most 72 bytes. The server uses bcrypt to store only a password hash.

### Create, view and update a record

Log in with the promoted admin account. Send `POST /api/students` with its bearer token and this body.

```json
{
  "name": "Aarav Kumar",
  "email": "aarav@example.com",
  "age": 20,
  "marks": 87.5,
  "city": "Patna",
  "department": "CSE"
}
```

Use the returned `id` in the URL. For example, if the ID is 6, use `GET /api/students/6`. To update only marks, send `PUT /api/students/6` with `{"marks":94.5}`. A full update also works. Send `DELETE /api/students/6` to remove that record.

All six fields are required on creation. Student emails are unique within the records table. Age must be a whole number from 1 to 120. Marks range from 0 to 100 with up to two decimal places. Names, cities and departments must each contain 1–100 characters.

### Filter, sort and paginate

```http
GET /api/students?city=Patna&department=CSE&minMarks=75&minAge=18&maxAge=22&sort=desc&page=1&limit=5
```

| Parameter | Rule |
| --- | --- |
| `city`, `department` | Match a city or department. If both are provided, both must match. |
| `minMarks` | Strictly greater than the given value. A score of 75 is excluded by `minMarks=75`. |
| `minAge`, `maxAge` | Inclusive. Either end may be omitted. |
| `sort` | Sort by marks in `asc` (default) or `desc` order. Equal marks use ascending ID. |
| `page` | Starts at 1 and defaults to 1. |
| `limit` | Records per page, from 1 to 100. Defaults to 10. |

The response contains `students`, `page`, `limit`, `total` and `totalPages`. The count reflects the active filters. Continue through the pages to retrieve all matching records.

## Database setup and admin SQL

`database.sql` creates `student_api_assignment` with two tables. The `users` table stores login accounts. The `students` table stores academic records. Creating a login does not automatically add an academic record.

**The launcher already runs the schema.** For manual installation, run `npm ci`, then execute `database.sql` through MySQL Workbench or use Windows Command Prompt in the project directory.

```bat
"C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe" -u root -p < database.sql
copy .env.example .env
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Adjust the MySQL executable path if needed. In `.env` set `DB_USER` and `DB_PASSWORD` to a local account with SELECT, INSERT, UPDATE and DELETE on both tables. Set `JWT_SECRET` to the generated random value. Check the database name and port, then run `npm test` and `npm start`.

To grant admin access through SQL, first register an account. In the MySQL console run these two statements using the registered email, then log in again.

```sql
USE student_api_assignment;
UPDATE users SET role = 'admin' WHERE email = 'admin@example.com';
```

## Project structure

| Location | Responsibility |
| --- | --- |
| `server.js` | Express app, route registration, startup and error responses |
| `config/db.js` | MySQL connection pool and environment settings |
| `routes/` | HTTP methods, URL paths and access checks |
| `controllers/` | Registration, login, database queries and filtering |
| `middleware/` | JWT verification and current admin role check |
| `utils/validation.js` | Text, email and numeric validation |
| `scripts/` | Local setup and admin promotion |
| `test/api.test.js` | Integration tests with real HTTP requests and MySQL |
| `postman/` | 13 requests with response checks and token handling |

## Troubleshooting

| Symptom | Action |
| --- | --- |
| Port 5000 already used | Stop the previous server with Ctrl+C. If changing `PORT`, also change the Postman `baseUrl` variable. |
| MySQL connection refused | Start the MySQL service in Windows Services. For a custom port, set `MYSQL_SETUP_PORT` before the first setup or use the manual instructions. |
| MySQL access denied | Check your local MySQL credentials. If root cannot create a new app user, use the manual setup. |
| 400 or 409 | Check the JSON fields or use a unique email. |
| 401 or 403 | Log in again, check the bearer token and verify the required role. |
| 404 | Use the actual student ID returned by the create request. |
| An old JSON collection triggers a warning | Open this extracted folder separately. It includes the converted YAML collection. |

## Hosted API

Use a separate MySQL 8 database for the deployment. Keep the database private. For Railway, deploy this repository as the API service and add a MySQL service to the same project. In the API service, add references to the MySQL service variables `MYSQLHOST`, `MYSQLPORT`, `MYSQLUSER`, `MYSQLPASSWORD` and `MYSQLDATABASE`. Generate an independent random `JWT_SECRET` of at least 32 characters in the hosting environment. Keep secrets out of Git.

The Docker image runs the same Express API on the assigned `PORT`. On Railway, startup creates the two tables if missing in the selected database. For other hosting providers, use `NODE_ENV=production`, set `INIT_SCHEMA=true` for the first run, and supply the database variables. Use `DB_SSL_CA` for a remote MySQL provider with a CA certificate.

Set the health check to `/health` and generate a public HTTPS domain for the API service only. A healthy service returns HTTP 200 with `{"status":"ok","database":"connected"}`. Set the Postman collection's `baseUrl` to the HTTPS origin. Only use fictional student records in a public demo because any registered user can read the records.
