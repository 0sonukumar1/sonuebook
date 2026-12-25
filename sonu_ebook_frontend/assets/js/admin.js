const API_BASE = window.SONU_CONFIG.API_BASE_URL.replace(/\/+$/, "");

function setAdminStatus(el, msg, type) {
  el.textContent = msg;
  el.className = `status ${type}`;
}

async function uploadPdfs(fields, statusEl) {
  const token = document.getElementById("adminToken").value.trim();
  if (!token) {
    setAdminStatus(statusEl, "पहले Admin Token डालें।", "err");
    return;
  }

  const formData = new FormData();
  let count = 0;
  for (const [key, inputId] of Object.entries(fields)) {
    const file = document.getElementById(inputId).files[0];
    if (file) {
      formData.append(key, file);
      count += 1;
    }
  }

  if (count === 0) {
    setAdminStatus(statusEl, "कम से कम एक PDF फ़ाइल चुनें।", "err");
    return;
  }

  setAdminStatus(statusEl, "अपलोड हो रहा है...", "ok");

  try {
    const res = await fetch(`${API_BASE}/api/admin/upload-pdf`, {
      method: "POST",
      headers: { "x-admin-token": token },
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Upload failed");

    setAdminStatus(
      statusEl,
      `सफल: ${data.uploaded.map((u) => u.fileName).join(", ")} अपडेट हो गई।`,
      "ok",
    );
  } catch (err) {
    setAdminStatus(statusEl, err.message, "err");
  }
}

document.getElementById("upload_3_6").addEventListener("click", () => {
  uploadPdfs({ age_3_6: "pdf_3_6" }, document.getElementById("status_3_6"));
});

document.getElementById("upload_7_10").addEventListener("click", () => {
  uploadPdfs({ age_7_10: "pdf_7_10" }, document.getElementById("status_7_10"));
});

document.getElementById("upload_both").addEventListener("click", () => {
  uploadPdfs(
    { age_3_6: "pdf_3_6", age_7_10: "pdf_7_10" },
    document.getElementById("status_both"),
  );
});
