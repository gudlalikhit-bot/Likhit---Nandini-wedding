const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const clients = new Set();

const LIVE_RELOAD_SNIPPET = `
<script>
  (() => {
    const es = new EventSource('/__livereload');
    let disconnected = false;
    es.addEventListener('reload', () => window.location.reload());
    es.onerror = () => {
      disconnected = true;
    };
    es.onopen = () => {
      if (disconnected) {
        window.location.reload();
      }
    };
  })();
</script>
</body>`;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/__livereload') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });
    res.write(': connected\n\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }

  const safePath = urlPath === '/' ? '/index.html' : urlPath;
  const filePath = path.join(ROOT, path.normalize(safePath));

  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Forbidden');
    return;
  }

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(err.code === 'ENOENT' ? 404 : 500, { 'Content-Type': 'text/plain' });
      res.end(err.code === 'ENOENT' ? 'Not Found' : 'Server Error');
      return;
    } 

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });

    if (ext === '.html') {
      const html = content.toString('utf8').replace('</body>', LIVE_RELOAD_SNIPPET);
      res.end(html);
      return;
    }

    res.end(content);
  });
});

let reloadTimer = null;
fs.watch(ROOT, { recursive: true }, (eventType, filename) => {
  if (!filename || !/\.(html|css|js|json|svg|png|jpe?g)$/i.test(filename) || filename === 'server.js') {
    return;
  }
  clearTimeout(reloadTimer);
  reloadTimer = setTimeout(() => {
    for (const client of clients) {
      client.write('event: reload\ndata: now\n\n');
    }
  }, 120);
});

server.listen(PORT, () => {
  console.log(`Wedding Invitation running with live reload at http://localhost:${PORT}`);
});
