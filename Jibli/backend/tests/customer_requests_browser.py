"""Browser -> actual request API -> simulated DB -> admin. No real messages."""
import base64
import json
import os
import time
import sys
from pathlib import Path
from unittest.mock import patch
from urllib.parse import urlparse
from uuid import uuid4

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from dotenv import dotenv_values
from fastapi import FastAPI
from fastapi.testclient import TestClient
from playwright.sync_api import sync_playwright, expect

from app.auth import get_current_user, require_admin
from app.customer_requests import router
from test_payments import Database

ROOT = Path(__file__).resolve().parents[2]
BASE = os.getenv('PLATFORM_BASE_URL', 'http://127.0.0.1:5173')
project = urlparse(os.getenv('VITE_SUPABASE_URL') or dotenv_values(ROOT / '.env.local')['VITE_SUPABASE_URL']).hostname.split('.')[0]
user = {'id': str(uuid4()), 'email': 'request@example.invalid', 'aud': 'authenticated', 'role': 'authenticated'}
encode = lambda value: base64.urlsafe_b64encode(json.dumps(value).encode()).decode().rstrip('=')
token = f"{encode({'alg':'HS256'})}.{encode({'sub':user['id'],'exp':int(time.time())+3600,'aud':'authenticated'})}.test"
session = {'access_token': token, 'refresh_token': 'test-only', 'token_type': 'bearer', 'expires_at': int(time.time())+3600, 'expires_in': 3600, 'user': user}
app = FastAPI()
app.include_router(router)
app.dependency_overrides[get_current_user] = lambda: user
app.dependency_overrides[require_admin] = lambda: user
client = TestClient(app)
db = Database()
state = {'interrupt': True, 'posts': 0}
basket = [{'gameId':'valorant-vp','gameName':'Valorant','tierLabel':'475 VP','region':'Europe','quantity':2,'priceMillimes':22000}]

def handle(route):
    req = route.request
    path = urlparse(req.url).path
    if path == '/auth/v1/user': value = user
    elif '/rest/v1/profiles' in path: value = {'full_name': 'Request Customer'}
    elif path == '/api/me/profile': value = {'id': user['id'], 'role':'admin','full_name':'Request Customer','phone':'92123456'}
    elif path in ('/api/admin/orders','/api/orders'): value = {'orders': []}
    elif path in ('/api/admin/payments','/api/payments'): value = {'payments': []}
    elif path.startswith('/api/requests') or path.startswith('/api/admin/requests'):
        result = client.request(req.method, path.removeprefix('/api'), json=req.post_data_json if req.method in ('POST','PATCH') else None)
        if req.method == 'POST' and path == '/api/requests':
            state['posts'] += 1
            if state['interrupt']:
                state['interrupt'] = False
                route.abort('connectionreset')
                return
        route.fulfill(status=result.status_code, json=result.json())
        return
    else: value = {}
    route.fulfill(json=value)

