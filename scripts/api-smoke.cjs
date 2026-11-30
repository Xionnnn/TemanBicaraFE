const assert = require('node:assert/strict');
const { ApiError, authApi } = require('../src/auth/api.ts');

async function main() {
  const configured = process.argv[2] ?? process.env.EXPO_PUBLIC_API_URL;
  assert.ok(configured, 'Pass the API origin: node scripts/api-smoke.cjs http://127.0.0.1:5210');
  process.env.EXPO_PUBLIC_API_URL = configured.trim().replace(/\/+$/, '');
  const response = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/openapi/v1.json`, { signal: AbortSignal.timeout(15000) });
  assert.equal(response.status, 200, 'Start the API in Development so its OpenAPI document is available.');
  const document = await response.json();
  const endpoints = [['register', 'post'], ['verify-email', 'post'], ['resend-verification', 'post'],
    ['login', 'post'], ['me', 'get'], ['logout', 'post'], ['forgot-password', 'post'],
    ['verify-password-reset', 'post'], ['reset-password', 'post']];
  for (const [path, method] of endpoints) {
    assert.ok(document.paths?.[`/auth/${path}`]?.[method], `Missing ${method.toUpperCase()} /auth/${path}`);
  }
  console.log('PASS: all nine auth routes match the running API OpenAPI document.');
  await assert.rejects(authApi.login('', ''), error => error instanceof ApiError && error.status === 400 &&
    error.code === 'invalid_input' && Object.keys(error.errors).length > 0);
  console.log('PASS: invalid login input returns backend validation details.');
  const invalidCredential = 'integration-probe-invalid';
  await assert.rejects(authApi.me(invalidCredential), error => error instanceof ApiError && error.status === 401);
  await assert.rejects(authApi.revoke(invalidCredential), error => error instanceof ApiError && error.status === 401);
  console.log('PASS: me and logout reject an invalid bearer credential.');
  console.log('No accounts, verification emails, recovery requests, or authenticated logout were created.');
}

main().catch(error => {
  console.error(error instanceof ApiError ? `${error.status} ${error.code}: ${error.message}` : error.message);
  process.exitCode = 1;
});
