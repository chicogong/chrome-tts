/**
 * Popup Script
 * 极简弹窗逻辑
 */

// ==================== 常量定义 ====================
const POPUP_CLOSE_DELAY = 5000; // 成功后关闭弹窗延迟（毫秒）
const NOTIFICATION_DURATION = 3000; // 通知显示时长（毫秒）

const UI_TEXT = {
  READ_PAGE: '📄 阅读整个页面',
  PROCESSING: '⏳ 正在处理...',
  SUCCESS: '开始朗读页面内容',
  NO_CONFIG: '⚠️ 请先配置 API Key'
};

// ==================== 初始化 ====================
document.addEventListener('DOMContentLoaded', () => {
  const readPageBtn = document.getElementById('readPageBtn');
  const settingsBtn = document.getElementById('settingsBtn');
  const openOptionsLink = document.getElementById('openOptionsLink');

  // 阅读整个页面
  readPageBtn.addEventListener('click', async () => {
    try {
      setButtonState(readPageBtn, true, UI_TEXT.PROCESSING);

      const response = await chrome.runtime.sendMessage({
        action: 'readPageContent'
      });

      if (response?.error) {
        showNotification(response.error, 'error');
      } else {
        showNotification(UI_TEXT.SUCCESS, 'success');
        setTimeout(() => window.close(), POPUP_CLOSE_DELAY);
      }
    } catch (error) {
      console.error('Error:', error);
      showNotification('操作失败: ' + error.message, 'error');
    } finally {
      setButtonState(readPageBtn, false, UI_TEXT.READ_PAGE);
    }
  });

  // 打开设置
  settingsBtn.addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  // 打开设置页面链接
  openOptionsLink.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.runtime.openOptionsPage();
  });

  // 检查配置
  checkConfiguration();
});

// ==================== 辅助函数 ====================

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
 * 检查配置状态
 */
async function checkConfiguration() {
  const config = await chrome.runtime.sendMessage({ action: 'getConfig' });

  if (!config?.apiKey) {
    showNotification(UI_TEXT.NO_CONFIG, 'warning');
  }
}

/**
 * 显示通知
 * @param {string} message - 消息
 * @param {string} type - 类型 (success, error, warning)
 */
function showNotification(message, type = 'info') {
  // 简单的通知显示
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.textContent = message;

  document.body.appendChild(notification);

  setTimeout(() => {
    notification.remove();
  }, NOTIFICATION_DURATION);
}
