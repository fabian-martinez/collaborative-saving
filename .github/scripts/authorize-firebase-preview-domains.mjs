/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 *
 * Ensures Firebase Hosting PR preview hostnames are present in Firebase Auth's
 * authorizedDomains list via Identity Toolkit Admin API v2.
 */

import { createSign } from 'node:crypto';

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

async function getAccessToken(serviceAccount) {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', typ: 'JWT' };
  const payload = {
    iss: serviceAccount.client_email,
    sub: serviceAccount.client_email,
    aud: serviceAccount.token_uri || 'https://oauth2.googleapis.com/token',
    scope: 'https://www.googleapis.com/auth/cloud-platform',
    iat: now,
    exp: now + 3600,
  };

  const unsignedJwt = `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(
    JSON.stringify(payload),
  )}`;

  const signer = createSign('RSA-SHA256');
  signer.update(unsignedJwt);
  signer.end();
  const signature = signer
    .sign(serviceAccount.private_key, 'base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  const assertion = `${unsignedJwt}.${signature}`;

  const tokenRes = await fetch(
    serviceAccount.token_uri || 'https://oauth2.googleapis.com/token',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion,
      }),
    },
  );

  if (!tokenRes.ok) {
    throw new Error(
      `Failed to obtain Google OAuth access token (HTTP ${tokenRes.status})`,
    );
  }

  const tokenData = await tokenRes.json();
  return tokenData.access_token;
}

function extractHostnames(rawUrls) {
  const hostnames = new Set();
  for (const raw of rawUrls) {
    if (!raw) continue;
    for (const part of String(raw).split(/[\s,]+/)) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      try {
        const parsed = new URL(
          trimmed.startsWith('http') ? trimmed : `https://${trimmed}`,
        );
        if (parsed.hostname) {
          hostnames.add(parsed.hostname.toLowerCase());
        }
      } catch {
        // Ignore malformed URL entries
      }
    }
  }
  return Array.from(hostnames);
}

async function main() {
  const rawServiceAccount = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!rawServiceAccount) {
    console.log(
      '::warning::FIREBASE_SERVICE_ACCOUNT is not set; skipping Firebase Auth preview domain authorization.',
    );
    return;
  }

  const serviceAccount = JSON.parse(rawServiceAccount);
  const projectId =
    process.env.FIREBASE_PROJECT_ID ||
    serviceAccount.project_id ||
    'collaborative-saving';

  const previewHostnames = extractHostnames([
    process.env.WEB_PREVIEW_URL,
    process.env.MOBILE_PREVIEW_URL,
  ]);

  if (previewHostnames.length === 0) {
    console.log('No preview URLs provided; skipping domain authorization.');
    return;
  }

  const accessToken = await getAccessToken(serviceAccount);
  const configUrl = `https://identitytoolkit.googleapis.com/admin/v2/projects/${encodeURIComponent(
    projectId,
  )}/config`;

  const getRes = await fetch(configUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (getRes.status === 403) {
    console.log(
      '::warning::Service account lacks permission to read/update Firebase Auth authorizedDomains. Grant the "Firebase Authentication Admin" (roles/firebaseauth.admin) IAM role to the FIREBASE_SERVICE_ACCOUNT service account.',
    );
    return;
  }

  if (!getRes.ok) {
    throw new Error(
      `Failed to fetch Identity Toolkit config (HTTP ${getRes.status})`,
    );
  }

  const config = await getRes.json();
  const currentDomains = Array.isArray(config.authorizedDomains)
    ? config.authorizedDomains
    : [];
  const currentSet = new Set(currentDomains.map((d) => String(d).toLowerCase()));

  const domainsToAdd = previewHostnames.filter((host) => !currentSet.has(host));
  if (domainsToAdd.length === 0) {
    console.log(
      `All preview domains are already authorized in Firebase Auth: ${previewHostnames.join(', ')}`,
    );
    return;
  }

  const updatedDomains = [...currentDomains, ...domainsToAdd];
  const patchRes = await fetch(`${configUrl}?updateMask=authorizedDomains`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ authorizedDomains: updatedDomains }),
  });

  if (patchRes.status === 403) {
    console.log(
      '::warning::Service account lacks firebaseauth.configs.update permission. Grant "Firebase Authentication Admin" (roles/firebaseauth.admin) to auto-authorize PR preview domains.',
    );
    return;
  }

  if (!patchRes.ok) {
    throw new Error(
      `Failed to update Firebase Auth authorizedDomains (HTTP ${patchRes.status})`,
    );
  }

  console.log(
    `Successfully added Firebase Auth authorized preview domain(s): ${domainsToAdd.join(', ')}`,
  );
}

main().catch((err) => {
  console.log(
    `::warning::Could not auto-authorize Firebase preview domains: ${err instanceof Error ? err.message : String(err)}`,
  );
});
