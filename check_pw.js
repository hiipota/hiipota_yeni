const bcrypt = require('bcryptjs');

async function check() {
  const hash = '$2b$10$RDtM0JMBVrXytcrRhSzJVumTXmmR3kMhj9NVgm2DqE0iC31rjBT1W';
  const isMatch = await bcrypt.compare('Demo123!', hash);
  console.log('Password match:', isMatch);
}

check();
