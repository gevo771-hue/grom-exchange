/*
 * GROM "Install the app" badges (Android / iPhone) for the PWA.
 * Renders into every [data-grom-app-badges] host and wires [data-grom-app-install] buttons.
 * Android/desktop Chrome: uses the browser's install prompt when it is available,
 * otherwise shows the manual steps. iPhone: Safari has no install API, so it shows the steps.
 * Everything is hidden once the site already runs as an installed app.
 */
(function () {
  'use strict';
  if (window.__gromPwaInstall) return;
  window.__gromPwaInstall = true;

  var T = {
    en: {
      on: 'Install on', android: 'Android', iphone: 'iPhone', nav: 'Install app', close: 'Close',
      aTitle: 'Install GROM on Android',
      aSteps: ['Open grom.exchange in Chrome.', 'Tap the ⋮ menu in the top right corner.', 'Choose “Install app” or “Add to Home screen”.'],
      iTitle: 'Install GROM on iPhone',
      iSteps: ['Open grom.exchange in Safari.', 'Tap Share (the square with an arrow).', 'Choose “Add to Home Screen”, then “Add”.'],
      qr: 'Scan with your phone camera to open GROM', done: 'GROM is installed. Open it from your home screen.'
    },
    ru: {
      on: 'Установить на', android: 'Android', iphone: 'iPhone', nav: 'Установить приложение', close: 'Закрыть',
      aTitle: 'Установить GROM на Android',
      aSteps: ['Откройте grom.exchange в Chrome.', 'Нажмите меню ⋮ в правом верхнем углу.', 'Выберите «Установить приложение» или «Добавить на главный экран».'],
      iTitle: 'Установить GROM на iPhone',
      iSteps: ['Откройте grom.exchange в Safari.', 'Нажмите «Поделиться» (квадрат со стрелкой).', 'Выберите «На экран Домой», затем «Добавить».'],
      qr: 'Наведите камеру телефона, чтобы открыть GROM', done: 'GROM установлен. Откройте его с главного экрана.'
    },
    es: {
      on: 'Instalar en', android: 'Android', iphone: 'iPhone', nav: 'Instalar app', close: 'Cerrar',
      aTitle: 'Instala GROM en Android',
      aSteps: ['Abre grom.exchange en Chrome.', 'Toca el menú ⋮ arriba a la derecha.', 'Elige «Instalar aplicación» o «Añadir a pantalla de inicio».'],
      iTitle: 'Instala GROM en iPhone',
      iSteps: ['Abre grom.exchange en Safari.', 'Toca Compartir (el cuadrado con una flecha).', 'Elige «Añadir a pantalla de inicio» y luego «Añadir».'],
      qr: 'Escanea con la cámara del teléfono para abrir GROM', done: 'GROM está instalado. Ábrelo desde tu pantalla de inicio.'
    },
    pt: {
      on: 'Instalar no', android: 'Android', iphone: 'iPhone', nav: 'Instalar app', close: 'Fechar',
      aTitle: 'Instale o GROM no Android',
      aSteps: ['Abra grom.exchange no Chrome.', 'Toque no menu ⋮ no canto superior direito.', 'Escolha “Instalar app” ou “Adicionar à tela inicial”.'],
      iTitle: 'Instale o GROM no iPhone',
      iSteps: ['Abra grom.exchange no Safari.', 'Toque em Compartilhar (o quadrado com uma seta).', 'Escolha “Adicionar à Tela de Início” e depois “Adicionar”.'],
      qr: 'Aponte a câmera do celular para abrir o GROM', done: 'O GROM está instalado. Abra-o pela tela inicial.'
    },
    tr: {
      on: 'Yükle:', android: 'Android', iphone: 'iPhone', nav: 'Uygulamayı yükle', close: 'Kapat',
      aTitle: 'GROM’u Android’e yükleyin',
      aSteps: ['grom.exchange’i Chrome’da açın.', 'Sağ üstteki ⋮ menüsüne dokunun.', '“Uygulamayı yükle” veya “Ana ekrana ekle”yi seçin.'],
      iTitle: 'GROM’u iPhone’a yükleyin',
      iSteps: ['grom.exchange’i Safari’de açın.', 'Paylaş’a (oklu kare) dokunun.', '“Ana Ekrana Ekle”yi, ardından “Ekle”yi seçin.'],
      qr: 'GROM’u açmak için telefon kamerasıyla tarayın', done: 'GROM yüklendi. Ana ekranınızdan açın.'
    },
    vi: {
      on: 'Cài trên', android: 'Android', iphone: 'iPhone', nav: 'Cài ứng dụng', close: 'Đóng',
      aTitle: 'Cài GROM trên Android',
      aSteps: ['Mở grom.exchange bằng Chrome.', 'Nhấn menu ⋮ ở góc trên bên phải.', 'Chọn “Cài đặt ứng dụng” hoặc “Thêm vào màn hình chính”.'],
      iTitle: 'Cài GROM trên iPhone',
      iSteps: ['Mở grom.exchange bằng Safari.', 'Nhấn Chia sẻ (hình vuông có mũi tên).', 'Chọn “Thêm vào MH chính”, rồi “Thêm”.'],
      qr: 'Quét bằng camera điện thoại để mở GROM', done: 'Đã cài GROM. Mở từ màn hình chính.'
    },
    id: {
      on: 'Pasang di', android: 'Android', iphone: 'iPhone', nav: 'Pasang aplikasi', close: 'Tutup',
      aTitle: 'Pasang GROM di Android',
      aSteps: ['Buka grom.exchange di Chrome.', 'Ketuk menu ⋮ di kanan atas.', 'Pilih “Instal aplikasi” atau “Tambahkan ke Layar utama”.'],
      iTitle: 'Pasang GROM di iPhone',
      iSteps: ['Buka grom.exchange di Safari.', 'Ketuk Bagikan (kotak dengan panah).', 'Pilih “Tambah ke Layar Utama”, lalu “Tambah”.'],
      qr: 'Pindai dengan kamera ponsel untuk membuka GROM', done: 'GROM sudah terpasang. Buka dari layar utama.'
    },
    ar: {
      on: 'ثبّت على', android: 'Android', iphone: 'iPhone', nav: 'تثبيت التطبيق', close: 'إغلاق',
      aTitle: 'ثبّت GROM على Android',
      aSteps: ['افتح grom.exchange في Chrome.', 'اضغط على القائمة ⋮ في الأعلى.', 'اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».'],
      iTitle: 'ثبّت GROM على iPhone',
      iSteps: ['افتح grom.exchange في Safari.', 'اضغط مشاركة (المربع مع السهم).', 'اختر «إضافة إلى الشاشة الرئيسية» ثم «إضافة».'],
      qr: 'امسح بكاميرا الهاتف لفتح GROM', done: 'تم تثبيت GROM. افتحه من الشاشة الرئيسية.'
    },
    zh: {
      on: '安装到', android: 'Android', iphone: 'iPhone', nav: '安装应用', close: '关闭',
      aTitle: '在 Android 上安装 GROM',
      aSteps: ['用 Chrome 打开 grom.exchange。', '点按右上角的 ⋮ 菜单。', '选择“安装应用”或“添加到主屏幕”。'],
      iTitle: '在 iPhone 上安装 GROM',
      iSteps: ['用 Safari 打开 grom.exchange。', '点按“分享”（带箭头的方框）。', '选择“添加到主屏幕”，然后点“添加”。'],
      qr: '用手机相机扫码打开 GROM', done: 'GROM 已安装，请从主屏幕打开。'
    },
    hi: {
      on: 'इंस्टॉल करें', android: 'Android', iphone: 'iPhone', nav: 'ऐप इंस्टॉल करें', close: 'बंद करें',
      aTitle: 'Android पर GROM इंस्टॉल करें',
      aSteps: ['Chrome में grom.exchange खोलें।', 'ऊपर दाईं ओर ⋮ मेनू पर टैप करें।', '“ऐप इंस्टॉल करें” या “होम स्क्रीन पर जोड़ें” चुनें।'],
      iTitle: 'iPhone पर GROM इंस्टॉल करें',
      iSteps: ['Safari में grom.exchange खोलें।', 'शेयर (तीर वाला चौकोर) पर टैप करें।', '“होम स्क्रीन में जोड़ें” और फिर “जोड़ें” चुनें।'],
      qr: 'GROM खोलने के लिए फ़ोन कैमरे से स्कैन करें', done: 'GROM इंस्टॉल हो गया। इसे होम स्क्रीन से खोलें।'
    }
  };

  // Computer (desktop) install strings, merged into T below.
  var P = {
    en: { pc: 'Computer', pcTitle: 'Install GROM on your computer', now: 'Install now',
      pcChrome: ['Open grom.exchange in Chrome or Edge.', 'Click the install icon at the right end of the address bar (a screen with an arrow).', 'Click “Install”. GROM opens in its own window.'],
      pcSafari: ['Open grom.exchange in Safari (macOS Sonoma or newer).', 'In the top menu choose File → “Add to Dock”.', 'Click “Add”. GROM appears in the Dock.'],
      pcFirefox: ['Firefox can’t install sites as apps.', 'Open grom.exchange in Chrome, Edge or Safari and install it there.'] },
    ru: { pc: 'компьютер', pcTab: 'Компьютер', pcTitle: 'Установить GROM на компьютер', now: 'Установить сейчас',
      pcChrome: ['Откройте grom.exchange в Chrome или Edge.', 'Нажмите значок установки справа в адресной строке (экран со стрелкой).', 'Нажмите «Установить». GROM откроется в отдельном окне.'],
      pcSafari: ['Откройте grom.exchange в Safari (macOS Sonoma или новее).', 'В верхнем меню выберите «Файл» → «Добавить в Dock».', 'Нажмите «Добавить». GROM появится в Dock.'],
      pcFirefox: ['Firefox не умеет устанавливать сайты как приложения.', 'Откройте grom.exchange в Chrome, Edge или Safari и установите там.'] },
    es: { pc: 'ordenador', pcTab: 'Ordenador', pcTitle: 'Instala GROM en tu ordenador', now: 'Instalar ahora',
      pcChrome: ['Abre grom.exchange en Chrome o Edge.', 'Haz clic en el icono de instalar a la derecha de la barra de direcciones (una pantalla con una flecha).', 'Haz clic en «Instalar». GROM se abre en su propia ventana.'],
      pcSafari: ['Abre grom.exchange en Safari (macOS Sonoma o posterior).', 'En el menú superior elige Archivo → «Añadir al Dock».', 'Haz clic en «Añadir». GROM aparece en el Dock.'],
      pcFirefox: ['Firefox no puede instalar sitios como apps.', 'Abre grom.exchange en Chrome, Edge o Safari e instálalo allí.'] },
    pt: { pc: 'computador', pcTab: 'Computador', pcTitle: 'Instale o GROM no computador', now: 'Instalar agora',
      pcChrome: ['Abra grom.exchange no Chrome ou Edge.', 'Clique no ícone de instalar à direita da barra de endereço (uma tela com uma seta).', 'Clique em “Instalar”. O GROM abre em uma janela própria.'],
      pcSafari: ['Abra grom.exchange no Safari (macOS Sonoma ou mais recente).', 'No menu superior escolha Arquivo → “Adicionar ao Dock”.', 'Clique em “Adicionar”. O GROM aparece no Dock.'],
      pcFirefox: ['O Firefox não instala sites como apps.', 'Abra grom.exchange no Chrome, Edge ou Safari e instale por lá.'] },
    tr: { pc: 'Bilgisayar', pcTitle: 'GROM’u bilgisayara yükleyin', now: 'Şimdi yükle',
      pcChrome: ['grom.exchange’i Chrome veya Edge’de açın.', 'Adres çubuğunun sağındaki yükleme simgesine (oklu ekran) tıklayın.', '“Yükle”ye tıklayın. GROM kendi penceresinde açılır.'],
      pcSafari: ['grom.exchange’i Safari’de açın (macOS Sonoma veya üstü).', 'Üst menüden Dosya → “Dock’a Ekle”yi seçin.', '“Ekle”ye tıklayın. GROM Dock’ta görünür.'],
      pcFirefox: ['Firefox siteleri uygulama olarak yükleyemez.', 'grom.exchange’i Chrome, Edge veya Safari’de açıp oradan yükleyin.'] },
    vi: { pc: 'máy tính', pcTab: 'Máy tính', pcTitle: 'Cài GROM trên máy tính', now: 'Cài ngay',
      pcChrome: ['Mở grom.exchange bằng Chrome hoặc Edge.', 'Nhấp biểu tượng cài đặt ở cuối thanh địa chỉ (màn hình có mũi tên).', 'Nhấp “Cài đặt”. GROM mở trong cửa sổ riêng.'],
      pcSafari: ['Mở grom.exchange bằng Safari (macOS Sonoma trở lên).', 'Trên thanh menu chọn Tệp → “Thêm vào Dock”.', 'Nhấp “Thêm”. GROM xuất hiện trên Dock.'],
      pcFirefox: ['Firefox không cài được trang web thành ứng dụng.', 'Hãy mở grom.exchange bằng Chrome, Edge hoặc Safari và cài ở đó.'] },
    id: { pc: 'komputer', pcTab: 'Komputer', pcTitle: 'Pasang GROM di komputer', now: 'Pasang sekarang',
      pcChrome: ['Buka grom.exchange di Chrome atau Edge.', 'Klik ikon instal di ujung kanan bilah alamat (layar dengan panah).', 'Klik “Instal”. GROM terbuka di jendelanya sendiri.'],
      pcSafari: ['Buka grom.exchange di Safari (macOS Sonoma atau lebih baru).', 'Di menu atas pilih File → “Tambahkan ke Dock”.', 'Klik “Tambah”. GROM muncul di Dock.'],
      pcFirefox: ['Firefox tidak bisa memasang situs sebagai aplikasi.', 'Buka grom.exchange di Chrome, Edge, atau Safari lalu pasang di sana.'] },
    ar: { pc: 'الكمبيوتر', pcTitle: 'ثبّت GROM على الكمبيوتر', now: 'ثبّت الآن',
      pcChrome: ['افتح grom.exchange في Chrome أو Edge.', 'انقر أيقونة التثبيت في طرف شريط العنوان (شاشة مع سهم).', 'انقر «تثبيت». يفتح GROM في نافذة خاصة.'],
      pcSafari: ['افتح grom.exchange في Safari (macOS Sonoma أو أحدث).', 'من القائمة العلوية اختر ملف ← «إضافة إلى Dock».', 'انقر «إضافة». يظهر GROM في Dock.'],
      pcFirefox: ['لا يستطيع Firefox تثبيت المواقع كتطبيقات.', 'افتح grom.exchange في Chrome أو Edge أو Safari وثبّته هناك.'] },
    zh: { pc: '电脑', pcTitle: '在电脑上安装 GROM', now: '立即安装',
      pcChrome: ['用 Chrome 或 Edge 打开 grom.exchange。', '点击地址栏右端的安装图标（带箭头的屏幕）。', '点击“安装”，GROM 会在独立窗口中打开。'],
      pcSafari: ['用 Safari 打开 grom.exchange（macOS Sonoma 或更新）。', '在顶部菜单选择 文件 →“添加到程序坞”。', '点击“添加”，GROM 会出现在程序坞中。'],
      pcFirefox: ['Firefox 无法将网站安装为应用。', '请用 Chrome、Edge 或 Safari 打开 grom.exchange 并安装。'] },
    hi: { pc: 'कंप्यूटर', pcTitle: 'कंप्यूटर पर GROM इंस्टॉल करें', now: 'अभी इंस्टॉल करें',
      pcChrome: ['Chrome या Edge में grom.exchange खोलें।', 'एड्रेस बार के दाईं ओर इंस्टॉल आइकन (तीर वाली स्क्रीन) पर क्लिक करें।', '“इंस्टॉल” पर क्लिक करें। GROM अपनी अलग विंडो में खुलेगा।'],
      pcSafari: ['Safari में grom.exchange खोलें (macOS Sonoma या नया)।', 'ऊपर के मेनू में File → “Add to Dock” चुनें।', '“Add” पर क्लिक करें। GROM Dock में दिखेगा।'],
      pcFirefox: ['Firefox साइटों को ऐप के रूप में इंस्टॉल नहीं कर सकता।', 'grom.exchange को Chrome, Edge या Safari में खोलकर वहीं इंस्टॉल करें।'] }
  };
  Object.keys(P).forEach(function (l) { var o = P[l]; if (!o.pcTab) o.pcTab = o.pc; Object.assign(T[l], o); });

  function lang() {
    var l = '';
    try { l = localStorage.getItem('grom_lang') || ''; } catch (_) {}
    l = String(l || document.documentElement.lang || 'en').toLowerCase().split('-')[0];
    return T[l] ? l : 'en';
  }
  function t(k) { return T[lang()][k]; }

  var ua = navigator.userAgent || '';
  var isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/i.test(ua);
  var isMobile = isIOS || isAndroid;
  // Desktop browser family, for the computer install steps.
  var isFirefox = /Firefox\//.test(ua);
  var isMacSafari = !isMobile && /Macintosh/.test(ua) && /Safari\//.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR|Firefox/.test(ua);
  var deferred = null;

  function standalone() {
    try {
      return window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
    } catch (_) { return false; }
  }

  var ICON_ANDROID = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.6 9.48l1.84-3.18a.4.4 0 0 0-.69-.4l-1.87 3.23a11.4 11.4 0 0 0-9.76 0L5.25 5.9a.4.4 0 1 0-.69.4L6.4 9.48A10.8 10.8 0 0 0 1 18h22a10.8 10.8 0 0 0-5.4-8.52zM7 15.25a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5zm10 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5z"/></svg>';
  var ICON_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var ICON_PC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="M3.75 4.75h16.5v11H3.75z"/><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M9 20h6M12 15.75V20"/></svg>';
  var ICON_PHONE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="M8 2.75h8A2.25 2.25 0 0 1 18.25 5v14A2.25 2.25 0 0 1 16 21.25H8A2.25 2.25 0 0 1 5.75 19V5A2.25 2.25 0 0 1 8 2.75z"/><path fill="currentColor" d="M10 4.6h4a.6.6 0 0 1 0 1.2h-4a.6.6 0 0 1 0-1.2zM12 17.4a1 1 0 1 1 0 2 1 1 0 0 1 0-2z"/></svg>';
  var ICON_SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true" class="gai-share"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M12 3v12M8 7l4-4 4 4M7 11H5.5v9.5h13V11H17"/></svg>';

  var CSS = '' +
    '.grom-app-badges{display:flex;flex-wrap:wrap;gap:10px;margin:2px 0 28px}' +
    '.gai-badge{display:inline-flex;align-items:center;gap:10px;min-height:52px;padding:8px 18px 8px 14px;border-radius:14px;border:1px solid #9bbbd84d;background:linear-gradient(145deg,#151c27,#0b1018);color:#fff;cursor:pointer;font:inherit;text-align:left;box-shadow:inset 0 1px #ffffff0f,0 4px 14px #0000002e;transition:border-color .15s,transform .15s}' +
    '.gai-badge:hover{border-color:#82c4ffaa;transform:translateY(-1px)}' +
    '.gai-badge:focus-visible{outline:2px solid #5bd8ff;outline-offset:3px}' +
    '.gai-badge svg{width:28px;height:28px;flex:none}' +
    '.gai-badge[data-os="android"] svg{color:#3ddc84}' +
    '.gai-badge span{display:flex;flex-direction:column;line-height:1.1}' +
    '.gai-badge small{font-size:11px;font-weight:600;color:#aebdd0;letter-spacing:.02em}' +
    '.gai-badge b{font-size:18px;font-weight:750;letter-spacing:.01em}' +
    '.lp-hero-left .grom-app-badges{margin-top:18px}' +
    '.lp-final-cta .grom-app-badges{justify-content:center;margin:18px 0 0}' +
    '.grom-app-hidden{display:none!important}' +
    '.gai-modal{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:18px;background:#05080dcc;backdrop-filter:blur(4px)}' +
    '.gai-card{position:relative;width:100%;max-width:440px;max-height:calc(100vh - 36px);overflow:auto;padding:24px 22px 22px;border-radius:20px;border:1px solid #9bbbd833;background:linear-gradient(160deg,#2b3442,#1d2430);color:#e8edf5;box-shadow:0 24px 60px #0008}' +
    '.gai-card{outline:none}' +
    '.gai-head{display:flex;align-items:flex-start;gap:10px;margin:0 0 14px}' +
    '.gai-card h3{margin:0 0 14px;font-size:19px;line-height:1.3}' +
    '.gai-head h3{flex:1;min-width:0;margin:0;padding-top:4px}' +
    '.gai-card ol{margin:0;padding:0;list-style:none;counter-reset:s}' +
    '.gai-card li{position:relative;padding:9px 0 9px 40px;font-size:15px;line-height:1.4;counter-increment:s}' +
    '.gai-card li:before{content:counter(s);position:absolute;left:0;top:7px;width:28px;height:28px;border-radius:50%;background:#1f78c1;color:#fff;font-weight:700;font-size:14px;display:flex;align-items:center;justify-content:center}' +
    '.gai-card .gai-share{width:18px;height:18px;vertical-align:-3px;margin:0 2px;color:#5bb4ff}' +
    '.gai-x{flex:none;display:flex;align-items:center;justify-content:center;width:36px;height:36px;margin:-2px -6px 0 0;padding:0;border:0;border-radius:50%;background:transparent;color:#aab6c6;cursor:pointer;-webkit-appearance:none;appearance:none;-webkit-tap-highlight-color:transparent}' +
    '.gai-x svg{display:block;width:18px;height:18px}' +
    '.gai-x:hover{background:#ffffff14;color:#fff}' +
    '.gai-head.gai-has-tabs{align-items:center}.gai-head.gai-has-tabs .gai-x{margin:0 -6px 0 0}' +
    '.gai-x:focus{outline:none}.gai-x:focus-visible{outline:2px solid #5bd8ff;outline-offset:2px}' +
    '.gai-now{display:flex;width:100%;align-items:center;justify-content:center;min-height:46px;margin:0 0 12px;border:0;border-radius:12px;background:linear-gradient(135deg,#2b8fd9,#1f78c1);color:#fff;font:inherit;font-size:16px;font-weight:700;cursor:pointer}' +
    '.gai-badge[data-os="pc"] svg{color:#7cc4ff}' +
    '.gai-qr{display:flex;align-items:center;gap:14px;margin-top:16px;padding-top:16px;border-top:1px solid #9bbbd826;font-size:13px;color:#b6c0cf}' +
    '.gai-qr img{width:96px;height:96px;border-radius:8px;flex:none;background:#fff}' +
    '.gai-tabs{flex:1;min-width:0;display:flex;gap:6px;margin:0}' +
    '.gai-tabs button{flex:1;min-width:0;min-height:38px;padding:0 8px;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-radius:10px;border:1px solid #9bbbd833;background:#ffffff08;color:#c9d4e2;font:inherit;font-weight:650;cursor:pointer}' +
    '.gai-tabs button[aria-pressed="true"]{background:#1f78c1;border-color:#1f78c1;color:#fff}' +
    '.gai-tabs button:focus{outline:none}.gai-tabs button:focus-visible{outline:2px solid #5bd8ff;outline-offset:2px}' +
    '@media(max-width:560px){.grom-app-badges{gap:8px}.gai-badge{flex:1 1 140px;min-width:0;justify-content:center;padding:8px 10px}.gai-badge b{font-size:16px}}';

  function injectCss() {
    if (document.getElementById('grom-pwa-install-css')) return;
    var s = document.createElement('style');
    s.id = 'grom-pwa-install-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function badge(os) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'gai-badge';
    b.setAttribute('data-os', os);
    b.innerHTML = (os === 'android' ? ICON_ANDROID : os === 'pc' ? ICON_PC : ICON_PHONE) + '<span><small></small><b></b></span>';
    b.addEventListener('click', function () { install(os); });
    return b;
  }

  function label(root) {
    root.querySelectorAll('.gai-badge').forEach(function (b) {
      var os = b.getAttribute('data-os');
      b.querySelector('small').textContent = t('on');
      b.querySelector('b').textContent = t(os);
      b.setAttribute('aria-label', t('on') + ' ' + t(os));
    });
    document.querySelectorAll('[data-grom-app-install-label]').forEach(function (el) { el.textContent = t('nav'); });
  }

  function here() { return isIOS ? 'iphone' : isAndroid ? 'android' : 'pc'; }

  function render() {
    var hosts = document.querySelectorAll('[data-grom-app-badges]');
    hosts.forEach(function (h) {
      if (!h.querySelector('.gai-badge')) {
        h.classList.add('grom-app-badges');
        // On a phone, show that phone's badge first; on a computer add "Install on computer" first.
        var order = isIOS ? ['iphone', 'android'] : isAndroid ? ['android', 'iphone'] : ['pc', 'android', 'iphone'];
        order.forEach(function (os) { h.appendChild(badge(os)); });
      }
      label(h);
    });
    label(document);
    document.querySelectorAll('[data-grom-app-install]').forEach(function (el) {
      if (el.__gaiBound) return;
      el.__gaiBound = true;
      el.addEventListener('click', function () { install(here(), true); });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); install(here(), true); }
      });
    });
    hideIfInstalled();
  }

  function hideIfInstalled() {
    if (!standalone()) return;
    document.querySelectorAll('[data-grom-app-badges],[data-grom-app-install]').forEach(function (el) {
      el.classList.add('grom-app-hidden');
    });
  }

  var modal = null;
  function closeModal() {
    if (!modal) return;
    modal.remove();
    modal = null;
    document.removeEventListener('keydown', onKey);
  }
  function onKey(e) { if (e.key === 'Escape') closeModal(); }

  function showSteps(os, withTabs) {
    closeModal();
    var L = T[lang()];
    modal = document.createElement('div');
    modal.className = 'gai-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    var card = document.createElement('div');
    card.className = 'gai-card';
    modal.appendChild(card);

    function fill(which) {
      var tabs = withTabs ? (isMobile ? ['android', 'iphone'] : ['pc', 'android', 'iphone']) : null;
      var steps = which === 'iphone' ? L.iSteps : which === 'pc'
        ? (isFirefox ? L.pcFirefox : isMacSafari ? L.pcSafari : L.pcChrome) : L.aSteps;
      var html = '<div class="gai-head' + (tabs ? ' gai-has-tabs' : '') + '">';
      if (tabs) {
        html += '<div class="gai-tabs" role="tablist">' + tabs.map(function (o) {
          return '<button type="button" role="tab" data-os="' + o + '" aria-pressed="' + (which === o) + '" aria-selected="' + (which === o) + '"></button>';
        }).join('') + '</div>';
      } else {
        html += '<h3></h3>';
      }
      html += '<button type="button" class="gai-x">' + ICON_X + '</button></div>';
      if (tabs) html += '<h3></h3>';
      if (which === 'pc' && deferred) html += '<button type="button" class="gai-now"></button>';
      html += '<ol></ol>';
      if (!isMobile && which !== 'pc') {
        html += '<div class="gai-qr"><img src="/assets/grom-app-qr.svg" alt="QR grom.exchange" width="96" height="96" /><span></span></div>';
      }
      card.innerHTML = html;
      card.querySelectorAll('.gai-tabs button').forEach(function (b) {
        var o = b.getAttribute('data-os');
        b.textContent = o === 'pc' ? L.pcTab : o === 'iphone' ? 'iPhone' : 'Android';
        b.addEventListener('click', function () { fill(o); });
      });
      card.querySelector('h3').textContent = which === 'iphone' ? L.iTitle : which === 'pc' ? L.pcTitle : L.aTitle;
      var ol = card.querySelector('ol');
      steps.forEach(function (s, i) {
        var li = document.createElement('li');
        li.textContent = s;
        if (which === 'iphone' && i === 1) li.insertAdjacentHTML('beforeend', ' ' + ICON_SHARE);
        ol.appendChild(li);
      });
      var now = card.querySelector('.gai-now');
      if (now) {
        now.textContent = L.now;
        now.addEventListener('click', function () { closeModal(); promptNow(); });
      }
      var q = card.querySelector('.gai-qr span');
      if (q) q.textContent = L.qr;
      var x = card.querySelector('.gai-x');
      x.setAttribute('aria-label', L.close);
      x.addEventListener('click', closeModal);
    }
    fill(os);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(modal);
    // Focus the dialog itself (not the close button) so no focus ring shows on open.
    card.setAttribute('tabindex', '-1');
    try { card.focus({ preventScroll: true }); } catch (_) {}
  }

  function promptNow() {
    var ev = deferred;
    deferred = null;
    try {
      ev.prompt();
      if (ev.userChoice && ev.userChoice.then) ev.userChoice.catch(function () {});
      return true;
    } catch (_) { return false; }
  }

  function install(os, fromNav) {
    if (standalone()) { showDone(); return; }
    // The browser's own prompt installs on THIS device: use it from the badge for this device
    // (computer badge on a computer, Android badge on an Android phone) and from the generic
    // "Install app" item. Phone badges on a computer show the phone steps and the QR code.
    if (deferred && !isIOS && (fromNav || (os === 'pc' && !isMobile) || (os === 'android' && isAndroid))) {
      if (promptNow()) return;
    }
    showSteps(os, !!fromNav || !isMobile);
  }

  function showDone() {
    closeModal();
    modal = document.createElement('div');
    modal.className = 'gai-modal';
    modal.innerHTML = '<div class="gai-card"><div class="gai-head"><h3></h3><button type="button" class="gai-x">' + ICON_X + '</button></div></div>';
    modal.querySelector('h3').textContent = t('done');
    modal.querySelector('.gai-x').setAttribute('aria-label', t('close'));
    modal.querySelector('.gai-x').addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(modal);
  }

  // Keep the browser's own install banner; just remember the event for our button.
  window.addEventListener('beforeinstallprompt', function (e) { deferred = e; });
  window.addEventListener('appinstalled', function () {
    deferred = null;
    document.querySelectorAll('[data-grom-app-badges],[data-grom-app-install]').forEach(function (el) {
      el.classList.add('grom-app-hidden');
    });
  });
  window.addEventListener('grom:lang-change', function () { render(); });

  function start() { injectCss(); render(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
  window.gromShowInstallApp = function (os) { install(os || here(), true); };
})();
