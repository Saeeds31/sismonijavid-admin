<template>
  <div class="ai-product container py-4" v-if="checkPermission(['product_update'])">
    <!-- گارد غیرفعال بودن کل صفحه -->
    <div v-if="!aiEnabled" class="alert alert-warning d-flex align-items-center gap-2">
      <i class="bi bi-lock"></i>
      <div>
        <strong>این فیچر برای شما غیرفعال است.</strong>
        برای فعال‌سازی لطفاً با پشتیبانی سایت هماهنگ کنید.
      </div>
    </div>

    <template v-else>
      <!-- هدر -->
      <div class="d-flex align-items-center justify-content-between mb-3">
        <h3 class="m-0 d-flex align-items-center gap-2">
          <i class="bi bi-stars text-primary"></i>
          افزودن محصول به کمک هوش مصنوعی — سیسمونی جاوید
        </h3>
        <button class="btn btn-outline-secondary btn-sm" @click="router.back()">
          <i class="bi bi-arrow-right"></i> بازگشت
        </button>
      </div>

      <div class="row g-4">
        <!-- ================= ستون راست: پرامپت‌ساز ================= -->
        <div class="col-lg-5">
          <!-- پیش‌نمایش شناور بعد از چسباندن JSON -->
          <div v-if="parsedData && !previewDismissed" class="preview-float card mb-3">
            <div class="preview-float-head">
              <span><i class="bi bi-eye"></i> پیش‌نمایش محصول</span>
              <button class="btn-dismiss" @click="previewDismissed = true" title="بستن پیش‌نمایش">
                <i class="bi bi-x-lg"></i>
              </button>
            </div>
            <div class="preview-float-body">
              <div class="p-thumb">
                <img v-if="images[0]" :src="images[0].url" alt="" />
                <i v-else class="bi bi-image"></i>
              </div>
              <div class="p-info">
                <div class="p-title">{{ parsedData.title || '—' }}</div>
                <div class="p-price">
                  <b>{{ fmt(parsedData.final_price || parsedData.price) }}</b>
                  <span>تومان</span>
                  <s v-if="parsedData.price > (parsedData.final_price || parsedData.price)">
                    {{ fmt(parsedData.price) }}
                  </s>
                </div>
                <div class="p-meta">
                  <span v-if="parsedData.stock !== undefined">موجودی: {{ fmt(parsedData.stock) }}</span>
                  <span v-if="parsedData.variants?.length">تنوع: {{ parsedData.variants.length }}</span>
                  <span v-if="parsedData.specifications?.length">مشخصات: {{ parsedData.specifications.length }}</span>
                </div>
                <div v-if="parsedData.category_ids?.length" class="p-cats">
                  <span v-for="id in parsedData.category_ids" :key="id" class="cat-chip">
                    {{ categoryLabel(id) }}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- دکمه بازیابی پیش‌نمایش بعد از بستن -->
          <button v-if="parsedData && previewDismissed" class="btn btn-sm btn-outline-secondary mb-3"
            @click="previewDismissed = false">
            <i class="bi bi-eye"></i> نمایش پیش‌نمایش
          </button>

          <div class="card ai-card">
            <div class="card-header d-flex align-items-center gap-2">
              <i class="bi bi-1-circle-fill text-primary"></i>
              <span>۱) پرامپت را بساز</span>
            </div>
            <div class="card-body">
              <p class="text-muted small mb-3">
                اطلاعات پایه را وارد کن، ویژگی‌ها را انتخاب کن، پرامپت آماده را کپی کن و به هر هوش مصنوعی بده.
                خروجی JSON را در مرحله بعد بچسبان.
              </p>

              <div class="mb-3">
                <label class="form-label">عنوان محصول <span class="text-danger">*</span></label>
                <input v-model="seed.title" class="form-control" placeholder="مثلاً لباس نوزاد، پوشک، کالسکه..." />
              </div>

              <div class="row g-2">
                <div class="col-6 mb-3">
                  <label class="form-label">قیمت پایه (تومان)</label>
                  <input v-model.number="seed.price" type="number" class="form-control" placeholder="250000" />
                  <div v-if="seed.price" class="price-preview">
                    {{ fmt(seed.price) }} تومان
                  </div>
                </div>
                <div class="col-6 mb-3">
                  <label class="form-label">قیمت نهایی / تخفیفی</label>
                  <input v-model.number="seed.final_price" type="number" class="form-control" placeholder="200000" />
                  <div v-if="seed.final_price" class="price-preview">
                    {{ fmt(seed.final_price) }} تومان
                  </div>
                </div>
                <div class="col-6 mb-3">
                  <label class="form-label">موجودی</label>
                  <input v-model.number="seed.stock" type="number" class="form-control" placeholder="10" />
                  <div v-if="seed.stock" class="price-preview">
                    {{ fmt(seed.stock) }} عدد
                  </div>
                </div>
                <div class="col-6 mb-3">
                  <label class="form-label">تاریخ پایان تخفیف</label>
                  <date-picker display-format="jYYYY/jMM/jDD" format="YYYY-MM-DD"
                    placeholder="اختیاری" v-model="seed.discount_end_at" />
                </div>
              </div>

              <div class="mb-3">
                <label class="form-label">دسته‌بندی‌ها (اختیاری)</label>
                <Treeselect v-model="seed.categories" :multiple="true" :options="categoryOptions"
                  :normalizer="categoryNormalizer" placeholder="مثلاً لباس نوزاد، سیسمونی، اسباب‌بازی..." />
              </div>

              <!-- ================= ویژگی‌های محصول ================= -->
              <div class="attributes-section mb-3">
                <label class="form-label">ویژگی‌های محصول (اختیاری)</label>
                <Treeselect v-model="selectedAttributes" :multiple="true" :options="attributes"
                  :normalizer="attributeNormalizer" placeholder="مثلاً رنگ، سایز، جنس..." />

                <template v-for="attributeId in selectedAttributes" :key="attributeId">
                  <div class="attr-values-box mt-2">
                    <label class="attr-values-label">{{ attrName(attributeId) }}</label>
                    <Treeselect :valueFormat="'object'" v-model="attributeValue[attributeId]"
                      :multiple="true" :options="attributeOptionsFor(attributeId)"
                      :normalizer="attributeValuesNormalizer"
                      :placeholder="`انتخاب ${attrName(attributeId)}...`" />
                  </div>
                </template>
              </div>

              <div class="mb-3">
                <label class="form-label">نکات اختصاصی برای AI (اختیاری)</label>
                <textarea v-model="seed.extra_notes" class="form-control" rows="2"
                  placeholder="مثلاً: تأکید کن که مناسب نوزادان ۰ تا ۶ ماه است"></textarea>
              </div>

              <div class="d-grid gap-2 mt-2">
                <button class="btn btn-primary" @click="buildPrompt">
                  <i class="bi bi-magic"></i> ساخت پرامپت
                </button>
                <button class="btn btn-success" @click="onGenerateClick">
                  <i class="bi bi-stars"></i> تولید به کمک AI
                </button>
              </div>

              <template v-if="promptText">
                <div class="prompt-box mt-3">
                  <div class="d-flex justify-content-between align-items-center mb-2">
                    <span class="fw-bold small"><i class="bi bi-robot"></i> پرامپت آماده</span>
                    <button class="btn btn-sm btn-outline-primary" @click="copyPrompt">
                      <i class="bi bi-clipboard"></i> کپی
                    </button>
                  </div>
                  <pre class="prompt-pre">{{ promptText }}</pre>
                </div>
              </template>
            </div>
          </div>
        </div>

        <!-- ================= ستون چپ: JSON + تصاویر + پیش‌نمایش ================= -->
        <div class="col-lg-7">
          <!-- باکس کد JSON -->
          <div class="card ai-card mb-4">
            <div class="card-header d-flex align-items-center gap-2">
              <i class="bi bi-2-circle-fill text-primary"></i>
              <span>۲) خروجی JSON را بچسبان</span>
            </div>
            <div class="card-body">
              <div class="code-box" :class="{ 'has-error': jsonError, 'has-data': parsedData }">
                <div class="code-box-bar">
                  <span class="code-lang">
                    <i class="bi bi-braces"></i> JSON
                  </span>
                  <div class="code-box-actions">
                    <button class="code-btn" @click="pasteFromClipboard"
                      title="چسباندن از کلیپ‌بورد">
                      <i class="bi bi-clipboard-plus"></i>
                    </button>
                    <button class="code-btn" @click="clearJson" title="پاک‌کردن">
                      <i class="bi bi-eraser"></i>
                    </button>
                    <button class="code-btn primary" @click="copyRawJson" title="کپی خروجی">
                      <i class="bi bi-clipboard"></i>
                    </button>
                  </div>
                </div>

                <div class="code-editor">
                  <div class="code-lines" aria-hidden="true">
                    <span v-for="n in lineCount" :key="n">{{ n }}</span>
                  </div>
                  <textarea ref="jsonTextarea" v-model="jsonInput" class="code-textarea"
                    spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off"
                    placeholder='{ "title": "..." }' @input="parseJson"
                    @scroll="syncScroll"></textarea>
                </div>
              </div>

              <div v-if="jsonError" class="alert alert-danger mt-2 py-2 small mb-0">
                <i class="bi bi-exclamation-triangle"></i> {{ jsonError }}
              </div>
              <div v-if="parsedData" class="alert alert-success mt-2 py-2 small mb-0">
                <i class="bi bi-check-circle"></i> JSON معتبر است — پیش‌نمایش در سمت راست.
              </div>
            </div>
          </div>

          <!-- آپلود تصاویر -->
          <div class="card ai-card mb-4">
            <div class="card-header d-flex align-items-center gap-2">
              <i class="bi bi-3-circle-fill text-primary"></i>
              <span>۳) تصاویر محصول</span>
            </div>
            <div class="card-body">
              <div class="upload-box" @click="$refs.fileInput.click()" @dragover.prevent
                @drop.prevent="onDrop">
                <input ref="fileInput" type="file" multiple accept="image/*" hidden @change="onFiles" />
                <i class="bi bi-cloud-arrow-up"></i>
                <p>کلیک یا Drag & Drop (اولین تصویر = تصویر اصلی)</p>
              </div>

              <div v-if="images.length" class="thumbs mt-3">
                <div v-for="(img, i) in images" :key="i" class="thumb" :class="{ main: i === 0 }">
                  <img :src="img.url" />
                  <span v-if="i === 0" class="main-tag">اصلی</span>
                  <i class="bi bi-x remove-thumb" @click="removeImage(i)"></i>
                </div>
              </div>
            </div>
          </div>

          <!-- پیش‌نمایش کامل -->
          <div v-if="preview" class="card ai-card mb-4">
            <div class="card-header d-flex align-items-center gap-2">
              <i class="bi bi-eye text-primary"></i>
              <span>پیش‌نمایش کامل محصول</span>
            </div>
            <div class="card-body preview-body">
              <h5 class="mb-2">{{ preview.title || '—' }}</h5>
              <div class="d-flex align-items-baseline gap-2 mb-2">
                <span class="price-final">{{ fmt(preview.final_price || preview.price) }}</span>
                <span class="text-muted small">تومان</span>
                <span v-if="preview.price > (preview.final_price || preview.price)" class="price-old">
                  {{ fmt(preview.price) }}
                </span>
              </div>
              <div v-if="preview.category_ids?.length" class="d-flex flex-wrap gap-1 mb-2">
                <span v-for="id in preview.category_ids" :key="id"
                  class="badge bg-light text-dark border">
                  {{ categoryLabel(id) }}
                </span>
              </div>
              <div class="small text-muted" v-if="preview.description"
                v-html="truncate(preview.description, 220)"></div>
              <div class="mt-2 small">
                <span v-if="preview.stock !== undefined">
                  موجودی کل: <b>{{ fmt(preview.stock) }}</b>
                </span>
              </div>
              <details v-if="preview.meta_title" class="mt-2 small">
                <summary>سئو</summary>
                <div><b>Slug:</b> {{ preview.slug || '—' }}</div>
                <div><b>Meta Title:</b> {{ preview.meta_title }}</div>
                <div><b>Meta Desc:</b> {{ preview.meta_description }}</div>
              </details>
            </div>
          </div>

          <!-- ================= جدول ترکیب‌ها (قابل ویرایش) ================= -->
          <div v-if="variantRows.length" class="card ai-card mb-4">
            <div class="card-header d-flex align-items-center justify-content-between gap-2">
              <div class="d-flex align-items-center gap-2">
                <i class="bi bi-diagram-3 text-primary"></i>
                <span>ترکیب‌های تنوع ({{ variantRows.length }})</span>
              </div>
              <button v-if="hasOverrides" class="btn btn-sm btn-outline-secondary" @click="resetOverrides"
                title="برگشت به مقادیر پیشنهادی AI">
                <i class="bi bi-arrow-counterclockwise"></i> بازنشانی
              </button>
            </div>
            <div class="card-body p-0">
              <!-- توضیح تقسیم موجودی -->
              <div v-if="stockDistribution && !hasOverrides" class="stock-dist-note">
                <i class="bi bi-info-circle"></i>
                موجودی کل <b>{{ fmt(stockDistribution.total) }}</b> بین
                <b>{{ variantRows.length }}</b> تنوع به‌صورت مساوی تقسیم شد:
                هر تنوع <b>{{ fmt(stockDistribution.perVariant) }}</b> عدد
                <template v-if="stockDistribution.remainder > 0">
                  (و <b>{{ stockDistribution.remainder }}</b> عدد اضافه به تنوع‌های اول)
                </template>
                <span class="edit-hint">— مقادیر جدول قابل ویرایش هستند</span>
              </div>
              <div v-else-if="hasOverrides" class="stock-dist-note edited">
                <i class="bi bi-pencil-square"></i>
                مقادیر جدول به‌صورت دستی ویرایش شده‌اند.
              </div>

              <div class="table-responsive">
                <table class="table table-sm mb-0 variant-table">
                  <thead>
                    <tr>
                      <th v-for="attr in attributesWithValues" :key="attr.id">{{ attr.name }}</th>
                      <th style="min-width: 120px">قیمت (تومان)</th>
                      <th style="min-width: 90px">موجودی</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(row, idx) in variantRows" :key="row.key">
                      <td v-for="(valLabel, ci) in row.labels" :key="ci">
                        <span class="val-chip">{{ valLabel }}</span>
                      </td>
                      <td>
                        <input
                          type="number"
                          class="form-control form-control-sm table-input"
                          :value="row.price"
                          min="0"
                          @input="onPriceInput(row, $event)"
                        />
                        <div class="input-hint">{{ fmt(row.price) }}</div>
                      </td>
                      <td>
                        <input
                          type="number"
                          class="form-control form-control-sm table-input"
                          :value="row.stock"
                          min="0"
                          @input="onStockInput(row, $event)"
                        />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- ذخیره -->
          <div class="d-flex gap-2">
            <button class="btn btn-primary flex-grow-1" :disabled="!canSave || loading" @click="save">
              <span v-if="loading" class="spinner-border spinner-border-sm me-1"></span>
              <i v-else class="bi bi-cloud-check"></i>
              {{ loading ? 'در حال ذخیره...' : 'ذخیره محصول' }}
            </button>
            <button class="btn btn-outline-secondary" :disabled="loading" @click="resetAll">
              <i class="bi bi-arrow-counterclockwise"></i> پاک‌کردن
            </button>
          </div>

          <div v-if="errors.length" class="alert alert-danger mt-3">
            <ul class="mb-0 small">
              <li v-for="(e, i) in errors" :key="i">{{ e }}</li>
            </ul>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import Treeselect from 'vue3-treeselect'
