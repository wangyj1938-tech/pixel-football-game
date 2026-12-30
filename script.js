/* ============================================================================
   16-bit 像素足球名场面导演器 (Pixel Football Director)
   纯前端原生实现：2.5D 微俯仰像素球场 + 高清晰 16x22 球星精灵 + 真实人墙起跳/躺墙物理
   HTML5 Canvas (严格零抗锯齿) + Web Audio API + MediaRecorder
   ============================================================================ */

(() => {
  'use strict';

  /* --------------------------------------------------------------------------
     1. 常量与画布分辨率配置（升级为更高清晰度 16-bit 像素网格 -> 整数倍锐利放大）
     -------------------------------------------------------------------------- */
  const ASPECT_CONFIG = {
    '16:9': { pixW: 384, pixH: 216, scale: 4, outW: 1536, outH: 864 },
    '3:4':  { pixW: 264, pixH: 352, scale: 3, outW: 792,  outH: 1056 }
  };

  /* --------------------------------------------------------------------------
     2. 复古 5x7 像素位图字体 & 3x5 球衣背号迷你像素数字
     -------------------------------------------------------------------------- */
  const PIXEL_FONT_5X7 = {
    'A': ['01110','10001','10001','11111','10001','10001','10001'],
    'B': ['11110','10001','10001','11110','10001','10001','11110'],
    'C': ['01111','10000','10000','10000','10000','10000','01111'],
    'D': ['11110','10001','10001','10001','10001','10001','11110'],
    'E': ['11111','10000','10000','11110','10000','10000','11111'],
    'F': ['11111','10000','10000','11110','10000','10000','10000'],
    'G': ['01111','10000','10000','10111','10001','10001','01110'],
    'H': ['10001','10001','10001','11111','10001','10001','10001'],
    'I': ['01110','00100','00100','00100','00100','00100','01110'],
    'J': ['00111','00010','00010','00010','10010','10010','01100'],
    'K': ['10001','10010','10100','11000','10100','10010','10001'],
    'L': ['10000','10000','10000','10000','10000','10000','11111'],
    'M': ['10001','11011','10101','10101','10001','10001','10001'],
    'N': ['10001','11001','10101','10011','10001','10001','10001'],
    'O': ['01110','10001','10001','10001','10001','10001','01110'],
    'P': ['11110','10001','10001','11110','10000','10000','10000'],
    'Q': ['01110','10001','10001','10001','10101','10010','01101'],
    'R': ['11110','10001','10001','11110','10100','10010','10001'],
    'S': ['01111','10000','10000','01110','00001','00001','11110'],
    'T': ['11111','00100','00100','00100','00100','00100','00100'],
    'U': ['10001','10001','10001','10001','10001','10001','01110'],
    'V': ['10001','10001','10001','10001','10001','01010','00100'],
    'W': ['10001','10001','10001','10101','10101','11011','10001'],
    'X': ['10001','10001','01010','00100','01010','10001','10001'],
    'Y': ['10001','10001','01010','00100','00100','00100','00100'],
    'Z': ['11111','00001','00010','00100','01000','10000','11111'],
    '0': ['01110','10011','10101','10101','11001','10001','01110'],
    '1': ['00100','01100','00100','00100','00100','00100','01110'],
    '2': ['01110','10001','00001','00110','01000','10000','11111'],
    '3': ['11110','00001','00001','01110','00001','00001','11110'],
    '4': ['00010','00110','01010','10010','11111','00010','00010'],
    '5': ['11111','10000','11110','00001','00001','10001','01110'],
    '6': ['01110','10000','11110','10001','10001','10001','01110'],
    '7': ['11111','00001','00010','00100','01000','01000','01000'],
    '8': ['01110','10001','10001','01110','10001','10001','01110'],
    '9': ['01110','10001','10001','01111','00001','00001','01110'],
    '!': ['00100','00100','00100','00100','00100','00000','00100'],
    ':': ['00000','00100','00100','00000','00100','00100','00000'],
    '-': ['00000','00000','00000','11111','00000','00000','00000'],
    '.': ['00000','00000','00000','00000','00000','01100','01100'],
    '/': ['00001','00010','00010','00100','01000','01000','10000'],
    '+': ['00000','00100','00100','11111','00100','00100','00000'],
    '&': ['01100','10010','10100','01000','10101','10010','01101'],
    '*': ['00000','10101','01110','11111','01110','10101','00000'],
    ' ': ['00000','00000','00000','00000','00000','00000','00000']
  };

  // 球衣胸/背号 3x5 迷你像素数字
  const MINI_DIGITS = {
    '0': ['111','101','101','101','111'],
    '1': ['010','110','010','010','111'],
    '2': ['111','001','111','100','111'],
    '3': ['111','001','111','001','111'],
    '4': ['101','101','111','001','001'],
    '5': ['111','100','111','001','111'],
    '6': ['111','100','111','101','111'],
    '7': ['111','001','010','010','010'],
    '8': ['111','101','111','101','111'],
    '9': ['111','101','111','001','111']
  };

  /* --------------------------------------------------------------------------
     3. 高清晰 16x22 16-bit 像素小人精灵模板（自带五官、发色明暗与黑色描边 K）
        K: 黑色描边 | H: 头发 | h: 头发暗部 | S: 肤色 | s: 肤色阴影 | E: 眼睛
        P: 球衣主色 | p: 主色暗部 | C: 球衣副色 | T: 短裤 | t: 短裤暗部 | W: 球袜/手套 | B: 球鞋
     -------------------------------------------------------------------------- */
  const PLAYER_SPRITES = {
    idle0: [
      '.....KKKKKK.....',
      '....KHHHHHHK....',
      '....KHhhhhHK....',
      '....KSSSSSSK....',
      '....KSESSESK....',
      '....KSSSSSSK....',
      '.....KKssKK.....',
      '...KKKCCCCKKK...',
      '..KPPCPPPPCPPK..',
      '.KSPPPPPPPPPPSK.',
      '.KSSKPPPPPPKSSK.',
      '.KSSKPPPPPPKSSK.',
      '..KKKpPPPPpKKK..',
      '....KpPPPPpK....',
      '....KTTTTTTK....',
      '....KTtKKtTK....',
      '....KTK..KTK....',
      '....KSK..KSK....',
      '....KWK..KWK....',
      '....KWK..KWK....',
      '...KBBK..KBBK...',
      '...KKKK..KKKK...'
    ],
    idle1: [
      '................',
      '.....KKKKKK.....',
      '....KHHHHHHK....',
      '....KHhhhhHK....',
      '....KSSSSSSK....',
      '....KSESSESK....',
      '....KSSSSSSK....',
      '.....KKssKK.....',
      '...KKKCCCCKKK...',
      '..KPPCPPPPCPPK..',
      '.KSPPPPPPPPPPSK.',
      '.KSSKPPPPPPKSSK.',
      '..KKKpPPPPpKKK..',
      '....KpPPPPpK....',
      '....KTTTTTTK....',
      '....KTtKKtTK....',
      '....KTK..KTK....',
      '....KSK..KSK....',
      '....KWK..KWK....',
      '....KWK..KWK....',
      '...KBBK..KBBK...',
      '...KKKK..KKKK...'
    ],
    run0: [
      '.....KKKKKK.....',
      '....KHHHHHHK....',
      '....KHhhhhHK....',
      '....KSSSSSSK....',
      '....KSESSESK....',
      '....KSSSSSSK....',
      '.....KKssKK.....',
      '...KKKCCCCKKK...',
      '..KSPPPPPPPPK...',
      '.KSSKPPPPPPPSK..',
      '..KKKPPPPPPKSSK.',
      '....KpPPPPpKKK..',
      '....KTTTTTTK....',
      '...KTTK..KTTK...',
      '..KTTK....KTTK..',
      '..KSK......KSK..',
      '..KWK......KWK..',
      '..KWK.......KWK.',
      '..KBBK......KBBK',
      '..KKKK......KKKK',
      '................',
      '................'
    ],
    run1: [
      '.....KKKKKK.....',
      '....KHHHHHHK....',
      '....KHhhhhHK....',
      '....KSSSSSSK....',
      '....KSESSESK....',
      '....KSSSSSSK....',
      '.....KKssKK.....',
      '...KKKCCCCKKK...',
      '...KPPPPPPPSK...',
      '..KSPPPPPPPKSSK.',
      '.KSSKPPPPPPKKK..',
      '..KKKpPPPPpK....',
      '....KTTTTTTK....',
      '...KTTK..KTTK...',
      '...KSK....KTTK..',
      '..KWK......KSK..',
      '.KBBK......KWK..',
      '.KKKK......KBBK.',
      '...........KKKK.',
      '................',
      '................',
      '................'
    ],
    kick: [
      '.....KKKKKK.....',
      '....KHHHHHHK....',
      '....KHhhhhHK....',
      '....KSSSSSSK....',
      '....KSESSESK....',
      '....KSSSSSSK....',
      '.....KKssKK.....',
      '...KKKCCCCKKK...',
      '.KKSPPPPPPPPSKK.',
      'KSSKPPPPPPPPKSSK',
      '.KKKpPPPPPPpKKK.',
      '....KpPPPPpK....',
      '....KTTTTTTK....',
      '...KTTK.KTTKK...',
      '...KSK...KSSKK..',
      '...KWK....KWWWK.',
      '...KWK.....KBBBK',
      '..KBBK......KKKK',
      '..KKKK..........',
      '................',
      '................',
      '................'
    ],
    // 站立人墙高跃起跳拦截（双臂护胸、双腿明显收起腾空）
    wallJump: [
      '.....KKKKKK.....',
      '....KHHHHHHK....',
      '....KHhhhhHK....',
      '....KSSSSSSK....',
      '....KSESSESK....',
      '....KSSSSSSK....',
      '.....KKssKK.....',
      '...KKKCCCCKKK...',
      '..KPPPPPPPPPPK..',
      '..KPPPSSSSPPPK..',
      '..KPPPSSSSPPPK..',
      '...KKpPPPPpKK...',
      '....KTTTTTTK....',
      '...KTTK..KTTK...',
      '...KWWK..KWWK...',
      '...KBBK..KBBK...',
      '...KKKK..KKKK...',
      '................',
      '................',
      '................',
      '................',
      '................'
    ],
    // 守门员待机（戴醒目白手套，宽步下蹲）
    gkIdle0: [
      '.....KKKKKK.....',
      '....KHHHHHHK....',
      '....KSSSSSSK....',
      '....KSESSESK....',
      '....KSSSSSSK....',
      '.....KKssKK.....',
      '...KKKCCCCKKK...',
      '.KKWWPPPPPPWWKK.',
      'KWWWPPPPPPPPWWWK',
      'KWWWKPPPPPPKWWWK',
      '.KKKKpPPPPpKKKK.',
      '....KpPPPPpK....',
      '....KTTTTTTK....',
      '...KTTK..KTTK...',
      '..KTTK....KTTK..',
      '..KSK......KSK..',
      '..KWK......KWK..',
      '..KWK......KWK..',
      '.KBBK......KBBK.',
      '.KKKK......KKKK.',
      '................'
    ],
    gkIdle1: [
      '................',
      '.....KKKKKK.....',
      '....KHHHHHHK....',
      '....KSSSSSSK....',
      '....KSESSESK....',
      '....KSSSSSSK....',
      '.....KKssKK.....',
      '...KKKCCCCKKK...',
      '.KKWWPPPPPPWWKK.',
      'KWWWPPPPPPPPWWWK',
      'KWWWKPPPPPPKWWWK',
      '.KKKKpPPPPpKKKK.',
      '....KpPPPPpK....',
      '....KTTTTTTK....',
      '...KTTK..KTTK...',
      '..KTTK....KTTK..',
      '..KWK......KWK..',
      '..KWK......KWK..',
      '.KBBK......KBBK.',
      '.KKKK......KKKK.',
      '................'
    ],
    // 守门员飞身鱼跃扑救（24x10）
    gkDiveLeft: [
      '......KKKKKK............',
      '..KKKKHHHHHHKK..........',
      '.KWWWKSSSSSSPPKKKKK.....',
      'KWWWWKSESSESPPPPPPTTKK..',
      'KWWWWKCCCCPPPPPPPTTTTWK.',
      '.KKKKKpPPPPPPPPpTTTTWWBK',
      '......KKKKKKKKKKTTTWWBBK',
      '................KKKWWBBK',
      '...................KKKKK',
      '........................'
    ],
    gkDiveRight: [
      '............KKKKKK......',
      '..........KKHHHHHHKKKK..',
      '.....KKKKKPPSSSSSSKWWWK.',
      '..KKTTPPPPPPSESSESKWWWWK',
      '.KWTTTTPPPPPPPCCCCKWWWWK',
      'KBWWTTTTpPPPPPPPPpKKKKK.',
      'KBBWWTTTKKKKKKKKKK......',
      'KBBWWKKK................',
      'KKKKK...................',
      '........................'
    ],
    // 躺人墙（横躺草坪防地滚球，清晰抬头盯球，24x9）
    wallLying: [
      '..KKKKKK................',
      '.KHHHHHHKK..............',
      '.KSSESSESSKKKKKK........',
      '.KSSSSSSPPPPPPPPTTTKK...',
      'KKssCCPPPPPPPPPPTTTTWWK.',
      '.KKKKKpPPPPPPPPpTTTWWBBK',
      '...KKKKKKKKKKKKKTTTWWBBK',
      '................KKKKKKKK',
      '........................'
    ],
    wallLyingFlinch: [
      '........................',
      '.KKKKKKK................',
      'KHHHHHHSSKKKKKKK........',
      'KSSSSSSSPPPPPPPPTTTKK...',
      'KKssCCPPPPPPPPPPTTTTWWK.',
      '.KKKKKpPPPPPPPPpTTTWWBBK',
      '...KKKKKKKKKKKKKTTTWWBBK',
      '................KKKKKKKK',
      '........................'
    ],
    // -------- 8大传奇球星高清晰专属庆祝动作精灵 --------
    // 1. 阿伟：空中起跳转身 & 落地双臂下压定格
    celebSiuJump: [
      '.....KKKKKK.....',
      '....KHHHHHHK....',
      '....KHhhhhHK....',
      '....KSSSSSSK....',
      '....KSESSESK....',
      '....KSSSSSSK....',
      '.....KKssKK.....',
      '...KKKCCCCKKK...',
      '..KPPPPPPPPPPK..',
      '..KPPPSSSSPPPK..',
      '..KPPpSSSSpPPK..',
      '...KKpPPPPpKK...',
      '....KTTTTTTK....',
      '...KTTK..KTTK...',
      '...KWWK..KWWK...',
      '...KBBK..KBBK...',
      '...KKKK..KKKK...',
      '................',
      '................',
      '................',
      '................',
      '................'
    ],
    celebSiuLand: [
      '.......KKKKKK.......',
      '......KHHHHHHK......',
      '......KHhhhhHK......',
      '......KSSSSSSK......',
      '......KSESSESK......',
      '......KSSSSSSK......',
      '.......KKssKK.......',
      '.....KKKCCCCKKK.....',
      '....KPPCPPPPCPPK....',
      '...KSPPPPPPPPPPSK...',
      '..KSSKPPPPPPPPKSSK..',
      '.KSSK.KpPPPPpK.KSSK.',
      'KSSK..KpPPPPpK..KSSK',
      '.KK...KTTTTTTK...KK.',
      '.....KTTK..KTTK.....',
      '....KTTK....KTTK....',
      '...KSK........KSK...',
      '...KWK........KWK...',
      '..KWK..........KWK..',
      '.KBBK..........KBBK.',
      '.KKKK..........KKKK.',
      '....................'
    ],
    // 2. 煤老板：双手指天致敬
    celebMessiSky: [
      '.KK..........KK.',
      'KSSK........KSSK',
      'KSSK........KSSK',
      '.KSSKKKKKKKKSSK.',
      '..KSSKHHHHKSSK..',
      '..KKKHhhhhHKKK..',
      '....KSSSSSSK....',
      '....KSESSESK....',
      '....KSSSSSSK....',
      '....KKCCCCKK....',
      '...KPPPPPPPPK...',
      '...KPPPPPPPPK...',
      '...KpPPPPPPpK...',
      '....KpPPPPpK....',
      '....KTTTTTTK....',
      '....KTtKKtTK....',
      '....KTK..KTK....',
      '....KSK..KSK....',
      '....KWK..KWK....',
      '....KWK..KWK....',
      '...KBBK..KBBK...',
      '...KKKK..KKKK...',
      '................'
    ],
    // 3. 桑巴精灵：桑巴摇摆舞步
    celebSambaL: [
      '......KKKKKK......',
      '.....KHHHHHHK.....',
      '.....KHhhhhHK..KK.',
      '.KK..KSSSSSSK.KSSK',
      'KSSK.KSESSESK.KSSK',
      'KSSKKKSSSSSSKKKSSK',
      '.KKKPPCCCCPPPPKKK.',
      '...KPPPPPPPPPPK...',
      '....KpPPPPPPpK....',
      '....KpPPPPPPpK....',
      '.....KTTTTTTK.....',
      '....KTTK..KTTK....',
      '...KTTK....KTTK...',
      '..KSK.......KSK...',
      '..KWK.......KWK...',
      '.KWK........KWK...',
      '.KBBK.......KBBK..',
      '.KKKK.......KKKK..',
      '..................',
      '..................',
      '..................',
      '..................'
    ],
    celebSambaR: [
      '......KKKKKK......',
      '.....KHHHHHHK.....',
      '.KK..KHhhhhHK.....',
      'KSSK.KSSSSSSK..KK.',
      'KSSK.KSESSESK.KSSK',
      'KSSKKKSSSSSSKKKSSK',
      '.KKKPPPPCCCCPPKKK.',
      '...KPPPPPPPPPPK...',
      '....KpPPPPPPpK....',
      '....KpPPPPPPpK....',
      '.....KTTTTTTK.....',
      '....KTTK..KTTK....',
      '...KTTK....KTTK...',
      '...KSK.......KSK..',
      '...KWK.......KWK..',
      '...KWK........KWK.',
      '..KBBK.......KBBK.',
      '..KKKK.......KKKK.',
      '..................',
      '..................',
      '..................',
      '..................'
    ],
    // 4. 重炮手：张臂滑翔狂奔
    celebAirplane: [
      '.......KKKKKK.......',
      '......KHHHHHHK......',
      '......KHhhhhHK......',
      '......KSSSSSSK......',
      '......KSESSESK......',
      '......KSSSSSSK......',
      '.......KKssKK.......',
      'KKKKKKKKCCCCKKKKKKKK',
      'KSSSPPPPPPPPPPPPSSSK',
      'KSSSPPPPPPPPPPPPSSSK',
      'KKKKKKpPPPPPPpKKKKKK',
      '......KpPPPPpK......',
      '......KTTTTTTK......',
      '.....KTTK..KTTK.....',
      '....KTTK....KTTK....',
      '...KSK.......KSK....',
      '..KWK.........KWK...',
      '..KBBK........KBBK..',
      '..KKKK........KKKK..',
      '....................',
      '....................',
      '....................'
    ],
    // 5. 黄金右脚：经典双臂张开草皮滑跪
    celebKneeSlide: [
      '.......KKKKKK.......',
      '......KHHHHHHK......',
      '......KHhhhhHK......',
      '......KSSSSSSK......',
      'KK....KSESSESK....KK',
      'KSSK..KSSSSSSK..KSSK',
      '.KSSKKKCCCCCCKKKSSK.',
      '..KKKPPPPPPPPPPKKK..',
      '.....KPPPPPPPPK.....',
      '.....KpPPPPPPpK.....',
      '.....KpPPPPPPpK.....',
      '.....KTTTTTTTTK.....',
      '....KTTTTTTWWWWK....',
      '....KTTTTWWWWBBBK...',
      '.....KKKKWWWWBBBK...',
      '.........KKKKKKKK...',
      '....................',
      '....................'
    ],
    // 6. 传奇中场：优雅跃起右拳上扬致意
    celebKroosFist: [
      '...........KKK..',
      '..........KSSSK.',
      '.....KKKKKKSSK..',
      '....KHHHHHHKSSK.',
      '....KHhhhhHKSSK.',
      '....KSSSSSSKSSK.',
      '....KSESSESKPK..',
      '....KSSSSSSPPK..',
      '.....KKssKKPPK..',
      '...KKKCCCCPPPK..',
      '..KSPPPPPPPPK...',
      '.KSSKPPPPPPK....',
      '..KKKpPPPPpK....',
      '....KpPPPPpK....',
      '....KTTTTTTK....',
      '...KTTK..KTTK...',
      '...KSK....KSK...',
      '...KWK....KWK...',
      '...KWK....KWK...',
      '..KBBK....KBBK..',
      '..KKKK....KKKK..',
      '................',
      '................'
    ],
    // 7. 任意球之王：双拳捶胸咆哮
    celebChestPound0: [
      '.....KKKKKK.....',
      '....KHHHHHHK....',
      '....KHhhhhHK....',
      '....KSSSSSSK....',
      '....KSESSESK....',
      '....KSSSSSSK....',
      '.....KKssKK.....',
      '...KKKCCCCKKK...',
      '..KPPCPPPPCPPK..',
      '..KPPSSPPSSPPK..',
      '..KPPSSPPSSPPK..',
      '...KKpPPPPpKK...',
      '....KpPPPPpK....',
      '....KTTTTTTK....',
      '....KTtKKtTK....',
      '....KTK..KTK....',
      '....KSK..KSK....',
      '....KWK..KWK....',
      '....KWK..KWK....',
      '...KBBK..KBBK...',
      '...KKKK..KKKK...',
      '................'
    ],
    celebChestPound1: [
      '.....KKKKKK.....',
      '....KHHHHHHK....',
      '....KHhhhhHK....',
      '....KSSSSSSK....',
      '....KSESSESK....',
      '....KSSSSSSK....',
      '.....KKssKK.....',
      '..KKKKCCCCKKKK..',
      '.KSSKPPPPPPKSSK.',
      'KSSKPPPPPPPPKSSK',
      '.KKKpPPPPPPpKKK.',
      '....KpPPPPpK....',
      '....KTTTTTTK....',
      '...KTTK..KTTK...',
      '...KSK....KSK...',
      '...KWK....KWK...',
      '...KWK....KWK...',
      '..KBBK....KBBK..',
      '..KKKK....KKKK..',
      '................',
      '................',
      '................'
    ],
    // 8. 巴西球王：经典跃起挥右拳
    celebPelePunch: [
      '...........KKK..',
      '..........KSSSK.',
      '..........KSSSK.',
      '.....KKKKKKSSK..',
      '....KHHHHHHKSSK.',
      '....KHhhhhHKPK..',
      '....KSSSSSSPPK..',
      '....KSESSESPPK..',
      '....KSSSSSSPPK..',
      '....KKCCCCPPPK..',
      '...KSPPPPPPPK...',
      '..KSSKPPPPPPK...',
      '...KKKpPPPPpK...',
      '....KTTTTTTTK...',
      '...KTTKK.KKTTK..',
      '...KWWK...KWWK..',
      '...KBBK...KBBK..',
      '...KKKK...KKKK..',
      '................',
      '................',
      '................',
      '................',
      '................'
    ]
  };

  /* --------------------------------------------------------------------------
     3B. 8大原创致敬球星配置（版权合规脱敏别名 + 专属球衣花纹、号码与庆祝动作）
     -------------------------------------------------------------------------- */
  const LEGENDS = {
    ronaldo: {
      id: 'ronaldo',
      displayName: '阿伟',
      number: '7',
      numberColor: '#ca8a04',
      teamAbbr: 'WHT',
      kitLabel: '白金 7 号战袍',
      celebDesc: '庆祝：起跳转身霸气定格',
      homePrimary: '#f8fafc',
      homeSecondary: '#eab308',
      shortsColor: '#f8fafc',
      bootsColor: '#ef4444',
      hair: '#1a1412',
      skin: '#efc099',
      spikyHair: true,
      pattern: 'madrid',
      shout: 'BOOM!!'
    },
    messi: {
      id: 'messi',
      displayName: '煤老板',
      number: '10',
      numberColor: '#facc15',
      teamAbbr: 'RED',
      kitLabel: '红蓝间条 10 号',
      celebDesc: '庆祝：双手指天致敬',
      homePrimary: '#1d4ed8',
      homeSecondary: '#b91c1c',
      shortsColor: '#1e3a8a',
      bootsColor: '#facc15',
      hair: '#3a2618',
      skin: '#f5c7a1',
      beard: true,
      pattern: 'barca',
      shout: ''
    },
    ronaldinho: {
      id: 'ronaldinho',
      displayName: '桑巴精灵',
      number: '10',
      numberColor: '#15803d',
      teamAbbr: 'SMB',
      kitLabel: '黄绿发带 10 号',
      celebDesc: '庆祝：桑巴摇摆舞步',
      homePrimary: '#facc15',
      homeSecondary: '#16a34a',
      shortsColor: '#1d4ed8',
      bootsColor: '#f8fafc',
      hair: '#14100e',
      skin: '#c98e62',
      headband: '#f8fafc',
      longHair: true,
      pattern: 'brazil',
      shout: 'SAMBA!'
    },
    carlos: {
      id: 'carlos',
      displayName: '重炮手',
      number: '6',
      numberColor: '#15803d',
      teamAbbr: 'SMB',
      kitLabel: '黄绿重炮 6 号',
      celebDesc: '庆祝：张臂滑翔狂奔',
      homePrimary: '#f5c518',
      homeSecondary: '#1e6f3d',
      shortsColor: '#1d4ed8',
      bootsColor: '#111827',
      hair: '#2a1d16',
      skin: '#c88d60',
      buzzcut: true,
      pattern: 'brazil',
      shout: ''
    },
    beckham: {
      id: 'beckham',
      displayName: '黄金右脚',
      number: '7',
      numberColor: '#dc2626',
      teamAbbr: 'LION',
      kitLabel: '经典白红 7 号',
      celebDesc: '庆祝：双臂张开滑跪',
      homePrimary: '#f8fafc',
      homeSecondary: '#dc2626',
      shortsColor: '#1e3a8a',
      bootsColor: '#14171f',
      hair: '#ebc35b',
      skin: '#f8ccb0',
      spikyHair: true,
      pattern: 'england',
      shout: ''
    },
    kroos: {
      id: 'kroos',
      displayName: '传奇中场',
      number: '8',
      numberColor: '#111827',
      teamAbbr: 'MID',
      kitLabel: '白黑 8 号+白鞋',
      celebDesc: '庆祝：优雅跃起挥拳',
      homePrimary: '#f8fafc',
      homeSecondary: '#111827',
      accentColor: '#dc2626',
      shortsColor: '#111827',
      bootsColor: '#ffffff',
      hair: '#d9b166',
      skin: '#f9d0b4',
      pattern: 'germany',
      shout: ''
    },
    juninho: {
      id: 'juninho',
      displayName: '任意球之王',
      number: '8',
      numberColor: '#1e3a8a',
      teamAbbr: 'FK8',
      kitLabel: '白底红蓝纵条 8 号',
      celebDesc: '庆祝：双拳捶胸咆哮',
      homePrimary: '#f8fafc',
      homeSecondary: '#1d4ed8',
      accentColor: '#dc2626',
      shortsColor: '#f8fafc',
      bootsColor: '#18181b',
      hair: '#281b12',
      skin: '#ecc09a',
      pattern: 'lyon',
      shout: ''
    },
    pele: {
      id: 'pele',
      displayName: '巴西球王',
      number: '10',
      numberColor: '#14532d',
      teamAbbr: 'KING',
      kitLabel: '1970 复古黄绿 10 号',
      celebDesc: '庆祝：世纪跃起挥右拳',
      homePrimary: '#facc15',
      homeSecondary: '#15803d',
      shortsColor: '#2563eb',
      bootsColor: '#111827',
      hair: '#110d0b',
      skin: '#8d5524',
      afroHair: true,
      pattern: 'brazil',
      shout: 'KING!'
    }
  };

  // 像素足球 4 帧旋转矩阵 (7x7，更高清晰度黑白足球块)
  const BALL_FRAMES = [
    [
      '..KKK..',
      '.KWKKW.',
      'KWWWWWK',
      'KKWWKKK',
      'KWWWWWK',
      '.KWWKK.',
      '..KKK..'
    ],
    [
      '..KKK..',
      '.KWWWK.',
      'KKWKKWK',
      'KWWWWWK',
      'KWKKWWK',
      '.KWWWK.',
      '..KKK..'
    ],
    [
      '..KKK..',
      '.KKWWK.',
      'KWWWWWK',
      'KKKWWKK',
      'KWWWWWK',
      '.KWKKW.',
      '..KKK..'
    ],
    [
      '..KKK..',
      '.KWWWK.',
      'KWKKWWK',
      'KWWWWWK',
      'KKWKKWK',
      '.KWWWK.',
      '..KKK..'
    ]
  ];

  /* --------------------------------------------------------------------------
     4. 8-bit 复古 Web Audio API 合成器（同步输出至扬声器与录像音轨）
     -------------------------------------------------------------------------- */
  class RetroAudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.recordDest = null;
      this.recordGain = null;
      this.enabled = true;
      this.noiseBuffer = null;
      this.keepAliveOsc = null;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.recordGain = this.ctx.createGain();
      this.recordDest = this.ctx.createMediaStreamDestination();

      this.masterGain.gain.value = this.enabled ? 0.36 : 0;
      this.recordGain.gain.value = this.enabled ? 0.42 : 0;

      this.masterGain.connect(this.ctx.destination);
      this.recordGain.connect(this.recordDest);

      const sampleRate = this.ctx.sampleRate;
      const length = sampleRate * 2.0;
      this.noiseBuffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }

    setEnabled(flag) {
      this.enabled = Boolean(flag);
      if (this.ctx) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.setValueAtTime(this.enabled ? 0.36 : 0, now);
        this.recordGain.gain.setValueAtTime(this.enabled ? 0.42 : 0, now);
      }
    }

    connectOut(node) {
      if (!this.ctx) return;
      node.connect(this.masterGain);
      node.connect(this.recordGain);
    }

    startRecordKeepAlive() {
      this.init();
      if (!this.ctx || this.keepAliveOsc) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.frequency.value = 40;
      gain.gain.value = 0.0001;
      osc.connect(gain);
      gain.connect(this.recordDest);
      osc.start();
      this.keepAliveOsc = osc;
    }

    stopRecordKeepAlive() {
      if (this.keepAliveOsc) {
        try { this.keepAliveOsc.stop(); } catch (_) {}
        this.keepAliveOsc.disconnect();
        this.keepAliveOsc = null;
      }
    }

    getRecordStream() {
      this.init();
      return this.recordDest ? this.recordDest.stream : null;
    }

    playChargeBeep(progress, overload = false) {
      this.init();
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      const baseFreq = overload ? (880 + (Math.random() > 0.5 ? 220 : 0)) : (260 + progress * 560);
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.setValueAtTime(baseFreq * 1.12, now + 0.025);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(gain);
      this.connectOut(gain);
      osc.start(now);
      osc.stop(now + 0.06);
    }

    playKick() {
      this.init();
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;

      const bass = this.ctx.createOscillator();
      const bassGain = this.ctx.createGain();
      bass.type = 'triangle';
      bass.frequency.setValueAtTime(210, now);
      bass.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      bassGain.gain.setValueAtTime(0.85, now);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      bass.connect(bassGain);
      this.connectOut(bassGain);
      bass.start(now);
      bass.stop(now + 0.17);

      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(950, now);
      filter.Q.value = 0.8;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.55, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      noise.connect(filter);
      filter.connect(nGain);
      this.connectOut(nGain);
      noise.start(now);
      noise.stop(now + 0.12);

      const blip = this.ctx.createOscillator();
      const blipGain = this.ctx.createGain();
      blip.type = 'square';
      blip.frequency.setValueAtTime(340, now);
      blip.frequency.exponentialRampToValueAtTime(95, now + 0.06);
      blipGain.gain.setValueAtTime(0.28, now);
      blipGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      blip.connect(blipGain);
      this.connectOut(blipGain);
      blip.start(now);
      blip.stop(now + 0.07);
    }

    // 人墙封堵闷响
    playWallBlock() {
      this.init();
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.12);
      gain.gain.setValueAtTime(0.75, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(gain);
      this.connectOut(gain);
      osc.start(now);
      osc.stop(now + 0.14);

      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(650, now);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.45, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      noise.connect(lp);
      lp.connect(nGain);
      this.connectOut(nGain);
      noise.start(now);
      noise.stop(now + 0.1);
    }

    playNetSwish() {
      this.init();
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(1400, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      noise.connect(filter);
      filter.connect(gain);
      this.connectOut(gain);
      noise.start(now);
      noise.stop(now + 0.25);
    }

    playPostHit() {
      this.init();
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      [480, 745].forEach((freq) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.connect(gain);
        this.connectOut(gain);
        osc.start(now);
        osc.stop(now + 0.25);
      });
    }

    playGoalCheer() {
      this.init();
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;

      const notes = [
        { f: 523.25, t: 0.00, d: 0.11 },
        { f: 659.25, t: 0.11, d: 0.11 },
        { f: 783.99, t: 0.22, d: 0.11 },
        { f: 1046.5, t: 0.34, d: 0.22 },
        { f: 783.99, t: 0.57, d: 0.10 },
        { f: 1046.5, t: 0.68, d: 0.48 }
      ];

      notes.forEach((n) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(n.f, now + n.t);
        gain.gain.setValueAtTime(0.22, now + n.t);
        gain.gain.setValueAtTime(0.18, now + n.t + n.d * 0.7);
        gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
        osc.connect(gain);
        this.connectOut(gain);
        osc.start(now + n.t);
        osc.stop(now + n.t + n.d + 0.02);

        const bass = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();
        bass.type = 'triangle';
        bass.frequency.setValueAtTime(n.f * 0.5, now + n.t);
        bGain.gain.setValueAtTime(0.20, now + n.t);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
        bass.connect(bGain);
        this.connectOut(bGain);
        bass.start(now + n.t);
        bass.stop(now + n.t + n.d + 0.02);
      });

      const crowd = this.ctx.createBufferSource();
      crowd.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(700, now);
      bp.frequency.linearRampToValueAtTime(1250, now + 0.45);
      bp.frequency.linearRampToValueAtTime(850, now + 1.75);
      bp.Q.value = 1.2;

      const cGain = this.ctx.createGain();
      cGain.gain.setValueAtTime(0.01, now);
      cGain.gain.linearRampToValueAtTime(0.32, now + 0.25);
      cGain.gain.setValueAtTime(0.28, now + 1.1);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + 1.85);

      crowd.connect(bp);
      bp.connect(cGain);
      this.connectOut(cGain);
      crowd.start(now);
      crowd.stop(now + 1.9);
    }

    playMissSound() {
      this.init();
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const notes = [
        { f: 349.23, t: 0.00, d: 0.16 },
        { f: 329.63, t: 0.17, d: 0.16 },
        { f: 311.13, t: 0.34, d: 0.16 },
        { f: 261.63, t: 0.51, d: 0.42 }
      ];
      notes.forEach((n) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(n.f, now + n.t);
        if (n.d > 0.3) {
          osc.frequency.linearRampToValueAtTime(n.f * 0.88, now + n.t + n.d);
        }
        gain.gain.setValueAtTime(0.18, now + n.t);
        gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
        osc.connect(gain);
        this.connectOut(gain);
        osc.start(now + n.t);
        osc.stop(now + n.t + n.d + 0.02);
      });
    }
  }

  /* --------------------------------------------------------------------------
     5. 核心颜色与像素绘图原语
     -------------------------------------------------------------------------- */
  function shadeHex(hex, percent) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    let r = (num >> 16) & 0xff;
    let g = (num >> 8) & 0xff;
    let b = num & 0xff;
    const factor = 1 + percent / 100;
    r = Math.max(0, Math.min(255, Math.round(r * factor)));
    g = Math.max(0, Math.min(255, Math.round(g * factor)));
    b = Math.max(0, Math.min(255, Math.round(b * factor)));
    return `rgb(${r},${g},${b})`;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function fillPx(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawPixelLine(ctx, x0, y0, x1, y1, color, dashOn = 0, dashOff = 0, thickness = 1) {
    x0 = Math.round(x0); y0 = Math.round(y0);
    x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    let step = 0;
    const cycle = dashOn + dashOff;
    ctx.fillStyle = color;
    while (true) {
      if (!cycle || (step % cycle) < dashOn) {
        ctx.fillRect(x0, y0, thickness, thickness);
      }
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
      step++;
    }
  }

  function drawPixelArc(ctx, cx, cy, rx, ry, startRad, endRad, color) {
    ctx.fillStyle = color;
    const steps = Math.max(20, Math.round(Math.max(rx, ry) * Math.abs(endRad - startRad) * 2.4));
    let lastX = null;
    let lastY = null;
    for (let i = 0; i <= steps; i++) {
      const a = startRad + (endRad - startRad) * (i / steps);
      const px = Math.round(cx + Math.cos(a) * rx);
      const py = Math.round(cy + Math.sin(a) * ry);
      if (px !== lastX || py !== lastY) {
        ctx.fillRect(px, py, 1, 1);
        lastX = px;
        lastY = py;
      }
    }
  }

  /* --------------------------------------------------------------------------
     6. 像素字体渲染器（ASCII 位图字体 + 中文 1-bit 阈值化锐利像素）
     -------------------------------------------------------------------------- */
  const glyphCache = new Map();
  const tempGlyphCanvas = document.createElement('canvas');
  tempGlyphCanvas.width = 24;
  tempGlyphCanvas.height = 24;
  const tempGlyphCtx = tempGlyphCanvas.getContext('2d', { willReadFrequently: true });

  function getQuantizedGlyph(ch) {
    if (glyphCache.has(ch)) return glyphCache.get(ch);
    const size = 10;
    tempGlyphCtx.clearRect(0, 0, 24, 24);
    tempGlyphCtx.fillStyle = '#ffffff';
    tempGlyphCtx.font = `bold ${size}px "Microsoft YaHei", "PingFang SC", "SimHei", sans-serif`;
    tempGlyphCtx.textBaseline = 'top';
    tempGlyphCtx.fillText(ch, 0, 0);
    const w = Math.max(7, Math.min(12, Math.ceil(tempGlyphCtx.measureText(ch).width)));
    const h = 10;
    const img = tempGlyphCtx.getImageData(0, 0, w, h).data;
    const rows = [];
    for (let y = 0; y < h; y++) {
      let row = '';
      for (let x = 0; x < w; x++) {
        const alpha = img[(y * w + x) * 4 + 3];
        row += alpha >= 100 ? '1' : '0';
      }
      rows.push(row);
    }
    const result = { rows, w, h };
    glyphCache.set(ch, result);
    return result;
  }

  function measurePixelText(text, scale = 1) {
    let totalW = 0;
    const str = String(text || '');
    for (let i = 0; i < str.length; i++) {
      const ch = str[i].toUpperCase();
      if (PIXEL_FONT_5X7[ch]) {
        totalW += 6 * scale;
      } else {
        const g = getQuantizedGlyph(str[i]);
        totalW += (g.w + 1) * scale;
      }
    }
    return Math.max(0, totalW - scale);
  }

  function drawPixelText(ctx, text, x, y, color, scale = 1, shadowColor = null) {
    const str = String(text || '');
    let cursorX = Math.round(x);
    const baseY = Math.round(y);

    const renderPass = (ox, oy, fill) => {
      ctx.fillStyle = fill;
      let cx = cursorX + ox;
      for (let i = 0; i < str.length; i++) {
        const raw = str[i];
        const up = raw.toUpperCase();
        const bmp = PIXEL_FONT_5X7[up];
        if (bmp) {
          for (let r = 0; r < bmp.length; r++) {
            const line = bmp[r];
            for (let c = 0; c < line.length; c++) {
              if (line[c] === '1') {
                ctx.fillRect(cx + c * scale, baseY + oy + r * scale, scale, scale);
              }
            }
          }
          cx += 6 * scale;
        } else {
          const g = getQuantizedGlyph(raw);
          const yOff = Math.round(-1 * scale);
          for (let r = 0; r < g.rows.length; r++) {
            const line = g.rows[r];
            for (let c = 0; c < line.length; c++) {
              if (line[c] === '1') {
                ctx.fillRect(cx + c * scale, baseY + oy + yOff + r * scale, scale, scale);
              }
            }
          }
          cx += (g.w + 1) * scale;
        }
      }
    };

    if (shadowColor) {
      renderPass(scale, scale, shadowColor);
    }
    renderPass(0, 0, color);
  }

  function drawOutlinedPixelText(ctx, text, centerX, y, fillColor, outlineColor, scale = 4) {
    const w = measurePixelText(text, scale);
    const startX = Math.round(centerX - w / 2);
    const startY = Math.round(y);
    const offsets = [
      [-scale, 0], [scale, 0], [0, -scale], [0, scale],
      [-scale, -scale], [scale, -scale], [-scale, scale], [scale, scale],
      [0, scale * 2], [scale, scale * 2]
    ];
    offsets.forEach(([ox, oy]) => {
      drawPixelText(ctx, text, startX + ox, startY + oy, outlineColor, scale);
    });
    drawPixelText(ctx, text, startX, startY, fillColor, scale);
  }

  /* --------------------------------------------------------------------------
     7. 2.5D 微俯仰球场几何系统（可见球门立体高度 + 近宽远窄透视边线）
     -------------------------------------------------------------------------- */
  function getPitchGeometry(W, H, aspect) {
    const isPortrait = aspect === '3:4';
    const topStandsH = isPortrait ? 38 : 26;
    const adBoardH = 12;
    const adBoardY = topStandsH;
    const pitchTop = adBoardY + adBoardH;
    const bottomStandsH = isPortrait ? 26 : 15;
    const pitchBottom = H - bottomStandsH;

    // 立体 2.5D 球门：球门线在草坪中上部，门柱向上直立 goalHeight 像素！
    const goalHeight = isPortrait ? 23 : 22;
    const goalDepth = isPortrait ? 10 : 9;
    const goalLineY = pitchTop + goalHeight + 9;
    const crossbarY = goalLineY - goalHeight;
    const goalBackBaseY = goalLineY - goalDepth;
    const goalBackTopY = crossbarY - 5;

    const goalW = isPortrait ? 84 : 86;
    const cx = Math.floor(W / 2);
    const goalLeft = cx - Math.floor(goalW / 2);
    const goalRight = goalLeft + goalW;

    // 2.5D 透视场宽：远端(球门线)稍窄，近端(屏幕底部)稍宽
    const topMarginX = isPortrait ? 22 : 44;
    const botMarginX = isPortrait ? 8 : 16;

    // 将球场归一化坐标 (nx ∈ [-1, 1], ny ∈ [0, 1]) 映射到 2.5D 像素点
    const proj = (nx, ny) => {
      const y = goalLineY + ny * (pitchBottom - goalLineY);
      const halfW = (W / 2 - topMarginX) + ny * (topMarginX - botMarginX);
      return { x: Math.round(cx + nx * halfW), y: Math.round(y) };
    };

    const penDepthN = isPortrait ? 0.34 : 0.42;
    const sixDepthN = isPortrait ? 0.12 : 0.16;
    const penSpotN = isPortrait ? 0.23 : 0.28;

    return {
      W, H, cx, isPortrait,
      topStandsH, adBoardY, adBoardH,
      pitchTop, pitchBottom, bottomStandsH,
      goalHeight, goalDepth, goalLineY, crossbarY,
      goalBackBaseY, goalBackTopY,
      goalW, goalLeft, goalRight,
      topMarginX, botMarginX,
      marginX: topMarginX,
      penDepthN, sixDepthN, penSpotN,
      proj
    };
  }

  /* --------------------------------------------------------------------------
     8. 应用程序核心状态
     -------------------------------------------------------------------------- */
  const canvas = document.getElementById('pitchCanvas');
  const outCtx = canvas.getContext('2d', { alpha: false });
  outCtx.imageSmoothingEnabled = false;

  const pixelCanvas = document.createElement('canvas');
  const pCtx = pixelCanvas.getContext('2d', { alpha: false });
  pCtx.imageSmoothingEnabled = false;

  const audio = new RetroAudioEngine();

  /* --------------------------------------------------------------------------
     8B. 小红书小工具容器桥接层（严格按在线文档 §3 契约，含版本与能力探测降级）
     -------------------------------------------------------------------------- */
  let toastTimer = null;
  function showToast(msg, durationMs) {
    const toastEl = document.getElementById('miniToast');
    if (!toastEl) return;
    toastEl.textContent = String(msg || '');
    toastEl.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.add('hidden');
    }, durationMs || 2600);
  }

  function getMiniTool() {
    return (window.xhs && window.xhs.miniTool) ? window.xhs.miniTool : null;
  }

  function readBuildVersion(launchOptions) {
    const env = launchOptions && launchOptions.miniToolEnv;
    return Number(env && env.buildVersion) || 0;
  }

  function isClientVersionAtLeast(buildVersion, minClientVersion) {
    return Math.floor((Number(buildVersion) || 0) / 1000) >= minClientVersion;
  }

  const xhsBridge = {
    cachedBuildVersion: 0,

    async getBuildVersion() {
      if (this.cachedBuildVersion) return this.cachedBuildVersion;
      const syncVer = readBuildVersion(window.xhs && window.xhs.launchOptions);
      if (syncVer) {
        this.cachedBuildVersion = syncVer;
        return syncVer;
      }
      const mt = getMiniTool();
      if (!mt || typeof mt.getLaunchOptions !== 'function') return 0;
      try {
        const opts = await mt.getLaunchOptions();
        this.cachedBuildVersion = readBuildVersion(opts);
        return this.cachedBuildVersion;
      } catch (err) {
        return 0;
      }
    },

    // §3.11 getWindowInfo（9.49+）：自动避让小红书顶部胶囊与原生按钮
    async applyWindowAvoidance() {
      const mt = getMiniTool();
      if (!mt || typeof mt.getWindowInfo !== 'function') return;
      const ver = await this.getBuildVersion();
      if (ver && !isClientVersionAtLeast(ver, 9490)) return;
      try {
        const info = await mt.getWindowInfo();
        let topGap = 0;
        if (info && info.safeArea && typeof info.safeArea.top === 'number') {
          topGap = Math.max(topGap, info.safeArea.top);
        }
        if (info && info.menuButtons) {
          const cap = info.menuButtons.capsule;
          if (cap && typeof cap.bottom === 'number' && cap.bottom > 0) {
            topGap = Math.max(topGap, cap.bottom + 4);
          } else {
            ['back', 'me', 'share'].forEach(function (k) {
              const btn = info.menuButtons[k];
              if (btn && typeof btn.bottom === 'number' && btn.bottom > 0) {
                topGap = Math.max(topGap, btn.bottom + 4);
              }
            });
          }
        }
        if (topGap > 0) {
          document.documentElement.style.setProperty('--xhs-top-offset', Math.round(topGap) + 'px');
        }
      } catch (err) {
        // 容器不支持或旧版静默降级，沿用 CSS safe-area-inset-top
      }
    },

    // §3.13 vibrateShort（9.50+）：射门与进球触感反馈
    async vibrate(type) {
      const mt = getMiniTool();
      if (!mt || typeof mt.vibrateShort !== 'function') return;
      const ver = await this.getBuildVersion();
      if (ver && !isClientVersionAtLeast(ver, 9500)) return;
      try {
        await mt.vibrateShort({ type: type || 'medium' });
      } catch (err) {
        // 无马达或关闭振动时忽略
      }
    },

    // §3.5 writeTempFile：将 base64 data URI 写入临时文件句柄
    async writeDataUrlToTemp(dataUrl) {
      const mt = getMiniTool();
      if (!mt || typeof mt.writeTempFile !== 'function') return null;
      try {
        const res = await mt.writeTempFile({ data: dataUrl });
        return (res && res.filePath) ? res.filePath : null;
      } catch (err) {
        return null;
      }
    },

    // §3.7 Storage 本地缓存（9.46+，仅使用官方容器存储）
    async loadBestScore() {
      const mt = getMiniTool();
      if (!mt || typeof mt.getStorage !== 'function') return 0;
      const ver = await this.getBuildVersion();
      if (ver && !isClientVersionAtLeast(ver, 9460)) return 0;
      try {
        const res = await mt.getStorage({ key: 'pixel_fk_best_score' });
        if (!res || res.data === null || res.data === undefined) return 0;
        const parsed = JSON.parse(res.data);
        return Number(parsed && parsed.bestScore) || 0;
      } catch (err) {
        return 0;
      }
    },

    async saveBestScore(score) {
      const mt = getMiniTool();
      if (!mt || typeof mt.setStorage !== 'function') return false;
      const ver = await this.getBuildVersion();
      if (ver && !isClientVersionAtLeast(ver, 9460)) return false;
      try {
        const res = await mt.setStorage({
          key: 'pixel_fk_best_score',
          data: JSON.stringify({ bestScore: Number(score) || 0 })
        });
        return !!(res && res.errMsg === 'setStorage:ok');
      } catch (err) {
        return false;
      }
    }
  };

  const state = {
    aspect: '16:9',
    pixW: 384,
    pixH: 216,
    scale: 4,
    gameMode: 'director', // 'director' | 'challenge'
    mode: 'edit', // 'edit' | 'playing'
    isRecording: false,

    // 5球闯关小游戏状态
    challenge: {
      round: 0,      // 0..4
      score: 0,
      bestScore: 0,
      streak: 0,
      results: [],   // ['goal' | 'miss']
      finished: false,
      lastBonusText: ''
    },
    lastPosterDataUrl: '',
    lastVideoDataUrl: '',

    // 导演配置
    ctrlCount: 2,
    shotSpeed: 1.0,
    apexHeight: 22,     // 空中最高飞行高度 (px, 1..44)
    goalEntryHeight: 16,// 过门线高度 (px, 0..30; 球门高 22px, >22 为高出横梁!)
    showPowerBar: true,
    showScoreboard: true,
    showPlayerNames: true,
    lyingWallEnabled: false,
    audioEnabled: true,
    adText: 'PIXEL FREEKICK 16-BIT',
    activeLegend: 'carlos',
    names: {
      kicker: '重炮手',
      gk: '铁血门神',
      wall: ''
    },
    scoreboard: {
      homeName: 'SMB',
      awayName: 'BLU',
      homeScore: 0,
      awayScore: 0,
      time: '89:00'
    },
    kits: {
      homePrimary: '#f5c518',
      homeSecondary: '#1e6f3d',
      awayPrimary: '#1c4ed8',
      awaySecondary: '#f8fafc',
      gkPrimary: '#e11d48',
      gkSecondary: '#111827'
    },

    // 场景实体
    kicker: { x: 200, y: 180, hair: '#2a1d16' },
    gk: { x: 176, y: 74, hair: '#3b2416' },
    wall: [], // [{ x, y, hair, lying: boolean }]
    ctrl1: { x: 300, y: 145 },
    ctrl2: { x: 285, y: 92 },
    target: { x: 224, y: 62 },

    // 交互状态
    dragItem: null,
    hoverItem: null,

    // 环境与粒子
    crowdTop: [],
    crowdBottom: [],
    turfTufts: [],
    confetti: [],
    sparks: [],
    dust: [],

    // 动画时间轴
    globalTime: 0,
    anim: {
      elapsed: 0,
      phase: 'idle',
      chargeVal: 0,
      overload: false,
      lastBeepStep: -1,
      runStartPos: { x: 192, y: 188 },
      kickerPos: { x: 200, y: 180 },
      kickerZ: 0,
      kickerFrame: 'idle0',
      celebShoutText: '',
      celebStepSpawned: -1,
      gkPos: { x: 176, y: 74 },
      gkState: 'idle',
      wallJumpZ: 0,
      wallPeakRawF: 0.45,
      ballPos: { x: 200, y: 172, z: 0 },
      ballSpin: 0,
      flightProgress: 0,
      flightDuration: 0.95,
      trailPoints: [],
      outcome: 'goal',
      outcomeReason: 'goal',
      goalCrossU: 1,
      goalCrossX: 192,
      goalCrossZ: 14,
      stopU: 1,
      stopZ: 14,
      blockerPos: null,
      reboundVel: null,
      reboundVz: 0,
      netShake: 0,
      netImpactX: 192,
      netImpactZ: 14,
      screenShake: 0,
      resultTimer: 0,
      scoreIncremented: false,
      kickSoundPlayed: false,
      resultSoundPlayed: false,
      lut: []
    }
  };

  const HAIR_COLORS = ['#1d120b', '#3a2214', '#141414', '#634123', '#8a5a2b', '#2b1d14'];

  /* --------------------------------------------------------------------------
     9. 观众席与草皮纹理初始化
     -------------------------------------------------------------------------- */
  function rebuildEnvironmentDecor() {
    const geom = getPitchGeometry(state.pixW, state.pixH, state.aspect);
    const crowdColors = [
      '#ef4444', '#facc15', '#3b82f6', '#22c55e', '#f8fafc',
      '#f97316', '#a855f7', '#ec4899', '#38bdf8', '#94a3b8'
    ];
    const skinColors = ['#f5c29b', '#e0a278', '#c6865c', '#ffd7ba'];

    state.crowdTop = [];
    const topRows = geom.isPortrait ? 5 : 4;
    for (let r = 0; r < topRows; r++) {
      const y = 3 + r * 6;
      for (let x = 2; x < geom.W - 3; x += 5) {
        if ((x * 7 + r * 13) % 11 === 0) continue;
        state.crowdTop.push({
          x: x + ((r % 2) * 2),
          y,
          shirt: crowdColors[(x * 3 + r * 7) % crowdColors.length],
          skin: skinColors[(x + r) % skinColors.length],
          phase: (x * 0.37 + r * 1.1) % (Math.PI * 2),
          hasFlag: (x + r * 5) % 27 === 0
        });
      }
    }

    state.crowdBottom = [];
    const botRows = geom.isPortrait ? 3 : 2;
    for (let r = 0; r < botRows; r++) {
      const y = geom.pitchBottom + 3 + r * 6;
      for (let x = 3; x < geom.W - 4; x += 5) {
        state.crowdBottom.push({
          x: x + ((r % 2) * 2),
          y,
          shirt: crowdColors[(x * 5 + r * 11) % crowdColors.length],
          skin: skinColors[(x + r * 2) % skinColors.length],
          phase: (x * 0.43 + r) % (Math.PI * 2)
        });
      }
    }

    state.turfTufts = [];
    for (let i = 0; i < 48; i++) {
      const tx = 14 + ((i * 83) % (geom.W - 28));
      const ty = geom.goalLineY + 6 + ((i * 53) % Math.max(24, geom.pitchBottom - geom.goalLineY - 14));
      state.turfTufts.push({ x: tx, y: ty, dark: i % 2 === 0 });
    }
  }

  /* --------------------------------------------------------------------------
     10. 3D 贝塞尔曲线、真实高度剖面 & 站立/躺人墙/横梁/门柱/门将物理判定
     -------------------------------------------------------------------------- */
  function getBallStartPoint() {
    return {
      x: Math.round(state.kicker.x + 2),
      y: Math.round(state.kicker.y - 7)
    };
  }

  function evalBezierPoint(t, p0, c1, c2, end, ctrlCount) {
    const mt = 1 - t;
    if (ctrlCount === 1) {
      return {
        x: mt * mt * p0.x + 2 * mt * t * c1.x + t * t * end.x,
        y: mt * mt * p0.y + 2 * mt * t * c1.y + t * t * end.y
      };
    }
    return {
      x: mt * mt * mt * p0.x + 3 * mt * mt * t * c1.x + 3 * mt * t * t * c2.x + t * t * t * end.x,
      y: mt * mt * mt * p0.y + 3 * mt * mt * t * c1.y + 3 * mt * t * t * c2.y + t * t * t * end.y
    };
  }

  function buildBezierLUT(samples = 160) {
    const p0 = getBallStartPoint();
    const pts = [];
    let totalLen = 0;
    let prev = p0;
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const pt = evalBezierPoint(t, p0, state.ctrl1, state.ctrl2, state.target, state.ctrlCount);
      if (i > 0) {
        totalLen += Math.hypot(pt.x - prev.x, pt.y - prev.y);
      }
      pts.push({ t, x: pt.x, y: pt.y, len: totalLen });
      prev = pt;
    }
    const maxLen = Math.max(1, totalLen);
    for (let i = 0; i < pts.length; i++) {
      pts[i].u = pts[i].len / maxLen;
    }
    return { pts, totalLen: maxLen };
  }

  function sampleLUT(lut, u) {
    const pts = lut.pts;
    if (!pts || pts.length === 0) return { x: 0, y: 0 };
    const clamped = clamp(u, 0, 1);
    let lo = 0;
    let hi = pts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (pts[mid].u < clamped) lo = mid + 1;
      else hi = mid;
    }
    const i = Math.max(1, lo);
    const a = pts[i - 1];
    const b = pts[i];
    const span = Math.max(1e-6, b.u - a.u);
    const f = clamp((clamped - a.u) / span, 0, 1);
    return {
      x: a.x + (b.x - a.x) * f,
      y: a.y + (b.y - a.y) * f
    };
  }

  // 计算球在曲线进度 u ∈ [0, 1] 时的真实飞行高度 z (单位：像素)
  // 二次贝塞尔高度剖面：起点 z=0 -> 弧顶最高 apexHeight -> 过门线高度 goalEntryHeight
  function evalBallHeight(u, crossU = 0.92) {
    const cu = Math.max(0.25, crossU);
    const s = clamp(u / cu, 0, 1.15);
    const hEnd = state.goalEntryHeight;
    // 确保弧顶高度至少不低于终点高度
    const hApex = Math.max(state.apexHeight, hEnd + (state.apexHeight <= 4 ? 0 : 2));
    // 用二次贝塞尔控制高度 hCtrl 让曲线在 s ≈ 0.5 处精准达到 hApex
    const hCtrl = Math.max(0, 2 * hApex - 0.5 * hEnd);

    if (s <= 1) {
      const ms = 1 - s;
      return Math.max(0, 2 * ms * s * hCtrl + s * s * hEnd);
    }
    // 过门线后微微下坠（若进门）或继续滑翔
    const after = s - 1;
    return Math.max(0, hEnd - after * 18);
  }

  // 获取曲线上用于拖拽调节高度的「H 弧顶手柄」屏幕坐标
  function getApexHandlePos(lut, crossU) {
    const uApex = Math.min(0.55, Math.max(0.25, crossU * 0.52));
    const ground = sampleLUT(lut, uApex);
    const z = evalBallHeight(uApex, crossU);
    return {
      u: uApex,
      groundX: ground.x,
      groundY: ground.y,
      x: ground.x,
      y: ground.y - z,
      z
    };
  }

  // 估算站立人墙起跳峰值出现的曲线进度 u（确保人墙正好在球临近时跳到最高点！）
  function computeWallTimingU(lut) {
    const standing = state.wall.filter((p) => !p.lying);
    if (standing.length === 0) return 0.42;
    const avgY = standing.reduce((s, p) => s + p.y, 0) / standing.length;
    let bestU = 0.42;
    let bestDiff = 1e9;
    for (let i = 0; i < lut.pts.length; i++) {
      const d = Math.abs(lut.pts[i].y - avgY);
      if (d < bestDiff) {
        bestDiff = d;
        bestU = lut.pts[i].u;
      }
    }
    return clamp(bestU, 0.16, 0.78);
  }

  // 给定曲线进度 u 与人墙起跳时机 wallPeakU，计算站立人墙实时离地高度 (0 ~ 12px)
  function evalWallJumpAtU(u, wallPeakU) {
    const halfSpan = 0.24;
    const rel = (u - wallPeakU) / halfSpan;
    if (rel <= -1 || rel >= 1) return 0;
    return Math.cos(rel * Math.PI * 0.5) * 12;
  }

  // 完整 3D 射门结果物理分析（人墙站立拦截 + 躺人墙拦截 + 横梁/门柱/高射炮 + 门将扑救）
  function analyzeShotOutcome() {
    const geom = getPitchGeometry(state.pixW, state.pixH, state.aspect);
    const lut = buildBezierLUT(160);
    const pts = lut.pts;

    // 1. 先求过门线位置 crossU / crossX
    let crossIdx = -1;
    let crossX = state.target.x;
    let crossU = 1;
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      if (prev.y > geom.goalLineY && curr.y <= geom.goalLineY) {
        const frac = (prev.y - geom.goalLineY) / Math.max(0.0001, prev.y - curr.y);
        crossX = prev.x + (curr.x - prev.x) * frac;
        crossU = prev.u + (curr.u - prev.u) * frac;
        crossIdx = i;
        break;
      }
    }

    const wallPeakU = computeWallTimingU(lut);

    // 2. 逐点检测是否被【站立人墙】或【躺人墙】真实拦截！
    //    - 站立人墙起跳时：脚离地约 wallJumpZ * 0.65，头顶高达 wallJumpZ + 17
    //      -> 低平贴地斩 (z < 5.5) 可从起跳人墙脚下穿过！
    //      -> 中等高度直撞人墙身体 (z ∈ [footZ, headZ]) 会被真实挡出！
    //      -> 高弧线 (z > headZ) 或侧向绕墙 (|dx| > 6.5) 可成功越过！
    //    - 躺人墙紧贴草皮：横向覆盖宽 (|dx| <= 11.5)，高度覆盖 z ∈ [0, 6.8]，专门拦截贴地斩！
    for (let i = 4; i < pts.length; i++) {
      const pt = pts[i];
      if (crossIdx !== -1 && pt.u > crossU) break;
      const z = evalBallHeight(pt.u, crossU);
      const wJump = evalWallJumpAtU(pt.u, wallPeakU);

      for (let w = 0; w < state.wall.length; w++) {
        const def = state.wall[w];
        if (def.lying) {
          const dx = Math.abs(pt.x - def.x);
          const dy = Math.abs(pt.y - def.y);
          if (dx <= 11.5 && dy <= 5.5 && z <= 6.8) {
            return {
              lut, wallPeakU,
              outcome: 'miss',
              reason: 'wall_lying',
              crossX, crossU,
              crossZ: evalBallHeight(crossU, crossU),
              stopU: pt.u,
              stopZ: z,
              blockerPos: { x: def.x, y: def.y }
            };
          }
        } else {
          const dx = Math.abs(pt.x - def.x);
          const dy = Math.abs(pt.y - def.y);
          const footZ = wJump > 2 ? (wJump * 0.62) : 0; // 起跳时脚底留出贴地空隙！
          const headZ = 16.5 + wJump * 0.95;             // 起跳时最高头顶拦截高度 (~28px)
          if (dx <= 6.5 && dy <= 5.5 && z >= footZ && z <= headZ) {
            return {
              lut, wallPeakU,
              outcome: 'miss',
              reason: 'wall_standing',
              crossX, crossU,
              crossZ: evalBallHeight(crossU, crossU),
              stopU: pt.u,
              stopZ: z,
              blockerPos: { x: def.x, y: def.y }
            };
          }
        }
      }
    }

    // 3. 未越过球门线
    if (crossIdx === -1) {
      return {
        lut, wallPeakU,
        outcome: 'miss',
        reason: 'short',
        crossX: state.target.x,
        crossU: 1,
        crossZ: evalBallHeight(1, 1),
        stopU: 1,
        stopZ: evalBallHeight(1, 1)
      };
    }

    const crossZ = evalBallHeight(crossU, crossU);
    const goalH = geom.goalHeight;

    // 4. 在左右门柱范围内判定：高出横梁 / 击中横梁 / 击中门柱 / 门将封堵 / 进球！
    const withinPostsOuter = crossX >= geom.goalLeft - 2.5 && crossX <= geom.goalRight + 2.5;
    if (withinPostsOuter) {
      // 明显高出横梁 -> 高射炮打飞
      if (crossZ > goalH + 1.8) {
        return {
          lut, wallPeakU,
          outcome: 'miss',
          reason: 'overbar',
          crossX, crossU, crossZ,
          stopU: 1,
          stopZ: evalBallHeight(1, crossU)
        };
      }

      // 擦中横梁 -> 击中横梁弹出
      if (crossZ >= goalH - 2.2 && crossZ <= goalH + 1.8) {
        return {
          lut, wallPeakU,
          outcome: 'miss',
          reason: 'crossbar',
          crossX, crossU, crossZ: goalH,
          stopU: crossU,
          stopZ: goalH
        };
      }

      // 击中左右门柱
      if (Math.abs(crossX - geom.goalLeft) <= 3 || Math.abs(crossX - geom.goalRight) <= 3) {
        return {
          lut, wallPeakU,
          outcome: 'miss',
          reason: 'post',
          crossX, crossU, crossZ,
          stopU: crossU,
          stopZ: crossZ
        };
      }

      // 门将直接站在射门线路上且高度可触及 -> 门将神扑
      const gkDist = Math.abs(state.gk.x - crossX);
      const gkOnLine = Math.abs(state.gk.y - geom.goalLineY) <= 22;
      if (gkOnLine && gkDist <= 7.5 && crossZ <= goalH - 3) {
        return {
          lut, wallPeakU,
          outcome: 'miss',
          reason: 'saved',
          crossX, crossU, crossZ,
          stopU: Math.max(0.1, crossU - 0.025),
          stopZ: crossZ
        };
      }

      // 成功入网！计算入网后网停球位置
      let netStopU = 1;
      for (let i = crossIdx; i < pts.length; i++) {
        if (pts[i].y <= geom.goalBackBaseY + 2) {
          netStopU = pts[i].u;
          break;
        }
      }

      return {
        lut, wallPeakU,
        outcome: 'goal',
        reason: 'goal',
        crossX, crossU, crossZ,
        stopU: netStopU,
        stopZ: clamp(crossZ * 0.85, 2, goalH - 3)
      };
    }

    // 偏出球门两侧
    return {
      lut, wallPeakU,
      outcome: 'miss',
      reason: 'wide',
      crossX, crossU, crossZ,
      stopU: 1,
      stopZ: evalBallHeight(1, crossU)
    };
  }

  function updateOutcomeBadge() {
    const badge = document.getElementById('outcomeHint');
    if (!badge) return;

    // 5球闯关模式下隐藏剧透结果，保留悬念与挑战感！
    if (state.gameMode === 'challenge') {
      badge.className = 'outcome-hint goal';
      badge.textContent = `闯关提示：拖拽弧线与 H 高度后起脚射门！`;
      return;
    }

    const info = analyzeShotOutcome();
    if (info.outcome === 'goal') {
      badge.className = 'outcome-hint goal';
      const heightTag = info.crossZ <= 5 ? '贴地低角' : info.crossZ >= 14 ? '挂死角顶网' : '中路入网';
      badge.textContent = `预计轨迹：进球 · ${heightTag} (GOAL!!)`;
    } else {
      badge.className = 'outcome-hint miss';
      const map = {
        wall_standing: '被站立人墙挡出 (MISS!)',
        wall_lying: '被躺人墙拦截 (MISS!)',
        crossbar: '击中横梁弹出 (MISS!)',
        overbar: '高射炮打飞 (MISS!)',
        post: '击中门柱弹出 (MISS!)',
        saved: '门将封堵扑出 (MISS!)',
        short: '未过门线 (MISS!)',
        wide: '射门偏出 (MISS!)'
      };
      badge.textContent = `预计轨迹：${map[info.reason] || '射门偏出 (MISS!)'}`;
    }
  }

  /* --------------------------------------------------------------------------
     11. 经典名场面预设 & 传奇球星切换
     -------------------------------------------------------------------------- */
  function applyPreset(name) {
    const geom = getPitchGeometry(state.pixW, state.pixH, state.aspect);
    const cx = geom.cx;
    const gl = geom.goalLineY;
    const pb = geom.pitchBottom;
    const spanY = pb - gl;

    const makeWall = (baseX, baseY, count) => {
      const arr = [];
      const spacing = 14;
      const startX = baseX - ((count - 1) * spacing) / 2;
      for (let i = 0; i < count; i++) {
        arr.push({
          x: Math.round(startX + i * spacing),
          y: Math.round(baseY),
          hair: HAIR_COLORS[i % HAIR_COLORS.length],
          lying: false
        });
      }
      return arr;
    };

    if (name === 'carlos') {
      // 重炮手：超宽外脚背大弧线绕过人墙直挂右侧死角
      state.ctrlCount = 2;
      state.shotSpeed = 1.1;
      state.apexHeight = 20;
      state.goalEntryHeight = 14;
      state.kicker = { x: Math.round(cx + 8), y: Math.round(gl + spanY * 0.84), hair: LEGENDS.carlos.hair };
      state.gk = { x: Math.round(cx - 16), y: Math.round(gl + 10), hair: '#3b2416' };
      state.wall = makeWall(cx + 18, gl + spanY * 0.45, 4);
      state.ctrl1 = { x: Math.round(cx + (geom.isPortrait ? 94 : 118)), y: Math.round(gl + spanY * 0.58) };
      state.ctrl2 = { x: Math.round(cx + (geom.isPortrait ? 84 : 102)), y: Math.round(gl + spanY * 0.16) };
      state.target = { x: Math.round(geom.goalRight - 11), y: Math.round(geom.goalBackBaseY + 3) };
      state.kits = {
        homePrimary: LEGENDS.carlos.homePrimary, homeSecondary: LEGENDS.carlos.homeSecondary,
        awayPrimary: '#1c4ed8', awaySecondary: '#f8fafc',
        gkPrimary: '#e11d48', gkSecondary: '#111827'
      };
      state.activeLegend = 'carlos';
      state.names.kicker = LEGENDS.carlos.displayName;
      state.names.gk = '铁血门神';
      state.scoreboard = { homeName: 'SMB', awayName: 'BLU', homeScore: 0, awayScore: 0, time: '89:00' };
    } else if (name === 'beckham') {
      // 黄金圆月弯刀：左弧线高抛越过人墙直挂左上顶角死角
      state.ctrlCount = 2;
      state.shotSpeed = 1.0;
      state.apexHeight = 29;
      state.goalEntryHeight = 17;
      state.kicker = { x: Math.round(cx - 22), y: Math.round(gl + spanY * 0.82), hair: LEGENDS.beckham.hair };
      state.gk = { x: Math.round(cx + 15), y: Math.round(gl + 10), hair: '#1d1510' };
      state.wall = makeWall(cx - 18, gl + spanY * 0.44, 4);
      state.ctrl1 = { x: Math.round(cx - (geom.isPortrait ? 84 : 104)), y: Math.round(gl + spanY * 0.54) };
      state.ctrl2 = { x: Math.round(cx - (geom.isPortrait ? 66 : 78)), y: Math.round(gl + spanY * 0.14) };
      state.target = { x: Math.round(geom.goalLeft + 11), y: Math.round(geom.goalBackBaseY + 3) };
      state.kits = {
        homePrimary: LEGENDS.beckham.homePrimary, homeSecondary: LEGENDS.beckham.homeSecondary,
        awayPrimary: '#2563eb', awaySecondary: '#ffffff',
        gkPrimary: '#16a34a', gkSecondary: '#0f172a'
      };
      state.activeLegend = 'beckham';
      state.names.kicker = LEGENDS.beckham.displayName;
      state.names.gk = '飞跃门将';
      state.scoreboard = { homeName: 'LION', awayName: 'DEF', homeScore: 1, awayScore: 2, time: '90+3' };
    } else if (name === 'curler') {
      // 煤老板越墙兜射死角（也可一键切「贴地斩」体验钻起跳人墙！）
      state.ctrlCount = 1;
      state.shotSpeed = 1.0;
      state.apexHeight = 30;
      state.goalEntryHeight = 16;
      state.kicker = { x: Math.round(cx + (geom.isPortrait ? 30 : 42)), y: Math.round(gl + spanY * 0.78), hair: LEGENDS.messi.hair };
      state.gk = { x: Math.round(cx - 16), y: Math.round(gl + 10), hair: '#1c1917' };
      state.wall = makeWall(cx + 22, gl + spanY * 0.44, 4);
      state.ctrl1 = { x: Math.round(cx + 52), y: Math.round(gl + spanY * 0.34) };
      state.ctrl2 = { x: Math.round(cx + 38), y: Math.round(gl + spanY * 0.18) };
      state.target = { x: Math.round(geom.goalRight - 11), y: Math.round(geom.goalBackBaseY + 3) };
      state.kits = {
        homePrimary: LEGENDS.messi.homePrimary, homeSecondary: LEGENDS.messi.homeSecondary,
        awayPrimary: '#f8fafc', awaySecondary: '#0f172a',
        gkPrimary: '#f59e0b', gkSecondary: '#111827'
      };
      state.activeLegend = 'messi';
      state.names.kicker = LEGENDS.messi.displayName;
      state.names.gk = '门线守护';
      state.scoreboard = { homeName: 'RED', awayName: 'WHT', homeScore: 2, awayScore: 2, time: '89:12' };
    } else if (name === 'miss') {
      // 高射炮打飞横梁
      state.ctrlCount = 2;
      state.shotSpeed = 1.1;
      state.apexHeight = 38;
      state.goalEntryHeight = 28;
      const fallbackLeg = LEGENDS[state.activeLegend];
      state.kicker = { x: Math.round(cx - 6), y: Math.round(gl + spanY * 0.82), hair: (fallbackLeg && fallbackLeg.hair) || '#2c1b10' };
      state.gk = { x: Math.round(cx + 4), y: Math.round(gl + 10), hair: '#18181b' };
      state.wall = makeWall(cx + 4, gl + spanY * 0.45, 4);
      state.ctrl1 = { x: Math.round(cx + 68), y: Math.round(gl + spanY * 0.56) };
      state.ctrl2 = { x: Math.round(cx + 50), y: Math.round(gl + spanY * 0.18) };
      state.target = { x: Math.round(cx + 10), y: Math.round(geom.goalBackBaseY + 2) };
    }

    if (state.lyingWallEnabled) {
      ensureLyingDefender(true);
    }

    syncControlsFromState();
    resetAnimToEdit();
    updateOutcomeBadge();
  }

  function applyLegend(legendId) {
    const leg = LEGENDS[legendId];
    if (!leg) return;
    state.activeLegend = legendId;
    state.kits.homePrimary = leg.homePrimary;
    state.kits.homeSecondary = leg.homeSecondary;
    state.kicker.hair = leg.hair;
    state.names.kicker = leg.displayName;
    state.scoreboard.homeName = leg.teamAbbr;
    syncControlsFromState();
  }

  function ensureLyingDefender(enable) {
    const existingIdx = state.wall.findIndex((p) => p.lying);
    if (enable) {
      if (existingIdx !== -1) return;
      const geom = getPitchGeometry(state.pixW, state.pixH, state.aspect);
      const standing = state.wall.filter((p) => !p.lying);
      let lx = geom.cx;
      let ly = Math.round(geom.goalLineY + 52);
      if (standing.length > 0) {
        lx = Math.round(standing.reduce((acc, p) => acc + p.x, 0) / standing.length);
        ly = Math.round(standing.reduce((acc, p) => acc + p.y, 0) / standing.length) - 8;
      }
      state.wall.push({
        x: clamp(lx, geom.marginX + 14, state.pixW - geom.marginX - 14),
        y: clamp(ly, geom.goalLineY + 14, geom.pitchBottom - 10),
        hair: '#1e130c',
        lying: true
      });
    } else {
      if (state.wall.length === 1 && state.wall[0].lying) {
        state.wall[0].lying = false;
      } else {
        state.wall = state.wall.filter((p) => !p.lying);
      }
    }
    updateOutcomeBadge();
  }

  function setAspect(aspect) {
    if (state.mode === 'playing' || state.isRecording) return;
    const oldW = state.pixW;
    const oldH = state.pixH;
    const cfg = ASPECT_CONFIG[aspect];
    if (!cfg) return;

    state.aspect = aspect;
    state.pixW = cfg.pixW;
    state.pixH = cfg.pixH;
    state.scale = cfg.scale;

    pixelCanvas.width = cfg.pixW;
    pixelCanvas.height = cfg.pixH;
    pCtx.imageSmoothingEnabled = false;

    canvas.width = cfg.outW;
    canvas.height = cfg.outH;
    outCtx.imageSmoothingEnabled = false;

    const vp = document.getElementById('canvasViewport');
    vp.classList.toggle('ratio-16-9', aspect === '16:9');
    vp.classList.toggle('ratio-3-4', aspect === '3:4');

    const rx = cfg.pixW / oldW;
    const ry = cfg.pixH / oldH;
    const geom = getPitchGeometry(cfg.pixW, cfg.pixH, aspect);

    const remap = (pt, minY, maxY) => {
      pt.x = Math.round(clamp(pt.x * rx, 16, cfg.pixW - 16));
      pt.y = Math.round(clamp(pt.y * ry, minY, maxY));
    };

    remap(state.kicker, geom.goalLineY + 24, geom.pitchBottom - 6);
    remap(state.gk, geom.goalLineY + 4, geom.goalLineY + 38);
    state.wall.forEach((p) => remap(p, geom.goalLineY + 14, geom.pitchBottom - 10));
    remap(state.ctrl1, geom.pitchTop + 4, geom.pitchBottom - 4);
    remap(state.ctrl2, geom.pitchTop + 4, geom.pitchBottom - 4);
    remap(state.target, geom.goalBackBaseY + 2, geom.pitchBottom - 8);

    rebuildEnvironmentDecor();
    resetAnimToEdit();
    updateOutcomeBadge();
  }

  /* --------------------------------------------------------------------------
     12. 高清晰 16x22 精灵绘制（含五官、专属球衣花纹、球衣号码与头饰）
     -------------------------------------------------------------------------- */
  function drawMiniJerseyNumber(ctx, numStr, centerX, topY, color) {
    const str = String(numStr || '');
    if (!str) return;
    const totalW = str.length * 4 - 1;
    let sx = Math.round(centerX - totalW / 2);
    const sy = Math.round(topY);
    ctx.fillStyle = color;
    for (let i = 0; i < str.length; i++) {
      const bmp = MINI_DIGITS[str[i]];
      if (!bmp) continue;
      for (let r = 0; r < bmp.length; r++) {
        for (let c = 0; c < bmp[r].length; c++) {
          if (bmp[r][c] === '1') {
            ctx.fillRect(sx + c, sy + r, 1, 1);
          }
        }
      }
      sx += 4;
    }
  }

  function drawSpriteMatrix(ctx, matrix, centerX, footY, palette, z = 0, style = null) {
    const rows = matrix.length;
    const cols = matrix[0].length;
    const x0 = Math.round(centerX - cols / 2);
    const y0 = Math.round(footY - rows - z);

    // 地面投影（始终贴地，起跳越高投影越小越淡，直观体现离地高度！）
    const shadowScale = z > 1 ? Math.max(0.45, 0.72 - z * 0.02) : 0.76;
    const shadowW = Math.max(5, Math.round(cols * shadowScale));
    const shadowAlpha = z > 1 ? Math.max(0.24, 0.48 - z * 0.015) : 0.48;
    fillPx(ctx, Math.round(centerX - shadowW / 2), Math.round(footY - 2), shadowW, 3, `rgba(7, 24, 11, ${shadowAlpha.toFixed(2)})`);

    let headRow = -1;
    let torsoTop = -1;
    for (let r = 0; r < rows; r++) {
      if (headRow === -1 && matrix[r].indexOf('H') !== -1) headRow = r;
      if (torsoTop === -1 && (matrix[r].indexOf('P') !== -1 || matrix[r].indexOf('C') !== -1)) torsoTop = r;
    }

    const pattern = style ? style.pattern : null;
    const midCol = Math.floor(cols / 2);

    for (let r = 0; r < rows; r++) {
      const line = matrix[r];
      for (let c = 0; c < cols; c++) {
        const ch = line[c];
        if (ch === '.') continue;
        let col = palette[ch];
        if (!col) continue;

        // 传奇球星专属球衣花纹
        if (pattern && (ch === 'P' || ch === 'p')) {
          if (pattern === 'barca') {
            // 巴萨经典红蓝竖间条
            col = (Math.floor((c - (midCol - 4)) / 2) % 2 === 0) ? palette.P : palette.C;
          } else if (pattern === 'lyon') {
            // 里昂左胸标志性红蓝双纵条
            if (c === midCol - 2) col = style.accentColor || '#dc2626';
            else if (c === midCol - 1) col = palette.C;
          } else if (pattern === 'germany') {
            // 德国队胸前黑-红-金复古横带
            if (torsoTop !== -1) {
              if (r === torsoTop + 1) col = palette.C;
              else if (r === torsoTop + 2) col = style.accentColor || '#dc2626';
            }
          } else if (pattern === 'madrid') {
            // 皇马白金肩线与袖口金边
            if (torsoTop !== -1 && (r === torsoTop + 1) && (c <= midCol - 3 || c >= midCol + 2)) {
              col = palette.C;
            }
          } else if (pattern === 'england') {
            // 英格兰红肩带与领饰
            if (torsoTop !== -1 && r === torsoTop + 1 && (c <= midCol - 3 || c >= midCol + 2)) {
              col = palette.C;
            }
          }
        }

        // 重炮手标志性圆寸造型
        if (style && style.buzzcut && (ch === 'H' || ch === 'h') && headRow !== -1) {
          if (r === headRow + 1 || (r === headRow && (c <= midCol - 3 || c >= midCol + 2))) {
            col = palette.S;
          }
        }
        // 煤老板胡须细节（下颌深棕像素）
        if (style && style.beard && ch === 'S' && headRow !== -1 && r === headRow + 4 && c >= midCol - 2 && c <= midCol + 1) {
          col = '#4a2e19';
        }

        ctx.fillStyle = col;
        ctx.fillRect(x0 + c, y0 + r, 1, 1);
      }
    }

    // 标志性发型与头饰增强（一眼认出球星是谁！）
    if (style && headRow !== -1) {
      if (style.spikyHair) {
        // 阿伟 / 黄金右脚立体碎发轮廓
        fillPx(ctx, x0 + midCol - 2, y0 + headRow - 1, 1, 1, palette.H);
        fillPx(ctx, x0 + midCol, y0 + headRow - 1, 2, 1, palette.H);
      }
      if (style.afroHair) {
        // 巴西球王复古蓬松卷发轮廓
        fillPx(ctx, x0 + midCol - 3, y0 + headRow - 1, 6, 1, palette.H);
        fillPx(ctx, x0 + midCol - 4, y0 + headRow, 1, 2, palette.H);
        fillPx(ctx, x0 + midCol + 3, y0 + headRow, 1, 2, palette.H);
      }
      if (style.headband) {
        // 桑巴精灵标志性白色发带 + 飘逸黑色长卷发
        fillPx(ctx, x0 + midCol - 3, y0 + headRow + 1, 6, 1, style.headband);
      }
      if (style.longHair) {
        const sway = Math.floor(state.globalTime * 6) % 2;
        fillPx(ctx, x0 + midCol - 4, y0 + headRow + 1, 1, 5 + sway, palette.H);
        fillPx(ctx, x0 + midCol + 3, y0 + headRow + 1, 1, 5 + (1 - sway), palette.H);
        fillPx(ctx, x0 + midCol - 5, y0 + headRow + 3 + sway, 1, 2, palette.H);
        fillPx(ctx, x0 + midCol + 4, y0 + headRow + 3 + (1 - sway), 1, 2, palette.H);
      }
    }

    // 在胸前/背上绘制清晰 3x5 像素球衣号码（7 / 10 / 6 / 8）
    if (style && style.number && torsoTop !== -1 && rows >= 18) {
      drawMiniJerseyNumber(ctx, style.number, centerX, y0 + torsoTop + 2, style.numberColor || '#ffffff');
    }
  }

  function makeKitPalette(primary, secondary, hairColor, isGK = false, legendStyle = null) {
    const skin = (legendStyle && legendStyle.skin) || '#f5c29b';
    const shorts = (legendStyle && legendStyle.shortsColor) || secondary;
    const boots = (legendStyle && legendStyle.bootsColor) || '#14171f';
    const hair = hairColor || '#1e130c';
    return {
      'K': '#0b0d14',
      'H': hair,
      'h': shadeHex(hair, -28),
      'S': skin,
      's': shadeHex(skin, -18),
      'E': '#111827',
      'P': primary,
      'p': shadeHex(primary, -22),
      'C': secondary,
      'T': isGK ? secondary : shorts,
      't': shadeHex(isGK ? secondary : shorts, -20),
      'W': '#f8fafc',
      'B': boots
    };
  }

  function drawPlayerNameTag(ctx, name, centerX, footY, accentColor = '#facc15') {
    const clean = String(name || '').trim();
    if (!clean) return;
    const hasCJK = /[^\x00-\x7F]/.test(clean);
    const textW = measurePixelText(clean, 1);
    const padX = 2;
    const boxW = textW + padX * 2;
    const boxH = hasCJK ? 11 : 9;
    const x = Math.round(clamp(centerX - boxW / 2, 2, state.pixW - boxW - 2));
    const y = Math.round(clamp(footY + 2, 2, state.pixH - boxH - 2));

    fillPx(ctx, x, y, boxW, boxH, 'rgba(8, 12, 22, 0.84)');
    fillPx(ctx, x, y + boxH - 1, boxW, 1, accentColor);
    drawPixelText(ctx, clean, x + padX, y + (hasCJK ? 2 : 1), '#f8fafc', 1);
  }

  function drawPixelBall(ctx, x, y, z, spinFrame) {
    const bx = Math.round(x);
    const by = Math.round(y);
    const bz = Math.max(0, Math.round(z));

    // 地面深绿阴影（随高度变小，增强飞行高度立体感）
    const sW = bz > 18 ? 3 : bz > 8 ? 5 : 6;
    fillPx(ctx, bx - Math.floor(sW / 2), by - 1, sW, 2, bz > 15 ? 'rgba(6, 22, 10, 0.34)' : 'rgba(6, 22, 10, 0.54)');

    const mat = BALL_FRAMES[spinFrame % BALL_FRAMES.length];
    const x0 = bx - 3;
    const y0 = by - 6 - bz;

    for (let r = 0; r < mat.length; r++) {
      const row = mat[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch === '.') continue;
        ctx.fillStyle = ch === 'K' ? '#0b0d14' : '#f8fafc';
        ctx.fillRect(x0 + c, y0 + r, 1, 1);
      }
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x0 + 2, y0 + 1, 1, 1);
  }

  /* --------------------------------------------------------------------------
     13. 2.5D 微俯仰像素球场渲染（透视条纹草皮、梯形禁区、立体观众席与滚动广告牌）
     -------------------------------------------------------------------------- */
  function drawPitchAndStadium(ctx, geom) {
    const { W, H } = geom;
    const isGoalParty = state.mode === 'playing' && state.anim.phase === 'result' && state.anim.outcome === 'goal';

    // 1) 顶部像素观众席
    fillPx(ctx, 0, 0, W, geom.topStandsH, '#1b2234');
    for (let y = 0; y < geom.topStandsH; y += 6) {
      fillPx(ctx, 0, y, W, 2, '#252f47');
      fillPx(ctx, 0, y + 5, W, 1, '#111624');
    }
    fillPx(ctx, 0, geom.topStandsH - 2, W, 2, '#475569');

    for (let i = 0; i < state.crowdTop.length; i++) {
      const s = state.crowdTop[i];
      const jump = isGoalParty
        ? Math.round(Math.abs(Math.sin(state.globalTime * 14 + s.phase)) * 3)
        : (Math.sin(state.globalTime * 2.5 + s.phase) > 0.75 ? 1 : 0);
      const sy = s.y - jump;
      fillPx(ctx, s.x, sy + 2, 3, 2, s.shirt);
      fillPx(ctx, s.x + 1, sy, 2, 2, s.skin);
      if (s.hasFlag && (isGoalParty || Math.sin(state.globalTime * 3 + s.phase) > 0.2)) {
        fillPx(ctx, s.x - 1, sy - 1, 1, 3, '#f8fafc');
        fillPx(ctx, s.x, sy - 1, 2, 1, s.shirt);
      }
    }

    // 2) 场边像素广告牌（默认 PIXEL FREEKICK 16-BIT）
    fillPx(ctx, 0, geom.adBoardY, W, geom.adBoardH, '#0f172a');
    fillPx(ctx, 0, geom.adBoardY, W, 1, '#64748b');
    fillPx(ctx, 0, geom.adBoardY + geom.adBoardH - 1, W, 1, '#020617');

    const rawAd = (state.adText || 'PIXEL FREEKICK 16-BIT').trim() || 'PIXEL FREEKICK 16-BIT';
    const adW = measurePixelText(rawAd, 1);
    const unitW = Math.max(58, adW + 32);
    const scrollPx = Math.floor(state.globalTime * 20) % unitW;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, geom.adBoardY + 1, W, geom.adBoardH - 2);
    ctx.clip();
    for (let bx = -scrollPx; bx < W + unitW; bx += unitW) {
      fillPx(ctx, bx, geom.adBoardY + 1, 3, geom.adBoardH - 2, '#ef4444');
      fillPx(ctx, bx + 3, geom.adBoardY + 1, 2, geom.adBoardH - 2, '#facc15');
      drawPixelText(ctx, rawAd, bx + 9, geom.adBoardY + 2, '#f8fafc', 1, '#090d16');
      const starX = bx + 9 + adW + 10;
      fillPx(ctx, starX, geom.adBoardY + 5, 2, 2, '#38bdf8');
    }
    ctx.restore();

    // 3) 2.5D 透视明暗草皮条纹（逐扫描线整数像素绘制，零锯齿且近宽远窄！）
    fillPx(ctx, 0, geom.pitchTop, W, geom.pitchBottom - geom.pitchTop, '#277a37');
    const stripeCount = geom.isPortrait ? 10 : 14;
    for (let y = geom.pitchTop; y < geom.pitchBottom; y++) {
      const ny = (y - geom.goalLineY) / Math.max(1, geom.pitchBottom - geom.goalLineY);
      const scaleX = 1 + clamp(ny, -0.3, 1.2) * 0.22;
      const stripeW = (W / stripeCount) * scaleX;
      // 计算每个条纹在该扫描线上的整数区间
      for (let idx = -2; idx <= stripeCount + 2; idx++) {
        const isLight = ((idx + 100) % 2) === 0;
        if (!isLight) continue;
        const x0 = Math.round(geom.cx + (idx - stripeCount / 2) * stripeW);
        const x1 = Math.round(geom.cx + (idx + 1 - stripeCount / 2) * stripeW);
        if (x1 <= 0 || x0 >= W) continue;
        const cx0 = Math.max(0, x0);
        const cx1 = Math.min(W, x1);
        ctx.fillStyle = y < geom.goalLineY ? '#328f43' : '#39a34c';
        ctx.fillRect(cx0, y, cx1 - cx0, 1);
      }
      // 球门线后方微暗加深透视纵深
      if (y >= geom.goalLineY) {
        // 横向草皮微明暗割草纹（每 22px 一段极淡条带，强化 2.5D 距离感）
        const band = Math.floor((y - geom.goalLineY) / 22);
        if (band % 2 === 1) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.045)';
          ctx.fillRect(0, y, W, 1);
        }
      }
    }

    // 微妙草皮小簇像素点
    for (let i = 0; i < state.turfTufts.length; i++) {
      const t = state.turfTufts[i];
      ctx.fillStyle = t.dark ? 'rgba(18, 60, 24, 0.26)' : 'rgba(134, 239, 172, 0.22)';
      ctx.fillRect(t.x, t.y, 2, 1);
    }

    // 4) 2.5D 透视白色像素球场边线、大禁区、小禁区、点球点、禁区弧顶
    const lineCol = '#f1f5f9';
    const tl = geom.proj(-1, 0);
    const tr = geom.proj(1, 0);
    const bl = geom.proj(-1, 1);
    const br = geom.proj(1, 1);

    // 球门线 & 左右透视边线
    fillPx(ctx, tl.x, tl.y, tr.x - tl.x + 1, 2, lineCol);
    drawPixelLine(ctx, tl.x, tl.y, bl.x, bl.y, lineCol, 0, 0, 2);
    drawPixelLine(ctx, tr.x - 1, tr.y, br.x - 1, br.y, lineCol, 0, 0, 2);

    // 大禁区（梯形透视）
    const pHalfN = geom.isPortrait ? 0.72 : 0.56;
    const penTL = geom.proj(-pHalfN, 0);
    const penTR = geom.proj(pHalfN, 0);
    const penBL = geom.proj(-pHalfN, geom.penDepthN);
    const penBR = geom.proj(pHalfN, geom.penDepthN);
    drawPixelLine(ctx, penTL.x, penTL.y, penBL.x, penBL.y, lineCol, 0, 0, 2);
    drawPixelLine(ctx, penTR.x, penTR.y, penBR.x, penBR.y, lineCol, 0, 0, 2);
    fillPx(ctx, penBL.x, penBL.y, penBR.x - penBL.x + 2, 2, lineCol);

    // 小禁区（梯形透视）
    const sHalfN = geom.isPortrait ? 0.38 : 0.30;
    const sixTL = geom.proj(-sHalfN, 0);
    const sixTR = geom.proj(sHalfN, 0);
    const sixBL = geom.proj(-sHalfN, geom.sixDepthN);
    const sixBR = geom.proj(sHalfN, geom.sixDepthN);
    drawPixelLine(ctx, sixTL.x, sixTL.y, sixBL.x, sixBL.y, lineCol, 0, 0, 2);
    drawPixelLine(ctx, sixTR.x, sixTR.y, sixBR.x, sixBR.y, lineCol, 0, 0, 2);
    fillPx(ctx, sixBL.x, sixBL.y, sixBR.x - sixBL.x + 2, 2, lineCol);

    // 点球点
    const spot = geom.proj(0, geom.penSpotN);
    fillPx(ctx, spot.x - 1, spot.y - 1, 3, 3, lineCol);

    // 2.5D 椭圆禁区弧顶（横向稍宽、纵向微压扁体现俯仰透视）
    const arcRx = geom.isPortrait ? 38 : 42;
    const arcRy = geom.isPortrait ? 28 : 26;
    const dyArc = penBL.y - spot.y;
    if (dyArc < arcRy) {
      const halfAngle = Math.acos(dyArc / arcRy);
      drawPixelArc(ctx, spot.x, spot.y, arcRx, arcRy, Math.PI / 2 - halfAngle, Math.PI / 2 + halfAngle, lineCol);
      drawPixelArc(ctx, spot.x, spot.y, arcRx - 1, arcRy - 1, Math.PI / 2 - halfAngle, Math.PI / 2 + halfAngle, lineCol);
    }

    // 顶角微风角旗
    const flagWave = Math.floor(state.globalTime * 5) % 2;
    [tl.x, tr.x].forEach((fx, idx) => {
      fillPx(ctx, fx, geom.goalLineY - 9, 1, 10, '#e2e8f0');
      if (idx === 0) {
        fillPx(ctx, fx + 1, geom.goalLineY - 9, 5, 2, '#facc15');
        fillPx(ctx, fx + 4 + flagWave, geom.goalLineY - 8, 2, 1, '#ef4444');
      } else {
        fillPx(ctx, fx - 5, geom.goalLineY - 9, 5, 2, '#facc15');
        fillPx(ctx, fx - 5 - flagWave, geom.goalLineY - 8, 2, 1, '#ef4444');
      }
    });

    // 5) 底部像素观众席
    fillPx(ctx, 0, geom.pitchBottom, W, geom.bottomStandsH, '#161c2c');
    fillPx(ctx, 0, geom.pitchBottom, W, 2, '#334155');
    for (let i = 0; i < state.crowdBottom.length; i++) {
      const s = state.crowdBottom[i];
      const jump = isGoalParty
        ? Math.round(Math.abs(Math.sin(state.globalTime * 14 + s.phase)) * 2)
        : 0;
      fillPx(ctx, s.x, s.y + 1 - jump, 3, 2, s.shirt);
      fillPx(ctx, s.x + 1, s.y - jump, 2, 2, s.skin);
    }
  }

  /* --------------------------------------------------------------------------
     14. 2.5D 立体像素球门（直立门柱 + 顶部网棚 + 后网阻尼抖动）
     -------------------------------------------------------------------------- */
  function drawGoalBackAndNet(ctx, geom) {
    const { goalLeft, goalRight, goalLineY, crossbarY, goalBackBaseY, goalBackTopY, goalW } = geom;
    const shake = state.anim.netShake;
    const impactX = state.anim.netImpactX;
    const t = state.globalTime * 44;

    // 球门底草坪投影
    fillPx(ctx, goalLeft + 2, goalBackBaseY, goalW - 4, goalLineY - goalBackBaseY, 'rgba(7, 26, 12, 0.32)');
    // 球门内部暗色背景让白网更清晰立体
    fillPx(ctx, goalLeft + 3, goalBackTopY, goalW - 6, goalBackBaseY - goalBackTopY, 'rgba(15, 23, 42, 0.28)');

    const step = 4;
    // 后网纵向像素网丝（带进球阻尼波纹抖动）
    for (let x = goalLeft + 4; x <= goalRight - 4; x += step) {
      const dist = Math.abs(x - impactX);
      const falloff = Math.max(0, 1 - dist / 42);
      const wave = shake > 0.01 ? Math.round(Math.sin(t + x * 0.4) * shake * 3.5 * falloff) : 0;
      for (let y = goalBackTopY + 1; y <= goalBackBaseY; y++) {
        const midFactor = Math.sin(((y - goalBackTopY) / Math.max(1, goalBackBaseY - goalBackTopY)) * Math.PI);
        const dx = Math.round(wave * (0.35 + midFactor * 0.65));
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(x + dx, y, 1, 1);
      }
    }

    // 后网横向像素网丝
    for (let y = goalBackTopY + 2; y <= goalBackBaseY; y += step) {
      for (let x = goalLeft + 3; x <= goalRight - 3; x++) {
        const dist = Math.abs(x - impactX);
        const falloff = Math.max(0, 1 - dist / 42);
        const waveY = shake > 0.01 ? Math.round(Math.cos(t + x * 0.32) * shake * 2.4 * falloff) : 0;
        ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
        ctx.fillRect(x, y + waveY, 1, 1);
      }
    }

    // 侧网斜线网格（展现 2.5D 球门纵深）
    for (let y = crossbarY + 3; y <= goalLineY - 2; y += 4) {
      const f = (y - crossbarY) / Math.max(1, goalLineY - crossbarY);
      const by = Math.round(goalBackTopY + f * (goalBackBaseY - goalBackTopY));
      drawPixelLine(ctx, goalLeft + 1, y, goalLeft + 4, by, 'rgba(226, 232, 240, 0.78)');
      drawPixelLine(ctx, goalRight - 2, y, goalRight - 5, by, 'rgba(226, 232, 240, 0.78)');
    }

    // 后支架轮廓
    fillPx(ctx, goalLeft + 3, goalBackTopY, goalW - 6, 1, '#94a3b8');
    fillPx(ctx, goalLeft + 3, goalBackTopY, 1, goalBackBaseY - goalBackTopY + 1, '#94a3b8');
    fillPx(ctx, goalRight - 4, goalBackTopY, 1, goalBackBaseY - goalBackTopY + 1, '#94a3b8');
    drawPixelLine(ctx, goalLeft + 1, goalLineY, goalLeft + 3, goalBackBaseY, '#94a3b8');
    drawPixelLine(ctx, goalRight - 2, goalLineY, goalRight - 4, goalBackBaseY, '#94a3b8');
  }

  function drawGoalFrontFrame(ctx, geom) {
    const { goalLeft, goalRight, goalLineY, crossbarY, goalBackTopY, goalW } = geom;

    // 顶部斜顶网棚（连接横梁与后网顶，让球门顶角死角一目了然）
    for (let x = goalLeft + 4; x <= goalRight - 4; x += 4) {
      drawPixelLine(ctx, x, crossbarY, x, goalBackTopY, 'rgba(241, 245, 249, 0.55)');
    }
    fillPx(ctx, goalLeft + 2, Math.round((crossbarY + goalBackTopY) / 2), goalW - 4, 1, 'rgba(241, 245, 249, 0.45)');

    // 左右立柱（直立 22px 高度 + 黑色像素描边）
    fillPx(ctx, goalLeft - 1, crossbarY - 1, 4, goalLineY - crossbarY + 3, '#0b0d14');
    fillPx(ctx, goalLeft, crossbarY, 2, goalLineY - crossbarY + 2, '#ffffff');
    fillPx(ctx, goalRight - 3, crossbarY - 1, 4, goalLineY - crossbarY + 3, '#0b0d14');
    fillPx(ctx, goalRight - 2, crossbarY, 2, goalLineY - crossbarY + 2, '#ffffff');

    // 顶部横梁
    fillPx(ctx, goalLeft - 1, crossbarY - 2, goalW + 2, 4, '#0b0d14');
    fillPx(ctx, goalLeft, crossbarY - 1, goalW, 2, '#ffffff');
    fillPx(ctx, goalLeft + 1, crossbarY + 1, goalW - 2, 1, '#cbd5e1');
  }

  /* --------------------------------------------------------------------------
     15. 3D 贝塞尔弧线与飞行高度编辑器（同时显示地面投影线 + 空中立体曲线 + H 高度手柄）
     -------------------------------------------------------------------------- */
  function drawBezierEditor(ctx, geom) {
    const p0 = getBallStartPoint();
    const analysis = analyzeShotOutcome();
    const lut = analysis.lut;
    const crossU = analysis.crossU;

    // 1) 贝塞尔控制点地面引导线
    drawPixelLine(ctx, p0.x, p0.y, state.ctrl1.x, state.ctrl1.y, 'rgba(56, 189, 248, 0.45)', 2, 2);
    if (state.ctrlCount === 2) {
      drawPixelLine(ctx, state.ctrl1.x, state.ctrl1.y, state.ctrl2.x, state.ctrl2.y, 'rgba(56, 189, 248, 0.30)', 2, 3);
      drawPixelLine(ctx, state.ctrl2.x, state.ctrl2.y, state.target.x, state.target.y, 'rgba(56, 189, 248, 0.45)', 2, 2);
    } else {
      drawPixelLine(ctx, state.ctrl1.x, state.ctrl1.y, state.target.x, state.target.y, 'rgba(56, 189, 248, 0.45)', 2, 2);
    }

    // 2) 地面投影虚线（深绿暗影，用于和空中高度做清晰对照！）
    const groundStep = 6;
    for (let d = 0; d < lut.totalLen; d += groundStep) {
      const u = d / lut.totalLen;
      const pt = sampleLUT(lut, u);
      fillPx(ctx, pt.x, pt.y, 2, 1, 'rgba(7, 24, 12, 0.58)');
    }

    // 3) 关键高度垂直标尺线（连接空中曲线与地面阴影，让飞行高度一目了然）
    [0.25, 0.5, 0.75].forEach((frac) => {
      const u = Math.min(1, crossU * frac);
      const pt = sampleLUT(lut, u);
      const z = evalBallHeight(u, crossU);
      if (z > 2) {
        drawPixelLine(ctx, pt.x, pt.y, pt.x, pt.y - z, 'rgba(250, 204, 21, 0.38)', 1, 2);
      }
    });

    // 4) 空中 3D 飞行弧线（红黄渐变虚线，若会撞墙则在撞墙点截断标红叉！）
    const dashStep = 5;
    for (let d = 0; d < lut.totalLen; d += dashStep) {
      const u = d / lut.totalLen;
      const pt = sampleLUT(lut, u);
      const z = evalBallHeight(u, crossU);
      const blockedAfter = (analysis.reason === 'wall_standing' || analysis.reason === 'wall_lying') && u > analysis.stopU;
      const col = blockedAfter
        ? 'rgba(148, 163, 184, 0.45)'
        : (u < 0.33 ? '#ef4444' : u < 0.68 ? '#f97316' : '#facc15');
      fillPx(ctx, pt.x - 1, pt.y - z - 1, 2, 2, '#0b0d14');
      fillPx(ctx, pt.x, pt.y - z, 1, 1, col);
    }

    // 5球闯关模式下不提前剧透红叉，只在自由导演模式显示 BLOCK 辅助标
    if (state.gameMode !== 'challenge' && (analysis.reason === 'wall_standing' || analysis.reason === 'wall_lying')) {
      const bp = sampleLUT(lut, analysis.stopU);
      const bz = analysis.stopZ || 0;
      const bx = Math.round(bp.x);
      const by = Math.round(bp.y - bz);
      drawPixelLine(ctx, bx - 4, by - 4, bx + 4, by + 4, '#ef4444', 0, 0, 2);
      drawPixelLine(ctx, bx + 4, by - 4, bx - 4, by + 4, '#ef4444', 0, 0, 2);
      drawPixelText(ctx, 'BLOCK', bx + 6, by - 4, '#fecaca', 1, '#0b0d14');
    }

    // 过门线高度预览标点（清晰指示球在球门上下哪个高度过线！）
    if (analysis.crossU < 1) {
      const cz = analysis.crossZ;
      const cx = Math.round(analysis.crossX);
      const gy = Math.round(geom.goalLineY);
      const ay = Math.round(gy - cz);
      drawPixelLine(ctx, cx, gy, cx, ay, 'rgba(74, 222, 128, 0.65)', 1, 1);
      fillPx(ctx, cx - 2, ay - 2, 5, 5, '#0b0d14');
      fillPx(ctx, cx - 1, ay - 1, 3, 3, cz > geom.goalHeight ? '#ef4444' : '#4ade80');
    }

    // 5) 控制点 C1 / C2 手柄
    const drawHandle = (pt, label, fillCol, isHovered) => {
      const x = Math.round(pt.x);
      const y = Math.round(pt.y);
      const r = isHovered ? 4 : 3;
      fillPx(ctx, x - r - 1, y - r - 1, r * 2 + 3, r * 2 + 3, '#0b0d14');
      fillPx(ctx, x - r, y - r, r * 2 + 1, r * 2 + 1, fillCol);
      fillPx(ctx, x - 1, y - 1, 3, 3, '#ffffff');
      drawPixelText(ctx, label, x + 6, y - 3, '#ffffff', 1, '#0b0d14');
    };

    const hoverType = state.hoverItem ? state.hoverItem.type : '';
    const dragType = state.dragItem ? state.dragItem.type : '';
    drawHandle(state.ctrl1, 'C1', '#38bdf8', hoverType === 'ctrl1' || dragType === 'ctrl1');
    if (state.ctrlCount === 2) {
      drawHandle(state.ctrl2, 'C2', '#a855f7', hoverType === 'ctrl2' || dragType === 'ctrl2');
    }

    // 6) 专属可上下拖拽的「H 高度」弧顶手柄（直接拉高/压低球飞行高度！）
    const hPos = getApexHandlePos(lut, crossU);
    const hHot = hoverType === 'apexH' || dragType === 'apexH';
    drawPixelLine(ctx, hPos.groundX, hPos.groundY, hPos.x, hPos.y, hHot ? '#fef08a' : '#22c55e', 1, 1);
    const hx = Math.round(hPos.x);
    const hy = Math.round(hPos.y);
    fillPx(ctx, hx - 5, hy - 5, 11, 11, '#0b0d14');
    fillPx(ctx, hx - 4, hy - 4, 9, 9, hHot ? '#facc15' : '#22c55e');
    drawPixelText(ctx, 'H', hx - 2, hy - 3, '#0b0d14', 1);
    drawPixelText(ctx, `H:${Math.round(state.apexHeight)}`, hx + 7, hy - 3, '#86efac', 1, '#0b0d14');

    // 7) 终点准星 TARGET 手柄（位置抬升至过门线高度，直观拖向死角！）
    const tx = Math.round(state.target.x);
    const tyGround = Math.round(state.target.y);
    const tHot = hoverType === 'target' || dragType === 'target';
    const tCol = tHot ? '#fef08a' : '#ef4444';
    fillPx(ctx, tx - 5, tyGround - 1, 11, 3, '#0b0d14');
    fillPx(ctx, tx - 1, tyGround - 5, 3, 11, '#0b0d14');
    fillPx(ctx, tx - 4, tyGround, 9, 1, tCol);
    fillPx(ctx, tx, tyGround - 4, 1, 9, tCol);
    fillPx(ctx, tx - 1, tyGround - 1, 3, 3, '#facc15');
    drawPixelText(ctx, 'END', tx + 6, tyGround - 3, '#facc15', 1, '#0b0d14');
  }

  function drawHoverReticle(ctx) {
    const item = state.dragItem || state.hoverItem;
    if (!item) return;
    if (item.type === 'ctrl1' || item.type === 'ctrl2' || item.type === 'target' || item.type === 'apexH') return;

    let px = 0, py = 0, rw = 20, rh = 26, tag = '';
    if (item.type === 'kicker') {
      px = state.kicker.x; py = state.kicker.y - 11; tag = 'KICKER';
    } else if (item.type === 'gk') {
      px = state.gk.x; py = state.gk.y - 10; tag = 'GK';
    } else if (item.type === 'wall') {
      const p = state.wall[item.index];
      if (!p) return;
      if (p.lying) {
        px = p.x; py = p.y - 4; rw = 28; rh = 13; tag = 'LIE';
      } else {
        px = p.x; py = p.y - 11; tag = `DF${item.index + 1}`;
      }
    }

    const rx = Math.round(px - rw / 2);
    const ry = Math.round(py - rh / 2);
    const col = '#facc15';
    fillPx(ctx, rx, ry, 4, 1, col); fillPx(ctx, rx, ry, 1, 4, col);
    fillPx(ctx, rx + rw - 4, ry, 4, 1, col); fillPx(ctx, rx + rw - 1, ry, 1, 4, col);
    fillPx(ctx, rx, ry + rh - 1, 4, 1, col); fillPx(ctx, rx, ry + rh - 4, 1, 4, col);
    fillPx(ctx, rx + rw - 4, ry + rh - 1, 4, 1, col); fillPx(ctx, rx + rw - 1, ry + rh - 4, 1, 4, col);
    drawPixelText(ctx, tag, Math.round(px - measurePixelText(tag, 1) / 2), ry - 8, '#fef08a', 1, '#0b0d14');
  }

  /* --------------------------------------------------------------------------
     16. 红黄渐变虚线能量尾迹 + 像素粒子特效
     -------------------------------------------------------------------------- */
  function drawEnergyTrail(ctx, predicate = null) {
    const trail = state.anim.trailPoints;
    if (trail.length < 2) return;

    const total = trail.length;
    for (let i = 0; i < total; i++) {
      if (i % 3 === 0 && i < total - 3) continue;
      const pt = trail[i];
      if (predicate && !predicate(pt)) continue;
      const ratio = i / Math.max(1, total - 1);
      let color;
      if (ratio < 0.25) color = '#dc2626';
      else if (ratio < 0.50) color = '#ef4444';
      else if (ratio < 0.72) color = '#f97316';
      else if (ratio < 0.90) color = '#facc15';
      else color = '#fef9c3';

      const size = ratio > 0.75 ? 3 : 2;
      const sx = Math.round(pt.x - size / 2);
      const sy = Math.round(pt.y - pt.z - 3 - size / 2);

      if (ratio > 0.35) {
        fillPx(ctx, sx - 1, sy, size + 2, size, 'rgba(11, 13, 20, 0.45)');
      }
      fillPx(ctx, sx, sy, size, size, color);
    }
  }

  function updateAndDrawParticles(ctx, dt) {
    for (let i = state.dust.length - 1; i >= 0; i--) {
      const p = state.dust[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) { state.dust.splice(i, 1); continue; }
      fillPx(ctx, p.x, p.y, p.size, p.size, p.color);
    }
    for (let i = state.sparks.length - 1; i >= 0; i--) {
      const p = state.sparks[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) { state.sparks.splice(i, 1); continue; }
      fillPx(ctx, p.x, p.y, 1, 1, p.color);
    }
    for (let i = state.confetti.length - 1; i >= 0; i--) {
      const c = state.confetti[i];
      c.x += c.vx * dt + Math.sin(state.globalTime * 6 + c.phase) * 12 * dt;
      c.y += c.vy * dt;
      c.life -= dt;
      if (c.life <= 0 || c.y > state.pixH) { state.confetti.splice(i, 1); continue; }
      fillPx(ctx, c.x, c.y, c.w, c.h, c.color);
    }
  }

  function spawnKickDust(x, y, colors = ['#ffffff', '#fef08a', '#facc15', '#e2e8f0']) {
    for (let i = 0; i < 16; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 18 + Math.random() * 48;
      state.dust.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: Math.random() > 0.45 ? 2 : 1,
        color: colors[i % colors.length],
        life: 0.22 + Math.random() * 0.22
      });
    }
  }

  function spawnGoalConfetti() {
    const colors = ['#facc15', '#ef4444', '#38bdf8', '#22c55e', '#ffffff', '#f97316'];
    for (let i = 0; i < 85; i++) {
      state.confetti.push({
        x: Math.random() * state.pixW,
        y: -Math.random() * 44,
        vx: (Math.random() - 0.5) * 28,
        vy: 38 + Math.random() * 48,
        w: Math.random() > 0.5 ? 2 : 3,
        h: 2,
        color: colors[i % colors.length],
        phase: Math.random() * Math.PI * 2,
        life: 2.8 + Math.random() * 1.2
      });
    }
  }

  /* --------------------------------------------------------------------------
     17. HUD 演出：左侧 POWER 蓄力条 + 顶部复古记分牌 + 中央闪烁 GOAL!! / MISS!
     -------------------------------------------------------------------------- */
  function drawPowerBarHUD(ctx, geom) {
    if (!state.showPowerBar) return;

    const barX = 7;
    const barW = 13;
    const barH = geom.isPortrait ? 104 : 80;
    const barY = Math.round(geom.pitchTop + (geom.pitchBottom - geom.pitchTop - barH) / 2);

    const isOverload = state.anim.overload && state.mode === 'playing';
    const jitterX = isOverload ? (Math.floor(state.globalTime * 40) % 2 === 0 ? -1 : 1) : 0;

    const flashMax = isOverload && Math.floor(state.globalTime * 16) % 2 === 0;
    drawPixelText(ctx, isOverload ? 'MAX' : 'PWR', barX - 1 + jitterX, barY - 9, flashMax ? '#ffffff' : '#facc15', 1, '#0b0d14');

    fillPx(ctx, barX - 1 + jitterX, barY - 1, barW + 2, barH + 2, '#0b0d14');
    fillPx(ctx, barX + jitterX, barY, barW, barH, isOverload ? '#7f1d1d' : '#111827');
    fillPx(ctx, barX + jitterX, barY, barW, 1, flashMax ? '#ffffff' : '#64748b');
    fillPx(ctx, barX + jitterX, barY + barH - 1, barW, 1, '#334155');

    const level = state.mode === 'playing'
      ? state.anim.chargeVal
      : (0.18 + Math.sin(state.globalTime * 3) * 0.04);

    const innerH = barH - 4;
    const segCount = Math.floor(innerH / 4);
    const filledSegs = Math.min(segCount, Math.round(level * segCount));

    for (let i = 0; i < segCount; i++) {
      const segY = barY + barH - 2 - (i + 1) * 4 + 1;
      const ratio = i / Math.max(1, segCount - 1);
      if (i < filledSegs) {
        let col = '#22c55e';
        if (ratio > 0.35) col = '#a3e635';
        if (ratio > 0.55) col = '#facc15';
        if (ratio > 0.75) col = '#f97316';
        if (ratio > 0.88) col = '#ef4444';
        if (isOverload && flashMax) col = '#ffffff';
        fillPx(ctx, barX + 2 + jitterX, segY, barW - 4, 3, col);
      } else {
        fillPx(ctx, barX + 2 + jitterX, segY, barW - 4, 3, '#1e293b');
      }
    }

    if (isOverload) {
      drawPixelText(ctx, '!!', barX + 1 + jitterX, barY + barH + 3, flashMax ? '#fef08a' : '#ef4444', 1, '#0b0d14');
    }
  }

  function drawScoreboardHUD(ctx, geom) {
    if (!state.showScoreboard) return;

    const sb = state.scoreboard;
    const homeScore = sb.homeScore + (state.mode === 'playing' && state.anim.scoreIncremented ? 1 : 0);
    const awayScore = sb.awayScore;
    const scoreFlash = state.mode === 'playing' && state.anim.scoreIncremented && (Math.floor(state.globalTime * 10) % 2 === 0);

    const hName = (sb.homeName || 'HOM').slice(0, 6);
    const aName = (sb.awayName || 'AWY').slice(0, 6);
    const scoreStr = `${homeScore}-${awayScore}`;
    const timeStr = (sb.time || '90:00').slice(0, 6);

    const wH = measurePixelText(hName, 1);
    const wS = measurePixelText(scoreStr, 1);
    const wA = measurePixelText(aName, 1);
    const wT = measurePixelText(timeStr, 1);

    const padX = 6;
    const chipW = 4;
    const totalW = padX + chipW + 3 + wH + 6 + wS + 6 + wA + 3 + chipW + 6 + wT + padX;
    const boxH = 13;
    const boxX = Math.round(geom.cx - totalW / 2);
    const boxY = 4;

    fillPx(ctx, boxX - 1, boxY - 1, totalW + 2, boxH + 2, '#0b0d14');
    fillPx(ctx, boxX, boxY, totalW, boxH, '#111827');
    fillPx(ctx, boxX, boxY, totalW, 1, '#475569');

    let cx = boxX + padX;
    fillPx(ctx, cx, boxY + 3, chipW, 7, state.kits.homePrimary);
    fillPx(ctx, cx, boxY + 8, chipW, 2, state.kits.homeSecondary);
    cx += chipW + 3;

    drawPixelText(ctx, hName, cx, boxY + 3, '#f8fafc', 1);
    cx += wH + 4;

    fillPx(ctx, cx, boxY + 2, wS + 4, 9, scoreFlash ? '#facc15' : '#020617');
    drawPixelText(ctx, scoreStr, cx + 2, boxY + 3, scoreFlash ? '#0b0d14' : '#facc15', 1);
    cx += wS + 8;

    drawPixelText(ctx, aName, cx, boxY + 3, '#f8fafc', 1);
    cx += wA + 3;

    fillPx(ctx, cx, boxY + 3, chipW, 7, state.kits.awayPrimary);
    fillPx(ctx, cx, boxY + 8, chipW, 2, state.kits.awaySecondary);
    cx += chipW + 5;

    fillPx(ctx, cx - 2, boxY + 2, 1, 9, '#334155');
    drawPixelText(ctx, timeStr, cx + 1, boxY + 3, '#38bdf8', 1);
  }

  function drawResultBannerHUD(ctx, geom) {
    if (state.mode !== 'playing' || state.anim.phase !== 'result') return;

    const isGoal = state.anim.outcome === 'goal';
    const text = isGoal ? 'GOAL!!' : 'MISS!';
    const t = state.anim.resultTimer;
    const blinkPhase = Math.floor(t * 10) % 2;

    const baseScale = geom.isPortrait ? 4 : 5;
    const scale = t < 0.08 ? baseScale + 1 : baseScale;
    // 稍微偏上居中，留出下半场让传奇球星的庆祝动作清晰展示！
    const centerY = Math.round(geom.H * 0.34);

    const bandH = scale * 7 + 16;
    fillPx(ctx, 0, centerY - 8, geom.W, bandH, 'rgba(8, 11, 18, 0.58)');
    fillPx(ctx, 0, centerY - 8, geom.W, 2, isGoal ? (blinkPhase ? '#facc15' : '#ffffff') : '#ef4444');
    fillPx(ctx, 0, centerY - 8 + bandH - 2, geom.W, 2, isGoal ? (blinkPhase ? '#facc15' : '#ffffff') : '#ef4444');

    const fillColor = isGoal
      ? (blinkPhase === 0 ? '#facc15' : '#ffffff')
      : (blinkPhase === 0 ? '#ef4444' : '#fecaca');
    const outlineColor = isGoal ? '#7c2d12' : '#450a0a';

    drawOutlinedPixelText(ctx, text, geom.cx, centerY + 2, '#0b0d14', '#0b0d14', scale);
    drawOutlinedPixelText(ctx, text, geom.cx, centerY, fillColor, outlineColor, scale);
  }

  /* --------------------------------------------------------------------------
     18. 动画状态机与时间轴驱动（同步人墙高跃起跳 + 真实反弹 + 8大球星庆祝）
     -------------------------------------------------------------------------- */
  function resetAnimToEdit() {
    state.mode = 'edit';
    const a = state.anim;
    a.elapsed = 0;
    a.phase = 'idle';
    a.chargeVal = 0;
    a.overload = false;
    a.lastBeepStep = -1;
    a.kickerPos = { x: state.kicker.x, y: state.kicker.y };
    a.kickerZ = 0;
    a.kickerFrame = 'idle0';
    a.celebShoutText = '';
    a.celebStepSpawned = -1;
    a.gkPos = { x: state.gk.x, y: state.gk.y };
    a.gkState = 'idle';
    a.wallJumpZ = 0;
    const p0 = getBallStartPoint();
    a.ballPos = { x: p0.x, y: p0.y, z: 0 };
    a.ballSpin = 0;
    a.flightProgress = 0;
    a.trailPoints = [];
    a.netShake = 0;
    a.screenShake = 0;
    a.resultTimer = 0;
    a.scoreIncremented = false;
    a.kickSoundPlayed = false;
    a.resultSoundPlayed = false;
    a.reboundVel = null;
    a.reboundVz = 0;
    state.confetti = [];
    state.sparks = [];
    state.dust = [];
    updatePlayButtonsUI();
  }

  function startPlayback(forRecording = false) {
    audio.init();
    const analysis = analyzeShotOutcome();
    const a = state.anim;

    state.mode = 'playing';
    a.elapsed = 0;
    a.phase = 'charge';
    a.chargeVal = 0;
    a.overload = false;
    a.lastBeepStep = -1;

    const geom = getPitchGeometry(state.pixW, state.pixH, state.aspect);
    const runOffsetX = state.ctrl1.x >= state.kicker.x ? -8 : 8;
    const runStartX = clamp(state.kicker.x + runOffsetX, geom.botMarginX + 10, geom.W - geom.botMarginX - 10);
    const runStartY = Math.min(geom.pitchBottom - 2, state.kicker.y + 12);
    a.runStartPos = { x: runStartX, y: runStartY };
    a.kickerPos = { x: runStartX, y: runStartY };
    a.kickerZ = 0;
    a.kickerFrame = 'idle0';
    a.celebShoutText = '';
    a.celebStepSpawned = -1;
    a.gkPos = { x: state.gk.x, y: state.gk.y };
    a.gkState = 'idle';
    a.wallJumpZ = 0;
    a.wallPeakU = analysis.wallPeakU;

    const p0 = getBallStartPoint();
    a.ballPos = { x: p0.x, y: p0.y, z: 0 };
    a.ballSpin = 0;
    a.flightProgress = 0;
    // 若中途撞人墙，按停球弧长比例缩短飞行时长，撞击瞬间干脆利落！
    const baseDur = clamp(0.95 / state.shotSpeed, 0.50, 1.55);
    a.flightDuration = Math.max(0.24, baseDur * Math.max(0.32, analysis.stopU));
    a.trailPoints = [];
    a.lut = analysis.lut;
    a.outcome = analysis.outcome;
    a.outcomeReason = analysis.reason;
    a.goalCrossU = analysis.crossU;
    a.goalCrossX = analysis.crossX;
    a.goalCrossZ = analysis.crossZ;
    a.stopU = analysis.stopU;
    a.stopZ = analysis.stopZ;
    a.blockerPos = analysis.blockerPos || null;
    a.netShake = 0;
    a.netImpactX = analysis.crossX;
    a.screenShake = 0;
    a.resultTimer = 0;
    a.scoreIncremented = false;
    a.kickSoundPlayed = false;
    a.resultSoundPlayed = false;
    a.reboundVel = null;
    a.reboundVz = 0;

    state.confetti = [];
    state.sparks = [];
    state.dust = [];

    if (!forRecording) {
      updatePlayButtonsUI();
    }
  }

  function updateAnimation(dt) {
    state.globalTime += dt;
    const a = state.anim;
    const geom = getPitchGeometry(state.pixW, state.pixH, state.aspect);

    if (state.mode !== 'playing') {
      const p0 = getBallStartPoint();
      a.ballPos.x = p0.x;
      a.ballPos.y = p0.y;
      a.ballPos.z = 0;
      a.kickerPos.x = state.kicker.x;
      a.kickerPos.y = state.kicker.y;
      a.kickerZ = 0;
      a.gkPos.x = state.gk.x;
      a.gkPos.y = state.gk.y;
      return;
    }

    a.elapsed += dt;
    if (a.screenShake > 0) a.screenShake = Math.max(0, a.screenShake - dt * 16);
    if (a.netShake > 0) a.netShake = Math.max(0, a.netShake - dt * 0.72);

    const CHARGE_END = 0.86;
    const RUNUP_END = 1.22;
    const FLIGHT_END = RUNUP_END + a.flightDuration;
    const RESULT_HOLD = a.outcome === 'goal' ? 2.65 : 2.15;

    // 阶段 1：POWER 蓄力条极速飙升至爆表
    if (a.elapsed < CHARGE_END) {
      a.phase = 'charge';
      const p = a.elapsed / CHARGE_END;
      a.chargeVal = p < 0.75 ? Math.pow(p / 0.75, 0.82) : 1.08;
      a.overload = p >= 0.72;
      a.kickerFrame = Math.floor(a.elapsed * 10) % 2 === 0 ? 'idle0' : 'idle1';

      const beepStep = Math.floor(p * 11);
      if (beepStep > a.lastBeepStep) {
        a.lastBeepStep = beepStep;
        audio.playChargeBeep(Math.min(1, p / 0.75), a.overload);
      }
      return;
    }

    // 阶段 2：助跑冲刺
    if (a.elapsed < RUNUP_END) {
      a.phase = 'runup';
      a.chargeVal = 1.08;
      a.overload = true;
      const r = (a.elapsed - CHARGE_END) / (RUNUP_END - CHARGE_END);
      const rs = a.runStartPos;
      a.kickerPos.x = rs.x + (state.kicker.x - rs.x) * r;
      a.kickerPos.y = rs.y + (state.kicker.y - rs.y) * r;
      a.kickerFrame = Math.floor(r * 6) % 2 === 0 ? 'run0' : 'run1';
      return;
    }

    // 触发重炮起脚瞬间
    if (!a.kickSoundPlayed) {
      a.kickSoundPlayed = true;
      a.kickerPos.x = state.kicker.x;
      a.kickerPos.y = state.kicker.y;
      a.kickerFrame = 'kick';
      a.screenShake = 3.0;
      const p0 = getBallStartPoint();
      spawnKickDust(p0.x, p0.y);
      audio.playKick();
      xhsBridge.vibrate('medium');
    }

    // 阶段 3：3D 贝塞尔高速弧线飞行（同步人墙真实高跃起跳 + 门将扑救）
    if (a.elapsed < FLIGHT_END) {
      a.phase = 'flight';
      const rawF = (a.elapsed - RUNUP_END) / a.flightDuration;
      const easedF = 1 - Math.pow(1 - rawF, 1.12);
      const u = easedF * a.stopU;
      a.flightProgress = u;

      const pos = sampleLUT(a.lut, u);
      const z = evalBallHeight(u, a.goalCrossU);

      a.ballPos.x = pos.x;
      a.ballPos.y = pos.y;
      a.ballPos.z = z;
      a.ballSpin = Math.floor(a.elapsed * 28);

      a.trailPoints.push({ x: pos.x, y: pos.y, z });
      if (a.trailPoints.length > 46) {
        a.trailPoints.shift();
      }

      if (Math.random() < 0.68) {
        state.sparks.push({
          x: pos.x + (Math.random() - 0.5) * 3,
          y: pos.y - z - 3 + (Math.random() - 0.5) * 3,
          vx: (Math.random() - 0.5) * 26,
          vy: (Math.random() - 0.5) * 26,
          color: Math.random() > 0.4 ? '#facc15' : '#ef4444',
          life: 0.16 + Math.random() * 0.14
        });
      }

      // 站立人墙：精准在球临近人墙位置时高高跃起（最高 12px，脚底离地清晰可见！）
      a.wallJumpZ = Math.round(evalWallJumpAtU(u, a.wallPeakU));

      // 门将鱼跃扑救（仅当球未被中途人墙挡住时扑救）
      const blockedEarly = a.outcomeReason === 'wall_standing' || a.outcomeReason === 'wall_lying';
      if (!blockedEarly && u > 0.28) {
        const dp = clamp((u - 0.28) / Math.max(0.25, a.goalCrossU - 0.28), 0, 1);
        const dir = a.goalCrossX < state.gk.x ? -1 : 1;
        a.gkState = dir < 0 ? 'diveLeft' : 'diveRight';
        const rawDelta = a.goalCrossX - state.gk.x;
        const maxReach = a.outcome === 'goal'
          ? Math.max(8, Math.min(26, Math.abs(rawDelta) - 9))
          : Math.min(28, Math.abs(rawDelta));
        a.gkPos.x = state.gk.x + Math.sign(rawDelta || dir) * maxReach * Math.sin(dp * Math.PI * 0.5);
        a.gkPos.y = state.gk.y - Math.sin(dp * Math.PI) * 4;
      }

      if (rawF > 0.42) {
        a.kickerFrame = 'idle0';
      }
      return;
    }

    // 阶段 4：触网 / 撞人墙 / 中框 / 踢偏结算 + 传奇球星专属庆祝演出
    a.phase = 'result';
    a.resultTimer = a.elapsed - FLIGHT_END;

    // 站立人墙落地回落缓冲（自然下落而不是瞬间瞬移回地面）
    if (a.wallJumpZ > 0) {
      a.wallJumpZ = Math.max(0, a.wallJumpZ - dt * 42);
    }

    if (!a.resultSoundPlayed) {
      a.resultSoundPlayed = true;
      const finalPt = sampleLUT(a.lut, a.stopU);
      a.ballPos.x = finalPt.x;
      a.ballPos.y = finalPt.y;
      a.ballPos.z = a.stopZ;

      if (a.outcome === 'goal') {
        a.netShake = 1.0;
        a.netImpactX = finalPt.x;
        a.screenShake = 3.8;
        a.scoreIncremented = true;
        spawnGoalConfetti();
        audio.playNetSwish();
        audio.playGoalCheer();
        xhsBridge.vibrate('heavy');
      } else {
        if (a.outcomeReason === 'wall_standing' || a.outcomeReason === 'wall_lying') {
          a.screenShake = 3.4;
          spawnKickDust(finalPt.x, finalPt.y - a.stopZ, ['#ffffff', '#facc15', '#ef4444']);
          audio.playWallBlock();
          xhsBridge.vibrate('heavy');
          const deflectX = (finalPt.x >= state.kicker.x ? -1 : 1) * (24 + Math.random() * 24);
          a.reboundVel = { x: deflectX, y: 58 };
          a.reboundVz = a.outcomeReason === 'wall_lying' ? 16 : 26;
        } else if (a.outcomeReason === 'post' || a.outcomeReason === 'crossbar') {
          a.screenShake = 3.5;
          spawnKickDust(finalPt.x, finalPt.y - a.stopZ, ['#ffffff', '#fef08a']);
          audio.playPostHit();
          xhsBridge.vibrate('heavy');
          a.reboundVel = {
            x: a.outcomeReason === 'crossbar' ? (Math.random() > 0.5 ? 24 : -24) : (finalPt.x < geom.cx ? -52 : 52),
            y: 48
          };
          a.reboundVz = a.outcomeReason === 'crossbar' ? 32 : 18;
        } else if (a.outcomeReason === 'saved') {
          a.screenShake = 2.4;
          spawnKickDust(finalPt.x, finalPt.y - a.stopZ);
          audio.playKick();
          a.reboundVel = { x: (finalPt.x < geom.cx ? -44 : 44), y: 40 };
          a.reboundVz = 14;
        }
        audio.playMissSound();
      }
    }

    if (a.outcome === 'goal') {
      updateLegendCelebration(a, geom, dt);
      // 进球后在球网内从击网高度自然下坠并轻弹
      const fallT = a.resultTimer;
      const dropZ = Math.max(0, a.stopZ - fallT * fallT * 75);
      const bounce = fallT > 0.35 ? Math.abs(Math.sin((fallT - 0.35) * 8)) * Math.exp(-(fallT - 0.35) * 3.5) * 4 : 0;
      a.ballPos.z = Math.max(0, dropZ + bounce);
      if (a.trailPoints.length > 0 && Math.floor(a.resultTimer * 60) % 2 === 0) {
        a.trailPoints.shift();
      }
    } else {
      a.kickerZ = 0;
      a.kickerFrame = Math.floor(a.elapsed * 5) % 2 === 0 ? 'idle0' : 'idle1';
      a.celebShoutText = '';
      if (a.reboundVel) {
        a.ballPos.x += a.reboundVel.x * dt;
        a.ballPos.y += a.reboundVel.y * dt;
        a.reboundVel.x *= 0.96;
        a.reboundVel.y *= 0.96;
        a.reboundVz -= 95 * dt;
        a.ballPos.z += a.reboundVz * dt;
        if (a.ballPos.z < 0) {
          a.ballPos.z = 0;
          a.reboundVz = Math.abs(a.reboundVz) * 0.45;
        }
        a.ballSpin = Math.floor(a.elapsed * 22);
      } else {
        a.ballPos.z = Math.max(0, a.ballPos.z - 28 * dt);
      }
      if (a.trailPoints.length > 0) a.trailPoints.shift();
    }

    if (a.resultTimer >= RESULT_HOLD) {
      if (state.isRecording) {
        finishRecording();
      } else if (state.gameMode === 'challenge') {
        onChallengeShotComplete();
      } else {
        resetAnimToEdit();
      }
    }
  }

  /* --------------------------------------------------------------------------
     18B. 5球任意球闯关小游戏引擎（适合小红书手机竖屏游玩与晒分）
     -------------------------------------------------------------------------- */
  const CHALLENGE_ROUNDS = [
    {
      title: '第1关 · 禁区弧顶热身（3人人墙）',
      kickerRel: { x: 0.0, y: 0.72 },
      gkRelX: -0.28,
      wallCount: 3,
      wallRel: { x: 0.08, y: 0.42 },
      lying: false,
      ctrlCount: 1,
      initApex: 22,
      initGoalH: 13
    },
    {
      title: '第2关 · 黄金弯刀绕射（4人人墙）',
      kickerRel: { x: -0.22, y: 0.78 },
      gkRelX: 0.30,
      wallCount: 4,
      wallRel: { x: -0.18, y: 0.44 },
      lying: false,
      ctrlCount: 2,
      initApex: 24,
      initGoalH: 14
    },
    {
      title: '第3关 · 贴地斩 or 高抛越墙（5人高墙）',
      kickerRel: { x: 0.16, y: 0.75 },
      gkRelX: -0.32,
      wallCount: 5,
      wallRel: { x: 0.14, y: 0.43 },
      lying: false,
      ctrlCount: 2,
      initApex: 18,
      initGoalH: 12
    },
    {
      title: '第4关 · 躺人墙封底！禁止贴地斩',
      kickerRel: { x: 0.24, y: 0.78 },
      gkRelX: -0.24,
      wallCount: 4,
      wallRel: { x: 0.18, y: 0.44 },
      lying: true,
      ctrlCount: 2,
      initApex: 16,
      initGoalH: 11
    },
    {
      title: '第5关 · 30米绝杀世界波（终极双墙）',
      kickerRel: { x: 0.06, y: 0.86 },
      gkRelX: 0.0,
      wallCount: 4,
      wallRel: { x: 0.08, y: 0.48 },
      lying: true,
      ctrlCount: 2,
      initApex: 22,
      initGoalH: 14
    }
  ];

  function getChallengeRank(score, goals) {
    if (goals === 5 && score >= 700) return { title: 'S+ 任意球之神', desc: '5 脚全中且屡挂死角！弧线与高度掌控已臻化境！' };
    if (goals >= 4) return { title: 'S 世界波大师', desc: '人墙在你面前形同虚设，堪称任意球大师！' };
    if (goals >= 3) return { title: 'A 黄金右脚', desc: '脚法精准，关键球极具威胁，再练一脚直冲 S 级！' };
    if (goals >= 1) return { title: 'B 禁区杀手', desc: '已有破门实力，试着多用 H 高度手柄绕开/越过人墙！' };
    return { title: 'C 快乐足球大使', desc: '差点运气！试试拉大 C1/C2 弧线，或调高 H 越过起跳人墙！' };
  }

  function renderChallengeBar() {
    const ch = state.challenge;
    const roundIdx = Math.min(ch.round, CHALLENGE_ROUNDS.length - 1);
    const cfg = CHALLENGE_ROUNDS[roundIdx];
    el.chRoundBadge.textContent = `第 ${roundIdx + 1} / ${CHALLENGE_ROUNDS.length} 关`;
    el.chMissionTitle.textContent = cfg.title;
    el.chScoreVal.textContent = String(ch.score);
    if (el.chBestBox && el.chBestVal) {
      if (ch.bestScore > 0) {
        el.chBestBox.classList.remove('hidden');
        el.chBestVal.textContent = String(ch.bestScore);
      } else {
        el.chBestBox.classList.add('hidden');
      }
    }

    const dots = el.chDots.querySelectorAll('.ch-dot');
    dots.forEach((dot, i) => {
      dot.className = 'ch-dot';
      if (i < ch.results.length) {
        dot.classList.add(ch.results[i]);
      } else if (i === ch.round && !ch.finished) {
        dot.classList.add('current');
      }
    });
  }

  function loadChallengeRound(roundIdx) {
    const cfg = CHALLENGE_ROUNDS[roundIdx];
    if (!cfg) return;
    const geom = getPitchGeometry(state.pixW, state.pixH, state.aspect);
    const spanY = geom.pitchBottom - geom.goalLineY;
    const halfSpread = geom.isPortrait ? 84 : 112;

    state.ctrlCount = cfg.ctrlCount;
    state.apexHeight = cfg.initApex;
    state.goalEntryHeight = cfg.initGoalH;

    const kx = Math.round(geom.cx + cfg.kickerRel.x * halfSpread);
    const ky = Math.round(geom.goalLineY + spanY * cfg.kickerRel.y);
    state.kicker.x = kx;
    state.kicker.y = ky;

    state.gk.x = Math.round(geom.cx + cfg.gkRelX * (geom.goalW * 0.48));
    state.gk.y = Math.round(geom.goalLineY + 10);

    // 生成本关防守人墙（站立 + 可选躺人墙）
    const spacing = 14;
    const wxCenter = Math.round(geom.cx + cfg.wallRel.x * halfSpread);
    const wy = Math.round(geom.goalLineY + spanY * cfg.wallRel.y);
    const startX = wxCenter - ((cfg.wallCount - 1) * spacing) / 2;
    state.wall = [];
    for (let i = 0; i < cfg.wallCount; i++) {
      state.wall.push({
        x: Math.round(startX + i * spacing),
        y: wy,
        hair: HAIR_COLORS[(i + roundIdx) % HAIR_COLORS.length],
        lying: false
      });
    }
    state.lyingWallEnabled = cfg.lying;
    if (cfg.lying) {
      state.wall.push({
        x: wxCenter,
        y: wy - 8,
        hair: '#1e130c',
        lying: true
      });
    }

    // 给定一个中立初始轨迹，让玩家亲手拖拽调出绝杀弧线！
    const bendDir = cfg.kickerRel.x >= 0 ? 1 : -1;
    state.ctrl1 = { x: Math.round(kx + bendDir * 36), y: Math.round(geom.goalLineY + spanY * 0.56) };
    state.ctrl2 = { x: Math.round(geom.cx + bendDir * 24), y: Math.round(geom.goalLineY + spanY * 0.24) };
    state.target = { x: Math.round(geom.cx), y: Math.round(geom.goalBackBaseY + 4) };

    // 更新记分牌显示闯关进度
    state.scoreboard.homeScore = state.challenge.results.filter((r) => r === 'goal').length;
    state.scoreboard.awayScore = state.challenge.results.filter((r) => r === 'miss').length;
    state.scoreboard.awayName = 'DEF';
    state.scoreboard.time = `R${roundIdx + 1}/5`;

    syncControlsFromState();
    resetAnimToEdit();
    renderChallengeBar();
    updateOutcomeBadge();
  }

  function startChallenge() {
    const prevBest = state.challenge.bestScore || 0;
    state.challenge = {
      round: 0,
      score: 0,
      bestScore: prevBest,
      streak: 0,
      results: [],
      finished: false,
      lastBonusText: ''
    };
    el.challengeModal.classList.add('hidden');
    loadChallengeRound(0);
  }

  function onChallengeShotComplete() {
    const ch = state.challenge;
    const a = state.anim;
    const geom = getPitchGeometry(state.pixW, state.pixH, state.aspect);

    if (a.outcome === 'goal') {
      ch.results.push('goal');
      ch.streak += 1;
      const isCorner =
        a.goalCrossZ >= 13 ||
        Math.abs(a.goalCrossX - geom.goalLeft) <= 15 ||
        Math.abs(a.goalCrossX - geom.goalRight) <= 15;
      const basePts = isCorner ? 150 : 100;
      const streakPts = (ch.streak - 1) * 30;
      ch.score += basePts + streakPts;
    } else {
      ch.results.push('miss');
      ch.streak = 0;
    }

    ch.round += 1;
    if (ch.score > ch.bestScore) {
      ch.bestScore = ch.score;
      xhsBridge.saveBestScore(ch.bestScore);
    }
    renderChallengeBar();

    if (ch.round >= CHALLENGE_ROUNDS.length) {
      ch.finished = true;
      resetAnimToEdit();
      showChallengeSummaryModal();
    } else {
      loadChallengeRound(ch.round);
    }
  }

  function showChallengeSummaryModal() {
    const ch = state.challenge;
    const goals = ch.results.filter((r) => r === 'goal').length;
    const rank = getChallengeRank(ch.score, goals);
    const leg = LEGENDS[state.activeLegend];

    el.modalRankTitle.textContent = rank.title;
    el.modalFinalScore.textContent = String(ch.score);
    el.modalGoalsHit.textContent = `${goals} / ${CHALLENGE_ROUNDS.length}`;
    el.modalLegendName.textContent = leg ? leg.displayName : state.names.kicker;
    el.modalSummaryText.textContent = rank.desc;
    el.challengeModal.classList.remove('hidden');
  }

  function setGameMode(mode) {
    if (state.isRecording) return;
    state.gameMode = mode;
    const isCh = mode === 'challenge';
    document.body.classList.toggle('mode-challenge', isCh);
    el.challengeBar.classList.toggle('hidden', !isCh);
    el.btnModeChallenge.classList.toggle('active', isCh);
    el.btnModeDirector.classList.toggle('active', !isCh);

    if (isCh) {
      startChallenge();
    } else {
      el.challengeModal.classList.add('hidden');
      applyPreset('carlos');
    }
    updatePlayButtonsUI();
    updateOutcomeBadge();
  }

  // 8 大传奇球星专属进球庆祝动作驱动
  function updateLegendCelebration(a, geom, dt) {
    const t = a.resultTimer;
    const leg = state.activeLegend || 'carlos';
    const minX = geom.botMarginX + 16;
    const maxX = geom.W - geom.botMarginX - 16;
    const minY = geom.goalLineY + 24;
    const maxY = geom.pitchBottom - 6;

    const spawnBurst = (x, y, colors, count, vyMin = -34, vyMax = -10) => {
      for (let i = 0; i < count; i++) {
        state.sparks.push({
          x: x + (Math.random() - 0.5) * 10,
          y: y + (Math.random() - 0.5) * 5,
          vx: (Math.random() - 0.5) * 38,
          vy: vyMin + Math.random() * (vyMax - vyMin),
          color: colors[i % colors.length],
          life: 0.35 + Math.random() * 0.25
        });
      }
    };

    if (leg === 'ronaldo') {
      if (t < 0.45) {
        const dir = state.kicker.x < geom.cx ? 1 : -1;
        a.kickerPos.x = clamp(a.kickerPos.x + dir * 36 * dt, minX, maxX);
        a.kickerPos.y = clamp(a.kickerPos.y - 16 * dt, minY, maxY);
        a.kickerZ = 0;
        a.kickerFrame = Math.floor(t * 14) % 2 === 0 ? 'run0' : 'run1';
      } else if (t < 0.92) {
        const jp = (t - 0.45) / 0.47;
        a.kickerZ = Math.round(Math.sin(jp * Math.PI) * 16);
        a.kickerFrame = 'celebSiuJump';
      } else {
        a.kickerZ = 0;
        a.kickerFrame = 'celebSiuLand';
        a.celebShoutText = 'BOOM!!';
        if (a.celebStepSpawned < 1) {
          a.celebStepSpawned = 1;
          a.screenShake = 2.6;
          spawnKickDust(a.kickerPos.x, a.kickerPos.y);
          spawnBurst(a.kickerPos.x, a.kickerPos.y - 16, ['#facc15', '#ffffff', '#38bdf8'], 16, -42, -10);
        }
      }
    } else if (leg === 'messi') {
      if (t < 0.50) {
        const toCx = Math.sign(geom.cx - a.kickerPos.x);
        a.kickerPos.x = clamp(a.kickerPos.x + toCx * 24 * dt, minX, maxX);
        a.kickerPos.y = clamp(a.kickerPos.y - 14 * dt, minY, maxY);
        a.kickerZ = 0;
        a.kickerFrame = Math.floor(t * 12) % 2 === 0 ? 'run0' : 'run1';
      } else {
        a.kickerZ = Math.round(Math.abs(Math.sin((t - 0.5) * 4)) * 1);
        a.kickerFrame = 'celebMessiSky';
        if (Math.random() < 0.4) {
          spawnBurst(a.kickerPos.x, a.kickerPos.y - 22, ['#fef08a', '#facc15', '#ffffff'], 1, -30, -14);
        }
      }
    } else if (leg === 'ronaldinho') {
      a.kickerFrame = Math.floor(t * 7.5) % 2 === 0 ? 'celebSambaL' : 'celebSambaR';
      a.kickerZ = Math.round(Math.abs(Math.sin(t * 11)) * 3);
      a.kickerPos.x = clamp(state.kicker.x + Math.sin(t * 7) * 6, minX, maxX);
      a.celebShoutText = t > 0.25 ? 'SAMBA!' : '';
      if (Math.random() < 0.42) {
        spawnBurst(a.kickerPos.x, a.kickerPos.y - 18, ['#facc15', '#22c55e', '#38bdf8', '#f472b6'], 1, -32, -12);
      }
    } else if (leg === 'carlos') {
      const dir = state.kicker.x < geom.cx ? 1 : -1;
      a.kickerPos.x = clamp(a.kickerPos.x + dir * 32 * dt, minX, maxX);
      a.kickerPos.y = clamp(a.kickerPos.y - 12 * dt, minY, maxY);
      a.kickerZ = Math.round(Math.abs(Math.sin(t * 13)) * 3);
      a.kickerFrame = 'celebAirplane';
      if (Math.random() < 0.4) {
        state.dust.push({ x: a.kickerPos.x, y: a.kickerPos.y - 1, vx: -dir * 14, vy: 4, size: 1, color: '#dcfce7', life: 0.25 });
      }
    } else if (leg === 'beckham') {
      const dir = state.kicker.x <= geom.cx ? 1 : -1;
      if (t < 0.42) {
        a.kickerPos.x = clamp(a.kickerPos.x + dir * 36 * dt, minX, maxX);
        a.kickerPos.y = clamp(a.kickerPos.y - 16 * dt, minY, maxY);
        a.kickerZ = 0;
        a.kickerFrame = Math.floor(t * 14) % 2 === 0 ? 'run0' : 'run1';
      } else {
        const slideSpeed = Math.max(0, 42 * Math.exp(-(t - 0.42) * 2.1));
        a.kickerPos.x = clamp(a.kickerPos.x + dir * slideSpeed * dt, minX, maxX);
        a.kickerPos.y = clamp(a.kickerPos.y - slideSpeed * 0.28 * dt, minY, maxY);
        a.kickerZ = 0;
        a.kickerFrame = 'celebKneeSlide';
        if (slideSpeed > 5 && Math.random() < 0.72) {
          state.dust.push({
            x: a.kickerPos.x - dir * 4,
            y: a.kickerPos.y - 1,
            vx: -dir * (12 + Math.random() * 14),
            vy: -6 - Math.random() * 12,
            size: Math.random() > 0.5 ? 2 : 1,
            color: Math.random() > 0.4 ? '#4ade80' : '#f8fafc',
            life: 0.30
          });
        }
      }
    } else if (leg === 'kroos') {
      if (t < 0.45) {
        a.kickerPos.y = clamp(a.kickerPos.y - 18 * dt, minY, maxY);
        a.kickerZ = 0;
        a.kickerFrame = Math.floor(t * 11) % 2 === 0 ? 'run0' : 'run1';
      } else if (t < 1.0) {
        const jp = (t - 0.45) / 0.55;
        a.kickerZ = Math.round(Math.sin(jp * Math.PI) * 9);
        a.kickerFrame = 'celebKroosFist';
        if (a.celebStepSpawned < 1) {
          a.celebStepSpawned = 1;
          spawnBurst(a.kickerPos.x + 5, a.kickerPos.y - 22, ['#ffffff', '#38bdf8', '#facc15'], 12, -30, -8);
        }
      } else {
        a.kickerZ = 0;
        a.kickerFrame = 'celebKroosFist';
      }
    } else if (leg === 'juninho') {
      a.kickerPos.y = clamp(a.kickerPos.y - (t < 0.35 ? 14 * dt : 0), minY, maxY);
      const beat = Math.floor(t * 8) % 2;
      a.kickerFrame = beat === 0 ? 'celebChestPound0' : 'celebChestPound1';
      a.kickerZ = beat === 1 ? 2 : 0;
      if (beat === 1 && Math.random() < 0.45) {
        spawnBurst(a.kickerPos.x, a.kickerPos.y - 14, ['#ef4444', '#3b82f6', '#ffffff'], 2, -28, -6);
      }
    } else if (leg === 'pele') {
      if (t < 0.28) {
        a.kickerPos.y = clamp(a.kickerPos.y - 16 * dt, minY, maxY);
        a.kickerZ = 0;
        a.kickerFrame = 'run0';
      } else {
        const cycle = (t - 0.28) % 1.15;
        const jp = Math.min(1, cycle / 0.72);
        a.kickerZ = cycle < 0.72 ? Math.round(Math.sin(jp * Math.PI) * 15) : 0;
        a.kickerFrame = 'celebPelePunch';
        a.celebShoutText = 'KING!';
        if (a.celebStepSpawned < 1) {
          a.celebStepSpawned = 1;
          spawnBurst(a.kickerPos.x + 4, a.kickerPos.y - 24, ['#facc15', '#fef08a', '#ffffff'], 18, -40, -8);
        }
      }
    }
  }

  /* --------------------------------------------------------------------------
     19. 主渲染循环（低分辨率渲染 -> 整数倍无抗锯齿输出）
     -------------------------------------------------------------------------- */
  function renderFrame(dt) {
    const geom = getPitchGeometry(state.pixW, state.pixH, state.aspect);
    pCtx.imageSmoothingEnabled = false;
    outCtx.imageSmoothingEnabled = false;

    pCtx.save();
    if (state.anim.screenShake > 0.2) {
      const sx = Math.round((Math.random() - 0.5) * state.anim.screenShake * 2);
      const sy = Math.round((Math.random() - 0.5) * state.anim.screenShake * 2);
      pCtx.translate(sx, sy);
    }

    drawPitchAndStadium(pCtx, geom);
    drawGoalBackAndNet(pCtx, geom);

    const idleIdx = Math.floor(state.globalTime * 3.5) % 2;
    const drawList = [];

    // 守门员
    const gkPalette = makeKitPalette(state.kits.gkPrimary, state.kits.gkSecondary, state.gk.hair, true);
    drawList.push({
      y: state.anim.gkPos.y,
      draw: () => {
        let mat;
        if (state.mode === 'playing' && state.anim.gkState === 'diveLeft') mat = PLAYER_SPRITES.gkDiveLeft;
        else if (state.mode === 'playing' && state.anim.gkState === 'diveRight') mat = PLAYER_SPRITES.gkDiveRight;
        else mat = idleIdx === 0 ? PLAYER_SPRITES.gkIdle0 : PLAYER_SPRITES.gkIdle1;
        drawSpriteMatrix(pCtx, mat, state.anim.gkPos.x, state.anim.gkPos.y, gkPalette, 0);
        if (state.showPlayerNames && state.names.gk) {
          drawPlayerNameTag(pCtx, state.names.gk, state.anim.gkPos.x, state.anim.gkPos.y, state.kits.gkPrimary);
        }
      }
    });

    // 人墙（站立高跃起跳 + 躺人墙横卧防地滚球）
    const lyingIdx = state.wall.findIndex((p) => p.lying);
    const wallLabelIdx = lyingIdx !== -1 ? lyingIdx : (state.wall.length > 0 ? Math.floor(state.wall.length / 2) : -1);
    state.wall.forEach((def, idx) => {
      const pal = makeKitPalette(state.kits.awayPrimary, state.kits.awaySecondary, def.hair, false);
      drawList.push({
        y: def.y,
        draw: () => {
          if (def.lying) {
            const flinch = state.mode === 'playing' && state.anim.phase === 'flight' && state.anim.wallJumpZ > 1;
            const mat = flinch ? PLAYER_SPRITES.wallLyingFlinch : PLAYER_SPRITES.wallLying;
            drawSpriteMatrix(pCtx, mat, def.x, def.y, pal, 0);
          } else {
            const jumping = state.mode === 'playing' && state.anim.wallJumpZ > 0.5;
            const mat = jumping
              ? PLAYER_SPRITES.wallJump
              : ((idx + idleIdx) % 2 === 0 ? PLAYER_SPRITES.idle0 : PLAYER_SPRITES.idle1);
            drawSpriteMatrix(pCtx, mat, def.x, def.y, pal, jumping ? state.anim.wallJumpZ : 0);
          }
          if (state.showPlayerNames && state.names.wall && idx === wallLabelIdx) {
            drawPlayerNameTag(pCtx, state.names.wall, def.x, def.y, state.kits.awayPrimary);
          }
        }
      });
    });

    // 主罚传奇球星
    const activeLegendCfg = LEGENDS[state.activeLegend] || null;
    const homePalette = makeKitPalette(
      state.kits.homePrimary,
      state.kits.homeSecondary,
      state.kicker.hair,
      false,
      activeLegendCfg
    );
    drawList.push({
      y: state.anim.kickerPos.y,
      draw: () => {
        const frameKey = state.mode === 'playing' ? state.anim.kickerFrame : (idleIdx === 0 ? 'idle0' : 'idle1');
        const mat = PLAYER_SPRITES[frameKey] || PLAYER_SPRITES.idle0;
        const kz = state.mode === 'playing' ? (state.anim.kickerZ || 0) : 0;
        drawSpriteMatrix(pCtx, mat, state.anim.kickerPos.x, state.anim.kickerPos.y, homePalette, kz, activeLegendCfg);

        if (state.mode === 'playing' && state.anim.phase === 'result' && state.anim.celebShoutText) {
          const shout = state.anim.celebShoutText;
          const sw = measurePixelText(shout, 1);
          const sx = Math.round(clamp(state.anim.kickerPos.x - sw / 2, 4, state.pixW - sw - 4));
          const sy = Math.round(Math.max(geom.pitchTop + 2, state.anim.kickerPos.y - 31 - kz));
          const flash = Math.floor(state.globalTime * 12) % 2 === 0;
          fillPx(pCtx, sx - 2, sy - 1, sw + 4, 9, '#0b0d14');
          fillPx(pCtx, sx - 1, sy, sw + 2, 7, flash ? '#facc15' : '#ffffff');
          drawPixelText(pCtx, shout, sx, sy, '#0b0d14', 1);
        }

        if (state.showPlayerNames && state.names.kicker) {
          drawPlayerNameTag(pCtx, state.names.kicker, state.anim.kickerPos.x, state.anim.kickerPos.y, '#facc15');
        }
      }
    });

    // 球门内深度排序：进网的球在门框横梁之后，高出横梁打飞的球则在门框横梁之前！
    const ballInsideGoalMouth =
      state.anim.ballPos.y <= geom.goalLineY + 1 &&
      state.anim.ballPos.z <= geom.goalHeight - 1 &&
      state.anim.ballPos.x >= geom.goalLeft &&
      state.anim.ballPos.x <= geom.goalRight;

    drawEnergyTrail(pCtx, (pt) => pt.y <= geom.goalLineY + 1 && pt.z <= geom.goalHeight - 1);
    if (ballInsideGoalMouth) {
      drawPixelBall(pCtx, state.anim.ballPos.x, state.anim.ballPos.y, state.anim.ballPos.z, state.anim.ballSpin);
    }

    drawGoalFrontFrame(pCtx, geom);

    // 按 Y 轴深度绘制球员；若足球以低贴地斩从起跳人墙脚下穿过，也自然遵守 Y 深度
    drawList.sort((a, b) => a.y - b.y);
    drawList.forEach((item) => item.draw());

    // 场内及横梁上方的能量尾迹与足球
    drawEnergyTrail(pCtx, (pt) => !(pt.y <= geom.goalLineY + 1 && pt.z <= geom.goalHeight - 1));
    if (!ballInsideGoalMouth) {
      drawPixelBall(pCtx, state.anim.ballPos.x, state.anim.ballPos.y, state.anim.ballPos.z, state.anim.ballSpin);
    }

    updateAndDrawParticles(pCtx, dt);

    if (state.mode === 'edit' && !state.isRecording) {
      drawBezierEditor(pCtx, geom);
      drawHoverReticle(pCtx);
    }

    pCtx.restore();

    drawScoreboardHUD(pCtx, geom);
    drawPowerBarHUD(pCtx, geom);
    drawResultBannerHUD(pCtx, geom);

    outCtx.imageSmoothingEnabled = false;
    outCtx.clearRect(0, 0, canvas.width, canvas.height);
    outCtx.drawImage(pixelCanvas, 0, 0, state.pixW, state.pixH, 0, 0, canvas.width, canvas.height);
  }

  let lastFrameTs = 0;
  let rafId = 0;

  function tick(ts) {
    if (document.hidden) {
      rafId = 0;
      return;
    }
    if (!lastFrameTs) lastFrameTs = ts;
    const dt = Math.min(0.05, (ts - lastFrameTs) / 1000);
    lastFrameTs = ts;
    updateAnimation(dt);
    renderFrame(dt);
    rafId = requestAnimationFrame(tick);
  }

  function startRenderLoop() {
    if (rafId) return;
    lastFrameTs = 0;
    rafId = requestAnimationFrame(tick);
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else {
      startRenderLoop();
    }
  });

  /* --------------------------------------------------------------------------
     20. 鼠标与触屏拖拽交互（球员、人墙、C1/C2、H 高度手柄、终点 + 双击切换躺卧）
     -------------------------------------------------------------------------- */
  function clientToPixelCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * state.pixW,
      y: ((clientY - rect.top) / rect.height) * state.pixH
    };
  }

  function hitTest(px, py, isTouch = false) {
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const p = { x: px, y: py };
    const pad = isTouch ? 7 : 0;

    // 优先命中 H 高度手柄、终点、C1/C2
    const analysis = analyzeShotOutcome();
    const hPos = getApexHandlePos(analysis.lut, analysis.crossU);
    if (dist(p, hPos) <= 11 + pad) return { type: 'apexH', groundY: hPos.groundY };
    if (dist(p, state.target) <= 11 + pad) return { type: 'target' };
    if (dist(p, state.ctrl1) <= 11 + pad) return { type: 'ctrl1' };
    if (state.ctrlCount === 2 && dist(p, state.ctrl2) <= 11 + pad) return { type: 'ctrl2' };

    // 5球闯关模式下锁定防守球员与罚球点，保证闯关公平性！
    if (state.gameMode === 'challenge') return null;

    if (dist(p, { x: state.kicker.x, y: state.kicker.y - 10 }) <= 12 + pad) return { type: 'kicker' };
    if (dist(p, { x: state.gk.x, y: state.gk.y - 10 }) <= 12 + pad) return { type: 'gk' };
    for (let i = state.wall.length - 1; i >= 0; i--) {
      const def = state.wall[i];
      if (def.lying) {
        if (Math.abs(px - def.x) <= 14 + pad && Math.abs(py - (def.y - 4)) <= 8 + pad) {
          return { type: 'wall', index: i };
        }
      } else if (dist(p, { x: def.x, y: def.y - 10 }) <= 11 + pad) {
        return { type: 'wall', index: i };
      }
    }
    return null;
  }

  function onPointerDown(e) {
    if (state.mode !== 'edit' || state.isRecording) return;
    const pt = clientToPixelCoords(e.clientX, e.clientY);
    const hit = hitTest(pt.x, pt.y, e.pointerType === 'touch');
    if (hit) {
      state.dragItem = hit;
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = hit.type === 'apexH' ? 'ns-resize' : 'grabbing';
    }
  }

  function onPointerMove(e) {
    if (state.mode !== 'edit' || state.isRecording) {
      canvas.style.cursor = 'default';
      return;
    }
    const pt = clientToPixelCoords(e.clientX, e.clientY);
    const geom = getPitchGeometry(state.pixW, state.pixH, state.aspect);

    if (!state.dragItem) {
      const hit = hitTest(pt.x, pt.y);
      state.hoverItem = hit;
      canvas.style.cursor = hit ? (hit.type === 'apexH' ? 'ns-resize' : 'grab') : 'default';
      return;
    }

    const x = Math.round(clamp(pt.x, 12, state.pixW - 12));
    const y = Math.round(clamp(pt.y, geom.goalBackBaseY + 1, geom.pitchBottom - 4));
    const item = state.dragItem;

    if (item.type === 'apexH') {
      // 上下拖拽 H 手柄直接改变球飞行最高高度，并同步联动过门线高度（若过低/过高自然衔接）
      const newApex = Math.round(clamp(item.groundY - pt.y, 1, 44));
      state.apexHeight = newApex;
      if (newApex <= 6) {
        state.goalEntryHeight = Math.min(state.goalEntryHeight, newApex);
      } else if (state.goalEntryHeight > newApex) {
        state.goalEntryHeight = newApex;
      }
      syncHeightControlsUI();
    } else if (item.type === 'ctrl1') {
      state.ctrl1.x = x;
      state.ctrl1.y = y;
    } else if (item.type === 'ctrl2') {
      state.ctrl2.x = x;
      state.ctrl2.y = y;
    } else if (item.type === 'target') {
      state.target.x = x;
      state.target.y = Math.round(clamp(pt.y, geom.goalBackBaseY + 2, geom.pitchBottom - 6));
    } else if (item.type === 'kicker') {
      state.kicker.x = Math.round(clamp(pt.x, geom.botMarginX + 12, state.pixW - geom.botMarginX - 12));
      state.kicker.y = Math.round(clamp(pt.y + 8, geom.goalLineY + 22, geom.pitchBottom - 4));
    } else if (item.type === 'gk') {
      state.gk.x = Math.round(clamp(pt.x, geom.goalLeft - 10, geom.goalRight + 10));
      state.gk.y = Math.round(clamp(pt.y + 8, geom.goalLineY + 4, geom.goalLineY + 42));
    } else if (item.type === 'wall' && state.wall[item.index]) {
      state.wall[item.index].x = Math.round(clamp(pt.x, geom.topMarginX + 10, state.pixW - geom.topMarginX - 10));
      state.wall[item.index].y = Math.round(clamp(pt.y + 8, geom.goalLineY + 14, geom.pitchBottom - 8));
    }

    updateOutcomeBadge();
  }

  function onPointerUp(e) {
    if (state.dragItem) {
      state.dragItem = null;
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
      canvas.style.cursor = state.hoverItem ? 'grab' : 'default';
    }
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  canvas.addEventListener('dblclick', (e) => {
    if (state.mode !== 'edit' || state.isRecording || state.gameMode === 'challenge') return;
    const pt = clientToPixelCoords(e.clientX, e.clientY);
    const hit = hitTest(pt.x, pt.y, false);
    if (hit && hit.type === 'wall' && state.wall[hit.index]) {
      state.wall[hit.index].lying = !state.wall[hit.index].lying;
      state.lyingWallEnabled = state.wall.some((p) => p.lying);
      syncControlsFromState();
      updateOutcomeBadge();
    }
  });

  /* --------------------------------------------------------------------------
     20B. 小红书 3:4 像素战绩/名场面海报生成器（支持手机长按保存 + PNG 下载）
     -------------------------------------------------------------------------- */
  function generateSharePoster() {
    const posterW = 792;
    const posterH = 1056;
    const pc = document.createElement('canvas');
    pc.width = posterW;
    pc.height = posterH;
    const ctx = pc.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    // 暗色复古像素边框背景
    ctx.fillStyle = '#0c101b';
    ctx.fillRect(0, 0, posterW, posterH);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, posterW - 24, posterH - 24);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, posterW - 48, posterH - 48);

    // 顶部标题栏
    ctx.fillStyle = '#161e31';
    ctx.fillRect(30, 30, posterW - 60, 108);
    ctx.fillStyle = '#facc15';
    ctx.font = '900 36px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('像素任意球大师 · 16-BIT', posterW / 2, 82);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 18px Consolas, monospace';
    const subBrand = (state.adText || 'PIXEL FREEKICK 16-BIT').trim().toUpperCase();
    ctx.fillText(subBrand, posterW / 2, 118);

    // 中部球场画面截图（保持原比例居中铺入，严格关闭抗锯齿）
    const boxX = 36;
    const boxY = 156;
    const boxW = posterW - 72;
    const boxH = 620;
    ctx.fillStyle = '#06090e';
    ctx.fillRect(boxX - 4, boxY - 4, boxW + 8, boxH + 8);

    const srcRatio = canvas.width / canvas.height;
    let drawW = boxW;
    let drawH = Math.round(drawW / srcRatio);
    if (drawH > boxH) {
      drawH = boxH;
      drawW = Math.round(drawH * srcRatio);
    }
    const drawX = Math.round(boxX + (boxW - drawW) / 2);
    const drawY = Math.round(boxY + (boxH - drawH) / 2);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(canvas, 0, 0, canvas.width, canvas.height, drawX, drawY, drawW, drawH);

    // 底部战绩 / 球星签名卡片
    const footY = 796;
    ctx.fillStyle = '#151c2e';
    ctx.fillRect(36, footY, posterW - 72, 212);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.strokeRect(36, footY, posterW - 72, 212);

    const leg = LEGENDS[state.activeLegend];
    const starName = state.names.kicker || (leg ? leg.displayName : '重炮手');
    const kitDesc = leg ? leg.kitLabel : '16-BIT 复古战袍';

    ctx.textAlign = 'left';
    if (state.gameMode === 'challenge') {
      const ch = state.challenge;
      const goals = ch.results.filter((r) => r === 'goal').length;
      const rank = getChallengeRank(ch.score, goals);

      ctx.fillStyle = '#facc15';
      ctx.font = '900 34px "Microsoft YaHei", "PingFang SC", sans-serif';
      ctx.fillText(rank.title, 62, footY + 54);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '700 22px "Microsoft YaHei", "PingFang SC", sans-serif';
      ctx.fillText(`出战球星：${starName}（${kitDesc}）`, 62, footY + 98);

      ctx.fillStyle = '#4ade80';
      ctx.font = '800 24px Consolas, "Microsoft YaHei", sans-serif';
      ctx.fillText(`5球战绩：${goals} / 5 命中    总分：${ch.score}`, 62, footY + 138);

      // 绘制 5 颗像素战绩方块
      for (let i = 0; i < 5; i++) {
        const res = ch.results[i];
        ctx.fillStyle = res === 'goal' ? '#22c55e' : res === 'miss' ? '#ef4444' : '#334155';
        ctx.fillRect(62 + i * 44, footY + 158, 32, 22);
        ctx.strokeStyle = '#0b0d14';
        ctx.lineWidth = 2;
        ctx.strokeRect(62 + i * 44, footY + 158, 32, 22);
      }
    } else {
      const info = analyzeShotOutcome();
      const verdict = info.outcome === 'goal' ? 'GOAL!! 世界波名场面' : '自由战术板编排';

      ctx.fillStyle = '#facc15';
      ctx.font = '900 32px "Microsoft YaHei", "PingFang SC", sans-serif';
      ctx.fillText(verdict, 62, footY + 56);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '700 22px "Microsoft YaHei", "PingFang SC", sans-serif';
      ctx.fillText(`主罚球星：${starName}（${kitDesc}）`, 62, footY + 102);

      ctx.fillStyle = '#38bdf8';
      ctx.font = '700 20px "Microsoft YaHei", "PingFang SC", sans-serif';
      ctx.fillText(`空中弧顶高度 H:${state.apexHeight}   过门线高度:${state.goalEntryHeight}   人墙:${state.wall.length}人`, 62, footY + 144);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 17px "Microsoft YaHei", "PingFang SC", sans-serif';
      ctx.fillText('16-BIT 复古像素足球 · 自由拖拽弧线与高度复刻经典任意球', 62, footY + 184);
    }

    const dataUrl = pc.toDataURL('image/png');
    state.lastPosterDataUrl = dataUrl;
    el.posterImg.src = dataUrl;
    el.posterModal.classList.remove('hidden');
  }

  /* --------------------------------------------------------------------------
     21. MediaRecorder 视频一键录制（符合小红书容器规范，走官方媒体保存 API）
     -------------------------------------------------------------------------- */
  let mediaRecorder = null;
  let recordedChunks = [];
  let activeMime = 'video/webm';

  function pickSupportedMimeType() {
    const candidates = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm'
    ];
    if (typeof MediaRecorder === 'undefined') return null;
    for (let i = 0; i < candidates.length; i++) {
      if (MediaRecorder.isTypeSupported(candidates[i])) return candidates[i];
    }
    return '';
  }

  function startVideoRecording() {
    if (state.isRecording) return;
    if (typeof MediaRecorder === 'undefined' || typeof canvas.captureStream !== 'function') {
      showToast('当前容器不支持实时录屏，推荐使用「生成海报」保存或发笔记', 3400);
      return;
    }

    audio.init();
    audio.startRecordKeepAlive();

    const videoStream = canvas.captureStream(60);
    const audioStream = audio.getRecordStream();
    const combinedTracks = videoStream.getVideoTracks().slice();
    if (audioStream) {
      const aTracks = audioStream.getAudioTracks();
      for (let i = 0; i < aTracks.length; i++) {
        combinedTracks.push(aTracks[i]);
      }
    }
    const combinedStream = new MediaStream(combinedTracks);

    const mimeType = pickSupportedMimeType();
    activeMime = mimeType || 'video/webm';
    recordedChunks = [];

    const options = { videoBitsPerSecond: 6000000 };
    if (mimeType) options.mimeType = mimeType;

    try {
      mediaRecorder = new MediaRecorder(combinedStream, options);
    } catch (err) {
      mediaRecorder = new MediaRecorder(combinedStream);
      activeMime = mediaRecorder.mimeType || 'video/webm';
    }

    mediaRecorder.ondataavailable = function (ev) {
      if (ev.data && ev.data.size > 0) recordedChunks.push(ev.data);
    };

    mediaRecorder.onstop = function () {
      audio.stopRecordKeepAlive();
      videoStream.getTracks().forEach(function (t) { t.stop(); });
      const blob = new Blob(recordedChunks, { type: activeMime });

      state.isRecording = false;
      resetAnimToEdit();
      updatePlayButtonsUI();

      // 仅在录制完成后转码并弹出确认窗，严禁在 onstop 无手势自动写相册！
      state.lastVideoDataUrl = '';
      const reader = new FileReader();
      reader.onload = function () {
        state.lastVideoDataUrl = typeof reader.result === 'string' ? reader.result : '';
        if (state.lastVideoDataUrl && el.videoModal) {
          el.videoModal.classList.remove('hidden');
        } else {
          showToast('视频转码失败，推荐使用「生成海报」保存或发笔记', 3200);
        }
      };
      reader.onerror = function () {
        showToast('视频读取失败，推荐使用「生成海报」保存或发笔记', 3200);
      };
      reader.readAsDataURL(blob);
    };

    state.isRecording = true;
    updatePlayButtonsUI();
    mediaRecorder.start(100);
    startPlayback(true);
  }

  function finishRecording() {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      mediaRecorder.stop();
    } else {
      state.isRecording = false;
      resetAnimToEdit();
      updatePlayButtonsUI();
    }
  }

  /* --------------------------------------------------------------------------
     22. 右侧导演控制台 DOM 事件绑定与状态同步
     -------------------------------------------------------------------------- */
  const el = {
    btnModeChallenge: document.getElementById('btnModeChallenge'),
    btnModeDirector: document.getElementById('btnModeDirector'),
    challengeBar: document.getElementById('challengeBar'),
    chRoundBadge: document.getElementById('chRoundBadge'),
    chMissionTitle: document.getElementById('chMissionTitle'),
    chDots: document.getElementById('chDots'),
    chScoreVal: document.getElementById('chScoreVal'),
    chBestBox: document.getElementById('chBestBox'),
    chBestVal: document.getElementById('chBestVal'),
    btnChRestart: document.getElementById('btnChRestart'),

    btnAspect169: document.getElementById('btnAspect169'),
    btnAspect34: document.getElementById('btnAspect34'),
    statusBadge: document.getElementById('statusBadge'),
    statusText: document.getElementById('statusText'),
    recOverlay: document.getElementById('recOverlay'),
    btnPlay: document.getElementById('btnPlay'),
    btnPoster: document.getElementById('btnPoster'),
    btnRecord: document.getElementById('btnRecord'),

    challengeModal: document.getElementById('challengeModal'),
    modalRankTitle: document.getElementById('modalRankTitle'),
    modalFinalScore: document.getElementById('modalFinalScore'),
    modalGoalsHit: document.getElementById('modalGoalsHit'),
    modalLegendName: document.getElementById('modalLegendName'),
    modalSummaryText: document.getElementById('modalSummaryText'),
    btnModalPoster: document.getElementById('btnModalPoster'),
    btnModalAgain: document.getElementById('btnModalAgain'),
    btnModalClose: document.getElementById('btnModalClose'),

    posterModal: document.getElementById('posterModal'),
    posterImg: document.getElementById('posterImg'),
    btnPosterSave: document.getElementById('btnPosterSave'),
    btnPosterPostNote: document.getElementById('btnPosterPostNote'),
    btnPosterClose: document.getElementById('btnPosterClose'),

    videoModal: document.getElementById('videoModal'),
    btnVideoSave: document.getElementById('btnVideoSave'),
    btnVideoClose: document.getElementById('btnVideoClose'),

    presetBtns: Array.from(document.querySelectorAll('.preset-btn')),
    legendBtns: Array.from(document.querySelectorAll('.legend-btn')),
    legendKitBadge: document.getElementById('legendKitBadge'),
    legendCelebDesc: document.getElementById('legendCelebDesc'),
    heightChips: Array.from(document.querySelectorAll('.h-chip')),
    btnCtrl1: document.getElementById('btnCtrl1'),
    btnCtrl2: document.getElementById('btnCtrl2'),
    shotSpeedRange: document.getElementById('shotSpeedRange'),
    shotSpeedVal: document.getElementById('shotSpeedVal'),
    shotLoftRange: document.getElementById('shotLoftRange'),
    shotLoftVal: document.getElementById('shotLoftVal'),
    goalHeightRange: document.getElementById('goalHeightRange'),
    goalHeightVal: document.getElementById('goalHeightVal'),
    togglePowerBar: document.getElementById('togglePowerBar'),

    btnWallMinus: document.getElementById('btnWallMinus'),
    btnWallPlus: document.getElementById('btnWallPlus'),
    wallCountDisplay: document.getElementById('wallCountDisplay'),
    toggleLyingWall: document.getElementById('toggleLyingWall'),
    togglePlayerNames: document.getElementById('togglePlayerNames'),
    playerNamesFields: document.getElementById('playerNamesFields'),
    kickerNameInput: document.getElementById('kickerNameInput'),
    gkNameInput: document.getElementById('gkNameInput'),
    lyingNameInput: document.getElementById('lyingNameInput'),

    homePrimary: document.getElementById('homePrimary'),
    homeSecondary: document.getElementById('homeSecondary'),
    awayPrimary: document.getElementById('awayPrimary'),
    awaySecondary: document.getElementById('awaySecondary'),
    gkPrimary: document.getElementById('gkPrimary'),
    gkSecondary: document.getElementById('gkSecondary'),

    adBoardInput: document.getElementById('adBoardInput'),
    toggleScoreboard: document.getElementById('toggleScoreboard'),
    scoreboardFields: document.getElementById('scoreboardFields'),
    homeNameInput: document.getElementById('homeNameInput'),
    homeScoreInput: document.getElementById('homeScoreInput'),
    awayScoreInput: document.getElementById('awayScoreInput'),
    awayNameInput: document.getElementById('awayNameInput'),
    matchTimeInput: document.getElementById('matchTimeInput'),
    toggleAudio: document.getElementById('toggleAudio')
  };

  function updatePlayButtonsUI() {
    if (state.isRecording) {
      el.btnPlay.disabled = true;
      el.btnRecord.disabled = true;
      el.btnAspect169.disabled = true;
      el.btnAspect34.disabled = true;
      el.recOverlay.classList.remove('hidden');
      el.statusBadge.className = 'status-badge recording';
      el.statusText.textContent = '正在录制 16-bit 视频与音效...';
      return;
    }

    el.recOverlay.classList.add('hidden');
    el.btnRecord.disabled = false;
    el.btnPlay.disabled = false;
    el.btnAspect169.disabled = state.mode === 'playing';
    el.btnAspect34.disabled = state.mode === 'playing';

    if (state.mode === 'playing') {
      el.btnPlay.classList.add('is-stop');
      el.btnPlay.innerHTML = state.gameMode === 'challenge'
        ? '<span class="btn-icon">⚽</span> 射门进行中...'
        : '<span class="btn-icon">■</span> 停止并返回编辑';
      el.statusBadge.className = 'status-badge playing';
      el.statusText.textContent = state.gameMode === 'challenge' ? '任意球射门演出中...' : '预览播放中...';
    } else {
      el.btnPlay.classList.remove('is-stop');
      el.btnPlay.innerHTML = state.gameMode === 'challenge'
        ? '<span class="btn-icon">⚽</span> 起脚射门！'
        : '<span class="btn-icon">▶</span> 播放预览';
      el.statusBadge.className = 'status-badge';
      el.statusText.textContent = state.gameMode === 'challenge'
        ? '5球闯关 · 拖拽弧线与 H 高度后射门'
        : '编辑模式 · 拖拽球员与弧线';
    }
  }

  function syncHeightControlsUI() {
    el.shotLoftRange.value = String(state.apexHeight);
    const apexLabel = state.apexHeight <= 5 ? '贴地斩' : state.apexHeight >= 28 ? '高吊越墙' : '弧线';
    el.shotLoftVal.textContent = `${state.apexHeight} ${apexLabel}`;

    el.goalHeightRange.value = String(state.goalEntryHeight);
    const ghLabel =
      state.goalEntryHeight > 22 ? '高出横梁' :
      state.goalEntryHeight >= 14 ? '上角死角' :
      state.goalEntryHeight <= 5 ? '低平地滚' : '中路高度';
    el.goalHeightVal.textContent = `${state.goalEntryHeight} ${ghLabel}`;

    el.heightChips.forEach((chip) => {
      const m = chip.dataset.height;
      const isMatch =
        (m === 'ground' && state.apexHeight <= 5 && state.goalEntryHeight <= 4) ||
        (m === 'topbin' && state.apexHeight >= 24 && state.apexHeight <= 33 && state.goalEntryHeight >= 13 && state.goalEntryHeight <= 20) ||
        (m === 'sky' && state.goalEntryHeight > 23);
      chip.classList.toggle('active', isMatch);
    });
  }

  function syncControlsFromState() {
    el.btnCtrl1.classList.toggle('active', state.ctrlCount === 1);
    el.btnCtrl2.classList.toggle('active', state.ctrlCount === 2);
    el.shotSpeedRange.value = String(state.shotSpeed);
    el.shotSpeedVal.textContent = `${state.shotSpeed.toFixed(1)}x`;
    syncHeightControlsUI();

    el.wallCountDisplay.textContent = String(state.wall.length);
    el.toggleLyingWall.checked = state.wall.some((p) => p.lying);
    state.lyingWallEnabled = el.toggleLyingWall.checked;

    el.togglePlayerNames.checked = state.showPlayerNames;
    el.playerNamesFields.classList.toggle('disabled', !state.showPlayerNames);
    el.kickerNameInput.value = state.names.kicker;
    el.gkNameInput.value = state.names.gk;
    el.lyingNameInput.value = state.names.wall;

    el.legendBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.legend === state.activeLegend);
    });
    const leg = LEGENDS[state.activeLegend];
    if (leg && el.legendKitBadge && el.legendCelebDesc) {
      el.legendKitBadge.textContent = leg.kitLabel;
      el.legendCelebDesc.textContent = leg.celebDesc;
    }

    el.homePrimary.value = state.kits.homePrimary;
    el.homeSecondary.value = state.kits.homeSecondary;
    el.awayPrimary.value = state.kits.awayPrimary;
    el.awaySecondary.value = state.kits.awaySecondary;
    el.gkPrimary.value = state.kits.gkPrimary;
    el.gkSecondary.value = state.kits.gkSecondary;

    el.homeNameInput.value = state.scoreboard.homeName;
    el.awayNameInput.value = state.scoreboard.awayName;
    el.homeScoreInput.value = String(state.scoreboard.homeScore);
    el.awayScoreInput.value = String(state.scoreboard.awayScore);
    el.matchTimeInput.value = state.scoreboard.time;
  }

  [el.btnAspect169, el.btnAspect34].forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.mode === 'playing' || state.isRecording) return;
      const aspect = btn.dataset.aspect;
      el.btnAspect169.classList.toggle('active', aspect === '16:9');
      el.btnAspect34.classList.toggle('active', aspect === '3:4');
      setAspect(aspect);
    });
  });

  // 玩法模式切换（5球闯关小游戏 ↔ 自由导演模式）
  el.btnModeChallenge.addEventListener('click', () => setGameMode('challenge'));
  el.btnModeDirector.addEventListener('click', () => setGameMode('director'));
  el.btnChRestart.addEventListener('click', () => {
    if (state.mode === 'playing' || state.isRecording) return;
    startChallenge();
  });

  // 海报生成与弹窗按钮
  el.btnPoster.addEventListener('click', () => generateSharePoster());
  el.btnModalPoster.addEventListener('click', () => {
    el.challengeModal.classList.add('hidden');
    generateSharePoster();
  });
  el.btnModalAgain.addEventListener('click', () => startChallenge());
  el.btnModalClose.addEventListener('click', () => el.challengeModal.classList.add('hidden'));
  el.btnPosterClose.addEventListener('click', () => el.posterModal.classList.add('hidden'));
  el.btnVideoClose.addEventListener('click', () => {
    state.lastVideoDataUrl = '';
    el.videoModal.classList.add('hidden');
  });

  // 严格在明确的用户 click 手势回调内直接调用系统相册写入 API（满足 JS-MEDIA-001 安全检测）
  el.btnPosterSave.addEventListener('click', async function () {
    const dataUrl = state.lastPosterDataUrl;
    if (!dataUrl) return;
    const mt = getMiniTool();
    if (!mt) {
      showToast('请在小红书客户端小工具内点击「保存到相册」');
      return;
    }
    showToast('正在保存像素海报到相册...', 4000);
    const tempPath = await xhsBridge.writeDataUrlToTemp(dataUrl);
    const mediaRef = tempPath || dataUrl;

    if (typeof mt.saveMediaToPhotosAlbum === 'function') {
      try {
        const res = await mt.saveMediaToPhotosAlbum({
          items: [{ type: 'image', filePath: mediaRef }]
        });
        const first = res && res.results && res.results[0];
        if (first && first.errCode === 0) {
          showToast('海报已保存到系统相册！');
          return;
        }
        showToast('保存未完成：' + ((first && first.errMsg) || '请检查相册权限'));
        return;
      } catch (err) {
        if (err && err.errCode === 20001) {
          showToast('未获得相册权限，请在系统设置中允许访问相册');
          return;
        }
      }
    }

    if (typeof mt.saveImageToPhotosAlbum === 'function') {
      try {
        await mt.saveImageToPhotosAlbum({ filePath: mediaRef });
        showToast('海报已保存到系统相册！');
      } catch (err) {
        showToast('保存相册失败，请确认已开启相册权限');
      }
      return;
    }

    showToast('当前环境暂不支持自动保存相册');
  });

  // 严格在明确的用户 click 手势回调内直接调用发笔记 API
  el.btnPosterPostNote.addEventListener('click', async function () {
    const dataUrl = state.lastPosterDataUrl;
    if (!dataUrl) return;
    const mt = getMiniTool();
    if (!mt || typeof mt.postNote !== 'function') {
      showToast('请在小红书客户端小工具内点击「发笔记晒图」');
      return;
    }
    const leg = LEGENDS[state.activeLegend];
    const starName = state.names.kicker || (leg ? leg.displayName : '重炮手');
    const isCh = state.gameMode === 'challenge';
    const goals = state.challenge.results.filter(function (r) { return r === 'goal'; }).length;
    const title = isCh
      ? ('5球任意球得分 ' + state.challenge.score + '！')
      : (starName + ' 16-bit 任意球世界波');
    const content = isCh
      ? ('我用「' + starName + '」在像素任意球大师 5 球闯关中命中 ' + goals + '/5 球，拿下 ' + state.challenge.score + ' 分！快来试试你能拉出什么神仙弧线？ #像素足球 #任意球小游戏')
      : ('用 16-bit 像素任意球大师编排的「' + starName + '」任意球名场面！支持站立起跳人墙、躺人墙和 3D 飞行高度调节，点击小工具也能自己拉弧线！ #像素足球 #复古游戏');

    showToast('正在准备笔记素材...', 3000);
    const tempPath = await xhsBridge.writeDataUrlToTemp(dataUrl);
    const imgRef = tempPath || dataUrl;
    try {
      await mt.postNote({
        title: String(title).slice(0, 20),
        content: String(content).slice(0, 1000),
        pageType: 'photo_publish',
        mediaInfo: {
          image_resources: [{ url: imgRef }]
        }
      });
    } catch (err) {
      showToast('未能拉起发布页，请稍后重试');
    }
  });

  // 视频保存同样严格置于用户 click 手势回调内直接调用 saveMediaToPhotosAlbum
  el.btnVideoSave.addEventListener('click', async function () {
    const dataUrl = state.lastVideoDataUrl;
    if (!dataUrl) {
      showToast('暂无可保存的视频，请先录制');
      return;
    }
    const mt = getMiniTool();
    if (!mt || typeof mt.saveMediaToPhotosAlbum !== 'function') {
      showToast('当前环境暂不支持保存录制视频，推荐使用「生成海报」保存或发笔记', 3600);
      return;
    }
    showToast('正在保存 16-bit 视频到相册...', 5000);
    const tempPath = await xhsBridge.writeDataUrlToTemp(dataUrl);
    const videoRef = tempPath || dataUrl;
    try {
      const res = await mt.saveMediaToPhotosAlbum({
        items: [{ type: 'video', filePath: videoRef }]
      });
      const first = res && res.results && res.results[0];
      if (first && first.errCode === 0) {
        showToast('16-bit 任意球视频已保存到相册！');
        el.videoModal.classList.add('hidden');
        return;
      }
      showToast('当前设备暂不支持该视频格式，推荐使用「生成海报」分享', 3600);
    } catch (err) {
      if (err && err.errCode === 20001) {
        showToast('未获得相册权限，请在系统设置中允许访问相册');
      } else {
        showToast('视频保存失败，推荐使用「生成海报」保存相册或发笔记', 3600);
      }
    }
  });

  el.btnPlay.addEventListener('click', () => {
    if (state.isRecording) return;
    if (state.mode === 'playing') {
      if (state.gameMode === 'director') resetAnimToEdit();
    } else {
      if (state.gameMode === 'challenge' && state.challenge.finished) {
        startChallenge();
        return;
      }
      startPlayback(false);
    }
  });

  el.btnRecord.addEventListener('click', () => startVideoRecording());

  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Space') return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    e.preventDefault();
    if (state.isRecording) return;
    if (state.mode === 'playing') {
      if (state.gameMode === 'director') resetAnimToEdit();
    } else {
      if (state.gameMode === 'challenge' && state.challenge.finished) {
        startChallenge();
        return;
      }
      startPlayback(false);
    }
  });

  el.presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.isRecording) return;
      el.presetBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      applyPreset(btn.dataset.preset);
    });
  });

  el.legendBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.isRecording) return;
      applyLegend(btn.dataset.legend);
    });
  });

  [el.btnCtrl1, el.btnCtrl2].forEach((btn) => {
    btn.addEventListener('click', () => {
      const count = Number(btn.dataset.ctrl);
      state.ctrlCount = count;
      el.btnCtrl1.classList.toggle('active', count === 1);
      el.btnCtrl2.classList.toggle('active', count === 2);
      updateOutcomeBadge();
    });
  });

  el.shotSpeedRange.addEventListener('input', () => {
    state.shotSpeed = parseFloat(el.shotSpeedRange.value);
    el.shotSpeedVal.textContent = `${state.shotSpeed.toFixed(1)}x`;
  });

  el.shotLoftRange.addEventListener('input', () => {
    state.apexHeight = parseInt(el.shotLoftRange.value, 10);
    if (state.apexHeight < state.goalEntryHeight) {
      state.goalEntryHeight = state.apexHeight;
    }
    syncHeightControlsUI();
    updateOutcomeBadge();
  });

  el.goalHeightRange.addEventListener('input', () => {
    state.goalEntryHeight = parseInt(el.goalHeightRange.value, 10);
    if (state.goalEntryHeight > state.apexHeight) {
      state.apexHeight = Math.min(44, state.goalEntryHeight + 4);
    }
    syncHeightControlsUI();
    updateOutcomeBadge();
  });

  el.heightChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const mode = chip.dataset.height;
      if (mode === 'ground') {
        state.apexHeight = 2;
        state.goalEntryHeight = 1;
      } else if (mode === 'topbin') {
        state.apexHeight = 30;
        state.goalEntryHeight = 17;
      } else if (mode === 'sky') {
        state.apexHeight = 38;
        state.goalEntryHeight = 28;
      }
      syncHeightControlsUI();
      updateOutcomeBadge();
    });
  });

  el.togglePowerBar.addEventListener('change', () => {
    state.showPowerBar = el.togglePowerBar.checked;
  });

  el.btnWallMinus.addEventListener('click', () => {
    if (state.wall.length <= 0) return;
    let removeIdx = -1;
    for (let i = state.wall.length - 1; i >= 0; i--) {
      if (!state.wall[i].lying) { removeIdx = i; break; }
    }
    if (removeIdx === -1) removeIdx = state.wall.length - 1;
    state.wall.splice(removeIdx, 1);
    syncControlsFromState();
    updateOutcomeBadge();
  });

  el.btnWallPlus.addEventListener('click', () => {
    if (state.wall.length >= 7) return;
    const geom = getPitchGeometry(state.pixW, state.pixH, state.aspect);
    const minX = geom.topMarginX + 12;
    const maxX = state.pixW - geom.topMarginX - 12;
    const standing = state.wall.filter((p) => !p.lying);
    let nx = geom.cx;
    let ny = Math.round(geom.goalLineY + 54);
    if (standing.length > 0) {
      const last = standing[standing.length - 1];
      const first = standing[0];
      ny = last.y;
      if (last.x + 14 <= maxX) nx = last.x + 14;
      else if (first.x - 14 >= minX) nx = first.x - 14;
      else nx = clamp(geom.cx + (standing.length - 3) * 14, minX, maxX);
    }
    state.wall.push({
      x: Math.round(nx),
      y: Math.round(ny),
      hair: HAIR_COLORS[state.wall.length % HAIR_COLORS.length],
      lying: false
    });
    syncControlsFromState();
    updateOutcomeBadge();
  });

  el.toggleLyingWall.addEventListener('change', () => {
    state.lyingWallEnabled = el.toggleLyingWall.checked;
    ensureLyingDefender(state.lyingWallEnabled);
    syncControlsFromState();
  });

  el.togglePlayerNames.addEventListener('change', () => {
    state.showPlayerNames = el.togglePlayerNames.checked;
    el.playerNamesFields.classList.toggle('disabled', !state.showPlayerNames);
  });
  el.kickerNameInput.addEventListener('input', () => { state.names.kicker = el.kickerNameInput.value; });
  el.gkNameInput.addEventListener('input', () => { state.names.gk = el.gkNameInput.value; });
  el.lyingNameInput.addEventListener('input', () => { state.names.wall = el.lyingNameInput.value; });

  const bindColor = (input, key) => {
    input.addEventListener('input', () => { state.kits[key] = input.value; });
  };
  bindColor(el.homePrimary, 'homePrimary');
  bindColor(el.homeSecondary, 'homeSecondary');
  bindColor(el.awayPrimary, 'awayPrimary');
  bindColor(el.awaySecondary, 'awaySecondary');
  bindColor(el.gkPrimary, 'gkPrimary');
  bindColor(el.gkSecondary, 'gkSecondary');

  el.adBoardInput.addEventListener('input', () => { state.adText = el.adBoardInput.value; });

  el.toggleScoreboard.addEventListener('change', () => {
    state.showScoreboard = el.toggleScoreboard.checked;
    el.scoreboardFields.classList.toggle('disabled', !state.showScoreboard);
  });
  el.homeNameInput.addEventListener('input', () => { state.scoreboard.homeName = el.homeNameInput.value; });
  el.awayNameInput.addEventListener('input', () => { state.scoreboard.awayName = el.awayNameInput.value; });
  el.homeScoreInput.addEventListener('input', () => { state.scoreboard.homeScore = Math.max(0, parseInt(el.homeScoreInput.value, 10) || 0); });
  el.awayScoreInput.addEventListener('input', () => { state.scoreboard.awayScore = Math.max(0, parseInt(el.awayScoreInput.value, 10) || 0); });
  el.matchTimeInput.addEventListener('input', () => { state.scoreboard.time = el.matchTimeInput.value; });

  el.toggleAudio.addEventListener('change', () => {
    state.audioEnabled = el.toggleAudio.checked;
    audio.setEnabled(state.audioEnabled);
  });

  /* --------------------------------------------------------------------------
     23. 启动初始化（手机/小红书竖屏默认 3:4 + 容器窗口避让 + 最高分读取）
     -------------------------------------------------------------------------- */
  function bootstrap() {
    const isMobile = window.innerWidth <= 768;
    if (isMobile) {
      const cfg = ASPECT_CONFIG['3:4'];
      state.aspect = '3:4';
      state.pixW = cfg.pixW;
      state.pixH = cfg.pixH;
      state.scale = cfg.scale;
      el.btnAspect169.classList.remove('active');
      el.btnAspect34.classList.add('active');
      const vp = document.getElementById('canvasViewport');
      vp.classList.remove('ratio-16-9');
      vp.classList.add('ratio-3-4');
    }

    const activeCfg = ASPECT_CONFIG[state.aspect];
    pixelCanvas.width = activeCfg.pixW;
    pixelCanvas.height = activeCfg.pixH;
    canvas.width = activeCfg.outW;
    canvas.height = activeCfg.outH;
    pCtx.imageSmoothingEnabled = false;
    outCtx.imageSmoothingEnabled = false;

    rebuildEnvironmentDecor();
    applyPreset('carlos');
    updatePlayButtonsUI();
    startRenderLoop();

    // 异步对接小红书容器窗口避让与最高分缓存（低版本或外部浏览器静默降级）
    xhsBridge.applyWindowAvoidance();
    xhsBridge.loadBestScore().then(function (best) {
      if (best > 0) {
        state.challenge.bestScore = best;
        renderChallengeBar();
      }
    });
  }

  bootstrap();
})();
