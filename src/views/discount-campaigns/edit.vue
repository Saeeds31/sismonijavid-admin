<template>
  <div class="container mt-4" v-if="checkPermission(['discountcampaign_edit'])">
    <div class="d-flex justify-content-between align-items-center mb-2">
      <h3 class="p-2 mb-0">
        <i class="bi bi-pen"></i> ویرایش کمپین
      </h3>
      <router-link :to="`/discount-campaigns/${campaignId}/report`" class="btn btn-outline-info">
        <i class="bi bi-graph-up-arrow"></i> گزارش فروش
      </router-link>
    </div>

    <div v-if="loading" class="text-center py-5">
      <div class="spinner-border text-primary"></div>
    </div>

    <b-form v-else @submit.prevent="saveMeta">
      <!-- متادیتا -->
      <b-card class="mb-3">
        <b-row>
          <b-col cols="12" md="6">
            <b-form-group label="عنوان کمپین">
              <b-form-input v-model="form.title" />
            </b-form-group>
          </b-col>
          <b-col cols="6" md="3">
            <b-form-group label="تاریخ شروع">
              <b-form-input type="datetime-local" v-model="form.start_at" />
            </b-form-group>
          </b-col>
          <b-col cols="6" md="3">
            <b-form-group label="تاریخ پایان">
              <b-form-input type="datetime-local" v-model="form.end_at" />
            </b-form-group>
          </b-col>
          <b-col cols="12" md="3">
            <b-form-group label="وضعیت">
              <select v-model="form.status" class="form-select">
                <option value="draft">پیش‌نویس</option>
                <option value="active">فعال</option>
                <option value="paused">متوقف</option>
                <option value="finished">پایان‌یافته</option>
                <option value="canceled">لغو‌شده</option>
              </select>
            </b-form-group>
          </b-col>
          <b-col cols="12" md="3">
            <b-form-group label="اعمال روی تنوع‌ها">
              <b-form-checkbox v-model="form.apply_to_variants" switch>
                روی تنوع‌ها
              </b-form-checkbox>
            </b-form-group>
          </b-col>
          <b-col cols="12" md="6">
            <b-form-group label="توضیحات">
              <b-form-textarea v-model="form.description" rows="2" />
            </b-form-group>
          </b-col>
        </b-row>
        <b-button type="submit" variant="primary" size="sm">
          <i class="bi bi-save2"></i> ذخیره متادیتا
        </b-button>
      </b-card>

      <!-- محصولات -->
      <b-card class="mb-3">
        <template #header>
          <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
            <span>
              <i class="bi bi-box-seam"></i>
              محصولات
              <span class="count-badge ms-1">{{ products.length }}</span>
            </span>
            <div class="d-flex gap-2 flex-wrap">
              <b-button size="sm" variant="outline-primary" @click="showCategoryPicker = true">
                <i class="bi bi-diagram-3"></i> افزودن از دسته
              </b-button>
              <b-button size="sm" variant="outline-success" @click="showProductPicker = true">
                <i class="bi bi-plus-circle"></i> افزودن محصول
              </b-button>
            </div>
          </div>
        </template>

        <!-- ویرایش گروهی -->
        <div v-if="products.length" class="bulk-bar mb-3">
          <div class="row g-2 align-items-center">
            <div class="col-auto">
              <input type="checkbox" class="form-check-input" :checked="allSelected"
                @change="toggleSelectAll($event.target.checked)" />
              <span class="small ms-1">انتخاب همه</span>
            </div>
            <div class="col-6 col-md-2">
              <select v-model="bulk.type" class="form-select form-select-sm">
                <option value="percent">درصد</option>
                <option value="fixed">مبلغ ثابت</option>
              </select>
            </div>
            <div class="col-6 col-md-2">
              <input v-model.number="bulk.value" type="number" class="form-control form-control-sm" />
            </div>
            <div class="col-auto">
              <b-button size="sm" variant="primary" @click="applyBulk" :disabled="!selectedCount">
                اعمال به {{ selectedCount }}
              </b-button>
            </div>
            <div class="col-auto ms-auto">
              <b-button size="sm" variant="outline-danger" @click="removeSelected" :disabled="!selectedCount">
                <i class="bi bi-trash"></i> حذف از کمپین
              </b-button>
            </div>
          </div>
        </div>

        <div v-if="!products.length" class="text-center py-5 text-muted">
          <i class="bi bi-inbox fs-1 d-block mb-2"></i>
          <p>هنوز محصولی در این کمپین نیست</p>
        </div>

        <div v-else class="product-list">
          <ProductRow v-for="p in products" :key="p.id" :model="p" @remove="removeProduct" />
        </div>

        <div v-if="hasChanges" class="mt-3">
          <b-button variant="success" @click="saveDiscounts" :disabled="saving">
            <i class="bi bi-check2-circle"></i>
            {{ saving ? 'در حال ذخیره...' : 'ذخیره تغییرات تخفیف' }}
          </b-button>
        </div>
      </b-card>
    </b-form>

    <ProductPickerModal v-model="showProductPicker" :existing-ids="products.map(p => p.id)" @select="addManyProducts" />
    <CategoryPickerModal v-model="showCategoryPicker" @commit="addFromCategory" />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import axios from 'axios'
