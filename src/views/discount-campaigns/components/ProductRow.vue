<template>
  <div class="product-row">
    <input v-if="selectable" type="checkbox" class="form-check-input" v-model="model._selected" />00

    <img :src="mainImage(model.main_image)" class="product-thumb" />

    <div class="product-info">
      <div class="product-title">{{ model.title }}</div>
      <div class="product-meta">
        #{{ model.id }} • قیمت اصلی: {{ formatPrice(model.price) }}
        <span v-if="model.source === 'by_category'" class="source-badge">
          <i class="bi bi-diagram-3"></i> از دسته
        </span>
      </div>
    </div>

    <div class="discount-controls">
      <select v-model="model.discount_type" class="form-select form-select-sm">
        <option value="percent">درصد</option>
        <option value="fixed">تومان</option>
      </select>
      <input v-model.number="model.discount_value" type="number" class="form-control form-control-sm" />
      <div class="preview" :class="{ 'text-danger': isInvalid }">
        نهایی: <b>{{ formatPrice(finalPrice) }}</b>
      </div>
    </div>

    <button v-if="removable" type="button" class="btn btn-sm btn-outline-danger" @click="$emit('remove', model.id)">
      <i class="bi bi-x-lg"></i>
    </button>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  model: { type: Object, required: true },
  selectable: { type: Boolean, default: true },
  removable: { type: Boolean, default: true },
})
defineEmits(['remove'])
const baseImageAddress = window.baseImageAddress
function mainImage(path) {
  return `${baseImageAddress}${path}`
}

const finalPrice = computed(() => {
  const p = props.model
  if (p.discount_type === 'percent') return Math.max(0, p.price - (p.price * p.discount_value) / 100)
  return Math.max(0, p.price - p.discount_value)
})

const isInvalid = computed(() => {
  const p = props.model
  if (!p.discount_value || p.discount_value <= 0) return true
  if (p.discount_type === 'percent' && p.discount_value > 100) return true
  if (p.discount_type === 'fixed' && p.discount_value >= p.price) return true
  return false
})

function formatPrice(n) {
  return new Intl.NumberFormat('fa-IR').format(Math.round(n || 0)) + ' ت'
}
</script>

<style scoped>
.product-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px;
  border: 1px solid #e9ecef;
  border-radius: 10px;
  background: #fff;
}

.product-thumb {
  width: 48px;
  height: 48px;
  object-fit: cover;
  border-radius: 8px;
}

.product-info {
  flex: 1;
  min-width: 0;
}

.product-title {
  font-weight: 600;
}

.product-meta {
  font-size: .8rem;
  color: #6c757d;
}

.discount-controls {
  display: flex;
  align-items: center;
  gap: 6px;
}

.discount-controls .form-select,
.discount-controls .form-control {
  width: 95px;
}

.preview {
  font-size: .8rem;
  min-width: 100px;
}

.source-badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  background: #eff6ff;
  color: #1d4ed8;
  padding: 1px 6px;
  border-radius: 10px;
  font-size: .72rem;
}

@media (max-width: 767.98px) {
  .product-row {
    flex-wrap: wrap;
  }

  .discount-controls {
    width: 100%;
    justify-content: space-between;
  }
}
</style>