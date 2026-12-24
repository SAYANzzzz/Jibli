"""Admin workflow regressions with synthetic accounts and intercepted API data."""
import base64
import json
import os
import time
from pathlib import Path
from urllib.parse import urlparse, parse_qs
from uuid import uuid4

from dotenv import dotenv_values
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[2]
BASE = os.getenv('PLATFORM_BASE_URL', 'http://127.0.0.1:5173')
project = urlparse(os.getenv('VITE_SUPABASE_URL') or dotenv_values(ROOT / '.env.local')['VITE_SUPABASE_URL']).hostname.split('.')[0]
user = {'id': str(uuid4()), 'email': 'admin@example.invalid', 'aud': 'authenticated', 'role': 'authenticated'}
encode = lambda value: base64.urlsafe_b64encode(json.dumps(value).encode()).decode().rstrip('=')
token = f"{encode({'alg': 'HS256'})}.{encode({'sub': user['id'], 'exp': int(time.time()) + 3600, 'aud': 'authenticated'})}.test"
session = {'access_token': token, 'refresh_token': 'test-only', 'token_type': 'bearer', 'expires_at': int(time.time()) + 3600, 'expires_in': 3600, 'user': user}
orders = [{'id': str(uuid4()), 'status': 'delivered' if i == 12 else 'ordered', 'final_price': 50, 'deposit_amount': 10, 'tracking_number': '', 'created_at': f'2026-10-{i+1:02d}T12:00:00Z', 'items': [], 'events': [], 'profiles': {'full_name': f'Customer {i:02d}', 'email': 'customer@example.invalid', 'phone': '92123456', 'city': 'Tunis'}} for i in range(13)]
payments = [{'id': str(uuid4()), 'title': f'Digital order {i}', 'kind': 'invitation' if i == 0 else 'gift_card', 'amount': 15, 'phone': '92123456', 'details': '', 'authorization': f'00000{i}', 'status': status, 'delivery': 'Saved delivery code' if status == 'processing' else '', 'review_note': '', 'created_at': '2026-10-10T12:00:00Z'} for i, status in enumerate(['pending_verification', 'processing', 'delivered'])]
requests = {'orders': 0, 'payments': 0}
submission = {'count': 0, 'interrupt': False, 'items': []}
enquiries = [{'id': str(uuid4()), 'kind': 'gaming', 'source': 'website', 'customer_name': 'Gaming customer', 'phone': '+21692123456', 'title': 'Gaming enquiry', 'details': 'Valorant package', 'status': 'new_request', 'created_at': '2026-10-20T12:00:00Z'}]
failures = {'orders': False, 'requests': False}

def handle(route):
    path = urlparse(route.request.url).path
    if path == '/auth/v1/user': value = user
    elif '/rest/v1/profiles' in path: value = {'full_name': 'Test Admin', 'avatar_url': None}
    elif path == '/api/me/profile': value = {'id': user['id'], 'role': 'admin'}
    elif path == '/api/admin/orders':
        requests['orders'] += 1
        if failures['orders']:
            route.fulfill(status=503, json={'detail': 'Orders temporarily unavailable'})
            return
        value = {'orders': orders}
    elif path == '/api/admin/payments':
        requests['payments'] += 1
        value = {'payments': payments}
    elif path in ('/api/requests', '/api/admin/requests'):
        if failures['requests']:
            route.fulfill(status=503, json={'detail': 'Apply supabase/customer_requests.sql'})
            return
        value = {'requests': enquiries}
    elif path == '/api/quick-order/preview':
        value = {'supported': True, 'shop': 'aliexpress', 'name': 'Regression product', 'price': '10 USD'}
    elif path == '/api/quick-order/price':
        body = route.request.post_data_json
        value = {'shop': 'aliexpress', 'usd_price': body['amount'], 'quantity': body['quantity'],
                 'unit_price_tnd': 37, 'total_price_tnd': 42}
    elif path == '/api/cart/items':
        submission['items'] = route.request.post_data_json['items']
        value = {'items': submission['items']}
    elif path == '/api/orders/submit':
        submission['count'] += 1
        order = {**orders[0], 'id': str(uuid4()), 'status': 'new_request',
                 'items': submission['items'], 'final_price': None,
                 'profiles': {**orders[0]['profiles'], 'full_name': 'Checkout customer'}}
        orders.append(order)
        if submission['interrupt']:
            route.abort('connectionreset')
            return
        value = {'order': order}
    elif path == '/api/orders': value = {'orders': orders}
    elif path == '/api/payments': value = {'payments': []}
    else:
        route.fulfill(status=404, content_type='application/json', body='{}')
        return
    route.fulfill(status=200, content_type='application/json', body=json.dumps(value))