import 'vue3-treeselect/dist/vue3-treeselect.css'
import axios from 'axios'
import { toast } from 'vue3-toastify'
import { useAdmin } from '@/stores/modules/admin'
import moment from 'moment-jalaali'
import DatePicker from 'vue3-persian-datetime-picker'

const router = useRouter()
const store = useAdmin()
const checkPermission = store.checkPermission

/* ==================== گاردهای فیچر ==================== */
const aiEnabled = computed(() => checkPermission(['product_update']))
const aiGenerateEnabled = computed(() => checkPermission(['ai_product_generate']))

/* ==================== STATE ==================== */
const seed = reactive({
  title: '',
  price: null,
  final_price: null,
  stock: null,
  discount_end_at: '',
  categories: [],
  extra_notes: '',
})

const promptText = ref('')
const jsonInput = ref('')
const parsedData = ref(null)
const jsonError = ref('')
const previewDismissed = ref(false)
const jsonTextarea = ref(null)

const categoryOptions = ref([])
const attributes = ref([])
const specification = ref([])

/* ==================== ویژگی‌ها ==================== */
const selectedAttributes = ref([])
const attributeValue = reactive({})

const images = ref([])
const fileInput = ref(null)

const loading = ref(false)
const errors = ref([])

/* ==================== ویرایش دستی جدول ==================== */
// map: key ترکیب → { price, stock }
const variantOverrides = reactive({})

