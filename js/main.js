// ============================================================
// 🎯 游戏入口 — Phaser 配置 + 场景注册
// ============================================================

const gameConfig = {
    type: Phaser.AUTO,
    width: CONFIG.WIDTH,
    height: CONFIG.HEIGHT,
    backgroundColor: CONFIG.COLORS.BG_DARK,
    parent: 'game-container',

    // 移动端自适应
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        min: { width: 400, height: 300 },
        max: { width: 1600, height: 1200 },
    },

    // 注册所有场景（第一个是启动场景）
    scene: [
        BootScene,
        MenuScene,
        GameScene,
        ResultScene,
    ],

    // 输入设置
    input: {
        activePointers: 1,       // 单点触摸（避免多指问题）
    },

    // 渲染
    render: {
        pixelArt: false,
        antialias: true,
        roundPixels: false,
    },
};

// 启动游戏
const game = new Phaser.Game(gameConfig);