with patch('app.customer_requests.get_supabase_admin', return_value=db), sync_playwright() as p:
    browser = p.chromium.launch(channel=None if os.getenv('CI') else 'msedge', headless=True)
    context = browser.new_context(viewport={'width':390,'height':844})
    context.add_init_script('localStorage.setItem('+json.dumps('sb-'+project+'-auth-token')+','+json.dumps(json.dumps(session))+');')
    for pattern in ['**/api/**','**/auth/v1/**','**/rest/v1/**']: context.route(pattern, handle)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(BASE+'/gaming')
    page.evaluate('(basket) => localStorage.setItem("jibli-gaming-basket",JSON.stringify(basket))',basket)
    page.reload()
    expect(page.locator('.gamingBasketList')).to_contain_text('Valorant')
    page.locator('.gamingBasket').get_by_role('button',name='Send selection on WhatsApp').click()
    dialog = page.get_by_role('dialog')
    expect(dialog).to_be_visible()
    expect(dialog.get_by_role('link',name='Open WhatsApp')).to_have_count(0)
    dialog.get_by_role('button',name='Save request',exact=True).click()
    expect(dialog.get_by_role('alert')).to_contain_text('Check your orders')
    assert len(db.rows['customer_requests']) == 1 and state['posts'] == 1
    expect(dialog.get_by_role('link',name='Open WhatsApp')).to_have_count(0)
    dialog.get_by_role('button',name='Save request',exact=True).click()
    link = dialog.get_by_role('link',name='Open WhatsApp')
    expect(link).to_be_visible()
    assert db.rows['customer_requests'][0]['id'] in __import__('urllib.parse',fromlist=['unquote']).unquote(link.get_attribute('href'))
    assert len(db.rows['customer_requests']) == 1 and state['posts'] == 2
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.goto(BASE+'/admin')
    desk = page.locator('#admin-requests')
    expect(desk).to_contain_text('Gaming selection')
    expect(desk).to_contain_text('2 x Valorant')
    desk.get_by_label('Internal note').fill('Confirm region with customer')
    desk.get_by_role('button',name='contacted',exact=True).click()
    expect(desk.locator('article')).to_have_attribute('data-status','contacted')
    assert db.rows['customer_requests'][0]['admin_note'] == 'Confirm region with customer'
    page.goto(BASE+'/tracking')
    expect(page.locator('#website-requests')).to_contain_text('Gaming selection')
    expect(page.locator('#website-requests')).not_to_contain_text('Confirm region with customer')
    page.goto(BASE+'/admin')
    desk = page.locator('#admin-requests')
    desk.get_by_text('Record a message received directly on WhatsApp', exact=True).click()
    desk.get_by_label('Customer name', exact=True).fill('Direct WhatsApp Customer')
    desk.get_by_label('Customer WhatsApp', exact=True).fill('92123456')
    desk.get_by_label('Request details', exact=True).fill('Customer asked for a Steam package directly in WhatsApp.')
    desk.get_by_role('button',name='Save WhatsApp request',exact=True).click()
    expect(desk).to_contain_text('Direct WhatsApp Customer')
    assert len(db.rows['customer_requests']) == 2
    assert db.rows['customer_requests'][1]['source'] == 'manual_whatsapp'
    assert not errors, errors
    context.close()
    for locale in ['fr', 'ar']:
        localized = browser.new_context(viewport={'width':320,'height':844})
        localized.add_init_script('localStorage.setItem('+json.dumps('sb-'+project+'-auth-token')+','+json.dumps(json.dumps(session))+');')
        for pattern in ['**/api/**','**/auth/v1/**','**/rest/v1/**']: localized.route(pattern, handle)
        page = localized.new_page()
        page.goto(BASE+'/'+locale+'/gaming')
        page.evaluate('(basket) => localStorage.setItem("jibli-gaming-basket",JSON.stringify(basket))',basket)
        page.reload()
        page.locator('.gamingBasket button.primaryBtn').click()
        dialog = page.get_by_role('dialog')
        expect(dialog).to_be_visible()
        assert page.locator('html').get_attribute('dir') == ('rtl' if locale == 'ar' else 'ltr')
        assert dialog.evaluate('(element) => element.scrollWidth <= element.clientWidth')
        dialog.locator('button[type=submit]').click()
        expect(dialog.locator('a[href^="https://wa.me/"]')).to_be_visible()
        localized.close()
    guest = browser.new_context()
    guest.route('**/api/**',handle)
    page = guest.new_page()
    page.goto(BASE+'/gaming')
    page.evaluate('(basket) => localStorage.setItem("jibli-gaming-basket",JSON.stringify(basket))',basket)
    page.reload()
    page.locator('.gamingBasket').get_by_role('button',name='Send selection on WhatsApp').click()
    page.wait_for_url('**/login?next=*')
    assert 'Valorant' in page.evaluate('localStorage.getItem("jibli-gaming-basket")')
    browser.close()
print('Passed gaming save-before-WhatsApp, lost-response deduplication, admin receipt/review, manual capture, private notes, customer tracking, guest sign-in, basket preservation and French/Arabic mobile dialogs.')
