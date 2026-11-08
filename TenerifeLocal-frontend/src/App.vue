<script setup lang="ts">
	import { RouterView } from 'vue-router';
	import Header from './components/Header.vue';
</script>

<template>

	<div class="page-container">
		<Header />
		<main class="main-content">
			<RouterView />
		</main>
	</div>
</template>

<style scoped>

.page-container {
	min-height: 50vh;
	width: 100%;
	flex-direction: column;
	display: flex;
	background-color: #ffffff;
}

.main-content {
	flex: 1;
	display: flex;
	justify-content: center;
	align-items: stretch;
}
</style>
