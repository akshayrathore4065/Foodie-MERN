const { OAuth2Client } = require('google-auth-library');

const getClient = () => new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

async function verifyGoogleCredential(credential) {
  if (!process.env.GOOGLE_CLIENT_ID) {
    const err = new Error('Server missing GOOGLE_CLIENT_ID configuration');
    err.statusCode = 500;
    throw err;
  }
  const ticket = await getClient().verifyIdToken({
    idToken: credential,
    audience: process.env.GOOGLE_CLIENT_ID,
  });
  const payload = ticket.getPayload();
  if (!payload?.email || !payload?.sub) {
    const err = new Error('Invalid Google account payload');
    err.statusCode = 401;
    throw err;
  }
  if (payload.email_verified === false) {
    const err = new Error('Google email is not verified');
    err.statusCode = 401;
    throw err;
  }
  return {
    googleId: payload.sub,
    email: payload.email.toLowerCase(),
    name: payload.name || payload.email.split('@')[0],
    picture: payload.picture || '',
  };
}

module.exports = { verifyGoogleCredential };