import { toast } from 'vue3-toastify'
import { useAdmin } from '@/stores/modules/admin'
import ProductRow from './components/ProductRow.vue'
import ProductPickerModal from './components/ProductPickerModal.vue'
import CategoryPickerModal from './components/CategoryPickerModal.vue'

const route = useRoute()
const router = useRouter()
const store = useAdmin()
const checkPermission = store.checkPermission

const campaignId = route.params.id
const loading = ref(true)
const saving = ref(false)
const form = reactive({
  title: '',
  description: '',
  start_at: '',
  end_at: '',
  status: 'draft',
  apply_to_variants: true,
})
const products = ref([])  // [{id, title, price, main_image, discount_type, discount_value, source, source_category_id, _original, _selected}]

const showProductPicker = ref(false)
const showCategoryPicker = ref(false)

const bulk = reactive({ type: 'percent', value: 0 })
const selectedCount = computed(() => products.value.filter(p => p._selected).length)
const allSelected = computed(
  () => products.value.length > 0 && products.value.every(p => p._selected)
)
async function addManyProducts(items) {
  const newItems = items
    .filter(p => !products.value.find(x => x.id === p.id))
    .map(p => ({
      ...p,
      _selected: false,
      discount_type: 'percent',
      discount_value: 0,
      source: 'manual',
      source_category_id: null,
    }))
  if (!newItems.length) return
  showProductPicker.value = false
  await applyNewItems(newItems)   // همون تابع قبلی که به API می‌زنه
}
const hasChanges = computed(() =>
  products.value.some(p =>
    p._original &&
    (p._original.discount_type !== p.discount_type ||
      p._original.discount_value !== p.discount_value)
  )
)

function toggleSelectAll(v) {
  products.value.forEach(p => (p._selected = !!v))
}
function applyBulk() {
  if (!bulk.value || bulk.value <= 0) return toast.warning('مقدار را وارد کنید')
  products.value.filter(p => p._selected).forEach(p => {
    p.discount_type = bulk.type
    p.discount_value = bulk.value
  })
}
function removeSelected() {
  const ids = products.value.filter(p => p._selected).map(p => p.id)
  if (!ids.length) return
  removeMany(ids)
}

async function removeProduct(id) { removeMany([id]) }

async function removeMany(ids) {
  try {
    await axios.delete(`/discount-campaigns/${campaignId}/products`, {
      data: { product_ids: ids },
    })
    products.value = products.value.filter(p => !ids.includes(p.id))
    toast.success('حذف شد')
  } catch (e) {
    toast.error('خطا در حذف')
  }
}

function addProduct(p) {
  if (products.value.find(x => x.id === p.id)) return toast.warning('قبلاً اضافه شده')
  const item = {
    ...p,
    _selected: false,
    discount_type: 'percent',
    discount_value: 0,
    source: 'manual',
    source_category_id: null,
  }
  showProductPicker.value = false
  applyNewItems([item])
}

