/**
 * Content Script: 在 bilibili.com 页面上下文中执行，复用当前登录态与 Cookie
 */

const LOGGER = '[Bilibili Block Helper]'

const API = {
    relationModify: 'https://api.bilibili.com/x/relation/modify',
    statistics: JSON.stringify({
        appId: 100,
        platform: 5
    })
}

const RELATION_PARAMS = {
    re_src: '11',
    gaia_source: 'web_main',
    spmid: '333.1387.0.0',
    is_from_frontend_component: 'true'
}

const ACTION_MAP = {
    blockUser: {
        act: '5',
        label: '拉黑',
        success: '拉黑成功',
        failure: '拉黑失败'
    },
    unblockUser: {
        act: '6',
        label: '取消拉黑',
        success: '取消拉黑成功',
        failure: '取消拉黑失败'
    }
}

/**
 * 从页面 Cookie 中读取 CSRF Token (bili_jct)
 *
 * @returns {string|null}
 */
function getCsrfToken() {
    const entry = document.cookie
        .split(';')
        .map(item => item.trim())
        .find(item => item.startsWith('bili_jct='))

    return entry ? decodeURIComponent(entry.slice('bili_jct='.length)) : null
}

/**
 * 校验并解析用户 UID
 *
 * @param {string|number} userId
 * @returns {number|null}
 */
function parseUserId(userId) {
    const raw = String(userId ?? '').trim()
    if (!/^[1-9]\d*$/.test(raw)) {
        return null
    }

    const id = Number(raw)
    return Number.isSafeInteger(id) ? id : null
}

/**
 * 调用 Bilibili 关系修改接口
 *
 * @param {number} userId
 * @param {object} config
 * @returns {Promise<{success: boolean, message: string, data?: object}>}
 */
async function modifyUserRelation(userId, config) {
    const csrf = getCsrfToken()
    if (!csrf) {
        return {
            success: false,
            message: '未找到 CSRF Token，请先登录 Bilibili'
        }
    }

    const body = new URLSearchParams({
        fid: String(userId),
        act: config.act,
        ...RELATION_PARAMS,
        extend_content: JSON.stringify({
            entity: 'user',
            entity_id: userId
        }),
        csrf
    })

    const url = `${API.relationModify}?statistics=${encodeURIComponent(API.statistics)}`
    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: body.toString(),
        credentials: 'include'
    })

    if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    const result = await response.json()
    if (result.code === 0) {
        return {
            success: true,
            message: config.success,
            data: result
        }
    }

    return {
        success: false,
        message: result.message || config.failure,
        data: result
    }
}

/**
 * 处理来自 Popup 的拉黑/取消拉黑请求
 */
async function handleRelationMessage(request) {
    const config = ACTION_MAP[request?.action]
    if (!config) {
        return {
            success: false,
            message: '不支持的操作类型'
        }
    }

    const uid = parseUserId(request.userId)
    if (!uid) {
        return {
            success: false,
            message: '无效的用户 UID'
        }
    }

    try {
        return await modifyUserRelation(uid, config)
    } catch (error) {
        console.error(`${LOGGER} ${config.failure}:`, error)
        return {
            success: false,
            message: error instanceof Error ? error.message : String(error)
        }
    }
}

chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
    if (!ACTION_MAP[request?.action]) {
        return false
    }

    handleRelationMessage(request)
        .then(sendResponse)
        .catch(error => {
            console.error(`${LOGGER} 消息处理异常:`, error)
            sendResponse({
                success: false,
                message: error instanceof Error ? error.message : String(error)
            })
        })

    return true
})
