"""Admin lists must not lose records at the Data API result cap."""
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.auth import get_current_profile, get_current_user, require_admin
from app.main import app
from app.query_pages import all_rows
from test_payments import Database, Query


class CappedQuery(Query):
    def execute(self):
        result = super().execute()
        # A server can return fewer than the requested 500 rows.
        result.data = result.data[:75]
        return result


class CappedDatabase(Database):
    def table(self, name):
        return CappedQuery(self, name)


class AdminOrdersTests(unittest.TestCase):
    def setUp(self):
        self.db = CappedDatabase()
        app.dependency_overrides[get_current_user] = lambda: {'id': 'test-admin'}
        app.dependency_overrides[require_admin] = lambda: {'id': 'test-admin', 'role': 'admin'}
        self.addCleanup(app.dependency_overrides.clear)
        self.client = TestClient(app)
        for module in ['main', 'payments', 'customer_requests']:
            replacement = patch(f'app.{module}.get_supabase_admin', return_value=self.db)
            replacement.start()
            self.addCleanup(replacement.stop)

    def test_all_product_orders_keep_items_profiles_and_events(self):
        self.db.rows['orders'] = [dict(id=f'order-{i}', cart_id=f'cart-{i}', user_id=f'user-{i}', status='new_request') for i in range(1105)]
        self.db.rows['cart_items'] = [dict(id=f'item-{i}', cart_id=f'cart-{i}') for i in range(1105)]
        self.db.rows['profiles'] = [dict(id=f'user-{i}', full_name=f'Customer {i}') for i in range(1105)]
        self.db.rows['order_events'] = [dict(id=f'event-{i}', order_id=f'order-{i}') for i in range(1105)]
        response = self.client.get('/admin/orders')
        self.assertEqual(response.status_code, 200)
        orders = response.json()['orders']
        self.assertEqual(len(orders), 1105)
        self.assertEqual(len({order['id'] for order in orders}), 1105)
        for i, order in enumerate(orders):
            self.assertEqual(order['items'][0]['id'], f'item-{i}')
            self.assertEqual(order['profiles']['full_name'], f'Customer {i}')
            self.assertEqual(order['events'][0]['id'], f'event-{i}')

    def test_payments_and_enquiries_are_not_truncated(self):
        for table, path, key in [('d17_orders', '/admin/payments', 'payments'), ('customer_requests', '/admin/requests', 'requests')]:
            self.db.rows[table] = [{'id': str(i)} for i in range(1105)]
            response = self.client.get(path)
            self.assertEqual(response.status_code, 200)
            self.assertEqual(len(response.json()[key]), 1105)

    def test_empty_and_missing_related_records_are_preserved(self):
        self.assertEqual(all_rows(self.db.table('orders').select('*')), [])
        self.db.rows['orders'] = [{'id': 'orphan', 'cart_id': None, 'user_id': None, 'status': 'new_request'}]
        order = self.client.get('/admin/orders').json()['orders'][0]
        self.assertEqual(order['id'], 'orphan')
        self.assertEqual(order['items'], [])
        self.assertIsNone(order['profiles'])

    def test_customer_cannot_read_any_admin_list(self):
        app.dependency_overrides.pop(require_admin)
        app.dependency_overrides[get_current_profile] = lambda: {'role': 'user'}
        for path in ['/admin/orders', '/admin/payments', '/admin/requests']:
            self.assertEqual(self.client.get(path).status_code, 403)
