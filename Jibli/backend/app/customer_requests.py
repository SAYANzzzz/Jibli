"""Persist WhatsApp-bound website enquiries before exposing a send link."""
from datetime import datetime, timezone
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from fastapi.routing import APIRoute
from httpx import RequestError
from postgrest.exceptions import APIError
from pydantic import BaseModel, Field, field_validator

from .auth import get_current_user, require_admin
from .supabase_client import get_supabase_admin
from .query_pages import all_rows


class RequestRoute(APIRoute):
    def get_route_handler(self):
        handler = super().get_route_handler()

        async def handle(request):
            try:
                return await handler(request)
            except APIError as error:
                if error.code in ('42P01', 'PGRST205'):
                    if request.url.path.startswith('/admin/'):
                        raise HTTPException(503, 'Website & WhatsApp requests need database setup: apply supabase/customer_requests.sql in the Jibli database. Product orders and D17 payments are separate and remain available.') from error
                    raise HTTPException(503, 'Request saving is temporarily unavailable. Your selection has been kept; please try again later.') from error
                raise
            except RequestError as error:
                raise HTTPException(503, 'Cannot save your request right now. Your selection has been kept; please try again.') from error
        return handle


router = APIRouter(route_class=RequestRoute)
CUSTOMER_FIELDS = 'id,kind,source,customer_name,phone,title,details,status,created_at,updated_at'


class CustomerRequestIn(BaseModel):
    id: UUID
    kind: Literal['gaming', 'inquiry'] = 'gaming'
    customer_name: str = Field(default='', max_length=150)
    phone: str = Field(pattern=r'^(?:\+?216)?[2459][0-9]{7}$')
    title: str = Field(min_length=1, max_length=250)
    details: str = Field(min_length=1, max_length=12000)

    @field_validator('title', 'details')
    @classmethod
    def nonempty(cls, value):
        if not value.strip():
            raise ValueError('Enter request details.')
        return value.strip()


class RequestReviewIn(BaseModel):
    status: Literal['new_request', 'contacted', 'closed']
    admin_note: str = Field(default='', max_length=2000)


def save_request(payload, actor, manual=False):
    db = get_supabase_admin()
    data = {**payload.model_dump(mode='json'), 'phone': '+216' + payload.phone[-8:],
            'user_id': None if manual else actor['id'], 'created_by': actor['id'],
            'source': 'manual_whatsapp' if manual else 'website'}
    try:
        row = db.table('customer_requests').insert({**data, 'status': 'new_request'}).execute().data[0]
    except APIError as error:
        if error.code != '23505':
            raise
        # Same UUID can safely be retried after a lost response. Never return
        # another customer's record or overwrite the original request.
        rows = db.table('customer_requests').select('*').eq('id', str(payload.id)).eq('created_by', actor['id']).execute().data
        if not rows or any(rows[0].get(key) != value for key, value in data.items()):
            raise HTTPException(409, 'This request reference is already in use. Start a new request.') from error
        row = rows[0]
    if not manual:
        row = {key: value for key, value in row.items() if key not in ('admin_note', 'created_by', 'user_id')}
    return {'request': row}


@router.post('/requests')
def create_request(payload: CustomerRequestIn, user: dict = Depends(get_current_user)):
    return save_request(payload, user)


@router.get('/requests')
def my_requests(user: dict = Depends(get_current_user)):
    rows = get_supabase_admin().table('customer_requests').select(CUSTOMER_FIELDS).eq('user_id', user['id']).order('created_at', desc=True).execute().data
    allowed = set(CUSTOMER_FIELDS.split(','))
    return {'requests': [{key: value for key, value in row.items() if key in allowed} for row in rows]}


@router.get('/admin/requests')
def admin_requests(_: dict = Depends(require_admin)):
    return {'requests': all_rows(get_supabase_admin().table('customer_requests').select('*').order('created_at', desc=True).order('id', desc=True))}


@router.post('/admin/requests')
def record_whatsapp_request(payload: CustomerRequestIn, admin: dict = Depends(require_admin)):
    return save_request(payload, admin, manual=True)


@router.patch('/admin/requests/{request_id}')
def review_request(request_id: UUID, payload: RequestReviewIn, _: dict = Depends(require_admin)):
    rows = get_supabase_admin().table('customer_requests').update({**payload.model_dump(), 'updated_at': datetime.now(timezone.utc).isoformat()}).eq('id', str(request_id)).execute().data
    if not rows:
        raise HTTPException(404, 'Request not found.')
    return {'request': rows[0]}