const hasOverrides = computed(() => Object.keys(variantOverrides).length > 0)

/* ==================== HELPERS ==================== */
const fmt = (n) => Number(n || 0).toLocaleString('fa-IR')
const truncate = (s, n) => (s?.length > n ? s.slice(0, n) + '…' : s)

const categoryNormalizer = (node) => ({
  id: node.id,
  label: node.title,
  children: node.all_children,
})
const attributeNormalizer = (node) => ({ id: node.id, label: node.name })
const attributeValuesNormalizer = (node) => ({ id: node.id, label: node.value })

function categoryLabel(id) {
  const found = categoryOptions.value.find((c) => c.id == id)
  return found ? found.title : `#${id}`
}

function attrName(id) {
  const found = attributes.value.find((a) => a.id == id)
  return found ? found.name : 'گزینه‌ها'
}

function attributeOptionsFor(attributeId) {
  const found = attributes.value.find((a) => a.id == attributeId)
  return found ? found.values : []
}

const attributesWithValues = computed(() =>
  selectedAttributes.value
    .map((id) => attributes.value.find((a) => a.id == id))
    .filter((a) => a && attributeValue[a.id]?.length)
)

/* ==================== دکمه تولید به کمک AI ==================== */
function onGenerateClick() {
  if (!aiGenerateEnabled.value) {
    toast.warning('شما به این فیچر دسترسی ندارید. لطفاً با پشتیبانی هماهنگ کنید.')
    return
  }
  toast.info('در حال آماده‌سازی...')
}

