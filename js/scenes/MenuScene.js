// ============================================================
// 🏠 主菜单场景 — 标题 + 关卡选择
// ============================================================

class MenuScene extends Phaser.Scene {
    constructor() {
        super('MenuScene');
    }

    create() {
        const { width, height } = this.scale;
        this.cameras.main.setBackgroundColor('#1a1a2e');

        // --- 标题 ---
        this.add.text(width / 2, 60, '🔧', {
            fontSize: '56px',
        }).setOrigin(0.5);

        this.add.text(width / 2, 120, '焊接模拟小游戏', {
            fontSize: '30px',
            fontFamily: 'Microsoft YaHei',
            color: '#ffffff',
            fontStyle: 'bold',
        }).setOrigin(0.5);

        this.add.text(width / 2, 155, 'Solder Simulation Game', {
            fontSize: '14px',
            fontFamily: 'Microsoft YaHei',
            color: '#888888',
        }).setOrigin(0.5);

        // --- 查看进度 ---
        const saved = this._getProgress();

        // --- 关卡列表 ---
        const levels = [
            { id: 1, name: '入门：电阻焊接', desc: '学习基础焊接，焊接2个电阻', icon: '🟢', locked: false },
            { id: 2, name: '进阶：LED闪光电路', desc: '焊接LED+电阻+电容，注意极性！', icon: '🟡', locked: false },
            { id: 3, name: '挑战：555定时器电路', desc: '完整集成电路焊接，多引脚操作', icon: '🔴', locked: false },
            { id: 4, name: 'SMD：贴片微型焊接', desc: '焊盘缩小50%，精度决定成败！', icon: '💀', locked: false },
        ];

        // 解锁逻辑：第1关始终解锁，后续关卡需前一关通过
        levels.forEach((lv, i) => {
            lv.locked = i > 0 && !saved[i - 1];
        });

        const startY = 195;
        const cardHeight = 72;
        const cardGap = 10;

        levels.forEach((lv, i) => {
            const y = startY + i * (cardHeight + cardGap);
            this._drawLevelCard(width / 2, y, lv, saved[i]);
        });

        // --- 底部提示 ---
        this.add.text(width / 2, height - 60, '💡 拖拽元件到焊盘 → 按住鼠标焊接 → 通电测试', {
            fontSize: '13px',
            fontFamily: 'Microsoft YaHei',
            color: '#666',
        }).setOrigin(0.5);

        // --- 重置进度按钮 ---
        const resetBtn = this.add.text(width / 2, height - 40, '🗑 重置所有进度', {
            fontSize: '12px',
            fontFamily: 'Microsoft YaHei',
            color: '#555',
            backgroundColor: '#222233',
            padding: { x: 10, y: 4 },
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        resetBtn.on('pointerover', () => resetBtn.setColor('#ff6666'));
        resetBtn.on('pointerout', () => resetBtn.setColor('#555'));
        resetBtn.on('pointerdown', () => {
            sound.playClick();
            localStorage.removeItem(STORAGE_KEY);
            this.scene.restart();  // 刷新菜单
        });

        // --- 版本号 ---
        this.add.text(width / 2, height - 15, 'v1.0 | 物联网工程实训作品', {
            fontSize: '11px',
            fontFamily: 'Microsoft YaHei',
            color: '#444',
        }).setOrigin(0.5);

        sound.init();
    }

    // --- 画关卡卡片 ---
    _drawLevelCard(cx, y, level, stars) {
        const cardW = 500;
        const cardH = 80;

        const bg = this.add.graphics();

        if (level.locked) {
            // 锁定状态
            bg.fillStyle(0x222233, 1);
            bg.fillRoundedRect(cx - cardW / 2, y - cardH / 2, cardW, cardH, 12);
            bg.lineStyle(1.5, 0x333355, 1);
            bg.strokeRoundedRect(cx - cardW / 2, y - cardH / 2, cardW, cardH, 12);

            this.add.text(cx - cardW / 2 + 60, y, '🔒 ' + level.name, {
                fontSize: '18px', fontFamily: 'Microsoft YaHei', color: '#555',
            }).setOrigin(0, 0.5);

            this.add.text(cx - cardW / 2 + 60, y + 18, '完成前一关解锁', {
                fontSize: '12px', fontFamily: 'Microsoft YaHei', color: '#444',
            }).setOrigin(0, 0.5);

            this.add.text(cx + cardW / 2 - 60, y, level.icon, {
                fontSize: '30px',
            }).setOrigin(0.5);
            return;
        }

        // 正常状态 — 可点击
        bg.fillStyle(0x222244, 1);
        bg.fillRoundedRect(cx - cardW / 2, y - cardH / 2, cardW, cardH, 12);
        bg.lineStyle(2, 0x4466cc, 0.8);
        bg.strokeRoundedRect(cx - cardW / 2, y - cardH / 2, cardW, cardH, 12);

        // 图标
        this.add.text(cx - cardW / 2 + 30, y, level.icon, {
            fontSize: '32px',
        }).setOrigin(0.5);

        // 关卡名 + 描述
        this.add.text(cx - cardW / 2 + 65, y - 10, level.name, {
            fontSize: '18px', fontFamily: 'Microsoft YaHei', color: '#ffffff',
        }).setOrigin(0, 0.5);

        this.add.text(cx - cardW / 2 + 65, y + 14, level.desc, {
            fontSize: '12px', fontFamily: 'Microsoft YaHei', color: '#99aacc',
        }).setOrigin(0, 0.5);

        // 星级评价
        let starStr = '';
        if (stars === undefined) {
            starStr = '⭐ 未通关';
        } else if (stars >= 3) {
            starStr = '⭐⭐⭐';
        } else if (stars >= 2) {
            starStr = '⭐⭐☆';
        } else if (stars >= 1) {
            starStr = '⭐☆☆';
        }
        this.add.text(cx + cardW / 2 - 40, y, starStr, {
            fontSize: '16px', fontFamily: 'Microsoft YaHei', color: '#ffdd44',
        }).setOrigin(1, 0.5);

        // 点击区域
        const hitZone = this.add.zone(cx, y, cardW, cardH).setInteractive({ useHandCursor: true });

        hitZone.on('pointerover', () => {
            bg.clear();
            bg.fillStyle(0x2a2a55, 1);
            bg.fillRoundedRect(cx - cardW / 2, y - cardH / 2, cardW, cardH, 12);
            bg.lineStyle(2, 0x6688ee, 1);
            bg.strokeRoundedRect(cx - cardW / 2, y - cardH / 2, cardW, cardH, 12);
        });

        hitZone.on('pointerout', () => {
            bg.clear();
            bg.fillStyle(0x222244, 1);
            bg.fillRoundedRect(cx - cardW / 2, y - cardH / 2, cardW, cardH, 12);
            bg.lineStyle(2, 0x4466cc, 0.8);
            bg.strokeRoundedRect(cx - cardW / 2, y - cardH / 2, cardW, cardH, 12);
        });

        hitZone.on('pointerdown', () => {
            sound.playClick();
            this.scene.start('GameScene', { levelId: level.id });
        });
    }

    // --- 读取存档 ---
    _getProgress() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            return raw ? JSON.parse(raw).stars || [] : [];
        } catch (e) {
            return [];
        }
    }
}
