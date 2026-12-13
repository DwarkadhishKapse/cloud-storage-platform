# ClouD – Cloud Storage Platform

ClouD is a full-stack cloud storage application inspired by Google Drive. It allows users to upload, organize, manage, and share files through a simple and user-friendly interface.

The application is built using React, Node.js, Express.js, PostgreSQL, Prisma ORM, and Cloudinary, with a layered backend architecture and JWT-based authentication.

## Live Demo

- **Application:** [ClouD](https://cloud-storage-platform-rose.vercel.app)
- **Backend:** [API Health Check](https://cloud-storage-platform-1.onrender.com/api/health)

## Features

### Authentication

- User registration and login
- Automatic authentication after registration
- JWT authentication using HTTP-only cookies
- Password hashing using bcrypt
- Protected routes and user session management

### File Management

- Upload and manage files using Cloudinary
- Preview files and view file details
- Mark files as favorites
- Move files to trash, restore, or permanently delete them

### Folder Management

- Create, rename, and delete folders
- Organize files using nested folders
- Navigate folders using breadcrumbs

### Sharing and Organization

- File and folder sharing
- Role-based sharing permissions
- Search files and folders
- Recent files, favorites, and trash views
- Storage usage tracking

## Tech Stack

| Category | Technologies |
| --- | --- |
| Frontend | React.js, Vite, Tailwind CSS |
| State Management | Zustand |
| Routing | React Router |
| API Communication | Axios |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| ORM | Prisma ORM |
| Authentication | JWT, bcrypt, HTTP-only cookies |
| File Storage | Cloudinary |
| File Upload | Multer |
| Deployment | Vercel, Render |
| Version Control | Git, GitHub |

## Architecture

ClouD follows a layered backend architecture to separate request handling, business logic, and database operations.

```text
React Frontend
      |
   REST API
      |
Express Routes
      |
  Middleware
      |
  Controllers
      |
   Services
      |
   Prisma ORM
      |
  PostgreSQL
```

Cloudinary handles uploaded file storage, while PostgreSQL stores user information, file metadata, folder relationships, and sharing information.

## Project Structure

```text
cloud-storage-platform/
├── client/
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── services/
│       └── store/
├── server/
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── lib/
│       ├── middleware/
│       ├── routes/
│       ├── services/
│       ├── utils/
│       ├── app.js
│       └── server.js
└── README.md
```

## Getting Started

### Prerequisites

- Node.js compatible with Prisma 7 (for example, Node.js 22.12+ or 24)
- npm
- PostgreSQL database
- Cloudinary account
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/DwarkadhishKapse/cloud-storage-platform.git
cd cloud-storage-platform
```

### 2. Set Up the Backend

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory and configure the environment variables:

```env
PORT=5000
NODE_ENV=development
DATABASE_URL="postgresql://USERNAME:PASSWORD@localhost:5432/cloud_storage"
JWT_SECRET=your_jwt_secret
FRONTEND_URL=http://localhost:5173
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Replace the placeholder values with your own credentials. Use a strong, randomly generated JWT secret and ensure the Cloudinary variable names match the server configuration.

Generate the Prisma Client and apply the existing database migrations:

```bash
npx prisma generate
npx prisma migrate deploy
```

Start the backend:

```bash
npm run dev
```

### 3. Set Up the Frontend

Open a new terminal from the project root:

```bash
cd client
npm install
```

Create a `.env` file inside the `client` directory:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## API Overview

| Base Route | Description |
| --- | --- |
| `/api/auth` | Registration, login, logout, and current user |
| `/api/files` | File management |
| `/api/folders` | Folder management |
| `/api/shares` | File and folder sharing |
| `/api/search` | Search functionality |
| `/api/storage` | Storage information |
| `/api/health` | Server health check |

## Deployment

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** Render PostgreSQL
- **File Storage:** Cloudinary

Production deployments require the appropriate environment variables, database migrations, CORS configuration, and secure cookie settings. Cross-site authentication also depends on browser cookie policies.

Never commit `.env` files or sensitive credentials to the repository.

## Future Improvements

- File version history
- Advanced search and filtering
- Activity history
- AI-powered document search
- Improved storage analytics

## Author

**Dwarkadhish Kapse**

Computer Engineering student and full-stack developer.

[GitHub Profile](https://github.com/DwarkadhishKapse)

---

If you find this project useful, consider giving the repository a star.
