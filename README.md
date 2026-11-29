# Planify

Planify is a full stack task manager. A JavaScript frontend talks to a Node.js and Express REST API, and every task is stored in a local MySQL database, so your tasks are still there after a refresh or a restart.

Built as part of my full stack development internship at Progree.

## Demo

![Planify dashboard](demo/dashboard.png)

![Tasks stored in MySQL](demo/database.png)

## Features

- Create, read, update and delete tasks (full CRUD)
- Kanban board with To do, In progress and Done columns
- Drag a card between columns to change its status
- Priority levels, due dates and an overdue marker
- Live search and priority filter
- Summary counters for every status
- Responsive layout with automatic dark mode

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | HTML, CSS, vanilla JavaScript, `fetch` with `async`/`await` |
| Backend | Node.js, Express |
| Database | MySQL (XAMPP) through `mysql2` |
| Security | `helmet` headers, rate limiting, request size limit, input validation, parameterised queries |

## Getting started

You need Node.js 18 or newer and MySQL. The easiest way to get MySQL is [XAMPP](https://www.apachefriends.org).

1. Open the XAMPP Control Panel and start **MySQL**
2. Clone the project and install the packages

```bash
git clone https://github.com/AqsaNawab/planify.git
cd planify
npm install
```

3. Copy `.env.example` to a new file called `.env` and adjust it if your MySQL settings differ. XAMPP's defaults work as they are: user `root` and an empty password
4. Start the app

```bash
npm start
```

Open http://localhost:3000. The `planify` database and its `tasks` table are created automatically the first time the app starts.

## API

Base path: `/api/tasks`

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/api/tasks` | List all tasks |
| GET | `/api/tasks/:id` | Get one task |
| POST | `/api/tasks` | Create a task |
| PUT | `/api/tasks/:id` | Replace a task |
| PATCH | `/api/tasks/:id` | Change some fields, for example the status |
| DELETE | `/api/tasks/:id` | Delete a task |

A task looks like this:

```json
{
  "id": 1,
  "title": "Write the README",
  "description": "Explain how to run the project",
  "status": "in-progress",
  "priority": "high",
  "due_date": "2026-12-05",
  "created_at": "2026-11-28 10:15:00",
  "updated_at": "2026-11-28 10:20:00"
}
```

`status` is `todo`, `in-progress` or `done`. `priority` is `low`, `medium` or `high`. Invalid input gets a `400` response with a message, and unknown ids get a `404`.

## Project structure

```
server.js          Express app, security middleware, static files
db.js              MySQL connection pool, table creation and queries
routes/tasks.js    CRUD routes and validation
public/
  index.html       dashboard page
  style.css        styling
  app.js           async frontend logic
```

## Security notes

- All SQL uses parameterised queries, so input cannot change a query
- Database credentials live in a `.env` file that is not committed
- Task text is rendered with `textContent`, so it cannot inject HTML
- `helmet` sets secure headers, including a content security policy
- API requests are rate limited and JSON bodies are capped at 10 KB

## Author

Aqsa Nawab · [LinkedIn](https://www.linkedin.com/in/aqsa-nawab) · [GitHub](https://github.com/AqsaNawab)