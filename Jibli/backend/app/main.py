from typing import Annotated
import os
from uuid import uuid4

from fastapi import Depends, FastAPI, File, Form, HTTPException, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware

from .auth import get_current_profile, get_current_user, require_admin
from .config import get_settings
from .pricing import calculate_price, calculate_cart_total
from .product_preview import preview_product
from .payments import router as payments_router
from .invitations import router as invitations_router
from .schemas import AdminOrderUpdateIn, CartRequestIn, PreviewRequest, ProfileUpdateIn, QuickOrderPriceIn, QuickPreviewIn
from .supabase_client import get_supabase_admin
from .quotes import quote_marker
from .customer_requests import router as customer_requests_router

settings = get_settings()

MAX_IMAGE_BYTES = 5 * 1024 * 1024
ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}

app = FastAPI(title="Jibli API")

app.include_router(payments_router)
app.include_router(invitations_router)
app.include_router(customer_requests_router)

app.add_middleware(
  CORSMiddleware,
  allow_origins=[
    *settings.frontend_origins,
    "http://localhost:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:5174",
  ],
  allow_credentials=True,
  allow_methods=["*"],
  allow_headers=["*"],
)


@app.get("/health")
def health() -> dict:
  revision = os.getenv("RENDER_GIT_COMMIT")
  return {"status": "ok", **({"revision": revision} if revision else {})}


async def read_validated_image(image: UploadFile) -> bytes:
  if image.content_type not in ALLOWED_IMAGE_TYPES:
    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Use a JPG, PNG, or WebP image.")

  contents = await image.read(MAX_IMAGE_BYTES + 1)
  if not contents or len(contents) > MAX_IMAGE_BYTES:
    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Image must be smaller than 5 MB.")

  image_signatures = (
    contents.startswith(b"\xff\xd8\xff"),
    contents.startswith(b"\x89PNG\r\n\x1a\n"),
    contents.startswith(b"RIFF") and contents[8:12] == b"WEBP",
  )
  if not any(image_signatures):
    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid image file.")

  return contents


@app.post("/products/preview")
def preview_products(payload: PreviewRequest, user: dict = Depends(get_current_user)) -> dict:
  return {"items": [preview_product(link) for link in payload.links]}


@app.post("/quick-order/preview")
def quick_order_preview(payload: QuickPreviewIn) -> dict:
  return preview_product(payload.link)


@app.post("/quick-order/price")
def quick_order_price(payload: QuickOrderPriceIn) -> dict:
  try:
    return calculate_price(payload.shop, payload.amount, payload.quantity, payload.currency)
  except ValueError as error:
    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(error))


@app.get("/me/profile")
def get_profile(user: dict = Depends(get_current_user)) -> dict:
  return get_current_profile(user)


@app.put("/me/profile")
def update_profile(payload: ProfileUpdateIn, user: dict = Depends(get_current_user)) -> dict:
  data = payload.model_dump(exclude_none=True)

  if not data:
    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No profile fields sent.")

  supabase = get_supabase_admin()
  existing = supabase.table("profiles").select("id").eq("id", user["id"]).maybe_single().execute()

  if existing and existing.data:
    response = supabase.table("profiles").update(data).eq("id", user["id"]).execute()
  else:
    response = supabase.table("profiles").insert({"id": user["id"], **data}).execute()

  return {"profile": response.data[0] if response.data else None}


def get_or_create_active_cart(user_id: str) -> dict:
  supabase = get_supabase_admin()
  existing = (
    supabase.table("carts")
    .select("*")
    .eq("user_id", user_id)
    .eq("status", "active")
    .limit(1)
    .execute()
  )

  if existing and existing.data:
    return existing.data[0]

  created = supabase.table("carts").insert({"user_id": user_id, "status": "active"}).execute()
  return created.data[0]


@app.get("/cart")
def get_cart(user: dict = Depends(get_current_user)) -> dict:
  cart = get_or_create_active_cart(user["id"])
  items = (
    get_supabase_admin()
    .table("cart_items")
    .select("*")
    .eq("cart_id", cart["id"])
    .order("created_at", desc=False)
    .execute()
  )

  return {"cart": cart, "items": items.data}


