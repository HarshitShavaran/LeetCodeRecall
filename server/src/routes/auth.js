import crypto from 'node:crypto';
import express from 'express';
import { User } from '../models/User.js';
import {
  clearAuthCookie,
  requireAuth,
  setAuthCookie,
  signAuthToken,
} from '../middleware/auth.js';

const router = express.Router();

function getClientUrl() {
  return process.env.CLIENT_URL || 'http://localhost:5173';
}

function getServerUrl() {
  return process.env.SERVER_URL || `http://localhost:${process.env.PORT || 5001}`;
}

function sanitizeUser(user) {
  return {
    id: user._id,
    email: user.email,
    leetcodeUsername: user.leetcodeUsername,
    dailyReviewCap: user.dailyReviewCap,
    autopilotEnabled: user.autopilotEnabled,
    lastSyncedAt: user.lastSyncedAt,
    digestTime: user.digestTime,
  };
}

function setOAuthStateCookie(res, state) {
  res.cookie('oauth_state', state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 10 * 60 * 1000,
    path: '/',
  });
}

function verifyOAuthState(req, res) {
  const expected = req.cookies?.oauth_state;
  const actual = req.query?.state;
  res.clearCookie('oauth_state', { path: '/' });
  return Boolean(expected && actual && expected === actual);
}

async function upsertGoogleUser({ email, googleId }) {
  const normalizedEmail = email.toLowerCase();
  let user = await User.findOne({
    $or: [{ googleId }, { email: normalizedEmail }],
  });

  if (!user) {
    user = await User.create({
      email: normalizedEmail,
      googleId,
    });
  } else if (!user.googleId) {
    user.googleId = googleId;
    await user.save();
  }

  return user;
}

router.get('/providers', (_req, res) => {
  res.json({
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
  });
});

router.get('/google', (_req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId || !process.env.GOOGLE_CLIENT_SECRET) {
    return res.redirect(`${getClientUrl()}/?auth_error=Google+OAuth+is+not+configured`);
  }

  const state = crypto.randomBytes(16).toString('hex');
  setOAuthStateCookie(res, state);

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${getServerUrl()}/api/auth/google/callback`,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  });

  return res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
});

router.get('/google/callback', async (req, res) => {
  try {
    if (!verifyOAuthState(req, res)) {
      return res.redirect(`${getClientUrl()}/?auth_error=Invalid+OAuth+state`);
    }

    const code = req.query?.code;
    if (!code) {
      return res.redirect(`${getClientUrl()}/?auth_error=Google+authorization+cancelled`);
    }

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: String(code),
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: `${getServerUrl()}/api/auth/google/callback`,
        grant_type: 'authorization_code',
      }),
    });
    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      return res.redirect(`${getClientUrl()}/?auth_error=Google+token+exchange+failed`);
    }

    const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const profile = await profileRes.json();
    if (!profile?.email || !profile?.id) {
      return res.redirect(`${getClientUrl()}/?auth_error=Unable+to+read+Google+email`);
    }

    const user = await upsertGoogleUser({
      email: profile.email,
      googleId: String(profile.id),
    });

    setAuthCookie(res, signAuthToken(user._id));
    return res.redirect(getClientUrl());
  } catch (err) {
    console.error('Google OAuth error:', err);
    return res.redirect(`${getClientUrl()}/?auth_error=Google+sign-in+failed`);
  }
});

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  return res.json({ ok: true });
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      clearAuthCookie(res);
      return res.status(401).json({ error: 'User not found' });
    }
    return res.json({ user: sanitizeUser(user) });
  } catch (err) {
    return next(err);
  }
});

export default router;
