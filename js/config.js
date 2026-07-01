// ============================================================
// 🔧 游戏全局配置常量
// ============================================================

const CONFIG = {
    // 画布尺寸
    WIDTH: 800,
    HEIGHT: 600,

    // 颜色
    COLORS: {
        BG_DARK:       '#1a1a2e',
        PCB_GREEN:     '#2d5a27',
        PCB_DARK:      0x1a4a1a,
        PCB_BORDER:    0x44aa44,
        TRACE:         0x338833,
        PAD_COPPER:    0xddaa33,
        PAD_INNER:     0xcccccc,
        PAD_HOLE:      0x1a4a1a,
        SOLDER_COLD:   0x999999,
        SOLDER_GOOD:   0xd0d0e0,
        SOLDER_BURNT:  0x886633,
        HIGHLIGHT:     0xffffff,
    },

    // 焊接时间（秒）
    SOLDER: {
        MIN_TIME: 0.4,      // 低于此 → 虚焊
        MAX_TIME: 2.0,      // 高于此 → 过热
        BEST_TIME: 1.0,     // 最佳时长
    },

    // 焊盘尺寸（像素）
    PAD: {
        OUTER_RADIUS: 28,   // 铜箔环
        INNER_RADIUS: 18,   // 焊盘面
        HOLE_RADIUS: 5,     // 过孔
        HIT_RADIUS: 28,     // 点击检测范围
    },

    // 焊锡 blob 参数
    BLOB: {
        MIN_RADIUS: 3,
        MAX_RADIUS: 22,
        GROW_SPEED: 15,     // 半径增速 px/s
    },

    // 得分
    SCORE: {
        COLD: 20,              // 虚焊得分
        BURNT: 30,             // 过热得分
        GOOD_BASE: 90,         // 完美焊点基准分
        ACCURACY_PENALTY: 60,  // 每偏离最佳时间 1 秒扣分
    },

    // 烙铁温度
    IRON: {
        DEFAULT_TEMP: 320,   // 默认温度 Celsius
        MIN_TEMP: 200,       // 最低温度
        MAX_TEMP: 450,       // 最高温度
        TEMP_STEP: 10,       // 滚轮每格调整幅度
        OPTIMAL_LOW: 280,    // 最佳温度下限
        OPTIMAL_HIGH: 360,   // 最佳温度上限
    },
};

// 关卡解锁状态存储 key
const STORAGE_KEY = 'solder_game_progress';
