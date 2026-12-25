/* AIDET core — Arabic AI-text / human detector + errors + keywords.
   Pure JS, no network, no dependencies. Runs in browser and node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AIDET = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------------- language data ---------------- */
  var STOP = ('في من على إلى الى عن أن ان إن كان كانت هذا هذه ذلك تلك التي الذي الذين ما لا لم لن قد كل بعض بين بعد قبل عند حتى أو او ثم بل لكن غير حيث كما وهو وهي هو هي هم أنا انا نحن أنت انت أي اي كيف متى أين اين لماذا هل مع ضد دون بدون خلال حول لدى منها منه فيها فيه عليها عليه إليها اليه به بها له لها وقد وكان وكانت ولا وما فإن فان إذا اذا لكنه لكنها مثل أجل اجل ضمن نحو بلا إلا الا عندما بينما لأن لان لكي وإن وان لقد ذو ذات ذوي نفس كذلك أيضا أيضًا ايضا جدا جدًا فقط هناك هنا الآن الان اليوم أمس غدا أنه انه أنها انها إنه اول أول شيء شيئا شيئاً اننا أننا نكون يكون تكون يكن ولم سوف سيتم تم يتم بهذا بهذه لذلك لذا إما اما حيثما بماذا علي الي لكل العديد يمكن بشكل سبيل المثال أنواع عدد نوع حال حين جميع كافة عبر سواء لهذه هؤلاء والتى أهم أكثر أقل تماماً فعلاً ربما لعل إذ بالتالي ومن وفي وعلى وإلى ثاني ثالث رابع اولاً اولا ثانيا ثالثا أما بالإضافة علاوة بخصوص بشأن تجاه مقابل سوى عدا خلا حاشا لولا ليت كلما أنى متى').split(/\s+/);

  var STOP_SET = Object.create(null);
  for (var si = 0; si < STOP.length; si++) STOP_SET[normWord(STOP[si])] = 1;

  /* phrases that show up far more in machine-written Arabic than in human writing.
     weight 3 = very strong tell, 2 = strong, 1 = weak/formal-only */
  var MARKERS = [
    ['من الجدير بالذكر', 3], ['الجدير بالذكر', 2], ['تجدر الإشارة', 3], ['يشار إلى أن', 2],
    ['يُشار إلى أن', 3], ['علاوة على ذلك', 3], ['بالإضافة إلى ذلك', 1], ['في الختام', 3],
    ['في النهاية', 1], ['من ناحية أخرى', 2], ['بناءً على ذلك', 2], ['بناء على ذلك', 2],
    ['لا شك أن', 2], ['لا شك في أن', 2], ['مما لا شك فيه', 3], ['لا يخفى على أحد', 3],
    ['من نافل القول', 3], ['في هذا السياق', 2], ['من هذا المنطلق', 3], ['خلاصة القول', 3],
    ['باختصار', 2], ['على سبيل المثال لا الحصر', 3], ['وبناءً على ما سبق', 3],
    ['من المهم أن نلاحظ', 3], ['يستحق الذكر', 2], ['في عالمنا المتسارع', 3],
    ['في عالم', 1], ['يلعب دوراً حيوياً', 3], ['يلعب دورا حيويا', 3], ['دوراً محورياً', 3],
    ['دورا محوريا', 3], ['نقلة نوعية', 2], ['أصبح من الضروري', 2], ['لا غنى عنه', 2],
    ['بشكل كبير', 1], ['بشكل ملحوظ', 1], ['بشكل عام', 1], ['من هنا تأتي أهمية', 3],
    ['تتجلى أهمية', 3], ['تبرز أهمية', 3], ['يسلط الضوء على', 2], ['يأتي في مقدمة', 2],
    ['في ظل التطورات', 2], ['الثورة الرقمية', 1], ['وفي الختام', 3], ['ختاماً', 2],
    ['ختاما', 2], ['وعليه فإن', 2], ['ومن هنا', 1], ['لذا فإن', 1], ['ومع ذلك فإن', 1],
    ['إضافة إلى ذلك', 2], ['اضافة الى ذلك', 2], ['بالنظر إلى', 1], ['من الجدير ذكره', 3],
    ['تجدر الاشارة', 3], ['وفي هذا السياق', 2], ['هذا وتعد', 2], ['ومن ثم', 1],
    ['ولعل من أبرز', 2], ['يجدر بالذكر', 3], ['في إطار', 1], ['على صعيد', 1],
    ['هذا وقد', 2], ['والجدير بالذكر', 3], ['ويمكن القول', 2], ['يمكن القول', 2],
    ['في المحصلة', 2], ['وفي المحصلة', 2], ['من جانب آخر', 1], ['في المقابل', 1]
  ];

  /* common Arabic spelling slips: [wrong, right] */
  var SLIPS = [
    ['إسم', 'اسم'], ['انشاء الله', 'إن شاء الله'], ['إنشاء الله', 'إن شاء الله'],
    ['لاكن', 'لكن'], ['هاذا', 'هذا'], ['هاذه', 'هذه'], ['هذة', 'هذه'], ['اللذي', 'الذي'],
    ['اللذين', 'الذين'], ['مسؤل', 'مسؤول'], ['مسئول', 'مسؤول'], ['شئ', 'شيء'],
    ['بطئ', 'بطيء'], ['إستخدام', 'استخدام'], ['إستراتيجية', 'استراتيجية'], ['إجتماع', 'اجتماع'],
    ['إنتظار', 'انتظار'], ['إحتراف', 'احتراف'], ['إبتكار', 'ابتكار'], ['إنتاج', 'إنتاج'],
    ['إنترنت', 'إنترنت'], ['بأذن الله', 'بإذن الله'], ['أنشاء', 'إنشاء'], ['إختبار', 'اختبار'],
    ['إستمرار', 'استمرار'], ['إعتماد', 'اعتماد'], ['إستفادة', 'استفادة'], ['إحساس', 'إحساس'],
    ['الذى', 'الذي'], ['التى', 'التي'], ['اللذى', 'الذي'], ['مشكلات', 'مشكلات'],
    ['إنتباه', 'انتباه'], ['إستعداد', 'استعداد'], ['إضافة الي', 'إضافة إلى'],
    ['علي', 'على'], ['الي', 'إلى'], ['اذا', 'إذا'], ['الان', 'الآن'], ['هؤلا', 'هؤلاء']
  ];

  /* ---------------- helpers ---------------- */
  var AR = /[\u0621-\u064A\u0671-\u06D3]/;

  function normWord(w) {
    w = w.replace(/[\u064B-\u0652\u0640]/g, '');
    w = w.replace(/[أإآٱ]/g, 'ا');
    w = w.replace(/ى$/, 'ي');
    return w;
  }

  function tokens(text) {
    var m = text.match(/[\u0621-\u064A\u0671-\u06D3]+|[A-Za-z][A-Za-z0-9_+#.\-]*|\d+(?:[.,]\d+)*/g);
    return m || [];
  }

  function arabicWords(text) {
    var t = tokens(text), out = [];
    for (var i = 0; i < t.length; i++) if (AR.test(t[i])) out.push(t[i]);
    return out;
  }

  function splitSentences(text) {
    var src = text.replace(/\r/g, '');
    var parts = src.split(/\n+/), out = [];
    for (var p = 0; p < parts.length; p++) {
      var chunk = parts[p], buf = '';
      for (var c = 0; c < chunk.length; c++) {
        var ch = chunk[c];
        buf += ch;
        if (ch === '.' || ch === '!' || ch === '?' || ch === '\u061F') {
          var nx = chunk[c + 1];
          if (nx === undefined || /\s/.test(nx)) { out.push(buf.trim()); buf = ''; }
        }
      }
      if (buf.trim()) out.push(buf.trim());
    }
    var kept = [];
    for (var i = 0; i < out.length; i++) if (out[i] && arabicWords(out[i]).length >= 3) kept.push(out[i]);
    return kept;
  }

  function splitParagraphs(text) {
    var parts = text.replace(/\r/g, '').split(/\n+/);
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var s = parts[i].trim();
      if (arabicWords(s).length >= 8) out.push(s);
    }
    return out;
  }

  function mean(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return a.length ? s / a.length : 0; }
  function sd(a) {
    if (a.length < 2) return 0;
    var m = mean(a), s = 0;
    for (var i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m);
    return Math.sqrt(s / (a.length - 1));
  }
  function cv(a) { var m = mean(a); return m ? sd(a) / m : 0; }
  function ramp(x, a, b) { if (a === b) return x >= b ? 1 : 0; return Math.max(0, Math.min(1, (x - a) / (b - a))); }
  function clamp01(x) { return Math.max(0, Math.min(1, x)); }

  /* ---------------- language model (perplexity / burstiness) ---------------- */
  var LM = null;
  function setLM(obj) {
    var words = obj.words.split(' '), counts = obj.counts, map = Object.create(null);
    for (var i = 0; i < words.length; i++) map[words[i]] = counts[i];
    LM = { n: obj.n, v: words.length, map: map, total: obj.n };
  }

  function surprisals(ws) {
    var out = [];
    for (var i = 0; i < ws.length; i++) {
      var w = normWord(ws[i]);
      var c = LM ? (LM.map[w] || 0) : 0;
      var p;
      if (LM) p = (c + 0.5) / (LM.n + 0.5 * LM.v);
      else p = 1 / 1000;
      out.push(-Math.log(p) / Math.LN2);
    }
    return out;
  }

  /* ---------------- lexical diversity (length-normalised) ---------------- */
  function mattr(normWords, win) {
    win = win || 50;
    if (normWords.length <= win) {
      var u = Object.create(null), c = 0;
      for (var i = 0; i < normWords.length; i++) if (!u[normWords[i]]) { u[normWords[i]] = 1; c++; }
      return normWords.length ? c / normWords.length : 0;
    }
    var step = Math.max(1, Math.floor(win / 2)), acc = 0, k = 0;
    for (var s = 0; s + win <= normWords.length; s += step) {
      var seen = Object.create(null), uniq = 0;
      for (var j = s; j < s + win; j++) if (!seen[normWords[j]]) { seen[normWords[j]] = 1; uniq++; }
      acc += uniq / win; k++;
    }
    return k ? acc / k : 0;
  }

  /* ---------------- signals ---------------- */
  function buildSignals(text) {
    var raw = arabicWords(text);
    var norm = raw.map(normWord);
    var nWords = raw.length;
    var sents = splitSentences(text);
    var paras = splitParagraphs(text);
    var sig = [];

    var sLens = sents.map(function (s) { return arabicWords(s).length; });
    var pLens = paras.map(function (p) { return arabicWords(p).length; });

    /* 1. paragraph-length uniformity */
    var pCV = cv(pLens);
    sig.push({
      id: 'paracv', label: 'انتظام طول الفقرات', value: pCV, fmt: f2,
      ai: 1 - ramp(pCV, 0.30, 0.75), weight: 15,
      note: 'الفقرات المولّدة تتقارب في الطول؛ الفقرات البشرية تتفاوت أكثر.'
    });

    /* 2. average sentence length */
    var mSL = mean(sLens);
    sig.push({
      id: 'slm', label: 'متوسط طول الجملة', value: mSL, fmt: f1,
      ai: 1 - ramp(mSL, 14, 24), weight: 20,
      note: 'الجمل القصيرة المتقاربة سمة شائعة للنص المولّد.'
    });

    /* 3. sentence-length burstiness */
    var sCV = cv(sLens);
    sig.push({
      id: 'slcv', label: 'تفاوت أطوال الجمل (burstiness)', value: sCV, fmt: f3,
      ai: 1 - ramp(sCV, 0.48, 0.78), weight: 9,
      note: 'الكاتب البشري يخلط جملاً قصيرة وطويلة؛ الموديل يميل للانتظام.'
    });

    /* 4. perplexity under the bundled open Arabic model */
    var sur = surprisals(raw);
    var mBits = mean(sur);
    sig.push({
      id: 'ppl', label: 'متوسط تعجّب الكلمات (perplexity)', value: mBits, fmt: f2,
      ai: ramp(mBits, 13.4, 15.2), weight: 14,
      note: '٢^القيمة = perplexity. كلمات غير متوقعة لموديل عربي مفتوح (ويكيبيديا).'
    });

    /* 5. burstiness of surprisal */
    var sSur = cv(sur);
    sig.push({
      id: 'surcv', label: 'تفاوت التعجّب (burstiness)', value: sSur, fmt: f3,
      ai: 1 - ramp(sSur, 0.16, 0.30), weight: 4,
      note: 'النص البشري فيه قفزات مفاجئة في الغرابة؛ المولّد أكثر سلاسة.'
    });

    /* 6. repeated 4-grams */
    var grams = Object.create(null), gTotal = 0, gRep = 0;
    for (var i = 0; i + 4 <= norm.length; i++) {
      var k4 = norm.slice(i, i + 4).join(' ');
      gTotal++;
      grams[k4] = (grams[k4] || 0) + 1;
      if (grams[k4] === 2) gRep++;
    }
    var rep4 = gTotal ? gRep / gTotal : 0;
    sig.push({
      id: 'rep4', label: 'تكرار مقاطع من ٤ كلمات', value: rep4, fmt: f3,
      ai: ramp(rep4, 0.002, 0.014), weight: 2,
      note: 'المولّد يعيد صيغاً جاهزة أكثر من الكاتب البشري.'
    });

    /* 7. repeated sentence openings */
    var starts = Object.create(null), repStart = 0;
    for (var s2 = 0; s2 < sents.length; s2++) {
      var w0 = normWord(arabicWords(sents[s2])[0] || '');
      if (!w0) continue;
      starts[w0] = (starts[w0] || 0) + 1;
      if (starts[w0] > 1) repStart++;
    }
    var startRep = sents.length ? repStart / sents.length : 0;
    sig.push({
      id: 'startrep', label: 'تكرار بدايات الجمل', value: startRep, fmt: f3,
      ai: ramp(startRep, 0.12, 0.45), weight: 2,
      note: 'افتتاحيات متكررة مثل «كما أن…» أو «يعد…».'
    });

    /* 8. AI marker phrases */
    var lowText = text.replace(/\s+/g, ' ');
    var markerHits = 0, markerWeighted = 0, found = [];
    for (var mi = 0; mi < MARKERS.length; mi++) {
      var ph = MARKERS[mi][0], wt = MARKERS[mi][1];
      var idx = 0, c2 = 0;
      while ((idx = lowText.indexOf(ph, idx)) !== -1) { c2++; idx += ph.length; }
      if (c2 && wt >= 3) { markerHits += c2; markerWeighted += c2 * wt; found.push(ph + ' ×' + c2); }
    }
    var markerDensity = nWords ? markerWeighted * 1000 / nWords : 0;
    sig.push({
      id: 'markers', label: 'عبارات جاهزة شائعة في النص المولّد', value: markerDensity, fmt: f2,
      ai: ramp(markerDensity, 0.15, 1.6), weight: 5,
      note: 'عبارات مثل «من الجدير بالذكر» و«في الختام» (وزن مرجّح لكل ١٠٠٠ كلمة).'
    });

    /* 9. lexical diversity (MATTR-50) */
    var mt = mattr(norm, 50);
    sig.push({
      id: 'mattr', label: 'تنوّع المفردات (MATTR-50)', value: mt, fmt: f3,
      ai: 1 - ramp(mt, 0.62, 0.80), weight: 0,
      note: 'تنوّع أقل = تكرار أكبر للمفردات نفسها.'
    });

    /* 10. specificity: numbers, latin, quotes, refs per 1000 words */
    var nums = (text.match(/\d+(?:[.,]\d+)*/g) || []).length;
    var lat = (text.match(/[A-Za-z][A-Za-z0-9_+#.\-]*/g) || []).length;
    var quotes = (text.match(/[«»""]/g) || []).length / 2;
    var spec = nWords ? (nums + lat + quotes) * 1000 / nWords : 0;
    sig.push({
      id: 'spec', label: 'تحديد: أرقام وأسماء لاتينية واقتباسات', value: spec, fmt: f2,
      ai: 1 - ramp(spec, 5, 40), weight: 2,
      note: 'النص البشري يذكر أرقاماً وأسماء وتفاصيل محددة أكثر.'
    });

    /* 11. list / heading density */
    var lines = text.split(/\n+/), listLines = 0, headingish = 0;
    for (var li = 0; li < lines.length; li++) {
      var ln = lines[li].trim();
      if (/^([-•*–]|\d+[.)]|[٠-٩]+[.)])\s+/.test(ln)) listLines++;
      else if (ln.length > 3 && ln.length < 60 && !/[.؟!]$/.test(ln) && arabicWords(ln).length >= 2) headingish++;
    }
    var listDens = lines.length ? (listLines + headingish * 0.5) / lines.length : 0;
    sig.push({
      id: 'lists', label: 'كثافة القوائم والعناوين', value: listDens, fmt: f3,
      ai: ramp(listDens, 0.04, 0.40), weight: 2,
      note: 'القوائم والعناوين المتتابعة سمة شائعة للنص المولّد.'
    });

    var stats = {
      words: nWords, sentences: sents.length, paragraphs: paras.length,
      avgSentence: mSL, perplexity: Math.pow(2, mBits), markersFound: found.slice(0, 8)
    };
    return { signals: sig, stats: stats };
  }

  function f1(x) { return (Math.round(x * 10) / 10).toFixed(1); }
  function f2(x) { return (Math.round(x * 100) / 100).toFixed(2); }
  function f3(x) { return (Math.round(x * 1000) / 1000).toFixed(3); }

  /* ---------------- verdict ---------------- */
  function combine(signals) {
    var wsum = 0, acc = 0;
    for (var i = 0; i < signals.length; i++) { acc += signals[i].ai * signals[i].weight; wsum += signals[i].weight; }
    return wsum ? 100 * acc / wsum : 50;
  }

  function verdictOf(score, words) {
    var v, cls;
    if (words < 120) {
      return { verdict: 'النص قصير جداً للحكم (' + words + ' كلمة)', cls: 'mixed', confidence: 25, enoughText: false };
    }
    if (score >= 55) { v = 'يبدو مولّداً بالذكاء الاصطناعي'; cls = 'ai'; }
    else if (score < 45) { v = 'يبدو بشرياً'; cls = 'human'; }
    else { v = 'مختلط — لا يمكن الجزم'; cls = 'mixed'; }
    var dist = Math.abs(score - 51);
    var conf = Math.min(95, Math.round(45 + dist * 1.05));
    if (words < 250) conf = Math.round(conf * 0.7);
    return { verdict: v, cls: cls, confidence: Math.max(20, conf), enoughText: true };
  }

  /* ---------------- errors ---------------- */
  function findErrors(text) {
    var errs = [];
    var seen = Object.create(null);
    function add(type, msg, sample) {
      var key = type + '|' + msg;
      if (seen[key]) { seen[key].n++; return; }
      seen[key] = { type: type, msg: msg, sample: sample, n: 1 };
      errs.push(seen[key]);
    }

    /* doubled word */
    var dm = text.match(/(^|[\s،.])([\u0621-\u064A]{2,})\s+\2(\s|$|[،.])/g);
    if (dm) for (var i = 0; i < Math.min(dm.length, 3); i++) add('تكرار', 'كلمة مكرّرة متتالية', dm[i].trim());

    /* space before punctuation */
    var sp = text.match(/\s+[،,.!؟:؛]/g);
    if (sp) add('ترقيم', 'مسافة قبل علامة ترقيم', sp.length + ' موضع');

    /* missing space after punctuation */
    var ms = text.match(/[،,.!؟:؛][\u0621-\u064A]/g);
    if (ms) add('ترقيم', 'لا توجد مسافة بعد علامة الترقيم', ms.slice(0, 3).join(' ، '));

    /* doubled punctuation */
    var dp = text.match(/([،,.!؟])\1+/g);
    if (dp) add('ترقيم', 'علامة ترقيم مكرّرة', dp.slice(0, 3).join(' '));

    /* common slips */
    var low = text.replace(/[\u064B-\u0652]/g, '');
    for (var s = 0; s < SLIPS.length; s++) {
      var wrong = SLIPS[s][0], right = SLIPS[s][1];
      if (wrong === right) continue;
      var re = new RegExp('(^|[^\\u0621-\\u064A])' + wrong.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^\\u0621-\\u064A])', 'g');
      var hits = low.match(re);
      if (hits && hits.length) {
        /* skip colloquial-ambiguous pairs when text looks colloquial */
        add('إملاء', '«' + wrong + '» والصواب «' + right + '»', hits.length + ' مرة');
      }
    }

    /* repeated long phrase */
    var words = arabicWords(text).map(normWord);
    var cnt = Object.create(null);
    for (var i = 0; i + 5 <= words.length; i++) {
      var k = words.slice(i, i + 5).join(' ');
      cnt[k] = (cnt[k] || 0) + 1;
    }
    var worst = null, worstN = 0;
    for (var kk in cnt) {
      var pp = kk.split(' '), dset = {};
      for (var pi = 0; pi < pp.length; pi++) dset[pp[pi]] = 1;
      if (Object.keys(dset).length < 3) continue;
      if (cnt[kk] > worstN) { worstN = cnt[kk]; worst = kk; }
    }
    if (worstN >= 3) add('تكرار', 'عبارة من ٥ كلمات تكرّرت ' + worstN + ' مرات', worst);

    /* very long sentences */
    var sents = splitSentences(text);
    var longOnes = sents.filter(function (x) { return arabicWords(x).length > 55; });
    if (longOnes.length) add('أسلوب', 'جمل طويلة جداً (أكثر من ٥٥ كلمة)', longOnes.length + ' جملة');

    return errs.map(function (e) { return { type: e.type, msg: e.msg, sample: e.sample, count: e.n }; });
  }

  /* ---------------- keywords ---------------- */
  function keywords(text, limit) {
    limit = limit || 12;
    var raw = arabicWords(text);
    var norm = raw.map(normWord);
    var tf = Object.create(null), first = Object.create(null);
    for (var i = 0; i < norm.length; i++) {
      var w = norm[i];
      if (w.length < 3 || STOP_SET[w] || STOP_SET[w.replace(/^ال/, '')]) continue;
      tf[w] = (tf[w] || 0) + 1;
      if (first[w] === undefined) first[w] = i;
    }
    /* bigrams */
    var bg = Object.create(null);
    for (var j = 0; j + 1 < norm.length; j++) {
      var a = norm[j], b = norm[j + 1];
      if (a.length < 3 || b.length < 3 || a === b || STOP_SET[a] || STOP_SET[b]) continue;
      var k = a + ' ' + b;
      bg[k] = (bg[k] || 0) + 1;
    }
    var out = [];
    for (var k2 in bg) if (bg[k2] >= 2) out.push({ term: k2, score: bg[k2] * 2.2, count: bg[k2] });
    for (var w2 in tf) {
      if (tf[w2] < 2) continue;
      out.push({ term: w2, score: tf[w2] * (1 + Math.min(1, w2.length / 12)), count: tf[w2] });
    }
    out.sort(function (x, y) { return y.score - x.score; });
    var picked = [], used = Object.create(null);
    for (var p = 0; p < out.length && picked.length < limit; p++) {
      var t = out[p].term, dup = false;
      for (var q = 0; q < picked.length; q++) {
        if (picked[q].term.indexOf(t) !== -1 || t.indexOf(picked[q].term) !== -1) { dup = true; break; }
      }
      if (!dup) picked.push(out[p]);
    }
    return picked;
  }

  /* ---------------- public API ---------------- */
  function analyze(text) {
    var t = (text || '').replace(/\u00a0/g, ' ');
    var built = buildSignals(t);
    var score = combine(built.signals);
    var v = verdictOf(score, built.stats.words);
    var letters = (t.match(/[A-Za-z\u0621-\u064A]/g) || []).length;
    var arabic = (t.match(/[\u0621-\u064A]/g) || []).length;
    if (letters > 50 && arabic / letters < 0.35) {
      v = { verdict: 'النص مش عربي — الأداة بتشتغل على العربية بس', cls: 'mixed', confidence: 10, enoughText: false };
    }
    return {
      score: Math.round(score * 10) / 10,
      verdict: v.verdict, cls: v.cls, confidence: v.confidence, enoughText: v.enoughText,
      signals: built.signals, stats: built.stats,
      errors: findErrors(t),
      keywords: keywords(t, 12)
    };
  }

  /* ---------------- article text extraction from HTML ---------------- */
  function extractFromDoc(doc) {
    var drop = 'script,style,noscript,svg,iframe,form,nav,header,footer,aside,button,select,.nav,.menu,.sidebar,.footer,.header,.comments,#comments,.share,.related,.ads,.ad,.cookie,.breadcrumb,[role=navigation],[aria-hidden=true]';
    try { doc.querySelectorAll(drop).forEach(function (el) { el.remove(); }); } catch (e) {}

    var cands = [];
    try { cands = Array.prototype.slice.call(doc.querySelectorAll('article, main, [role=main], .article, .post, .content, #content, .entry-content')); } catch (e) {}
    var best = null, bestScore = 0;
    for (var i = 0; i < cands.length; i++) {
      var ps = cands[i].querySelectorAll('p, li, h1, h2, h3, blockquote');
      var s = 0;
      for (var j = 0; j < ps.length; j++) s += (ps[j].textContent || '').length;
      if (s > bestScore) { bestScore = s; best = cands[i]; }
    }
    var root = best || doc.body;
    if (!root) return { title: '', text: '' };

    var out = [];
    var blocks = root.querySelectorAll('h1, h2, h3, h4, p, li, blockquote, td');
    for (var b = 0; b < blocks.length; b++) {
      var el = blocks[b];
      var txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!txt) continue;
      if (el.tagName === 'LI') txt = '- ' + txt;
      if (txt.length < 2) continue;
      out.push(txt);
    }
    if (out.length < 3) {
      var fallback = (root.innerText || root.textContent || '').split(/\n+/);
      out = fallback.map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 1; });
    }
    var title = (doc.querySelector('h1') && doc.querySelector('h1').textContent || doc.title || '').trim();
    return { title: title, text: out.join('\n') };
  }

  return {
    setLM: setLM, analyze: analyze, extractFromDoc: extractFromDoc,
    findErrors: findErrors, keywords: keywords, MARKERS: MARKERS, _internals: { tokens: tokens, splitSentences: splitSentences }
  };
});
