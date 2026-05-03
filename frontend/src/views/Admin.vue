<script setup lang="ts">
import { ref, onMounted, nextTick, watch } from 'vue'
import { ElMessage } from 'element-plus'
import axios from 'axios'
import * as XLSX from 'xlsx'

const activeTab = ref('tasks')
const tasks = ref<any[]>([])
const projects = ref<any[]>([])
const contexts = ref<any[]>([])
const tags = ref<any[]>([])
const users = ref<any[]>([])
const loading = ref(false)

// SQL 控制台
const sqlText = ref('')
const sqlResults = ref<any[]>([])
const sqlColumns = ref<string[]>([])
const sqlLoading = ref(false)
const sqlMessage = ref('')
const sqlError = ref('')
const sqlEditor = ref<HTMLTextAreaElement | null>(null)
const sqlRowCount = ref(0)
const sqlAffectedRows = ref(0)
const queryType = ref<'select' | 'execute' | ''>('')
const tables = ref<string[]>([])
const selectedTable = ref('')
const databases = ref<{ name: string; path: string }[]>([])
const selectedDb = ref('')

const onTableSelect = async (table: string) => {
  if (!table) return
  sqlText.value = `SELECT * FROM "${table}" LIMIT 50`
  selectedTable.value = table
  await nextTick()
  runQuery()
}

const fetchTables = async (db?: string) => {
  try {
    const params = db ? { params: { db } } : {}
    const res = await axios.get('/api/admin/tables', params)
    tables.value = res.data
  } catch {
    // 获取表清单失败不影响其他功能
  }
}

const fetchDatabases = async () => {
  if (databases.value.length > 0) return
  try {
    const res = await axios.get('/api/admin/databases')
    databases.value = res.data
  } catch {
    // 获取数据库清单失败不影响其他功能
  }
}

const onDbSelect = async (db: string) => {
  if (!db) return
  selectedDb.value = db
  selectedTable.value = ''
  sqlText.value = ''
  sqlResults.value = []
  sqlColumns.value = []
  sqlMessage.value = ''
  sqlError.value = ''
  tables.value = []
  await fetchTables(db)
}

const runQuery = async () => {
  const ta = sqlEditor.value
  let sql = sqlText.value
  if (ta) {
    const start = ta.selectionStart
    const end = ta.selectionEnd
    if (start !== end) {
      sql = sqlText.value.substring(start, end)
    }
  }
  if (!sql || !sql.trim()) {
    ElMessage.warning('请输入SQL语句')
    return
  }

  sqlLoading.value = true
  sqlError.value = ''
  sqlMessage.value = ''
  sqlResults.value = []
  sqlColumns.value = []

  try {
    const res = await axios.post('/api/admin/query', {
      sql: sql.trim(),
      db: selectedDb.value || undefined,
    })
    const data = res.data
    if (data.error) {
      sqlError.value = data.message
      return
    }
    queryType.value = data.type
    if (data.type === 'select') {
      sqlResults.value = data.rows || []
      sqlColumns.value = data.columns || []
      sqlRowCount.value = data.rowCount || 0
      sqlMessage.value = `查询成功，返回 ${sqlRowCount.value} 行`
    } else {
      sqlAffectedRows.value = data.affectedRows || 0
      sqlMessage.value = data.message || `执行成功`
    }
  } catch (err: any) {
    sqlError.value = err.response?.data?.message || err.message || 'SQL执行失败'
  } finally {
    sqlLoading.value = false
  }
}

const downloadExcel = () => {
  if (sqlResults.value.length === 0) {
    ElMessage.warning('没有数据可以导出')
    return
  }
  const ws = XLSX.utils.json_to_sheet(sqlResults.value)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'QueryResults')

  const colWidths = sqlColumns.value.map((col: string) => ({
    wch: Math.max(col.length * 2, 15),
  }))
  ws['!cols'] = colWidths

  const tableLabel = selectedTable.value || 'query'
  XLSX.writeFile(wb, `${tableLabel}-${Date.now()}.xlsx`)
  ElMessage.success('导出成功')
}

