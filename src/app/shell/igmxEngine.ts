// @ts-nocheck
/**
 * نقل لمحرك الموبايل «igmx v2» من البرنامج القديم (≤820px): الجداول بتتحول كروت، الأزرار بأيقونات وألوان،
 * الفلاتر بتتقفل، والعنوان المكرر جوه الشاشة بيستخبى. نفس الكود حرفيًا؛ الفرق الوحيد إن التحويلات اللي
 * بتعدّل الـ DOM بتشتغل بس على الصفحات اللي محتواها HTML قديم (الداشبورد)، علشان ما تلخبطش شاشات React.
 */
let booted = false
export function bootIgmx() {
  if (booted) return
  booted = true

  if(window.__igmx) return; window.__igmx=2;
  var root=document.documentElement;
  var MQ=window.matchMedia?window.matchMedia("(max-width:820px)"):{matches:false};
  function off(){ try{ return localStorage.getItem("igmx")==="0"; }catch(e){ return false; } }
  function on(){ return !!(MQ.matches && !off()); }
  function setCls(){ /* الشيل بيحط html.igmx بنفسه */ }
  window.igMobileLook=function(v){ try{ localStorage.setItem("igmx", v===false?"0":"1"); }catch(e){} setCls(); schedule(); return on(); };

  /* ---------- الأيقونات (خطوط بسيطة 24×24) ---------- */
  var P={
    excel:'M4 3h16v18H4z M4 9h16 M4 15h16 M10 3v18',
    whatsapp:'M20.5 11.6a8.5 8.5 0 0 1-12.5 7.5L3.5 20.5l1.4-4.3A8.5 8.5 0 1 1 20.5 11.6z M9 8.5c.2 2.6 2.4 5.3 5.6 6.1l1.2-1.5-1.8-.9-.8.8c-1-.4-2-1.4-2.5-2.5l.8-.8-.8-1.9z',
    pdf:'M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8z M14 3v5h5 M8.5 13h7 M8.5 16.5h5',
    print:'M7 8V3h10v5 M7 17H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2 M7 13h10v8H7z',
    approve:'M21 11.1V12a9 9 0 1 1-5.3-8.2 M21 4.5l-9 9-3-3',
    reject:'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M15 9l-6 6 M9 9l6 6',
    delete:'M4 7h16 M9 7V4h6v3 M18 7l-1 13H7L6 7 M10 11v6 M14 11v6',
    save:'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z M17 21v-7H7v7 M7 3v5h8',
    post:'M20 6L9 17l-5-5',
    search:'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14z M20 20l-4-4',
    new:'M12 5v14 M5 12h14',
    refresh:'M20 12a8 8 0 1 1-2.3-5.7L20 8.5 M20 3.5v5h-5',
    edit:'M4 20h4L19 9l-4-4L4 16z M14 6l4 4',
    view:'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z',
    export:'M12 3v12 M7 10l5 5 5-5 M5 21h14',
    import:'M12 21V9 M7 14l5-5 5 5 M5 3h14',
    copy:'M9 9h11v11H9z M5 15H4V4h11v1',
    send:'M21 3L10 14 M21 3l-6.5 18-4.5-7-7-4.5z',
    mail:'M3 5h18v14H3z M3 6.5l9 6.5 9-6.5',
    share:'M18 3a3 3 0 1 0 0 6a3 3 0 1 0 0-6z M6 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z M18 15a3 3 0 1 0 0 6a3 3 0 1 0 0-6z M8.6 13.5l6.8 4 M15.4 6.5l-6.8 4',
    settings:'M4 21v-7 M4 10V3 M12 21v-9 M12 8V3 M20 21v-5 M20 12V3 M1 14h6 M9 8h6 M17 16h6',
    back:'M5 12h14 M13 6l6 6-6 6',
    cancel:'M18 6L6 18 M6 6l12 12',
    clear:'M3 5h18l-7 8v6l-4 2v-8z M16 16l5 5 M21 16l-5 5',
    more:'M5 12h.01 M12 12h.01 M19 12h.01',
    lock:'M6 11h12v10H6z M8 11V7a4 4 0 0 1 8 0v4',
    unlock:'M6 11h12v10H6z M8 11V7a4 4 0 0 1 7.5-2',
    folder:'M3 6h6l2 2h10v11H3z',
    convert:'M4 8h14l-4-4 M20 16H6l4 4',
    terms:'M8 6h12 M8 12h12 M8 18h12 M4 6h.01 M4 12h.01 M4 18h.01',
    bell:'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9 M13.7 21a2 2 0 0 1-3.4 0',
    list:'M8 6h13 M8 12h13 M8 18h13 M3 6h.01 M3 12h.01 M3 18h.01',
    filter:'M3 5h18l-7 8v6l-4 2v-8z',
    date:'M4 5h16v16H4z M16 3v4 M8 3v4 M4 10h16',
    user:'M20 21a8 8 0 0 0-16 0 M12 4a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9z',
    rep:'M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2 M10 3a4 4 0 1 0 0 8a4 4 0 1 0 0-8z M19 8v6 M22 11h-6',
    supplier:'M3 21h18 M5 21V8l7-4 7 4v13 M9 11h.01 M15 11h.01 M9 15h.01 M15 15h.01',
    money:'M2 6h20v12H2z M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z M6 12h.01 M18 12h.01',
    percent:'M19 5L5 19 M6.5 4a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z M17.5 15a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z',
    hash:'M4 9h16 M4 15h16 M10 3L8 21 M16 3l-2 18',
    qty:'M12 2l10 5-10 5L2 7z M2 17l10 5 10-5 M2 12l10 5 10-5',
    item:'M21 8l-9-5-9 5v8l9 5 9-5z M3 8l9 5 9-5 M12 13v8',
    status:'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z',
    note:'M5 4h14v16H5z M8.5 9h7 M8.5 13h7 M8.5 17h4',
    phone:'M21 16.5v3a2 2 0 0 1-2.2 2A19 19 0 0 1 2.5 5.2 2 2 0 0 1 4.5 3h3a2 2 0 0 1 2 1.7l.5 2.8a2 2 0 0 1-.6 1.8L8 10.7a15 15 0 0 0 5.3 5.3l1.4-1.4a2 2 0 0 1 1.8-.6l2.8.5a2 2 0 0 1 1.7 2z',
    pin:'M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11z M12 7.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z',
    bank:'M3 21h18 M3 10h18 M5 10v11 M19 10v11 M9.5 10v11 M14.5 10v11 M12 3l9 5H3z',
    truck:'M1 5h13v11H1z M14 9h4l3 3v4h-7 M5.5 16a2 2 0 1 0 0 4a2 2 0 1 0 0-4z M17.5 16a2 2 0 1 0 0 4a2 2 0 1 0 0-4z',
    doc:'M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8z M14 3v5h5',
    clock:'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M12 7v5l3 2',
    chart:'M3 3v18h18 M7 15l4-4 3 3 5-6',
    tag:'M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z M7.5 7.5h.01',
    open:'M14 3h7v7 M10 14L21 3 M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6',
    undo:'M9 14L4 9l5-5 M4 9h11a5 5 0 0 1 0 10h-3',
    lock:'M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4'
  };
  function svg(n,w){ var d=P[n]; if(!d) return ""; return '<svg viewBox="0 0 24 24" width="'+(w||16)+'" height="'+(w||16)+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>'; }

  /* أيقونات أسماء الخانات في الكروت وفي الحقول (رمادي خفيف) */
  function icCss(){
    if(document.getElementById("igmx-ic-css")) return;
    var out=[], pre=['html.igmx body #app #content:not(#mx1):not(#mx2)','html.igmx body #modalBackdrop:not(#mx1):not(#mx2)'];
    Object.keys(P).forEach(function(n){
      var s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#8a93a3" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+P[n]+'"/></svg>';
      var u='url("data:image/svg+xml,'+encodeURIComponent(s).replace(/'/g,"%27").replace(/\(/g,"%28").replace(/\)/g,"%29")+'")';
      out.push(pre.map(function(p){ return p+' [data-ic="'+n+'"]::before'; }).join(",")+"{background-image:"+u+"!important}");
    });
    var st=document.createElement("style"); st.id="igmx-ic-css";
    st.textContent="@media screen and (max-width:820px){"+out.join("\n")+"}";
    (document.head||document.documentElement).appendChild(st);
  }

  /* ---------- قراءة النصوص ---------- */
  var EMO=/^[\s\u00a0]*((?:[\u2190-\u21ff\u2300-\u23ff\u2460-\u24ff\u25a0-\u27bf\u2900-\u297f\u2b00-\u2bff\u3000-\u303f\ufe0f\u200d\u20e3\uff0b+]|\ud83c[\udc00-\udfff]|\ud83d[\udc00-\udfff]|\ud83e[\udc00-\udfff])+)[\s\u00a0]*/;
  var EMOG=/(?:[\u2190-\u21ff\u2300-\u23ff\u2460-\u24ff\u25a0-\u27bf\u2900-\u297f\u2b00-\u2bff\ufe0f\u200d\u20e3\uff0b]|\ud83c[\udc00-\udfff]|\ud83d[\udc00-\udfff]|\ud83e[\udc00-\udfff])/g;
  function txt(el){ return String(el.textContent||"").replace(/\s+/g," ").trim(); }
  function plain(s){ return String(s||"").replace(EMOG," ").replace(/[+＋⋯…]/g," ").replace(/\s+/g," ").trim(); }
  function vis(el){ try{ return window.getComputedStyle(el).display!=="none"; }catch(e){ return true; } }

  /* ---------- نوع الزر من الكلام اللي عليه ---------- */
  var KINDS=[
    ["excel",/excel|إكسل|اكسل|xlsx|xls\b/i],
    ["whatsapp",/واتس|whats ?app|wa\.me/i],
    ["pdf",/\bpdf\b/i],
    ["print",/طباعة|طبع|اطبع|🖨/],
    ["clear",/مسح الكل|مسح الفلاتر|مسح الفلتر|إعادة ضبط|تصفير/],
    ["approve",/^(✅|☑)|(^|\s)(اعتماد|اعتمد|موافقة|وافق|قبول|إقرار)(\s|$)|اعتماد المحدد/],
    ["reject",/(^|\s)(رفض|ارفض|⛔)|رفض المحدد|⛔/],
    ["delete",/حذف|احذف|🗑|سلة المحذوفات/],
    ["save",/(^|\s)(حفظ|احفظ|💾)|💾|تسجيل الحركة|تأكيد الحفظ/],
    ["lock",/🔒|(^|\s)(إقفال|اقفال|قفل|إغلاق الأمر)(\s|$)/],
    ["post",/(^|\s)(ترحيل|رحّل|رحل|تأكيد)(\s|$)/],
    ["search",/^(🔍\s*)?(بحث|ابحث|تطبيق|عرض النتائج|استعلام)$|🔍/],
    ["new",/^(\+|＋)|(^|\s)(جديد|جديدة|إضافة|اضافة|أضف|اضف|إنشاء)(\s|$)/],
    ["refresh",/تحديث|↻|🔄|إعادة تحميل/],
    ["mail",/إيميل|ايميل|بريد|e-?mail|📧|✉/i],
    ["share",/مشاركة|شارك|↗/],
    ["send",/إرسال|ارسال|أرسل|ارسل/],
    ["export",/تصدير|تنزيل|تحميل|⬇/],
    ["import",/استيراد|استدعاء|رفع ملف|⬆/],
    ["edit",/تعديل|عدّل|تحرير|✏|✎/],
    ["doc",/الشروط|شروط|📋/],
    ["copy",/نسخ|تكرار/],
    ["settings",/إعدادات|اعدادات|⚙|دورة الاعتماد/],
    ["back",/^(←|→|‹|›)|رجوع|عودة|السابق|كل أوامر|الرئيسية/],
    ["cancel",/^(✕|✖|×)|إلغاء|الغاء|إغلاق|اغلاق|تراجع|خروج|إخفاء/],
    ["view",/عرض|فتح|تفاصيل|معاينة|👁|كشف/],
    ["more",/^(⋯|…|\.\.\.)|المزيد/],
    ["list",/📂|قائمة|السجل|سجل/]
  ];
  var ICON={excel:"excel",whatsapp:"whatsapp",pdf:"pdf",print:"print",clear:"clear",approve:"approve",reject:"reject",delete:"delete",save:"save",lock:"lock",post:"post",search:"search",new:"new",refresh:"refresh",mail:"mail",share:"share",send:"send",export:"export",import:"import",edit:"edit",copy:"copy",doc:"doc",settings:"settings",back:"back",cancel:"cancel",view:"view",more:"more",list:"list"};
  function kindOf(b){
    var t=txt(b), a=(b.getAttribute("title")||"")+" "+(b.getAttribute("aria-label")||"");
    for(var i=0;i<KINDS.length;i++){ if(KINDS[i][1].test(t)) return KINDS[i][0]; }
    var tp=plain(t);
    if(!tp){ for(var j=0;j<KINDS.length;j++){ if(KINDS[j][1].test(a)) return KINDS[j][0]; } }
    return "other";
  }
  var TABBOX=".tabs,.pr-mode-tabs,.srh-tabs,.tx-settle-tabs,.trkd-tabs,.trf-tabs,.supply-tabs,.hrr-tabs,.gz-tabs,.gz-so-tabs,.ct-tabs,.br-tabs,.dx-periods,.igmx-seg,[role=tablist]";
  function decorate(b){
    if(b.classList.contains("igmx-ft")) return;
    var t=txt(b);
    if(b.__igt===t && b.hasAttribute("data-igk")) return;
    if(b.closest(TABBOX) || b.getAttribute("role")==="tab"){ b.setAttribute("data-igk","tab"); b.__igt=t; return; }
    if(b.closest("th")){ b.__igt=t; return; }
    var k=kindOf(b);
    b.setAttribute("data-igk",k);
    [].slice.call(b.querySelectorAll(":scope > .igmx-ic")).forEach(function(n){ n.remove(); });
    var own=[].some.call(b.querySelectorAll("svg,img"),function(x){ return !x.closest(".igmx-ic"); });
    /* أول إيموجي في الزر بيتخبى وبتتحط مكانه أيقونة مرسومة (الكلام نفسه ما بيتغيرش) */
    var first=null, i, n;
    for(i=0;i<b.childNodes.length;i++){ n=b.childNodes[i]; if(n.nodeType===3 && !String(n.nodeValue).trim()) continue; if(n.nodeType===8) continue; first=n; break; }
    var hadEmo=false;
    if(first && first.nodeType===3){
      var m=EMO.exec(first.nodeValue);
      if(m && m[1]){
        var sp=document.createElement("span"); sp.className="igmx-emo"; sp.textContent=m[1];
        var rest=first.nodeValue.slice(m[0].length);
        b.insertBefore(sp,first);
        if(rest){ first.nodeValue=rest; } else { b.removeChild(first); }
        hadEmo=true;
      }
    } else if(first && first.nodeType===1){
      if(first.classList.contains("igmx-emo")) hadEmo=true;
      else if(!first.children.length && txt(first) && !plain(txt(first))){ first.classList.add("igmx-emo"); hadEmo=true; }
    }
    var ic=ICON[k];
    if(ic && !own){
      var i2=document.createElement("i"); i2.className="igmx-ic"; i2.setAttribute("aria-hidden","true"); i2.innerHTML=svg(ic);
      b.insertBefore(i2,b.firstChild);
    } else if(own && hadEmo){
      [].slice.call(b.querySelectorAll(":scope > .igmx-emo")).forEach(function(s){ s.classList.remove("igmx-emo"); });
    } else if(!ic && hadEmo){
      [].slice.call(b.querySelectorAll(":scope > .igmx-emo")).forEach(function(s){ s.classList.remove("igmx-emo"); });
    }
    b.__igt=txt(b);
  }

  /* ---------- الحالات ---------- */
  var ST_OK=/معتمد|مرحّل|مرحل|مقبول|مكتمل|تم |^تم|مدفوع|نشط|مسدد|مُسدد|مفتوح للتسليم|✔|✅|☑/;
  var ST_WAIT=/انتظار|بانتظار|قيد|معلق|مسودة|جاري|⏳|جزئي|متأخر|مستحق|لم يعتمد|غير مرحّل|غير مرحل|مرسل/;
  var ST_BAD=/مرفوض|ملغي|ملغى|⛔|❌|✘|✖|متوقف|محذوف/;
  function chip(c){
    var t=txt(c); if(c.__igt===t) return;
    var first=c.firstChild;
    while(first && first.nodeType===3 && !String(first.nodeValue).trim()) first=first.nextSibling;
    if(first && first.nodeType===3){
      var m=EMO.exec(first.nodeValue);
      if(m && m[1] && plain(first.nodeValue)){
        var sp=document.createElement("span"); sp.className="igmx-emo"; sp.textContent=m[1];
        c.insertBefore(sp,first); first.nodeValue=first.nodeValue.slice(m[0].length);
      }
    }
    c.classList.add("igmx-dot");
    var s=ST_BAD.test(t)?"bad":ST_WAIT.test(t)?"wait":ST_OK.test(t)?"ok":"";
    if(s && !/(^|\s)(ok|warn|bad|danger|green|amber|red|info|blue|gold|success|err)(\s|$)/.test(c.className)) c.setAttribute("data-igs",s); else c.removeAttribute("data-igs");
    c.__igt=txt(c);
  }

  /* ---------- أيقونة لكل اسم خانة ---------- */
  var LBL=[
    ["phone",/هاتف|موبايل|تليفون|تلفون|رقم التواصل|واتس|جوال/],
    ["date",/تاريخ|التاريخ|ينتهي|الفترة|الشهر|يوم|موعد|آخر إجراء|منذ/],
    ["percent",/نسبة|%/],
    ["money",/إجمالي|الإجمالي|اجمالي|قيمة|القيمة|مبلغ|المبلغ|سعر|السعر|رصيد|الرصيد|المدفوع|المتبقي|نقدي|النقدي|مؤجل|المؤجل|ضريبة|الضريبة|خصم|الخصم|صافي|الصافي|تكلفة|التكلفة|ربح|الربح|عمولة|العمولة|ائتمان|مديونية|مستحق|المستحق|تحصيل|محصل|قسط|الأقساط|دفعة|إيراد/],
    ["user",/العميل|عميل/],
    ["supplier",/المورد|مورد|الشركة|الجهة/],
    ["rep",/مندوب|المندوب|موظف|مسئول|مسؤول|عناية|المستخدم|بواسطة|أنشأ|المعتمد|السائق/],
    ["status",/^اعتماد|الحالة|حالة|الاعتماد|المرحلة|الموقف/],
    ["qty",/كمية|الكمية|عدد|الأصناف|وزن|الوزن|طن/],
    ["bank",/بنك|البنك|خزنة|الخزنة|الحساب|حساب|السداد|طريقة/],
    ["truck",/شحن|الشحنة|شحنة|نقل|النقل|سيارة|بوليصة|البوليصة|توريد|التوريد|تسليم|التسليم/],
    ["pin",/عنوان|العنوان|موقع|المكان|المحافظة|المدينة|المنطقة/],
    ["item",/صنف|الصنف|المخزن|مخزن|تصنيف|التصنيف|الوحدة|النوع|المواصفة|المنتج/],
    ["note",/ملاحظ|البيان|بيان|الوصف|وصف|سبب|تعليق|الشروط/],
    ["hash",/رقم|كود|الكود|مسلسل|^م$|#/],
    ["doc",/فاتورة|أمر|عرض|مستند|إشعار|قيد|سند/]
  ];
  function lblIcon(l){ l=plain(l); if(!l) return ""; for(var i=0;i<LBL.length;i++){ if(LBL[i][1].test(l)) return LBL[i][0]; } return ""; }

  /* ---------- الجداول → كروت ---------- */
  var SKIP=["#glBody",".gl-screen-wrap",".fx-card","[data-igmx-off]",".obw-grid",".ob-grid",".ups-scroll",".wh-tree",
            ".preview-anchor",".report-preview",".pi-lines",".igp-lines",".so-sum",".perm-table",".cal-grid",".trb-cols",".ig68-host",".ig68-cards"].join(",");
  var SERIAL=/^(م|#|ت|ن|مسلسل|رقم مسلسل|المسلسل)$/;
  var NUMT=/^(رقم|كود)\s*(ال)?(أمر|امر|فاتورة|عرض|مستند|إشعار|اشعار|بوليصة|قيد|شحنة|سند|طلب|مرتجع|إذن|اذن|عقد|حركة|الأمر|الفاتورة|العرض|المستند|الإشعار|البوليصة|القيد|الشحنة|السند|الطلب|المرتجع|الإذن|العقد|الحركة)/;
  var TITLE=/(العميل|المورد|الاسم|اسم |الصنف|البيان|الموظف|الجهة|الطرف|الحساب|المشروع|المقاول|البنك|الخزنة|العنوان|الوصف|المندوب)/;
  var ACT=/^(إجراء|إجراءات|الإجراءات|العمليات|عمليات|أوامر|تحكم|خيارات|أدوات|روابط)$/;
  var STC=/^(ال)?حالة|^الاعتماد$|^حالة الاعتماد|^الموقف$|^الحالة \//;
  var MONTH=/^(يناير|فبراير|مارس|أبريل|ابريل|مايو|يونيو|يوليو|أغسطس|اغسطس|سبتمبر|أكتوبر|اكتوبر|نوفمبر|ديسمبر)/;
  var EMPTY=/^[\s\u200f\u200e—–\-·]*$/;
  var NUMV=/^[\s\-+(]*[\d٠-٩][\d٠-٩\s,.٫٬%()\/\-+]*(\s*(ج|جم|جنيه|ج\.م|EGP|LE|ر\.س|\$|طن|كجم|م|%))?\s*$/;

  function clean(el){
    try{
      var c=el.cloneNode(true);
      [].forEach.call(c.querySelectorAll("input,select,script,style,.th-fbtn,.col-rs,.so-col-rs,.rs-cg,svg,.igmx-ic"),function(n){ n.remove(); });
      return String(c.textContent||"").replace(/[▾▴⇅↕▲▼↑↓]/g," ").replace(/\s+/g," ").trim();
    }catch(e){ return ""; }
  }
  function headRows(t){ return t.tHead?[].slice.call(t.tHead.rows).filter(function(r){ return r.cells.length>0 && !r.classList.contains("ig-bulk-price-row"); }):[]; }
  function colLabels(hr){
    var out=[];
    [].forEach.call(hr.cells,function(th){ var span=th.colSpan||1, l=clean(th); for(var i=0;i<span;i++) out.push(i===0?l:""); });
    return out;
  }
  function isCheckCol(cell){ return !!cell.querySelector('input[type=checkbox]') && clean(cell)===""; }

  function mode(t,lab,hrs){
    if(t.closest(SKIP)) return "skip";
    if(t.parentElement && t.parentElement.closest("td,th")) return "skip";
    if(lab.length<3) return "skip";
    /* إجمالي المتأخرات والأقساط: جدول بسكرول زي الكمبيوتر (ملف 8) */
    if(t.id==="overdueSummaryTable"||t.closest(".sales-inst-table-wrap")) return "wide";
    /* ملف 9: تقارير البنوك والخزنة والعملاء جدول بسكرول زي الكمبيوتر */
    try{ var pk=pageKey(); if(IGS_FIN.test(pk) && !/^(master|expenseItems|receipts|payments)$/.test(pk)) return "wide"; }catch(e){}
    /* ملف 13: الحسابات العامة جداول بسكرول زي الكمبيوتر */
    try{ if(pageKey()==="gl") return "wide"; }catch(e){}
    if(t.querySelector("td[rowspan]:not([rowspan='1']),th[rowspan]:not([rowspan='1'])")) return "wide";
    if(hrs.length>1 && hrs.slice(0,-1).some(function(r){ return [].some.call(r.cells,function(c){ return (c.colSpan||1)>1; }); })) return "wide";
    if(lab.length>22) return "wide";
    if(lab.filter(function(l){ return MONTH.test(l)||/^\d{1,2}$/.test(l); }).length>=6) return "wide";
    if(t.tBodies.length && t.querySelector("tbody input:not([type=checkbox]):not([type=radio]):not([type=hidden]),tbody select,tbody textarea,tbody [contenteditable=true]")) return "wide";
    return "cards";
  }

  function labelFoot(t,lab){
    if(!t.tFoot) return;
    [].forEach.call(t.tFoot.rows,function(fr){
      var idx=0;
      [].forEach.call(fr.cells,function(td){
        var span=td.colSpan||1, l=lab[idx]||"", tx=String(td.textContent||"").trim();
        idx+=span;
        td.classList.remove("igmx-ftitle","igmx-empty");
        if(span>1||(!l&&tx)){ td.classList.add(tx?"igmx-ftitle":"igmx-empty"); return; }
        if(EMPTY.test(tx)&&!td.querySelector("input,button,img")){ td.classList.add("igmx-empty"); return; }
        if(!td.hasAttribute("data-l")||td.getAttribute("data-igmx-l")==="1"){ td.setAttribute("data-l",l); td.setAttribute("data-igmx-l","1"); }
      });
    });
  }

  function wrap(td){
    var f=td.firstChild;
    if(f && f===td.lastChild && f.nodeType===1 && f.classList.contains("igmx-v")) return;
    var sp=document.createElement("span"); sp.className="igmx-v";
    while(td.firstChild) sp.appendChild(td.firstChild);
    td.appendChild(sp);
  }
  function reddish(tr){
    var b=tr.style.backgroundColor||"";
    var m=/rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(b);
    if(!m) return /\b(over|danger|late|overdue)\b/.test(tr.className);
    var r=+m[1],g=+m[2],bl=+m[3];
    return r>g+18 && r>bl+18;
  }

  function cardRow(tr,lab,ti,si,sti,actCols,hid){
    var cells=tr.cells, n=lab.length;
    if(!cells.length) return;
    if(tr.classList.contains("gz-card-raw") || cells.length===1 || (cells[0].colSpan||1)>=n-1){ tr.classList.add("igmx-raw"); return; }
    tr.classList.toggle("igmx-over",reddish(tr));
    var idx=0, shown=0;
    [].forEach.call(cells,function(td){
      var i=idx, l=lab[i]||""; idx+=(td.colSpan||1);
      td.classList.remove("igmx-title","igmx-empty","igmx-no","igmx-chk","igmx-act","igmx-st","igmx-num");
      if(!td.hasAttribute("data-l")||td.getAttribute("data-igmx-l")==="1"){ td.setAttribute("data-l",l); td.setAttribute("data-igmx-l","1"); }
      if(hid[i] || td.style.display==="none" || td.hasAttribute("data-hide-mob")){ td.classList.add("igmx-empty"); return; }
      var tx=String(td.textContent||"").replace(/\s+/g," ").trim();
      var hasCtl=!!td.querySelector("button,select,.btn,[role=button]");
      if(isCheckCol(td)){ td.classList.add("igmx-chk"); return; }
      if(i===si && i!==ti && tx && tx.length<8 && !hasCtl){ td.classList.add("igmx-no"); return; }
      if(actCols[i] || (hasCtl && (ACT.test(l)||!l||tx.length<=14))){ td.classList.add("igmx-act"); shown++; return; }
      if(EMPTY.test(tx) && !td.querySelector("img,svg,input,canvas,.chip,i[class]")){ td.classList.add("igmx-empty"); return; }
      shown++;
      var ic=lblIcon(l); if(ic) td.setAttribute("data-ic",ic); else td.removeAttribute("data-ic");
      if(i===ti) td.classList.add("igmx-title");
      else if(i===sti && tx.length<=40) td.classList.add("igmx-st");
      else if(NUMV.test(tx)) td.classList.add("igmx-num");
      wrap(td);
    });
    if(!shown) tr.classList.add("igmx-raw");
  }

  function rowOk(tr){
    for(var i=0;i<tr.cells.length;i++){ var td=tr.cells[i], cl=td.classList;
      if(cl.contains("igmx-empty")||cl.contains("igmx-act")||cl.contains("igmx-chk")||cl.contains("igmx-no")) continue;
      var f=td.firstChild; if(!(f && f===td.lastChild && f.nodeType===1 && f.classList.contains("igmx-v"))) return false; }
    return true;
  }
  function processTable(t){
    var hrs=headRows(t); if(!hrs.length) { t.setAttribute("data-igmx","skip"); return; }
    var hr=hrs[hrs.length-1], lab=colLabels(hr);
    var m=mode(t,lab,hrs);
    t.setAttribute("data-igmx",m);
    t.classList.toggle("igmx-cards",m==="cards");
    t.classList.toggle("igmx-scroll",m==="wide" && !t.querySelector("[rowspan]:not([rowspan='1'])"));
    if(m==="wide" && (t.id==="overdueSummaryTable"||t.closest(".sales-inst-table-wrap"))){
      /* التواريخ في الجدول بصيغة يوم/شهر/سنة */
      try{ [].forEach.call(t.querySelectorAll("tbody td"),function(td){ if(td.children.length) return; var x=(td.textContent||"").trim(), d=/^(\d{4})-(\d{2})-(\d{2})$/.exec(x); if(d) td.textContent=d[3]+"/"+d[2]+"/"+d[1]; }); }catch(e){}
    }
    if(m!=="cards") return;
    var hid={};
    t.classList.remove("igmx-cards");
    try{ var k=0; [].forEach.call(hr.cells,function(th){ var sp=th.colSpan||1, h=(th.style.display==="none")||(window.getComputedStyle(th).display==="none")||th.hasAttribute("data-hide-mob"); for(var q=0;q<sp;q++){ if(h) hid[k+q]=1; } k+=sp; }); }catch(e){}
    t.classList.add("igmx-cards");
    var ti=-1, si=-1, sti=-1, actCols={};
    lab.forEach(function(l,i){ if(si<0 && SERIAL.test(l)) si=i; if(ACT.test(l)) actCols[i]=1; if(sti<0 && !hid[i] && STC.test(l)) sti=i; });
    for(var i0=0;i0<Math.min(lab.length,4);i0++){ if(!hid[i0] && !actCols[i0] && NUMT.test(lab[i0])){ ti=i0; break; } }
    if(ti<0) for(var i=0;i<Math.min(lab.length,6);i++){ if(i!==si && !actCols[i] && !hid[i] && TITLE.test(lab[i])){ ti=i; break; } }
    if(ti<0){ for(var j=0;j<lab.length;j++){ if(j!==si && !actCols[j] && !hid[j] && lab[j]){ ti=j; break; } } }
    var any=false;
    hrs.forEach(function(r){ r.classList.toggle("igmx-hr", r===hr); });
    var hk=0;
    [].forEach.call(hr.cells,function(th){
      var col=hk; hk+=(th.colSpan||1);
      if(hid[col]){ th.classList.remove("igmx-th"); return; }
      var all=!!th.querySelector("input[type=checkbox]") && !clean(th);
      var useful=all||th.classList.contains("sortable")||th.classList.contains("si-sortable")||th.hasAttribute("onclick")||!!th.querySelector("button,.th-fbtn,[onclick]")||/sort/i.test(th.className||"");
      th.classList.toggle("igmx-th",useful); th.classList.toggle("igmx-thall",all); if(useful) any=true;
    });
    t.classList.toggle("igmx-nohead",!any);
    var key=lab.join("|")+"#"+ti+"#"+si+"#"+sti+"#"+Object.keys(hid).join(",");
    [].forEach.call(t.tBodies,function(tb){ [].forEach.call(tb.rows,function(tr){
      if(tr.style.display==="none") return;
      if(tr.__igmx===key && tr.__igmxN===tr.cells.length && rowOk(tr)) return;
      cardRow(tr,lab,ti,si,sti,actCols,hid); tr.__igmx=key; tr.__igmxN=tr.cells.length;
    }); });
    labelFoot(t,lab);
    var p=t.parentElement;
    if(p && p!==document.getElementById("content") && /(wrap|scroll|tbl|table)/i.test(p.className||"") && p.children.length<=2) p.classList.add("igmx-wrap");
  }

  /* ---------- الفلاتر: لوحة "بحث وفلترة" بتتقفل ---------- */
  var FLT=".filters,.tx-filters,.qs-installment-filters,.flt-bar,.filter-bar,.rep-filters,.tr-filters,.sol-filters,.rpt-filters";
  function ctlCount(el){ return el.querySelectorAll("input:not([type=hidden]):not([type=checkbox]):not([type=radio]),select").length; }
  function findFilters(c){
    var set=[];
    [].forEach.call(c.querySelectorAll(FLT),function(e){ set.push(e); });
    [].forEach.call(c.querySelectorAll('input[type=date],input[type=search],input[placeholder*="بحث"]'),function(inp){
      var p=inp.parentElement; if(!p) return;
      if(p.tagName==="LABEL" || p.classList.contains("fld")) p=p.parentElement;
      if(!p || p===c) return;
      if(set.some(function(s){ return s===p || s.contains(p); })) return;
      if(p.closest("table,.modal,.gz-so-panel,.so-grid,.card > .head,.page-head,[data-igmx-off],.igmx-flt") ) return;
      if(p.querySelector("textarea,.fld.req,table")) return;
      if(ctlCount(p)<2) return;
      set.push(p);
    });
    return set.filter(function(e){ return !e.closest("table,.modal,[data-igmx-off],.cgx-draft") && ctlCount(e)>=2; });
  }
  function fltActive(f){
    var n=0;
    [].forEach.call(f.querySelectorAll("select"),function(s){ if(s.selectedIndex>0) n++; });
    [].forEach.call(f.querySelectorAll("input"),function(i){
      if(i.classList.contains("igmx-keep")||(i.closest(".igmx-keep"))) return;
      var ty=(i.type||"").toLowerCase();
      if(ty==="checkbox"){ if(i.checked) n++; return; }
      if(ty==="radio"){ if(i.checked && i.name){ var g=f.querySelectorAll('input[type=radio][name="'+i.name+'"]'); if(g[0]!==i) n++; } return; }
      if(ty==="hidden"||ty==="button"||ty==="submit") return;
      if(String(i.value||"").trim()) n++;
    });
    return n;
  }
  function pageKey(){ var m=/(?:^|\s)page-([\w:-]+)/.exec(document.body.className||""); return m?m[1]:"x"; }
  function filters(c){
    findFilters(c).forEach(function(f,ix){
      var key="igmxf:"+pageKey()+":"+ix;
      if(!f.classList.contains("igmx-flt")){
        f.classList.add("igmx-flt");
        var st=null; try{ st=sessionStorage.getItem(key); }catch(e){}
        f.classList.toggle("igmx-flt-off", st!=="1");
      }
      /* خانة البحث الأساسية بتفضل ظاهرة */
      if(!f.querySelector(":scope > .igmx-keep")){
        var kp=null;
        [].some.call(f.children,function(ch){
          if(ch.matches('input[type=search],input[type=text][placeholder*="بحث"],input:not([type])[placeholder*="بحث"]')){ kp=ch; return true; }
          return false;
        });
        if(kp) kp.classList.add("igmx-keep");
      }
      var bt=f.querySelector(":scope > .igmx-ft");
      if(!bt){
        bt=document.createElement("button"); bt.type="button"; bt.className="igmx-ft";
        bt.setAttribute("aria-label","بحث وفلترة");
        bt.addEventListener("click",function(ev){ ev.preventDefault(); var off=!f.classList.toggle("igmx-flt-off"); try{ sessionStorage.setItem(key, off?"1":"0"); }catch(e){} bt.setAttribute("aria-expanded",off?"true":"false"); });
        f.insertBefore(bt,f.firstChild);
        if(!f.__igmxL){ f.__igmxL=1; f.addEventListener("change",function(){ upd(f); }); f.addEventListener("input",function(){ upd(f); }); }
      }
      upd(f);
    });
  }
  function upd(f){
    var bt=f.querySelector(":scope > .igmx-ft"); if(!bt) return;
    var n=fltActive(f), keep=!!f.querySelector(":scope > .igmx-keep");
    var h=svg("filter",18)+(keep?"":'<span class="igmx-ftl">بحث وفلترة</span>')+(n?'<span class="igmx-ftn">'+n+'</span>':"");
    if(bt.__h!==h){ bt.innerHTML=h; bt.__h=h; }
    bt.setAttribute("aria-expanded", f.classList.contains("igmx-flt-off")?"false":"true");
  }

  /* ---------- تبويبات مكتوبة كأزرار عادية ---------- */
  function segs(c){
    var seen=[];
    [].forEach.call(c.querySelectorAll('button[onclick*="Tab("]'),function(b){
      var p=b.parentElement; if(!p || seen.indexOf(p)>=0) return; seen.push(p);
      if(p.closest("table,.page-head,.modal")) return;
      var bs=[].filter.call(p.children,function(x){ return x.tagName==="BUTTON"; });
      var tabs=bs.filter(function(x){ return /Tab\(/.test(x.getAttribute("onclick")||""); });
      if(tabs.length<2) return;
      p.classList.add("igmx-seg");
      var plainB=tabs.filter(function(x){ return !x.classList.contains("ghost"); });
      tabs.forEach(function(x){ x.classList.toggle("igmx-on", plainB.length===1 && plainB[0]===x); x.setAttribute("data-igk","tab"); });
    });
  }

  /* ---------- مجموعات الأزرار ---------- */
  function groups(c){
    var seen=[];
    [].forEach.call(c.querySelectorAll(".btn"),function(b){
      var p=b.parentElement; if(!p || seen.indexOf(p)>=0) return; seen.push(p);
      if(p.closest("table,.igmx-flt,.igmx-seg,.modal,.page-head.igmx-actbar,.ig68-acts,.so-more-box") || p.matches(TABBOX)) return;
      p.classList.remove("igmx-bgrid","igmx-brow");
      var kids=[].filter.call(p.children,function(x){ return vis(x); });
      if(kids.length<2) return;
      if(!kids.every(function(x){ return x.classList.contains("btn"); })) return;
      [].forEach.call(p.children,function(x){ x.classList.remove("igmx-full"); });
      if(kids.length===2) p.classList.add("igmx-brow");
      else if(kids.length<=10){ p.classList.add("igmx-bgrid"); if(kids.length%2) kids[0].classList.add("igmx-full"); }
    });
  }

  /* ---------- عنوان مكرر جوه الشاشة ---------- */
  function dupTitle(c){
    var pt=document.getElementById("pageTitle"); var t=pt?plain(txt(pt)):""; if(!t) return;
    [].forEach.call(c.querySelectorAll("h1,h2,h3"),function(h){
      if(h.closest(".page-head")) return;
      if(plain(txt(h))===t){ h.classList.add("igmx-dup"); }
    });
  }

  /* ---------- أيقونات أسماء الحقول ---------- */
  function labels(scope){
    [].forEach.call(scope.querySelectorAll(".fld > label:first-child,label.lbl"),function(l){
      var t=txt(l); if(l.__igt===t) return; l.__igt=t;
      var ic=lblIcon(t); if(ic) l.setAttribute("data-ic",ic); else l.removeAttribute("data-ic");
    });
  }

  /* v4: جرس الإشعارات في الشريط اللي فوق */
  function bell(){
    var tb=document.querySelector("main .topbar"); if(!tb) return;
    var nb=document.getElementById("igNbBtn");
    if(nb && nb.style.display!=="none"){ var mine=document.getElementById("igmxBell"); if(mine) mine.style.display="none"; return; }
    var b=document.getElementById("igmxBell");
    if(!b){
      b=document.createElement("button"); b.type="button"; b.id="igmxBell";
      b.setAttribute("aria-label","الإشعارات"); b.title="الإشعارات";
      b.innerHTML=svg("bell",20)+"<b></b>";
      b.onclick=function(){
        try{ if(typeof canView==="function" && !canView("alertsCenter")) return; }catch(e){}
        try{ if(typeof go==="function") go("alertsCenter"); }catch(e){}
      };
      var u=tb.querySelector(".user"); tb.insertBefore(b,u||null);
    }
    b.style.display="";
    try{
      var a=window.__igAlerts, n=0;
      if(a && a.length && typeof igNotifIsUnread==="function"){ for(var i=0;i<a.length;i++){ if(igNotifIsUnread(a[i])) n++; } }
      var t=n?(n>99?"99+":String(n)):""; if(b.lastChild.textContent!==t) b.lastChild.textContent=t;
    }catch(e){}
  }
  /* v4: لوحة "المزيد" من تحت */
  function sheet(list){
    var old=document.getElementById("igmxSheet"); if(old) old.remove();
    var w=document.createElement("div"); w.id="igmxSheet";
    var p=document.createElement("div"); p.className="igmx-sh-p"; w.appendChild(p);
    list.forEach(function(src){
      var it=document.createElement("button"); it.type="button"; it.className="igmx-sh-i";
      var ic=src.querySelector(".igmx-ic svg,svg"), k=src.getAttribute("data-igk")||"more";
      var lab=plain(txt(src))||src.getAttribute("title")||src.getAttribute("aria-label")||"";
      it.innerHTML="<i>"+(ic?ic.outerHTML:svg(ICON[k]||"more",18))+"</i><span></span>";
      it.lastChild.textContent=lab;
      it.onclick=function(){ w.remove(); try{ src.click(); }catch(e){} };
      p.appendChild(it);
    });
    w.onclick=function(e){ if(e.target===w) w.remove(); };
    document.body.appendChild(w);
  }
  /* v4: شريط أدوات فيه أكتر من 4 زراير: نسيب أهم 3 والباقي في "المزيد" */
  var KEEP=["save","approve","post","new","print","back","search","excel"];
  function overflow(c){
    [].forEach.call(c.querySelectorAll(".page-head"),function(h){
      if(h.querySelector(".so-head-acts")) return;
      [].forEach.call(h.querySelectorAll(".igmx-ovf"),function(b){ b.classList.remove("igmx-ovf"); });
      var ob=h.querySelector(".igmx-ovbtn");
      var bs=[].filter.call(h.querySelectorAll(".btn"),function(b){
        return !b.classList.contains("igmx-ovbtn") && !b.closest(".so-more-box,.dropdown,.dd,.menu,.ap-dd") && vis(b);
      });
      var hasMore=bs.some(function(b){ return b.getAttribute("data-igk")==="more"; });
      if(hasMore || bs.length<=4){ if(ob) ob.remove(); return; }
      var keep=bs.slice().sort(function(a,b){
        var x=KEEP.indexOf(a.getAttribute("data-igk")), y=KEEP.indexOf(b.getAttribute("data-igk"));
        return (x<0?99:x)-(y<0?99:y);
      }).slice(0,3);
      var rest=bs.filter(function(b){ return keep.indexOf(b)<0; });
      rest.forEach(function(b){ b.classList.add("igmx-ovf"); });
      if(!ob){
        ob=document.createElement("button"); ob.type="button"; ob.className="btn ghost igmx-ovbtn";
        ob.setAttribute("aria-label","المزيد"); ob.title="المزيد";
        ob.innerHTML='<i class="igmx-ic" aria-hidden="true">'+svg("more",18)+"</i>";
        h.appendChild(ob);
      }
      ob.onclick=function(){ sheet([].filter.call(h.querySelectorAll(".igmx-ovf"),function(b){ return true; })); };
    });
  }

  /* v4: زرار "إضافة صنف" تحت آخر بند */
  function addItemBtn(c){
    var w=c.querySelector("#soItemsWrap"); if(!w) return;
    var src=w.closest(".card"); src=src && src.querySelector('.head .btn[onclick*="soAddItem"]');
    var b=c.querySelector(".igmx-additem");
    if(!src || !w.querySelector(".so-item-row")){ if(b) b.remove(); return; }
    if(!b){
      b=document.createElement("button"); b.type="button"; b.className="igmx-additem";
      b.innerHTML=svg("new",18)+"<span>إضافة صنف</span>";
      b.onclick=function(){ try{ src.click(); }catch(e){} };
    }
    if(b.parentNode!==w) w.appendChild(b);
  }


  /* ---------- 23) المبيعات بنفس شكل العينة: كروت القايمة، ملخص الأمر، الشريط اللي تحت ---------- */
  var IGS={sig:""};
  function igsTxScope(){ try{ return typeof txScope!=="undefined"?String(txScope||""):""; }catch(e){ return ""; } }
  function igsPage(){ var k=pageKey(); if(k==="saleOrder") return "so"; if(k==="saleOrderList") return "sol";
    if((k==="receipts"||k==="payments")&&document.getElementById("txBody")&&document.querySelector("#content .tx-page")) return "txl";
    return ""; }
  function igsTxt(el){ return el?(el.textContent||"").replace(/\s+/g," ").trim():""; }
  function igsCur(){ try{ return (state&&state.settings&&state.settings.currency)||"ج.م"; }catch(e){ return "ج.م"; } }
  function igsEsc(s){ return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];}); }
  function igsDate(v){ var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(v||""); return m?m[3]+"/"+m[2]+"/"+m[1]:(v||""); }
  function igsCust(t){ return String(t||"").replace(/^[A-Za-z]*\d+\s*[—\-–]\s*/,"").replace(/^—\s*/,"").trim(); }
  function igsCount(n){ return n===1?"أمر واحد":(n===2?"أمرين":(n>=3&&n<=10?n+" أوامر":n+" أمر")); }
  function igsBar(kind){
    var b=document.getElementById("igsBar");
    if(!kind){ if(b) b.style.display="none"; return; }
    if(!b){ b=document.createElement("div"); b.id="igsBar"; b.setAttribute("role","toolbar"); document.body.appendChild(b); }
    b.style.display="";
    if(b.getAttribute("data-k")===kind) return;
    b.setAttribute("data-k",kind); b.innerHTML="";
    function mk(cls,html,label,fn){ var x=document.createElement("button"); x.type="button"; x.className=cls; x.innerHTML=html; if(label) x.setAttribute("aria-label",label); x.addEventListener("click",fn); b.appendChild(x); return x; }
    function px(sel){ return function(){ var t=document.querySelector(sel); if(t) t.click(); }; }
    if(kind==="so"){
      mk("igs-pri",svg("save",18)+"<span>حفظ</span>","حفظ",px('#content .page-head .btn[data-igk=save]'));
      mk("igs-sec",svg("print",18)+"<span>طباعة</span>","طباعة",px('#content .so-viewbtn'));
      mk("igs-ic",svg("more",18),"المزيد",px('#content .page-head [data-igk=more]'));
    }else if(kind.indexOf("txl")===0){
      var nb=document.querySelectorAll('#content .tx-actions .tx-new');
      [].forEach.call(nb,function(btn,ix){ var t=igsTxt(btn).replace(/^\+\s*/,""); mk(ix?"igs-sec":"igs-pri",svg("new",18)+"<span>"+igsEsc(t)+"</span>",t,function(){ var a=document.querySelectorAll('#content .tx-actions .tx-new'); if(a[ix]) a[ix].click(); }); });
      mk("igs-ic",svg("print",18),"طباعة حسب الفلتر",px('#content .tx-actions [data-igk=print]'));
    }else{
      mk("igs-pri",svg("new",18)+"<span>أمر بيع جديد</span>","أمر بيع جديد",px('#content .tx-actions .tx-new'));
      mk("igs-ic",svg("print",18),"طباعة القايمة",px('#content .tx-actions [data-igk=print]'));
    }
  }
  function igsStat(kind){ /* open | pending | ok | closed */
    return {open:["st-open","مفتوح"],pending:["st-pending","بانتظار الاعتماد"],ok:["st-ok","معتمد"],closed:["","مقفول"],bad:["st-bad","مرفوض"]}[kind]||["st-open","مفتوح"];
  }
  function igsSO(c){
    var head=c.querySelector(".page-head"); if(!head) return;
    var sum=c.querySelector(".igs-sum");
    if(!sum){ sum=document.createElement("div"); sum.className="igs-sum"; head.parentNode.insertBefore(sum,head.nextSibling); }
    var no=(document.getElementById("soOrderNo")||{}).value||"";
    var dt=igsDate((document.getElementById("soDate")||{}).value||"");
    var cs=document.getElementById("soCustomer"), cu="";
    if(cs&&cs.selectedIndex>=0&&cs.value) cu=igsCust(cs.options[cs.selectedIndex].text);
    var st="open", d=null; try{ d=typeof soDraft!=="undefined"?soDraft:null; }catch(e){}
    var hc=igsTxt(head.querySelector(".chip"));
    if(/مقفول|مغلق/.test(hc)) st="closed";
    else{ try{ var a=typeof soApprStatus==="function"&&d?soApprStatus(d):""; if(a==="pending") st="pending"; else if(a==="approved") st="ok"; else if(a==="rejected") st="bad"; }catch(e){} }
    var S=igsStat(st);
    var pr=!!c.querySelector("#soPrWrap.so-pr-on"), tot=igsTxt(document.getElementById("soTTot"));
    var tt;
    if(pr&&tot&&!/^[—\-0.,\s]*$/.test(tot)) tt='<div class="igs-tt"><span>إجمالي الأمر</span><span>'+igsEsc(tot)+' <small>'+igsEsc(igsCur())+'</small></span></div>';
    else{ var q=igsTxt(document.getElementById("soTotalQty"))||"0", u=igsTxt(document.getElementById("soTotalUnit")); tt='<div class="igs-tt igs-qt"><span>إجمالي الكمية</span><span>'+igsEsc(q)+' <small>'+igsEsc(u)+'</small></span></div>'; }
    var note=st==="pending"?'<div class="igs-note">الأمر مستني اعتماد المبيعات والحسابات</div>':"";
    var h='<div class="igs-h"><span class="igs-no">أمر بيع <b>'+igsEsc(no||"جديد")+'</b>'+(dt?" · "+igsEsc(dt):"")+'</span><span class="igs-st '+S[0]+'">'+S[1]+'</span></div><div class="igs-cu">'+igsEsc(cu)+'</div>'+tt+note;
    if(sum.__h!==h){ sum.innerHTML=h; sum.__h=h; }
    [].forEach.call(c.querySelectorAll(':scope > details.card > summary'),function(sm){ var t=sm.textContent, n=t.replace(/^[^\u0600-\u06FFA-Za-z0-9(]+/,''); if(n!==t) sm.textContent=n; });
    if(!c.__igsIn){ c.__igsIn=1; var f=function(){ if(igsPage()==="so") try{ igsSO(c); }catch(e){} }; c.addEventListener("input",f); c.addEventListener("change",f); }
  }
  function igsSOL(c){
    var bar=c.querySelector(".tx-bar"), body=document.getElementById("solBody"); if(!bar||!body) return;
    var sel=bar.querySelector(".sol-flt-row select");
    bar.querySelectorAll('.sol-flt-row > input[type=date]').forEach(function(inp){
      var w=document.createElement("label"); w.className="igs-dw";
      var l=document.createElement("span"); l.className="igs-dl"; l.textContent=inp.getAttribute("aria-label")||inp.title||"التاريخ";
      inp.parentNode.insertBefore(w,inp); w.appendChild(l); w.appendChild(inp);
    });
    var chips=bar.querySelector(".igs-chips");
    if(!chips){
      chips=document.createElement("div"); chips.className="igs-chips";
      [["","الكل"],["open","مفتوح"],["pending","بانتظار الاعتماد"],["closed","مقفول"]].forEach(function(o){
        var x=document.createElement("span"); x.setAttribute("role","button"); x.tabIndex=0; x.setAttribute("data-v",o[0]); x.textContent=o[1]; x.addEventListener("keydown",function(e){ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); x.click(); } });
        x.addEventListener("click",function(){ var s=document.querySelector("#content .tx-bar .sol-flt-row select"); if(!s) return; s.value=o[0]; s.dispatchEvent(new Event("change",{bubbles:true})); });
        chips.appendChild(x);
      });
      bar.appendChild(chips);
    }
    var cur=sel?sel.value:""; [].forEach.call(chips.children,function(x){ x.classList.toggle("on",x.getAttribute("data-v")===cur); });
    var rows=[].slice.call(body.querySelectorAll("table tbody tr")).filter(function(r){ return r.querySelector("td[data-l]"); });
    var data=rows.map(function(r){
      var o={}; [].forEach.call(r.querySelectorAll("td[data-l]"),function(td){ o[td.getAttribute("data-l")]=igsTxt(td); });
      var st="open"; if(/مقفول|مغلق/.test(o["الحالة"]||"")) st="closed";
      else if(/بانتظار/.test((o["اعتماد المبيعات"]||"")+(o["اعتماد الحسابات"]||""))) st="pending";
      else if(/معتمد/.test(o["اعتماد المبيعات"]||"")&&/معتمد/.test(o["اعتماد الحسابات"]||"")) st="ok";
      else if(/مرفوض/.test((o["اعتماد المبيعات"]||"")+(o["اعتماد الحسابات"]||""))) st="bad";
      o.__st=st; return o;
    });
    var sig=cur+"|"+JSON.stringify(data);
    var wrap=body.querySelector(".igs-list");
    if(wrap&&wrap.__sig===sig) return;
    if(!wrap){ wrap=document.createElement("div"); wrap.className="igs-list"; var tw=body.querySelector(".tbl-wrap"); if(tw&&tw.nextSibling) body.insertBefore(wrap,tw.nextSibling); else body.appendChild(wrap); }
    wrap.__sig=sig;
    function val(v){ return v&&v!=="—"?v:""; }
    var h='<div class="igs-cnt"><span><b>'+igsCount(data.length)+'</b></span><span>الأحدث أولًا</span></div>';
    if(!data.length) h+='<div class="igs-empty">مفيش أوامر بيع بالفلتر ده</div>';
    else{
      h+='<div class="igs-cards">';
      data.forEach(function(o,i){
        var S=igsStat(o.__st), no=String(o["رقم الأمر"]||"").replace(/^#/,"");
        var rs="";
        [["التاريخ",val(o["التاريخ"])],["المورد",val(o["المورد"]).replace(/^\S\s+/,"").replace(/^[—\-]$/,"")],["المندوب",val(o["المندوب"])],["الكمية",val(o["الكمية"])]].forEach(function(p){ if(p[1]) rs+='<div class="igs-r"><span>'+p[0]+'</span><span>'+igsEsc(p[1])+'</span></div>'; });
        var tv=val(o["قيمة الأمر"]);
        if(tv) rs+='<div class="igs-r igs-tot"><span>قيمة الأمر</span><span>'+igsEsc(tv)+' <small>'+igsEsc(igsCur())+'</small></span></div>';
        h+='<div role="button" tabindex="0" class="igs-card" data-i="'+i+'"><div class="igs-h"><span class="igs-no"><span class="igs-lk" role="link" title="فتح أمر البيع">أمر بيع <b>'+igsEsc(no)+'</b><svg class="igs-lki" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span></span><span class="igs-st '+S[0]+'">'+S[1]+'</span></div><span class="igs-cu">'+igsEsc(igsCust(o["العميل"]))+'</span><div class="igs-rows">'+rs+'</div></div>';
      });
      h+='</div>';
    }
    wrap.innerHTML=h;
    [].forEach.call(wrap.querySelectorAll(".igs-card"),function(b){ b.addEventListener("click",function(){ var r=rows[+b.getAttribute("data-i")]; if(r) r.click(); }); b.addEventListener("keydown",function(e){ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); b.click(); } }); });
  }
  /* البنوك: الحركة البنكية والتحصيل والدفع البنكي، كروت زي قايمة أوامر البيع (ملف 9) */
  function igsTxCount(n){ return n===1?"حركة واحدة":(n===2?"حركتين":(n>=3&&n<=10?n+" حركات":n+" حركة")); }
  function igsTXL(c){
    var body=document.getElementById("txBody"); if(!body) return;
    var wrapT=body.closest(".tbl-wrap"); if(!wrapT) return;
    var rows=[].slice.call(body.querySelectorAll(":scope > tr")).filter(function(r){ return r.querySelector("td[data-l]")&&r.querySelector(".td-actions"); });
    var data=rows.map(function(r){
      var o={}; [].forEach.call(r.querySelectorAll("td[data-l]"),function(td){ var l=td.getAttribute("data-l"); if(l&&!(l in o)) o[l]=td.classList.contains("igmx-empty")?"":igsTxt(td); });
      var pb=igsTxt(r.querySelector(".td-actions .igra-b"));
      o.__post=/غير/.test(pb)?"no":(/مرحل|مُرحّل|مرحّل/.test(pb)?"yes":"");
      o.__acts=[].map.call(r.querySelectorAll(".td-actions .igra-p > button"),function(b){ return (b.title||igsTxt(b)); });
      return o;
    });
    var dir=String(window.__txDirCur||"");
    var sig=igsTxScope()+"|"+dir+"|"+JSON.stringify(data)+"|"+igsTxt(document.getElementById("txSelPost"));
    var wrap=c.querySelector(".igs-list");
    if(wrap&&wrap.__sig===sig) return;
    if(!wrap){ wrap=document.createElement("div"); wrap.className="igs-list"; wrapT.parentNode.insertBefore(wrap,wrapT.nextSibling); }
    wrap.__sig=sig;
    function val(v){ return v&&v!=="—"?v:""; }
    function bank(v){ return igsCust(val(v)); }
    var sp=document.getElementById("txSelPost"), spn=sp&&!sp.disabled?(+(igsTxt(sp.querySelector(".tx-n"))||0)):0;
    var h='<div class="igs-cnt"><span><b>'+igsTxCount(data.length)+'</b></span>'+(spn>0?'<span role="button" tabindex="0" class="igs-postall">ترحيل الكل ('+spn+')</span>':'<span>الأحدث أولًا</span>')+'</div>';
    if(!data.length) h+='<div class="igs-empty">مفيش حركات بالفلتر ده</div>';
    else{
      h+='<div class="igs-cards">';
      data.forEach(function(o,i){
        var inV=val(o["وارد"]), outV=val(o["صادر"]), q=val(o["القيمة"]);
        var isIn=dir==="in"||(dir==="both"&&!!inV), amt=inV||outV||q;
        var kind=dir==="out"||(dir==="both"&&!inV&&outV)?"دفع":"تحصيل";
        var party=igsCust(val(o["الطرف"])||val(o["العميل"])||val(o["المورد"]));
        var st=o.__post==="yes"?["st-ok","مرحّل"]:(o.__post==="no"?["st-pending","غير مرحّل"]:null);
        var typ=val(o["النوع"]).replace(/^[^\u0600-\u06FFA-Za-z0-9]+/,"");
        var rs="";
        [["التاريخ",igsDate(val(o["التاريخ"]))],[/^bank/.test(igsTxScope())?"البنك":(/^cash/.test(igsTxScope())?"الخزنة":"الخزنة/البنك"),bank(o["الخزنة / البنك"]||o["البنك"]||o["الخزنة"])],["النوع",typ],["رقم المرجع",val(o["رقم المرجع"])],["الاستحقاق",igsDate(val(o["تاريخ الاستحقاق"]))],["المسحوب عليه",val(o["البنك المسحوب عليه"])],["الحالة",val(o["الحالة"])],["السداد",val(o["حالة السداد"])],["ملاحظات",val(o["ملاحظات"])]].forEach(function(p){ if(p[1]) rs+='<div class="igs-r"><span>'+p[0]+'</span><span>'+igsEsc(p[1])+'</span></div>'; });
        if(amt) rs+='<div class="igs-r igs-tot '+(isIn?"igs-in":"igs-out")+'"><span>'+(isIn?"وارد":"صادر")+'</span><span>'+igsEsc(amt)+' <small>'+igsEsc(igsCur())+'</small></span></div>';
        var ab="";
        [["تعديل","تعديل","igs-a1"],["ترحيل الحركة","ترحيل",""],["إلغاء الترحيل","إلغاء الترحيل",""],["طباعة سند","سند",""],["عرض السند PDF","PDF",""],["حذف","حذف","igs-del"]].forEach(function(a){
          var k=-1; o.__acts.forEach(function(t,ix){ if(k<0&&String(t).indexOf(a[0])===0) k=ix; });
          if(k>=0) ab+='<span role="button" tabindex="0" class="igs-ab '+a[2]+'" data-a="'+k+'">'+a[1]+'</span>';
        });
        h+='<div role="button" tabindex="0" class="igs-card igs-txc" data-i="'+i+'"><div class="igs-h"><span class="igs-no"><span class="igs-lk" role="link" title="فتح الحركة">'+kind+' <b>'+igsEsc(val(o["م"]))+'</b><svg class="igs-lki" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span></span>'+(st?'<span class="igs-st '+st[0]+'">'+st[1]+'</span>':'')+'</div><div class="igs-cu">'+igsEsc(party||"—")+'</div><div class="igs-rows">'+rs+'</div>'+(ab?'<div class="igs-acts">'+ab+'</div>':'')+'</div>';
      });
      h+='</div>';
    }
    wrap.innerHTML=h;
    var pa=wrap.querySelector(".igs-postall"); if(pa) pa.addEventListener("click",function(e){ e.stopPropagation(); var b=document.getElementById("txSelPost"); if(b&&!b.disabled) b.click(); });
    [].forEach.call(wrap.querySelectorAll(".igs-card"),function(cd){
      var r=rows[+cd.getAttribute("data-i")];
      function act(ix){ var bs=r?r.querySelectorAll(".td-actions .igra-p > button"):[]; if(bs[ix]) bs[ix].click(); }
      [].forEach.call(cd.querySelectorAll(".igs-ab"),function(x){ x.addEventListener("click",function(e){ e.stopPropagation(); act(+x.getAttribute("data-a")); }); x.addEventListener("keydown",function(e){ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); e.stopPropagation(); x.click(); } }); });
      cd.addEventListener("click",function(){ var e=cd.querySelector(".igs-ab.igs-a1"); if(e) e.click(); });
      cd.addEventListener("keydown",function(e){ if(e.target===cd&&(e.key==="Enter"||e.key===" ")){ e.preventDefault(); cd.click(); } });
    });
  }
  var IGS_FIN=/^(treasuryTransfer|bankBulkPost|bankStatement|bankBoard|bankBalances|bankFees|bankCheques|bankReconciliation|bankReports|chequeRegister|outgoingChequeRegister|chequeCalendar|returnedCheques|cashForecast|expenseItems|obBank|treasuryBulkPost|safeStatement|safeDaily|cashCount|safeBalances|payByItem|safeGrouped|obSafe|customerAdjustments|settlement|partiesDashboard|collectionCalls|clientStatement|clientTB|custBalances|custRecon|partyAging|obCustomer|receipts|payments|master)$/;
  function igsFinDates(c){
    try{
      var w=document.createTreeWalker(c,4,null), n, re=/\b(\d{4})-(\d{2})-(\d{2})\b/g, L=[];
      while((n=w.nextNode())){ if(n.nodeValue && n.nodeValue.indexOf("-")>0 && /\d{4}-\d{2}-\d{2}/.test(n.nodeValue)){ var pe=n.parentNode; if(pe && !pe.closest("script,style,textarea,select,option,[contenteditable=true]")) L.push(n); } }
      L.forEach(function(x){ x.nodeValue=x.nodeValue.replace(re,function(m,y,mo,d){ return d+"/"+mo+"/"+y; }); });
    }catch(e){}
  }
  function igsRun(c){
    var k=on()?igsPage():"";
    if(c){ c.classList.toggle("igs-so",k==="so"); c.classList.toggle("igs-sol",k==="sol"); c.classList.toggle("igs-txl",k==="txl"); c.classList.toggle("igs-fin",on()&&!k&&IGS_FIN.test(pageKey()));  c.classList.toggle("igs-gl",on()&&pageKey()==="gl"); }
    document.documentElement.classList.toggle("igs-on",!!k);
    igsBar(k==="txl"?"txl:"+igsTxScope()+":"+(document.querySelectorAll('#content .tx-actions .tx-new').length):k);
    if(c&&c.classList.contains("igs-fin")){ igsFinDates(c); try{ [].forEach.call(c.querySelectorAll(".sales-inst-filter-card > .sales-inst-filter-head"),function(h){ var g=h.parentNode.querySelector(".igmx-flt"), hid=false; for(var e=g;e&&e!==h.parentNode;e=e.parentNode){ if(e.style&&e.style.display==="none"){ hid=true; break; } } var want=!!g&&!hid; if(h.classList.contains("igs-fh-hide")!==want) h.classList.toggle("igs-fh-hide",want); }); }catch(e){} }
    if(!c||!k) return;
    if(k==="txl"){ igsTXL(c); return; }
    if(k==="so") igsSO(c); else igsSOL(c);
  }
  window.__igsRun=function(){ igsRun(document.getElementById("content")); };

  function legacyHtml(){ return document.body.classList.contains("page-dashboard"); }
  function run(){
    timer=0;
    setCls();
    if(!on()) return;
    icCss();
    if(obs) obs.disconnect();
    try{
      var c=document.getElementById("content");
      if(c && legacyHtml()){
        segs(c);
        var list=c.querySelectorAll("table");
        for(var i=0;i<list.length;i++){ try{ processTable(list[i]); }catch(e){} }
        try{ filters(c); }catch(e){}
        [].forEach.call(c.querySelectorAll(".btn"),function(b){ try{ decorate(b); }catch(e){} });
        [].forEach.call(c.querySelectorAll(".chip"),function(x){ try{ chip(x); }catch(e){} });
        try{ labels(c); }catch(e){}
        [].forEach.call(c.querySelectorAll(".page-head"),function(h){ h.classList.toggle("igmx-actbar", !!h.querySelector('.btn[data-igk=save]')); });
        try{ groups(c); }catch(e){}
        try{ overflow(c); }catch(e){}
      }
      if(c){ try{ dupTitle(c); }catch(e){} }
    }finally{ watch(); }
  }
  var timer=0, obs=null;
  function schedule(){ if(timer) return; timer=setTimeout(run,120); }
  window.__igmxInfo=function(){
    var c=document.getElementById("content"); if(!c) return "";
    var k={}; [].forEach.call(c.querySelectorAll(".btn[data-igk]"),function(b){ var x=b.getAttribute("data-igk"); k[x]=(k[x]||0)+1; });
    return "kinds "+JSON.stringify(k)+" flt "+c.querySelectorAll(".igmx-flt").length+" seg "+c.querySelectorAll(".igmx-seg").length+" grid "+c.querySelectorAll(".igmx-bgrid,.igmx-brow").length+" act "+c.querySelectorAll(".page-head.igmx-actbar").length+" dup "+c.querySelectorAll(".igmx-dup").length+" rows "+c.querySelectorAll("table.igmx-cards > tbody > tr").length+" wrapped "+c.querySelectorAll(".igmx-v").length;
  };

  function watch(){
    if(!window.MutationObserver) return;
    if(!obs) obs=new MutationObserver(function(ms){
      if(!on()) return;
      for(var i=0;i<ms.length;i++){ if(ms[i].type==="childList"&&(ms[i].addedNodes.length||ms[i].removedNodes.length)){ schedule(); return; } }
    });
    var c=document.getElementById("content"); if(c) obs.observe(c,{childList:true,subtree:true});
  }
  /* الصفحة في React بتتبدّل كلها؛ نراقب الـ body علشان نلحق #content الجديد وتغيّر العنوان */
  new MutationObserver(function(){ schedule(); }).observe(document.body,{childList:true,subtree:true,characterData:true});
  try{ MQ.addEventListener?MQ.addEventListener("change",function(){ schedule(); }):MQ.addListener(function(){ schedule(); }); }catch(e){}
  schedule();
}
