// Flippy-秒翻 - 后台脚本

// 监听快捷键命令
chrome.commands.onCommand.addListener(async (command) => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  if (!tab) return;
  
  if (command === 'translate-selection') {
    chrome.tabs.sendMessage(tab.id, { type: 'translateSelection' });
  } else if (command === 'translate-page') {
    chrome.tabs.sendMessage(tab.id, { type: 'translatePage' });
  }
});

// 右键菜单 - 使用runtime.onInstalled确保只创建一次
chrome.runtime.onInstalled.addListener(() => {
  // 删除旧菜单（如果有）
  chrome.contextMenus?.removeAll(() => {
    // 然后创建新菜单
    chrome.contextMenus?.create({
      id: 'flippy-translate',
      title: '⚡ 用Flippy翻译',
      contexts: ['selection']
    });
  });
});

chrome.contextMenus?.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'flippy-translate' && info.selectionText) {
    chrome.tabs.sendMessage(tab.id, { 
      type: 'translateText', 
      text: info.selectionText 
    });
  }
});

// 安装时显示欢迎页面
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    chrome.tabs.create({
      url: 'welcome.html'
    });
  }
});