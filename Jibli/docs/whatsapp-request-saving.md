# Save website requests before WhatsApp

Gaming package enquiries, combined baskets and other gaming enquiries now require
a signed-in customer and a successful server save before an Open WhatsApp link is
shown. The saved request includes a reference, name, normalized Tunisian phone
number and editable request details. It is an enquiry, not a confirmed quote or
payment. Prices remain subject to Jibli's confirmation.

The gaming basket survives sign-in and reloads. The client retains a request UUID
before submission. Repeating an identical request after a lost response returns
the same record; another customer cannot retrieve it. A customer can explicitly
start another request after a successful save.

Admins have a Website & WhatsApp requests section with search, status updates,
private notes and a reply link. Customers see their own requests in Tracking.
Existing AliExpress and D17 order/payment flows remain separate.

Direct WhatsApp messages, replies and historical chats do not synchronize through
website links. An admin can record them with the manual WhatsApp request form.
Automatic synchronization requires official Meta API credentials and webhooks.

## Release order

1. In the Jibli Supabase project (`pgjigmdistwnhrwytycr`), apply
   `supabase/customer_requests.sql`. It creates one table and indexes, enables RLS
   and revokes browser access. It does not update existing orders or payments.
2. Deploy the FastAPI backend, including `app/customer_requests.py` and its router
   registration in `app/main.py`. Run `python scripts/check_schema.py`; this checks
   table access without fetching customer records.
3. Deploy the frontend from `Jibli` to the existing Jibli Vercel project. Confirm
   the production `VITE_API_URL` points to the deployed backend. The local link
   identifies project `prj_lGyYqXN6JLoYMNMiK2Bkn9rDVolE`, team
   `team_9rqkQAQAipVWxgE06Y9T3eGe`; verify these against the owner's account.
4. Verify an authorized staging customer can save a request, see its reference,
   and find it in admin and Tracking. Verify another customer cannot read it, and
   internal notes remain private. Do not confirm a payment merely to test this.

If the table or backend is unavailable, the save fails visibly and no WhatsApp
handoff link is shown. The basket remains available to retry. Deploy the frontend
only after the database and backend are ready.

## Automated verification

From `backend`:

```text
python -m unittest discover -s tests -p "test_*.py" -v
python tests/customer_requests_browser.py
python tests/admin_dashboard_browser.py
python tests/payment_browser_smoke.py
```

Browser tests require the Vite development server on port 5173 and Playwright.
They use synthetic authentication and API/database fixtures. They send no real
WhatsApp messages and do not write to the production database.

From `Jibli`, run `npm run lint`, `npm run build` and
`node scripts/test-search.mjs`.

## Live verification and WhatsApp handoff

Live checks on December 24, 2026 confirmed that the frontend points to Jibli's
Render backend and that the backend includes the request routes. A temporary
customer could submit an AliExpress order and see it in Tracking; the test account
and order were removed afterward. Gaming request saving initially returned 503
because `public.customer_requests` was missing from the database schema cache.

The connected Supabase account cannot manage project `pgjigmdistwnhrwytycr`.
The owner subsequently ran `supabase/customer_requests.sql`. A live browser check
then saved a gaming enquiry with HTTP 200, exposed its WhatsApp handoff link,
returned the same record through the admin query and displayed it in customer
Tracking. The temporary test request and customer account were removed.

AliExpress submission saves an order before redirecting to Tracking. Pending
orders now have a prominent WhatsApp price-confirmation link at the top of
Tracking, including the saved order reference and product details. Long selections
use the saved reference rather than an oversized WhatsApp URL. The handoff is
available for existing pending orders as well as newly submitted ones.

WhatsApp links prepare a message; customers must press Send inside WhatsApp.
Neither opening a link nor saving a website order proves a message was sent or
delivered. The website has no WhatsApp delivery receipts. Orders remain visible
to the admin even if the customer leaves before sending a message.

The admin dashboard now starts with an All orders & requests inbox, combining
product orders, payment records and saved enquiries. Its source counts, search
and error notices show which records loaded, even if another source fails. The
source sections retain their own review actions. Admin API lists read every page
and fetch related items, profiles and events in batches to avoid silent result
limits. Browser regression checks cover incoming orders and partial outages;
`tests/test_admin_orders.py` covers more than 1,000 records and admin permissions.
