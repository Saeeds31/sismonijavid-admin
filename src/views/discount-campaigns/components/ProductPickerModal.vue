<template>
  <Modal
    v-if="modelValue"
    id="detailModal"
    @closeModal="close"
    title="افزودن محصول"
  >
    <!-- جستجو -->
    <div class="search-wrapper mb-2">
      <i class="bi bi-search search-icon"></i>
      <input
        v-model="search"
        class="form-control search-input"
        placeholder="جستجو بر اساس عنوان، کد یا بارکد..."
        @input="doSearch"
      />
      <button
        v-if="search"
        class="btn btn-sm btn-light clear-btn"
        @click="search = ''; doSearch()"
      >
        <i class="bi bi-x-lg"></i>
      </button>
    </div>

    <!-- لیست -->
    <div v-if="loading" class="text-center py-4">
      <div class="spinner-border text-primary"></div>
    </div>

    <div v-else-if="!results.length" class="text-center py-4 text-muted">
      <i class="bi bi-inbox fs-1 d-block mb-2"></i>
      <p class="mb-0">محصولی یافت نشد</p>
    </div>

    <div v-else class="picker-list">
      <div
        v-for="p in results"
        :key="p.id"
        class="picker-item"
        :class="{
          'is-selected': isSelected(p.id),
          'is-disabled': alreadyAdded(p.id)
        }"
        @click="!alreadyAdded(p.id) && toggle(p)"
      >
        <input
          type="checkbox"
          class="form-check-input flex-shrink-0"
          :checked="isSelected(p.id)"
          :disabled="alreadyAdded(p.id)"
          @click.stop
          @change="toggle(p)"
        />

        <img :src="mainImage(p.main_image)" class="picker-thumb" />

        <div class="flex-grow-1 min-w-0">
          <div class="picker-title">{{ p.title }}</div>
          <div class="picker-meta">
            #{{ p.id }} • {{ formatPrice(p.price) }}
            <span class="stock-badge" :class="{ 'out': p.stock <= 0 }">
              موجودی: {{ p.stock }}
            </span>
          </div>
        </div>

        <span v-if="alreadyAdded(p.id)" class="already-badge">
          <i class="bi bi-check2-all"></i> اضافه شده
        </span>
        <i
          v-else
          class="bi fs-5"
          :class="isSelected(p.id) ? 'bi-check-circle-fill text-success' : 'bi-circle text-muted'"
        ></i>
      </div>
    </div>

    <!-- نوار پایین -->
    <div class="modal-footer-bar">
      <div class="selected-info">
        <template v-if="selectedMap.size">
          <span class="count-badge">{{ selectedMap.size }}</span>
          <span class="ms-2">محصول انتخاب شده</span>
          <button class="btn btn-sm btn-link text-danger ms-2" @click="clearSelection">
            پاک کردن
          </button>
        </template>
        <span v-else class="text-muted small">
          برای انتخاب، روی محصولات کلیک کنید
        </span>
      </div>
      <div class="d-flex gap-2">
        <button class="btn btn-outline-secondary" @click="close">انصراف</button>
        <button
          class="btn btn-success"
          :disabled="!selectedMap.size"
          @click="confirm"
        >
          <i class="bi bi-plus-circle"></i>
          افزودن {{ selectedMap.size || '' }} محصول
        </button>
      </div>
    </div>
  </Modal>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import axios from 'axios'
import Modal from '@/components/shared/modal.vue'

const props = defineProps({
  modelValue: Boolean,
  existingIds: { type: Array, default: () => [] },
})
const emit = defineEmits(['update:modelValue', 'select'])

const baseImageAddress = window.baseImageAddress
const mainImage = (path) => `${baseImageAddress}${path}`

const search = ref('')
const results = ref([])
const loading = ref(false)

// ✅ Map پایدار از محصولات انتخاب‌شده — مستقل از نتایج سرچ فعلی
const selectedMap = ref(new Map())

let timer = null

const selectedIds = computed(() => Array.from(selectedMap.value.keys()))
const selectedCount = computed(() => selectedMap.value.size)

function isSelected(id) { return selectedMap.value.has(id) }
function alreadyAdded(id) { return props.existingIds.includes(id) }

