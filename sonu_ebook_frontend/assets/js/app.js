const API_BASE = window.SONU_CONFIG.API_BASE_URL.replace(/\/+$/, "");

function setStatus(el, msg, type) {
  el.textContent = msg;
  el.className = `status ${type}`;
}

function triggerPdfDownload(orderId, email) {
  const url = `${API_BASE}/api/download/${encodeURIComponent(orderId)}?email=${encodeURIComponent(email)}`;
  const a = document.createElement("a");
  a.href = url;
  a.download = `sonu_${orderId}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

document.querySelectorAll(".buy-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.getElementById("bookSelect").value = btn.dataset.book;
    document
      .getElementById("checkoutForm")
      .scrollIntoView({ behavior: "smooth" });
  });
});

document
  .getElementById("checkoutForm")
  .addEventListener("submit", async (e) => {
    e.preventDefault();
    const statusEl = document.getElementById("checkoutStatus");
    const bookKey = document.getElementById("bookSelect").value;
    const customerName = document.getElementById("customerName").value.trim();
    const customerEmail = document.getElementById("customerEmail").value.trim();

    setStatus(statusEl, "Order बनाया जा रहा है...", "ok");

    try {
      const res = await fetch(`${API_BASE}/api/create-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookKey, customerName, customerEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Order creation failed");

      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: "Sonu eBook",
        description: data.bookTitle,
        order_id: data.orderId,
        prefill: { name: customerName, email: customerEmail },
        handler: async (response) => {
          const verifyRes = await fetch(`${API_BASE}/api/verify-payment`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
            }),
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok) {
            setStatus(
              statusEl,
              verifyData.message || "Verification failed",
              "err",
            );
            return;
          }

          setStatus(
            statusEl,
            `पेमेंट सफल! Order ID: ${verifyData.orderId} — PDF डाउनलोड शुरू हो रहा है।`,
            "ok",
          );
          triggerPdfDownload(verifyData.orderId, customerEmail);
        },
      });

      rzp.open();
    } catch (err) {
      setStatus(statusEl, err.message, "err");
    }
  });

document.getElementById("lookupForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const statusEl = document.getElementById("lookupStatus");
  const email = document.getElementById("lookupEmail").value.trim();
  const orderId = document.getElementById("lookupOrderId").value.trim();

  setStatus(statusEl, "ऑर्डर जाँचा जा रहा है...", "ok");

  try {
    const res = await fetch(`${API_BASE}/api/lookup-order`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, orderId }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Order not found");

    setStatus(
      statusEl,
      `ऑर्डर मिला (${data.orderId}) — PDF डाउनलोड हो रहा है।`,
      "ok",
    );
    triggerPdfDownload(data.orderId, email);
  } catch (err) {
    setStatus(statusEl, err.message, "err");
  }
});
