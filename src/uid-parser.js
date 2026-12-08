/**
 * 校验是否为合法的安全整数 UID 字符串
 *
 * @param {string} raw
 * @returns {boolean}
 */
export function isValidUid(raw) {
    if (!/^[1-9]\d*$/.test(raw)) {
        return false
    }
    const num = Number(raw)
    return Number.isSafeInteger(num)
}

/**
 * 从单个输入中解析 UID（支持纯 UID 或 space.bilibili.com 链接）
 *
 * @param {string} input
 * @returns {string|null}
 */
export function parseSingleUid(input) {
    const trimmed = String(input ?? '').trim()
    if (!trimmed) {
        return null
    }

    const spaceMatch = trimmed.match(/space\.bilibili\.com\/([1-9]\d*)/)
    if (spaceMatch && isValidUid(spaceMatch[1])) {
        return spaceMatch[1]
    }

    return isValidUid(trimmed) ? trimmed : null
}

/**
 * 从批量文本中提取并去重所有 Bilibili UID
 * 支持 space.bilibili.com/<uid> 链接与纯 UID 行
 *
 * @param {string} text
 * @returns {string[]}
 */
export function extractBatchUids(text) {
    const uids = new Set()
    const source = String(text ?? '')

    for (const match of source.matchAll(/space\.bilibili\.com\/([1-9]\d*)/g)) {
        if (isValidUid(match[1])) {
            uids.add(match[1])
        }
    }

    for (const line of source.split(/\r?\n/)) {
        const trimmed = line.trim()
        if (isValidUid(trimmed)) {
            uids.add(trimmed)
        }
    }

    return [...uids]
}