function toggle(product) {
  if (alreadyAdded(product.id)) return
  if (selectedMap.value.has(product.id)) {
    selectedMap.value.delete(product.id)
  } else {
    selectedMap.value.set(product.id, product)
  }
  // برای واکنش‌پذیری Vue روی Map، یک trigger:
  selectedMap.value = new Map(selectedMap.value)
}

function clearSelection() {
  selectedMap.value = new Map()
}

watch(() => props.modelValue, (open) => {
  if (open) {
    selectedMap.value = new Map()   // ریست کامل
    search.value = ''
    doSearch()
  }
})

function doSearch() {
  clearTimeout(timer)
  loading.value = true
  timer = setTimeout(async () => {
    try {
      const { data } = await axios.get('/discount-campaigns/search/products', {
        params: { q: search.value },
      })
      results.value = data.data
    } finally {
      loading.value = false
    }
  }, 300)
}

function close() {
  emit('update:modelValue', false)
}

function confirm() {
  // ✅ همه‌ی انتخاب‌شده‌ها، حتی اونایی که توی سرچ فعلی نیستن
  const items = Array.from(selectedMap.value.values())
  if (!items.length) return
  emit('select', items)
  emit('update:modelValue', false)
}

function formatPrice(n) {
  return new Intl.NumberFormat('fa-IR').format(Math.round(n || 0)) + ' ت'
}
</script>

<style scoped>
.search-wrapper { position: relative; }
.search-icon {
  position: absolute; right: 12px; top: 50%;
  transform: translateY(-50%); color: #94a3b8;
  font-size: 0.95rem; pointer-events: none;
}
.search-input { padding-right: 38px; padding-left: 38px; border-radius: 10px; }
.clear-btn {
  position: absolute; left: 6px; top: 50%;
  transform: translateY(-50%); padding: 2px 6px;
}

.picker-list {
  display: flex; flex-direction: column; gap: 6px;
  max-height: 55vh; overflow-y: auto;
  padding-left: 2px; padding-right: 2px;
}
.picker-item {
  display: flex; align-items: center; gap: 10px;
  padding: 10px; border-radius: 10px;
  border: 1px solid #e5e7eb; cursor: pointer;
  transition: all 0.15s ease; background: #fff;
}
.picker-item:hover:not(.is-disabled) { background: #f8fafc; border-color: #cbd5e1; }
.picker-item.is-selected {
  background: #eff6ff; border-color: #3b82f6;
  box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.1);
}
.picker-item.is-disabled {
  opacity: 0.65; cursor: not-allowed; background: #f8fafc;
}
.picker-thumb {
  width: 44px; height: 44px; object-fit: cover;
  border-radius: 8px; flex-shrink: 0; background: #f1f5f9;
}
.min-w-0 { min-width: 0; }
.picker-title {
  font-weight: 600; font-size: 0.9rem; color: #1e293b;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.picker-meta {
  font-size: 0.78rem; color: #64748b; margin-top: 2px;
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
}
.stock-badge {
  background: #f0fdf4; color: #15803d;
  padding: 1px 8px; border-radius: 10px; font-weight: 600;
}
.stock-badge.out { background: #fef2f2; color: #b91c1c; }
.already-badge {
  background: #f1f5f9; color: #64748b;
  padding: 3px 10px; border-radius: 20px;
  font-size: 0.72rem; font-weight: 600; white-space: nowrap;
}

.modal-footer-bar {
  display: flex; align-items: center; justify-content: space-between;
  gap: 12px; padding: 12px 0 0; margin-top: 12px;
  border-top: 1px solid #e5e7eb; flex-wrap: wrap;
}
.selected-info {
  display: flex; align-items: center; gap: 4px;
  font-size: 0.85rem; color: #334155;
}
.count-badge {
  display: inline-flex; align-items: center; justify-content: center;
  background: linear-gradient(135deg, #3b82f6, #2563eb);
  color: #fff; font-size: 0.78rem; font-weight: 700;
  padding: 2px 10px; border-radius: 20px; min-width: 28px;
}

@media (max-width: 575.98px) {
  .modal-footer-bar { flex-direction: column; align-items: stretch; }
  .modal-footer-bar .d-flex { justify-content: stretch; }
  .modal-footer-bar .d-flex .btn { flex: 1; }
  .already-badge { display: none; }
}
</style>