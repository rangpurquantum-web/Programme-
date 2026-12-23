const { app } = require('electron');
const https = require('https');
const http = require('http');
const net = require('net');
const fs = require('fs');
const path = require('path');
const selfsigned = require('selfsigned');

module.exports = (webPort, ip) => {
  const file = path.join(app.getPath('userData'), 'cert-' + ip + '.json');
  let c;
  try { c = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {
    c = selfsigned.generate([{ name: 'commonName', value: ip }], {
      days: 825, keySize: 2048, algorithm: 'sha256',
      extensions: [{ name: 'subjectAltName', altNames: [{ type: 7, ip }, { type: 2, value: 'localhost' }] }],
    });
    fs.writeFileSync(file, JSON.stringify({ private: c.private, cert: c.cert }));
  }
  const target = (url) => (url.startsWith('/rtc') ? 7880 : webPort);
  const head = (req) => ({ ...req.headers, 'x-forwarded-proto': 'https' });

  const server = https.createServer({ key: c.private, cert: c.cert }, (req, res) => {
    const up = http.request({ host: '127.0.0.1', port: target(req.url), path: req.url, method: req.method, headers: head(req) }, (r) => {
      res.writeHead(r.statusCode, r.headers);
      r.pipe(res);
    });
    up.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end(); });
    req.pipe(up);
  });
  server.on('upgrade', (req, sock, first) => {
    const up = net.connect(target(req.url), '127.0.0.1', () => {
      const lines = Object.entries(head(req)).map(([k, v]) => k + ': ' + v).join('\r\n');
      up.write(req.method + ' ' + req.url + ' HTTP/1.1\r\n' + lines + '\r\n\r\n');
      up.write(first);
      sock.pipe(up).pipe(sock);
    });
    up.on('error', () => sock.destroy());
    sock.on('error', () => up.destroy());
  });
  server.on('error', () => {});
  server.listen(3443, '0.0.0.0');
};
