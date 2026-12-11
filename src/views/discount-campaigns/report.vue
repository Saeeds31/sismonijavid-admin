<template>
  <div class="container mt-4" v-if="checkPermission(['discountcampaign_view'])">
    <div class="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
      <h3 class="p-2 mb-0">
        <i class="bi bi-graph-up-arrow"></i> گزارش کمپین
      </h3>
      <router-link to="/discount-campaigns" class="btn btn-outline-secondary">
        <i class="bi bi-arrow-right"></i> بازگشت
      </router-link>
    </div>

    <div v-if="loading" class="text-center py-5">
      <div class="spinner-border text-primary"></div>
    </div>

    <div v-else>
      <!-- هدر کمپین -->
      <b-card class="mb-3">
        <div class="d-flex justify-content-between align-items-start flex-wrap gap-2">
          <div>
            <h4 class="mb-1">{{ campaign.title }}</h4>
            <div class="text-muted small">
              <span v-if="campaign.start_at">
                <i class="bi bi-calendar-check"></i>
                {{ formatDate(campaign.start_at) }}
              </span>
              <span v-if="campaign.end_at" class="ms-3">
                <i class="bi bi-calendar-x"></i>
                {{ formatDate(campaign.end_at) }}
              </span>
            </div>
          </div>
          <StatusBadge :status="campaign.status" />
        </div>
      </b-card>

      <!-- کارت‌های آماری -->
      <div class="row g-3 mb-3">
        <div class="col-6 col-md-3">
          <div class="stat-card">
            <div class="stat-icon bg-primary-subtle text-primary"><i class="bi bi-box-seam"></i></div>
            <div>
              <div class="stat-label">محصولات</div>
              <div class="stat-value">{{ report.total_products }}</div>
            </div>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div class="stat-card">
            <div class="stat-icon bg-success-subtle text-success"><i class="bi bi-check2-circle"></i></div>
            <div>
              <div class="stat-label">محصولات فروخته‌شده</div>
              <div class="stat-value">{{ report.sold_products }}</div>
            </div>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div class="stat-card">
            <div class="stat-icon bg-warning-subtle text-warning"><i class="bi bi-cart-check"></i></div>
            <div>
              <div class="stat-label">تعداد فروش</div>
              <div class="stat-value">{{ formatNumber(report.total_qty) }}</div>
            </div>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div class="stat-card">
            <div class="stat-icon bg-danger-subtle text-danger"><i class="bi bi-cash-coin"></i></div>
            <div>
              <div class="stat-label">درآمد کل</div>
              <div class="stat-value">{{ formatPrice(report.total_revenue) }}</div>
            </div>
          </div>
        </div>
      </div>
      <b-card class="mb-3">
        <template #header>
          <div class="d-flex justify-content-between align-items-center">
            <span><i class="bi bi-graph-up"></i> روند فروش روزانه</span>
            <div class="btn-group btn-group-sm" role="group">
              <button class="btn" :class="chartMode === 'revenue' ? 'btn-primary' : 'btn-outline-primary'"
                @click="chartMode = 'revenue'">درآمد</button>
              <button class="btn" :class="chartMode === 'qty' ? 'btn-primary' : 'btn-outline-primary'"
                @click="chartMode = 'qty'">تعداد فروش</button>
            </div>
          </div>
        </template>
        <div v-if="!dailySales.length" class="text-center py-4 text-muted">داده‌ای برای نمایش نیست</div>
        <div v-else style="height: 320px">
          <Line :data="lineChartData" :options="lineChartOptions" />
        </div>
      </b-card>
      <!-- breakdown منبع -->
      <b-card class="mb-3" v-if="report.by_source && report.by_source.length">
        <template #header>
          <span><i class="bi bi-pie-chart"></i> فروش به تفکیک منبع</span>
        </template>
        <div class="row g-2">
          <div v-for="src in report.by_source" :key="src.source" class="col-12 col-md-4">
            <div class="source-card">
              <div class="source-name">
                <i class="bi" :class="sourceIcon(src.source)"></i>
                {{ sourceLabel(src.source) }}
              </div>
              <div class="source-stats">
                <span>{{ src.count }} محصول</span>
                <span>{{ formatNumber(src.qty) }} فروش</span>
                <span class="fw-bold">{{ formatPrice(src.revenue) }}</span>
              </div>
            </div>
          </div>
        </div>
      </b-card>

      <!-- جدول محصولات -->
      <b-card>
        <template #header>
          <div class="d-flex justify-content-between align-items-center">
            <span><i class="bi bi-list-ul"></i> فروش به تفکیک محصول</span>
            <input v-model="search" class="form-control form-control-sm" placeholder="جستجو..."
              style="max-width: 200px" />
          </div>
        </template>

        <div v-if="!filteredItems.length" class="text-center py-4 text-muted">
          <i class="bi bi-inbox fs-1 d-block mb-2"></i>
          <p>داده‌ای موجود نیست</p>
        </div>

        <div v-else class="table-responsive">
          <table class="table table-bordered table-striped mb-0">
            <thead>
              <tr>
                <th>#</th>
                <th>محصول</th>
                <th>منبع</th>
                <th class="text-center">تخفیف</th>
                <th class="text-center">تعداد فروش</th>
                <th class="text-center">درآمد</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in filteredItems" :key="item.product_id">
                <td class="text-muted">{{ item.product_id }}</td>
                <td class="d-flex align-items-center gap-2">
                  <img :src="mainImage(item.main_image)" class="thumb" />
                  <span class="fw-semibold">{{ item.title }}</span>
                </td>
                <td>
                  <span class="source-badge">
                    <i class="bi" :class="sourceIcon(item.source)"></i>
                    {{ sourceLabel(item.source) }}
                  </span>
                </td>
                <td class="text-center">
                  <span class="discount-badge">
                    {{ item.discount_value }}{{ item.discount_type === 'percent' ? '%' : ' ت' }}
                  </span>
                </td>
                <td class="text-center fw-bold">{{ formatNumber(item.total_qty) }}</td>
                <td class="text-center fw-bold text-success">{{ formatPrice(item.total_revenue) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </b-card>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import axios from 'axios'
import { toast } from 'vue3-toastify'
import { useAdmin } from '@/stores/modules/admin'
import StatusBadge from './components/StatusBadge.vue'
import { Line } from 'vue-chartjs'
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, Title, Tooltip, Legend, Filler
} from 'chart.js'
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler)
const baseImageAddress = window.baseImageAddress
function mainImage(path) {
  return `${baseImageAddress}${path}`
}
// state
const dailySales = ref([])
const chartMode = ref('revenue')

