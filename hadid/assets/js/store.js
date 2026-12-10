/* Layan Storefront engine — vanilla, no build step. Reads window.STORE (config.js) and data/products.json */
(function(){
  'use strict';
  var C = window.STORE || {};
  var PROD = []; var HERO = [];
  var $ = function(s,r){return (r||document).querySelector(s)};
  var $$ = function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var app = $('#app');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function egp(n){
    var v = Math.round(n);
    return v.toLocaleString('en-US') + ' ' + (C.currency || 'ج.م');
  }
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function rtBlock(p){ if(!p.rating) return ''; return '<div class="rt"><span class="stars">'+stars(p.rating)+'</span> '+p.rating.toFixed(1)+(p.evals?' · '+p.evals+' طلب':'')+'</div>'; }
  function pdpRt(p){ if(!p.rating) return ''; return '<div class="rt" style="font-size:13px"><span class="stars">'+stars(p.rating)+'</span> '+p.rating.toFixed(1)+' من 5 · '+p.evals+' تقييم على المورد'+(p.sold?' · '+esc(p.sold):'')+'</div>'; }
  function reviewsBlock(p){ if(!p.rating) return ''; return '<div class="reviews"><div style="display:flex;gap:14px;align-items:center"><div class="big">'+p.rating.toFixed(1)+'</div><div><div class="stars" style="font-size:17px">'+stars(p.rating)+'</div><div class="sub">تقييم المورد على صفحته'+(p.evals?' · '+p.evals+' طلب':'')+'</div></div></div><div class="bar"><i style="width:'+Math.round(p.rating/5*100)+'%"></i></div><p class="note" style="margin-top:12px">التقييم ده منقول من صفحة المورد زي ما هو (تقييم وعدد طلبات). إحنا مش بنكتب تقييمات من عندنا ومش بنعدّلها.</p></div>'; }
  function imgSrc(p,small){ if(p.img && /^https?:/.test(p.img)) return p.img; return 'assets/img/'+p.id+(small?'-s':'')+'.webp'; }
  function stars(r){
    var f = Math.round(r*2)/2, out='';
    for(var i=1;i<=5;i++){ out += (f>=i?'★':(f>=i-0.5?'⯪':'☆')); }
    return out;
  }
  function merchantUrl(p){
    if(p.merchant_url) return p.merchant_url;
    var a = C.affiliate || {};
    var base = (a.itemBase || 'https://www.aliexpress.com/item/') + p.id + '.html';
    if(a.tag){
      var sep = base.indexOf('?')>-1?'&':'?';
      base += sep + (a.param || 'aff_short_key') + '=' + encodeURIComponent(a.tag);
    }
    return base;
  }

  /* ---------- order lane (WhatsApp + phone) ---------- */
  function phoneE164(){ return C.phone || '201159476566'; }
  function phoneShow(){ return C.phoneDisplay || '+20 115 947 6566'; }
  function curProduct(){
    var h = location.hash.replace(/^#/,''); var m = h.match(/^\/p\/([^?]+)/);
    if(!m) return null;
    var id = decodeURIComponent(m[1]);
    return PROD.filter(function(x){return x.id===id})[0] || null;
  }
  function orderRef(p){
    return 'SOQ-' + String(C.slug||'EG').toUpperCase() + '-' + String(p.id).slice(-6);
  }
  function orderText(p){
    var sz = ($('#sizes .chip[aria-pressed="true"]')||{}).textContent || '';
    var cl = ($('#colors .chip[aria-pressed="true"]')||{}).textContent || '';
    return ['طلب جديد من متجر ' + C.name,
      'كود الطلب: ' + orderRef(p),
      'المنتج: ' + p.name,
      'كود المنتج: ' + p.id,
      'السعر: ' + egp(p.price_egp),
      'المقاس: ' + (sz || '-'),
      'اللون: ' + (cl || '-'),
      'الاسم: ',
      'المحافظة: ',
      'العنوان بالتفصيل: '].join('\n');
  }
  function waOrderUrl(p){
    return 'https://wa.me/' + phoneE164() + '?text=' + encodeURIComponent(orderText(p));
  }
  function syncBuy(){
    var p = curProduct(); var a = $('#buy');
    if(p && a) a.setAttribute('href', waOrderUrl(p));
  }
  function inCat(p){ return !C.categories || C.categories.length===0 || C.categories.indexOf(p.cat)>-1; }

  /* ---------- 3D motion ---------- */
  var io = null;
  function observeCards(root){
    if(reduce){ $$('.card',root).forEach(function(c){c.classList.add('in')}); return; }
    if(!io){
      io = new IntersectionObserver(function(es){
        es.forEach(function(e){
          if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); }
        });
      },{rootMargin:'-6% 0px -8% 0px',threshold:0.08});
    }
    $$('.card:not(.in)',root).forEach(function(c,i){
      c.style.transitionDelay = (Math.min(i,6)*45)+'ms';
      io.observe(c);
    });
  }
  var ticking=false;
  function onScroll(){
    if(ticking) return; ticking=true;
    requestAnimationFrame(function(){
      ticking=false;
      var y = window.scrollY || window.pageYOffset;
      var hero = $('.hero');
      if(hero && !reduce){
        var hc = $$('.hero-card');
        hc.forEach(function(c,i){
          var d = (i+1);
          c.style.transform = 'translate3d(0,'+(y*0.10*d)+'px,'+(i*-40)+'px) rotateY('+(18 - y*0.03*d)+'deg) rotateX('+(-6+y*0.01)+'deg)';
        });
        var bg = $('.hero-bg'); if(bg) bg.style.transform='translateZ(-400px) translateY('+(y*0.18)+'px) scale(1.2)';
      }
      var sc = $('.showcase');
      if(sc && !reduce){
        var r = sc.getBoundingClientRect();
        var total = sc.offsetHeight - window.innerHeight;
        var p = Math.min(1, Math.max(0, (-r.top)/(total||1)));
        $$('.showcase .sh').forEach(function(el,i){
          var dir = i - 1;
          var rot = dir*38 + p*dir*46;
          var z = -Math.abs(dir)*90 + p*Math.abs(dir)*120;
          var tx = dir*(p*130);
          var ty = -p*40 + Math.abs(dir)*10;
          el.style.transform='translate3d('+tx+'px,'+ty+'px,'+z+'px) rotateY('+rot+'deg) rotateZ('+(dir*p*4)+'deg)';
          el.style.opacity = 1 - Math.abs(dir)*0.18*(1-p*0.4);
        });
      }
    });
  }
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',onScroll);

  /* ---------- views ---------- */
  function header(){
    return '<header class="hdr"><div class="wrap">'+
      '<a class="brand" href="#/"><span class="dot"></span>'+esc(C.name)+'</a>'+
      '<nav class="nav">'+
        (C.nav||[]).map(function(n){return '<a href="'+n.href+'">'+esc(n.label)+'</a>'}).join('')+
        '<a class="cta" href="#/c/all">اتسوق دلوقتي</a>'+
      '</nav></div></header>';
  }
  function footer(){
    return '<footer><div class="wrap"><div class="cols">'+
      '<div><div class="brand" style="margin-bottom:10px"><span class="dot"></span>'+esc(C.name)+'</div>'+
      '<p style="max-width:38ch;line-height:1.8">'+esc(C.blurb)+'</p></div>'+
      '<div><b style="color:var(--fg)">المتجر</b><a href="#/c/all">كل المنتجات</a><a href="#/terms">الشروط والاسترجاع</a><a href="#/terms#how">إزاي بيتم الطلب</a></div>'+
      '<div><b style="color:var(--fg)">تواصل</b><a href="#/terms#contact">الدعم</a><a href="#/terms#privacy">الخصوصية</a>'+
        (C.channels||[]).map(function(c){return '<a href="'+esc(c.href)+'" target="_blank" rel="noopener">'+esc(c.label)+'</a>'}).join('')+'</div>'+
      '</div><div class="legal">'+esc(C.legal)+'</div></div></footer>';
  }
  var CARDN = 0;
  function card(p){
    CARDN++;
    var eager = CARDN <= 6;
    var off = p.was_egp && p.was_egp > p.price_egp ? '<s>'+egp(p.was_egp)+'</s>' : '';
    var badge = p.discount>=30 ? '<span class="badge">-'+p.discount+'%</span>' : '';
    return '<a class="card" href="#/p/'+p.id+'">'+badge+
      '<div class="ph"><img src="'+imgSrc(p,1)+'" alt="'+esc(p.name)+'" loading="'+((CARDN<=6)?'eager':'lazy')+'" decoding="async" width="450" height="600" onerror="this.parentNode.classList.add(\'noimg\')"></div>'+
      '<div class="meta"><h3 class="nm">'+esc(p.name)+'</h3>'+
      '<div class="pr"><b>'+egp(p.price_egp)+'</b>'+off+'</div>'+
      rtBlock(p)+'</div></a>';
  }
  function rail(items){ return '<div class="rail-wrap"><div class="rail">'+items.map(card).join('')+'</div></div>' }

  function viewHome(){ CARDN=0;
    var items = PROD.filter(inCat);
    var featured = HERO.length
      ? HERO.map(function(id){return items.filter(function(p){return p.id===id})[0]}).filter(Boolean)
      : items.slice(0,3);
    var deck = items.slice(4,7);
    var top = items.slice(0,12);
    var subs = {};
    items.forEach(function(p){ if(p.sub) subs[p.sub]=(subs[p.sub]||0)+1 });
    var subChips = Object.keys(subs).slice(0,6).map(function(s){
      return '<a class="chip" href="#/c/all?s='+encodeURIComponent(s)+'">'+esc(s)+' · '+subs[s]+'</a>';
    }).join('');
    return '<div class="hero"><div class="hero-bg"></div><div class="hero-inner wrap">'+
      '<h1>'+C.heroTitle+'</h1><p>'+esc(C.heroSub)+'</p>'+
      '<div class="btns"><a class="btn primary" href="#/c/all">اتفرج على الكولكشن</a>'+
      '<a class="btn" href="#/terms#how">إزاي بيتم الطلب؟</a></div>'+
      '<div class="hero-cards">'+featured.map(function(p){
        return '<div class="hero-card"><img src="'+imgSrc(p,1)+'" alt="'+esc(p.name)+'" loading="eager" decoding="async"></div>'}).join('')+
      '</div></div></div>'+
      '<section><div class="wrap"><div class="sec-h"><div><h2>الأكثر طلبًا</h2><p>'+items.length+' قطعة متاحة دلوقتي · أسعار بالجنيه المصري</p></div><a href="#/c/all">كل حاجة ←</a></div>'+
      rail(top.slice(0,8))+'</div></section>'+
      '<section class="showcase"><div class="pin"><div class="deck">'+deck.map(function(p){
        return '<div class="sh"><img src="'+imgSrc(p,0)+'" alt="'+esc(p.name)+'" loading="lazy" decoding="async"></div>'}).join('')+
      '</div><div class="cap">حرّك لتحت وشوف القطع بتلف قدامك</div></div></section>'+
      '<section><div class="wrap"><div class="sec-h"><div><h2>اتفرج بالقسم</h2><p>اختار اللي يناسبك</p></div></div><div class="chips">'+subChips+'</div></div></section>'+
      '<section style="padding-top:0"><div class="wrap"><div class="sec-h"><div><h2>وصل حديثًا</h2><p>قطع مختارة بذوق</p></div></div>'+
      '<div class="grid">'+items.slice(6,18).map(card).join('')+'</div></div></section>';
  }

  function viewCatalog(params){ CARDN=0;
    var items = PROD.filter(inCat);
    var sub = params.get('s');
    if(sub) items = items.filter(function(p){return p.sub===sub});
    var sort = params.get('sort')||'pop';
    if(sort==='low') items.sort(function(a,b){return a.price_egp-b.price_egp});
    else if(sort==='high') items.sort(function(a,b){return b.price_egp-a.price_egp});
    else items.sort(function(a,b){return b.evals-a.evals});
    var subs = {}; PROD.filter(inCat).forEach(function(p){ if(p.sub) subs[p.sub]=1 });
    var chips = '<a class="chip" href="#/c/all" '+(sub?'':'aria-pressed="true"')+'>الكل</a>'+
      Object.keys(subs).map(function(s){return '<a class="chip" href="#/c/all?s='+encodeURIComponent(s)+'" '+(sub===s?'aria-pressed="true"':'')+'>'+esc(s)+'</a>'}).join('');
    var sorts = [['pop','الأكثر طلبًا'],['low','الأرخص'],['high','الأغلى']].map(function(s){
      return '<a class="chip" href="#/c/all?s='+encodeURIComponent(sub||'')+'&sort='+s[0]+'" '+(sort===s[0]?'aria-pressed="true"':'')+'>'+s[1]+'</a>'}).join('');
    return '<section style="padding-top:34px"><div class="wrap">'+
      '<div class="sec-h"><div><h2>'+(sub?esc(sub):'كل المنتجات')+'</h2><p>'+items.length+' قطعة</p></div></div>'+
      '<div class="chips" style="margin-bottom:14px">'+chips+'</div>'+
      '<div class="chips" style="margin-bottom:26px">'+sorts+'</div>'+
      '<div class="grid">'+items.map(card).join('')+'</div></div></section>';
  }

  function buyBlock(p){
    var aff = merchantUrl(p);
    return '<div class="orderbox" style="display:flex;flex-direction:column;gap:10px;margin-top:6px">'+
      '<a class="btn primary buy" id="buy" href="'+esc(waOrderUrl(p))+'" target="_blank" rel="noopener">اطلب دلوقتي على واتساب</a>'+
      '<a class="btn" href="tel:+'+esc(phoneE164())+'" style="text-align:center">اتصل بينا: <span dir="ltr" style="unicode-bidi:isolate;display:inline-block">'+esc(phoneShow())+'</span></a>'+
      '<p class="note">دوس على زرار الواتساب وهتلاقي رسالة جاهزة فيها اسم المنتج وسعره وكوده — كمّل المقاس واللون واسمك وعنوانك وابعت. بنرد عليك، نأكد التوفر والسعر والشحن قبل التنفيذ، وبنبعتلك رقم التتبع. تقدر تكلّمنا في أي وقت على <span dir="ltr" style="unicode-bidi:isolate;display:inline-block">'+esc(phoneShow())+'</span>.</p>'+
      '<p class="note">تحب تشتري بنفسك من المورد؟ <a href="'+esc(aff)+'" target="_blank" rel="noopener nofollow sponsored">افتح صفحة المنتج عند المورد</a>.</p>'+
      '</div>';
  }
  function viewProduct(id){
    var p = PROD.filter(function(x){return x.id===id})[0];
    if(!p) return '<section><div class="wrap"><h2>المنتج مش موجود</h2><p><a href="#/">ارجع للرئيسية</a></p></div></section>';
    var sizes = (p.sizes||[]).map(function(s){return '<button class="chip" type="button" data-size="'+esc(s)+'">'+esc(s)+'</button>'}).join('');
    var colors = (p.colors||[]).map(function(c){return '<button class="chip" type="button" data-color="'+esc(c)+'">'+esc(c)+'</button>'}).join('');
    var rel = PROD.filter(function(x){return x.cat===p.cat && x.id!==p.id}).slice(0,6);
    return '<section style="padding-top:24px"><div class="wrap"><div class="pdp">'+
      '<div><div class="shot" id="shot"><img src="'+imgSrc(p,0)+'" alt="'+esc(p.name)+'" width="900" height="1200"></div>'+
      '<p class="note" style="margin-top:10px">دوس على الصورة تكبّرها · صور المنتج من المورد</p></div>'+
      '<div>'+pdpRt(p)+
      '<h1>'+esc(p.name)+'</h1>'+
      '<div class="price">'+egp(p.price_egp)+(p.was_egp&&p.was_egp>p.price_egp?'<span class="was">'+egp(p.was_egp)+'</span>':'')+'</div>'+
      '<p class="note" style="margin-top:8px">السعر بالجنيه المصري. الشحن بيتحدد حسب المحافظة، وبنأكد السعر النهائي والشحن معاك قبل تنفيذ الطلب.</p>'+
      (sizes?'<div class="opts"><p class="opt-l">المقاس <span style="opacity:.7">'+((p.mode==='wa')?'(اكتبه في رسالة الواتساب)':'(تختاره على صفحة المورد)')+'</span></p><div class="chips" id="sizes">'+sizes+'</div></div>':'')+
      (colors?'<div class="opts"><p class="opt-l">اللون <span style="opacity:.7">'+((p.mode==='wa')?'(اكتبه في رسالة الواتساب)':'(تختاره على صفحة المورد)')+'</span></p><div class="chips" id="colors">'+colors+'</div></div>':'')+
      buyBlock(p)+
      '<div class="trust">'+
        '<div><b>الطلب</b>بتأكد الطلب معانا على واتساب أو بالتليفون قبل أي خطوة</div>'+
        '<div><b>الشحن</b>بيتشحن من مستودع المورد، ومدة الوصول بتتأكد معاك قبل التنفيذ</div>'+
        '<div><b>الدفع</b>طريقة الدفع بتتفق عليها معانا على واتساب — مفيش أي بيانات دفع على الموقع</div>'+
        '<div><b>الاسترجاع</b>حسب سياسة المورد (عادة 15 يوم)</div>'+
      '</div>'+
      reviewsBlock(p)+
      '<details style="margin-top:18px;border:1px solid var(--line);border-radius:14px;padding:14px"><summary style="cursor:pointer;font-weight:700">تفاصيل المنتج</summary><p class="note" style="margin-top:10px">'+esc(p.desc||'')+'</p><p class="note" style="margin-top:8px">الاسم عند المورد: '+esc(p.name_src)+'</p></details>'+
      '</div></div>'+
      '<div style="margin-top:52px"><div class="sec-h"><h2 style="font-size:24px">ممكن يعجبك كمان</h2></div><div class="grid">'+rel.map(card).join('')+'</div></div>'+
      '</div></section>';
  }

  function viewTerms(){
    var lead = 'إحنا بنختار منتجات من موردين عالميين ونعرضها بأسعار بالجنيه المصري. تقدر تطلب مننا على واتساب ونتولّى إحنا الطلب، أو تشتري بنفسك من صفحة المورد.';
    var how = '<p>دوس "اطلب دلوقتي على واتساب" — بتفتح محادثة واتساب معانا ورسالة جاهزة فيها اسم المنتج وسعره وكوده. كمّل المقاس واللون واسمك وعنوانك وابعت. بنرد عليك، نأكد التوفر والسعر النهائي والشحن حسب المحافظة، وبعد كده ننفّذ الطلب ونبعتلك رقم التتبع. تقدر تكلّمنا بالتليفون على <span dir="ltr" style="unicode-bidi:isolate;display:inline-block">'+esc(phoneShow())+'</span>.</p>';
    var pay = '<p>طريقة الدفع بتتفق عليها معانا على واتساب قبل تنفيذ الطلب. مفيش أي دفع بيتم على الموقع نفسه، ومش بنطلب منك أي بيانات كارت على الموقع.</p>';
    var price = '<p>السعر اللي على الموقع هو سعرنا النهائي بالجنيه المصري، وممكن يختلف عن سعر المورد لأننا بنضيف مقابل خدمة الشراء والتأكيد والمتابعة. لو السعر اتغير عند المورد قبل تنفيذ الطلب بنبلّغك قبل ما نكمل.</p>';
    var sizes = '<p>الصور والمواصفات من صفحة المورد. لو مش متأكد من المقاس، اكتب مقاسك في رسالة الواتساب وإحنا نساعدك تختار.</p>';
    var priv = '<p>مش بنجمع بيانات دفع على الموقع. بيانات الطلب (الاسم والعنوان والتليفون والمقاس) بتوصلنا على واتساب وبنستخدمها لتنفيذ الطلب بس. بنستخدم إحصائيات زيارات مجهولة لتحسين المتجر.</p>';
    var aff = '<h2>الشراء المباشر من المورد</h2><p>لو اخترت تشتري من صفحة المورد بنفسك، الطلب والدفع بيتمّوا هناك على مسؤوليتك، وإحنا بناخد عمولة إحالة على الشراء. الاسترجاع والاستبدال في الحالتين حسب سياسة المورد.</p>';
    return '<section><div class="wrap"><div class="doc">'+
      '<h1>الشروط وسياسة الطلب</h1>'+
      '<p>'+lead+'</p>'+
      '<h2 id="how">إزاي بيتم الطلب</h2>'+how+pay+
      '<h2>السعر</h2>'+price+
      '<h2>الاسترجاع والاستبدال</h2>'+
      '<p>الاسترجاع والاستبدال بيتمّوا حسب سياسة المورد ومدة الحماية اللي بيوفّرها. لو حصلت مشكلة في الطلب، كلّمنا وإحنا بنساعدك تفتح الشكوى عند المورد.</p>'+
      '<h2>المقاسات والصور</h2>'+sizes+aff+
      '<h2 id="privacy">الخصوصية</h2>'+priv+
      '<h2 id="contact">تواصل</h2><p>واتساب أو تليفون: <a dir="ltr" style="unicode-bidi:isolate;display:inline-block" href="tel:+'+esc(phoneE164())+'">'+esc(phoneShow())+'</a> — <a href="https://wa.me/'+esc(phoneE164())+'" target="_blank" rel="noopener">افتح واتساب</a></p>'+
      '</div></div></section>';
  }
  function route(){
    var h = location.hash.replace(/^#/,'') || '/';
    var qs = ''; var qi = h.indexOf('?'); if(qi>-1){ qs = h.slice(qi+1); h = h.slice(0,qi); }
    var params = new URLSearchParams(qs);
    var m;
    if((m = h.match(/^\/p\/(.+)$/))) app.innerHTML = header()+viewProduct(m[1])+footer();
    else if(h.indexOf('/c/')===0) app.innerHTML = header()+viewCatalog(params)+footer();
    else if(h.indexOf('/terms')===0) app.innerHTML = header()+viewTerms()+footer();
    else app.innerHTML = header()+viewHome()+footer();
    var pv = curProduct();
    if(pv){
      document.title = pv.name + ' | ' + C.name;
      var md = $('meta[name="description"]');
      if(!md){ md = document.createElement('meta'); md.setAttribute('name','description'); document.head.appendChild(md); }
      md.setAttribute('content', pv.name + ' — ' + egp(pv.price_egp) + ' من متجر ' + C.name + '. الطلب على واتساب أو بالتليفون، وبنأكد السعر والشحن قبل التنفيذ.');
    } else {
      document.title = C.name + ' — ' + C.tagline;
      var md0 = $('meta[name="description"]');
      if(md0) md0.setAttribute('content', C.name + ' — ' + C.tagline + '. ' + (C.blurb||''));
    }
    window.scrollTo(0,0);
    observeCards(app);
    var shot = $('#shot');
    if(shot) shot.addEventListener('click',function(){ shot.classList.toggle('zoom') });
    $$('#sizes .chip,#colors .chip').forEach(function(b){
      b.addEventListener('click',function(){
        var grp = b.parentNode;
        $$('.chip',grp).forEach(function(x){x.setAttribute('aria-pressed','false')});
        b.setAttribute('aria-pressed','true');
        syncBuy();
      });
    });
    syncBuy();
    onScroll();
  }
  window.addEventListener('hashchange',route);

  fetch('data/products.json').then(function(r){return r.json()}).then(function(d){
    PROD = d.products; HERO = (d.hero||[]);
    document.title = C.name + ' — ' + C.tagline;
    route();
  }).catch(function(e){
    app.innerHTML = '<div class="wrap" style="padding:60px 0"><h2>حصلت مشكلة في تحميل المنتجات</h2></div>';
    console.error(e);
  });
})();
