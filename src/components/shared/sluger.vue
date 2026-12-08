<template>
  <div class="col-md-12 mb-3">
    <label v-if="label" class="form-label">{{ label }}</label>
    <input
      :value="modelValue"
      @input="onInput"
      type="text"
      class="form-control"
      :class="{ 'is-invalid': error }"
      :placeholder="placeholder"
      dir="ltr"
    />
    <span v-if="error" class="text-danger">{{ error }}</span>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  modelValue: { type: String, default: '' },
  label: { type: String, default: '' },
  error: { type: [String, Array], default: null },
  placeholder: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue'])

const error = computed(() => {
  if (!props.error) return null
  return Array.isArray(props.error) ? props.error[0] : props.error
})

function toSlug(str) {
  return str
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')                          // فاصله‌ها → خط تیره
    .replace(/[^a-z0-9\u0600-\u06FF\-]/g, '')      // فقط حروف کوچک، عدد، فارسی، خط تیره
    .replace(/-+/g, '-')                           // خط تیره تکراری → یکی
}

function onInput(e) {
  const raw = e.target.value
  const slug = toSlug(raw)
  emit('update:modelValue', slug)
}
</script>