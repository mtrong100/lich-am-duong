/**
 * lunar.js
 * Vietnamese solar <-> lunar calendar engine.
 *
 * Implements the standard astronomical method for the Vietnamese lunar
 * calendar (new moon / sun longitude approximations after Jean Meeus,
 * "Astronomical Algorithms"), plus Can-Chi (Heavenly Stem / Earthly Branch),
 * 24 solar terms (tiet khi), auspicious-hour (gio hoang dao) lookup and
 * vegetarian-day (ngay an chay) helpers.
 *
 * Timezone is fixed to UTC+7 (Vietnam).
 */
(function (global) {
  'use strict';

  var TZ = 7;
  var PI = Math.PI;
  var PI2 = 2 * PI;

  // ---------------------------------------------------------------------
  // Julian Day Number <-> Calendar date
  // ---------------------------------------------------------------------
  function jdFromDate(dd, mm, yy) {
    var a = Math.floor((14 - mm) / 12);
    var y = yy + 4800 - a;
    var m = mm + 12 * a - 3;
    var jd = dd + Math.floor((153 * m + 2) / 5) + 365 * y +
      Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
    if (jd < 2299161) {
      jd = dd + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - 32083;
    }
    return jd;
  }

  function jdToDate(jd) {
    var a, b, c;
    if (jd > 2299160) {
      a = jd + 32044;
      b = Math.floor((4 * a + 3) / 146097);
      c = a - Math.floor((146097 * b) / 4);
    } else {
      b = 0;
      c = jd + 32082;
    }
    var d = Math.floor((4 * c + 3) / 1461);
    var e = c - Math.floor((1461 * d) / 4);
    var m = Math.floor((5 * e + 2) / 153);
    var day = e - Math.floor((153 * m + 2) / 5) + 1;
    var month = m + 3 - 12 * Math.floor(m / 10);
    var year = b * 100 + d - 4800 + Math.floor(m / 10);
    return { day: day, month: month, year: year };
  }

  // ---------------------------------------------------------------------
  // New moon & sun longitude approximations (Meeus, truncated series)
  // ---------------------------------------------------------------------
  function newMoonJD(k) {
    var T = k / 1236.85;
    var T2 = T * T;
    var T3 = T2 * T;
    var dr = PI / 180;
    var Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
    Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);

    var M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
    var Mpr = 306.0253 + 385.81688912 * k + 0.0107306 * T2 + 0.00001236 * T3;
    var F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;

    var C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
    C1 -= 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
    C1 -= 0.0004 * Math.sin(dr * 3 * Mpr);
    C1 += 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
    C1 -= 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
    C1 -= 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
    C1 += 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));

    var deltaT;
    if (T < -11) {
      deltaT = 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3;
    } else {
      deltaT = -0.000278 + 0.000265 * T + 0.000262 * T2;
    }
    return Jd1 + C1 - deltaT;
  }

  function sunLongitudeRad(jdn) {
    var T = (jdn - 2451545.0) / 36525;
    var T2 = T * T;
    var dr = PI / 180;
    var M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
    var L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
    var DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
    DL += (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M);
    var L = L0 + DL;
    L = L * dr;
    L = L - PI2 * Math.floor(L / PI2);
    return L;
  }

  function getNewMoonDay(k) {
    return Math.floor(newMoonJD(k) + 0.5 + TZ / 24);
  }

  // index 0..11, each representing a 30-degree "major term" slot
  function getSunLongitudeMajorIndex(dayNumber) {
    return Math.floor(sunLongitudeRad(dayNumber - 0.5 - TZ / 24) / PI * 6);
  }

  // index 0..23, each representing a 15-degree solar-term slot
  function getSolarTermIndex(dayNumber) {
    var deg = sunLongitudeRad(dayNumber - 0.5 - TZ / 24) * 180 / PI;
    return Math.floor(deg / 15) % 24;
  }

  function getLunarMonth11(yy) {
    var k = Math.floor(0.5 + (jdFromDate(31, 12, yy) - 2415021.076998695) / 29.530588853);
    var nm = getNewMoonDay(k);
    var sunLong = getSunLongitudeMajorIndex(nm);
    if (sunLong >= 9) {
      nm = getNewMoonDay(k - 1);
    }
    return nm;
  }

  function getLeapMonthOffset(a11) {
    var k = Math.floor((a11 - 2415021.076998695) / 29.530588853 + 0.5);
    var last = 0;
    var i = 1;
    var arc = getSunLongitudeMajorIndex(getNewMoonDay(k + i));
    do {
      last = arc;
      i++;
      arc = getSunLongitudeMajorIndex(getNewMoonDay(k + i));
    } while (arc !== last && i < 14);
    return i - 1;
  }

  /**
   * Convert a solar (Gregorian) date to lunar date.
   * Returns { day, month, year, leap } where leap=1 if it is a leap month.
   */
  function solarToLunar(dd, mm, yy) {
    var dayNumber = jdFromDate(dd, mm, yy);
    var k = Math.floor((dayNumber - 2415021.076998695) / 29.530588853);
    var monthStart = getNewMoonDay(k + 1);
    if (monthStart > dayNumber) {
      monthStart = getNewMoonDay(k);
    }
    var a11 = getLunarMonth11(yy);
    var b11 = a11;
    var lunarYear;
    if (a11 >= monthStart) {
      lunarYear = yy;
      a11 = getLunarMonth11(yy - 1);
    } else {
      lunarYear = yy + 1;
      b11 = getLunarMonth11(yy + 1);
    }
    var lunarDay = dayNumber - monthStart + 1;
    var diff = Math.floor((monthStart - a11) / 29);
    var lunarLeap = 0;
    var lunarMonth = diff + 11;
    if (b11 - a11 > 365) {
      var leapMonthDiff = getLeapMonthOffset(a11);
      if (diff >= leapMonthDiff) {
        lunarMonth = diff + 10;
        if (diff === leapMonthDiff) {
          lunarLeap = 1;
        }
      }
    }
    if (lunarMonth > 12) {
      lunarMonth -= 12;
    }
    if (lunarMonth >= 11 && diff < 4) {
      lunarYear -= 1;
    }
    return { day: lunarDay, month: lunarMonth, year: lunarYear, leap: lunarLeap, jd: dayNumber };
  }

  /**
   * Convert a lunar date back to a solar date.
   * Returns { day, month, year } or null if the leap month does not exist
   * for that year.
   */
  function lunarToSolar(lunarDay, lunarMonth, lunarYear, lunarLeap) {
    var a11, b11;
    if (lunarMonth < 11) {
      a11 = getLunarMonth11(lunarYear - 1);
      b11 = getLunarMonth11(lunarYear);
    } else {
      a11 = getLunarMonth11(lunarYear);
      b11 = getLunarMonth11(lunarYear + 1);
    }
    var k = Math.floor(0.5 + (a11 - 2415021.076998695) / 29.530588853);
    var off = lunarMonth - 11;
    if (off < 0) off += 12;

    if (b11 - a11 > 365) {
      var leapOff = getLeapMonthOffset(a11);
      var leapMonth = leapOff - 2;
      if (leapMonth < 0) leapMonth += 12;
      if (lunarLeap !== 0 && lunarMonth !== leapMonth) {
        return null;
      } else if (lunarLeap !== 0 || off >= leapOff) {
        off += 1;
      }
    }
    var monthStart = getNewMoonDay(k + off);
    var d = jdToDate(monthStart + lunarDay - 1);
    d.jd = monthStart + lunarDay - 1;
    return d;
  }

  // ---------------------------------------------------------------------
  // Can - Chi (Heavenly Stems / Earthly Branches)
  // ---------------------------------------------------------------------
  var CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
  var CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
  var CHI_ANIMAL_VI = ['Chuột', 'Trâu', 'Hổ', 'Mèo', 'Rồng', 'Rắn', 'Ngựa', 'Dê', 'Khỉ', 'Gà', 'Chó', 'Heo'];
  var CHI_ANIMAL_EN = ['Rat', 'Buffalo', 'Tiger', 'Cat', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];

  function canChiYear(lunarYear) {
    var canIdx = (lunarYear + 6) % 10;
    var chiIdx = (lunarYear + 8) % 12;
    return { can: canIdx, chi: chiIdx, text: CAN[canIdx] + ' ' + CHI[chiIdx] };
  }

  function canChiDay(jd) {
    var canIdx = (jd + 9) % 10;
    var chiIdx = (jd + 1) % 12;
    return { can: canIdx, chi: chiIdx, text: CAN[canIdx] + ' ' + CHI[chiIdx] };
  }

  function canChiMonth(lunarMonth, lunarYear) {
    var yearCan = (lunarYear + 6) % 10;
    var start = (2 * (yearCan % 5) + 2) % 10;
    var canIdx = (start + (lunarMonth - 1)) % 10;
    var chiIdx = (lunarMonth + 1) % 12;
    return { can: canIdx, chi: chiIdx, text: CAN[canIdx] + ' ' + CHI[chiIdx] };
  }

  // hour branch index for a given hour-of-day (0-23), using the
  // traditional 12 two-hour blocks starting at 23:00 = Ty (0)
  function hourChiIndex(hour) {
    return Math.floor((hour + 1) / 2) % 12;
  }

  function canChiHour(hour, dayCanIdx) {
    var chiIdx = hourChiIndex(hour);
    var start = (2 * (dayCanIdx % 5)) % 10;
    var canIdx = (start + chiIdx) % 10;
    return { can: canIdx, chi: chiIdx, text: CAN[canIdx] + ' ' + CHI[chiIdx] };
  }

  // ---------------------------------------------------------------------
  // 24 Solar terms (tiet khi)
  // ---------------------------------------------------------------------
  var SOLAR_TERMS_VI = ['Xuân phân', 'Thanh minh', 'Cốc vũ', 'Lập hạ', 'Tiểu mãn', 'Mang chủng',
    'Hạ chí', 'Tiểu thử', 'Đại thử', 'Lập thu', 'Xử thử', 'Bạch lộ',
    'Thu phân', 'Hàn lộ', 'Sương giáng', 'Lập đông', 'Tiểu tuyết', 'Đại tuyết',
    'Đông chí', 'Tiểu hàn', 'Đại hàn', 'Lập xuân', 'Vũ thủy', 'Kinh trập'];
  var SOLAR_TERMS_EN = ['Spring Equinox', 'Clear and Bright', 'Grain Rain', 'Start of Summer', 'Grain Buds', 'Grain in Ear',
    'Summer Solstice', 'Minor Heat', 'Major Heat', 'Start of Autumn', 'End of Heat', 'White Dew',
    'Autumn Equinox', 'Cold Dew', "Frost's Descent", 'Start of Winter', 'Minor Snow', 'Major Snow',
    'Winter Solstice', 'Minor Cold', 'Major Cold', 'Start of Spring', 'Rain Water', 'Awakening of Insects'];

  function solarTermForJD(jd) {
    var idx = getSolarTermIndex(jd);
    return { index: idx, vi: SOLAR_TERMS_VI[idx], en: SOLAR_TERMS_EN[idx] };
  }

  // ---------------------------------------------------------------------
  // Gio hoang dao (auspicious two-hour periods), keyed by the day's Chi
  // (the 12 branches collapse into 6 symmetric groups). Indices refer to
  // CHI[] above (0=Ty .. 11=Hoi).
  // ---------------------------------------------------------------------
  var HOANG_DAO_TABLE = {
    0: [0, 1, 3, 6, 8, 9],    // Ty, Ngo   -> Ty Suu Mao Ngo Than Dau
    6: [0, 1, 3, 6, 8, 9],
    1: [2, 3, 5, 8, 10, 11],  // Suu, Mui  -> Dan Mao Ty Than Tuat Hoi
    7: [2, 3, 5, 8, 10, 11],
    2: [0, 1, 4, 5, 7, 10],   // Dan, Than -> Ty Suu Thin Ty Mui Tuat
    8: [0, 1, 4, 5, 7, 10],
    3: [0, 2, 3, 6, 7, 9],    // Mao, Dau  -> Ty Dan Mao Ngo Mui Dau
    9: [0, 2, 3, 6, 7, 9],
    4: [2, 4, 5, 8, 9, 11],   // Thin, Tuat-> Dan Thin Ty Than Dau Hoi
    10: [2, 4, 5, 8, 9, 11],
    5: [1, 4, 6, 7, 10, 11],  // Ty, Hoi   -> Suu Thin Ngo Mui Tuat Hoi
    11: [1, 4, 6, 7, 10, 11]
  };

  var HOUR_RANGE_LABEL = ['23-01', '01-03', '03-05', '05-07', '07-09', '09-11',
    '11-13', '13-15', '15-17', '17-19', '19-21', '21-23'];

  function auspiciousHours(dayChiIdx) {
    var goodSet = HOANG_DAO_TABLE[dayChiIdx] || [];
    var result = [];
    for (var i = 0; i < 12; i++) {
      result.push({
        chi: i,
        name: CHI[i],
        range: HOUR_RANGE_LABEL[i],
        good: goodSet.indexOf(i) !== -1
      });
    }
    return result;
  }

  // ---------------------------------------------------------------------
  // Vegetarian days (ngay an chay)
  // mode 'full'  -> "thap trai" 10 days per lunar month
  // mode 'basic' -> "nhi trai" 2 days per lunar month
  // ---------------------------------------------------------------------
  var VEGETARIAN_FULL = [1, 8, 14, 15, 18, 23, 24, 28, 29, 30];
  var VEGETARIAN_BASIC = [1, 15];

  function isVegetarianDay(lunarDay, mode) {
    var list = mode === 'basic' ? VEGETARIAN_BASIC : VEGETARIAN_FULL;
    return list.indexOf(lunarDay) !== -1;
  }

  // ---------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------
  function isLeapSolarYear(y) {
    return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  }

  var SOLAR_MONTH_LEN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  function daysInSolarMonth(month, year) {
    if (month === 2 && isLeapSolarYear(year)) return 29;
    return SOLAR_MONTH_LEN[month - 1];
  }

  /** Find the solar date of "Tet" (lunar day 1, month 1) for a given lunar year */
  function tetSolarDate(lunarYear) {
    return lunarToSolar(1, 1, lunarYear, 0);
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  global.LunarEngine = {
    jdFromDate: jdFromDate,
    jdToDate: jdToDate,
    solarToLunar: solarToLunar,
    lunarToSolar: lunarToSolar,
    canChiYear: canChiYear,
    canChiMonth: canChiMonth,
    canChiDay: canChiDay,
    canChiHour: canChiHour,
    hourChiIndex: hourChiIndex,
    solarTermForJD: solarTermForJD,
    auspiciousHours: auspiciousHours,
    isVegetarianDay: isVegetarianDay,
    daysInSolarMonth: daysInSolarMonth,
    isLeapSolarYear: isLeapSolarYear,
    tetSolarDate: tetSolarDate,
    CAN: CAN,
    CHI: CHI,
    CHI_ANIMAL_VI: CHI_ANIMAL_VI,
    CHI_ANIMAL_EN: CHI_ANIMAL_EN,
    HOUR_RANGE_LABEL: HOUR_RANGE_LABEL,
    pad2: pad2
  };

})(typeof window !== 'undefined' ? window : this);
