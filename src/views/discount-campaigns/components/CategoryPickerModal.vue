<template>
  <Modal v-if="modelValue" id="detailModal" @closeModal="() => $emit('update:modelValue', $event)"
    title="افزودن از دسته‌بندی">

    <!-- مرحله ۱: انتخاب دسته -->
    <div v-if="!preview.length">
      <b-form-group label="دسته‌ها">
        <Treeselect :multiple="true" v-model="categoryIds" :normalizer="normalizer" :options="parentOptions"
          placeholder="انتخاب دسته" />
      </b-form-group>
      <b-form-checkbox v-model="includeChildren">شامل زیردسته‌ها</b-form-checkbox>

      <div class="d-flex justify-content-between align-items-center mt-3">
        <span class="small text-muted" v-if="!categoryIds.length">حداقل یک دسته انتخاب کنید</span>
        <b-button variant="primary" @click="loadPreview" :disabled="!categoryIds.length || loading">
          <span v-if="loading" class="spinner-border spinner-border-sm me-1"></span>
          پیش‌نمایش محصولات
        </b-button>
      </div>
    </div>

    <!-- مرحله ۲: انتخاب محصولات -->
    <div v-else>
      <div class="d-flex justify-content-between align-items-center mb-2">
        <b-button size="sm" variant="link" @click="reset">
          <i class="bi bi-arrow-right"></i> بازگشت
        </b-button>
        <span class="small">{{ selectedCount }} از {{ preview.length }} انتخاب شده</span>
      </div>

      <div class="row g-2 mb-3">
        <div class="col-5 col-md-3">
          <select v-model="bulkDiscount.type" class="form-select form-select-sm">
            <option value="percent">درصد</option>
            <option value="fixed">مبلغ ثابت</option>
          </select>
        </div>
        <div class="col-5 col-md-3">
          <input v-model.number="bulkDiscount.value" type="number" class="form-control form-control-sm"
            placeholder="مقدار" />
        </div>
        <div class="col-auto">
          <b-button size="sm" variant="outline-primary" @click="applyToAll">اعمال به همه</b-button>
        </div>
      </div>

      <div class="picker-list" style="max-height: 400px; overflow-y: auto">
        <div v-for="p in preview" :key="p.id" class="picker-item">
          <input type="checkbox" class="form-check-input" v-model="p._checked" />
          <img :src="mainImage(p.main_image)" class="picker-thumb" @error="onImgError" />
          <div class="flex-grow-1">
            <div class="fw-semibold">{{ p.title }}</div>
            <div class="small text-muted">#{{ p.id }} • {{ formatPrice(p.price) }}</div>
          </div>
          <div class="d-flex gap-1">
            <select v-model="p.discount_type" class="form-select form-select-sm" style="width: 90px">
              <option value="percent">%</option>
              <option value="fixed">تومان</option>
            </select>
            <input v-model.number="p.discount_value" type="number" class="form-control form-control-sm"
              style="width: 90px" />
          </div>
        </div>
      </div>

      <b-button class="mt-3 w-100" variant="success" @click="commit" :disabled="!selectedCount">
        افزودن {{ selectedCount }} محصول به کمپین
      </b-button>
    </div>
  </Modal>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import axios from 'axios'
import Treeselect from 'vue3-treeselect'
import 'vue3-treeselect/dist/vue3-treeselect.css'
import Modal from "@/components/shared/modal.vue";

const props = defineProps({ modelValue: Boolean })
const emit = defineEmits(['update:modelValue', 'commit'])

const categoryIds = ref([])
const includeChildren = ref(true)
const preview = ref([])
const loading = ref(false)
const parentOptions = ref([])
const bulkDiscount = ref({ type: 'percent', value: 0 })
const normalizer = node => ({ id: node.id, label: node.title, children: node.all_children })
const baseImageAddress = window.baseImageAddress
function mainImage(path) {
  return `${baseImageAddress}${path}`
}
const selectedCount = computed(() => preview.value.filter(p => p._checked).length)

async function loadPreview() {
  loading.value = true
  try {
    const { data } = await axios.post('/discount-campaigns/preview-category', {
      category_ids: categoryIds.value,
      include_children: includeChildren.value,
    })
    preview.value = data.data.map(p => ({
      ...p,
      _checked: true,
      discount_type: bulkDiscount.value.type,
      discount_value: bulkDiscount.value.value,
      source_category_id: categoryIds.value[0] || null,
    }))
  } finally {
    loading.value = false
  }
}

function applyToAll() {
  preview.value.forEach(p => {
    p.discount_type = bulkDiscount.value.type
    p.discount_value = bulkDiscount.value.value
  })
}

function commit() {
  const chosen = preview.value.filter(p => p._checked && p.discount_value > 0)
  emit('commit', chosen)
  reset()
  emit('update:modelValue', false)
}

function reset() {
  preview.value = []
  categoryIds.value = []
}

function formatPrice(n) {
  return new Intl.NumberFormat('fa-IR').format(Math.round(n || 0)) + ' ت'
}
function onImgError(e) { e.target.src = placeholder }

onMounted(async () => {
  try {
    const { data } = await axios.get('/categories')
    parentOptions.value = data.data
  } catch (e) { /* noop */ }
})
</script>

<style scoped>
.picker-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.picker-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px;
  border-radius: 8px;
  border: 1px solid #eee;
}

.picker-thumb {
  width: 40px;
  height: 40px;
  object-fit: cover;
  border-radius: 6px;
}
</style>