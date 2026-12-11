<template>
  <div class="container mt-4" v-if="checkPermission(['discountcampaign_view'])">
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h3 class="p-2 mb-0"><i class="bi bi-bar-chart-line"></i> مقایسه کمپین‌ها</h3>
      <router-link to="/discount-campaigns" class="btn btn-outline-secondary">
        <i class="bi bi-arrow-right"></i> بازگشت
      </router-link>
    </div>

    <b-card class="mb-3">
      <b-form-group label="کمپین‌ها (حداکثر ۵ مورد)">
        <Treeselect
          :multiple="true"
          v-model="selectedIds"
          :options="campaignOptions"
          :normalizer="n => ({ id: n.id, label: `${n.title} (#${n.id})` })"
          :max-height="260"
          placeholder="انتخاب کمپین‌ها"
        />
      </b-form-group>
      <b-button variant="primary" @click="loadCompare" :disabled="!selectedIds.length || loading">
        <i class="bi bi-graph-up-arrow"></i>
        {{ loading ? 'در حال بارگذاری...' : 'مقایسه' }}
      </b-button>
    </b-card>

    <div v-if="compareData">
      <!-- کارت‌های خلاصه -->
      <div class="row g-3 mb-3">
        <div v-for="c in compareData.campaigns" :key="c.id" class="col-12 col-md-6 col-lg-4">
          <b-card class="h-100">
            <div class="fw-bold mb-1">{{ c.title }}</div>
            <div class="text-muted small mb-2">
              <i class="bi bi-calendar"></i>
              {{ formatDate(c.start_at) }} — {{ formatDate(c.end_at) }}
            </div>
            <div class="fs-5 fw-bold text-success">
              {{ formatPrice(c.total_revenue) }}
            </div>
          </b-card>
        </div>
      </div>

      <!-- نمودار مقایسه -->
      <b-card>
        <template #header>
          <span><i class="bi bi-graph-up"></i> روند درآمد روزانه</span>
        </template>
        <div v-if="!compareData.dates.length" class="text-center py-4 text-muted">داده‌ای موجود نیست</div>
        <div v-else style="height: 380px">
          <Line :data="compareChartData" :options="compareChartOptions" />
        </div>
      </b-card>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import axios from 'axios'
import { toast } from 'vue3-toastify'
import Treeselect from 'vue3-treeselect'
import 'vue3-treeselect/dist/vue3-treeselect.css'
import { Line } from 'vue-chartjs'
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, Title, Tooltip, Legend, Filler
} from 'chart.js'
import { useAdmin } from '@/stores/modules/admin'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler)

const store = useAdmin()
const checkPermission = store.checkPermission

const campaignOptions = ref([])
const selectedIds = ref([])
const compareData = ref(null)
const loading = ref(false)

const COLORS = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6']

const compareChartData = computed(() => {
  if (!compareData.value) return { labels: [], datasets: [] }
  const { dates, campaigns, series } = compareData.value
  return {
    labels: dates,
    datasets: campaigns.map((c, i) => ({
      label: c.title,
      data: dates.map(d => series[d]?.[c.id] ?? 0),
      borderColor: COLORS[i % COLORS.length],
      backgroundColor: COLORS[i % COLORS.length] + '20',
      tension: 0.35,
      pointRadius: 2,
      fill: false,
    })),
  }
})

const compareChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  plugins: {
    legend: { position: 'top' },
    tooltip: {
      callbacks: {
        label: (ctx) =>
          `${ctx.dataset.label}: ${new Intl.NumberFormat('fa-IR').format(ctx.parsed.y)} ت`,
      },
    },
  },
  scales: { y: { beginAtZero: true } },
}

async function loadCompare() {
  loading.value = true
  try {
    const { data } = await axios.post('/discount-campaigns/compare', {
      campaign_ids: selectedIds.value,
    })
    compareData.value = data.data
  } catch (e) {
    toast.error('خطا در بارگذاری')
  } finally {
    loading.value = false
  }
}

function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('fa-IR')
}
function formatPrice(n) {
  return new Intl.NumberFormat('fa-IR').format(Math.round(n || 0)) + ' ت'
}

onMounted(async () => {
  const { data } = await axios.get('/discount-campaigns/list/for-compare')
  campaignOptions.value = data.data
})
</script>