/* ==================== Code Box ==================== */
const lineCount = computed(() => {
  const n = (jsonInput.value || '').split('\n').length
  return Math.max(n, 12)
})

function syncScroll(e) {
  const lines = e.target.previousElementSibling
  if (lines) lines.scrollTop = e.target.scrollTop
}

function cleanJsonInput(raw) {
  if (!raw) return ''
  let s = raw

  s = s.replace(/^```json\s*/i, '')
  s = s.replace(/^```\s*/i, '')
  s = s.replace(/```\s*$/i, '')

  s = s.replace(/&#x20;/g, ' ')
  s = s.replace(/&lt;/g, '<')
  s = s.replace(/&gt;/g, '>')
  s = s.replace(/&amp;/g, '&')
  s = s.replace(/&quot;/g, '"')
  s = s.replace(/&#39;/g, "'")

  s = s.replace(/\\(["'\\\/])/g, '$1')
  s = s.replace(/\\n/g, '\n')
  s = s.replace(/\\t/g, '\t')
  s = s.replace(/\\r/g, '')
  s = s.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) =>
    String.fromCharCode(parseInt(hex, 16))
  )

  return s.trim()
}

async function pasteFromClipboard() {
  try {
    const text = await navigator.clipboard.readText()
    jsonInput.value = cleanJsonInput(text)
    parseJson()
    toast.success('از کلیپ‌بورد چسبانده شد ✅')
  } catch (e) {
    toast.error('دسترسی به کلیپ‌بورد نداریم؛ دستی Ctrl+V کن')
  }
}

function clearJson() {
  jsonInput.value = ''
  parsedData.value = null
  jsonError.value = ''
  previewDismissed.value = false
  // پاک‌کردن overrideها
  Object.keys(variantOverrides).forEach((k) => delete variantOverrides[k])
}

async function copyRawJson() {
  try {
    await navigator.clipboard.writeText(jsonInput.value)
    toast.success('JSON کپی شد ✅')
  } catch (e) {
    toast.error('کپی نشد')
  }
}

/* ==================== PROMPT BUILDER ==================== */
function buildPrompt() {
  const base = seed.price ? Number(seed.price) : null
  const final = seed.final_price ? Number(seed.final_price) : null
  const discountPct = base && final ? Math.round((1 - final / base) * 100) : null

  const attrsBlock = attributes.value.map((a) => {
    const vals = (a.values || [])
      .map((v) => `    - id=${v.id} → "${v.value}"`)
      .join('\n')
    return `  * ویژگی "${a.name}" (attribute_id=${a.id}):\n${vals || '    (بدون مقدار)'}`
  }).join('\n')

  const specsBlock = specification.value.map((s) => {
    const vals = (s.values || [])
      .map((v) => `    - id=${v.id} → "${v.value}"`)
      .join('\n')
    return `  * مشخصه "${s.title}" (specification_id=${s.id}):\n${vals || '    (بدون مقدار)'}`
  }).join('\n')

  const catsBlock = categoryOptions.value
    .map((c) => `  - id=${c.id} → "${c.title}"`)
    .join('\n')

  const selectedAttrsBlock = attributesWithValues.value.map((a) => {
    const vals = (attributeValue[a.id] || [])
      .map((v) => `id=${v.id} → "${v.value}"`)
      .join('، ')
    return `  * "${a.name}" (attribute_id=${a.id}): ${vals}`
  }).join('\n')

  const lines = []
  lines.push('تو یک دستیار تولید محتوای محصول برای فروشگاه آنلاین «سیسمونی جاوید» هستی.')
  lines.push('محتوای محصول را به زبان فارسی، رسمی، دقیق و مفید تولید کن.')
  lines.push('')
  lines.push('### اطلاعات پایه:')
  lines.push(`- عنوان: ${seed.title || '(خودت پیشنهاد بده)'}`)
  if (base) lines.push(`- قیمت پایه: ${base} تومان`)
  if (final) lines.push(`- قیمت نهایی: ${final} تومان${discountPct ? ` (${discountPct}% تخفیف)` : ''}`)
  if (seed.stock !== null && seed.stock !== '') lines.push(`- موجودی: ${seed.stock}`)
  if (seed.discount_end_at) lines.push(`- پایان تخفیف: ${seed.discount_end_at} (شمسی)`)
  if (seed.extra_notes) lines.push(`- نکات اختصاصی: ${seed.extra_notes}`)

  lines.push('')
  lines.push('### دسته‌بندی‌های موجود در سیستم (فقط از همین شناسه‌ها برای category_ids استفاده کن):')
  lines.push(catsBlock || '  (هیچ دسته‌ای تعریف نشده)')

  lines.push('')
  lines.push('### ویژگی‌های موجود در سیستم (لیست کامل — فقط برای آگاهی):')
  lines.push(attrsBlock || '  (هیچ ویژگی‌ای تعریف نشده)')
  lines.push('')
  lines.push('### مشخصات موجود در سیستم (فقط از همین شناسه‌ها استفاده کن):')
  lines.push(specsBlock || '  (هیچ مشخصه‌ای تعریف نشده)')

  lines.push('')
  lines.push('### ویژگی‌های انتخاب‌شده توسط ادمین برای این محصول:')
  lines.push(selectedAttrsBlock || '  (هیچ ویژگی‌ای انتخاب نشده — variants را آرایه خالی بگذار)')

  lines.push('')
  lines.push('### قوانین خروجی (بسیار مهم — دقیقاً رعایت کن):')
  lines.push('')
  lines.push('1. خروجی را **فقط و فقط** داخل یک کدبلاک با زبان `json` قرار بده. یعنی:')
  lines.push('')
  lines.push('```json')
  lines.push('{')
  lines.push('  "title": "...",')
  lines.push('  ...')
  lines.push('}')
  lines.push('```')
  lines.push('')
  lines.push('2. **هیچ متن اضافه‌ای** قبل یا بعد از کدبلاک ننویس — نه توضیح، نه مقدمه، نه جمع‌بندی.')
  lines.push('   فقط همان یک کدبلاک ` ```json ... ``` ` و تمام.')
  lines.push('3. **هیچ کاراکتر escape شده‌ای** (مثل \\" یا \\n یا \\u0026 یا &#x20; یا \\< یا \\>) در خروجی نباشد.')
  lines.push('   JSON باید خام و خوانا باشد؛ کاراکترهای فارسی و HTML را مستقیم بنویس.')
  lines.push('4. ساختار دقیقاً مطابق نمونه زیر باشد:')
  lines.push('{')
  lines.push('  "title": "عنوان محصول",')
  lines.push('  "slug": "english-or-transliterated-slug",')
  lines.push('  "price": 250000,')
  lines.push('  "final_price": 200000,')
  lines.push('  "discount_percent": 20,')
  lines.push('  "discount_end_at": null,')
  lines.push('  "stock": 10,')
  lines.push('  "barcode": "",')
  lines.push('  "category_ids": [12, 15],')
  lines.push('  "short_description": "یک جمله جذاب",')
  lines.push('  "description": "<p>توضیحات کامل در قالب HTML ساده با تگ‌های p، ul، li، strong</p>",')
  lines.push('  "meta_title": "عنوان سئو حداکثر ۶۰ کاراکتر",')
  lines.push('  "meta_description": "توضیحات سئو حداکثر 160 کاراکتر",')
  lines.push('  "variants": [')
  lines.push('    {')
  lines.push('      "price": 250000,')
  lines.push('      "in_store_price": 250000,')
  lines.push('      "stock": 5,')
  lines.push('      "discount_value": 0,')
  lines.push('      "discount_type": "",')
  lines.push('      "values": [101, 205]')
  lines.push('    }')
  lines.push('  ],')
  lines.push('  "specifications": [')
  lines.push('    { "specification_id": 7, "specification_value_id": 31 }')
  lines.push('  ]')
  lines.push('}')
  lines.push('5. **ساخت variants (ترکیب‌ها):**')
  lines.push('   - از ویژگی‌های انتخاب‌شده توسط ادمین، **همه‌ی ترکیب‌های ممکن** (cartesian product) را بساز.')
  lines.push('   - مثلاً اگر «رنگ» با ۲ مقدار و «سایز» با ۲ مقدار انتخاب شده، باید ۴ آیتم در variants باشد.')
  lines.push('   - هر آیتم `values` آرایه‌ای از `value_id`هاست (یکی از هر ویژگی، به ترتیب).')
  lines.push('   - `price` هر variant = قیمت پایه محصول (مگر اینکه خلافش خواسته شده باشد).')
  lines.push('   - `in_store_price` = همان `price`.')
  lines.push('   - **موجودی هر تنوع** = موجودی کل تقسیم بر تعداد ترکیب‌ها (به‌صورت مساوی).')
  lines.push('   - `discount_value` = 0 و `discount_type` = "" (مگر اینکه خلافش خواسته شده باشد).')
  lines.push('   - **SKU را نفرست** (فیلد sku را در variants نگذار).')
  lines.push('   - اگر هیچ ویژگی‌ای انتخاب نشده، `variants` را آرایه خالی `[]` بگذار.')
  lines.push('6. در specifications، هر آیتم یک جفت (specification_id, specification_value_id) از لیست بالاست.')
  lines.push('   اگر مشخصاتی مرتبط نیست، آرایه خالی بگذار.')
  lines.push('7. اگر مقداری را نمی‌دانی یا در لیست نیست، null یا آرایه خالی بگذار؛ چیزی از خودت جعل نکن.')
  lines.push('8. توضیحات نباید ادعای پزشکی اثبات‌نشده داشته باشد. محتوای محصولات سیسمونی باید مناسب نوزاد و کودک باشد.')
  lines.push('')
  lines.push('یادآوری نهایی: فقط یک کدبلاک ` ```json ... ``` ` با JSON خام و خوانا. هیچ متن دیگری ننویس.')
  lines.push('')
  lines.push('حالا خروجی را بده:')

  promptText.value = lines.join('\n')
}

function copyPrompt() {
  navigator.clipboard.writeText(promptText.value)
    .then(() => toast.success('پرامپت کپی شد ✅'))
    .catch(() => toast.error('کپی نشد؛ دستی انتخاب کن'))
}

/* ==================== JSON PARSER ==================== */
function parseJson() {
  jsonError.value = ''
  parsedData.value = null
  previewDismissed.value = false
  // با JSON جدید، overrideهای قبلی پاک شوند
  Object.keys(variantOverrides).forEach((k) => delete variantOverrides[k])

  const raw = jsonInput.value.trim()
  if (!raw) return

  const cleaned = cleanJsonInput(raw)

  try {
    const data = JSON.parse(cleaned)
    if (typeof data !== 'object' || Array.isArray(data)) {
      jsonError.value = 'خروجی باید یک شیء JSON باشد.'
      return
    }
    parsedData.value = data
  } catch (e) {
    jsonError.value = 'JSON نامعتبر است: ' + e.message
  }
}

const preview = computed(() => parsedData.value || null)

const canSave = computed(() => {
  const d = parsedData.value
  return d && d.title && (d.price !== undefined && d.price !== null)
})

/* ==================== تقسیم موجودی ==================== */
const stockDistribution = computed(() => {
  const d = parsedData.value
  if (!d) return null
  const total = Number(d.stock ?? 0)
  const count = variantRows.value.length
  if (!count || total <= 0) return null

  const perVariant = Math.floor(total / count)
  const remainder = total % count
  return { total, count, perVariant, remainder }
})

/* ==================== جدول ترکیب‌ها ==================== */
const valueLabelMap = computed(() => {
  const map = {}
  attributesWithValues.value.forEach((a) => {
    ; (attributeValue[a.id] || []).forEach((v) => {
      map[v.id] = v.value
    })
  })
  return map
})

// ساخت کلید یکتا برای هر ترکیب
function comboKey(ids) {
  return [...ids].map(String).sort().join('|')
}

const variantRows = computed(() => {
  const d = parsedData.value
  if (!d || !d.variants?.length) return []

  const basePrice = Number(d.price) || 0
  const baseStock = d.stock ?? 0

  // ترکیب‌های مورد انتظار از ویژگی‌های انتخاب‌شده
  const activeLists = attributesWithValues.value.map((a) =>
    (attributeValue[a.id] || []).map((v) => v.id)
  )

  let expectedCombos = []
  if (activeLists.length) {
    expectedCombos = activeLists.reduce(
      (acc, list) => acc.flatMap((combo) => list.map((id) => [...combo, id])),
      [[]]
    )
  }

  // نگاشت ترکیب‌های AI
  const aiMap = new Map()
  d.variants.forEach((v) => {
    const ids = (v.values || []).map((x) => (typeof x === 'object' ? x.id : x))
    if (ids.length) aiMap.set(comboKey(ids), v)
  })

  const rows = []
  const seen = new Set()

  expectedCombos.forEach((combo) => {
    const k = comboKey(combo)
    seen.add(k)
    const aiVariant = aiMap.get(k) || null
    rows.push({
      key: k,
      ids: combo,
      labels: combo.map((id) => valueLabelMap.value[id] || `#${id}`),
      price: aiVariant?.price ?? basePrice,
      stock: aiVariant?.stock ?? baseStock,
      fromAI: !!aiVariant,
    })
  })

  d.variants.forEach((v) => {
    const ids = (v.values || []).map((x) => (typeof x === 'object' ? x.id : x))
    const k = comboKey(ids)
    if (seen.has(k)) return
    seen.add(k)
    rows.push({
      key: k,
      ids,
      labels: ids.map((id) => valueLabelMap.value[id] || `#${id}`),
      price: v.price ?? basePrice,
      stock: v.stock ?? baseStock,
      fromAI: true,
    })
  })

  // اعمال تقسیم مساوی موجودی (فقط برای ردیف‌هایی که override ندارند)
  const total = Number(d.stock ?? 0)
  const count = rows.length
  if (count > 0 && total > 0) {
    const per = Math.floor(total / count)
    const rem = total % count
    rows.forEach((r, i) => {
      if (!variantOverrides[r.key]) {
        r.stock = per + (i < rem ? 1 : 0)
      }
    })
  }

  // اعمال overrideهای دستی
  rows.forEach((r) => {
    const ov = variantOverrides[r.key]
    if (ov) {
      if (ov.price !== undefined) r.price = ov.price
      if (ov.stock !== undefined) r.stock = ov.stock
    }
  })

  return rows
})

/* ==================== ویرایش دستی ==================== */
function onPriceInput(row, e) {
  const val = e.target.value === '' ? null : Number(e.target.value)
  if (val === null || isNaN(val)) return
  if (!variantOverrides[row.key]) variantOverrides[row.key] = {}
  variantOverrides[row.key].price = val
}

function onStockInput(row, e) {
  const val = e.target.value === '' ? null : Number(e.target.value)
  if (val === null || isNaN(val)) return
  if (!variantOverrides[row.key]) variantOverrides[row.key] = {}
  variantOverrides[row.key].stock = val
}

function resetOverrides() {
  Object.keys(variantOverrides).forEach((k) => delete variantOverrides[k])
  toast.info('مقادیر جدول به حالت پیشنهادی AI برگشت')
}

/* ==================== تصاویر ==================== */
function onFiles(e) {
  Array.from(e.target.files || []).forEach((f) => {
    images.value.push({ file: f, url: URL.createObjectURL(f) })
  })
  e.target.value = ''
}
function onDrop(e) {
  Array.from(e.dataTransfer.files || [])
    .filter((f) => f.type.startsWith('image/'))
    .forEach((f) => {
      images.value.push({ file: f, url: URL.createObjectURL(f) })
    })
}
function removeImage(i) {
  URL.revokeObjectURL(images.value[i].url)
  images.value.splice(i, 1)
}

/* ==================== LOAD ==================== */
onMounted(async () => {
  try {
    const [catRes, attrRes, specRes] = await Promise.all([
      axios.get('/categories'),
      axios.get('/attributes'),
      axios.get('/all-specification'),
    ])
    categoryOptions.value = catRes.data.data || []
    attributes.value = attrRes.data.data || []
    specification.value = specRes.data.data || []

    attributes.value.forEach((attr) => {
      if (!attributeValue[attr.id]) attributeValue[attr.id] = []
    })
  } catch (e) {
    console.warn('load failed', e)
  }
  nextTick(() => { })
})

/* ==================== SAVE ==================== */
async function save() {
  errors.value = []
  const d = parsedData.value
  if (!canSave.value) {
    errors.value.push('عنوان و قیمت الزامی است.')
    return
  }

  loading.value = true
  try {
    let discountEnd = ''
    if (d.discount_end_at) {
      try {
        const m = moment(d.discount_end_at, 'jYYYY/jMM/jDD')
        if (m.isValid()) discountEnd = m.format('YYYY-MM-DD')
      } catch (_) { }
    }

    const basePrice = Number(d.price) || 0
    const finalPrice = d.final_price ? Number(d.final_price) : basePrice

    const fd = new FormData()
    fd.append('title', d.title)
    fd.append('slug', d.slug || slugify(d.title))
    fd.append('price', basePrice)
    fd.append('stock', d.stock ?? 0)
    fd.append('status', 'published')
    fd.append('sales_channel', 'both')
    fd.append('description', d.description || '')
    fd.append('meta_title', d.meta_title || '')
    fd.append('meta_description', d.meta_description || '')
    if (d.barcode) fd.append('barcode', d.barcode)

    if (finalPrice < basePrice) {
      fd.append('discount_value', basePrice - finalPrice)
      fd.append('discount_type', 'fixed')
      if (discountEnd) fd.append('discount_end_at', discountEnd)
    }

    const catIds = d.category_ids?.length ? d.category_ids : seed.categories
    catIds.forEach((id) => fd.append('categories[]', id))

    images.value.forEach((img, i) => {
      fd.append(i === 0 ? 'main_image' : 'images[]', img.file)
    })

    const res = await axios.post('/products', fd)
    const productId = res.data.id ?? res.data.data?.id

    if (!productId) throw new Error('شناسه محصول برنگشت')

    // تنوع‌ها — با مقادیر ویرایش‌شده‌ی جدول
    if (variantRows.value.length) {
      const vfd = new FormData()
      variantRows.value.forEach((row, idx) => {
        vfd.append(`variants[${idx}][price]`, row.price)
        vfd.append(`variants[${idx}][in_store_price]`, row.price)
        vfd.append(`variants[${idx}][stock]`, row.stock)
        vfd.append(`variants[${idx}][discount_value]`, 0)
        vfd.append(`variants[${idx}][discount_type]`, '')
        row.ids.forEach((valId) => {
          vfd.append(`variants[${idx}][values][]`, valId)
        })
      })
      await axios.post(`/product-variant/${productId}/variants`, vfd)
    }

    // مشخصات
    if (d.specifications?.length) {
      const sfd = new FormData()
      d.specifications.forEach((s, idx) => {
        sfd.append(`specifications[${idx}][specification_id]`, s.specification_id)
        sfd.append(`specifications[${idx}][specification_value_id]`, s.specification_value_id)
      })
      await axios.post(`/sync-specification/${productId}`, sfd)
    }

    toast.success('محصول با کمک AI با موفقیت ساخته شد ✅')
    resetAll()
    router.push({ name: 'products-list' })
  } catch (e) {
    if (e.response?.data?.errors) {
      Object.values(e.response.data.errors).flat().forEach((m) => errors.value.push(m))
    } else {
      errors.value.push(e.message || 'خطا در ارتباط با سرور')
    }
    toast.error('خطا در ذخیره محصول')
  } finally {
    loading.value = false
  }
}

function slugify(s) {
  return (s || '')
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9\u0600-\u06FF-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function resetAll() {
  jsonInput.value = ''
  parsedData.value = null
  jsonError.value = ''
  previewDismissed.value = false
  promptText.value = ''
  images.value.forEach((i) => URL.revokeObjectURL(i.url))
  images.value = []
  selectedAttributes.value = []
  Object.keys(attributeValue).forEach((k) => {
    attributeValue[k] = []
  })
  Object.keys(variantOverrides).forEach((k) => delete variantOverrides[k])
  Object.assign(seed, {
    title: '',
    price: null,
    final_price: null,
    stock: null,
    discount_end_at: '',
    categories: [],
    extra_notes: '',
  })
  errors.value = []
}
</script>

<style scoped>
.ai-product {
  direction: rtl;
  font-family: 'Vazirmatn', system-ui, sans-serif;
}

.ai-card {
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04);
  overflow: hidden;
}

.ai-card .card-header {
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
  font-weight: 600;
  color: #1e293b;
}

/* نمایش لحظه‌ای قیمت */
.price-preview {
  margin-top: 4px;
  font-size: 12px;
  font-weight: 600;
  color: #16a34a;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  border-radius: 6px;
  padding: 3px 8px;
  display: inline-block;
}

.prompt-box {
  background: #0f172a;
  color: #e2e8f0;
  border-radius: 10px;
  padding: 12px;
}

.prompt-pre {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-word;
  font-size: 12px;
  line-height: 1.7;
  max-height: 260px;
  overflow-y: auto;
  direction: ltr;
  text-align: left;
  font-family: 'Courier New', monospace;
}

/* ==================== Code Box ==================== */
.code-box {
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  overflow: hidden;
  background: #0f172a;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.code-box:focus-within {
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);
}

