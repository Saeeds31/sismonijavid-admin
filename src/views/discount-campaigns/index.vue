<template>
  <div class="container mt-3 mt-md-4 px-2 px-md-3 campaigns-page" v-if="checkPermission(['discountcampaign_view'])">

    <!-- هدر + فیلتر -->
    <div class="card mb-2 header-card">
      <div class="card-header">
        <div class="d-flex flex-column flex-sm-row justify-content-between align-items-stretch align-items-sm-center gap-2 mb-3">
          <h3 class="mb-0 page-title">
            <i class="bi bi-tags-fill"></i>
            <span>کمپین‌های تخفیفی</span>
          </h3>
          <router-link to="/discount-campaigns/create" class="btn btn-success add-btn">
            <i class="bi bi-plus"></i>
            <span>کمپین جدید</span>
          </router-link>
        </div>
      </div>

      <div class="card-body p-2 p-md-3">
        <form @submit.prevent="getCampaigns()">
          <div class="row g-2">
            <div class="col-12 col-sm-6 col-md-4">
              <input v-model="filters.title" type="text" class="form-control search-input" placeholder="جستجو بر اساس عنوان" />
            </div>
            <div class="col-6 col-sm-3 col-md-2">
              <select v-model="filters.status" class="form-select">
                <option value="">همه وضعیت‌ها</option>
                <option value="draft">پیش‌نویس</option>
                <option value="active">فعال</option>
                <option value="paused">متوقف</option>
                <option value="finished">پایان‌یافته</option>
                <option value="canceled">لغو‌شده</option>
              </select>
            </div>
            <div class="col-6 col-sm-3 col-md-2">
              <button class="btn btn-primary w-100 search-btn" type="submit">
                <i class="bi bi-search"></i>
                <span>جستجو</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>

    <!-- لیست -->
    <div class="card">
      <div class="card-body p-2 p-md-3">
        <div v-if="loading" class="text-center py-5">
          <div class="spinner-border text-primary" role="status"></div>
        </div>

        <div v-else>
          <div v-if="!campaigns.data || campaigns.data.length === 0" class="text-center py-5 text-muted">
            <i class="bi bi-inbox fs-1 d-block mb-2"></i>
            <p>کمپینی یافت نشد</p>
          </div>

          <template v-else>
            <!-- جدول دسکتاپ -->
            <div class="table-responsive d-none d-md-block">
              <table class="table table-bordered table-striped mb-0">
                <thead>
                  <tr>
                    <th>شناسه</th>
                    <th>عنوان</th>
                    <th class="text-center">تعداد محصول</th>
                    <th>بازه زمانی</th>
                    <th>وضعیت</th>
                    <th>عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="c in campaigns.data" :key="c.id">
                    <td class="campaign-id">{{ c.id }}</td>
                    <td class="campaign-title">{{ c.title }}</td>
                    <td class="text-center">
                      <span class="count-badge">{{ c.campaign_products_count }}</span>
                    </td>
                    <td class="text-nowrap small">
                      <div v-if="c.start_at">
                        <i class="bi bi-calendar-check text-success"></i>
                        {{ formatDate(c.start_at) }}
                      </div>
                      <div v-if="c.end_at">
                        <i class="bi bi-calendar-x text-danger"></i>
                        {{ formatDate(c.end_at) }}
                      </div>
                    </td>
                    <td>
                      <StatusBadge :status="c.status" />
                    </td>
                    <td>
                      <div class="d-flex flex-wrap gap-1">
                        <router-link :to="`/discount-campaigns/${c.id}/edit`" class="btn btn-sm btn-warning">
                          <i class="bi bi-pen"></i> ویرایش
                        </router-link>
                        <router-link :to="`/discount-campaigns/${c.id}/report`" class="btn btn-sm btn-info text-white">
                          <i class="bi bi-graph-up-arrow"></i> گزارش
                        </router-link>
                        <button class="btn btn-sm btn-danger" @click="deleteCampaign(c.id)">
                          <i class="bi bi-trash3-fill"></i> حذف
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- کارت موبایل -->
            <div class="d-md-none campaign-cards">
              <div v-for="c in campaigns.data" :key="c.id" class="campaign-card">
                <div class="campaign-card-header">
                  <div class="campaign-icon"><i class="bi bi-tags-fill"></i></div>
                  <div class="campaign-info">
                    <div class="campaign-name">{{ c.title }}</div>
                    <div class="campaign-id">شناسه: #{{ c.id }}</div>
                  </div>
                  <StatusBadge :status="c.status" />
                </div>

                <div class="campaign-card-body">
                  <div class="info-row">
                    <i class="bi bi-box-seam"></i>
                    <span class="info-label">تعداد محصول:</span>
                    <span class="info-value">{{ c.campaign_products_count }}</span>
                  </div>
                  <div class="info-row" v-if="c.start_at">
                    <i class="bi bi-calendar-check"></i>
                    <span class="info-label">شروع:</span>
                    <span class="info-value">{{ formatDate(c.start_at) }}</span>
                  </div>
                  <div class="info-row" v-if="c.end_at">
                    <i class="bi bi-calendar-x"></i>
                    <span class="info-label">پایان:</span>
                    <span class="info-value">{{ formatDate(c.end_at) }}</span>
                  </div>
                </div>

                <div class="campaign-card-actions">
                  <router-link :to="`/discount-campaigns/${c.id}/edit`" class="btn btn-sm btn-warning flex-fill">
                    <i class="bi bi-pen"></i> ویرایش
                  </router-link>
                  <router-link :to="`/discount-campaigns/${c.id}/report`" class="btn btn-sm btn-info text-white flex-fill">
                    <i class="bi bi-graph-up-arrow"></i> گزارش
                  </router-link>
                  <button class="btn btn-sm btn-danger flex-fill" @click="deleteCampaign(c.id)">
                    <i class="bi bi-trash3-fill"></i> حذف
                  </button>
                </div>
              </div>
            </div>
          </template>

          <b-pagination
            v-model="currentPage"
            :total-rows="campaigns.total"
            v-if="campaigns.last_page != 1"
            :per-page="campaigns.per_page"
            @Update:modelValue="changePage"
            align="center"
            class="mt-3 pagination-responsive"
          ></b-pagination>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import axios from "axios";
