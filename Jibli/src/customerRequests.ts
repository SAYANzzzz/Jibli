export type CustomerRequest = {
  id: string;
  kind: "gaming" | "inquiry";
  source: "website" | "manual_whatsapp";
  customer_name: string;
  phone: string;
  title: string;
  details: string;
  status: "new_request" | "contacted" | "closed";
  admin_note?: string;
  created_at: string;
};

export function requestWhatsappUrl(request: CustomerRequest) {
  const text = [`Jibli request: ${request.id}`, request.title, request.details.slice(0, 2000),
    ...(request.details.length > 2000 ? ["Full request saved in Jibli dashboard."] : []),
    `Customer: ${request.customer_name}`, `WhatsApp: ${request.phone}`,
    "Request saved. Availability and final price still need confirmation."].join("\n");
  return `https://wa.me/21692001397?text=${encodeURIComponent(text)}`;
}
