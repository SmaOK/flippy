// 存储配置的键名
const STORAGE_KEY = 'anne-translator-config';

// API配置信息
const API_CONFIGS = {
  hunyuan: {
    name: '腾讯混元',
    needKey: true,
    hint: '在腾讯云开通混元API获取Key',
    url: 'https://cloud.tencent.com/document/product/1729/97764'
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
  libretranslate: {
    name: 'LibreTranslate',
    needKey: false,
    hint: '使用公共免费服务器'
  }
};

// 默认配置
const DEFAULT_CONFIG = {
  engine: 'libretranslate',
  apiKey: '',
  sourceLang: 'auto',
  targetLang: 'zh-CN',
  hoverTranslate: true,
  spaceTranslate: true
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
const saveBtn = document.getElementById('saveBtn');
const translatePageBtn = document.getElementById('translatePageBtn');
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
    spaceTranslate: spaceTranslateCheck.checked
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

// 页面加载时加载配置
document.addEventListener('DOMContentLoaded', loadConfig);