import Swal from "sweetalert2";
import { useAdmin } from '@/stores/modules/admin';
import StatusBadge from './components/StatusBadge.vue';

const store = useAdmin();
const checkPermission = store.checkPermission;
const currentPage = ref(1);
const campaigns = ref({ data: [], meta: null });
const loading = ref(false);
const filters = ref({ title: "", status: "" });
const baseUrl = "/discount-campaigns";

async function getCampaigns(url) {
  loading.value = true;
  try {
    const { data } = await axios.get(url || baseUrl, { params: filters.value });
    campaigns.value = data.data;
    currentPage.value = data.data.current_page;
  } catch (err) {
    console.error(err);
  } finally {
    loading.value = false;
  }
};

const changePage = (page) => {
  if (page) getCampaigns(`${baseUrl}?page=${page}`);
};

const deleteCampaign = (id) => {
  Swal.fire({
    title: "حذف کمپین",
    text: "با حذف کمپین، تخفیف‌های قبلی محصولات بازگردانی می‌شوند. مطمئنید؟",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "بله، حذف شود",
    cancelButtonText: "انصراف",
  }).then(async (result) => {
    if (result.isConfirmed) {
      try {
        const { data } = await axios.delete(`${baseUrl}/${id}`);
        Swal.fire("موفق", data.message, "success");
        getCampaigns();
      } catch (err) {
        Swal.fire("خطا", "مشکلی در حذف پیش آمد", "error");
      }
    }
  });
};

function formatDate(d) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString('fa-IR', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

onMounted(() => getCampaigns(baseUrl));
</script>

<style scoped>
.header-card .card-header { padding: 16px 20px 8px; background: transparent; border-bottom: none; }
.header-card .card-body { padding: 8px 20px 16px; }
.page-title { font-weight: 700; color: #2d3436; font-size: 1.5rem; display: flex; align-items: center; gap: 8px; }
.add-btn { white-space: nowrap; display: inline-flex; align-items: center; gap: 6px; justify-content: center; }
.search-input { border-radius: 10px; padding: 10px 14px; border: 1px solid #e0e0e0; transition: all 0.2s; }
.search-input:focus { border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1); }
.search-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 10px 16px; border-radius: 10px; font-weight: 600; }

.table th, .table td { vertical-align: middle; }
.table thead th { background: #f8f9fa; font-weight: 600; color: #2d3436; white-space: nowrap; font-size: 0.9rem; }
.campaign-id { font-weight: 700; color: #6c757d; }
.campaign-title { font-weight: 600; max-width: 300px; word-break: break-word; }

.count-badge {
  display: inline-flex; align-items: center; justify-content: center;
  background: linear-gradient(135deg, #dbeafe, #bfdbfe);
  color: #1d4ed8; font-size: 0.8rem; font-weight: 700;
  padding: 3px 12px; border-radius: 20px; min-width: 36px;
}

.campaign-cards { display: flex; flex-direction: column; gap: 12px; }
.campaign-card {
  background: #fff; border: 1px solid #e9ecef; border-radius: 14px;
  padding: 14px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  transition: all 0.2s ease;
}
.campaign-card:hover { box-shadow: 0 6px 18px rgba(0, 0, 0, 0.08); transform: translateY(-2px); }
.campaign-card-header {
  display: flex; align-items: center; gap: 12px;
  padding-bottom: 12px; border-bottom: 1px solid #f0f0f0; margin-bottom: 12px;
}
.campaign-icon {
  width: 44px; height: 44px;
  background: linear-gradient(135deg, #3b82f6, #2563eb);
  border-radius: 12px; display: flex; align-items: center; justify-content: center;
  color: white; font-size: 20px; flex-shrink: 0;
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.25);
}
.campaign-info { flex: 1; min-width: 0; }
.campaign-name {
  font-weight: 700; color: #2d3436; font-size: 0.95rem;
  overflow: hidden; text-overflow: ellipsis;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
  line-height: 1.35;
}
.campaign-id { font-size: 0.72rem; color: #6c757d; margin-top: 3px; }
.campaign-card-body { display: flex; flex-direction: column; gap: 8px; margin-bottom: 12px; }
.info-row { display: flex; align-items: center; gap: 8px; font-size: 0.85rem; }
.info-row > i { color: #3b82f6; font-size: 0.95rem; width: 18px; text-align: center; flex-shrink: 0; }
.info-label { color: #6c757d; font-weight: 500; }
.info-value { color: #2d3436; font-weight: 600; margin-right: auto; }
.campaign-card-actions {
  display: flex; gap: 8px;
  padding-top: 12px; border-top: 1px solid #f0f0f0;
}
.campaign-card-actions .btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 4px;
  font-size: 0.78rem; padding: 8px 8px; font-weight: 600;
}

@media (max-width: 767.98px) {
  .page-title { font-size: 1.15rem; justify-content: center; width: 100%; }
  .add-btn { width: 100%; }
}
</style>