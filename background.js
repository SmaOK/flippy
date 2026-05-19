// Flippy-秒翻 - 后台脚本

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

// 右键菜单 - 防止重复创建
function createContextMenu() {
  try {
    // 先尝试删除已存在的菜单
    chrome.contextMenus?.remove('flippy-translate', () => {
      // 然后创建新的
      chrome.contextMenus?.create({
        id: 'flippy-translate',
        title: '⚡ 用Flippy翻译',
        contexts: ['selection']
      });
    });
  } catch (e) {
    console.log('创建右键菜单:', e);
  }
}

// 确保只创建一次
if (chrome.contextMenus) {
  createContextMenu();
}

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