# RoomRoster — Full-Stack Workspace Booking System

A polished room and shared-space reservation app built with **Node.js core modules**, HTML, CSS, and vanilla JavaScript. No third-party packages or database setup required.

## Features
- Room directory with capacities and equipment
- Create reservations with date, start/end time, host, and attendee count
- Server-side validation and overlapping-booking prevention
- Search and date filtering for reservations
- Cancel a reservation
- Dashboard counts and dark mode
- JSON-file persistence in `data/bookings.json`

## Requirements
- Node.js 18 or newer
- VS Code (recommended)

## Run on Windows
1. Extract the ZIP.
2. In VS Code, open the **RoomRoster-FullStack** folder that contains `package.json` and `server.js`.
3. Open Terminal → New Terminal.
4. Run:
   ```powershell
   npm.cmd start
   ```
5. Open `http://localhost:3000` in your browser.

No `npm install` is needed. Keep the terminal open while using the app. Stop the server with `Ctrl+C`.

## API
- `GET /api/rooms` — list available rooms
- `GET /api/bookings` — list reservations
- `POST /api/bookings` — create reservation
- `DELETE /api/bookings/:id` — cancel reservation

This is a local learning/demo project. It does not include authentication or multi-user deployment security.
