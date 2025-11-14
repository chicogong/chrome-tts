/**
 * 文本提取工具
 * 支持选中文本和智能文章提取
 */

const TextExtractor = {
  /**
   * 获取当前选中的文本
   * @returns {string} 选中的文本
   */
  getSelectedText() {
    const selection = window.getSelection();
    let text = selection.toString().trim();

    // 如果没有选中文本，尝试从输入框获取
    if (!text) {
      const activeElement = document.activeElement;
      if (activeElement && (activeElement.tagName === 'INPUT' || activeElement.tagName === 'TEXTAREA')) {
        const start = activeElement.selectionStart || 0;
        const end = activeElement.selectionEnd || 0;
        text = activeElement.value.substring(start, end).trim();
      }
    }

    return text;
  },

  /**
   * 智能提取页面主要内容
   * 使用简单的启发式算法识别文章正文
   * @returns {string} 提取的文本
   */
  extractPageContent() {
    // 首先尝试识别文章主体区域
    const article = this.findArticleContent();

    if (article) {
      return this.cleanText(article.innerText);
    }

    // 如果没找到，使用整个 body
    return this.cleanText(document.body.innerText);
  },

  /**
   * 查找文章主体内容
   * @returns {Element|null} 文章元素
   */
  findArticleContent() {
    // 常见的文章容器选择器
    const selectors = [
      'article',
      '[role="article"]',
      '[role="main"]',
      'main',
      '.article',
      '.post',
      '.content',
      '.entry-content',
      '.post-content',
      '#article',
      '#content',
      '#main'
    ];

    // 尝试每个选择器
    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (element && this.hasEnoughText(element)) {
        return element;
      }
    }

    // 如果没有找到，使用最大文本块启发式
    return this.findLargestTextBlock();
  },

  /**
   * 查找页面中最大的文本块
   * @returns {Element|null}
   */
  findLargestTextBlock() {
    const candidates = document.querySelectorAll('div, section, article');
    let maxLength = 0;
    let bestCandidate = null;

    candidates.forEach(element => {
      // 跳过导航、侧边栏等
      if (this.isUnwantedElement(element)) {
        return;
      }

      const text = element.innerText || '';
      const length = text.length;

      if (length > maxLength) {
        maxLength = length;
        bestCandidate = element;
      }
    });

    return bestCandidate;
  },

  /**
   * 检查元素是否包含足够的文本
   * @param {Element} element
   * @returns {boolean}
   */
  hasEnoughText(element) {
    const text = element.innerText || '';
    return text.length > 200; // 至少200字符
  },

  /**
   * 检查是否是不需要的元素
   * @param {Element} element
   * @returns {boolean}
   */
  isUnwantedElement(element) {
    const unwantedTags = ['nav', 'header', 'footer', 'aside', 'script', 'style'];
    const unwantedClasses = ['nav', 'menu', 'sidebar', 'footer', 'header', 'ad', 'advertisement'];
    const unwantedIds = ['nav', 'menu', 'sidebar', 'footer', 'header'];

    // 检查标签名
    if (unwantedTags.includes(element.tagName.toLowerCase())) {
      return true;
    }

    // 检查 class
    const classList = element.className.toLowerCase();
    if (unwantedClasses.some(cls => classList.includes(cls))) {
      return true;
    }

    // 检查 id
    const id = element.id.toLowerCase();
    if (unwantedIds.some(unwantedId => id.includes(unwantedId))) {
      return true;
    }

    return false;
  },

  /**
   * 清理文本
   * @param {string} text
   * @returns {string}
   */
  cleanText(text) {
    return text
      .replace(/\s+/g, ' ')          // 合并多个空白字符
      .replace(/\n\s*\n/g, '\n')     // 移除多余空行
      .trim();                        // 去除首尾空白
  },

  /**
   * 将长文本分块（智能在句子边界分割）
   * @param {string} text - 要分块的文本
   * @param {number} maxLength - 每块最大长度（默认 9000，留 1000 字符缓冲）
   * @returns {Array<string>} - 文本块数组
   */
  chunkText(text, maxLength = 9000) {
    // 如果文本长度在限制内，直接返回
    if (text.length <= maxLength) {
      return [text];
    }

    const chunks = [];
    const sentences = text.split(/([。！？\.!?]+)/); // 在句子边界分割，保留标点

    let currentChunk = '';

    for (let i = 0; i < sentences.length; i++) {
      const sentence = sentences[i];

      // 检查加上这句话是否会超长
      if ((currentChunk + sentence).length > maxLength) {
        // 如果当前块不为空，保存它
        if (currentChunk.length > 0) {
          chunks.push(currentChunk.trim());
          currentChunk = sentence;
        } else {
          // 单个句子太长，强制分割
          chunks.push(sentence.slice(0, maxLength).trim());
          currentChunk = sentence.slice(maxLength);
        }
      } else {
        currentChunk += sentence;
      }
    }

    // 添加最后一块
    if (currentChunk.length > 0) {
      chunks.push(currentChunk.trim());
    }

    return chunks;
  }
};

// 导出供 content script 使用
if (typeof window !== 'undefined') {
  window.TextExtractor = TextExtractor;
}
