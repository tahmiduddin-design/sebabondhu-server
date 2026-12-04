# SebaBondhu Server

Backend REST API for the **SebaBondhu** social development events platform, built with Node.js, Express.js, and MongoDB.

## Key Features
- **JWT Authentication:** Issues signed JSON Web Tokens (`/jwt`) and protects private routes via token verification middleware.
- **Event Filtering & Date Validation:** Filters upcoming events by date, limits recent events, and blocks past or current dates on event creation.
- **Owner-Verified CRUD Operations:** Allows users to create events, view their own events, and update or delete only events they created.
- **Joined Events Tracking:** Prevents duplicate event joins and returns a user's joined events sorted by event date.
- **CORS & Deployment Ready:** Configured with cross-origin support for the live client app and serverless deployment on Vercel.