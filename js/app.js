/**
 * app.js — application state, rendering and interaction logic.
 */
(function () {
  'use strict';

  var E = window.LunarEngine;
  var T = window.I18N.t;

  // ----------------------------------------------------------------------
  // Persisted settings
  // ----------------------------------------------------------------------
  var STORAGE_KEY = 'ladv-settings-v1';
  var defaultSettings = {
    theme: 'system',     // 'light' | 'dark' | 'system'
    lang: detectDefaultLang(),
    vegReminder: false,
    vegSchedule: '10',    // '2' | '10'
    installDismissed: false,
    lastVegNotifDate: ''
  };

  function detectDefaultLang() {
    try {
      var nl = (navigator.language || 'vi').toLowerCase();
      return nl.indexOf('vi') === 0 ? 'vi' : 'en';
    } catch (e) { return 'vi'; }
  }

  function loadSettings() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return Object.assign({}, defaultSettings);
      var parsed = JSON.parse(raw);
      return Object.assign({}, defaultSettings, parsed);
    } catch (e) {
      return Object.assign({}, defaultSettings);
    }
  }

  function saveSettings() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch (e) { /* ignore */ }
  }

  var settings = loadSettings();

  // ----------------------------------------------------------------------
  // App state
  // ----------------------------------------------------------------------
  var now = new Date();
  var state = {
    viewYear: now.getFullYear(),
    viewMonth: now.getMonth() + 1,
    selected: { day: now.getDate(), month: now.getMonth() + 1, year: now.getFullYear() },
    today: { day: now.getDate(), month: now.getMonth() + 1, year: now.getFullYear() }
  };

  var deferredInstallEvent = null;
  var tetIntervalHandle = null;

  // ----------------------------------------------------------------------
  // DOM refs
  // ----------------------------------------------------------------------
  var $ = function (id) { return document.getElementById(id); };

  var dom = {
    splash: $('splash'),
    scrim: $('scrim'),
    themeToggleBtn: $('themeToggleBtn'),
    themeIcon: $('themeIcon'),
    openSettingsBtn: $('openSettingsBtn'),
    closeSettingsBtn: $('closeSettingsBtn'),
    settingsDialog: $('settingsDialog'),
    langSegmented: $('langSegmented'),
    langSegmented2: $('langSegmented2'),
    themeSegmented: $('themeSegmented'),
    vegReminderToggle: $('vegReminderToggle'),
    notifWarning: $('notifWarning'),
    vegScheduleSegmented: $('vegScheduleSegmented'),
    installBtnDialog: $('installBtnDialog'),
    footerInstallLink: $('footerInstallLink'),
    footerAboutBtn: $('footerAboutBtn'),

    tetRow: $('tetRow'),
    tetSub: $('tetSub'),

    todaySkeleton: $('todaySkeleton'),
    todayReal: $('todayReal'),
    todaySolarText: $('todaySolarText'),
    todayLunarText: $('todayLunarText'),
    pillDayCanChi: $('pillDayCanChi'),
    pillMonthCanChi: $('pillMonthCanChi'),
    pillYearCanChi: $('pillYearCanChi'),
    pillSolarTerm: $('pillSolarTerm'),
    vegBanner: $('vegBanner'),
    nextVegRow: $('nextVegRow'),
    nextVegText: $('nextVegText'),
    clockDisplay: $('clockDisplay'),

    calTitleText: $('calTitleText'),
    weekdayRow: $('weekdayRow'),
    calGrid: $('calGrid'),
    prevMonthBtn: $('prevMonthBtn'),
    nextMonthBtn: $('nextMonthBtn'),
    todayJumpBtn: $('todayJumpBtn'),
    monthPickerBtn: $('monthPickerBtn'),

    detailTodayBadge: $('detailTodayBadge'),
    detailSolar: $('detailSolar'),
    detailLunar: $('detailLunar'),
    detailCanChiYear: $('detailCanChiYear'),
    detailCanChiMonth: $('detailCanChiMonth'),
    detailCanChiDay: $('detailCanChiDay'),
    detailZodiac: $('detailZodiac'),
    detailSolarTerm: $('detailSolarTerm'),
    detailVegBanner: $('detailVegBanner'),
    hoursGrid: $('hoursGrid'),

    monthPickerDialog: $('monthPickerDialog'),
    closeMonthPickerBtn: $('closeMonthPickerBtn'),
    monthGridPicker: $('monthGridPicker'),
    yearPickerValue: $('yearPickerValue'),
    yearMinusBtn: $('yearMinusBtn'),
    yearPlusBtn: $('yearPlusBtn'),
    confirmMonthPickerBtn: $('confirmMonthPickerBtn'),

    snackbarHost: $('snackbarHost')
  };

  var pickerYearTemp = state.viewYear;
  var pickerMonthTemp = state.viewMonth;

  // ----------------------------------------------------------------------
  // i18n application
  // ----------------------------------------------------------------------
  function applyI18nStatic() {
    var lang = settings.lang;
    document.documentElement.lang = lang;
    document.title = lang === 'vi'
      ? 'Lịch Âm Dương – Lịch Vạn Niên'
      : 'Lunar Calendar – Perpetual Calendar';

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      el.textContent = T(lang, key);
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-aria');
      el.setAttribute('aria-label', T(lang, key));
    });

    [dom.langSegmented, dom.langSegmented2].forEach(function (seg) {
      seg.querySelectorAll('.segmented__btn').forEach(function (b) {
        b.setAttribute('aria-checked', b.getAttribute('data-lang') === lang ? 'true' : 'false');
      });
    });
  }

  // ----------------------------------------------------------------------
  // Theme handling
  // ----------------------------------------------------------------------
  var prefersDarkMQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function resolveTheme() {
    if (settings.theme === 'light') return 'light';
    if (settings.theme === 'dark') return 'dark';
    return (prefersDarkMQ && prefersDarkMQ.matches) ? 'dark' : 'light';
  }

  function applyTheme() {
    var resolved = resolveTheme();
    document.documentElement.setAttribute('data-theme', resolved);

    var iconHref = settings.theme === 'light' ? '#icon-sun' : settings.theme === 'dark' ? '#icon-moon' : '#icon-contrast';
    dom.themeIcon.innerHTML = '';
    var use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', iconHref);
    dom.themeIcon.appendChild(use);

    dom.themeSegmented.querySelectorAll('.segmented__btn').forEach(function (b) {
      b.setAttribute('aria-checked', b.getAttribute('data-theme-choice') === settings.theme ? 'true' : 'false');
    });
  }

  if (prefersDarkMQ) {
    var onMQChange = function () { if (settings.theme === 'system') applyTheme(); };
    if (prefersDarkMQ.addEventListener) prefersDarkMQ.addEventListener('change', onMQChange);
    else if (prefersDarkMQ.addListener) prefersDarkMQ.addListener(onMQChange);
  }

  function cycleTheme() {
    var order = ['system', 'light', 'dark'];
    var idx = order.indexOf(settings.theme);
    settings.theme = order[(idx + 1) % order.length];
    saveSettings();
    applyTheme();
  }

  // ----------------------------------------------------------------------
  // Snackbar
  // ----------------------------------------------------------------------
  function showSnackbar(text, actionLabel, actionFn, timeout) {
    var el = document.createElement('div');
    el.className = 'snackbar';
    el.innerHTML = '<span class="snackbar__text"></span><span class="snackbar__actions"></span>';
    el.querySelector('.snackbar__text').textContent = text;
    var actionsWrap = el.querySelector('.snackbar__actions');

    if (actionLabel) {
      var btn = document.createElement('button');
      btn.className = 'btn btn-text';
      btn.textContent = actionLabel;
      btn.addEventListener('click', function () {
        if (actionFn) actionFn();
        dismiss();
      });
      actionsWrap.appendChild(btn);
    }
    var closeBtn = document.createElement('button');
    closeBtn.className = 'icon-btn';
    closeBtn.style.color = 'inherit';
    closeBtn.innerHTML = '<svg class="icon icon-sm"><use href="#icon-close"/></svg>';
    closeBtn.addEventListener('click', dismiss);
    actionsWrap.appendChild(closeBtn);

    dom.snackbarHost.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('is-open'); });

    var dismissed = false;
    function dismiss() {
      if (dismissed) return;
      dismissed = true;
      el.classList.remove('is-open');
      setTimeout(function () { el.remove(); }, 260);
    }
    if (timeout) setTimeout(dismiss, timeout);
    return dismiss;
  }

  // ----------------------------------------------------------------------
  // Dialog helpers
  // ----------------------------------------------------------------------
  var openDialogEl = null;
  function openDialog(el) {
    openDialogEl = el;
    dom.scrim.classList.add('is-open');
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
  }
  function closeDialog(el) {
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
    dom.scrim.classList.remove('is-open');
    openDialogEl = null;
  }
  dom.scrim.addEventListener('click', function () { if (openDialogEl) closeDialog(openDialogEl); });

  // ----------------------------------------------------------------------
  // Date formatting helpers
  // ----------------------------------------------------------------------
  function formatSolarLong(d, m, y, lang) {
    var wIdx = weekdayIndexMonStart(d, m, y);
    var wd = T(lang, 'weekdaysShort')[wIdx];
    if (lang === 'vi') {
      return wd + ', ' + d + ' Tháng ' + m + ' ' + y;
    }
    return wd + ', ' + T(lang, 'monthsLong')[m - 1] + ' ' + d + ', ' + y;
  }

  function weekdayIndexMonStart(d, m, y) {
    var jd = E.jdFromDate(d, m, y);
    // jd%7: known reference: jd for 2000-01-03 (Mon) -> compute offset dynamically
    // JD 0 = Mon Jan 1 4713 BC (proleptic) -> (jd+1)%7 gives 0=Sun..6=Sat typically; derive Monday-start.
    var dow = (jd + 1) % 7; // 0=Sun,1=Mon,...6=Sat
    return (dow + 6) % 7; // convert to 0=Mon..6=Sun
  }

  function lunarLabel(l, lang) {
    var str = l.day + '/' + l.month;
    if (l.leap) str += ' (' + T(lang, 'leapMonthShort') + ')';
    str += '/' + l.year;
    return str;
  }

  // ----------------------------------------------------------------------
  // Render: Today card
  // ----------------------------------------------------------------------
  function renderToday() {
    var lang = settings.lang;
    var t = state.today;
    var jd = E.jdFromDate(t.day, t.month, t.year);
    var lunar = E.solarToLunar(t.day, t.month, t.year);
    var canDay = E.canChiDay(jd);
    var canMonth = E.canChiMonth(lunar.month, lunar.year);
    var canYear = E.canChiYear(lunar.year);
    var term = E.solarTermForJD(jd);
    var vegMode = settings.vegSchedule === '2' ? 'basic' : 'full';
    var isVeg = E.isVegetarianDay(lunar.day, vegMode);

    dom.todaySolarText.textContent = formatSolarLong(t.day, t.month, t.year, lang);
    dom.todayLunarText.textContent = lunarLabel(lunar, lang);
    dom.pillDayCanChi.textContent = canDay.text;
    dom.pillMonthCanChi.textContent = canMonth.text;
    dom.pillYearCanChi.textContent = canYear.text;
    dom.pillSolarTerm.textContent = lang === 'vi' ? term.vi : term.en;

    dom.vegBanner.style.display = isVeg ? '' : 'none';

    // find next vegetarian day
    dom.nextVegRow.style.display = isVeg ? 'none' : '';
    if (!isVeg) {
      var found = false;
      for (var offset = 1; offset <= 30; offset++) {
        var nextJD = jd + offset;
        var nextDate = E.jdToDate(nextJD);
        var nextLunar = E.solarToLunar(nextDate.day, nextDate.month, nextDate.year);
        if (E.isVegetarianDay(nextLunar.day, vegMode)) {
          var label;
          if (offset === 1) {
            label = T(lang, 'nextVegDay') + ': ' + T(lang, 'tomorrowWord') + ' (' + nextDate.day + '/' + nextDate.month + ')';
          } else {
            var inDaysStr = T(lang, 'inDays').replace('{n}', offset);
            label = T(lang, 'nextVegDay') + ' ' + inDaysStr + ' (' + nextDate.day + '/' + nextDate.month + ')';
          }
          dom.nextVegText.textContent = label;
          found = true;
          break;
        }
      }
      if (!found) dom.nextVegRow.style.display = 'none';
    }

    return isVeg;
  }

  // ----------------------------------------------------------------------
  // Render: Tet countdown
  // ----------------------------------------------------------------------
  function renderTetCountdown() {
    var lang = settings.lang;
    var n = new Date();
    var todayLunar = E.solarToLunar(n.getDate(), n.getMonth() + 1, n.getFullYear());

    var isTetToday = (todayLunar.day === 1 && todayLunar.month === 1 && !todayLunar.leap);

    if (isTetToday) {
      dom.tetRow.innerHTML = '';
      var bigWrap = document.createElement('div');
      bigWrap.className = 'headline-m';
      bigWrap.style.position = 'relative';
      bigWrap.style.zIndex = '1';
      bigWrap.textContent = T(lang, 'tetArrived');
      dom.tetRow.appendChild(bigWrap);
      dom.tetSub.textContent = E.canChiYear(todayLunar.year).text;
      return;
    }

    var nextLunarYear = todayLunar.year + 1;
    var tetDate = E.tetSolarDate(nextLunarYear);
    var target = new Date(tetDate.year, tetDate.month - 1, tetDate.day, 0, 0, 0);

    function tick() {
      var nowT = new Date();
      var diff = target.getTime() - nowT.getTime();
      if (diff <= 0) {
        renderTetCountdown();
        return;
      }
      var sec = Math.floor(diff / 1000);
      var days = Math.floor(sec / 86400);
      var hours = Math.floor((sec % 86400) / 3600);
      var mins = Math.floor((sec % 3600) / 60);
      var secs = sec % 60;

      dom.tetRow.innerHTML =
        unitHtml(days, T(lang, 'days')) +
        unitHtml(hours, T(lang, 'hours')) +
        unitHtml(mins, T(lang, 'minutes')) +
        unitHtml(secs, T(lang, 'seconds'));
    }

    function unitHtml(num, label) {
      return '<div class="tet-unit"><div class="tet-unit__num">' + E.pad2(num) +
        '</div><div class="tet-unit__label">' + label + '</div></div>';
    }

    dom.tetSub.textContent = E.canChiYear(nextLunarYear).text;

    if (tetIntervalHandle) clearInterval(tetIntervalHandle);
    tick();
    tetIntervalHandle = setInterval(tick, 1000);
  }

  // ----------------------------------------------------------------------
  // Render: Calendar grid
  // ----------------------------------------------------------------------
  function renderWeekdayRow() {
    var lang = settings.lang;
    dom.weekdayRow.innerHTML = '';
    T(lang, 'weekdaysShort').forEach(function (w) {
      var span = document.createElement('span');
      span.textContent = w;
      dom.weekdayRow.appendChild(span);
    });
  }

  function buildMonthCells(viewYear, viewMonth) {
    var firstDow = weekdayIndexMonStart(1, viewMonth, viewYear); // 0=Mon..6=Sun
    var daysInMonth = E.daysInSolarMonth(viewMonth, viewYear);
    var prevMonth = viewMonth === 1 ? 12 : viewMonth - 1;
    var prevYear = viewMonth === 1 ? viewYear - 1 : viewYear;
    var daysInPrev = E.daysInSolarMonth(prevMonth, prevYear);

    var cells = [];
    // leading days from previous month
    for (var i = firstDow - 1; i >= 0; i--) {
      cells.push({ day: daysInPrev - i, month: prevMonth, year: prevYear, outside: true });
    }
    // current month
    for (var d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, month: viewMonth, year: viewYear, outside: false });
    }
    // trailing days to complete grid (multiple of 7, up to 6 rows = 42 cells)
    var nextMonth = viewMonth === 12 ? 1 : viewMonth + 1;
    var nextYear = viewMonth === 12 ? viewYear + 1 : viewYear;
    var totalCells = Math.ceil(cells.length / 7) * 7;
    var need = totalCells - cells.length;
    for (var n2 = 1; n2 <= need; n2++) {
      cells.push({ day: n2, month: nextMonth, year: nextYear, outside: true });
    }
    return cells;
  }

  function renderCalendar() {
    var lang = settings.lang;
    dom.calTitleText.textContent = T(lang, 'monthsLong')[state.viewMonth - 1] + ', ' + state.viewYear;

    var cells = buildMonthCells(state.viewYear, state.viewMonth);
    dom.calGrid.innerHTML = '';
    var vegMode = settings.vegSchedule === '2' ? 'basic' : 'full';

    cells.forEach(function (c) {
      var lunar = E.solarToLunar(c.day, c.month, c.year);
      var isVeg = E.isVegetarianDay(lunar.day, vegMode);
      var wd = weekdayIndexMonStart(c.day, c.month, c.year);
      var isWeekend = wd === 5 || wd === 6;
      var isToday = c.day === state.today.day && c.month === state.today.month && c.year === state.today.year;
      var isSelected = c.day === state.selected.day && c.month === state.selected.month && c.year === state.selected.year;

      var btn = document.createElement('button');
      btn.className = 'cal-cell' +
        (c.outside ? ' is-outside' : '') +
        (isWeekend ? ' is-weekend' : '') +
        (isToday ? ' is-today' : '') +
        (isSelected ? ' is-selected' : '');
      btn.setAttribute('data-day', c.day);
      btn.setAttribute('data-month', c.month);
      btn.setAttribute('data-year', c.year);

      var solarSpan = document.createElement('span');
      solarSpan.className = 'solar-num';
      solarSpan.textContent = c.day;
      btn.appendChild(solarSpan);

      var lunarSpan = document.createElement('span');
      lunarSpan.className = 'lunar-num';
      if (lunar.day === 1) {
        lunarSpan.textContent = '1/' + lunar.month + (lunar.leap ? 'N' : '');
      } else {
        lunarSpan.textContent = String(lunar.day);
      }
      btn.appendChild(lunarSpan);

      if (isVeg) {
        var dot = document.createElement('span');
        dot.className = 'veg-dot';
        btn.appendChild(dot);
      }

      btn.addEventListener('click', function () {
        state.selected = { day: c.day, month: c.month, year: c.year };
        if (c.outside) {
          state.viewYear = c.year;
          state.viewMonth = c.month;
          renderCalendar();
        } else {
          updateSelectionClasses();
        }
        renderDetail();
      });

      dom.calGrid.appendChild(btn);
    });
  }

  function updateSelectionClasses() {
    dom.calGrid.querySelectorAll('.cal-cell').forEach(function (btn) {
      var d = parseInt(btn.getAttribute('data-day'), 10);
      var m = parseInt(btn.getAttribute('data-month'), 10);
      var y = parseInt(btn.getAttribute('data-year'), 10);
      var isSelected = d === state.selected.day && m === state.selected.month && y === state.selected.year;
      btn.classList.toggle('is-selected', isSelected);
    });
  }

  // ----------------------------------------------------------------------
  // Render: Detail panel
  // ----------------------------------------------------------------------
  function renderDetail() {
    var lang = settings.lang;
    var s = state.selected;
    var jd = E.jdFromDate(s.day, s.month, s.year);
    var lunar = E.solarToLunar(s.day, s.month, s.year);
    var canDay = E.canChiDay(jd);
    var canMonth = E.canChiMonth(lunar.month, lunar.year);
    var canYear = E.canChiYear(lunar.year);
    var term = E.solarTermForJD(jd);
    var isVeg = E.isVegetarianDay(lunar.day, settings.vegSchedule === '2' ? 'basic' : 'full');
    var isToday = s.day === state.today.day && s.month === state.today.month && s.year === state.today.year;

    dom.detailTodayBadge.classList.toggle('hidden', !isToday);
    dom.detailSolar.textContent = formatSolarLong(s.day, s.month, s.year, lang);
    dom.detailLunar.textContent = lunarLabel(lunar, lang) + (lunar.leap ? ' · ' + T(lang, 'leapMonth') : '');
    dom.detailCanChiYear.textContent = canYear.text;
    dom.detailCanChiMonth.textContent = canMonth.text;
    dom.detailCanChiDay.textContent = canDay.text;
    dom.detailZodiac.textContent = (lang === 'vi' ? E.CHI_ANIMAL_VI : E.CHI_ANIMAL_EN)[canDay.chi];
    dom.detailSolarTerm.textContent = lang === 'vi' ? term.vi : term.en;
    dom.detailVegBanner.classList.toggle('hidden', !isVeg);

    var hours = E.auspiciousHours(canDay.chi);
    dom.hoursGrid.innerHTML = '';
    hours.forEach(function (h) {
      var chip = document.createElement('div');
      chip.className = 'hour-chip' + (h.good ? ' is-good' : '');
      chip.innerHTML = '<div class="hour-chip__name">' + E.CHI[h.chi] +
        '</div><div class="hour-chip__range">' + h.range + '</div>';
      dom.hoursGrid.appendChild(chip);
    });
  }

  // ----------------------------------------------------------------------
  // Month picker dialog
  // ----------------------------------------------------------------------
  function buildMonthPicker() {
    var lang = settings.lang;
    dom.monthGridPicker.innerHTML = '';
    T(lang, 'monthsLong').forEach(function (mname, idx) {
      var m = idx + 1;
      var chip = document.createElement('button');
      chip.className = 'hour-chip' + (m === pickerMonthTemp ? ' is-picked' : '');
      chip.style.cursor = 'pointer';
      chip.innerHTML = '<div class="hour-chip__name">' + (lang === 'vi' ? ('Th ' + m) : mname.slice(0, 3)) + '</div>';
      chip.addEventListener('click', function () {
        pickerMonthTemp = m;
        buildMonthPicker();
      });
      dom.monthGridPicker.appendChild(chip);
    });
    dom.yearPickerValue.textContent = pickerYearTemp;
  }

  // ----------------------------------------------------------------------
  // Notifications (vegetarian-day reminder)
  // ----------------------------------------------------------------------
  function checkVegNotification() {
    if (!settings.vegReminder) return;
    if (!('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    var n = new Date();
    var todayKey = n.getFullYear() + '-' + (n.getMonth() + 1) + '-' + n.getDate();
    if (settings.lastVegNotifDate === todayKey) return;

    var lunar = E.solarToLunar(n.getDate(), n.getMonth() + 1, n.getFullYear());
    var mode = settings.vegSchedule === '2' ? 'basic' : 'full';
    var lang = settings.lang;

    if (E.isVegetarianDay(lunar.day, mode)) {
      try {
        new Notification(T(lang, 'reminderNotifTitle'), { body: T(lang, 'reminderNotifBody'), tag: 'veg-day' });
      } catch (e) { /* ignore */ }
      settings.lastVegNotifDate = todayKey;
      saveSettings();
    }
  }

  function refreshNotifWarning() {
    var blocked = ('Notification' in window) && Notification.permission === 'denied';
    dom.notifWarning.classList.toggle('hidden', !(blocked && settings.vegReminder));
  }

  // ----------------------------------------------------------------------
  // Full render pipeline
  // ----------------------------------------------------------------------
  function renderAll() {
    applyI18nStatic();
    applyTheme();
    renderWeekdayRow();
    renderTetCountdown();
    var isVegToday = renderToday();
    renderCalendar();
    renderDetail();
    refreshNotifWarning();
    if (isVegToday) checkVegNotification();
  }

  // ----------------------------------------------------------------------
  // Event wiring
  // ----------------------------------------------------------------------
  function setLang(lang) {
    settings.lang = lang;
    saveSettings();
    renderAll();
  }

  [dom.langSegmented, dom.langSegmented2].forEach(function (seg) {
    seg.addEventListener('click', function (ev) {
      var btn = ev.target.closest('.segmented__btn');
      if (!btn) return;
      setLang(btn.getAttribute('data-lang'));
    });
  });

  dom.themeToggleBtn.addEventListener('click', cycleTheme);

  dom.themeSegmented.addEventListener('click', function (ev) {
    var btn = ev.target.closest('.segmented__btn');
    if (!btn) return;
    settings.theme = btn.getAttribute('data-theme-choice');
    saveSettings();
    applyTheme();
  });

  dom.openSettingsBtn.addEventListener('click', function () { openDialog(dom.settingsDialog); });
  dom.closeSettingsBtn.addEventListener('click', function () { closeDialog(dom.settingsDialog); });
  dom.footerAboutBtn.addEventListener('click', function () {
    openDialog(dom.settingsDialog);
    setTimeout(function () {
      dom.settingsDialog.querySelector('.dialog__body').scrollTo({ top: 9999, behavior: 'smooth' });
    }, 200);
  });

  dom.vegReminderToggle.addEventListener('change', function () {
    if (dom.vegReminderToggle.checked) {
      if ('Notification' in window) {
        Notification.requestPermission().then(function (perm) {
          settings.vegReminder = perm === 'granted';
          dom.vegReminderToggle.checked = settings.vegReminder;
          saveSettings();
          refreshNotifWarning();
          if (settings.vegReminder) checkVegNotification();
        });
      } else {
        settings.vegReminder = true;
        saveSettings();
      }
    } else {
      settings.vegReminder = false;
      saveSettings();
      refreshNotifWarning();
    }
  });

  dom.vegScheduleSegmented.addEventListener('click', function (ev) {
    var btn = ev.target.closest('.segmented__btn');
    if (!btn) return;
    settings.vegSchedule = btn.getAttribute('data-schedule');
    saveSettings();
    dom.vegScheduleSegmented.querySelectorAll('.segmented__btn').forEach(function (b) {
      b.setAttribute('aria-checked', b === btn ? 'true' : 'false');
    });
    var isVegToday = renderToday();
    renderCalendar();
    renderDetail();
    if (isVegToday) checkVegNotification();
  });

  dom.prevMonthBtn.addEventListener('click', function () {
    state.viewMonth--;
    if (state.viewMonth < 1) { state.viewMonth = 12; state.viewYear--; }
    renderCalendar();
  });
  dom.nextMonthBtn.addEventListener('click', function () {
    state.viewMonth++;
    if (state.viewMonth > 12) { state.viewMonth = 1; state.viewYear++; }
    renderCalendar();
  });
  dom.todayJumpBtn.addEventListener('click', function () {
    state.viewYear = state.today.year;
    state.viewMonth = state.today.month;
    state.selected = Object.assign({}, state.today);
    renderCalendar();
    renderDetail();
  });

  dom.monthPickerBtn.addEventListener('click', function () {
    pickerYearTemp = state.viewYear;
    pickerMonthTemp = state.viewMonth;
    buildMonthPicker();
    openDialog(dom.monthPickerDialog);
  });
  dom.closeMonthPickerBtn.addEventListener('click', function () { closeDialog(dom.monthPickerDialog); });
  dom.yearMinusBtn.addEventListener('click', function () { pickerYearTemp--; dom.yearPickerValue.textContent = pickerYearTemp; });
  dom.yearPlusBtn.addEventListener('click', function () { pickerYearTemp++; dom.yearPickerValue.textContent = pickerYearTemp; });
  dom.confirmMonthPickerBtn.addEventListener('click', function () {
    state.viewYear = pickerYearTemp;
    state.viewMonth = pickerMonthTemp;
    renderCalendar();
    closeDialog(dom.monthPickerDialog);
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && openDialogEl) closeDialog(openDialogEl);
  });

  // ----------------------------------------------------------------------
  // PWA: install prompt + service worker
  // ----------------------------------------------------------------------
  window.addEventListener('beforeinstallprompt', function (ev) {
    ev.preventDefault();
    deferredInstallEvent = ev;
    dom.installBtnDialog.classList.remove('hidden');
    dom.footerInstallLink.classList.remove('hidden');
    if (!settings.installDismissed) {
      showSnackbar(T(settings.lang, 'installAppDesc'), T(settings.lang, 'install'), doInstall, 9000);
    }
  });

  function doInstall() {
    if (!deferredInstallEvent) return;
    deferredInstallEvent.prompt();
    deferredInstallEvent.userChoice.finally(function () {
      deferredInstallEvent = null;
      dom.installBtnDialog.classList.add('hidden');
      dom.footerInstallLink.classList.add('hidden');
    });
  }
  dom.installBtnDialog.addEventListener('click', doInstall);
  dom.footerInstallLink.addEventListener('click', function (ev) { ev.preventDefault(); doInstall(); });

  window.addEventListener('appinstalled', function () {
    dom.installBtnDialog.classList.add('hidden');
    dom.footerInstallLink.classList.add('hidden');
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('service-worker.js').then(function (reg) {
        reg.addEventListener('updatefound', function () {
          var nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', function () {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              showSnackbar(T(settings.lang, 'updateAvailable'), T(settings.lang, 'reload'), function () {
                window.location.reload();
              });
            }
          });
        });
      }).catch(function () { /* offline-capable best effort */ });
    });
  }

  // ----------------------------------------------------------------------
  // Real-time clock & midnight rollover
  // ----------------------------------------------------------------------
  var clockIntervalHandle = null;

  function startClock() {
    function tick() {
      var n = new Date();
      if (dom.clockDisplay) {
        dom.clockDisplay.textContent = E.pad2(n.getHours()) + ':' + E.pad2(n.getMinutes()) + ':' + E.pad2(n.getSeconds());
      }
      // detect midnight rollover → re-render everything
      if (n.getDate() !== state.today.day || n.getMonth() + 1 !== state.today.month || n.getFullYear() !== state.today.year) {
        state.today = { day: n.getDate(), month: n.getMonth() + 1, year: n.getFullYear() };
        state.viewYear = state.today.year;
        state.viewMonth = state.today.month;
        state.selected = Object.assign({}, state.today);
        renderAll();
      }
    }
    if (clockIntervalHandle) clearInterval(clockIntervalHandle);
    tick();
    clockIntervalHandle = setInterval(tick, 1000);
  }

  // ----------------------------------------------------------------------
  // Boot sequence: skeleton -> real content, then hide splash
  // ----------------------------------------------------------------------
  function boot() {
    renderAll();

    // reveal real content blocks that were hidden behind skeletons
    dom.todaySkeleton.classList.add('hidden');
    dom.todayReal.classList.remove('hidden');

    // sync segmented controls to persisted settings on first paint
    dom.vegReminderToggle.checked = !!(settings.vegReminder && 'Notification' in window && Notification.permission === 'granted');
    dom.vegScheduleSegmented.querySelectorAll('.segmented__btn').forEach(function (b) {
      b.setAttribute('aria-checked', b.getAttribute('data-schedule') === settings.vegSchedule ? 'true' : 'false');
    });

    startClock();

    setTimeout(function () {
      dom.splash.classList.add('is-hidden');
    }, 320);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

})();
