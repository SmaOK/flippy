// Flippy-秒翻 - 内容脚本
// 负责网页翻译、选词翻译、悬浮翻译功能

(function() {
  'use strict';
  
  // 配置存储
  let config = {
    engine: 'mymemory',
    apiKey: '',
    sourceLang: 'auto',
    targetLang: 'zh-CN',
    hoverTranslate: true,
    spaceTranslate: true
  };
  
  // 翻译API接口 - 多个备选端点以提高稳定性
  const API_ENDPOINTS = {
    // MyMemory - 免费每天1000次 (最稳定)
    mymemory: {
      url: 'https://api.mymemory.translated.net/get',
      method: 'GET',
      needKey: false,
      buildUrl: (text, source, target) => {
        const langPair = (source === 'auto' ? 'en' : source) + '|' + (target === 'zh-CN' ? 'zh' : target);
        return `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${langPair}`;
      },
      parse: (data) => data.responseData?.translatedText || text
    },
    // MyMemory 备用服务器
    mymemory2: {
      url: 'https://api.mymemory.translated.net/get',
      method: 'GET',
      needKey: false,
      buildUrl: (text, source, target) => {
        const langPair = (source === 'auto' ? 'auto' : source) + '|' + (target === 'zh-CN' ? 'zh' : target);
        return `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${langPair}`;
      },
      parse: (data) => data.responseData?.translatedText || text,
      delay: 1000 // 需要额外延迟
    },
    // LibreTranslate - 多个公共服务器
    libretranslate: {
      urls: [
        'https://libretranslate.com/translate',
        'https://translate.terraprint.co/translate',
        'https://translate.argosopentech.com/translate',
        'https://translate.fedilab.app/translate'
      ],
      method: 'POST',
      needKey: false,
      body: (text, source, target) => JSON.stringify({
        q: text,
        source: source === 'auto' ? 'auto' : source,
        target: target === 'zh-CN' ? 'zh' : target
      }),
      parse: (data) => data.translatedText
    },
    // 腾讯混元 - 免费API额度
    hunyuan: {
      url: 'https://hunyuanai.tencentcloudapi.com/v1/ai/chat/annoymous_chat',
      method: 'POST',
      needKey: false, // 匿名调用有限额
      headers: { 'Content-Type': 'application/json' },
      body: (text, source, target) => JSON.stringify({
        model: 'hunyuan-lite',
        messages: [
          { role: 'user', content: `请将以下${source === 'auto' ? '' : getLangName(source)}内容翻译成${getLangName(target)}：\n\n${text}` }
        ]
      }),
      parse: (data) => data.choices?.[0]?.message?.content || text,
      delay: 1500 // 大模型需要更长延迟
    },
    // 硅基流动 - 免费额度
    siliconflow: {
      url: 'https://api.siliconflow.cn/v1/chat/completions',
      method: 'POST',
      needKey: true,
      hint: '在 siliconflow.cn 注册获取免费额度',
      headers: { 'Content-Type': 'application/json' },
      body: (text, source, target) => JSON.stringify({
        model: 'THUDM/glm-4-flash',
        messages: [
          { role: 'system', content: '你是一个专业的翻译助手，请只翻译用户提供的文本，不要添加任何解释。' },
          { role: 'user', content: `将以下${source === 'auto' ? '' : getLangName(source)}内容翻译成${getLangName(target)}：\n\n${text}` }
        ],
        temperature: 0.3
      }),
      parse: (data) => data.choices?.[0]?.message?.content || text,
      delay: 1000
    },
    // DeepSeek - 免费API额度
    deepseek: {
      url: 'https://api.deepseek.com/v1/chat/completions',
      method: 'POST',
      needKey: true,
      hint: '在 platform.deepseek.com 注册获取免费额度',
      headers: { 'Content-Type': 'application/json' },
      body: (text, source, target) => JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: '你是一个专业的翻译助手，请只翻译用户提供的文本，不要添加任何解释。' },
          { role: 'user', content: `将以下${source === 'auto' ? '' : getLangName(source)}内容翻译成${getLangName(target)}：\n\n${text}` }
        ],
        temperature: 0.3
      }),
      parse: (data) => data.choices?.[0]?.message?.content || text,
      delay: 1000
    },
    // 谷歌翻译 - 免费接口 (官方标准API)
    google: {
      url: 'https://translate.googleapis.com/translate_a/single',
      method: 'GET',
      needKey: false,
      buildUrl: (text, source, target) => {
        const sl = source === 'auto' ? 'auto' : source;
        const tl = target === 'zh-CN' ? 'zh-CN' : target;
        return `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=${tl}&dt=t&q=${encodeURIComponent(text)}`;
      },
      parse: (data) => {
        if (!data || !data[0]) return text;
        return data[0].map(item => item[0]).join('');
      }
    },
    // 谷歌翻译备用端点 (使用 webapp 客户端)
    google2: {
      url: 'https://translate.googleapis.com/translate_a/single',
      method: 'GET',
      needKey: false,
      buildUrl: (text, source, target) => {
        const sl = source === 'auto' ? 'auto' : source;
        const tl = target === 'zh-CN' ? 'zh-CN' : target;
        return `https://translate.googleapis.com/translate_a/single?client=webapp&sl=${sl}&tl=${tl}&dt=t&q=${encodeURIComponent(text)}`;
      },
      parse: (data) => {
        if (!data || !data[0]) return text;
        return data[0].map(item => item[0]).join('');
      }
    },
    // 微软翻译 - 免费200万字符/月
    microsoft: {
      url: 'https://api.microsofttranslator.com/V2/Http.svc/Translate',
      method: 'GET',
      needKey: true,
      hint: '在 Azure 门户注册 Translator 服务获取免费额度',
      buildUrl: (text, source, target) => {
        const sl = source === 'auto' ? 'auto-detect' : source;
        const tl = target === 'zh-CN' ? 'zh-CHS' : target;
        return `https://api.microsofttranslator.com/V2/Http.svc/Translate?text=${encodeURIComponent(text)}&from=${sl}&to=${tl}`;
      },
      parse: (data) => {
        // 微软返回XML格式
        const match = data.match(/<string[^>]*>([^<]*)<\/string>/);
        return match ? match[1] : text;
      }
    },
    // DeepL - 免费50万字符/月
    deepl: {
      url: 'https://api-free.deepl.com/v2/translate',
      method: 'POST',
      needKey: true,
      hint: '在 deepl.com/pro 注册免费账号获取API Key',
      headers: { 'Content-Type': 'application/json' },
      body: (text, source, target) => JSON.stringify({
        text: [text],
        source_lang: source === 'auto' ? null : source.toUpperCase(),
        target_lang: (target === 'zh-CN' ? 'ZH' : target.toUpperCase())
      }),
      parse: (data) => data.translations?.[0]?.text || text
    },
    // 有道翻译 - 免费有限额
    youdao: {
      url: 'https://openapi.youdao.com/api',
      method: 'GET',
      needKey: true,
      hint: '在 ydtranslate.youdao.com 注册获取Key',
      buildUrl: (text, source, target) => {
        const appKey = config.apiKey || '';
        const salt = Date.now();
        const from = source === 'auto' ? 'auto' : source;
        const to = target === 'zh-CN' ? 'zh-CHS' : target;
        return `https://openapi.youdao.com/api?q=${encodeURIComponent(text)}&from=${from}&to=${to}&appKey=${appKey}&salt=${salt}`;
      },
      parse: (data) => data.translation?.[0] || text
    },
    // Yandex翻译 - 免费10万字符/月
    yandex: {
      url: 'https://translate.api.yandex.net/api/v1/tr.json/translate',
      method: 'GET',
      needKey: true,
      hint: '在 translate.yandex.com 获取API Key',
      buildUrl: (text, source, target) => {
        const key = config.apiKey || '';
        const lang = (source === 'auto' ? '' : source) + '-' + (target === 'zh-CN' ? 'zh' : target);
        return `https://translate.api.yandex.net/api/v1/tr.json/translate?id=${key}&text=${encodeURIComponent(text)}&lang=${lang}`;
      },
      parse: (data) => data.text?.[0] || text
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
  
  // 翻译函数 - 带重试机制和指数退避
  async function translate(text, sourceLang, targetLang, retryCount = 0) {
    if (!text || text.trim().length === 0) return '';
    
    const maxRetries = 3;
    const baseDelay = 500;
    
    const apiConfig = API_ENDPOINTS[config.engine];
    if (!apiConfig) {
      console.error('未知的翻译引擎:', config.engine);
      return text;
    }
    
    // 检查是否需要API Key
    if (apiConfig.needKey && !config.apiKey) {
      return '⚠️ 请先在插件设置中配置API Key';
    }
    
    // 如果引擎有延迟设置，先等待
    if (apiConfig.delay) {
      await new Promise(resolve => setTimeout(resolve, apiConfig.delay));
    }
    
    try {
      let url = apiConfig.url;
      let urls = apiConfig.urls; // 备用URL列表
      let headers = { 'Content-Type': 'application/json' };
      let body = null;
      
      // 如果有多个URL，尝试使用不同的服务器
      if (urls && urls.length > 0) {
        const urlIndex = retryCount % urls.length;
        url = urls[urlIndex];
      }
      
      // 如果有buildUrl方法，使用它构建URL（GET请求）
      if (apiConfig.buildUrl) {
        url = apiConfig.buildUrl(text, sourceLang, targetLang);
        // 添加API Key到URL参数（如果需要）
        if (config.apiKey && url.includes('appKey=')) {
          url += `&appKey=${config.apiKey}`;
        }
      } else if (apiConfig.body) {
        body = apiConfig.body(text, sourceLang, targetLang);
      }
      
      // 添加Authorization头（如果需要）
      if (apiConfig.headers) {
        if (typeof apiConfig.headers === 'function') {
          Object.assign(headers, apiHeaders(config.apiKey));
        } else {
          Object.assign(headers, apiConfig.headers);
        }
      }
      
      const response = await fetch(url, {
        method: apiConfig.method,
        headers: headers,
        body: body
      });
      
      // 如果返回429 (Too Many Requests)，尝试重试
      if (response.status === 429 && retryCount < maxRetries) {
        const delay = baseDelay * Math.pow(2, retryCount);
        console.log(`⏳ 触发限流 (429)，${delay}ms 后重试 (${retryCount + 1}/${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, delay));
        return translate(text, sourceLang, targetLang, retryCount + 1);
      }
      
      if (!response.ok) {
        // 如果是服务器错误(5xx)或限流(429)，尝试重试
        if ((response.status >= 500 || response.status === 429) && retryCount < maxRetries) {
          const delay = baseDelay * Math.pow(2, retryCount);
          console.log(`⏳ 服务器错误 (${response.status})，${delay}ms 后重试 (${retryCount + 1}/${maxRetries})`);
          await new Promise(resolve => setTimeout(resolve, delay));
          return translate(text, sourceLang, targetLang, retryCount + 1);
        }
        throw new Error(`HTTP ${response.status}`);
      }
      
      const responseText = await response.text();
      let data;
      
      // 尝试解析JSON，如果失败则返回原始文本
      try {
        data = JSON.parse(responseText);
      } catch (e) {
        // 对于微软翻译返回的XML
        data = responseText;
      }
      
      // 使用API的parse函数解析响应
      const translatedText = apiConfig.parse ? apiConfig.parse(data) : text;
      
      return translatedText;
    } catch (error) {
      console.error('翻译失败:', error);
      
      // 遇到网络错误时尝试重试
      if ((error.message.includes('Failed to fetch') || 
           error.message.includes('network') ||
           error.message.includes('timeout')) && 
          retryCount < maxRetries) {
        const delay = baseDelay * Math.pow(2, retryCount);
        console.log(`⏳ 网络错误，${delay}ms 后重试 (${retryCount + 1}/${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, delay));
        return translate(text, sourceLang, targetLang, retryCount + 1);
      }
      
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
        <span>⚡ Flippy-秒翻</span>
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
  
  console.log('Flippy-秒翻插件已加载');
})();