.code-box.has-error {
  border-color: #ef4444;
}

.code-box.has-data {
  border-color: #10b981;
}

.code-box-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 10px;
  background: #1e293b;
  border-bottom: 1px solid #334155;
}

.code-lang {
  font-size: 11px;
  font-weight: 600;
  color: #94a3b8;
  display: flex;
  align-items: center;
  gap: 5px;
  font-family: 'Courier New', monospace;
}

.code-lang i {
  color: #38bdf8;
}

.code-box-actions {
  display: flex;
  gap: 4px;
}

.code-btn {
  background: transparent;
  border: 1px solid #334155;
  color: #cbd5e1;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 13px;
  transition: all 0.15s;
}

.code-btn:hover {
  background: #334155;
  color: #fff;
}

.code-btn.primary {
  border-color: #3b82f6;
  color: #60a5fa;
}

.code-btn.primary:hover {
  background: #3b82f6;
  color: #fff;
}

.code-editor {
  display: flex;
  position: relative;
  height: 280px;
}

.code-lines {
  display: flex;
  flex-direction: column;
  padding: 10px 8px;
  background: #0f172a;
  border-right: 1px solid #1e293b;
  color: #475569;
  font-family: 'Courier New', monospace;
  font-size: 12px;
  line-height: 1.6;
  text-align: right;
  user-select: none;
  overflow: hidden;
  min-width: 36px;
}

