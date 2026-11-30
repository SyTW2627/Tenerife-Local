<script setup lang="ts"></script>

<template>
  <footer class="app-footer">
    <div class="footer-inner">
      <div class="footer-brand">
        <img src="/tenlocal.svg" alt="" class="footer-logo" aria-hidden="true" />
        <span>TenerifeLocal</span>
      </div>
      <span class="footer-text"> Sistemas y Tecnologías Web 2026/2027 · Equipo 14 </span>
    </div>
  </footer>
</template>

<style scoped>
.app-footer {
  width: 100%;
  margin-top: 3rem;
  border-top: 1px solid var(--color-border);
  background: var(--color-surface);
}

.footer-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1.5rem;
  max-width: var(--page-max);
  margin: 0 auto;
  padding: 1.5rem var(--page-gutter);
}

.footer-brand {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--color-ink);
  font-family: var(--font-display);
  font-weight: 700;
}

.footer-logo {
  width: 28px;
  height: 28px;
}

.footer-text {
  color: var(--color-muted);
  font-size: var(--text-sm);
  font-weight: 500;
}
</style>
