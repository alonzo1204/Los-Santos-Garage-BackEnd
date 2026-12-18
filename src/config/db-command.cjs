// Validate arguments before sequelize-cli can resolve --url or an alternate options file.
const path = require('node:path');
const { readdirSync } = require('node:fs');
const { checkCli } = require('./test-target.cjs');
const { files } = require('./test-schema.cjs');

const args = process.argv.slice(2);
const root = path.resolve(__dirname, '../..');
if (path.relative(process.cwd(), root) !== '') throw new Error('Run from the backend root');
if (checkCli(args, process.env)) {
  const actual = readdirSync(path.join(root, 'migrations')).sort();
  if (JSON.stringify(actual) !== JSON.stringify(files)) throw new Error('Unexpected migrations');
}
require('sequelize-cli/lib/sequelize');