const handleKeydown = (e: KeyboardEvent) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault()
    runQuery()
  }
}

const fetchAll = async () => {
  loading.value = true
  try {
    const [t, p, c, tg, u] = await Promise.all([
      axios.get('/api/tasks'),
      axios.get('/api/projects'),
      axios.get('/api/contexts'),
      axios.get('/api/tags'),
      axios.get('/api/admin/users'),
    ])
    tasks.value = t.data
    projects.value = p.data
    contexts.value = c.data
    tags.value = tg.data
    users.value = u.data
  } catch {
    ElMessage.error('加载数据失败')
  } finally {
    loading.value = false
  }
}

onMounted(fetchAll)

watch(activeTab, (tab) => {
  if (tab === 'sql') {
    fetchTables()
    fetchDatabases()
  }
})

const deleteItem = async (type: string, id: string) => {
  try {
    await axios.delete(`/api/${type}/${id}`)
    ElMessage.success('删除成功')
    fetchAll()
  } catch {
    ElMessage.error('删除失败')
  }
}

const formatDate = (d: string | null) => {
  if (!d) return '-'
  return new Date(d).toLocaleString('zh-CN')
}
</script>

<template>
  <div class="admin-container">
    <div class="page-header">
      <h1>数据库管理</h1>
      <p class="text-muted">浏览和管理所有数据</p>
    </div>

    <el-card shadow="never">
      <el-tabs v-model="activeTab">
        <!-- 用户 -->
        <el-tab-pane label="用户" :name="'users'">
          <div class="table-toolbar">
            <span class="record-count">共 {{ users.length }} 条记录</span>
          </div>
          <el-table :data="users" v-loading="loading" stripe size="small" style="width: 100%">
            <el-table-column prop="username" label="用户名" width="120" />
            <el-table-column prop="email" label="邮箱" width="200" />
            <el-table-column prop="name" label="姓名" width="120" />
            <el-table-column label="创建时间" width="160">
              <template #default="{ row }">{{ formatDate(row.createdAt) }}</template>
            </el-table-column>
            <el-table-column label="任务" width="60" align="center">
              <template #default="{ row }">{{ row._count?.tasks || 0 }}</template>
            </el-table-column>
            <el-table-column label="项目" width="60" align="center">
              <template #default="{ row }">{{ row._count?.projects || 0 }}</template>
            </el-table-column>
            <el-table-column label="操作" width="80" fixed="right">
              <template #default="{ row }">
                <el-button text size="small" type="danger" @click="deleteItem('admin/users', row.id)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <!-- 任务 -->
        <el-tab-pane :label="`任务 (${tasks.length})`" name="tasks">
          <div class="table-toolbar">
            <span class="record-count">共 {{ tasks.length }} 条记录</span>
          </div>
          <el-table :data="tasks" v-loading="loading" stripe size="small" style="width: 100%" max-height="600px">
            <el-table-column prop="title" label="标题" min-width="200" show-overflow-tooltip />
            <el-table-column prop="status" label="状态" width="100">
              <template #default="{ row }">
                <el-tag size="small" :type="row.status === 'COMPLETED' ? 'success' : row.status === 'INBOX' ? 'info' : 'warning'">
                  {{ row.status }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="priority" label="优先级" width="80" />
            <el-table-column label="项目" width="100" show-overflow-tooltip>
              <template #default="{ row }">{{ row.project?.name || '-' }}</template>
            </el-table-column>
            <el-table-column label="上下文" width="80" show-overflow-tooltip>
              <template #default="{ row }">{{ row.context?.name || '-' }}</template>
            </el-table-column>
            <el-table-column label="创建时间" width="150">
              <template #default="{ row }">{{ formatDate(row.createdAt) }}</template>
            </el-table-column>
            <el-table-column label="操作" width="80" fixed="right">
              <template #default="{ row }">
                <el-button text size="small" type="danger" @click="deleteItem('tasks', row.id)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <!-- 项目 -->
        <el-tab-pane :label="`项目 (${projects.length})`" name="projects">
          <div class="table-toolbar">
            <span class="record-count">共 {{ projects.length }} 条记录</span>
          </div>
          <el-table :data="projects" v-loading="loading" stripe size="small" style="width: 100%">
            <el-table-column prop="name" label="名称" min-width="200" />
            <el-table-column prop="status" label="状态" width="100">
              <template #default="{ row }">
                <el-tag size="small">{{ row.status }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="任务数" width="70" align="center">
              <template #default="{ row }">{{ row._count?.tasks || '-' }}</template>
            </el-table-column>
            <el-table-column label="创建时间" width="150">
              <template #default="{ row }">{{ formatDate(row.createdAt) }}</template>
            </el-table-column>
            <el-table-column label="操作" width="80" fixed="right">
              <template #default="{ row }">
                <el-button text size="small" type="danger" @click="deleteItem('projects', row.id)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <!-- 上下文 -->
        <el-tab-pane :label="`上下文 (${contexts.length})`" name="contexts">
          <div class="table-toolbar">
            <span class="record-count">共 {{ contexts.length }} 条记录</span>
          </div>
          <el-table :data="contexts" v-loading="loading" stripe size="small" style="width: 100%">
            <el-table-column prop="name" label="名称" min-width="200" />
            <el-table-column label="任务数" width="70" align="center">
              <template #default="{ row }">{{ row._count?.tasks || '-' }}</template>
            </el-table-column>
            <el-table-column label="创建时间" width="150">
              <template #default="{ row }">{{ formatDate(row.createdAt) }}</template>
            </el-table-column>
            <el-table-column label="操作" width="80" fixed="right">
              <template #default="{ row }">
                <el-button text size="small" type="danger" @click="deleteItem('contexts', row.id)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <!-- 标签 -->
        <el-tab-pane :label="`标签 (${tags.length})`" name="tags">
          <div class="table-toolbar">
            <span class="record-count">共 {{ tags.length }} 条记录</span>
          </div>
          <el-table :data="tags" v-loading="loading" stripe size="small" style="width: 100%">
            <el-table-column prop="name" label="名称" min-width="200" />
            <el-table-column prop="color" label="颜色" width="100">
              <template #default="{ row }">
                <el-tag v-if="row.color" :color="row.color" style="color:#fff">{{ row.color }}</el-tag>
                <span v-else>-</span>
              </template>
            </el-table-column>
            <el-table-column label="创建时间" width="150">
              <template #default="{ row }">{{ formatDate(row.createdAt) }}</template>
            </el-table-column>
            <el-table-column label="操作" width="80" fixed="right">
              <template #default="{ row }">
                <el-button text size="small" type="danger" @click="deleteItem('tags', row.id)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <!-- SQL 控制台 -->
        <el-tab-pane label="SQL 控制台" name="sql">
          <div class="sql-console">
            <div class="sql-toolbar">
              <div class="sql-toolbar-left">
                <el-select
                  v-model="selectedDb"
                  placeholder="选择数据库"
                  size="default"
                  clearable
                  style="width: 180px"
                  @change="onDbSelect"
                >
                  <el-option
                    v-for="db in databases"
                    :key="db.path"
                    :label="db.name"
                    :value="db.path"
                  />
                </el-select>
                <el-select
                  v-model="selectedTable"
                  placeholder="选择表"
                  size="default"
                  clearable
                  style="width: 200px"
                  @change="onTableSelect"
                  :disabled="!selectedDb"
                >
                  <el-option
                    v-for="t in tables"
                    :key="t"
                    :label="t"
                    :value="t"
                  />
                </el-select>
                <el-divider direction="vertical" />
                <el-button type="primary" @click="runQuery" :loading="sqlLoading">
                  ▶ 运行
                </el-button>
                <el-button @click="downloadExcel" :disabled="sqlResults.length === 0">
                  📥 下载到Excel
                </el-button>
              </div>
              <span class="sql-hint">Ctrl+Enter 快速运行</span>
            </div>
            <textarea
              ref="sqlEditor"
              v-model="sqlText"
              class="sql-editor"
              placeholder="输入 SQL 语句...&#10;&#10;示例:&#10;-- 查看所有表清单&#10;SELECT name FROM sqlite_master WHERE type='table' ORDER BY name&#10;-- 查看表结构&#10;PRAGMA table_info(Task)&#10;-- 查询前10条任务&#10;SELECT * FROM Task LIMIT 10&#10;-- 按状态统计任务数&#10;SELECT status, COUNT(*) as count FROM Task GROUP BY status&#10;-- 按项目统计任务数（含无项目任务）&#10;SELECT p.name, COUNT(t.id) as task_count FROM Project p LEFT JOIN Task t ON t.projectId = p.id GROUP BY p.id ORDER BY task_count DESC&#10;-- 查看近期创建的任务&#10;SELECT id, title, status, createdAt FROM Task ORDER BY createdAt DESC LIMIT 10"
              @keydown="handleKeydown"
              spellcheck="false"
            ></textarea>
            <div v-if="sqlLoading" class="sql-loading">
              <el-icon class="is-loading"><Loading /></el-icon> 执行中...
            </div>
            <div v-else-if="sqlError" class="sql-error">
              <el-icon><WarningFilled /></el-icon> {{ sqlError }}
            </div>
            <div v-else-if="sqlMessage" class="sql-message">
              <el-icon><CircleCheck /></el-icon> {{ sqlMessage }}
            </div>
            <div v-if="sqlColumns.length > 0" class="sql-results">
              <el-table
                :data="sqlResults"
                stripe
                size="small"
                style="width: 100%"
                max-height="500px"
                border
              >
                <el-table-column
                  v-for="col in sqlColumns"
                  :key="col"
                  :prop="col"
                  :label="col"
                  min-width="120"
                  show-overflow-tooltip
                >
                  <template #default="{ row }">
                    {{ row[col] !== null && row[col] !== undefined ? String(row[col]) : 'NULL' }}
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
export default defineComponent({ name: 'Admin' })
</script>

<style scoped>
.admin-container {
  max-width: 1200px;
  margin: 0 auto;
}
.page-header {
  margin-bottom: 24px;
}
.page-header h1 {
  font-size: 1.6rem;
  color: #333;
  margin: 0 0 4px;
}
.text-muted {
  color: #999;
  font-size: 0.9rem;
  margin: 0;
}
.table-toolbar {
  margin-bottom: 12px;
}
.record-count {
  color: #999;
  font-size: 0.85rem;
}

.sql-console {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.sql-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.sql-toolbar-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.sql-hint {
  color: #999;
  font-size: 0.8rem;
  margin-left: auto;
}

.sql-editor {
  width: 100%;
  min-height: 160px;
  font-family: 'Consolas', 'Courier New', monospace;
  font-size: 13px;
  line-height: 1.5;
  padding: 12px;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  resize: vertical;
  background: #1e1e1e;
  color: #d4d4d4;
  tab-size: 2;
  outline: none;
  transition: border-color 0.2s;
}

.sql-editor:focus {
  border-color: #409eff;
}

.sql-loading,
.sql-error,
.sql-message {
  padding: 8px 12px;
  border-radius: 4px;
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.sql-loading {
  background: #ecf5ff;
  color: #409eff;
}

.sql-error {
  background: #fef0f0;
  color: #f56c6c;
}

.sql-message {
  background: #f0f9eb;
  color: #67c23a;
}

.sql-results {
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  overflow: hidden;
}
</style>
