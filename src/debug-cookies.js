import { LOGGER } from './constants.js'

const COOKIE_DOMAINS = ['.bilibili.com', 'bilibili.com']

function getCookieKey(cookie) {
    return `${cookie.name}|${cookie.domain}|${cookie.path}|${cookie.storeId}`
}

/**
 * 调试选项：读取 Bilibili 相关 Cookie 并输出到浏览器控制台
 *
 * @returns {Promise<{total: number, httpOnly: number, secure: number}>}
 */
export async function dumpCookiesToConsole() {
    const batches = await Promise.all(
        COOKIE_DOMAINS.map(domain => chrome.cookies.getAll({ domain }))
    )

    const unique = new Map()
    for (const list of batches) {
        for (const cookie of list) {
            unique.set(getCookieKey(cookie), cookie)
        }
    }

    const cookies = [...unique.values()]
    const httpOnly = cookies.filter(c => c.httpOnly).length
    const secure = cookies.filter(c => c.secure).length

    console.group(`${LOGGER} Debug Cookies (共 ${cookies.length} 项 | HttpOnly: ${httpOnly} | Secure: ${secure})`)
    if (cookies.length === 0) {
        console.info('未读取到任何 Bilibili Cookie，请先访问并登录 bilibili.com')
    } else {
        console.table(
            cookies.map(c => ({
                name: c.name,
                value: c.value,
                domain: c.domain,
                path: c.path,
                httpOnly: c.httpOnly,
                secure: c.secure,
                sameSite: c.sameSite || 'unspecified'
            }))
        )
    }
    console.groupEnd()

    return {
        total: cookies.length,
        httpOnly,
        secure
    }
}
