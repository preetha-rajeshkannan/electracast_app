# In-App Notifications - Testing Guide

## System Overview

The in-app notification system allows admins to send notifications to users through the admin panel, which are then viewable in the mobile app.

## Components

### Backend (electracast_backend)
- **Model**: `UserNotification.js` - Stores individual user notifications
- **Controller**: `notificationController.js` - Handles API requests
- **Routes**: `/api/notifications/*` - API endpoints

### Admin Panel (electracast_admin)
- **Controller**: Updates to `notificationController.js` to create user notification records

### Database Table
```sql
CREATE TABLE user_notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  userId INT NOT NULL,
  title VARCHAR(100) NOT NULL,
  message VARCHAR(500) NOT NULL,
  link VARCHAR(500),
  type ENUM('info', 'success', 'warning', 'error') DEFAULT 'info',
  isRead BOOLEAN DEFAULT false,
  createdAt DATETIME,
  updatedAt DATETIME,
  FOREIGN KEY (userId) REFERENCES users(id)
);
```

## API Endpoints

### Get User Notifications
```
GET /api/notifications/user/:userId
Response: {
  success: true,
  notifications: [...],
  unreadCount: 5
}
```

### Get Unread Count
```
GET /api/notifications/user/:userId/unread-count
Response: {
  success: true,
  unreadCount: 5
}
```

### Mark as Read
```
PUT /api/notifications/:notificationId/read
Response: {
  success: true,
  message: "Notification marked as read"
}
```

### Mark All as Read
```
PUT /api/notifications/user/:userId/read-all
Response: {
  success: true,
  message: "All notifications marked as read"
}
```

## Testing Steps

### 1. Restart Backend
```bash
cd electracast_backend
# Stop current server (Ctrl+C)
npm start
```

### 2. Restart Admin Backend
```bash
cd electracast_admin/backend
# Stop current server (Ctrl+C)
npm start
```

### 3. Send Test Notification from Admin Panel
1. Open admin panel: http://localhost:5173
2. Go to Notifications page
3. Select "In-App" as notification type
4. Choose audience (e.g., "All Users")
5. Fill in:
   - Title: "Welcome to ElectraCast!"
   - Message: "Check out our latest features"
   - Link: (optional)
6. Click "Send Now"
7. Check admin backend terminal for: "✅ Created X in-app notifications"

### 4. Test API Endpoints

Using curl or Postman:

```bash
# Get notifications for user ID 1
curl http://localhost:5000/api/notifications/user/1

# Get unread count
curl http://localhost:5000/api/notifications/user/1/unread-count

# Mark notification as read (replace 1 with actual notification ID)
curl -X PUT http://localhost:5000/api/notifications/1/read

# Mark all as read
curl -X PUT http://localhost:5000/api/notifications/user/1/read-all
```

### 5. Mobile App Integration (Future)

To display notifications in the mobile app, you'll need to:

1. Create a Notifications screen in the app
2. Fetch notifications on app launch:
   ```typescript
   const response = await axios.get(`${API_BASE_URL}/api/notifications/user/${userId}`);
   ```
3. Display unread count badge
4. Mark as read when user taps notification

## Troubleshooting

### Notifications not being created
- Check admin backend terminal for errors
- Verify `user_notifications` table exists in database
- Ensure users exist in the database

### API endpoints returning 404
- Verify backend server restarted after adding routes
- Check `app.js` includes notification routes

### Empty notification list
- Verify you're using the correct userId
- Check database: `SELECT * FROM user_notifications;`
