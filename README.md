# ShopBot

ShopBot is a WhatsApp shop-management dashboard built with HTML, CSS and JavaScript, Supabase Auth, Postgres, private Storage and a Supabase Edge Function webhook.

## Included

- Email/password account creation and sign-in
- Separate shop workspace per authenticated owner
- Auto-reply keyword rules saved in Supabase
- Welcome message saved in Supabase
- Product catalogue with private image uploads
- Orders dashboard and status updates
- Message activity analytics from recorded events
- Row Level Security on every ShopBot public table
- Private product image bucket with shop-owner access policies
- WhatsApp Cloud API webhook endpoint with Meta signature verification
- Basic WhatsApp flows: welcome, keyword replies, Menu catalogue, Order -> item/name/address capture

## Public frontend

GitHub Pages URL (enable Pages for branch main / root if it is not already enabled):
https://warisaitoolsanddigitalsolutions-hash.github.io/ShopBot/

Supabase project:
https://yluuwhvoooieyakayzeu.supabase.co

## Required one-time configuration

1. In Supabase Authentication URL Configuration, set the Site URL to the GitHub Pages URL above and add that same URL to Redirect URLs.
2. In Supabase Edge Functions -> Secrets, set:
   - META_VERIFY_TOKEN (a private random verification phrase you create)
   - META_APP_SECRET (from your Meta app)
   - WHATSAPP_ACCESS_TOKEN (server-side token with WhatsApp messaging permission)
   - META_GRAPH_API_VERSION (optional; currently defaults to v27.0)
3. In the ShopBot dashboard, sign in and open WhatsApp Setup. Save the Meta Phone Number ID for the WhatsApp number you are connecting. The WABA ID and display number are optional metadata.
4. In the Meta developer app, set the webhook callback URL to:
   https://yluuwhvoooieyakayzeu.supabase.co/functions/v1/whatsapp-webhook
   Use the exact same META_VERIFY_TOKEN value and subscribe the app to the messages webhook field.
5. Complete Meta's business/number onboarding and test with a permitted test number before using a live shop number.

## Important security notes

- The Supabase publishable key in app.js is designed for public browser use. All data access is protected by RLS.
- Never put a Supabase secret/service-role key, Meta app secret, or WhatsApp access token in GitHub or browser code.
- Never send secret values in chat. Enter them only in Supabase Edge Function Secrets.
- Orders and customer contact details are visible only to the shop owner through RLS.
- Customers should initiate or opt in to messages. Follow Meta's WhatsApp policies; outside the customer-service window, use approved message templates.

## Current status and limits

The database schema and RLS policies have been applied and checked. The WhatsApp webhook function is deployed. The frontend now uses Supabase rather than browser-only localStorage.

**WhatsApp sending/receiving is not live until the Meta secrets, webhook subscription and a shop Phone Number ID are configured.** GitHub Pages deployment and the Auth redirect configuration must also be verified in the dashboards.