.code-lines span {
  display: block;
}

.code-textarea {
  flex: 1;
  border: none;
  outline: none;
  resize: none;
  background: #0f172a;
  color: #e2e8f0;
  font-family: 'Courier New', monospace;
  font-size: 12px;
  line-height: 1.6;
  padding: 10px 12px;
  direction: ltr;
  text-align: left;
  white-space: pre;
  overflow: auto;
  tab-size: 2;
}

.code-textarea::placeholder {
  color: #475569;
}

.code-textarea::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

.code-textarea::-webkit-scrollbar-track {
  background: #0f172a;
}

.code-textarea::-webkit-scrollbar-thumb {
  background: #334155;
  border-radius: 4px;
}

.code-textarea::-webkit-scrollbar-thumb:hover {
  background: #475569;
}

/* ==================== ویژگی‌ها ==================== */
.attributes-section {
  background: #f8fafc;
  border: 1px dashed #cbd5e1;
  border-radius: 10px;
  padding: 12px;
}

.attr-values-box {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 8px 10px;
}

.attr-values-label {
  font-size: 12px;
  color: #64748b;
  font-weight: 600;
  margin-bottom: 4px;
  display: block;
}

/* ==================== upload ==================== */
.upload-box {
  border: 2px dashed #cbd5e1;
  border-radius: 10px;
  padding: 22px;
  text-align: center;
  cursor: pointer;
  background: #f8fafc;
  transition: all 0.2s;
}

