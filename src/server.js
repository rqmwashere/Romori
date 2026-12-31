import http from 'node:http';
import { route } from './routes.js';
import { newToken, cookie, parseCookies } from './security.js';

if (!process.env.APP_SECRET) {
  console.error('APP_SECRET missing');
  process.exit(1);
}

const server = http.createServer(async (req, res) => {
  try {
    await route(req, res);
  } catch (e) {
    console.error(e);
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Internal error');
  }
});

const port = Number(process.env.PORT || 8080);
server.listen(port, '0.0.0.0', () => console.log(`romori up on :${port}`));