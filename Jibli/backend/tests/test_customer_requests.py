import unittest
from unittest.mock import patch
from uuid import uuid4

from fastapi import FastAPI
from fastapi.testclient import TestClient
from postgrest.exceptions import APIError

from app.auth import get_current_user, get_current_profile, require_admin
from app.customer_requests import router
from test_payments import Database


class CustomerRequestTests(unittest.TestCase):
    def setUp(self):
        self.db = Database()
        self.user = {'id': str(uuid4())}
        self.app = FastAPI()
        self.app.include_router(router)
        self.app.dependency_overrides[get_current_user] = lambda: self.user
        self.app.dependency_overrides[require_admin] = lambda: self.user
        self.client = TestClient(self.app)
        self.patch = patch('app.customer_requests.get_supabase_admin', return_value=self.db)
        self.patch.start()
        self.addCleanup(self.patch.stop)
        self.payload = {'id': str(uuid4()), 'kind': 'gaming', 'phone': '92123456',
                        'title': 'Valorant', 'details': '2 x 475 VP, Europe', 'customer_name': 'Test Customer'}

    def create(self):
        return self.client.post('/requests', json=self.payload)

    def test_saves_before_whatsapp_and_retry_is_idempotent(self):
        first = self.create()
        self.assertEqual(first.status_code, 200)
        self.assertEqual(first.json()['request']['phone'], '+21692123456')
        self.assertNotIn('admin_note', first.json()['request'])
        self.assertEqual(self.create().status_code, 200)
        self.assertEqual(len(self.db.rows['customer_requests']), 1)
        self.payload['details'] = 'Changed selection'
        self.assertEqual(self.create().status_code, 409)

    def test_ownership_and_private_notes(self):
        self.create()
        row = self.db.rows['customer_requests'][0]
        row['admin_note'] = 'Internal note'
        self.user = {'id': str(uuid4())}
        self.assertEqual(self.client.get('/requests').json()['requests'], [])
        self.assertEqual(self.create().status_code, 409)
        self.user = {'id': row['user_id']}
        self.assertNotIn('admin_note', self.client.get('/requests').json()['requests'][0])

    def test_admin_review_manual_capture_and_permissions(self):
        request = self.create().json()['request']
        response = self.client.patch('/admin/requests/' + request['id'], json={'status': 'contacted', 'admin_note': 'Availability checked'})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['request']['status'], 'contacted')
        self.assertEqual(self.client.patch('/admin/requests/' + str(uuid4()), json={'status': 'paid'}).status_code, 422)
        manual = self.client.post('/admin/requests', json={**self.payload, 'id': str(uuid4()), 'kind': 'inquiry'})
        self.assertEqual(manual.status_code, 200)
        self.assertEqual(manual.json()['request']['source'], 'manual_whatsapp')
        self.assertIsNone(manual.json()['request']['user_id'])
        self.app.dependency_overrides.pop(require_admin)
        self.app.dependency_overrides[get_current_profile] = lambda: {'role': 'user'}
        self.assertEqual(self.client.get('/admin/requests').status_code, 403)
        self.assertEqual(self.client.post('/admin/requests', json=self.payload).status_code, 403)

    def test_validation_and_database_unavailability(self):
        for extra in [{'phone': '123'}, {'details': '  '}, {'kind': 'paid'}, {'title': 'x' * 251}]:
            self.assertEqual(self.client.post('/requests', json={**self.payload, **extra}).status_code, 422)
        with patch.object(self.db, 'table', side_effect=APIError({'code': '42P01', 'message': 'missing', 'details': '', 'hint': ''})):
            response = self.create()
            self.assertEqual(response.status_code, 503)
            self.assertNotIn('request', response.json())
            admin_response = self.client.get('/admin/requests')
            self.assertEqual(admin_response.status_code, 503)
            self.assertIn('supabase/customer_requests.sql', admin_response.json()['detail'])

    def test_unauthenticated_customer_is_rejected(self):
        self.app.dependency_overrides.pop(get_current_user)
        self.assertEqual(self.create().status_code, 401)
