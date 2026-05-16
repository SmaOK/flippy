// Anne翻译 - 后台脚本

// 监听快捷键命令
chrome.commands.onCommand.addListener(async (command) => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  if (!tab) return;
  
  if (command === 'translate-selection') {
    // 发送消息给content script翻译选中文本
    chrome.tabs.sendMessage(tab.id, { type: 'translateSelection' });
  } else if (command === 'translate-page') {
    // 翻译整个页面
    chrome.tabs.sendMessage(tab.id, { type: 'translatePage' });
  }
});

// 右键菜单
chrome.contextMenus?.create({
  id: 'translateWithAnne',
  title: '🧠 用Anne翻译',
  contexts: ['selection']
});

chrome.contextMenus?.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'translateWithAnne' && info.selectionText) {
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