/**
 * Options Page Script
 * 配置页面逻辑
 */

// ==================== 常量定义 ====================
const API_KEY_PREFIX = 'eyJ'; // MiniMax API Key 前缀
const TEST_TEXT = '这是一个测试';
const STATUS_AUTO_HIDE_DELAY = 3000; // 状态消息自动隐藏延迟（毫秒）

const UI_TEXT = {
  TEST_BUTTON: '测试配置',
  TEST_BUTTON_LOADING: '⏳ 测试中...',
  SAVE_SUCCESS: '✅ 配置保存成功！',
  TEST_SUCCESS: '✅ 配置测试成功！API 连接正常',
  ERROR_EMPTY_FIELDS: '请填写所有必填项',
  ERROR_INVALID_API_KEY: `API Key 格式不正确，应该以 ${API_KEY_PREFIX} 开头`,
  ERROR_NO_CONFIG: '请先填写配置信息',
  TOGGLE_SHOW: '显示 API Key',
  TOGGLE_HIDE: '隐藏 API Key'
};

const TOGGLE_ICON = {
  SHOW: '👁️',
  HIDE: '🙈'
};

// ==================== 初始化 ====================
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
    const isPassword = apiKeyInput.type === 'password';
    apiKeyInput.type = isPassword ? 'text' : 'password';
    toggleApiKeyBtn.textContent = isPassword ? TOGGLE_ICON.HIDE : TOGGLE_ICON.SHOW;
    toggleApiKeyBtn.title = isPassword ? UI_TEXT.TOGGLE_HIDE : UI_TEXT.TOGGLE_SHOW;
    toggleApiKeyBtn.setAttribute('aria-pressed', isPassword ? 'true' : 'false');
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
    showStatus(UI_TEXT.ERROR_EMPTY_FIELDS, 'error');
    return;
  }

  // 验证 API Key 格式
  if (!apiKey.startsWith(API_KEY_PREFIX)) {
    showStatus(UI_TEXT.ERROR_INVALID_API_KEY, 'error');
    return;
  }

  try {
    // 保存到 storage
    await chrome.storage.sync.set({
      config: { apiKey, groupId }
    });

    showStatus(UI_TEXT.SAVE_SUCCESS, 'success');
    setTimeout(() => hideStatus(), STATUS_AUTO_HIDE_DELAY);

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
    showStatus(UI_TEXT.ERROR_NO_CONFIG, 'error');
    return;
  }

  const testBtn = document.getElementById('testBtn');

  try {
    setButtonState(testBtn, true, UI_TEXT.TEST_BUTTON_LOADING);

    // 发送测试请求给 background
    const response = await chrome.runtime.sendMessage({
      action: 'generateSpeech',
      text: TEST_TEXT
    });

    if (response.success) {
      showStatus(UI_TEXT.TEST_SUCCESS, 'success');
    } else {
      showStatus('❌ 配置测试失败: ' + response.error, 'error');
    }

  } catch (error) {
    console.error('测试失败:', error);
    showStatus('❌ 测试失败: ' + error.message, 'error');
  } finally {
    setButtonState(testBtn, false, UI_TEXT.TEST_BUTTON);
  }
}

/**
 * 设置按钮状态
 * @param {HTMLButtonElement} button - 按钮元素
 * @param {boolean} disabled - 是否禁用
 * @param {string} text - 按钮文本
 */
function setButtonState(button, disabled, text) {
  button.disabled = disabled;
  button.textContent = text;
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
