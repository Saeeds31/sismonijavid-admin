<template>
  <span class="status-badge" :class="'status-' + status">{{ label }}</span>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({ status: String })

const labels = {
  draft: 'پیش‌نویس',
  active: 'فعال',
  paused: 'متوقف',
  finished: 'پایان‌یافته',
  canceled: 'لغو‌شده',
}
const label = computed(() => labels[props.status] || props.status)
</script>

<style scoped>
.status-badge {
  display: inline-block; font-size: 0.75rem; font-weight: 700;
  padding: 3px 10px; border-radius: 20px; white-space: nowrap;
}
.status-draft    { background: #f1f5f9; color: #475569; }
.status-active   { background: #dcfce7; color: #15803d; }
.status-paused   { background: #fef3c7; color: #b45309; }
.status-finished { background: #e0e7ff; color: #4338ca; }
.status-canceled { background: #fee2e2; color: #b91c1c; }
</style>