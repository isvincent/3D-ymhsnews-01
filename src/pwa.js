// PWA：註冊 Service Worker、顯示「安裝」按鈕、提示新版本與離線狀態。
export function setupPWA({ toast }) {
  const btn = document.getElementById('btn-install');
  let deferred = null;

  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    btn.hidden = false;
  });
  addEventListener('appinstalled', () => { btn.hidden = true; deferred = null; toast('已安裝到裝置，之後可從主畫面直接開啟。'); });

  // iOS Safari 沒有安裝事件，改顯示操作提示
  if (isIOS && !standalone) btn.hidden = false;

  btn.addEventListener('click', async () => {
    if (deferred) {
      deferred.prompt();
      await deferred.userChoice;
      deferred = null; btn.hidden = true;
    } else if (isIOS) {
      toast('在 Safari 點「分享」→「加入主畫面」，就能像 App 一樣開啟。', 6000);
    }
  });

  addEventListener('offline', () => toast('目前離線：3D 展間仍可參觀，剪報 PDF 需要網路才能開啟。', 5000));
  addEventListener('online', () => toast('已恢復連線', 2000));

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        nw?.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) toast('網站已更新，重新整理後套用新版本。', 6000);
        });
      });
    }).catch((err) => console.warn('Service Worker 註冊失敗', err));
  }
}
