export const LOGGER = '[Bilibili Block Helper]'

export const CONFIG = {
    bilibili: {
        url: 'https://www.bilibili.com/',
        tabPattern: '*://*.bilibili.com/*',
        spaceUrl: 'https://space.bilibili.com/'
    },
    batch: {
        intervalMs: 500
    },
    toast: {
        durationMs: 4000
    }
}

export const USER_ACTION = {
    BLOCK: 'blockUser',
    UNBLOCK: 'unblockUser'
}

export const ACTION_META = {
    [USER_ACTION.BLOCK]: {
        label: '拉黑',
        successText: '已拉黑',
        failureText: '拉黑失败'
    },
    [USER_ACTION.UNBLOCK]: {
        label: '取消拉黑',
        successText: '已取消拉黑',
        failureText: '取消拉黑失败'
    }
}
