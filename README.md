# Student Management System API

An Express API for student records, backed by MongoDB. Students can read and filter records. Admins can also create, update and delete them.

## Run locally

1. Install Node.js and start MongoDB. From the project root, run `cd server` and then `npm ci`.
2. Copy `.env.example` to `.env` inside `server`. The example points to a local MongoDB database. Change `MONGO_URI` if needed.
3. Generate a private `JWT_SECRET` with the command below and paste the result into `.env`. Keep this file out of Git.

   ```sh
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

4. To create the first admin, set `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD` in `.env` and run `npm run seed` before opening registration. The script skips existing accounts. Remove the admin credentials from `.env` after setup.
5. Run `npm start`. Wait for the MongoDB connection message, then open [localhost on port 3000](http://localhost:3000/) to check the API.

## Requests

Send JSON bodies with `Content-Type: application/json`. After logging in, use the returned token in the `Authorization: Bearer <token>` header for all student requests.

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/auth/register` | Public. Send `name`, `email` and `password` to create a student login. |
| POST | `/api/auth/login` | Public. Send `email` and `password` to get a token. |
| GET | `/api/students` | Students and admins |
| GET | `/api/students/:id` | Students and admins |
| POST | `/api/students` | Admins |
| PUT | `/api/students/:id` | Admins |
| DELETE | `/api/students/:id` | Admins |

To add a record, supply `name`, `email`, `rollNumber`, `phone`, `dateOfBirth`, `age`, `marks`, `city` and `department`. Registration creates a login separately from the student record.

To filter results, try `GET /api/students?city=Patna&department=CSE&minMarks=75&sort=desc`. The API also accepts `minAge`, `maxAge` and `search`.

## Hosting

Use a Node.js host with `server` as the root directory. Install with `npm ci --omit=dev` and start with `npm start`. Set `MONGO_URI` and `JWT_SECRET` privately on the host. The app uses the assigned `PORT`.

Use fictional records for a public demo. Anyone can register and read all student records, including phone numbers and dates of birth.
