/**
 * Content Script
 * 在页面中显示迷你播放器并处理播放控制
 */

// 全局音频播放器
let audioPlayer = null;
let miniPlayer = null;

// 初始化
function init() {
  if (!audioPlayer) {
    audioPlayer = new AudioPlayer();

    // 监听音频事件
    audioPlayer.on('play', () => updatePlayerUI('playing'));
    audioPlayer.on('pause', () => updatePlayerUI('paused'));
    audioPlayer.on('ended', () => {
      updatePlayerUI('ended');
      setTimeout(() => hideMiniPlayer(), 2000);
    });
    audioPlayer.on('error', (error) => {
      updatePlayerUI('error');
      console.error('音频播放错误:', error);
    });
  }
}

// 监听来自 background 的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  init();

  if (request.action === 'showPlayer') {
    showMiniPlayer(request.status, request.text);
    sendResponse({ success: true });
  }

  if (request.action === 'playAudio') {
    playAudio(request.audioUrl);
    sendResponse({ success: true });
  }

  if (request.action === 'showError') {
    showError(request.error);
    sendResponse({ success: true });
  }

  return true;
});

/**
 * 显示迷你播放器
 * @param {string} status - 状态
 * @param {string} text - 显示的文本
 */
function showMiniPlayer(status = 'idle', text = '') {
  if (!miniPlayer) {
    createMiniPlayer();
  }

  miniPlayer.style.display = 'flex';
  updatePlayerUI(status, text);
}

/**
 * 隐藏迷你播放器
 */
function hideMiniPlayer() {
  if (miniPlayer) {
    miniPlayer.style.display = 'none';
  }
}

/**
 * 创建迷你播放器 DOM
 */
function createMiniPlayer() {
  miniPlayer = document.createElement('div');
  miniPlayer.id = 'tts-mini-player';
  miniPlayer.innerHTML = `
    <div class="tts-player-content">
      <div class="tts-player-icon">
        <svg class="tts-spinner" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10" opacity="0.25"></circle>
          <path d="M12 2 A10 10 0 0 1 22 12" stroke-linecap="round"></path>
        </svg>
        <span class="tts-icon-text">🔊</span>
      </div>
      <div class="tts-player-status">准备播放...</div>
      <div class="tts-player-controls">
        <button class="tts-btn tts-btn-cancel" title="取消" style="display:none;">✕</button>
        <button class="tts-btn tts-btn-pause" title="暂停">⏸</button>
        <button class="tts-btn tts-btn-resume" title="继续" style="display:none;">▶</button>
        <button class="tts-btn tts-btn-stop" title="停止">⏹</button>
        <button class="tts-btn tts-btn-close" title="关闭">✕</button>
      </div>
    </div>
  `;

  // 添加样式
  const style = document.createElement('style');
  style.textContent = `
    #tts-mini-player {
      position: fixed;
      bottom: 20px;
      right: 20px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 15px 20px;
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
      z-index: 999999;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      display: none;
      min-width: 300px;
      max-width: 400px;
    }

    .tts-player-content {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .tts-player-icon {
      position: relative;
      width: 24px;
      height: 24px;
      flex-shrink: 0;
    }

    .tts-spinner {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      display: none;
    }

    .tts-spinner.active {
      display: block;
      animation: tts-spin 1s linear infinite;
    }

    .tts-icon-text {
      font-size: 20px;
      line-height: 1;
    }

    .tts-icon-text.hidden {
      display: none;
    }

    @keyframes tts-spin {
      from { transform: translate(-50%, -50%) rotate(0deg); }
      to { transform: translate(-50%, -50%) rotate(360deg); }
    }

    .tts-player-status {
      flex: 1;
      font-size: 14px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      min-width: 0;
    }

    .tts-player-controls {
      display: flex;
      gap: 8px;
    }

    .tts-btn {
      background: rgba(255, 255, 255, 0.2);
      border: none;
      color: white;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      cursor: pointer;
      font-size: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s;
    }

    .tts-btn:hover {
      background: rgba(255, 255, 255, 0.3);
      transform: scale(1.1);
    }

    .tts-btn:active {
      transform: scale(0.95);
    }

    @keyframes tts-pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.6; }
    }

    .tts-loading {
      animation: tts-pulse 1.5s ease-in-out infinite;
    }
  `;

  document.head.appendChild(style);
  document.body.appendChild(miniPlayer);

  // 绑定事件
  miniPlayer.querySelector('.tts-btn-cancel').addEventListener('click', () => {
    audioPlayer.stop();
    hideMiniPlayer();
  });

  miniPlayer.querySelector('.tts-btn-pause').addEventListener('click', () => {
    audioPlayer.pause();
  });

  miniPlayer.querySelector('.tts-btn-resume').addEventListener('click', () => {
    audioPlayer.resume();
  });

  miniPlayer.querySelector('.tts-btn-stop').addEventListener('click', () => {
    audioPlayer.stop();
    hideMiniPlayer();
  });

  miniPlayer.querySelector('.tts-btn-close').addEventListener('click', () => {
    audioPlayer.stop();
    hideMiniPlayer();
  });
}

/**
 * 更新播放器 UI
 * @param {string} status - 状态
 * @param {string} text - 文本
 */
