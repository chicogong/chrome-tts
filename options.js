/**
 * Options Page Script
 * 配置页面逻辑
 */

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('configForm');
  const apiKeyInput = document.getElementById('apiKey');
  const groupIdInput = document.getElementById('groupId');
  const testBtn = document.getElementById('testBtn');
  const statusMessage = document.getElementById('statusMessage');
  const welcomeBanner = document.getElementById('welcomeBanner');
  const toggleApiKeyBtn = document.getElementById('toggleApiKey');

  // 加载现有配置
  loadConfig();

  // 检查是否首次使用
  checkFirstTime();

  // 保存配置
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await saveConfig();
  });

  // 测试配置
  testBtn.addEventListener('click', async () => {
    await testConfig();
  });

  // 切换 API Key 显示/隐藏
  toggleApiKeyBtn.addEventListener('click', () => {
    if (apiKeyInput.type === 'password') {
      apiKeyInput.type = 'text';
      toggleApiKeyBtn.textContent = '🙈';
      toggleApiKeyBtn.title = '隐藏 API Key';
      toggleApiKeyBtn.setAttribute('aria-pressed', 'true');
    } else {
      apiKeyInput.type = 'password';
      toggleApiKeyBtn.textContent = '👁️';
      toggleApiKeyBtn.title = '显示 API Key';
      toggleApiKeyBtn.setAttribute('aria-pressed', 'false');
    }
  });

  // 自动聚焦 API Key 输入框
  apiKeyInput.focus();
});

/**
 * 检查是否首次使用
 */
async function checkFirstTime() {
  try {
    const result = await chrome.storage.sync.get(['config', 'hasSeenWelcome']);

    // 如果没有配置或者没有看过欢迎信息，显示欢迎横幅
    if (!result.config || !result.config.apiKey || !result.hasSeenWelcome) {
      const welcomeBanner = document.getElementById('welcomeBanner');
      if (welcomeBanner) {
        welcomeBanner.classList.remove('hidden');

        // 标记已显示欢迎信息
        await chrome.storage.sync.set({ hasSeenWelcome: true });
      }
    }
  } catch (error) {
    console.error('检查首次使用失败:', error);
  }
}

/**
 * 加载配置
 */
async function loadConfig() {
  try {
    const result = await chrome.storage.sync.get(['config']);
    if (result.config) {
      document.getElementById('apiKey').value = result.config.apiKey || '';
      document.getElementById('groupId').value = result.config.groupId || '';
    }
  } catch (error) {
    console.error('加载配置失败:', error);
  }
}

/**
 * 保存配置
 */
async function saveConfig() {
  const apiKey = document.getElementById('apiKey').value.trim();
  const groupId = document.getElementById('groupId').value.trim();

  // 验证输入
  if (!apiKey || !groupId) {
    showStatus('请填写所有必填项', 'error');
    return;
  }

  // 验证 API Key 格式
  if (!apiKey.startsWith('eyJ')) {
    showStatus('API Key 格式不正确，应该以 eyJ 开头', 'error');
    return;
  }

  try {
    // 保存到 storage
    await chrome.storage.sync.set({
      config: {
        apiKey,
        groupId
      }
    });

    showStatus('✅ 配置保存成功！', 'success');

    // 3秒后清除消息
    setTimeout(() => hideStatus(), 3000);

  } catch (error) {
    console.error('保存配置失败:', error);
    showStatus('❌ 保存失败: ' + error.message, 'error');
  }
}

/**
 * 测试配置
 */
async function testConfig() {
  const apiKey = document.getElementById('apiKey').value.trim();
  const groupId = document.getElementById('groupId').value.trim();

  if (!apiKey || !groupId) {
    showStatus('请先填写配置信息', 'error');
    return;
  }

  try {
    testBtn.disabled = true;
    testBtn.textContent = '⏳ 测试中...';

    // 发送测试请求给 background
    const response = await chrome.runtime.sendMessage({
      action: 'generateSpeech',
      text: '这是一个测试'
    });

    if (response.success) {
      showStatus('✅ 配置测试成功！API 连接正常', 'success');
    } else {
      showStatus('❌ 配置测试失败: ' + response.error, 'error');
    }

  } catch (error) {
    console.error('测试失败:', error);
    showStatus('❌ 测试失败: ' + error.message, 'error');
  } finally {
    testBtn.disabled = false;
    testBtn.textContent = '测试配置';
  }
}

/**
 * 显示状态消息
 * @param {string} message - 消息内容
 * @param {string} type - 类型 (success/error)
 */
function showStatus(message, type) {
  const statusMessage = document.getElementById('statusMessage');
  statusMessage.textContent = message;
  statusMessage.className = `status-message status-${type}`;
  statusMessage.classList.remove('hidden');
}

/**
 * 隐藏状态消息
 */
function hideStatus() {
  const statusMessage = document.getElementById('statusMessage');
  statusMessage.classList.add('hidden');
}
