import { ACTION_META, CONFIG, LOGGER, USER_ACTION } from './src/constants.js'
import { modifyUserRelation, openUserSpace } from './src/bilibili-service.js'
import { dumpCookiesToConsole } from './src/debug-cookies.js'
import { extractBatchUids, parseSingleUid } from './src/uid-parser.js'

const state = {
    parsedUids: [],
    isBatchRunning: false,
    shouldStopBatch: false,
    lastSingleUid: null,
    toastTimer: null
}

const el = id => document.getElementById(id)

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

function showToast(message, type = 'info', duration = CONFIG.toast.durationMs) {
    const toast = el('toast')
    clearTimeout(state.toastTimer)
    state.toastTimer = null

    toast.textContent = message
    toast.className = type === 'info' ? 'toast' : `toast is-${type}`

    if (duration > 0) {
        state.toastTimer = setTimeout(() => {
            toast.textContent = ''
            toast.className = 'toast'
            state.toastTimer = null
        }, duration)
    }
}

/* ============================================================
 * Tab Navigation
 * ============================================================ */
function switchTab(targetTab) {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        const active = btn.dataset.tab === targetTab
        btn.classList.toggle('active', active)
        btn.setAttribute('aria-selected', String(active))
    })

    document.querySelectorAll('.tab-panel').forEach(panel => {
        panel.classList.toggle('active', panel.id === `panel-${targetTab}`)
    })
}

/* ============================================================
 * Single User Operations
 * ============================================================ */
function setSingleBusy(busy) {
    el('singleBlockBtn').disabled = busy
    el('singleUnblockBtn').disabled = busy
}

function renderSingleResult({ uid, success, badgeText, message }) {
    const card = el('singleResultCard')
    const badge = el('singleResultBadge')

    badge.textContent = badgeText
    badge.className = `result-badge ${success ? 'is-success' : 'is-error'}`
    el('singleResultUid').textContent = `UID: ${uid}`
    el('singleResultMsg').textContent = message

    state.lastSingleUid = uid
    card.hidden = false
}

async function handleSingleAction(action) {
    const raw = el('singleInput').value
    const uid = parseSingleUid(raw)

    if (!uid) {
        showToast('请输入有效的用户 UID 或空间链接', 'warning')
        el('singleInput').focus()
        return
    }

    const meta = ACTION_META[action]
    setSingleBusy(true)
    showToast(`正在${meta.label} ${uid}...`, 'info', 0)

    try {
        const res = await modifyUserRelation(uid, action)
        renderSingleResult({
            uid,
            success: res.success,
            badgeText: res.success ? meta.successText : meta.failureText,
            message: res.message
        })
        showToast(
            res.success ? `${meta.successText}: ${uid}` : res.message,
            res.success ? 'success' : 'error'
        )
    } finally {
        setSingleBusy(false)
    }
}

/* ============================================================
 * Batch Operations
 * ============================================================ */
function updateBatchControls() {
    const hasUids = state.parsedUids.length > 0
    const running = state.isBatchRunning

    el('parseBtn').disabled = running
    el('clearBatchBtn').disabled = running
    el('batchBlockBtn').disabled = running || !hasUids
    el('batchUnblockBtn').disabled = running || !hasUids
    el('batchStopBtn').hidden = !running
    el('batchStopBtn').disabled = !running
}

function renderUidList(uids) {
    const listEl = el('uidList')
    const cardEl = el('uidListCard')
    const summaryEl = el('parsedSummary')

    if (uids.length === 0) {
        listEl.replaceChildren()
        cardEl.hidden = true
        summaryEl.textContent = '未解析到有效 UID'
        updateBatchControls()
        return
    }

    const fragment = document.createDocumentFragment()
    uids.forEach((uid, index) => {
        const item = document.createElement('div')
        item.className = 'uid-item'
        item.dataset.uid = uid

        const idx = document.createElement('span')
        idx.className = 'uid-index'
        idx.textContent = `${index + 1}.`

        const code = document.createElement('span')
        code.className = 'uid-code'
        code.textContent = uid

        const status = document.createElement('span')
        status.className = 'uid-status'
        status.textContent = '待处理'

        item.append(idx, code, status)
        fragment.appendChild(item)
    })

    listEl.replaceChildren(fragment)
    cardEl.hidden = false
    el('progressWrapper').hidden = true

    summaryEl.innerHTML = ''
    summaryEl.append(
        document.createTextNode('已解析 '),
        Object.assign(document.createElement('strong'), { textContent: String(uids.length) }),
        document.createTextNode(' 个 UID')
    )

    updateBatchControls()
}

function setUidItemStatus(uid, text, statusClass = '') {
    const item = el('uidList').querySelector(`.uid-item[data-uid="${uid}"]`)
    if (!item) {
        return
    }
    const statusEl = item.querySelector('.uid-status')
    statusEl.textContent = text
    statusEl.className = statusClass ? `uid-status ${statusClass}` : 'uid-status'
}