// fetch
onMounted(async () => {
  // ... fetch report
  const { data: daily } = await axios.get(`/discount-campaigns/${campaignId}/daily-sales`)
  dailySales.value = daily.data
})

const lineChartData = computed(() => ({
  labels: dailySales.value.map(d => d.date),
  datasets: [{
    label: chartMode.value === 'revenue' ? 'درآمد (تومان)' : 'تعداد فروش',
    data: dailySales.value.map(d => chartMode.value === 'revenue' ? d.revenue : d.qty),
    borderColor: '#3b82f6',
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    fill: true,
    tension: 0.35,
    pointRadius: 3,
  }],
}))

const lineChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: (ctx) => {
          const v = ctx.parsed.y
          return chartMode.value === 'revenue'
            ? new Intl.NumberFormat('fa-IR').format(v) + ' ت'
            : new Intl.NumberFormat('fa-IR').format(v) + ' عدد'
        }
      }
    }
  },
  scales: {
    y: { beginAtZero: true }
  }
}
const route = useRoute()
const store = useAdmin()
const checkPermission = store.checkPermission

const campaignId = route.params.id
const loading = ref(true)
const campaign = ref({})
const report = ref({
  total_products: 0,
  sold_products: 0,
  total_qty: 0,
  total_revenue: 0,
  items: [],
  by_source: [],
})
const search = ref('')

const filteredItems = computed(() => {
  if (!search.value) return report.value.items
  const q = search.value.toLowerCase()
  return report.value.items.filter(i => (i.title || '').toLowerCase().includes(q))
})

function sourceLabel(s) {
  return { manual: 'دستی', by_category: 'از دسته', by_product: 'از محصول' }[s] || s
}
function sourceIcon(s) {
  return { manual: 'bi-hand-index', by_category: 'bi-diagram-3', by_product: 'bi-box' }[s] || 'bi-circle'
}
function formatNumber(n) {
  return new Intl.NumberFormat('fa-IR').format(n || 0)
}
function formatPrice(n) {
  return new Intl.NumberFormat('fa-IR').format(Math.round(n || 0)) + ' ت'
}
function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('fa-IR', { year: 'numeric', month: '2-digit', day: '2-digit' })
}

onMounted(async () => {
  try {
    const { data } = await axios.get(`/discount-campaigns/${campaignId}/report`)
    campaign.value = data.campaign
    report.value = data.report
  } catch (e) {
    toast.error('خطا در بارگذاری گزارش')
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.stat-card {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #fff;
  border: 1px solid #e9ecef;
  border-radius: 12px;
  padding: 14px;
  height: 100%;
}

.stat-icon {
  width: 46px;
  height: 46px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  flex-shrink: 0;
}

.stat-label {
  font-size: 0.78rem;
  color: #6c757d;
}

.stat-value {
  font-size: 1.15rem;
  font-weight: 700;
  color: #2d3436;
}

.source-card {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 10px 12px;
}

.source-name {
  font-weight: 600;
  color: #2d3436;
  font-size: 0.9rem;
}

.source-stats {
  display: flex;
  justify-content: space-between;
  font-size: 0.82rem;
  color: #475569;
  margin-top: 4px;
}

.thumb {
  width: 36px;
  height: 36px;
  object-fit: cover;
  border-radius: 6px;
}

.source-badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  background: #eff6ff;
  color: #1d4ed8;
  padding: 2px 8px;
  border-radius: 10px;
  font-size: .72rem;
  font-weight: 600;
}

.discount-badge {
  display: inline-block;
  background: #fef3c7;
  color: #b45309;
  padding: 2px 8px;
  border-radius: 10px;
  font-size: .75rem;
  font-weight: 700;
}
</style>