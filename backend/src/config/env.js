const dns = require('node:dns');
const path = require('node:path');

require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const dnsServers = process.env.DNS_SERVERS?.split(',')
  .map((server) => server.trim())
  .filter(Boolean);

if (dnsServers?.length) {
  dns.setServers(dnsServers);
}

module.exports = {
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongodbUri: process.env.MONGODB_URI,
  clientOrigin: process.env.CLIENT_ORIGIN,
  sessionSecret: process.env.SESSION_SECRET,
};
