/**
 * 音频播放管理器
 * 处理音频播放、暂停、停止等控制
 */

class AudioPlayer {
  constructor() {
    this.audio = null;
    this.currentUrl = null;
    this.listeners = {
      play: [],
      pause: [],
      ended: [],
      error: []
    };
  }

  /**
   * 播放音频
   * @param {string} url - 音频 Blob URL
   */
  async play(url) {
    // 如果正在播放其他音频，先停止
    if (this.audio) {
      this.stop();
    }

    this.currentUrl = url;
    this.audio = new Audio(url);

    // 绑定事件
    this.audio.onplay = () => this.emit('play');
    this.audio.onpause = () => this.emit('pause');
    this.audio.onended = () => {
      this.emit('ended');
      this.cleanup();
    };
    this.audio.onerror = (error) => {
      this.emit('error', error);
      this.cleanup();
    };

    try {
      await this.audio.play();
    } catch (error) {
      this.cleanup();
      throw new Error('音频播放失败: ' + error.message);
    }
  }

  /**
   * 暂停播放
   */
  pause() {
    if (this.audio && !this.audio.paused) {
      this.audio.pause();
    }
  }

  /**
   * 恢复播放
   */
  resume() {
    if (this.audio && this.audio.paused) {
      this.audio.play();
    }
  }

  /**
   * 停止播放
   */
  stop() {
    if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
    }
    this.cleanup();
  }

  /**
   * 检查是否正在播放
   * @returns {boolean}
   */
  isPlaying() {
    return this.audio && !this.audio.paused;
  }

  /**
   * 清理资源
   */
  cleanup() {
    if (this.currentUrl) {
      URL.revokeObjectURL(this.currentUrl);
      this.currentUrl = null;
    }
    if (this.audio) {
      this.audio.onplay = null;
      this.audio.onpause = null;
      this.audio.onended = null;
      this.audio.onerror = null;
      this.audio = null;
    }
  }

  /**
   * 添加事件监听器
   * @param {string} event - 事件名称 (play, pause, ended, error)
   * @param {Function} callback - 回调函数
   */
  on(event, callback) {
    if (this.listeners[event]) {
      this.listeners[event].push(callback);
    }
  }

  /**
   * 移除事件监听器
   * @param {string} event - 事件名称
   * @param {Function} callback - 回调函数
   */
  off(event, callback) {
    if (this.listeners[event]) {
      this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
    }
  }

  /**
   * 触发事件
   * @param {string} event - 事件名称
   * @param {*} data - 事件数据
   */
  emit(event, data) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(callback => callback(data));
    }
  }
}

// 导出供使用
if (typeof window !== 'undefined') {
  window.AudioPlayer = AudioPlayer;
}
