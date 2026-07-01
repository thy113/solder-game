// ============================================================
// 🏆 结算场景 — 得分 + 星级评价
// ============================================================

class ResultScene extends Phaser.Scene {
    constructor() {
        super('ResultScene');
    }

    init(data) {
        this.levelId = data.levelId || 1;
        this.finalScore = data.score || 0;
        this.stars = data.stars || 1;
        this.padCount = data.padCount || 0;
    }

    create() {
        const { width, height } = this.scale;
        this.cameras.main.setBackgroundColor('#1a1a2e');

        // --- 标题 ---
        const title = this.stars >= 2 ? '🎉 焊接完成！' : '😅 还需练习';
        this.add.text(width / 2, 60, title, {
            fontSize: '34px',
            fontFamily: 'Microsoft YaHei',
            color: '#ffffff',
            fontStyle: 'bold',
        }).setOrigin(0.5);

        // --- 星级 ---
        const starStr = '⭐'.repeat(this.stars) + '☆'.repeat(3 - this.stars);
        const starText = this.add.text(width / 2, 130, starStr, {
            fontSize: '48px',
        }).setOrigin(0.5);

        // 星星弹入动画
        this.tweens.add({
            targets: starText,
            scaleX: { from: 0, to: 1 },
            scaleY: { from: 0, to: 1 },
            duration: 400,
            ease: 'Back.easeOut',
        });

        // --- 得分 ---
        this.add.text(width / 2, 195, `总得分: ${this.finalScore} 分`, {
            fontSize: '22px',
            fontFamily: 'Microsoft YaHei',
            color: '#ffdd44',
        }).setOrigin(0.5);

        // --- 评价 ---
        let comment;
        if (this.stars >= 3) comment = '完美！所有焊点光亮饱满，电路工作正常！';
        else if (this.stars >= 2) comment = '不错！基本掌握了焊接技巧，继续加油！';
        else comment = '还需要多练习哦～注意焊接时间和元件方向。';

        this.add.text(width / 2, 240, comment, {
            fontSize: '15px',
            fontFamily: 'Microsoft YaHei',
            color: '#ccddff',
        }).setOrigin(0.5);

        // --- 按钮 ---
        const btnY = 330;
        const btnGap = 60;

        // 重玩按钮
        this._createButton(width / 2 - (this.levelId < 3 ? btnGap : 0), btnY,
            '🔄 再试一次', 0x335577, () => {
                sound.playClick();
                this.scene.start('GameScene', { levelId: this.levelId });
            });

        // 下一关按钮（非最后一关时显示）
        if (this.levelId < 3) {
            this._createButton(width / 2 + btnGap, btnY,
                '▶ 下一关', 0x227733, () => {
                    sound.playClick();
                    this.scene.start('GameScene', { levelId: this.levelId + 1 });
                });
        }

        // 返回菜单
        this._createButton(width / 2, btnY + 65, '🏠 返回菜单', 0x444466, () => {
            sound.playClick();
            this.scene.start('MenuScene');
        });

        // 音效
        sound.init();
        if (this.stars >= 3) {
            this.time.delayedCall(500, () => sound.playPowerOn());
        }
    }

    _createButton(x, y, label, color, callback) {
        const btn = this.add.text(x, y, label, {
            fontSize: '17px',
            fontFamily: 'Microsoft YaHei',
            color: '#ffffff',
            backgroundColor: '#' + color.toString(16).padStart(6, '0'),
            padding: { x: 22, y: 10 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        btn.on('pointerover', () => {
            btn.setStyle({ backgroundColor: '#' + (color + 0x222222).toString(16).padStart(6, '0') });
        });
        btn.on('pointerout', () => {
            btn.setStyle({ backgroundColor: '#' + color.toString(16).padStart(6, '0') });
        });
        btn.on('pointerdown', callback);
    }
}
