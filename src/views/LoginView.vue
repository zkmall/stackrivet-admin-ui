<script setup lang="ts">
import { reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ElMessage } from "element-plus";
import type { FormInstance, FormRules } from "element-plus";
import { useI18n } from "vue-i18n";
import { useAuthStore } from "@/stores/auth";
import brandMark from "@/assets/brand/mark-primary.svg";

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const { t } = useI18n();
// Dev-only: the seed-admin credential hint must never render in a production
// build — it discloses a real seeded account.
const isDev = import.meta.env.DEV;

const formRef = ref<FormInstance | null>(null);
const submitting = ref(false);

const form = reactive({
  username: "",
  password: "",
});

const rules: FormRules = {
  username: [{ required: true, min: 3, max: 64, message: t("auth.usernameRequired"), trigger: "blur" }],
  password: [{ required: true, min: 6, max: 128, message: t("auth.passwordRequired"), trigger: "blur" }],
};

async function submit() {
  if (!formRef.value) return;
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  submitting.value = true;
  try {
    await auth.login(form.username.trim(), form.password);
    ElMessage.success(
      t("auth.welcomeBack", { name: auth.user?.nickname ?? form.username })
    );
    const from = (route.query.from as string | undefined) ?? "/dashboard";
    router.replace(from);
  } catch (err) {
    const code = (err as Error & { code?: string }).code;
    const message =
      code === "AUTH_401"
        ? t("auth.invalidCredentials")
        : ((err as Error).message ?? t("auth.loginFailed"));
    ElMessage.error(message);
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="sr-login">
    <div class="sr-login__brand">
      <img
        class="sr-login__brand-mark"
        :src="brandMark"
        alt="StackRivet"
      >
      <div class="sr-login__brand-name">
        {{ t("app.name") }}
      </div>
      <div class="sr-login__brand-tagline">
        {{ t("app.tagline") }}
      </div>
    </div>

    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      class="sr-login__form"
      label-position="top"
      autocomplete="off"
      @keyup.enter="submit"
    >
      <div class="sr-login__title">
        {{ t("auth.signInTitle") }}
      </div>
      <div class="sr-login__subtitle">
        {{ t("auth.signInHint") }}
      </div>

      <el-form-item
        :label="t('auth.username')"
        prop="username"
      >
        <el-input
          v-model="form.username"
          placeholder="admin"
          autocomplete="username"
          :disabled="submitting"
        />
      </el-form-item>

      <el-form-item
        :label="t('auth.password')"
        prop="password"
      >
        <el-input
          v-model="form.password"
          type="password"
          show-password
          placeholder="••••••••"
          autocomplete="current-password"
          :disabled="submitting"
        />
      </el-form-item>

      <el-button
        type="primary"
        class="sr-login__submit"
        :loading="submitting"
        @click="submit"
      >
        {{ t("auth.signIn") }}
      </el-button>

      <div
        v-if="isDev"
        class="sr-login__hint"
      >
        {{ t("auth.seedAdmin") }} <code>admin / stackrivet2026</code>
      </div>
    </el-form>
  </div>
</template>

<style lang="scss" scoped>
@use "@/styles/tokens.scss" as *;

.sr-login {
  min-height: 100vh;
  display: grid;
  grid-template-columns: minmax(280px, 480px) 1fr;
  background: $color-canvas;

  @media (max-width: 920px) {
    grid-template-columns: 1fr;
  }

  &__brand {
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: $space-8 $space-7;
    background:
      radial-gradient(900px 600px at 30% 20%, rgba(94, 99, 224, 0.18), transparent 60%),
      linear-gradient(180deg, $color-canvas-soft, $color-canvas);
    border-right: 1px solid $color-hairline;

    @media (max-width: 920px) {
      border-right: none;
      border-bottom: 1px solid $color-hairline;
      padding: $space-7;
    }
  }
  &__brand-mark {
    display: block;
    width: 52px;
    height: 56px;
    object-fit: contain;
  }
  &__brand-name {
    margin-top: $space-4;
    font-size: 28px;
    font-weight: 600;
    line-height: 1.15;
    letter-spacing: -0.025em;
    color: $color-ink-strong;
  }
  &__brand-tagline {
    margin-top: $space-2;
    font-size: 14px;
    color: $color-ink-mute;
  }

  &__form {
    align-self: center;
    justify-self: center;
    width: 100%;
    max-width: 380px;
    padding: $space-7;
  }
  &__title {
    font-size: 22px;
    font-weight: 600;
    letter-spacing: -0.02em;
    color: $color-ink-strong;
    margin-bottom: $space-2;
  }
  &__subtitle {
    color: $color-ink-mute;
    margin-bottom: $space-5;
  }
  &__submit {
    width: 100%;
    margin-top: $space-2;
  }
  &__hint {
    margin-top: $space-4;
    font-size: 12px;
    color: $color-ink-faint;
    text-align: center;

    code {
      font-family: $font-family-mono;
      background: $color-canvas-sunken;
      padding: 1px 6px;
      border-radius: $radius-sm;
      color: $color-ink;
    }
  }
}
</style>