function updatePlayerUI(status, text) {
  if (!miniPlayer) return;

  const statusEl = miniPlayer.querySelector('.tts-player-status');
  const spinner = miniPlayer.querySelector('.tts-spinner');
  const iconText = miniPlayer.querySelector('.tts-icon-text');
  const cancelBtn = miniPlayer.querySelector('.tts-btn-cancel');
  const pauseBtn = miniPlayer.querySelector('.tts-btn-pause');
  const resumeBtn = miniPlayer.querySelector('.tts-btn-resume');
  const stopBtn = miniPlayer.querySelector('.tts-btn-stop');

  switch (status) {
    case 'loading':
      statusEl.textContent = '正在生成语音...';
      spinner.classList.add('active');
      iconText.classList.add('hidden');
      cancelBtn.style.display = 'flex';
      pauseBtn.style.display = 'none';
      resumeBtn.style.display = 'none';
      stopBtn.style.display = 'none';

      // 10秒后显示提示
      setTimeout(() => {
        if (spinner.classList.contains('active')) {
          statusEl.textContent = '仍在处理中，请稍候...';
        }
      }, 10000);
      break;

    case 'playing':
      statusEl.textContent = '正在播放';
      spinner.classList.remove('active');
      iconText.classList.remove('hidden');
      cancelBtn.style.display = 'none';
      pauseBtn.style.display = 'flex';
      resumeBtn.style.display = 'none';
      stopBtn.style.display = 'flex';
      break;

    case 'paused':
      statusEl.textContent = '已暂停';
      spinner.classList.remove('active');
      iconText.classList.remove('hidden');
      cancelBtn.style.display = 'none';
      pauseBtn.style.display = 'none';
      resumeBtn.style.display = 'flex';
      stopBtn.style.display = 'flex';
      break;

    case 'ended':
      statusEl.textContent = '播放完成';
      spinner.classList.remove('active');
      iconText.classList.remove('hidden');
      cancelBtn.style.display = 'none';
      pauseBtn.style.display = 'none';
      resumeBtn.style.display = 'none';
      stopBtn.style.display = 'none';
      break;

    case 'error':
      statusEl.textContent = text || '播放出错';
      spinner.classList.remove('active');
      iconText.classList.remove('hidden');
      cancelBtn.style.display = 'none';
      pauseBtn.style.display = 'none';
      resumeBtn.style.display = 'none';
      stopBtn.style.display = 'none';
      break;

    default:
      if (text) {
        statusEl.textContent = text;
        spinner.classList.remove('active');
        iconText.classList.remove('hidden');
      }
  }
}

/**
 * 播放音频
 * @param {string} audioUrl - 音频 URL
 */
async function playAudio(audioUrl) {
  try {
    await audioPlayer.play(audioUrl);
    updatePlayerUI('playing');
  } catch (error) {
    console.error('播放失败:', error);
    showError(error.message);
  }
}

/**
 * 显示错误
 * @param {string} errorMessage - 错误消息
 */
function showError(errorMessage) {
  // 将技术错误转换为用户友好的消息
  let friendlyMessage = errorMessage;
  let showRetry = false;
  let showSettings = false;

  if (errorMessage.includes('API Key') || errorMessage.includes('配置')) {
    friendlyMessage = '⚠️ 请先配置 API Key';
    showSettings = true;
  } else if (errorMessage.includes('网络') || errorMessage.includes('超时') || errorMessage.includes('timeout')) {
    friendlyMessage = '🌐 网络连接失败';
    showRetry = true;
  } else if (errorMessage.includes('字符') || errorMessage.includes('长度')) {
    friendlyMessage = '📝 文本太长，请选择较短的内容';
  } else if (errorMessage.includes('格式')) {
    friendlyMessage = '❌ API Key 格式不正确';
    showSettings = true;
  } else {
    friendlyMessage = '❌ ' + errorMessage;
    showRetry = true;
  }

  showMiniPlayer('error', friendlyMessage);

  // 显示错误不自动消失，需要用户手动关闭
  // 但添加重试或设置按钮
  if (showRetry || showSettings) {
    const controls = miniPlayer.querySelector('.tts-player-controls');
    controls.innerHTML = showSettings
      ? '<button class="tts-btn tts-btn-settings" title="打开设置">⚙️</button><button class="tts-btn tts-btn-close" title="关闭">✕</button>'
      : '<button class="tts-btn tts-btn-retry" title="重试">🔄</button><button class="tts-btn tts-btn-close" title="关闭">✕</button>';

    // 重新绑定关闭按钮
    miniPlayer.querySelector('.tts-btn-close').addEventListener('click', () => {
      hideMiniPlayer();
    });

    // 绑定设置按钮
    if (showSettings) {
      miniPlayer.querySelector('.tts-btn-settings').addEventListener('click', () => {
        chrome.runtime.openOptionsPage();
      });
    }

    // 绑定重试按钮 (暂时只关闭，实际重试需要记录上次操作)
    if (showRetry) {
      miniPlayer.querySelector('.tts-btn-retry').addEventListener('click', () => {
        hideMiniPlayer();
        // TODO: 实现重试逻辑
      });
    }
  }
}

// 页面加载完成后初始化
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
