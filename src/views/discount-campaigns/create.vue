<template>
  <div class="container mt-4" v-if="checkPermission(['discountcampaign_store'])">
    <h3 class="p-2">
      <i class="bi bi-tags-fill"></i> ایجاد کمپین تخفیفی
    </h3>

    <b-form @submit.prevent="submitForm">
      <!-- متادیتا -->
      <b-card class="mb-3">
        <b-row>
          <b-col cols="12" md="6">
            <b-form-group label="عنوان کمپین">
              <b-form-input v-model="form.title" placeholder="جشنواره پاییزه" />
              <small class="text-danger" v-if="errors.title">{{ errors.title[0] }}</small>
            </b-form-group>
          </b-col>
          <b-col cols="12" md="6">
            <sluger v-model="form.slug" label="اسلاگ" :error="errors.slug" />
          </b-col>
          <b-col cols="6" md="3">
            <b-form-group label="تاریخ شروع">
              <date-picker type="datetime" display-format="jYYYY/jMM/jDD HH:mm" placeholder="از تاریخ"
                format="YYYY-MM-DD HH:mm" v-model="form.start_at"></date-picker>
            </b-form-group>
          </b-col>
          <b-col cols="6" md="3">
            <b-form-group label="تاریخ پایان">
              <date-picker type="datetime" display-format="jYYYY/jMM/jDD HH:mm" placeholder="از تاریخ"
                format="YYYY-MM-DD HH:mm" v-model="form.end_at"></date-picker>
              <small class="text-danger" v-if="errors.end_at">{{ errors.end_at[0] }}</small>
            </b-form-group>
          </b-col>
          <b-col cols="12" md="3">
            <b-form-group label="وضعیت">
              <select v-model="form.status" class="form-select">
                <option value="draft">پیش‌نویس</option>
                <option value="active">فعال</option>
              </select>
            </b-form-group>
          </b-col>
          <b-col cols="12" md="3">
            <b-form-group label="اعمال روی تنوع‌ها">
              <b-form-checkbox v-model="form.apply_to_variants" switch>
                روی تنوع‌ها هم اعمال شود
              </b-form-checkbox>
            </b-form-group>
          </b-col>
          <b-col cols="12">
            <b-form-group label="توضیحات">
              <Editor v-model="form.description" />
            </b-form-group>
          </b-col>
        </b-row>
      </b-card>

      <!-- سبد محصولات -->
      <b-card class="mb-3">
        <template #header>
          <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
            <span>
              <i class="bi bi-box-seam"></i>
              محصولات کمپین
              <span class="count-badge ms-1">{{ selectedProducts.length }}</span>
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
        <div v-if="selectedProducts.length" class="bulk-bar mb-3">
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
              <input v-model.number="bulk.value" type="number" class="form-control form-control-sm"
                placeholder="مقدار" />
            </div>
            <div class="col-auto">
              <b-button size="sm" variant="primary" @click="applyBulk" :disabled="!selectedCount">
                اعمال به {{ selectedCount }}
              </b-button>
            </div>
            <div class="col-auto ms-auto">
              <b-button size="sm" variant="outline-danger" @click="removeSelected" :disabled="!selectedCount">
                <i class="bi bi-trash"></i> حذف انتخاب‌شده‌ها
              </b-button>
            </div>
          </div>
        </div>

        <div v-if="!selectedProducts.length" class="text-center py-5 text-muted">
          <i class="bi bi-inbox fs-1 d-block mb-2"></i>
          <p>هنوز محصولی اضافه نشده</p>
        </div>

        <div v-else class="product-list">
          <ProductRow v-for="p in selectedProducts" :key="p.id" :model="p" @remove="removeProduct" />
        </div>
      </b-card>

      <b-button type="submit" variant="primary" :disabled="loading || !selectedProducts.length" class="w-100 mb-4">
        <i class="bi bi-save2"></i>
        {{ loading ? 'در حال ذخیره...' : 'ذخیره و اعمال کمپین' }}
      </b-button>
    </b-form>

    <ProductPickerModal v-model="showProductPicker" :existing-ids="selectedProducts.map(p => p.id)"
      @select="addManyProducts" />
    <CategoryPickerModal v-model="showCategoryPicker" @commit="addFromCategory" />
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import axios from 'axios'
import { toast } from 'vue3-toastify'
import sluger from '@/components/shared/sluger.vue'
import { displayError } from '@/composable/useError'
import { useAdmin } from '@/stores/modules/admin'
import ProductPickerModal from './components/ProductPickerModal.vue'
import CategoryPickerModal from './components/CategoryPickerModal.vue'
import ProductRow from './components/ProductRow.vue'
import Editor from '@/components/shared/Editor.vue'
import { checkConflicts, showConflictModal } from '@/composable/useCampaignConflict'