function updateProgress(done, total, successCount, failCount) {
    const percent = total > 0 ? Math.round((done / total) * 100) : 0
    el('progressWrapper').hidden = false
    el('progressText').textContent = `进度 ${done}/${total}（成功 ${successCount}，失败 ${failCount}）`
    el('progressPercent').textContent = `${percent}%`
    el('progressFill').style.width = `${percent}%`
}

function handleParseBatch() {
    if (state.isBatchRunning) {
        return
    }
    const text = el('batchInput').value
    state.parsedUids = extractBatchUids(text)
    renderUidList(state.parsedUids)

    if (state.parsedUids.length > 0) {
        showToast(`已解析 ${state.parsedUids.length} 个唯一 UID`, 'success')
    } else {
        showToast('未找到有效 UID，请检查输入格式', 'warning')
    }
}

function handleClearBatch() {
    if (state.isBatchRunning) {
        return
    }
    el('batchInput').value = ''
    state.parsedUids = []
    el('uidList').replaceChildren()
    el('uidListCard').hidden = true
    el('progressWrapper').hidden = true
    el('parsedSummary').textContent = '尚未解析'
    updateBatchControls()
}

async function handleBatchAction(action) {
    if (state.isBatchRunning || state.parsedUids.length === 0) {
        return
    }

    const meta = ACTION_META[action]
    const uids = [...state.parsedUids]
    state.isBatchRunning = true
    state.shouldStopBatch = false
    updateBatchControls()

    let successCount = 0
    let failCount = 0
    updateProgress(0, uids.length, 0, 0)
    showToast(`开始批量${meta.label}...`, 'info', 0)

    try {
        for (let i = 0; i < uids.length; i++) {
            if (state.shouldStopBatch) {
                showToast(`已停止：成功 ${successCount}，失败 ${failCount}`, 'warning')
                break
            }

            const uid = uids[i]
            setUidItemStatus(uid, '处理中...', 'is-running')

            const res = await modifyUserRelation(uid, action)
            if (res.success) {
                successCount++
                setUidItemStatus(uid, meta.successText, 'is-success')
            } else {
                failCount++
                setUidItemStatus(uid, res.message, 'is-error')
            }

            updateProgress(i + 1, uids.length, successCount, failCount)

            if (i < uids.length - 1 && !state.shouldStopBatch) {
                await sleep(CONFIG.batch.intervalMs)
            }
        }

        if (!state.shouldStopBatch) {
            showToast(
                `批量${meta.label}完成：成功 ${successCount}，失败 ${failCount}`,
                failCount === 0 ? 'success' : 'warning',
                6000
            )
        }
    } finally {
        state.isBatchRunning = false
        state.shouldStopBatch = false
        updateBatchControls()
    }
}

/* ============================================================
 * Debug Cookie Console Output
 * ============================================================ */
async function handleDebugCookies() {
    try {
        const stats = await dumpCookiesToConsole()
        showToast(`已输出 ${stats.total} 条 Cookie 到控制台 (F12)`, 'success')
    } catch (error) {
        console.error(`${LOGGER} 调试输出 Cookie 失败:`, error)
        showToast('读取 Cookie 失败，请查看控制台', 'error')
    }
}

/* ============================================================
 * Initialization
 * ============================================================ */
function bindEvents() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab))
    })

    const singleInput = el('singleInput')
    const clearSingleBtn = el('clearSingleBtn')

    singleInput.addEventListener('input', () => {
        clearSingleBtn.hidden = !singleInput.value
    })
    singleInput.addEventListener('keydown', event => {
        if (event.key === 'Enter') {
            handleSingleAction(USER_ACTION.BLOCK)
        }
    })
    clearSingleBtn.addEventListener('click', () => {
        singleInput.value = ''
        clearSingleBtn.hidden = true
        el('singleResultCard').hidden = true
        singleInput.focus()
    })

    el('singleBlockBtn').addEventListener('click', () => handleSingleAction(USER_ACTION.BLOCK))
    el('singleUnblockBtn').addEventListener('click', () => handleSingleAction(USER_ACTION.UNBLOCK))
    el('openSpaceBtn').addEventListener('click', () => {
        if (state.lastSingleUid) {
            openUserSpace(state.lastSingleUid)
        }
    })

    el('parseBtn').addEventListener('click', handleParseBatch)
    el('clearBatchBtn').addEventListener('click', handleClearBatch)
    el('batchBlockBtn').addEventListener('click', () => handleBatchAction(USER_ACTION.BLOCK))
    el('batchUnblockBtn').addEventListener('click', () => handleBatchAction(USER_ACTION.UNBLOCK))
    el('batchStopBtn').addEventListener('click', () => {
        state.shouldStopBatch = true
        el('batchStopBtn').disabled = true
    })

    el('debugCookieBtn').addEventListener('click', handleDebugCookies)
}

document.addEventListener('DOMContentLoaded', () => {
    bindEvents()
    updateBatchControls()
    window.__debugCookies = dumpCookiesToConsole
})
