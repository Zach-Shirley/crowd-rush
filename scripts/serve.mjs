import http from 'http'; import fs from 'fs'; import path from 'path';
const root = path.resolve(process.argv[2] || '.'), port = +(process.argv[3] || 5841), base = process.argv[4] || '/';
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml', '.json':'application/json', '.png':'image/png' };
http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (!u.startsWith(base)) { r.writeHead(404); return r.end(); }
  u = u.slice(base.length - 1); if (u.endsWith('/')) u += 'index.html'; const f = path.join(root, u);
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream', 'cache-control':'no-store' }); r.end(d); } }); }).listen(port, '127.0.0.1');
console.log('serving', root, 'on', port, base);
