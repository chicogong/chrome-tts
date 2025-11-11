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
      <div class="tts-player-status">准备播放...</div>
      <div class="tts-player-controls">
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
      gap: 15px;
    }

    .tts-player-status {
      flex: 1;
      font-size: 14px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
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
  const pauseBtn = miniPlayer.querySelector('.tts-btn-pause');
  const resumeBtn = miniPlayer.querySelector('.tts-btn-resume');

  switch (status) {
    case 'loading':
      statusEl.textContent = '正在生成语音...';
      statusEl.classList.add('tts-loading');
      pauseBtn.style.display = 'none';
      resumeBtn.style.display = 'none';
      break;

    case 'playing':
      statusEl.textContent = '正在播放';
      statusEl.classList.remove('tts-loading');
      pauseBtn.style.display = 'flex';
      resumeBtn.style.display = 'none';
      break;

    case 'paused':
      statusEl.textContent = '已暂停';
      statusEl.classList.remove('tts-loading');
      pauseBtn.style.display = 'none';
      resumeBtn.style.display = 'flex';
      break;

    case 'ended':
      statusEl.textContent = '播放完成';
      statusEl.classList.remove('tts-loading');
      pauseBtn.style.display = 'none';
      resumeBtn.style.display = 'none';
      break;

    case 'error':
      statusEl.textContent = '播放出错';
      statusEl.classList.remove('tts-loading');
      pauseBtn.style.display = 'none';
      resumeBtn.style.display = 'none';
      break;

    default:
      if (text) {
        statusEl.textContent = text;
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
  showMiniPlayer('error', errorMessage);
  setTimeout(() => hideMiniPlayer(), 3000);
}

// 页面加载完成后初始化
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
