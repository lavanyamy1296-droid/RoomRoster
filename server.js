const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const DATA_FILE = path.join(ROOT, 'data', 'bookings.json');
const ROOMS = [
  { id: 'focus-1', name: 'Focus Room 01', type: 'Quiet study', capacity: 2, features: ['Silent zone', 'Whiteboard'] },
  { id: 'focus-2', name: 'Focus Room 02', type: 'Quiet study', capacity: 4, features: ['Silent zone', 'Power outlets'] },
  { id: 'collab-1', name: 'Collaboration Hub', type: 'Team workspace', capacity: 8, features: ['Display screen', 'Whiteboard'] },
  { id: 'media-1', name: 'Media Corner', type: 'Creative space', capacity: 3, features: ['Monitor', 'Headphones'] },
  { id: 'meet-1', name: 'Meeting Pod', type: 'Meeting room', capacity: 6, features: ['Video calls', 'Display screen'] }
];

function readBookings() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); }
  catch { return []; }
}
function saveBookings(items) { fs.writeFileSync(DATA_FILE, JSON.stringify(items, null, 2)); }
function send(res, status, data, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(type.startsWith('application/json') ? JSON.stringify(data) : data);
}
function bodyJson(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => { raw += chunk; if (raw.length > 1e6) reject(new Error('Request too large')); });
    req.on('end', () => { try { resolve(JSON.parse(raw || '{}')); } catch { reject(new Error('Invalid JSON')); } });
    req.on('error', reject);
  });
}
function timeValue(value) { const [h, m] = value.split(':').map(Number); return h * 60 + m; }
function validDate(date) { return /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date + 'T00:00:00')); }

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (req.method === 'GET' && url.pathname === '/api/rooms') return send(res, 200, ROOMS);
  if (req.method === 'GET' && url.pathname === '/api/bookings') {
    const bookings = readBookings().sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
    return send(res, 200, bookings);
  }
  if (req.method === 'POST' && url.pathname === '/api/bookings') {
    let input;
    try { input = await bodyJson(req); } catch (e) { return send(res, 400, { error: e.message }); }
    const { roomId, title, host, date, start, end, attendees } = input;
    const room = ROOMS.find(r => r.id === roomId);
    const count = Number(attendees);
    if (!room || !title?.trim() || !host?.trim() || !validDate(date) || !/^\d{2}:\d{2}$/.test(start || '') || !/^\d{2}:\d{2}$/.test(end || '') || !Number.isInteger(count) || count < 1 || count > room.capacity) {
      return send(res, 400, { error: 'Please complete every field and keep attendees within the room capacity.' });
    }
    const startM = timeValue(start), endM = timeValue(end);
    if (startM < 8 * 60 || endM > 20 * 60 || endM <= startM || endM - startM < 30) {
      return send(res, 400, { error: 'Bookings must be between 08:00 and 20:00, at least 30 minutes long, and have an end time after the start.' });
    }
    const bookings = readBookings();
    const conflict = bookings.find(b => b.roomId === roomId && b.date === date && startM < timeValue(b.end) && endM > timeValue(b.start));
    if (conflict) return send(res, 409, { error: `This room is already booked from ${conflict.start} to ${conflict.end}. Choose another time or room.` });
    const booking = { id: crypto.randomUUID(), roomId, roomName: room.name, title: title.trim().slice(0, 90), host: host.trim().slice(0, 60), date, start, end, attendees: count, createdAt: new Date().toISOString() };
    bookings.push(booking); saveBookings(bookings);
    return send(res, 201, booking);
  }
  const deleteMatch = url.pathname.match(/^\/api\/bookings\/([\w-]+)$/);
  if (req.method === 'DELETE' && deleteMatch) {
    const bookings = readBookings();
    const next = bookings.filter(b => b.id !== deleteMatch[1]);
    if (next.length === bookings.length) return send(res, 404, { error: 'Booking not found.' });
    saveBookings(next); return send(res, 200, { success: true });
  }
  if (req.method === 'GET') {
    const requested = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
    const file = path.resolve(PUBLIC, requested);
    if (!file.startsWith(PUBLIC + path.sep) && file !== path.join(PUBLIC, 'index.html')) return send(res, 403, 'Forbidden', 'text/plain');
    fs.readFile(file, (err, content) => {
      if (err) return send(res, 404, 'Not found', 'text/plain; charset=utf-8');
      const ext = path.extname(file);
      const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml' };
      send(res, 200, content, types[ext] || 'application/octet-stream');
    });
    return;
  }
  send(res, 404, { error: 'Route not found.' });
});

server.listen(PORT, () => console.log(`RoomRoster is running at http://localhost:${PORT}`));
