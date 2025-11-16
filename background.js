/**
 * Background Service Worker
 * 处理 API 调用、右键菜单、快捷键等
 */

// 导入 API 客户端（注意：Service Worker 需要用 importScripts）
importScripts('lib/api-client.js');

// ==================== 常量定义 ====================
const MAX_CHUNK_LENGTH = 9000;
const CHUNK_DELAY_MS = 100; // 每字符估算延迟（毫秒）

// ==================== 全局状态 ====================
let apiClient = null;

// 初始化
chrome.runtime.onInstalled.addListener(async (details) => {
  console.log('简易 TTS 朗读扩展已安装');

  // 创建右键菜单
  chrome.contextMenus.create({
    id: 'read-selection',
    title: '朗读所选文字',
    contexts: ['selection']
  });

  // 初始化配置
  const { config } = await chrome.storage.sync.get(['config']);
  if (!config) {
    await chrome.storage.sync.set({
      config: {
        apiKey: '',
        groupId: ''
      }
    });
  }

  // 初始化 API 客户端
  if (config && config.apiKey) {
    apiClient = new MinimaxAPIClient(config);
  }

  // 首次安装时打开欢迎页面
  if (details.reason === 'install') {
    chrome.runtime.openOptionsPage();
  }
});

// 监听配置变化
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'sync' && changes.config) {
    const newConfig = changes.config.newValue;
    if (newConfig && newConfig.apiKey) {
      apiClient = new MinimaxAPIClient(newConfig);
      console.log('配置已更新');
    }
  }
});

// 右键菜单点击事件
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'read-selection' && info.selectionText) {
    readText(info.selectionText, tab.id);
  }
});

// 快捷键命令
chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'read-selection') {
    // 获取当前标签页
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    // 执行脚本获取选中文本
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      function: () => window.TextExtractor.getSelectedText()
    });

    if (results[0]?.result) {
      readText(results[0].result, tab.id);
    }
  }
});

// 监听来自 popup 和 content script 的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'generateSpeech') {
    handleGenerateSpeech(request.text)
      .then(sendResponse)
      .catch(error => sendResponse({ error: error.message }));
    return true; // 保持消息通道开放
  }

  if (request.action === 'getConfig') {
    chrome.storage.sync.get(['config']).then(result => {
      sendResponse(result.config || {});
    });
    return true;
  }

  if (request.action === 'readSelectedText') {
    chrome.tabs.query({ active: true, currentWindow: true }).then(tabs => {
      chrome.scripting.executeScript({
        target: { tabId: tabs[0].id },
        function: () => window.TextExtractor.getSelectedText()
      }).then(results => {
        if (results[0]?.result) {
          readText(results[0].result, tabs[0].id);
          sendResponse({ success: true });
        } else {
          sendResponse({ error: '未选中任何文字' });
        }
      });
    });
    return true;
  }

  if (request.action === 'readPageContent') {
    chrome.tabs.query({ active: true, currentWindow: true }).then(tabs => {
      chrome.scripting.executeScript({
        target: { tabId: tabs[0].id },
        function: () => window.TextExtractor.extractPageContent()
      }).then(results => {
        if (results[0]?.result) {
          readText(results[0].result, tabs[0].id);
          sendResponse({ success: true });
        } else {
          sendResponse({ error: '无法获取页面内容' });
        }
      });
    });
    return true;
  }
});

/**
 * 生成语音
 * @param {string} text - 文本
 * @returns {Promise<Object>}
 */
async function handleGenerateSpeech(text) {
  try {
    // 确保 API 客户端已初始化
    if (!apiClient) {
      const { config } = await chrome.storage.sync.get(['config']);
      if (!config || !config.apiKey) {
        throw new Error('请先配置 API Key');
      }
      apiClient = new MinimaxAPIClient(config);
    }

    const audioUrl = await apiClient.generateSpeech(text);
    return { success: true, audioUrl };

  } catch (error) {
    console.error('生成语音失败:', error);
    return { success: false, error: error.message };
  }
}

/**
 * 简单的文本分块函数（在 background 中使用）
 * @param {string} text - 要分块的文本
 * @param {number} maxLength - 最大长度
 * @returns {Array<string>} - 文本块数组
 */
function chunkTextSimple(text, maxLength = MAX_CHUNK_LENGTH) {
  if (text.length <= maxLength) {
    return [text];
  }

  const chunks = [];
  const sentences = text.split(/([。！？\.!?]+)/);
  let currentChunk = '';

  for (let i = 0; i < sentences.length; i++) {
    const sentence = sentences[i];
    if ((currentChunk + sentence).length > maxLength) {
      if (currentChunk.length > 0) {
        chunks.push(currentChunk.trim());
        currentChunk = sentence;
      } else {
        chunks.push(sentence.slice(0, maxLength).trim());
        currentChunk = sentence.slice(maxLength);
      }
    } else {
      currentChunk += sentence;
    }
  }

  if (currentChunk.length > 0) {
    chunks.push(currentChunk.trim());
  }

  return chunks;
}

/**
 * 朗读文本
 * @param {string} text - 要朗读的文本
 * @param {number} tabId - 标签页 ID
 */
async function readText(text, tabId) {
  try {
    if (!text || text.trim().length === 0) {
      throw new Error('文本为空');
    }

    // 检查文本长度，必要时分块
    const chunks = chunkTextSimple(text);
    const totalChunks = chunks.length;

    if (totalChunks > 1) {
      console.log(`文本较长，已分为 ${totalChunks} 部分`);
    }

    // 逐个处理文本块
    for (let i = 0; i < totalChunks; i++) {
      const chunk = chunks[i];
      const partInfo = totalChunks > 1 ? ` (第 ${i + 1}/${totalChunks} 部分)` : '';

      // 向 content script 发送开始播放的消息
      chrome.tabs.sendMessage(tabId, {
        action: 'showPlayer',
        status: 'loading',
        text: `正在生成语音...${partInfo}`
      });

      // 生成语音
      const result = await handleGenerateSpeech(chunk);

      if (result.success) {
        // 向 content script 发送播放音频的消息
        chrome.tabs.sendMessage(tabId, {
          action: 'playAudio',
          audioUrl: result.audioUrl
        });

        // 如果有多个块，等待当前块播放完成再播放下一个
        if (i < totalChunks - 1) {
          // 估算播放时间（每字符 100ms）
          const estimatedDuration = chunk.length * CHUNK_DELAY_MS;
          await new Promise(resolve => setTimeout(resolve, estimatedDuration));
        }
      } else {
        chrome.tabs.sendMessage(tabId, {
          action: 'showError',
          error: result.error
        });
        break; // 出错则停止处理后续块
      }
    }

  } catch (error) {
    console.error('朗读失败:', error);
    chrome.tabs.sendMessage(tabId, {
      action: 'showError',
      error: error.message
    });
  }
}
