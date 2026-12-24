import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ShoppingCart } from "lucide-react";
import { saveCartItems, submitOrder } from "../api";

import type { Shop } from "../api";
import { OrderItemCard } from "../components/OrderItemCard";
import { SHOP_LABELS, clearItemDrafts, createId, loadDraftItemIds, saveDraftItemIds } from "../orderItem";
import type { ItemSnapshot } from "../orderItem";
import Navbar from "../components/Navbar";
import ProfileNavLink from "../components/ProfileNavLink";
import { useTranslation } from "../i18n/useTranslation";

function ProductRequest() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialLink = searchParams.get("link") ?? "";

  const [itemRefs, setItemRefs] = useState<{ id: string; initialLink: string }[]>(() => {
    // If a mobile browser reloaded this page while the customer was away in
    // another app (e.g. the Shein app), restore the same product cards
    // instead of starting over with a single blank one.
    const draftIds = loadDraftItemIds();
    return draftIds.length > 0
      ? draftIds.map((id) => ({ id, initialLink: "" }))
      : [{ id: createId("item"), initialLink }];
  });
  const [snapshots, setSnapshots] = useState<Record<string, ItemSnapshot>>({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTakingLong, setIsTakingLong] = useState(false);

  useEffect(() => {
    saveDraftItemIds(itemRefs.map((item) => item.id));
  }, [itemRefs]);

  const handleItemUpdate = useCallback((id: string, snapshot: ItemSnapshot) => {
    setSnapshots((current) => ({ ...current, [id]: snapshot }));
  }, []);

  const handleAddItem = () => {
    setItemRefs((current) => [...current, { id: createId("item"), initialLink: "" }]);
  };

  const handleRemoveItem = (id: string) => {
    setItemRefs((current) => current.filter((item) => item.id !== id));
    setSnapshots((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  };

  const activeItems = itemRefs
    .map(({ id }) => snapshots[id])
    .filter((snapshot): snapshot is ItemSnapshot => Boolean(snapshot && snapshot.link));

  const allReady = activeItems.length > 0 && activeItems.every((item) => item.shop && item.priceResult);
  const itemsTotal = activeItems.reduce((sum, item) => sum + (item.priceResult?.total_price_tnd ?? 0), 0);
  const grandTotal = itemsTotal;
  const canSubmit = allReady && !isSubmitting;

  const handleSubmitRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError("");
    setIsSubmitting(true);
    setIsTakingLong(false);

    // The backend can be asleep and take a while to wake up; let the
    // customer know what's happening instead of leaving them staring at a
    // button that looks frozen.
    const slowNoticeTimer = window.setTimeout(() => setIsTakingLong(true), 6000);

    try {
      await saveCartItems({
        items: activeItems.map((item) => ({
          product_link: item.link,
          shop: (item.shop ?? "aliexpress") as Shop,
          product_name: item.productName || undefined,
          selected_options: {
            size: item.size,
            color: item.color,
            model: item.model,
            ...Object.fromEntries(item.extraOptions.map((option) => [option.label, option.value])),
            usd_price: String(item.priceResult?.usd_price ?? ""),
          },
          quantity: item.quantity,
          estimated_price: item.priceResult?.total_price_tnd ?? undefined,
        })),
      });

      const { order } = await submitOrder();
      if (!order?.id) throw new Error("Could not confirm your order was saved. Check Tracking before submitting again.");
      clearItemDrafts(itemRefs.map((item) => item.id));

      navigate(`/tracking?order=${encodeURIComponent(order.id)}`);
    } catch (error) {
      console.error("Could not save order request", error);
      // Show the actual error when it's a real, readable message (e.g. the
      // backend-unreachable-after-retries message, which tells the customer
      // how long to wait) instead of always the generic fallback.
      const message = error instanceof Error && error.message ? error.message : t("request.submitError");
      setSubmitError(message);
    } finally {
      window.clearTimeout(slowNoticeTimer);
      setIsSubmitting(false);
      setIsTakingLong(false);
    }
  };

  return (
    <div>
      <Navbar>
        <Link to="/tracking#panier" className="outlineBtn"><ShoppingCart size={16} /> {t("nav.panier")}</Link>
        <ProfileNavLink />
      </Navbar>

      <main className="requestPage quickOrderPage">
        <section className="requestHero">
          <div className="requestHeroText">
            <h1>{t("request.title")}</h1>
            <p>{t("request.subtitle")}</p>
          </div>

          <div className="requestHeroVisual">
            <img
              src={activeItems.length > 0 ? "/stonks.png" : "/not-stonks.png"}
              alt=""
              className="requestHeroImage"
            />
            <div className="floatingShopCard top logoFloat">
              <img src="/aliexpress-logo.png" alt="AliExpress logo" />
            </div>
          </div>
        </section>

        <form onSubmit={handleSubmitRequest}>
          {itemRefs.map(({ id, initialLink: linkForItem }, index) => (
            <OrderItemCard
              key={id}
              id={id}
              index={index}
              initialLink={linkForItem}
              onUpdate={handleItemUpdate}
              onRemove={handleRemoveItem}
              canRemove={itemRefs.length > 1}
            />
          ))}

          <button className="addProductLinkBtn qoAddProductBtn" type="button" onClick={handleAddItem}>
            {t("request.addAnotherProduct")}
          </button>

          {activeItems.length > 0 && (
            <div className="card qoPriceResult">
              <div className="cardTitleRow">
                <div>
                  <h3>{t("request.orderSummary")}</h3>
                  <p className="mutedText">
                    {allReady ? t("request.allPriced") : t("request.finishPricing")}
                  </p>
                </div>
                <span className="platformBadge">{activeItems.length} {t("request.items")}</span>
              </div>

              <div className="qoSummaryList">
                {activeItems.map((item, index) => (
                  <div className="qoSummaryRow" key={`${item.link}-${index}`}>
                    <span>
                      {index + 1}. {item.productName || (item.shop ? SHOP_LABELS[item.shop] : t("request.product"))}
                    </span>
                    <strong>
                      {item.priceResult ? `${item.priceResult.total_price_tnd} TND` : t("request.pendingPrice")}
                    </strong>
                  </div>
                ))}
              </div>

              <div className="qoPriceBox">
                <div className="qoPriceRow">
                  <span>{t("request.itemsSubtotal")}</span>
                  <span>{itemsTotal} TND</span>
                </div>
                <div className="qoPriceRow qoPriceTotal">
                  <span>{t("request.grandTotal")}</span>
                  <span>{grandTotal} TND</span>
                </div>
              </div>
            </div>
          )}

          {submitError && <div className="noticeBox warning">{submitError}</div>}
          {isTakingLong && <div className="noticeBox">{t("request.takingLong")}</div>}

          <button className="wideBtn" disabled={!canSubmit} type="submit">
            {isSubmitting ? t("request.sending") : t("request.sendRequest")}
          </button>
        </form>

        <p className="secureText">{t("request.freeNotice")}</p>
      </main>

    </div>
  );
}

export default ProductRequest;