.upload-box:hover {
  border-color: #3b82f6;
  background: #eff6ff;
}

.upload-box i {
  font-size: 30px;
  color: #64748b;
  display: block;
  margin-bottom: 6px;
}

.upload-box p {
  margin: 0;
  font-size: 13px;
  color: #64748b;
}

.thumbs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.thumb {
  position: relative;
  width: 78px;
  height: 78px;
  border-radius: 8px;
  overflow: hidden;
  border: 2px solid #e2e8f0;
}

.thumb.main {
  border-color: #10b981;
}

.thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.main-tag {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: #10b981;
  color: #fff;
  font-size: 10px;
  text-align: center;
  padding: 2px;
}

.remove-thumb {
  position: absolute;
  top: 2px;
  right: 2px;
  background: rgba(239, 68, 68, 0.9);
  color: #fff;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  cursor: pointer;
}

.preview-body .price-final {
  font-size: 20px;
  font-weight: 800;
  color: #0f172a;
}

.preview-body .price-old {
  text-decoration: line-through;
  color: #94a3b8;
  font-size: 13px;
}

/* ==================== پیش‌نمایش شناور ==================== */
.preview-float {
  border: 1px solid #dbeafe;
  border-radius: 12px;
  background: #f0f9ff;
  overflow: hidden;
}

