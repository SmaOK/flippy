// Anne翻译 - 内容脚本
// 负责网页翻译、选词翻译、悬浮翻译功能

(function() {
  'use strict';
  
  // 配置存储
  let config = {
    engine: 'libretranslate',
    apiKey: '',
    sourceLang: 'auto',
    targetLang: 'zh-CN',
    hoverTranslate: true,
    spaceTranslate: true
  };
  
  // 翻译API接口
  const API_ENDPOINTS = {
    libretranslate: {
      url: 'https://libretranslate.com/translate',
      method: 'POST',
      body: (text, source, target) => JSON.stringify({
        q: text,
        source: source === 'auto' ? 'auto' : source,
        target: target
      })
    },
    hunyuan: {
      url: 'https://hunyuanai.tencentcloudapi.com/v1/ai/chat/annoymous_chat',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: (text, source, target) => JSON.stringify({
        model: 'hunyuan-lite',
        messages: [
          { role: 'user', content: `请将以下${source === 'auto' ? '' : getLangName(source)}内容翻译成${getLangName(target)}：\n\n${text}` }
        ]
      })
    },
    siliconflow: {
      url: 'https://api.siliconflow.cn/v1/chat/completions',
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': (apiKey) => `Bearer ${apiKey}`
      },
      body: (text, source, target) => JSON.stringify({
        model: 'THUDM/glm-4-flash',
        messages: [
          { role: 'system', content: '你是一个专业的翻译助手，请只翻译用户提供的文本，不要添加任何解释。' },
          { role: 'user', content: `将以下${source === 'auto' ? '' : getLangName(source)}内容翻译成${getLangName(target)}：\n\n${text}` }
        ],
        temperature: 0.3
      })
    },
    deepseek: {
      url: 'https://api.deepseek.com/v1/chat/completions',
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': (apiKey) => `Bearer ${apiKey}`
      },
      body: (text, source, target) => JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: '你是一个专业的翻译助手，请只翻译用户提供的文本，不要添加任何解释。' },
          { role: 'user', content: `将以下${source === 'auto' ? '' : getLangName(source)}内容翻译成${getLangName(target)}：\n\n${text}` }
        ],
        temperature: 0.3
      })
    }
  };
  
  // 获取语言名称
  function getLangName(code) {
    const langMap = {
      'zh-CN': '中文',
      'zh': '中文',
      'en': '英语',
      'ja': '日语',
      'ko': '韩语',
      'fr': '法语',
      'de': '德语',
      'es': '西班牙语',
      'ru': '俄语'
    };
    return langMap[code] || code;
  }
  
  // 翻译函数
  async function translate(text, sourceLang, targetLang) {
    if (!text || text.trim().length === 0) return '';
    
    const apiConfig = API_ENDPOINTS[config.engine];
    if (!apiConfig) {
      console.error('未知的翻译引擎:', config.engine);
      return text;
    }
    
    try {
      const headers = {
        'Content-Type': 'application/json'
      };
      
      if (apiConfig.headers) {
        Object.assign(headers, typeof apiConfig.headers === 'function' 
          ? apiConfig.headers(config.apiKey) 
          : apiConfig.headers);
      }
      
      const response = await fetch(apiConfig.url, {
        method: apiConfig.method,
        headers: headers,
        body: apiConfig.body(text, sourceLang, targetLang)
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const data = await response.json();
      
      // 解析不同API的响应
      let translatedText = text;
      if (config.engine === 'libretranslate') {
        translatedText = data.translatedText;
      } else if (config.engine === 'hunyuan') {
        if (data.choices && data.choices[0]) {
          translatedText = data.choices[0].message.content;
        }
      } else if (config.engine === 'siliconflow' || config.engine === 'deepseek') {
        if (data.choices && data.choices[0]) {
          translatedText = data.choices[0].message.content;
        }
      }
      
      return translatedText;
    } catch (error) {
      console.error('翻译失败:', error);
      return `翻译失败: ${error.message}`;
    }
  }
  
  // 创建浮动翻译气泡
  let tooltip = null;
  
  function createTooltip() {
    if (tooltip) return tooltip;
    
    tooltip = document.createElement('div');
    tooltip.className = 'anne-translator-tooltip';
    tooltip.innerHTML = `
      <div class="tooltip-header">
        <span>🧠 Anne翻译</span>
        <button class="tooltip-close">&times;</button>
      </div>
      <div class="tooltip-content"></div>
    `;
    document.body.appendChild(tooltip);
    
    // 关闭按钮事件
    tooltip.querySelector('.tooltip-close').addEventListener('click', () => {
      tooltip.style.display = 'none';
    });
    
    return tooltip;
  }
  
  // 显示翻译结果
  function showTooltip(x, y, original, translated) {
    const tip = createTooltip();
    const content = tip.querySelector('.tooltip-content');
    
    content.innerHTML = `
      <div class="original-text">${escapeHtml(original)}</div>
      <div class="translated-text">${escapeHtml(translated)}</div>
    `;
    
    tip.style.display = 'block';
    tip.style.left = `${x}px`;
    tip.style.top = `${y + 20}px`;
    
    // 边界检测
    const rect = tip.getBoundingClientRect();
    if (rect.right > window.innerWidth) {
      tip.style.left = `${window.innerWidth - rect.width - 10}px`;
    }
    if (rect.bottom > window.innerHeight) {
      tip.style.top = `${y - rect.height - 20}px`;
    }
  }
  
  // HTML转义
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
  
  // 选词翻译
  let lastSelectedText = '';
  let lastTranslateTime = 0;
  
  document.addEventListener('mouseup', async (e) => {
    if (!config.hoverTranslate) return;
    
    // 检查是否是Ctrl+悬停
    if (!e.ctrlKey) return;
    
    const selection = window.getSelection();
    const selectedText = selection.toString().trim();
    
    // 防止重复翻译
    if (!selectedText || selectedText === lastSelectedText) return;
    if (Date.now() - lastTranslateTime < 500) return;
    
    lastSelectedText = selectedText;
    lastTranslateTime = Date.now();
    
    // 显示加载状态
    const tip = createTooltip();
    tip.style.display = 'block';
    tip.style.left = `${e.pageX}px`;
    tip.style.top = `${e.pageY + 20}px`;
    tip.querySelector('.tooltip-content').innerHTML = '<div class="loading">翻译中...</div>';
    
    const translated = await translate(selectedText, config.sourceLang, config.targetLang);
    showTooltip(e.pageX, e.pageY, selectedText, translated);
  });
  
  // 空格即时翻译
  let spaceCount = 0;
  let lastSpaceTime = 0;
  let inputBuffer = '';
  
  document.addEventListener('keydown', async (e) => {
    if (!config.spaceTranslate) return;
    if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') return;
    if (e.target.isContentEditable) return;
    
    if (e.key === ' ' || e.code === 'Space') {
      const now = Date.now();
      
      // 重置计数如果超过500ms
      if (now - lastSpaceTime > 500) {
        spaceCount = 0;
        inputBuffer = '';
      }
      
      lastSpaceTime = now;
      spaceCount++;
      
      // 获取当前输入框的内容
      const input = e.target;
      const cursorPos = input.selectionStart;
      const textBeforeCursor = input.value.substring(0, cursorPos);
      
      // 检测是否连续按了3下空格
      if (spaceCount >= 3) {
        spaceCount = 0;
        
        // 获取最后一个单词/句子
        const match = textBeforeCursor.match(/(\S+)\s*$/);
        if (match) {
          const textToTranslate = match[1];
          
          // 翻译
          const translated = await translate(textToTranslate, config.sourceLang, config.targetLang);
          
          // 替换文本
          const newText = textBeforeCursor.replace(/(\S+)\s*$/, translated + ' ');
          input.value = newText + input.value.substring(cursorPos);
          
          // 移动光标
          const newCursorPos = cursorPos + (translated.length - textToTranslate.length);
          input.setSelectionRange(newCursorPos, newCursorPos);
        }
      }
    }
  });
  
  // 页面翻译功能
  async function translatePage() {
    const translateElements = (elements) => {
      elements.forEach(el => {
        if (el.childNodes.length === 1 && el.childNodes[0].nodeType === Node.TEXT_NODE) {
          const text = el.textContent.trim();
          if (text.length > 10 && text.length < 5000) {
            // 标记已翻译
            if (!el.dataset.anneTranslated) {
              el.dataset.anneOriginal = text;
              el.dataset.anneTranslated = 'true';
              
              translate(text, config.sourceLang, config.targetLang).then(translated => {
                el.textContent = translated;
              });
            }
          }
        }
      });
    };
    
    // 翻译主要内容区域
    const selectors = ['p', 'li', 'td', 'th', 'article', 'section', 'div'];
    selectors.forEach(sel => {
      const elements = document.querySelectorAll(sel);
      translateElements(Array.from(elements));
    });
  }
  
  // 监听来自popup的消息
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'configUpdated') {
      config = message.config;
    } else if (message.type === 'translatePage') {
      translatePage();
    } else if (message.type === 'translateText') {
      translate(message.text, config.sourceLang, config.targetLang).then(result => {
        sendResponse({ result });
      });
      return true; // 异步响应
    }
  });
  
  // 从存储加载配置
  chrome.storage.sync.get('anne-translator-config', (result) => {
    if (result['anne-translator-config']) {
      config = { ...config, ...result['anne-translator-config'] };
    }
  });
  
  console.log('Anne翻译插件已加载');
})();