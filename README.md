# EchoShare

EchoShare is a full-stack file and knowledge sharing platform built with React, Vite, Node.js, Express and MongoDB.

## Features

- JWT and bcrypt authentication
- Protected user and administrator routes
- Real file uploads and downloads
- Search, file-type filters and sorting
- Email sharing and secure public sharing links
- Viewer/editor permissions, expiration and revocation
- Password-protected public links
- Notifications and activity records
- Profile and password management
- Responsive SaaS-style interface

## Requirements

- Node.js 18 or newer
- npm
- MongoDB Community Server or MongoDB Atlas

## Setup

1. Install dependencies:

```powershell
cd C:\echoshare\server
npm install

cd C:\echoshare\client
npm install
```

2. Copy or update the environment files:

```text
server/.env
client/.env
```

For local MongoDB, keep `MONGODB_URI=mongodb://127.0.0.1:27017/echoshare`.
For a dependency-free local demo, set `USE_MEMORY_DB=true`. The in-memory database is reset when the backend restarts.
For MongoDB Atlas, replace it with your Atlas connection string and keep the credential private.
Generate a strong secret for `JWT_SECRET` before production use.

## Run

Start MongoDB first, then run:

```powershell
cd C:\echoshare\server
npm run dev
```

In another terminal:

```powershell
cd C:\echoshare\client
npm run dev
```

Open `http://localhost:5173`.

## Administrator setup

New registrations are always normal users. Create the first administrator in MongoDB:

```javascript
db.users.updateOne(
  { email: "admin@example.com" },
  { $set: { role: "admin" } }
)
```

Log in again after updating the role.

## API overview

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Current user |
| POST | `/api/files/upload` | Upload a file |
| GET | `/api/files` | List/search owned files |
| GET | `/api/files/:id/download` | Download authorized file |
| PUT | `/api/files/:id` | Rename file |
| DELETE | `/api/files/:id` | Delete file |
| POST | `/api/shares` | Create public or user share |
| GET | `/api/shares/sent` | Shares created by user |
| GET | `/api/shares/received` | Shares received by user |
| GET | `/api/shares/public/:token` | Public share information |
| DELETE | `/api/shares/:id` | Revoke share |
| GET | `/api/notifications` | Notifications |
| GET | `/api/admin/dashboard` | Administrator totals |
| GET | `/api/admin/users` | Search users |
| PUT | `/api/admin/users/:id/status` | Disable/reactivate a user |

Authorization uses `Authorization: Bearer <token>` or the secure `echoshare_token` cookie.

## Testing

```powershell
cd C:\echoshare\client
npm run build

cd C:\echoshare\server
npm test
```

With MongoDB running, test registration and login in Postman, then upload a PDF/text/image and verify search, rename, share and revoke behavior. Public links can be opened at `http://localhost:5173/share/<token>`.

## Supported uploads

PDF, DOC, DOCX, TXT, JPG, JPEG, PNG, MP4, ZIP, XLS, XLSX, PPT and PPTX. Maximum file size is 50 MB.
