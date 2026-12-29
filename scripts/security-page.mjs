/**
 * Text of the public /security page (approved by the owner 29.12.2026: marketing/dev-tasks/security-page.md).
 * Checked against the code on 30.12: swap and stock approvals are exact (gwErc20ApproveMax(…, exact = true), one-step
 * wallet_sendCalls), the only unlimited one is SunSwap on Tron (gwTronSwapExec), futures margin goes to the venue's
 * own bridge contract (HL_BRIDGE2). When one of these changes, this text must change too.
 * The «no independent audit yet» line stays until there is one (owner's decision).
 *
 * Each section: [heading, …blocks]; a string is a paragraph, an array is a list, **bold** is allowed, LINKS is the
 * list of official links (labels: site, support).
 */
export const SECURITY_UPDATED = '2026-12-30';
export const LINKS = Symbol('links');

export const SECURITY = {
  en: { nav: 'Security', title: 'GROM Security', site: 'Website', support: 'Support',
    lead: 'GROM never holds your funds or keys. You confirm every trade in your own wallet.',
    sections: [
      ['Who controls the funds', [
        'Swaps need no deposit to GROM. Your tokens stay in your wallet until you confirm.',
        'Tokens and tokenized stocks you buy arrive at your address.',
        'There is no sign-up: your wallet is your account. Swaps need no ID check.',
        'For futures, you post margin to the trading venue, not to GROM.']],
      ['What you see before you confirm', [
        'How much you pay and how much you receive.',
        'The route and the fees: network, bridge and GROM.',
        'How many steps to confirm in your wallet.'],
      'If the price moves more than your slippage setting allows, the swap should not go through.'],
      ['Token approvals',
        'Before the first swap of a token, your wallet may ask for an approval. For swaps and stocks, GROM requests it for the exact trade amount.',
        'Some routes on Tron are the exception: the approval there is not limited to the amount, so you don’t pay a high network fee every time. You can revoke any approval in your wallet or in a block explorer.'],
      ['What GROM never does', [
        'Ask for your seed phrase or private key.',
        'Message you first as support.',
        'Ask you to send funds to “verify” or “unlock” something.'],
      'Anyone doing this in GROM’s name is a scammer.'],
      ['Official links', LINKS],
      ['Risks that remain', [
        '**Third-party contracts.** Swaps run through outside exchanges and bridges. GROM does not control them, and they can have bugs or be hacked.',
        '**New tokens.** GROM lists them but does not vet the projects. A token can lose its value or become impossible to sell.',
        '**No undo.** A confirmed transfer can’t be reversed. Check the address and the network.',
        '**External audit.** GROM has not had an independent security audit yet.']],
      ['Found a vulnerability?',
        'Write to support.grom@gmail.com with the subject “Security”. Describe the steps, and please keep the details private until we fix the issue.'],
    ] },
  ru: { nav: 'Безопасность', title: 'Безопасность GROM', site: 'Сайт', support: 'Поддержка',
    lead: 'GROM не хранит ваши деньги и ключи. Каждую сделку вы подтверждаете в своём кошельке.',
    sections: [
      ['Кто управляет деньгами', [
        'Для обмена не нужно вносить депозит на GROM. Монеты остаются в вашем кошельке, пока вы не подтвердите сделку.',
        'Купленные монеты и акции приходят на ваш адрес.',
        'Регистрации нет: ваш кошелёк и есть аккаунт. Документы для обмена не нужны.',
        'Для фьючерсов вы вносите залог на торговую площадку, а не на GROM.']],
      ['Что вы видите до подтверждения', [
        'Сколько отдаёте и сколько получите.',
        'Маршрут и комиссии: сети, моста и GROM.',
        'Сколько шагов нужно подтвердить в кошельке.'],
      'Если цена изменится сильнее, чем разрешает ваша настройка проскальзывания, обмен не должен пройти.'],
      ['Разрешения на монеты',
        'Перед первым обменом токена кошелёк может попросить разрешение (approve). При обмене и покупке акций GROM просит его ровно на сумму сделки.',
        'Исключение — некоторые маршруты в сети Tron: там разрешение не ограничено суммой, чтобы не платить высокую комиссию каждый раз. Любое разрешение можно отозвать в кошельке или в обозревателе сети.'],
      ['Чего GROM никогда не делает', [
        'Не спрашивает сид-фразу и приватный ключ.',
        'Не пишет вам первым от имени поддержки.',
        'Не просит перевести деньги «для проверки» или «для разблокировки».'],
      'Если кто-то так делает от имени GROM, это мошенник.'],
      ['Наши адреса', LINKS],
      ['Какие риски остаются', [
        '**Чужие контракты.** Обмен идёт через сторонние биржи и мосты. GROM ими не управляет, и в них возможны ошибки или взлом.',
        '**Новые монеты.** GROM показывает их, но не проверяет проекты. Монета может обесцениться, или её не получится продать.',
        '**Необратимость.** Подтверждённый перевод отменить нельзя. Проверяйте адрес и сеть.',
        '**Внешний аудит.** GROM пока не проходил независимый аудит безопасности.']],
      ['Нашли уязвимость?',
        'Напишите на support.grom@gmail.com с темой «Security». Опишите шаги и не публикуйте детали, пока мы не исправим проблему.'],
    ] },
  es: { nav: 'Seguridad', title: 'Seguridad de GROM', site: 'Sitio web', support: 'Soporte',
    lead: 'GROM nunca guarda tus fondos ni tus claves. Confirmas cada operación en tu propia wallet.',
    sections: [
      ['Quién controla los fondos', [
        'Para hacer un swap no hay que depositar nada en GROM. Tus tokens siguen en tu wallet hasta que confirmas.',
        'Los tokens y las acciones tokenizadas que compras llegan a tu dirección.',
        'No hay registro: tu wallet es tu cuenta. Los swaps no piden documentos de identidad.',
        'En futuros, el margen se deposita en la plataforma de negociación, no en GROM.']],
      ['Qué ves antes de confirmar', [
        'Cuánto pagas y cuánto recibes.',
        'La ruta y las comisiones: de la red, del puente y de GROM.',
        'Cuántos pasos hay que confirmar en la wallet.'],
      'Si el precio cambia más de lo que permite tu ajuste de deslizamiento, el swap no debería ejecutarse.'],
      ['Permisos de tokens',
        'Antes del primer swap de un token, tu wallet puede pedir un permiso (approve). En swaps y acciones, GROM lo solicita por el importe exacto de la operación.',
        'La excepción son algunas rutas en Tron: allí el permiso no se limita al importe, para que no pagues una comisión de red alta cada vez. Puedes revocar cualquier permiso en tu wallet o en un explorador de bloques.'],
      ['Lo que GROM nunca hace', [
        'Pedir tu frase semilla o tu clave privada.',
        'Escribirte primero como soporte.',
        'Pedir que envíes fondos para «verificar» o «desbloquear» algo.'],
      'Quien haga esto en nombre de GROM es un estafador.'],
      ['Enlaces oficiales', LINKS],
      ['Riesgos que quedan', [
        '**Contratos de terceros.** Los swaps pasan por exchanges y puentes externos. GROM no los controla y pueden tener errores o ser hackeados.',
        '**Tokens nuevos.** GROM los muestra, pero no evalúa los proyectos. Un token puede perder su valor o resultar imposible de vender.',
        '**Sin vuelta atrás.** Una transferencia confirmada no se puede revertir. Comprueba la dirección y la red.',
        '**Auditoría externa.** GROM aún no ha pasado una auditoría de seguridad independiente.']],
      ['¿Encontraste una vulnerabilidad?',
        'Escribe a support.grom@gmail.com con el asunto «Security». Describe los pasos y no publiques los detalles hasta que solucionemos el problema.'],
    ] },
  ar: { nav: 'الأمان', title: 'أمان GROM', site: 'الموقع', support: 'الدعم',
    lead: 'لا تحتفظ GROM بأموالك أو مفاتيحك أبدًا. أنت تؤكد كل صفقة في محفظتك.',
    sections: [
      ['من يتحكم في الأموال', [
        'لا يتطلب التبديل إيداعًا لدى GROM. تبقى عملاتك في محفظتك حتى تؤكد الصفقة.',
        'تصل العملات والأسهم المرمّزة التي تشتريها إلى عنوانك.',
        'لا يوجد تسجيل: محفظتك هي حسابك. ولا يحتاج التبديل إلى وثائق هوية.',
        'في العقود الآجلة تودع الهامش لدى منصة التداول، وليس لدى GROM.']],
      ['ما الذي تراه قبل التأكيد', [
        'كم تدفع وكم ستستلم.',
        'المسار والرسوم: رسوم الشبكة والجسر وGROM.',
        'عدد الخطوات المطلوب تأكيدها في المحفظة.'],
      'إذا تغيّر السعر بأكثر مما يسمح به إعداد الانزلاق السعري لديك، فلا ينبغي أن يُنفَّذ التبديل.'],
      ['أذونات العملات',
        'قبل أول تبديل لعملة ما قد تطلب محفظتك إذنًا (approve). في التبديل والأسهم تطلبه GROM بقيمة الصفقة تمامًا.',
        'الاستثناء هو بعض المسارات على شبكة Tron: هناك لا يقتصر الإذن على مبلغ الصفقة، حتى لا تدفع رسوم شبكة مرتفعة في كل مرة. يمكنك إلغاء أي إذن من محفظتك أو من مستكشف الشبكة.'],
      ['ما لا تفعله GROM أبدًا', [
        'لا تطلب عبارة الاسترداد أو المفتاح الخاص.',
        'لا تراسلك أولًا بصفة الدعم.',
        'لا تطلب إرسال أموال من أجل «التحقق» أو «فك القفل».'],
      'كل من يفعل ذلك باسم GROM محتال.'],
      ['روابطنا الرسمية', LINKS],
      ['المخاطر المتبقية', [
        '**عقود أطراف خارجية.** يمر التبديل عبر منصات وجسور خارجية. لا تتحكم GROM فيها، وقد تحتوي على أخطاء أو تتعرض للاختراق.',
        '**العملات الجديدة.** تعرضها GROM لكنها لا تفحص المشاريع. قد تفقد العملة قيمتها أو يتعذر بيعها.',
        '**لا رجوع.** لا يمكن إلغاء تحويل تم تأكيده. تحقق من العنوان والشبكة.',
        '**التدقيق الخارجي.** لم تخضع GROM بعد لتدقيق أمني مستقل.']],
      ['هل وجدت ثغرة؟',
        'اكتب إلى support.grom@gmail.com بعنوان «Security». صِف الخطوات ولا تنشر التفاصيل حتى نصلح المشكلة.'],
    ] },
  zh: { nav: '安全', title: 'GROM 安全说明', site: '网站', support: '客服',
    lead: 'GROM 从不保管你的资金或密钥。每笔交易都由你在自己的钱包中确认。',
    sections: [
      ['资金由谁控制', [
        '兑换无需向 GROM 充值。在你确认之前，代币一直留在你的钱包里。',
        '你购买的代币和代币化股票会到达你的地址。',
        '无需注册：你的钱包就是账户。兑换不需要身份证件。',
        '交易合约时，保证金存入交易平台，而不是 GROM。']],
      ['确认前你能看到什么', [
        '支付多少、收到多少。',
        '路线和费用：网络费、跨链桥费和 GROM 费用。',
        '需要在钱包中确认几步。'],
      '如果价格变动超过你设置的滑点，兑换不应成交。'],
      ['代币授权',
        '首次兑换某个代币前，钱包可能会要求授权（approve）。兑换和购买股票时，GROM 只请求与交易金额完全相同的授权。',
        '例外是 Tron 网络上的部分路线：那里的授权不限于交易金额，以免你每次都支付较高的网络费。你可以随时在钱包或区块浏览器中撤销任何授权。'],
      ['GROM 绝不会做的事', [
        '索要助记词或私钥。',
        '以客服名义主动联系你。',
        '要求你转账来“验证”或“解锁”。'],
      '以 GROM 名义这样做的人都是骗子。'],
      ['官方链接', LINKS],
      ['仍然存在的风险', [
        '**第三方合约。** 兑换通过外部交易所和跨链桥进行。GROM 无法控制它们，它们可能存在漏洞或遭到攻击。',
        '**新代币。** GROM 会展示它们，但不审核项目。代币可能贬值，也可能无法卖出。',
        '**不可撤销。** 已确认的转账无法撤回。请核对地址和网络。',
        '**外部审计。** GROM 尚未经过独立的安全审计。']],
      ['发现漏洞？',
        '请发送邮件至 support.grom@gmail.com，主题写“Security”。说明复现步骤，并在我们修复之前不要公开细节。'],
    ] },
  hi: { nav: 'सुरक्षा', title: 'GROM की सुरक्षा', site: 'वेबसाइट', support: 'सहायता',
    lead: 'GROM कभी आपके फंड या कीज़ नहीं रखता। हर ट्रेड की पुष्टि आप अपने वॉलेट में करते हैं।',
    sections: [
      ['फंड पर किसका नियंत्रण है', [
        'स्वैप के लिए GROM में कुछ जमा नहीं करना पड़ता। पुष्टि करने तक आपके टोकन आपके वॉलेट में ही रहते हैं।',
        'खरीदे गए टोकन और टोकनाइज़्ड स्टॉक आपके पते पर आते हैं।',
        'कोई रजिस्ट्रेशन नहीं: आपका वॉलेट ही आपका अकाउंट है। स्वैप के लिए पहचान पत्र नहीं चाहिए।',
        'फ्यूचर्स के लिए मार्जिन ट्रेडिंग प्लेटफ़ॉर्म पर जमा होता है, GROM पर नहीं।']],
      ['पुष्टि से पहले आप क्या देखते हैं', [
        'आप कितना देते हैं और कितना पाएँगे।',
        'रूट और फ़ीस: नेटवर्क, ब्रिज और GROM की।',
        'वॉलेट में कितने चरणों की पुष्टि करनी है।'],
      'अगर कीमत आपकी स्लिपेज सेटिंग से ज़्यादा बदल जाए, तो स्वैप पूरा नहीं होना चाहिए।'],
      ['टोकन की अनुमति',
        'किसी टोकन के पहले स्वैप से पहले वॉलेट अनुमति (approve) माँग सकता है। स्वैप और स्टॉक में GROM इसे ठीक ट्रेड की राशि के लिए माँगता है।',
        'अपवाद Tron के कुछ रूट हैं: वहाँ अनुमति राशि तक सीमित नहीं होती, ताकि आपको हर बार ऊँची नेटवर्क फ़ीस न देनी पड़े। किसी भी अनुमति को आप वॉलेट या ब्लॉक एक्सप्लोरर में रद्द कर सकते हैं।'],
      ['GROM ये कभी नहीं करता', [
        'सीड फ़्रेज़ या प्राइवेट की नहीं माँगता।',
        'सहायता के नाम पर आपको पहले संदेश नहीं भेजता।',
        '“जाँच” या “अनलॉक” के लिए पैसे भेजने को नहीं कहता।'],
      'GROM के नाम पर ऐसा करने वाला धोखेबाज़ है।'],
      ['आधिकारिक लिंक', LINKS],
      ['जो जोखिम बने रहते हैं', [
        '**दूसरों के कॉन्ट्रैक्ट।** स्वैप बाहरी एक्सचेंज और ब्रिज से होते हैं। GROM उन्हें नियंत्रित नहीं करता; उनमें गड़बड़ी या हैक हो सकता है।',
        '**नए टोकन।** GROM उन्हें दिखाता है, लेकिन प्रोजेक्ट की जाँच नहीं करता। टोकन की कीमत गिर सकती है या उसे बेचना असंभव हो सकता है।',
        '**वापसी नहीं।** पुष्टि किया गया ट्रांसफ़र वापस नहीं हो सकता। पता और नेटवर्क जाँच लें।',
        '**बाहरी ऑडिट।** GROM का अभी तक स्वतंत्र सुरक्षा ऑडिट नहीं हुआ है।']],
      ['कोई कमज़ोरी मिली?',
        'support.grom@gmail.com पर “Security” विषय के साथ लिखें। चरण बताएँ और हमारे ठीक करने तक विवरण सार्वजनिक न करें।'],
    ] },
  tr: { nav: 'Güvenlik', title: 'GROM güvenliği', site: 'Web sitesi', support: 'Destek',
    lead: 'GROM paranı ve anahtarlarını asla saklamaz. Her işlemi kendi cüzdanında onaylarsın.',
    sections: [
      ['Parayı kim kontrol eder', [
        'Takas için GROM’a para yatırman gerekmez. Onaylayana kadar tokenların cüzdanında kalır.',
        'Satın aldığın tokenlar ve tokenize hisseler kendi adresine gelir.',
        'Kayıt yok: cüzdanın hesabındır. Takas için kimlik belgesi gerekmez.',
        'Vadeli işlemlerde teminatı GROM’a değil, işlem platformuna yatırırsın.']],
      ['Onaylamadan önce ne görürsün', [
        'Ne kadar ödediğini ve ne kadar alacağını.',
        'Rotayı ve ücretleri: ağ, köprü ve GROM.',
        'Cüzdanda kaç adımı onaylaman gerektiğini.'],
      'Fiyat, kayma ayarının izin verdiğinden fazla değişirse takasın gerçekleşmemesi gerekir.'],
      ['Token izinleri',
        'Bir tokenı ilk kez takas etmeden önce cüzdanın izin (approve) isteyebilir. Takaslarda ve hisselerde GROM bu izni tam olarak işlem tutarı kadar ister.',
        'Tron’daki bazı rotalar istisnadır: her seferinde yüksek ağ ücreti ödememen için oradaki izin tutarla sınırlı değildir. Her izni cüzdanından veya blok gezgininden iptal edebilirsin.'],
      ['GROM’un asla yapmadıkları', [
        'Kurtarma ifadeni veya özel anahtarını istemez.',
        'Destek adına sana ilk yazan olmaz.',
        '“Doğrulama” veya “kilit açma” için para göndermeni istemez.'],
      'GROM adına bunu yapan kişi dolandırıcıdır.'],
      ['Resmi bağlantılar', LINKS],
      ['Kalan riskler', [
        '**Üçüncü taraf sözleşmeler.** Takaslar dış borsalar ve köprüler üzerinden yapılır. GROM bunları kontrol etmez; hata içerebilir veya hacklenebilirler.',
        '**Yeni tokenlar.** GROM onları gösterir ama projeleri incelemez. Bir token değerini yitirebilir veya satılamaz hale gelebilir.',
        '**Geri dönüş yok.** Onaylanmış bir transfer geri alınamaz. Adresi ve ağı kontrol et.',
        '**Dış denetim.** GROM henüz bağımsız bir güvenlik denetiminden geçmedi.']],
      ['Bir güvenlik açığı mı buldun?',
        'support.grom@gmail.com adresine “Security” konusuyla yaz. Adımları anlat ve biz sorunu çözene kadar ayrıntıları paylaşma.'],
    ] },
  pt: { nav: 'Segurança', title: 'Segurança da GROM', site: 'Site', support: 'Suporte',
    lead: 'A GROM nunca guarda seus fundos nem suas chaves. Você confirma cada operação na sua própria carteira.',
    sections: [
      ['Quem controla os fundos', [
        'O swap não exige depósito na GROM. Seus tokens ficam na sua carteira até você confirmar.',
        'Os tokens e as ações tokenizadas que você compra chegam ao seu endereço.',
        'Não há cadastro: sua carteira é sua conta. O swap não pede documentos.',
        'Nos futuros, a margem vai para a plataforma de negociação, não para a GROM.']],
      ['O que você vê antes de confirmar', [
        'Quanto paga e quanto recebe.',
        'A rota e as taxas: da rede, da ponte e da GROM.',
        'Quantas etapas confirmar na carteira.'],
      'Se o preço variar mais do que a sua configuração de slippage permite, o swap não deve ser concluído.'],
      ['Permissões de tokens',
        'Antes do primeiro swap de um token, a carteira pode pedir uma permissão (approve). Em swaps e ações, a GROM pede exatamente o valor da operação.',
        'A exceção são algumas rotas na Tron: lá a permissão não se limita ao valor, para você não pagar uma taxa de rede alta toda vez. Você pode revogar qualquer permissão na carteira ou em um explorador de blocos.'],
      ['O que a GROM nunca faz', [
        'Pedir sua frase de recuperação ou chave privada.',
        'Chamar você primeiro em nome do suporte.',
        'Pedir que envie fundos para “verificar” ou “desbloquear” algo.'],
      'Quem faz isso em nome da GROM é golpista.'],
      ['Links oficiais', LINKS],
      ['Riscos que permanecem', [
        '**Contratos de terceiros.** Os swaps passam por corretoras e pontes externas. A GROM não as controla, e elas podem ter falhas ou ser hackeadas.',
        '**Tokens novos.** A GROM os exibe, mas não avalia os projetos. Um token pode perder o valor ou não ter como ser vendido.',
        '**Sem volta.** Uma transferência confirmada não pode ser desfeita. Confira o endereço e a rede.',
        '**Auditoria externa.** A GROM ainda não passou por uma auditoria de segurança independente.']],
      ['Encontrou uma vulnerabilidade?',
        'Escreva para support.grom@gmail.com com o assunto “Security”. Descreva os passos e não divulgue os detalhes até corrigirmos o problema.'],
    ] },
  vi: { nav: 'Bảo mật', title: 'Bảo mật của GROM', site: 'Trang web', support: 'Hỗ trợ',
    lead: 'GROM không bao giờ giữ tiền hay khóa của bạn. Bạn xác nhận mọi giao dịch trong ví của mình.',
    sections: [
      ['Ai kiểm soát tiền', [
        'Hoán đổi không cần nạp tiền vào GROM. Token vẫn nằm trong ví của bạn cho đến khi bạn xác nhận.',
        'Token và cổ phiếu token hóa bạn mua sẽ về địa chỉ của bạn.',
        'Không cần đăng ký: ví chính là tài khoản. Hoán đổi không yêu cầu giấy tờ tùy thân.',
        'Với hợp đồng tương lai, bạn nạp ký quỹ vào sàn giao dịch, không phải vào GROM.']],
      ['Bạn thấy gì trước khi xác nhận', [
        'Bạn trả bao nhiêu và nhận bao nhiêu.',
        'Tuyến và các khoản phí: phí mạng, phí cầu nối và phí GROM.',
        'Cần xác nhận bao nhiêu bước trong ví.'],
      'Nếu giá thay đổi vượt quá mức trượt giá bạn đã đặt, thì lệnh hoán đổi không nên được thực hiện.'],
      ['Quyền sử dụng token',
        'Trước lần hoán đổi đầu tiên của một token, ví có thể yêu cầu cấp quyền (approve). Khi hoán đổi và mua cổ phiếu, GROM chỉ xin đúng số tiền giao dịch.',
        'Ngoại lệ là một số tuyến trên Tron: quyền ở đó không giới hạn theo số tiền, để bạn không phải trả phí mạng cao mỗi lần. Bạn có thể thu hồi mọi quyền trong ví hoặc trên trình khám phá khối.'],
      ['Những điều GROM không bao giờ làm', [
        'Hỏi cụm từ khôi phục hoặc khóa riêng tư.',
        'Nhắn tin trước cho bạn với danh nghĩa hỗ trợ.',
        'Yêu cầu chuyển tiền để “xác minh” hoặc “mở khóa”.'],
      'Ai làm vậy với danh nghĩa GROM đều là kẻ lừa đảo.'],
      ['Liên kết chính thức', LINKS],
      ['Những rủi ro còn lại', [
        '**Hợp đồng của bên thứ ba.** Hoán đổi đi qua các sàn và cầu nối bên ngoài. GROM không kiểm soát chúng; chúng có thể có lỗi hoặc bị tấn công.',
        '**Token mới.** GROM hiển thị chúng nhưng không thẩm định dự án. Token có thể mất giá hoặc không bán được.',
        '**Không thể hoàn tác.** Giao dịch chuyển đã xác nhận không thể đảo ngược. Hãy kiểm tra địa chỉ và mạng.',
        '**Kiểm toán bên ngoài.** GROM chưa trải qua kiểm toán bảo mật độc lập.']],
      ['Bạn phát hiện lỗ hổng?',
        'Hãy viết đến support.grom@gmail.com với tiêu đề “Security”. Mô tả các bước và không công bố chi tiết cho đến khi chúng tôi khắc phục.'],
    ] },
  id: { nav: 'Keamanan', title: 'Keamanan GROM', site: 'Situs', support: 'Dukungan',
    lead: 'GROM tidak pernah menyimpan dana atau kunci Anda. Setiap transaksi Anda konfirmasi di dompet sendiri.',
    sections: [
      ['Siapa yang mengendalikan dana', [
        'Swap tidak memerlukan deposit ke GROM. Token tetap di dompet Anda sampai Anda mengonfirmasi.',
        'Token dan saham tertokenisasi yang Anda beli masuk ke alamat Anda.',
        'Tidak ada pendaftaran: dompet Anda adalah akun Anda. Swap tidak memerlukan dokumen identitas.',
        'Untuk futures, margin disetor ke platform perdagangan, bukan ke GROM.']],
      ['Yang Anda lihat sebelum konfirmasi', [
        'Berapa yang Anda bayar dan berapa yang Anda terima.',
        'Rute dan biaya: jaringan, bridge, dan GROM.',
        'Berapa langkah yang harus dikonfirmasi di dompet.'],
      'Jika harga bergerak melebihi batas slippage yang Anda atur, swap seharusnya tidak berjalan.'],
      ['Izin token',
        'Sebelum swap pertama suatu token, dompet mungkin meminta izin (approve). Untuk swap dan saham, GROM memintanya tepat sebesar jumlah transaksi.',
        'Pengecualiannya beberapa rute di Tron: izin di sana tidak dibatasi jumlahnya agar Anda tidak membayar biaya jaringan tinggi setiap kali. Anda dapat mencabut izin apa pun di dompet atau di penjelajah blok.'],
      ['Yang tidak pernah dilakukan GROM', [
        'Meminta frasa pemulihan atau kunci privat.',
        'Menghubungi Anda lebih dulu sebagai dukungan.',
        'Meminta Anda mengirim dana untuk “verifikasi” atau “membuka blokir”.'],
      'Siapa pun yang melakukannya atas nama GROM adalah penipu.'],
      ['Tautan resmi', LINKS],
      ['Risiko yang tetap ada', [
        '**Kontrak pihak ketiga.** Swap berjalan melalui bursa dan bridge luar. GROM tidak mengendalikannya, dan bisa saja ada bug atau peretasan.',
        '**Token baru.** GROM menampilkannya, tetapi tidak memeriksa proyeknya. Token bisa kehilangan nilai atau tidak bisa dijual.',
        '**Tidak bisa dibatalkan.** Transfer yang sudah dikonfirmasi tidak dapat dibatalkan. Periksa alamat dan jaringan.',
        '**Audit eksternal.** GROM belum menjalani audit keamanan independen.']],
      ['Menemukan celah keamanan?',
        'Tulis ke support.grom@gmail.com dengan subjek “Security”. Jelaskan langkahnya dan jangan publikasikan detailnya sampai kami memperbaikinya.'],
    ] },
};
