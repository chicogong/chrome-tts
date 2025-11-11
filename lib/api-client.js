/**
 * MiniMax TTS API 客户端
 * 处理所有 API 通信和音频转换
 */

class MinimaxAPIClient {
  constructor(config) {
    this.config = config || {};
    this.apiUrl = 'https://api.minimax.chat/v1/t2a_v2';
    this.timeout = 30000; // 30秒超时
  }

  /**
   * 更新配置
   */
  updateConfig(config) {
    this.config = config;
  }

  /**
   * 验证配置
   */
  validateConfig() {
    if (!this.config.apiKey || !this.config.groupId) {
      throw new Error('请先配置 API Key 和 Group ID');
    }

    // 验证 API Key 格式（JWT 通常以 eyJ 开头）
    if (!this.config.apiKey.startsWith('eyJ')) {
      throw new Error('API Key 格式不正确，应该以 eyJ 开头');
    }
  }

  /**
   * 生成语音
   * @param {string} text - 要转换的文本
   * @returns {Promise<string>} - 音频 Blob URL
   */
  async generateSpeech(text) {
    this.validateConfig();

    // 验证文本长度
    if (!text || text.trim().length === 0) {
      throw new Error('文本不能为空');
    }

    if (text.length > 10000) {
      throw new Error('文本长度不能超过 10000 字符');
    }

    const requestBody = {
      model: 'speech-01-turbo',
      text: text,
      stream: false,
      voice_setting: {
        voice_id: 'Chinese (Mandarin)_IntellectualGirl',
        speed: 1.0,
        vol: 1.0,
        pitch: 0,
        emotion: 'calm'
      },
      audio_setting: {
        sample_rate: 32000,
        bitrate: 128000,
        format: 'mp3',
        channel: 1
      }
    };

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.config.apiKey}`
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API 请求失败: ${response.status} ${errorText}`);
      }

      const result = await response.json();

      // 检查 API 响应状态
      if (!result.base_resp || result.base_resp.status_code !== 0) {
        const errorMsg = result.base_resp?.status_msg || 'API 返回错误';
        throw new Error(errorMsg);
      }

      // 检查是否有音频数据
      if (!result.data || !result.data.audio) {
        throw new Error('API 未返回音频数据');
      }

      // 转换 hex 音频为 Blob URL
      const audioUrl = this.hexToAudioUrl(result.data.audio);
      return audioUrl;

    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error('请求超时，请检查网络连接');
      }
      throw error;
    }
  }

  /**
   * 将 hex 字符串转换为音频 Blob URL
   * @param {string} hexString - hex 编码的音频数据
   * @returns {string} - Blob URL
   */
  hexToAudioUrl(hexString) {
    // 将 hex 字符串转换为 Uint8Array
    const bytes = new Uint8Array(hexString.length / 2);
    for (let i = 0; i < hexString.length; i += 2) {
      bytes[i / 2] = parseInt(hexString.slice(i, i + 2), 16);
    }

    // 创建 Blob 和 URL
    const blob = new Blob([bytes], { type: 'audio/mp3' });
    return URL.createObjectURL(blob);
  }

  /**
   * 释放音频 URL（防止内存泄漏）
   * @param {string} url - 要释放的 Blob URL
   */
  revokeAudioUrl(url) {
    if (url && url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
  }
}

// 导出（用于 service worker）
if (typeof module !== 'undefined' && module.exports) {
  module.exports = MinimaxAPIClient;
}
