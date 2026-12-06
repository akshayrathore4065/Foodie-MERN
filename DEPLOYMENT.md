# Foodie — Production Deployment Guide

This guide explains how to deploy the **Foodie** MERN stack application cleanly to production.

## 1. Database (MongoDB Atlas)
1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register).
2. Create a database user and allow network access for your backend host.
3. Copy your connection string and include `/foodie` before `?retryWrites=true&w=majority`.

## 2. Backend Deployment (Render / Railway / Fly.io)
- **Root directory:** `foodie/server`
- **Build command:** `npm install`
- **Start command:** `npm start`
- **Environment variables:**
  - `NODE_ENV=production`
  - `PORT=5000` *(or let the platform inject `PORT`)*
  - `MONGO_URI=<your-mongodb-atlas-uri>`
  - `CLIENT_URL=https://<your-frontend-domain>` *(comma-separated if multiple, no trailing slash)*
  - `COOKIE_SAME_SITE=none` *(required for HTTP-only cookies when frontend & backend are on different domains over HTTPS)*
  - `JWT_SECRET=<long-random-64-char-secret>`
  - `GOOGLE_CLIENT_ID=<your-google-oauth-client-id>`
  - `EMAIL_USER=<your-gmail-address>`
  - `EMAIL_PASS=<your-16-char-gmail-app-password>`
  - `RESEND_API_KEY=<your-resend-api-key>` *(recommended for production — see note below)*
  - `EMAIL_FROM=<verified-sender@your-domain.com>` *(optional; falls back to `EMAIL_USER`)*

> **Email on Render:** Gmail SMTP (ports 465/587) is frequently blocked or times out on
> Render's free tier. The app prefers **Resend** (HTTPS API on port 443) when
> `RESEND_API_KEY` is set, and falls back to Gmail SMTP otherwise. Create a free key at
> https://resend.com. Without a verified sending domain, Resend only delivers to the
> email address that owns the Resend account — verify a domain (e.g. your frontend
> domain) in the Resend dashboard to send to all users.

## 3. Frontend Deployment (Vercel / Netlify)
- **Root directory:** `foodie/client`
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **SPA Rewrite Rule (Important):** Configure all routes to rewrite to `/index.html` so direct URLs and browser refreshes on `/restaurants`, `/blog`, `/login`, `/reset-password/:token`, etc. work without 404 errors:
  - **Vercel:** Add `vercel.json` with `{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }`.
  - **Netlify:** Add `_redirects` in `public/` with `/* /index.html 200`.
- **Environment variables:**
  - `VITE_GOOGLE_CLIENT_ID=<your-google-oauth-client-id>`
  - `VITE_API_URL=https://<your-backend-domain>/api`

## 4. Google Cloud Console Update
Add your deployed frontend URL (`https://<your-frontend-domain>`) under **APIs & Services → Credentials → OAuth 2.0 Client ID → Authorized JavaScript origins**.