const store = useAdmin()
const checkPermission = store.checkPermission

const form = reactive({
  title: '',
  slug: '',
  description: '',
  start_at: '',
  end_at: '',
  status: 'draft',
  apply_to_variants: true,
})
const errors = reactive({})
const loading = ref(false)
const selectedProducts = ref([])

const showProductPicker = ref(false)
const showCategoryPicker = ref(false)

const bulk = reactive({ type: 'percent', value: 0 })
const selectedCount = computed(() => selectedProducts.value.filter(p => p._selected).length)
const allSelected = computed(
  () => selectedProducts.value.length > 0 && selectedProducts.value.every(p => p._selected)
)
function addManyProducts(items) {
  let added = 0
  items.forEach(p => {
    if (selectedProducts.value.find(x => x.id === p.id)) return
    selectedProducts.value.push({
      ...p,
      _selected: false,
      discount_type: 'percent',
      discount_value: 0,
      source: 'manual',
      source_category_id: null,
    })
    added++
  })
  showProductPicker.value = false
  if (added) toast.success(`${added} محصول اضافه شد`)
}
function toggleSelectAll(v) {
  selectedProducts.value.forEach(p => (p._selected = !!v))
}
function applyBulk() {
  if (!bulk.value || bulk.value <= 0) return toast.warning('مقدار را وارد کنید')
  selectedProducts.value.filter(p => p._selected).forEach(p => {
    p.discount_type = bulk.type
    p.discount_value = bulk.value
  })
  toast.success('اعمال شد')
}
function removeSelected() {
  selectedProducts.value = selectedProducts.value.filter(p => !p._selected)
}

function addProduct(p) {
  if (selectedProducts.value.find(x => x.id === p.id)) return toast.warning('قبلاً اضافه شده')
  selectedProducts.value.push({
    ...p,
    _selected: false,
    discount_type: 'percent',
    discount_value: 0,
    source: 'manual',
    source_category_id: null,
  })
  showProductPicker.value = false
}

function addFromCategory(list) {
  list.forEach(p => {
    if (selectedProducts.value.find(x => x.id === p.id)) return
    selectedProducts.value.push({
      id: p.id,
      title: p.title,
      price: p.price,
      main_image: p.main_image,
      _selected: false,
      discount_type: p.discount_type,
      discount_value: p.discount_value,
      source: 'by_category',
      source_category_id: p.source_category_id,
    })
  })
  toast.success(`${list.length} محصول اضافه شد`)
}

function removeProduct(id) {
  selectedProducts.value = selectedProducts.value.filter(p => p.id !== id)
}

async function submitForm() {
  Object.keys(errors).forEach(k => delete errors[k])
  if (!selectedProducts.value.length) return toast.warning('حداقل یک محصول اضافه کنید')
  const ids = selectedProducts.value.map(p => p.id)
  const conflicts = await checkConflicts(ids)
  if (conflicts.length) {
    await showConflictModal(conflicts)
    // محصولات متضاد رو از سبد حذف کن (اختیاری - می‌تونی نگه داری)
    const conflictIds = conflicts.map(c => c.product_id)
    selectedProducts.value = selectedProducts.value.filter(p => !conflictIds.includes(p.id))
    return
  }
  loading.value = true
  try {
    const { data: campRes } = await axios.post('/discount-campaigns', form)
    const campaignId = campRes.data.id

    const items = selectedProducts.value.map(p => ({
      product_id: p.id,
      discount_type: p.discount_type,
      discount_value: p.discount_value,
      source: p.source,
      source_category_id: p.source_category_id,
    }))
    await axios.post(`/discount-campaigns/${campaignId}/products`, { items })

    toast.success('کمپین با موفقیت ایجاد شد ✅')
    window.location.href = '/discount-campaigns'
  } catch (err) {
    if (err.response?.status === 422) {
      Object.assign(errors, err.response.data.errors || {})
      displayError(err.response.data.errors || {})
    } else {
      toast.error('خطا در ارسال ❌')
    }
  } finally {
    loading.value = false
  }
}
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