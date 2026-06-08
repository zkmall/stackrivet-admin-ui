<script setup lang="ts">
import { useRouter } from "vue-router";
const router = useRouter();
</script>

<template>
  <div class="nf">
    <p class="sr-text-eyebrow">
      404
    </p>
    <h1 class="sr-display-md">
      Page not found
    </h1>
    <p class="sr-text-mute">
      The route you opened does not exist. Head back to the dashboard.
    </p>
    <el-button
      type="primary"
      @click="router.push('/dashboard')"
    >
      Go to dashboard
    </el-button>
  </div>
</template>

<style scoped lang="scss">
@use "@/styles/tokens.scss" as *;

.nf {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  gap: $space-3;
  padding: 0 $space-7;
  max-width: 520px;
  margin: 0 auto;
}
</style>
