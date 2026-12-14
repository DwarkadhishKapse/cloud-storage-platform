# ClouD – Cloud Storage Platform

ClouD is a full-stack cloud storage application inspired by Google Drive. It allows users to upload, organize, manage, and share files through a simple and user-friendly interface.

The application is built using React, Node.js, Express.js, PostgreSQL, Prisma ORM, and Cloudinary, with a layered backend architecture and JWT-based authentication.

## Live Demo

- **Application:** [ClouD](https://cloud-storage-platform-rose.vercel.app)
- **Backend:** [API Health Check](https://cloud-storage-platform-1.onrender.com/api/health)

## Screenshots

The signed-in views below use sample files and a demo profile.

### Dashboard

![ClouD dashboard showing folders, files, and storage usage](docs/screenshots/dashboard.jpg)

| Favorites | Shared with me |
| --- | --- |
| ![Starred folders and files in ClouD](docs/screenshots/favorites.jpg) | ![Folders and files shared with a ClouD user](docs/screenshots/shared-with-me.jpg) |

| Sign in | Profile |
| --- | --- |
| ![ClouD sign-in page](docs/screenshots/sign-in.jpg) | ![ClouD profile page showing editable account details](docs/screenshots/profile.jpg) |

## Features

### Authentication

- User registration and login
- Automatic authentication after registration
- JWT authentication using HTTP-only cookies
- Password hashing using bcrypt
- Protected routes and user session management

### File Management

- Upload and manage files using Cloudinary. ClouD checks each upload against a 25 MB file size limit.
- Preview files and view file details
- Explain PDFs in 12 languages with key points, detailed sections, and page references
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

Vite proxies `/api` to the local Node server on port 5000. Set `VITE_API_URL` in `client/.env` only if development needs a different API URL.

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
| `POST /api/files/:id/analysis` | Generate an explanation for a PDF you own |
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

Set the Vercel project root to `client` and the framework to Vite. The checked-in `client/vercel.json` forwards `/api` to Render and serves the React app for direct links. The production client uses this same-origin API path for session cookies.

Set the Render service root to `server`, build command to `npm ci --include=dev && npm run migrate:deploy`, start command to `npm start`, and health check path to `/api/health`. The build applies database migrations and the health endpoint checks PostgreSQL connectivity. Set `NODE_ENV=production` and configure the database, JWT, and Cloudinary variables from the backend setup. Use `FRONTEND_URL` for additional approved frontend origins, separated by commas.

Password recovery uses Resend when `RESEND_API_KEY`, `PASSWORD_RESET_FROM` (a verified sender), and `PASSWORD_RESET_URL` (the public frontend origin) are configured on Render.

### PDF analyzer

Set `GEMINI_API_KEY` on the backend to enable analysis. The default model is `gemini-3.1-flash-lite`. Use `GEMINI_PDF_MODEL` to select another Gemini model that supports PDF inputs and structured outputs. PDF analysis has a 15 MB limit, so a PDF can upload successfully and still be too large to analyze.

Open a PDF you own, choose **PDF analyzer**, select a language, and select **Analyze PDF**. The app sends the PDF to Google Gemini when you start analysis. ClouD displays the explanation in the preview and does not save it to the database. [Gemini document processing](https://ai.google.dev/gemini-api/docs/document-processing)

New uploads use Cloudinary authenticated delivery. Files uploaded before this change have legacy Cloudinary delivery URLs. For those files, existing direct Cloudinary URLs stay accessible until the assets are migrated to authenticated delivery and their stored URLs are updated.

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
