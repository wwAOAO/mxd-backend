export enum ACCOUNT_MICRO {
    NAME = 'ACCOUNT',
}

export enum ACCOUNT_MICRO_EVENT {
    LOGIN = 'account.login',
    REFRESH_TOKEN = 'account.refresh-token',
    LOGOUT = 'account.logout',
    VERIFY_ACCESS_TOKEN = 'account.verify-access-token',
    SIGN_ROLE_ACCESS_TOKEN = 'account.sign-role-access-token',
    GET_PROFILE = 'account.get-profile',
    UPDATE_PROFILE = 'account.update-profile',
    CHANGE_PASSWORD = 'account.change-password',
    VERIFY_REAL_NAME = 'account.verify-real-name',
    BAN = 'account.ban',
    UNBAN = 'account.unban',
    UPDATE_DEVICE_INFO = 'account.update-device-info',
}
