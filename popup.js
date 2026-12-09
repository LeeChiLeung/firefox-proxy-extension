const DEFAULT_CONFIG = {
  mode: "whitelist", // "direct" | "global" | "whitelist"
  proxyType: "socks",
  proxyHost: "127.0.0.1",
  proxyPort: 1080,
  whitelist: ["google.com", "github.com", "wikipedia.org"]
};

// 页面加载时恢复存储的数据
document.addEventListener("DOMContentLoaded", async () => {
  const result = await browser.storage.local.get(DEFAULT_CONFIG);

  // 设置单选框
  const radio = document.querySelector(`input[name="mode"][value="${result.mode}"]`);
  if (radio) radio.checked = true;

  // 设置代理连接参数
  document.getElementById("proxyType").value = result.proxyType;
  document.getElementById("proxyHost").value = result.proxyHost;
  document.getElementById("proxyPort").value = result.proxyPort;

  // 设置白名单列表
  document.getElementById("whitelist").value = result.whitelist.join("\n");
});

// 保存设置
document.getElementById("saveBtn").addEventListener("click", async () => {
  const selectedMode = document.querySelector('input[name="mode"]:checked').value;
  const proxyType = document.getElementById("proxyType").value;
  const proxyHost = document.getElementById("proxyHost").value.trim() || "127.0.0.1";
  const proxyPort = parseInt(document.getElementById("proxyPort").value, 10) || 1080;

  // 解析并清理白名单
  const rawWhitelist = document.getElementById("whitelist").value;
  const whitelist = rawWhitelist
    .split("\n")
    .map(line => line.trim().toLowerCase())
    .filter(line => line.length > 0 && !line.startsWith("#"));

  const config = {
    mode: selectedMode,
    proxyType: proxyType,
    proxyHost: proxyHost,
    proxyPort: proxyPort,
    whitelist: whitelist
  };

  await browser.storage.local.set(config);

  const statusEl = document.getElementById("status");
  statusEl.textContent = "设置已保存并生效！";
  setTimeout(() => {
    statusEl.textContent = "";
  }, 2000);
});
