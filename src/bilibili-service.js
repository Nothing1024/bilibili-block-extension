import { ACTION_META, CONFIG, LOGGER } from './constants.js'
import { isValidUid } from './uid-parser.js'

function isBilibiliUrl(url) {
    if (!url) {
        return false
    }
    try {
        const { hostname } = new URL(url)
        return hostname === 'bilibili.com' || hostname.endsWith('.bilibili.com')
    } catch {
        return false
    }
}

function waitForTabComplete(tab) {
    if (tab.status === 'complete') {
        return Promise.resolve(tab)
    }

    return new Promise(resolve => {
        let timer
        const cleanup = () => {
            chrome.tabs.onUpdated.removeListener(onUpdated)
            clearTimeout(timer)
        }
        const finish = resolvedTab => {
            cleanup()
            resolve(resolvedTab || tab)
        }
        const onUpdated = (tabId, changeInfo, updatedTab) => {
            if (tabId === tab.id && changeInfo.status === 'complete') {
                finish(updatedTab)
            }
        }

        chrome.tabs.onUpdated.addListener(onUpdated)
        timer = setTimeout(() => finish(tab), 10000)

        chrome.tabs.get(tab.id).then(current => {
            if (current.status === 'complete') {
                finish(current)
            }
        }).catch(() => finish(tab))
    })
}

async function getBilibiliTab() {
    const [activeTab] = await chrome.tabs.query({
        active: true,
        currentWindow: true
    })

    if (activeTab && isBilibiliUrl(activeTab.url)) {
        return activeTab
    }

    const tabs = await chrome.tabs.query({ url: CONFIG.bilibili.tabPattern })
    if (tabs.length > 0) {
        return tabs[0]
    }

    const created = await chrome.tabs.create({
        url: CONFIG.bilibili.url,
        active: false
    })
    return waitForTabComplete(created)
}

/**
 * 通过 Content Script 执行拉黑或取消拉黑
 *
 * @param {string} userId
 * @param {'blockUser'|'unblockUser'} action
 * @returns {Promise<{success: boolean, message: string}>}
 */
export async function modifyUserRelation(userId, action) {
    const meta = ACTION_META[action]
    if (!meta) {
        return { success: false, message: '不支持的操作类型' }
    }

    if (!isValidUid(String(userId))) {
        return { success: false, message: '无效的用户 UID' }
    }

    try {
        const tab = await getBilibiliTab()
        const response = await chrome.tabs.sendMessage(tab.id, {
            action,
            userId: String(userId)
        })

        if (!response) {
            throw new Error('未收到页面脚本响应')
        }
        return response
    } catch (error) {
        console.error(`${LOGGER} ${meta.failureText}:`, error)
        const message = error instanceof Error ? error.message : String(error)

        if (message.includes('Could not establish connection')) {
            return {
                success: false,
                message: '无法连接到 Bilibili 页面，请刷新页面后重试'
            }
        }
        return {
            success: false,
            message: message || `${meta.failureText}，请确保已登录 Bilibili`
        }
    }
}

/**
 * 在新标签页打开用户空间
 *
 * @param {string} userId
 */
export function openUserSpace(userId) {
    return chrome.tabs.create({
        url: `${CONFIG.bilibili.spaceUrl}${encodeURIComponent(userId)}`
    })
}
