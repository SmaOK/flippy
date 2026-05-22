// 存储配置的键名
const STORAGE_KEY = 'anne-translator-config';

// API配置信息
const API_CONFIGS = {
  // 免费无需Key
  google: {
    name: '谷歌翻译 (推荐)',
    needKey: false,
    hint: '无需配置，直接可用，最稳定'
  },
  google2: {
    name: '谷歌翻译 (备用)',
    needKey: false,
    hint: '使用 webapp 客户端，更稳定'
  },
  mymemory: {
    name: 'MyMemory',
    needKey: false,
    hint: '免费每日1000次'
  },
  mymemory2: {
    name: 'MyMemory (备用)',
    needKey: false,
    hint: '备用服务器'
  },
  libretranslate: {
    name: 'LibreTranslate',
    needKey: false,
    hint: '开源免费，多服务器备选'
  },
  // 需要API Key
  hunyuan: {
    name: '腾讯混元',
    needKey: true,
    hint: '在腾讯云开通混元API获取Key',
    url: 'https://cloud.tencent.com/document/product/1729/97764'
  },
  deepl: {
    name: 'DeepL',
    needKey: true,
    hint: '在 deepl.com/pro 注册免费账号获取API Key',
    url: 'https://www.deepl.com/pro-api'
  },
  microsoft: {
    name: '微软翻译',
    needKey: true,
    hint: '在 Azure 门户注册 Translator 服务获取免费额度',
    url: 'https://azure.microsoft.com/services/cognitive-services/translator/'
  },
  siliconflow: {
    name: '硅基流动',
    needKey: true,
    hint: '注册送余额，API Key在个人中心获取',
    url: 'https://siliconflow.cn'
  },
  deepseek: {
    name: 'DeepSeek',
    needKey: true,
    hint: '注册免费额度，API Key在设置中获取',
    url: 'https://platform.deepseek.com'
  },
  youdao: {
    name: '有道翻译',
    needKey: true,
    hint: '在 ydtranslate.youdao.com 注册获取Key',
    url: 'https://ai.youdao.com/'
  },
  yandex: {
    name: 'Yandex翻译',
    needKey: true,
    hint: '在 translate.yandex.com 获取API Key',
    url: 'https://translate.yandex.com/'
  }
};

// 默认配置 - 使用MyMemory更稳定
const DEFAULT_CONFIG = {
  engine: 'mymemory',
  apiKey: '',
  sourceLang: 'auto',
  targetLang: 'zh-CN',
  hoverTranslate: true,
  spaceTranslate: true,
  translateTitle: true,
  bilingualMode: true,
  translationStyle: 'default',
  minChar: 2
};

// DOM元素
const engineSelect = document.getElementById('engine');
const apiKeyInput = document.getElementById('apiKey');
const apiKeyGroup = document.getElementById('apiKeyGroup');
const apiHint = document.getElementById('apiHint');
const sourceLangSelect = document.getElementById('sourceLang');
const targetLangSelect = document.getElementById('targetLang');
const hoverTranslateCheck = document.getElementById('hoverTranslate');
const spaceTranslateCheck = document.getElementById('spaceTranslate');
const translateTitleCheck = document.getElementById('translateTitle');
const bilingualModeCheck = document.getElementById('bilingualMode');
const translationStyleSelect = document.getElementById('translationStyle');
const minCharInput = document.getElementById('minChar');
const saveBtn = document.getElementById('saveBtn');
const translatePageBtn = document.getElementById('translatePageBtn');
const resetBtn = document.getElementById('resetBtn');
const statusDiv = document.getElementById('status');

// 显示状态消息
function showStatus(message, type) {
  statusDiv.textContent = message;
  statusDiv.className = 'status ' + type;
  statusDiv.style.display = 'block';
  setTimeout(() => {
    statusDiv.style.display = 'none';
  }, 3000);
}

// 加载配置
async function loadConfig() {
  try {
    const result = await chrome.storage.sync.get(STORAGE_KEY);
    const config = result[STORAGE_KEY] || DEFAULT_CONFIG;
    
    engineSelect.value = config.engine;
    apiKeyInput.value = config.apiKey || '';
    sourceLangSelect.value = config.sourceLang;
    targetLangSelect.value = config.targetLang;
    hoverTranslateCheck.checked = config.hoverTranslate;
    spaceTranslateCheck.checked = config.spaceTranslate;
    translateTitleCheck.checked = config.translateTitle !== false;
    bilingualModeCheck.checked = config.bilingualMode !== false;
    translationStyleSelect.value = config.translationStyle || 'default';
    minCharInput.value = config.minChar || 2;
    
    updateApiKeyUI();
  } catch (error) {
    console.error('加载配置失败:', error);
  }
}

// 更新API Key UI显示
function updateApiKeyUI() {
  const engine = engineSelect.value;
  const config = API_CONFIGS[engine];
  
  if (config.needKey) {
    apiKeyGroup.style.display = 'block';
    apiHint.textContent = config.hint;
  } else {
    apiKeyGroup.style.display = 'none';
    apiKeyInput.value = '';
    apiHint.textContent = '';
  }
}

// 保存配置
async function saveConfig() {
  const config = {
    engine: engineSelect.value,
    apiKey: apiKeyInput.value,
    sourceLang: sourceLangSelect.value,
    targetLang: targetLangSelect.value,
    hoverTranslate: hoverTranslateCheck.checked,
    spaceTranslate: spaceTranslateCheck.checked,
    translateTitle: translateTitleCheck.checked,
    bilingualMode: bilingualModeCheck.checked,
    translationStyle: translationStyleSelect.value,
    minChar: parseInt(minCharInput.value) || 2
  };
  
  // 检查是否需要API Key
  const engineConfig = API_CONFIGS[config.engine];
  if (engineConfig.needKey && !config.apiKey) {
    showStatus(`请输入${engineConfig.name}的API Key`, 'error');
    return;
  }
  
  try {
    await chrome.storage.sync.set({ [STORAGE_KEY]: config });
    showStatus('设置已保存!', 'success');
    
    // 通知content script更新配置
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
      chrome.tabs.sendMessage(tab.id, { type: 'configUpdated', config });
    }
  } catch (error) {
    console.error('保存配置失败:', error);
    showStatus('保存失败: ' + error.message, 'error');
  }
}

// 重置配置
async function resetConfig() {
  if (confirm('确定要重置所有设置为默认值吗？')) {
    try {
      await chrome.storage.sync.set({ [STORAGE_KEY]: DEFAULT_CONFIG });
      loadConfig();
      showStatus('已重置为默认设置!', 'success');
    } catch (error) {
      console.error('重置失败:', error);
    }
  }
}

// 翻译当前页面
async function translatePage() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
      showStatus('正在翻译页面...', 'success');
      chrome.tabs.sendMessage(tab.id, { type: 'translatePage' });
      setTimeout(() => {
        showStatus('翻译完成!', 'success');
      }, 1500);
    }
  } catch (error) {
    console.error('翻译页面失败:', error);
    showStatus('翻译失败: ' + error.message, 'error');
  }
}

// 事件监听
engineSelect.addEventListener('change', updateApiKeyUI);
saveBtn.addEventListener('click', saveConfig);
translatePageBtn.addEventListener('click', translatePage);
resetBtn.addEventListener('click', resetConfig);

// 页面加载时加载配置
document.addEventListener('DOMContentLoaded', loadConfig);