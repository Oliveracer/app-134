import Constants from 'expo-constants';

/**
 * 获取应用版本信息
 */
export const getAppVersion = () => {
    try {
        // 从app.json获取版本信息
        const appConfig = Constants.expoConfig;

        return {
            version: appConfig?.version || '1.0.0',
            versionCode: appConfig?.android?.versionCode || 1,
            buildNumber: appConfig?.ios?.buildNumber || '1',
            appId: appConfig?.android?.package || appConfig?.ios?.bundleIdentifier || 'com.qiqiqi.lifeapp'
        };
    } catch (error) {
        console.error('获取版本信息失败:', error);
        return {
            version: '1.0.0',
            versionCode: 1,
            buildNumber: '1',
            appId: 'com.qiqiqi.lifeapp'
        };
    }
};

/**
 * 版本比较函数
 * @param version1 版本1
 * @param version2 版本2
 * @returns 1: version1 > version2, -1: version1 < version2, 0: 相等
 */
export const compareVersions = (version1: string, version2: string): number => {
    const v1parts = version1.split('.').map(Number);
    const v2parts = version2.split('.').map(Number);

    const maxLength = Math.max(v1parts.length, v2parts.length);

    for (let i = 0; i < maxLength; i++) {
        const v1part = v1parts[i] || 0;
        const v2part = v2parts[i] || 0;

        if (v1part > v2part) return 1;
        if (v1part < v2part) return -1;
    }

    return 0;
};
