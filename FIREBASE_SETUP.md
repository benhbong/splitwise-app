# Firebase Firestore Setup for SplitWise App

This guide will help you set up Firebase Firestore to replace localStorage for data persistence.

## Step 1: Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Create a project" or "Add project"
3. Enter a project name (e.g., "splitwise-app")
4. Choose whether to enable Google Analytics (optional)
5. Click "Create project"

## Step 2: Enable Firestore Database

1. In your Firebase project console, click on "Firestore Database" in the left sidebar
2. Click "Create database"
3. Choose "Start in test mode" for development (you can secure it later)
4. Select a location for your database (choose the closest to your users)
5. Click "Done"

## Step 3: Get Firebase Configuration

1. In your Firebase project console, click on the gear icon (⚙️) next to "Project Overview"
2. Select "Project settings"
3. Scroll down to "Your apps" section
4. Click the web icon (</>)
5. Register your app with a nickname (e.g., "splitwise-web")
6. Copy the Firebase configuration object

## Step 4: Update Firebase Configuration

1. Open `src/app/firebase/firebase.config.ts`
2. Replace the placeholder configuration with your actual Firebase config:

```typescript
const firebaseConfig = {
  apiKey: 'your-actual-api-key',
  authDomain: 'your-project-id.firebaseapp.com',
  projectId: 'your-project-id',
  storageBucket: 'your-project-id.appspot.com',
  messagingSenderId: 'your-messaging-sender-id',
  appId: 'your-app-id',
};
```

## Step 5: Set Up Firestore Security Rules (Optional)

In the Firestore Database section of your Firebase console:

1. Click on "Rules" tab
2. Replace the default rules with:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow read/write access to all documents for now
    // In production, you should implement proper authentication and authorization
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
```

## Step 6: Test the Application

1. Start your Angular application: `npm start`
2. Create a trip and add some expenses
3. Check your Firebase console to see the data being stored in Firestore

## Data Structure

The app will create two collections in Firestore:

### `trips` Collection

```javascript
{
  id: "auto-generated",
  name: "Trip Name",
  description: "Trip Description",
  members: ["Alice", "Bob", "Charlie"],
  createdAt: Timestamp,
  isActive: boolean
}
```

### `expenses` Collection

```javascript
{
  id: "auto-generated",
  description: "Expense Description",
  amount: 100.50,
  paidBy: "Alice",
  splitBetween: ["Alice", "Bob", "Charlie"],
  date: Timestamp,
  tripId: "trip-id" // optional
}
```

## Features

- **Real-time Updates**: Data changes are reflected immediately across all connected clients
- **Offline Support**: Firestore provides offline persistence
- **Automatic Sync**: Changes are automatically synchronized when connection is restored
- **Scalable**: Firestore can handle large amounts of data and concurrent users

## Security Considerations

For production use, you should:

1. Implement user authentication
2. Set up proper Firestore security rules
3. Enable Firebase Authentication
4. Restrict access based on user ownership of data

## Troubleshooting

### Common Issues:

1. **"Firebase App named '[DEFAULT]' already exists"**

   - Make sure you're not initializing Firebase multiple times

2. **"Permission denied"**

   - Check your Firestore security rules
   - Make sure you're in test mode or have proper authentication

3. **"Network error"**
   - Check your internet connection
   - Verify your Firebase configuration is correct

### Debug Mode

To enable debug logging, add this to your `main.ts`:

```typescript
import { enableDebugMode } from 'firebase/firestore';
enableDebugMode();
```

## Migration from localStorage

The app automatically migrates from localStorage to Firestore. Your existing data will remain in localStorage as a backup, but new data will be stored in Firestore.

To clear localStorage data after confirming Firestore is working:

```javascript
localStorage.removeItem('splitwise-trips');
localStorage.removeItem('splitwise-current-trip');
localStorage.removeItem('splitwise-expenses');
```
