// composable/useCampaignConflict.js
import axios from "axios";
import Swal from "sweetalert2";

export async function checkConflicts(productIds, campaignId = null) {
  const { data } = await axios.post(
    "/discount-campaigns/check-conflicts",
    {
      product_ids: productIds,
      campaign_id: campaignId,
    },
  );
  return data.conflicts;
}

export async function showConflictModal(conflicts) {
  if (!conflicts.length) return false;
  const list = conflicts
    .map(
      (c) =>
        `<li><b>${c.product_title}</b> در کمپین <span class="text-danger">«${c.campaign_title}»</span></li>`,
    )
    .join("");
  await Swal.fire({
    title: "⚠️ همپوشانی با کمپین دیگر",
    html: `
      <p class="text-start mb-2">این محصولات در کمپین‌های دیگر فعال هستند:</p>
      <ul class="text-start small" style="direction:rtl">${list}</ul>
      <p class="text-muted small mt-2">برای افزودن، ابتدا آن‌ها را از کمپین قبلی خارج کنید.</p>
    `,
    icon: "warning",
    confirmButtonText: "متوجه شدم",
  });
  return true;
}