.preview-float-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: #e0f2fe;
  font-size: 13px;
  font-weight: 600;
  color: #0369a1;
}

.btn-dismiss {
  background: transparent;
  border: none;
  color: #0369a1;
  width: 26px;
  height: 26px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.btn-dismiss:hover {
  background: #bae6fd;
}

.preview-float-body {
  display: flex;
  gap: 10px;
  padding: 10px 12px;
}

.p-thumb {
  width: 64px;
  height: 64px;
  border-radius: 8px;
  background: #fff;
  border: 1px solid #e2e8f0;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  flex-shrink: 0;
}

.p-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.p-thumb i {
  font-size: 24px;
  color: #94a3b8;
}

.p-info {
  flex: 1;
  min-width: 0;
}

.p-title {
  font-weight: 700;
  font-size: 14px;
  color: #0f172a;
  margin-bottom: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.p-price {
  font-size: 13px;
  color: #0f172a;
  margin-bottom: 4px;
}

.p-price b {
  font-size: 15px;
}

.p-price span {
  font-size: 11px;
  color: #64748b;
}

.p-price s {
  color: #94a3b8;
  font-size: 12px;
  margin-right: 6px;
}

.p-meta {
  font-size: 11px;
  color: #64748b;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.p-cats {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 4px;
}

.p-cats .cat-chip {
  background: #ede9fe;
  color: #6d28d9;
  font-size: 10px;
  padding: 2px 8px;
  border-radius: 10px;
}

/* ==================== جدول ترکیب‌ها ==================== */
.stock-dist-note {
  background: #fffbeb;
  border-bottom: 1px solid #fde68a;
  color: #92400e;
  font-size: 12px;
  padding: 8px 12px;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.stock-dist-note.edited {
  background: #eff6ff;
  border-bottom-color: #bfdbfe;
  color: #1d4ed8;
}

.stock-dist-note .edit-hint {
  color: #b45309;
  font-size: 11px;
  margin-right: auto;
}

.variant-table thead th {
  background: #f8fafc;
  font-size: 12px;
  color: #475569;
  white-space: nowrap;
  border-bottom: 1px solid #e2e8f0;
}

.variant-table tbody td {
  font-size: 12px;
  vertical-align: middle;
}

.val-chip {
  display: inline-block;
  background: #eff6ff;
  color: #1d4ed8;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 8px;
  margin: 1px;
}

/* ورودی‌های جدول */
.table-input {
  font-size: 12px;
  padding: 4px 8px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  text-align: left;
  direction: ltr;
  font-weight: 600;
  color: #0f172a;
}
.table-input:focus {
  border-color: #3b82f6;
  box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.15);
  outline: none;
}
.input-hint {
  font-size: 10px;
  color: #16a34a;
  margin-top: 2px;
  font-weight: 600;
}

/* ==================== موبایل ==================== */
@media (max-width: 576px) {
  .code-editor {
    height: 220px;
  }

  .code-textarea,
  .code-lines {
    font-size: 11px;
  }

  .code-lines {
    min-width: 28px;
    padding: 8px 4px;
  }

  .table-input {
    font-size: 11px;
    padding: 3px 6px;
  }
}
</style>