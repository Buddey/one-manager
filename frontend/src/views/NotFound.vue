<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()
</script>

<template>
  <div class="not-found-container">
    <el-result
      icon="warning"
      title="404 - 页面未找到"
      sub-title="您访问的页面不存在或已被移除"
    >
      <template #extra>
        <el-button type="primary" @click="router.push('/dashboard')">
          返回首页
        </el-button>
      </template>
    </el-result>
  </div>
</template>

<style scoped>
.not-found-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 60vh;
}
</style>