@app.post("/cart/items")
def add_cart_items(payload: CartRequestIn, user: dict = Depends(get_current_user)) -> dict:
  supabase = get_supabase_admin()
  cart = get_or_create_active_cart(user["id"])

  # Replace the active panier with the latest submitted form state.
  supabase.table("cart_items").delete().eq("cart_id", cart["id"]).execute()
  rows = []

  for item in payload.items:
    selected_options = item.selected_options
    rows.append(
      {
        "cart_id": cart["id"],
        "user_id": user["id"],
        "product_link": str(item.product_link),
        "shop": item.shop,
        "product_name": item.product_name,
        "selected_color": selected_options.get("color"),
        "selected_size": selected_options.get("size"),
        "selected_options": selected_options,
        "quantity": item.quantity,
        "estimated_price": item.estimated_price,
      }
    )

  inserted = supabase.table("cart_items").insert(rows).execute()
  return {"cart": cart, "items": inserted.data}


@app.post("/orders/submit")
def submit_order(user: dict = Depends(get_current_user)) -> dict:
  supabase = get_supabase_admin()
  cart = get_or_create_active_cart(user["id"])
  items = supabase.table("cart_items").select("id, shop, quantity, selected_options").eq("cart_id", cart["id"]).execute()

  if not items.data:
    raise HTTPException(
      status_code=status.HTTP_400_BAD_REQUEST,
      detail="Your panier is empty.",
    )

  if any(item.get("shop") != "aliexpress" for item in items.data):
    raise HTTPException(
      status_code=status.HTTP_400_BAD_REQUEST,
      detail="Only AliExpress products can be submitted.",
    )

  try:
    total = calculate_cart_total(items.data)
  except (ValueError, TypeError) as error:
    raise HTTPException(400, "Check each product's USD price before continuing to payment.") from error
  initial_status = "new_request"  # Customer-entered USD amounts are estimates until an admin verifies them.
  order = (
    supabase.table("orders")
    .insert({"user_id": user["id"], "cart_id": cart["id"], "status": initial_status, "final_price": None})
    .execute()
  )
  supabase.table("carts").update({"status": "submitted"}).eq("id", cart["id"]).execute()

  created_order = order.data[0]
  supabase.table("order_events").insert(
    {
      "order_id": created_order["id"],
      "user_id": user["id"],
      "status": initial_status,
      "note": f"Order request submitted. Customer estimate: {total} TND; awaiting admin price verification." if total else "Order request submitted; awaiting admin price verification.",
    }
  ).execute()

  return {"order": created_order}


@app.get("/orders")
def list_orders(user: dict = Depends(get_current_user)) -> dict:
  supabase = get_supabase_admin()
  orders = (
    supabase
    .table("orders")
    .select("*")
    .eq("user_id", user["id"])
    .order("created_at", desc=True)
    .execute()
  )

  order_rows = orders.data or []
  cart_ids = [order["cart_id"] for order in order_rows if order.get("cart_id")]
  order_ids = [order["id"] for order in order_rows if order.get("id")]
  items_by_cart_id = {}
  events_by_order_id = {}

  if cart_ids:
    items = (
      supabase
      .table("cart_items")
      .select("*")
      .in_("cart_id", cart_ids)
      .order("created_at", desc=False)
      .execute()
    )

    for item in items.data or []:
      items_by_cart_id.setdefault(item["cart_id"], []).append(item)

  if order_ids:
    events = (
      supabase
      .table("order_events")
      .select("*")
      .in_("order_id", order_ids)
      .order("created_at", desc=False)
      .execute()
    )

    for event in events.data or []:
      events_by_order_id.setdefault(event["order_id"], []).append(event)

  for order in order_rows:
    order["items"] = items_by_cart_id.get(order.get("cart_id"), [])
    order["events"] = events_by_order_id.get(order.get("id"), [])

  return {"orders": order_rows}