function addFromCategory(list) {
  const newItems = list
    .filter(p => !products.value.find(x => x.id === p.id))
    .map(p => ({
      id: p.id,
      title: p.title,
      price: p.price,
      main_image: p.main_image,
      _selected: false,
      discount_type: p.discount_type,
      discount_value: p.discount_value,
      source: 'by_category',
      source_category_id: p.source_category_id,
    }))
  if (newItems.length) applyNewItems(newItems)
}

async function applyNewItems(items) {
  try {
    await axios.post(`/discount-campaigns/${campaignId}/products`, {
      items: items.map(p => ({
        product_id: p.id,
        discount_type: p.discount_type,
        discount_value: p.discount_value,
        source: p.source,
        source_category_id: p.source_category_id,
      })),
    })
    items.forEach(p => {
      p._original = { discount_type: p.discount_type, discount_value: p.discount_value }
      products.value.push(p)
    })
    toast.success(`${items.length} محصول اضافه شد`)
  } catch (e) {
    toast.error('خطا در افزودن')
  }
}

async function saveMeta() {
  try {
    await axios.put(`/discount-campaigns/${campaignId}`, form)
    toast.success('متادیتا ذخیره شد')
  } catch (e) {
    toast.error('خطا')
  }
}

async function saveDiscounts() {
  const changed = products.value.filter(p =>
    p._original &&
    (p._original.discount_type !== p.discount_type ||
      p._original.discount_value !== p.discount_value)
  )
  if (!changed.length) return

  saving.value = true
  try {
    await axios.patch(`/discount-campaigns/${campaignId}/bulk-discount`, {
      product_ids: changed.map(p => p.id),
      discount_type: changed[0].discount_type,
      discount_value: changed[0].discount_value,
    })
    // برای سادگی، همه رو یکسان فرض نکن — تک‌تک بفرست اگه مقادیر متفاوت‌اند
    for (const p of changed) {
      await axios.patch(`/discount-campaigns/${campaignId}/products/${p.id}`, {
        discount_type: p.discount_type,
        discount_value: p.discount_value,
      })
    }
    changed.forEach(p => {
      p._original = { discount_type: p.discount_type, discount_value: p.discount_value }
    })
    toast.success('تغییرات ذخیره شد')
  } catch (e) {
    toast.error('خطا در ذخیره')
  } finally {
    saving.value = false
  }
}

function toLocalInput(d) {
  if (!d) return ''
  const date = new Date(d)
  const tz = date.getTimezoneOffset() * 60000
  return new Date(date - tz).toISOString().slice(0, 16)
}

onMounted(async () => {
  try {
    const { data } = await axios.get(`/discount-campaigns/${campaignId}`)
    const c = data.data
    form.title = c.title
    form.description = c.description || ''
    form.start_at = toLocalInput(c.start_at)
    form.end_at = toLocalInput(c.end_at)
    form.status = c.status
    form.apply_to_variants = !!c.apply_to_variants

    products.value = (c.discountcampaign_products || []).map(cp => ({
      id: cp.product.id,
      title: cp.product.title,
      price: cp.product.price,
      main_image: cp.product.main_image,
      discount_type: cp.discount_type,
      discount_value: cp.discount_value,
      source: cp.source,
      source_category_id: cp.source_category_id,
      _selected: false,
      _original: {
        discount_type: cp.discount_type,
        discount_value: cp.discount_value,
      },
    }))
  } catch (e) {
    toast.error('خطا در بارگذاری')
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.count-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #dbeafe, #bfdbfe);
  color: #1d4ed8;
  font-size: 0.75rem;
  font-weight: 700;
  padding: 2px 10px;
  border-radius: 20px;
  min-width: 28px;
}

.bulk-bar {
  background: #f8f9fc;
  border: 1px dashed #cbd5e1;
  border-radius: 10px;
  padding: 10px 12px;
}

.product-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
</style>