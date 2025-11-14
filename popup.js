/**
 * Popup Script
 * 极简弹窗逻辑
 */

document.addEventListener('DOMContentLoaded', () => {
  const readPageBtn = document.getElementById('readPageBtn');
  const settingsBtn = document.getElementById('settingsBtn');
  const openOptionsLink = document.getElementById('openOptionsLink');

  // 阅读整个页面
  readPageBtn.addEventListener('click', async () => {
    try {
      readPageBtn.disabled = true;
      readPageBtn.textContent = '⏳ 正在处理...';

      const response = await chrome.runtime.sendMessage({
        action: 'readPageContent'
      });

      if (response && response.error) {
        showNotification(response.error, 'error');
      } else {
        showNotification('开始朗读页面内容', 'success');
        // 5秒后关闭弹窗（给用户更多时间查看反馈）
        setTimeout(() => window.close(), 5000);
      }
    } catch (error) {
      console.error('Error:', error);
      showNotification('操作失败: ' + error.message, 'error');
    } finally {
      readPageBtn.disabled = false;
      readPageBtn.textContent = '📄 阅读整个页面';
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

/**
 * 检查配置状态
 */
async function checkConfiguration() {
  const config = await chrome.runtime.sendMessage({ action: 'getConfig' });

  if (!config || !config.apiKey) {
    showNotification('⚠️ 请先配置 API Key', 'warning');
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
  }, 3000);
}
