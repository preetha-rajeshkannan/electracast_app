# ElectraCast - Podcast Platform

A full-stack podcast platform with mobile app, admin panel, and backend API.

## Project Structure

```
podcast_platform/
├── electracast_backend/     # Node.js + Express + MySQL backend
├── electracast_admin/       # React admin panel
└── electracast-frontend/    # React Native mobile app (Expo)
```

## Prerequisites

- Node.js (v16 or higher)
- MySQL (v8 or higher)
- Expo Go app (for mobile testing)

## Setup Instructions

### 1. Database Setup

Create MySQL database:
```sql
CREATE DATABASE electracast_db;
```

### 2. Backend Setup

```bash
cd electracast_backend
npm install
```

Create `.env` file:
```
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=electracast_db
JWT_SECRET=your_jwt_secret
PODCAST_API_KEY=your_api_key
PODCAST_API_SECRET=your_api_secret
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_gmail_app_password
```

Start server:
```bash
npm start
```

### 3. Admin Panel Setup

```bash
cd electracast_admin/backend
npm install
```

Create `backend/.env` file:
```
PORT=5001
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=electracast_db
JWT_SECRET=your_jwt_secret
```

Create admin user:
```bash
node ensure_admin.js
```

Start backend:
```bash
npm start
```

In another terminal:
```bash
cd electracast_admin/frontend
npm install
npm run dev
```

Access admin panel at: `http://localhost:5173`

### 4. Mobile App Setup

```bash
cd electracast-frontend
npm install
```

Update `app/src/config/api.ts` with your local IP:
```typescript
const API_BASE_URL = Platform.OS === 'android'
    ? 'http://YOUR_LOCAL_IP:5000'  // Replace with your IP
    : 'http://localhost:5000';
```

Start app:
```bash
npm start
```

Scan QR code with Expo Go app.

## Features

- User authentication (Podcaster/Listener roles)
- Email verification
- Admin dashboard
- Mobile app with Socket.IO support
- RSS feed management
- Social media integration

## Tech Stack

- **Backend**: Node.js, Express, Sequelize, MySQL, Socket.IO
- **Admin**: React, Vite, Axios
- **Mobile**: React Native, Expo, Socket.IO Client

## License

MIT