@app.get("/admin/orders")
def list_all_orders(_: dict = Depends(require_admin)) -> dict:
  supabase = get_supabase_admin()
  orders = (
    supabase
    .table("orders")
    .select("*")
    .order("created_at", desc=True)
    .execute()
  )

  order_rows = orders.data or []
  cart_ids = [order["cart_id"] for order in order_rows if order.get("cart_id")]
  user_ids = [order["user_id"] for order in order_rows if order.get("user_id")]
  order_ids = [order["id"] for order in order_rows if order.get("id")]
  items_by_cart_id = {}
  profiles_by_user_id = {}
  events_by_order_id = {}

  if cart_ids:
    items = (
      supabase
      .table("cart_items")
      .select("*")
      .in_("cart_id", cart_ids)
      .order("created_at", desc=False)
      .execute()
    )

    for item in items.data or []:
      items_by_cart_id.setdefault(item["cart_id"], []).append(item)

  if user_ids:
    profiles = (
      supabase
      .table("profiles")
      .select("id, email, full_name, phone, city")
      .in_("id", user_ids)
      .execute()
    )

    for profile in profiles.data or []:
      profiles_by_user_id[profile["id"]] = profile

  if order_ids:
    events = (
      supabase
      .table("order_events")
      .select("*")
      .in_("order_id", order_ids)
      .order("created_at", desc=False)
      .execute()
    )

    for event in events.data or []:
      events_by_order_id.setdefault(event["order_id"], []).append(event)

  for order in order_rows:
    order["items"] = items_by_cart_id.get(order.get("cart_id"), [])
    order["profiles"] = profiles_by_user_id.get(order.get("user_id"))
    order["events"] = events_by_order_id.get(order.get("id"), [])

  return {"orders": order_rows}


@app.get("/admin/users")
def list_all_users(_: dict = Depends(require_admin)) -> dict:
  users = (
    get_supabase_admin()
    .table("profiles")
    .select("id, email, full_name, phone, city, postal_code, avatar_url, role")
    .order("full_name", desc=False)
    .execute()
  )

  return {"users": users.data or []}


@app.patch("/admin/orders/{order_id}/status")
def update_order_status(
  order_id: str,
  payload: AdminOrderUpdateIn,
  admin_profile: dict = Depends(require_admin),
) -> dict:
  status_value = payload.status

  supabase = get_supabase_admin()
  payments = supabase.table("d17_orders").select("amount,status").eq("order_id", order_id).execute().data
  if payments:
    payment = payments[0]
    if payload.final_price is not None and float(payload.final_price) != float(payment["amount"]):
      raise HTTPException(409, "A D17 checkout already exists. Its quoted amount cannot be changed.")
    unpaid = payment["status"] not in ("confirmed", "processing", "delivered")
    if unpaid and status_value not in ("new_request", "waiting_confirmation", "price_confirmed", "cancelled"):
      raise HTTPException(409, "Verify and confirm the D17 reference in the payment panel before processing this order.")
  update_data = {"status": status_value}

  for field in ["tracking_number", "final_price", "deposit_amount"]:
    value = getattr(payload, field)
    if value is not None:
      update_data[field] = value

  updated = (
    supabase.table("orders")
    .update(update_data)
    .eq("id", order_id)
    .execute()
  )

  if not updated.data:
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")

  order = updated.data[0]
  note = payload.note or f"Updated by admin {admin_profile.get('full_name') or ''}".strip()
  if status_value in ("price_confirmed", "waiting_confirmation") and payload.final_price and payload.final_price > 0:
    note = f"{note}\n{quote_marker(order)}"
  supabase.table("order_events").insert(
    {
      "order_id": order_id,
      "user_id": order["user_id"],
      "status": status_value,
      "note": note,
    }
  ).execute()

  return {"order": order}


@app.patch("/admin/order-items/{item_id}")
async def update_order_item(
  item_id: str,
  product_name: Annotated[str | None, Form()] = None,
  image: Annotated[UploadFile | None, File()] = None,
  _: dict = Depends(require_admin),
) -> dict:
  supabase = get_supabase_admin()
  update_data: dict = {}

  if product_name is not None:
    update_data["product_name"] = product_name.strip() or None

  if image is not None:
    contents = await read_validated_image(image)
    extension = image.filename.rsplit(".", 1)[-1] if image.filename and "." in image.filename else "jpg"
    path = f"{item_id}/{uuid4()}.{extension}"

    supabase.storage.from_("order-photos").upload(path, contents, {"content-type": image.content_type})
    update_data["image_url"] = supabase.storage.from_("order-photos").get_public_url(path)

  if not update_data:
    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Nothing to update.")

  updated = supabase.table("cart_items").update(update_data).eq("id", item_id).execute()

  if not updated.data:
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found.")

  return {"item": updated.data[0]}


@app.delete("/admin/orders/{order_id}")
def delete_order(order_id: str, _: dict = Depends(require_admin)) -> dict:
  supabase = get_supabase_admin()
  existing = supabase.table("orders").select("id").eq("id", order_id).maybe_single().execute()

  if not existing or not existing.data:
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")

  supabase.table("orders").delete().eq("id", order_id).execute()

  return {"deleted": True, "order_id": order_id}
