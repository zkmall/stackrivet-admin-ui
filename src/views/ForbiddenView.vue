<script setup lang="ts">
import { useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth";

const router = useRouter();
const auth = useAuthStore();

function goHome() {
  router.replace("/dashboard");
}

function signOut() {
  auth.logout().finally(() => router.replace("/login"));
}
</script>

<template>
  <div class="sr-forbidden">
    <div class="sr-forbidden__panel">
      <div class="sr-forbidden__code">
        403
      </div>
      <h1 class="sr-forbidden__title">
        Permission required
      </h1>
      <p class="sr-forbidden__hint">
        Your account does not have the permission needed for that page. Ask an
        administrator to grant the relevant role, or switch to an account that
        has it.
      </p>
      <div class="sr-forbidden__actions">
        <el-button
          type="primary"
          @click="goHome"
        >
          Back to dashboard
        </el-button>
        <el-button @click="signOut">
          Sign out
        </el-button>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
@use "@/styles/tokens.scss" as *;

.sr-forbidden {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: $color-canvas-soft;
  padding: $space-6;

  &__panel {
    max-width: 480px;
    padding: $space-7 $space-7 $space-6;
    background: $color-canvas;
    border: 1px solid $color-hairline;
    border-radius: $radius-xl;
    text-align: center;
  }
  &__code {
    font-size: 56px;
    font-weight: 600;
    line-height: 1.05;
    letter-spacing: -0.04em;
    color: $color-brand-primary;
  }
  &__title {
    margin: $space-3 0 $space-3;
    font-size: 22px;
    font-weight: 600;
    color: $color-ink-strong;
  }
  &__hint {
    color: $color-ink-mute;
    margin-bottom: $space-5;
  }
  &__actions {
    display: flex;
    gap: $space-3;
    justify-content: center;
  }
}
</style>
