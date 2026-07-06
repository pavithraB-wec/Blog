<img width="1240" height="1019" alt="blog-fsdl3" src="https://github.com/user-attachments/assets/a946436c-23f3-4408-9d0d-8f2687e79cc8" />

# Inkwell - Lightweight Blogging Platform

Inkwell is a full-stack blogging app built with Node.js, Express, MongoDB, and a vanilla HTML/CSS/JS frontend. It includes authentication, post management, likes, comments, search, and a responsive refreshed UI.

## Features

- Register, log in, and log out with JWT authentication
- Store auth in an httpOnly cookie and support Bearer tokens
- Create, edit, and delete your own posts
- Browse latest posts, search by title, or filter by author
- Like and unlike posts
- Add comments to posts
- Delete your own comments, or any comment on your own post
- Responsive frontend with no build step

## Tech Stack

- Backend: Node.js, Express
- Database: MongoDB with Mongoose
- Auth: JWT, bcryptjs, cookie-parser
- Frontend: HTML, CSS, vanilla JavaScript
- Dev tooling: nodemon

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

On Windows PowerShell, if `npm` is blocked by script execution policy, use:

```powershell
npm.cmd install
```

### 2. Configure Environment

Create a `.env` file from the example:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Then update `.env`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/mern_blog_lite
JWT_SECRET=change_this_to_a_long_random_string
JWT_EXPIRES_IN=7d
```

You can use either a local MongoDB instance or a MongoDB Atlas connection string.

Example Atlas format:

```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/mern_blog_lite?retryWrites=true&w=majority&appName=Cluster0
```

Never commit real database credentials or production secrets.

### 3. Run the App

```bash
npm start
```

For auto-restart during development:

```bash
npm run dev
```

On Windows PowerShell:

```powershell
npm.cmd start
```

Open the app:

```text
http://localhost:5000
```

## Project Structure

```text
blogapp/
  server.js                  Express app entry point
  package.json               Scripts and dependencies
  .env.example               Environment variable template
  middleware/
    auth.js                  JWT verification middleware
  models/
    User.js                  User schema and password hashing
    Post.js                  Post schema with embedded comments
  routes/
    auth.js                  Register, login, logout, current user
    posts.js                 Posts, likes, and comments API
  public/
    index.html               Frontend shell
    css/
      style.css              Responsive UI styles
    js/
      app.js                 Hash router and UI logic
```

## API Quick Reference

| Method | Route | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | No | Create an account |
| `POST` | `/api/auth/login` | No | Log in |
| `POST` | `/api/auth/logout` | No | Clear session cookie |
| `GET` | `/api/auth/me` | Yes | Get current user |
| `GET` | `/api/posts` | No | List posts, with optional `?author=` and `?search=` filters |
| `GET` | `/api/posts/:id` | No | Get a single post |
| `POST` | `/api/posts` | Yes | Create a post |
| `PUT` | `/api/posts/:id` | Yes, author only | Edit a post |
| `DELETE` | `/api/posts/:id` | Yes, author only | Delete a post |
| `POST` | `/api/posts/:id/like` | Yes | Toggle like |
| `POST` | `/api/posts/:id/comments` | Yes | Add a comment |
| `DELETE` | `/api/posts/:id/comments/:commentId` | Yes, comment author or post author | Delete a comment |

## Frontend Notes

- The frontend uses a hash router with routes like `#/`, `#/post/:id`, `#/edit/:id`, and `#/my-posts`.
- There is no frontend build process. Express serves the files directly from `public/`.
- The UI is styled in `public/css/style.css`.
- The frontend behavior lives in `public/js/app.js`.

## Troubleshooting

### MongoDB connection failed

Check that `MONGO_URI` is correct and that MongoDB is reachable.

For local MongoDB, make sure the server is running on port `27017`.

For MongoDB Atlas:

- Confirm the username and password are correct.
- Confirm your current IP address is allowed in Atlas Network Access.
- Include a database name in the URI, for example `/mern_blog_lite`.

### PowerShell blocks `npm`

Use `npm.cmd` instead:

```powershell
npm.cmd start
```

### Port already in use

Change `PORT` in `.env`, then restart the server.

## Possible Improvements

- Image uploads for posts
- Rich-text editor
- Pagination or infinite scroll
- User profile pages
- Draft posts
- Better production logging and validation