with sync_playwright() as p:
    browser = p.chromium.launch(channel=None if os.getenv('CI') else 'msedge', headless=True)
    for width in [320, 390, 1440]:
        context = browser.new_context(viewport={'width': width, 'height': 900})
        context.add_init_script('localStorage.setItem(' + json.dumps('sb-' + project + '-auth-token') + ',' + json.dumps(json.dumps(session)) + '); localStorage.setItem("jibli_lang","en");')
        for pattern in ['**/api/**', '**/auth/v1/**', '**/rest/v1/**']: context.route(pattern, handle)
        page = context.new_page()
        if width == 320: page.clock.install()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(BASE + '/admin')
        expect(page.get_by_role('heading', level=1)).to_have_text('Admin dashboard')
        inbox = page.locator('#admin-inbox')
        expect(inbox).to_contain_text('17 matching records')
        assert inbox.evaluate('(element) => element.getBoundingClientRect().top') < page.locator('#d17-review').evaluate('(element) => element.getBoundingClientRect().top')
        inbox.get_by_label('Find any order or request').fill('#' + orders[-1]['id'][:8].upper())
        expect(inbox.locator('article')).to_have_count(1)
        expect(inbox).to_contain_text('Customer 12')
        inbox.get_by_role('button',name='Clear inbox filters').click()
        inbox.get_by_label('Order category').select_option('Enquiry')
        expect(inbox).to_contain_text('Gaming customer')
        inbox.get_by_role('button',name='Clear inbox filters').click()
        managed = page.locator('#admin-managed')
        expect(managed.locator('.managedOrderRow')).to_have_count(10)
        managed.get_by_role('button', name='Show more orders').click()
        expect(managed.locator('.managedOrderRow')).to_have_count(13)
        managed.get_by_label('Order status', exact=True).select_option('delivered')
        expect(managed.locator('.managedOrderRow')).to_have_count(1)
        managed.get_by_label('Order status', exact=True).select_option('')
        managed.get_by_label('Sort by').select_option('oldest')
        expect(managed.locator('.managedOrderRow').first).to_contain_text('Customer 00')
        page.get_by_label('Find a product order').fill('Customer 11')
        expect(managed.locator('.managedOrderRow')).to_have_count(1)
        page.get_by_label('Find a product order').fill('')
        desk = page.locator('#d17-review')
        desk.get_by_role('button', name='To verify').click()
        expect(desk.locator('.d17Panel')).to_have_count(1)
        desk.get_by_role('button', name='Clear filters').click()
        desk.get_by_label('Order type', exact=True).select_option('gift_card')
        expect(desk.locator('.d17Panel')).to_have_count(2)
        expect(desk.locator('.d17Panel[data-status=processing] textarea').last).to_have_value('Saved delivery code')
        desk.get_by_label('Search orders', exact=True).fill('no-match')
        expect(desk.get_by_text('No payments match your filters.')).to_be_visible()
        desk.get_by_role('button', name='Clear filters').click()
        before = requests.copy()
        if page.get_by_role('button', name='Open menu').is_visible():
            page.get_by_role('button', name='Open menu').click()
        page.get_by_role('button', name='Refresh dashboard', exact=True).click()
        expect(desk.locator('.d17Panel')).to_have_count(3)
        page.wait_for_function('document.querySelector(".navbar button.outlineBtn")?.disabled === false')
        assert requests['orders'] > before['orders'] and requests['payments'] > before['payments']
        # A new customer request must arrive without reloading the admin page.
        incoming = {**orders[0], 'id': str(uuid4()), 'status': 'new_request',
                    'profiles': {**orders[0]['profiles'], 'full_name': 'Incoming customer'}}
        quoted = {**incoming, 'id': str(uuid4()), 'status': 'price_confirmed',
                  'profiles': {**incoming['profiles'], 'full_name': 'Quoted customer'}}
        orders.extend([incoming, quoted])
        before = requests.copy()
        page.evaluate('window.dispatchEvent(new Event("focus"))')
        expect(page.locator('#admin-new')).to_contain_text('Incoming customer')
        inbox.get_by_label('Find any order or request').fill(incoming['id'][:8])
        expect(inbox).to_contain_text('Incoming customer')
        inbox.get_by_role('button',name='Clear inbox filters').click()
        expect(page.locator('#admin-waiting')).to_contain_text('Quoted customer')
        assert requests['orders'] > before['orders'] and requests['payments'] > before['payments']
        orders.remove(incoming)
        orders.remove(quoted)
        if width == 320:
            before = requests.copy()
            page.clock.fast_forward(30_000)
            expect(page.locator('#admin-new')).not_to_contain_text('Incoming customer')
            assert requests['orders'] > before['orders'] and requests['payments'] > before['payments']
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), width
        assert not errors, errors
        page.evaluate('scrollTo(0,0)')
        page.screenshot(path=str(ROOT.parent / f'artifacts/verification/admin-dashboard-{width}.png'))
        context.close()
    # One unavailable section must not hide orders loaded by other sections.
    context = browser.new_context(viewport={'width':390,'height':844})
    context.add_init_script('localStorage.setItem(' + json.dumps('sb-' + project + '-auth-token') + ',' + json.dumps(json.dumps(session)) + '); localStorage.setItem("jibli_lang","en");')
    for pattern in ['**/api/**', '**/auth/v1/**', '**/rest/v1/**']: context.route(pattern, handle)
    page = context.new_page()
    failures['requests'] = True
    page.goto(BASE+'/admin')
    inbox = page.locator('#admin-inbox')
    expect(inbox).to_contain_text('Apply supabase/customer_requests.sql')
    expect(inbox).to_contain_text('16 matching records')
    expect(inbox).not_to_contain_text('No saved orders or requests yet.')
    failures['orders'] = True
    page.reload()
    expect(page.locator('#admin-new')).to_contain_text('Orders temporarily unavailable')
    expect(page.locator('#admin-new')).not_to_contain_text('No new requests')
    failures['orders'] = False
    failures['requests'] = False
    page.evaluate('window.dispatchEvent(new Event("focus"))')
    expect(inbox).to_contain_text('17 matching records')
    expect(inbox.locator('[role=alert]')).to_have_count(0)
    context.close()
    # Customer submission must persist before redirect, retain the locale, and
    # appear in the admin queue. A lost response must not replay the write.
    for interrupted in [False, True]:
        submission['interrupt'] = interrupted
        context = browser.new_context(viewport={'width': 390, 'height': 900})
        draft = {'shop': 'aliexpress', 'link': 'https://www.aliexpress.com/item/100500123456.html',
                 'amount': '10', 'shippingAmount': '0', 'quantity': 1,
                 'size': '', 'color': '', 'model': '', 'extraOptions': []}
        context.add_init_script('localStorage.setItem(' + json.dumps('sb-' + project + '-auth-token') + ',' + json.dumps(json.dumps(session)) + ');')
        for pattern in ['**/api/**', '**/auth/v1/**', '**/rest/v1/**']: context.route(pattern, handle)
        page = context.new_page()
        page.goto(BASE + '/fr/request')
        page.evaluate('(draft) => { localStorage.setItem("jibli_draft_item_ids", JSON.stringify(["regression"])); localStorage.setItem("jibli_item_draft_regression", JSON.stringify(draft)); }', draft)
        page.reload()
        submit = page.locator('button[type=submit].wideBtn')
        expect(submit).to_be_enabled()
        before = submission['count']
        submit.click()
        if interrupted:
            expect(page.locator('.noticeBox.warning')).to_contain_text('Check your orders before submitting again')
            assert '/fr/request' in page.url
            assert page.evaluate('localStorage.getItem("jibli_item_draft_regression") !== null')
            page.wait_for_timeout(500)
        else:
            page.wait_for_url('**/fr/tracking?order=*')
            assert page.evaluate('localStorage.getItem("jibli_item_draft_regression") === null')
            handoff = page.locator('#order-whatsapp-handoff')
            expect(handoff).to_be_visible()
            expect(handoff).to_contain_text('Appuyez sur Envoyer dans WhatsApp')
            order_id = parse_qs(urlparse(page.url).query)['order'][0]
            link = handoff.get_by_role('link',name='Ouvrir WhatsApp pour confirmer le prix')
            href = urlparse(link.get_attribute('href'))
            assert href.netloc == 'wa.me' and href.path == '/21692001397'
            message = parse_qs(href.query)['text'][0]
            assert order_id in message and draft['link'] in message
            assert len(context.pages) == 1
            context.route('https://wa.me/**',lambda route: route.fulfill(status=200,body='Test handoff intercepted. No message sent.'))
            with page.expect_popup() as opened:
                link.click()
            popup=opened.value
            popup.wait_for_url('https://wa.me/**')
            assert urlparse(popup.url).netloc=='wa.me'
            popup.close()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert submission['count'] == before + 1
        page.goto(BASE + '/admin')
        expect(page.locator('#admin-new')).to_contain_text('Checkout customer')
        context.close()
    browser.close()
print('Passed dashboard filters, pagination, focus/timed refresh, quote queues and responsive layout; customer submission reaches admin, preserves locale, and is not replayed after a lost response.')
