// 内存中缓存的当前配置
let currentConfig = {
  mode: "whitelist",
  proxyType: "socks",
  proxyHost: "127.0.0.1",
  proxyPort: 3180,
  whitelist: ["*google*", "*gstatic*", "github.com", "wikipedia.org"]
};

// 初始化：从 storage 加载用户配置
browser.storage.local.get(currentConfig).then((stored) => {
  currentConfig = { ...currentConfig, ...stored };
});

// 监听 storage 变更，实时更新内存配置
browser.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local") {
    for (const key of Object.keys(changes)) {
      currentConfig[key] = changes[key].newValue;
    }
  }
});

// 将通配符规则转为正则表达式
function wildcardToRegExp(pattern) {
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  const regexString = '^' + escaped.replace(/\*/g, '.*').replace(/\?/g, '.') + '$';
  return new RegExp(regexString, 'i');
}

// 通配符匹配判断
function isHostInWhitelist(hostname, urlString) {
  const cleanHost = hostname.toLowerCase();

  return currentConfig.whitelist.some((rule) => {
    let cleanRule = rule.trim().toLowerCase();
    if (!cleanRule || cleanRule.startsWith('#')) return false;

    // 1. 通配符模式
    if (cleanRule.includes('*') || cleanRule.includes('?')) {
      const reg = wildcardToRegExp(cleanRule);
      return reg.test(cleanHost) || reg.test(urlString);
    }

    // 2. 普通域名模式 (精确或子域名)
    return cleanHost === cleanRule || cleanHost.endsWith('.' + cleanRule);
  });
}

// 构造代理服务器描述对象
function getProxyServerObject() {
  return {
    type: currentConfig.proxyType,
    host: currentConfig.proxyHost,
    port: parseInt(currentConfig.proxyPort, 10) || 1080,
    proxyDNS: true
  };
}

// 监听并分流所有发出的网络请求
browser.proxy.onRequest.addListener(
  (requestInfo) => {
    // 1. 直连
    if (currentConfig.mode === "direct") {
      return { type: "direct" };
    }

    // 2. 全局代理
    if (currentConfig.mode === "global") {
      return getProxyServerObject();
    }

    // 3. 白名单匹配
    if (currentConfig.mode === "whitelist") {
      try {
        const url = new URL(requestInfo.url);
        if (isHostInWhitelist(url.hostname, requestInfo.url)) {
          return getProxyServerObject();
        }
      } catch (e) {
        return { type: "direct" };
      }
      return { type: "direct" };
    }

    return { type: "direct" };
  },
  { urls: ["<all_urls>"] }
);
