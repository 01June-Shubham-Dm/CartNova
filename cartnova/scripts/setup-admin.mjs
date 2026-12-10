import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const bcrypt = require('bcryptjs');

function prompt(rl, label) {
  return new Promise((resolve) => rl.question(label, (ans) => resolve(ans.trim())));
}

async function main() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  try {
    console.log('\n=== CartNova Owner-Only Admin Configuration Helper ===\n');
    const emailInput = await prompt(
      rl,
      'Owner email [press Enter for shubhammarketing20@gmail.com]: '
    );
    const ownerEmail = (emailInput || 'shubhammarketing20@gmail.com').toLowerCase();

    const password = await prompt(rl, 'Choose strong admin password (min 8 chars): ');
    if (password.length < 8) {
      console.error('\nError: Password must be at least 8 characters long.');
      process.exit(1);
    }

    const passwordHash = bcrypt.hashSync(password, 12);
    const passwordHashEnv = Buffer.from(passwordHash, 'utf8').toString('base64');
    const sessionSecret = crypto.randomBytes(32).toString('hex');

    console.log('\n--- Paste these 3 Environment Variables in Render Dashboard ---\n');
    console.log(`ADMIN_OWNER_EMAIL=${ownerEmail}`);
    console.log(`ADMIN_PASSWORD_HASH=${passwordHashEnv}`);
    console.log(`ADMIN_SESSION_SECRET=${sessionSecret}`);

    const saveLocal = await prompt(
      rl,
      '\nWrite these to cartnova/.env.local for instant localhost testing? (y/N): '
    );
    if (saveLocal.toLowerCase() === 'y' || saveLocal.toLowerCase() === 'yes') {
      const envPath = path.resolve(process.cwd(), '.env.local');
      const content = [
        `ADMIN_OWNER_EMAIL=${ownerEmail}`,
        `ADMIN_PASSWORD_HASH=${passwordHashEnv}`,
        `ADMIN_SESSION_SECRET=${sessionSecret}`,
        'NEXT_PUBLIC_SITE_URL=http://localhost:3000',
        '',
      ].join('\n');
      fs.writeFileSync(envPath, content, { encoding: 'utf8', mode: 0o600 });
      console.log(`\nSaved ${envPath} cleanly.`);
      console.log('Run "npm run build" then "npm start" and open http://localhost:3000/admin\n');
    }
  } finally {
    rl.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
