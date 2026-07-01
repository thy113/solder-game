// ============================================================
// 🚀 启动场景 — 加载画面
// ============================================================

class BootScene extends Phaser.Scene {
    constructor() {
        super('BootScene');
    }

    preload() {
        // 目前没有外部资源需要加载
        // 将来如果有图片/音频放这里
    }

    create() {
        const { width, height } = this.scale;

        // 背景
        this.cameras.main.setBackgroundColor('#1a1a2e');

        // Logo
        this.add.text(width / 2, height / 2 - 40, '🔧', {
            fontSize: '64px',
        }).setOrigin(0.5);

        // 标题
        this.add.text(width / 2, height / 2 + 30, '焊接模拟小游戏', {
            fontSize: '28px',
            fontFamily: 'Microsoft YaHei',
            color: '#ffffff',
        }).setOrigin(0.5);

        // 加载进度条
        const barBg = this.add.graphics();
        barBg.fillStyle(0x333333, 1);
        barBg.fillRoundedRect(width / 2 - 150, height / 2 + 70, 300, 16, 8);

        const bar = this.add.graphics();
        const progressText = this.add.text(width / 2, height / 2 + 100, '加载中... 0%', {
            fontSize: '14px',
            fontFamily: 'Microsoft YaHei',
            color: '#aaa',
        }).setOrigin(0.5);

        // 模拟加载进度
        let progress = 0;
        const timer = this.time.addEvent({
            delay: 30,
            repeat: 30,
            callback: () => {
                progress += 100 / 30;
                bar.clear();
                bar.fillStyle(0x44cc66, 1);
                bar.fillRoundedRect(
                    width / 2 - 146, height / 2 + 74,
                    (292 * Math.min(progress, 100)) / 100, 8, 4
                );
                progressText.setText(`加载中... ${Math.floor(progress)}%`);

                if (progress >= 100) {
                    progressText.setText('✅ 准备就绪！');

                    // 初始化音效引擎（此时已有用户交互）
                    sound.init();

                    this.time.delayedCall(400, () => {
                        this.scene.start('MenuScene');
                    });
                }
            }
        });
    }
}
