// ============================================================
// 🎮 核心玩法场景 — 焊接模拟（参数化 levelId）
// ============================================================

class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
    }

    // --- 接收参数 { levelId: 1 } ---
    init(data) {
        this.levelId = data.levelId || 1;
        this.pads = [];
        this.score = 0;
        this.isSoldering = false;
        this.currentPad = null;
        this.solderTimer = 0;
        this.components = [];
        this.allComponentsPlaced = false;
        this.powerTested = false;
        this.ironTemp = CONFIG.IRON.DEFAULT_TEMP;  // 烙铁温度
        this.solderWire = 100;                       // 锡丝余量 (%)
        this.timeLeft = null;                        // 倒计时（秒）
    }

    create() {
        // 深拷贝关卡数据（避免修改原始数据，每次进入关卡都是全新的）
        const originalLevel = getLevelById(this.levelId);
        if (!originalLevel) {
            this.add.text(400, 300, '关卡不存在！', { fontSize: '24px', color: '#ff0000' }).setOrigin(0.5);
            return;
        }
        const level = {
            id: originalLevel.id,
            name: originalLevel.name,
            description: originalLevel.description,
            pcb: {
                traces: originalLevel.pcb.traces.map(t => ({ ...t })),
                pads: originalLevel.pcb.pads.map(p => ({ ...p })),
            },
            components: originalLevel.components.map(c => ({ ...c, placed: false })),
        };

        this.graphics = this.add.graphics();
        this.cameras.main.setBackgroundColor(CONFIG.COLORS.BG_DARK);
        this.levelData = level;  // 存储克隆后的关卡数据
        this.padScale = level.pcb.padScale || 1;  // SMD 贴片关缩放

        // --- 画 PCB ---
        drawPCB(this.graphics, this.pads, level.pcb.traces);

        // --- 创建焊盘 ---
        level.pcb.pads.forEach((p, i) => {
            drawPad(this.graphics, p.x, p.y, false, this.padScale);
            this.pads.push({
                x: p.x, y: p.y,
                label: p.label || '',
                componentType: p.componentType || null,  // 正确的元件类型
                correctComponent: p.correctComponent || null, // 对应 components 数组索引
                soldered: false,
                quality: null,
                placedComponent: null,  // 拖放上来的元件索引
            });

            // 焊盘标签
            if (p.label) {
                this.add.text(p.x, p.y - 42, p.label, {
                    fontSize: '12px',
                    fontFamily: 'Microsoft YaHei',
                    color: '#ffffff',
                    align: 'center'
                }).setOrigin(0.5);
            }
        });

        // --- 初始化元件库 ---
        this.componentTray = new ComponentTray(this, level.components);

        // --- UI ---
        this.statusText = this.add.text(400, 20, '📦 先把元件拖到正确的焊盘上', {
            fontSize: '15px',
            fontFamily: 'Microsoft YaHei',
            color: '#ffdd44',
            backgroundColor: '#000000aa',
            padding: { x: 14, y: 6 }
        }).setOrigin(0.5, 0);

        this.scoreText = this.add.text(780, 580, '⭐ 0 分', {
            fontSize: '18px',
            fontFamily: 'Microsoft YaHei',
            color: '#ffffff',
        }).setOrigin(1, 1);

        // 关卡标题
        this.add.text(20, 20, `关卡 ${this.levelId}: ${level.name}`, {
            fontSize: '14px',
            fontFamily: 'Microsoft YaHei',
            color: '#ffffffcc',
        }).setOrigin(0, 1);

        // 返回按钮
        const backBtn = this.add.text(20, 580, '← 返回', {
            fontSize: '14px',
            fontFamily: 'Microsoft YaHei',
            color: '#aaaacc',
            backgroundColor: '#333355',
            padding: { x: 10, y: 5 }
        }).setOrigin(0, 1).setInteractive({ useHandCursor: true });

        backBtn.on('pointerover', () => backBtn.setColor('#ffffff'));
        backBtn.on('pointerout', () => backBtn.setColor('#aaaacc'));
        backBtn.on('pointerdown', () => {
            sound.playClick();
            this.scene.start('MenuScene');
        });

        // --- 烙铁温度控制 ---
        this._createTemperatureUI();

        // --- 锡丝余量 ---
        this._createWireUI();

        // --- 倒计时（如果有时间限制） ---
        if (level.pcb.timeLimit) {
            this.timeLeft = level.pcb.timeLimit;
            this._createTimerUI();
        } else {
            this.timeLeft = null;
        }

        // --- 输入事件 ---
        this.input.on('pointerdown', (pointer) => {
            // 先检查是否在元件拖拽中
            if (this.componentTray && this.componentTray.isDragging) return;

            startSoldering(this, pointer);
        });

        this.input.on('pointerup', () => {
            // 拖拽由 Phaser 内置 dragend 事件处理，这里只处理焊接结束
            if (this.isSoldering) {
                finishSoldering(this);
            }
        });

        // --- 通电测试按钮（初始隐藏） ---
        this.powerBtn = this.add.text(400, 560, '⚡ 通电测试', {
            fontSize: '20px',
            fontFamily: 'Microsoft YaHei',
            color: '#ffffff',
            backgroundColor: '#228833',
            padding: { x: 28, y: 12 }
        }).setOrigin(0.5, 1).setInteractive({ useHandCursor: true }).setVisible(false);

        this.powerBtn.on('pointerover', () => {
            this.powerBtn.setStyle({ backgroundColor: '#33aa44' });
        });
        this.powerBtn.on('pointerout', () => {
            this.powerBtn.setStyle({ backgroundColor: '#228833' });
        });
        this.powerBtn.on('pointerdown', () => {
            sound.playClick();
            this._runCircuitTest();
        });

        // 初始化音效
        sound.init();
        this.showTip('📦 把元件拖到对应焊盘上，然后焊接');
    }

    update(time, delta) {
        if (this.isSoldering && this.currentPad) {
            this.solderTimer += delta / 1000;

            // 重绘场景
            this.graphics.clear();
            drawPCB(this.graphics, this.pads, this.levelData.pcb.traces);

            this.pads.forEach(pad => {
                if (pad === this.currentPad) return;
                if (pad.soldered) {
                    drawFinalSolderJoint(this.graphics, pad.x, pad.y, pad.quality, this.padScale);
                } else {
                    drawPad(this.graphics, pad.x, pad.y, false, this.padScale);
                }
            });

            // 当前焊盘的焊接动画
            if (this.currentPad) {
                drawSolderingBlob(this.graphics, this.currentPad.x, this.currentPad.y, this.solderTimer, this.padScale);
            }

            updateStatus(this);
            sound.updateSolderTone(this.solderTimer);
        }

        // 检查是否所有元件都已放置
        this._checkAllComponentsPlaced();
    }

    // --- 创建温度控制 UI ---
    _createTemperatureUI() {
        const I = CONFIG.IRON;
        // 温度显示（底部中间）
        this.tempText = this.add.text(400, 580, '', {
            fontSize: '15px',
            fontFamily: 'Microsoft YaHei',
            color: '#ffffff',
            backgroundColor: '#222233',
            padding: { x: 12, y: 5 },
        }).setOrigin(0.5, 1);

        // +/- 按钮（方便无滚轮的触屏设备）
        const minusBtn = this.add.text(310, 580, '−', {
            fontSize: '18px', fontFamily: 'Microsoft YaHei', color: '#ff8888',
            backgroundColor: '#332222', padding: { x: 8, y: 3 },
        }).setOrigin(0.5, 1).setInteractive({ useHandCursor: true });

        const plusBtn = this.add.text(490, 580, '+', {
            fontSize: '18px', fontFamily: 'Microsoft YaHei', color: '#88ff88',
            backgroundColor: '#223322', padding: { x: 8, y: 3 },
        }).setOrigin(0.5, 1).setInteractive({ useHandCursor: true });

        minusBtn.on('pointerdown', () => {
            sound.playClick();
            this.ironTemp = Math.max(I.MIN_TEMP, this.ironTemp - I.TEMP_STEP);
            this._updateTempDisplay();
        });
        plusBtn.on('pointerdown', () => {
            sound.playClick();
            this.ironTemp = Math.min(I.MAX_TEMP, this.ironTemp + I.TEMP_STEP);
            this._updateTempDisplay();
        });

        // 滚轮调节（仅当鼠标在温度控制区域时生效）
        this.input.on('wheel', (pointer, gameObjects, deltaX, deltaY) => {
            // 温度 UI 区域：底部中央 280-520, y: 555-600
            const inTempZone = pointer.x >= 280 && pointer.x <= 520
                            && pointer.y >= 555 && pointer.y <= 600;
            if (!inTempZone) return;

            if (deltaY > 0) {
                this.ironTemp = Math.max(I.MIN_TEMP, this.ironTemp - I.TEMP_STEP);
            } else {
                this.ironTemp = Math.min(I.MAX_TEMP, this.ironTemp + I.TEMP_STEP);
            }
            this._updateTempDisplay();
        });

        this._updateTempDisplay();
    }

    // --- 更新温度显示 ---
    _updateTempDisplay() {
        const temp = this.ironTemp;
        const I = CONFIG.IRON;
        let color, status;

        if (temp < I.OPTIMAL_LOW) {
            color = '#88ccff';   // 蓝色 → 太冷
            status = '❄️ 偏低';
        } else if (temp > I.OPTIMAL_HIGH) {
            color = '#ff6644';   // 橙红 → 太热
            status = '🔥 偏高';
        } else {
            color = '#44dd44';   // 绿色 → 最佳
            status = '✅ 最佳';
        }

        this.tempText.setText(`🔌 烙铁 ${temp}°C ${status}`);
        this.tempText.setColor(color);
    }

    // --- 根据温度计算焊接参数修正 ---
    _getTempFactor() {
        const I = CONFIG.IRON;
        const temp = this.ironTemp;

        if (temp < I.OPTIMAL_LOW) {
            // 温度过低：融化慢，需要更长时间，最高分降低
            return {
                speedFactor: temp / I.OPTIMAL_LOW,       // <1 → 更慢
                qualityFactor: 0.5 + 0.5 * (temp - I.MIN_TEMP) / (I.OPTIMAL_LOW - I.MIN_TEMP),
                // 质量系数 0.5~1.0
            };
        } else if (temp > I.OPTIMAL_HIGH) {
            // 温度过高：容易烧坏，可容忍时间窗口缩短
            const overHeat = (temp - I.OPTIMAL_HIGH) / (I.MAX_TEMP - I.OPTIMAL_HIGH);
            return {
                speedFactor: 1 + overHeat * 0.5,          // >1 → 更快
                burnFactor: 1 - overHeat * 0.6,           // <1 → MAX_TIME 缩短
            };
        } else {
            // 最佳温度区间
            return { speedFactor: 1, qualityFactor: 1 };
        }
    }

    // --- 创建锡丝余量 UI ---
    _createWireUI() {
        // 锡丝余量条（右上角）
        this.wireBarBg = this.add.graphics();
        this.wireBarBg.fillStyle(0x333333, 0.8);
        this.wireBarBg.fillRoundedRect(610, 10, 170, 20, 6);

        this.wireBar = this.add.graphics();

        this.wireText = this.add.text(695, 20, '🧵 锡丝 100%', {
            fontSize: '12px', fontFamily: 'Microsoft YaHei', color: '#ffffff',
        }).setOrigin(0.5);

        // 换锡丝按钮（初始隐藏）
        this.refillBtn = this.add.text(695, 42, '🔄 更换锡丝', {
            fontSize: '11px', fontFamily: 'Microsoft YaHei', color: '#ffaa44',
            backgroundColor: '#332211', padding: { x: 8, y: 3 },
        }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setVisible(false);

        this.refillBtn.on('pointerdown', () => {
            sound.playSnap();
            this.solderWire = 100;
            this._updateWireUI();
        });

        this._updateWireUI();
    }

    // --- 更新锡丝余量显示 ---
    _updateWireUI() {
        const w = this.solderWire;
        let color;
        if (w > 40) color = 0x44aa44;
        else if (w > 15) color = 0xddaa33;
        else color = 0xdd4444;

        this.wireBar.clear();
        this.wireBar.fillStyle(color, 0.9);
        this.wireBar.fillRoundedRect(613, 13, Math.max(0, 164 * w / 100), 14, 4);

        this.wireText.setText(`🧵 锡丝 ${Math.round(w)}%`);

        // 低于 20% 显示补锡按钮
        this.refillBtn.setVisible(w <= 20);
    }

    // --- 创建倒计时 UI ---
    _createTimerUI() {
        this.timerText = this.add.text(400, 44, '', {
            fontSize: '16px', fontFamily: 'Microsoft YaHei', color: '#ffffff',
            backgroundColor: '#221111', padding: { x: 10, y: 4 },
        }).setOrigin(0.5, 0);

        // 每秒 tick
        this.timerEvent = this.time.addEvent({
            delay: 1000,
            repeat: this.timeLeft - 1,
            callback: () => {
                this.timeLeft--;
                this._updateTimerUI();
                if (this.timeLeft <= 0) {
                    this._onTimeUp();
                }
            }
        });

        this._updateTimerUI();
    }

    // --- 更新倒计时显示 ---
    _updateTimerUI() {
        const t = this.timeLeft;
        let color;
        if (t > 30) color = '#ffffff';
        else if (t > 10) color = '#ffdd44';
        else color = '#ff4444';

        this.timerText.setText(`⏱ ${t}秒`);
        this.timerText.setColor(color);

        // 最后 10 秒闪烁
        if (t <= 10 && t > 0) {
            this.tweens.add({
                targets: this.timerText,
                alpha: { from: 0.4, to: 1 },
                duration: 300,
                yoyo: true,
            });
        }
    }

    // --- 时间到 ---
    _onTimeUp() {
        if (this.powerTested) return;
        this.powerTested = true;
        this.powerBtn.setVisible(false);

        sound.playShortCircuit();
        this._showSparkEffect();

        const { width, height } = this.scale;
        const els = [];

        const overlay = this.add.graphics();
        overlay.fillStyle(0x000000, 0.7);
        overlay.fillRect(0, 0, width, height);
        overlay.setDepth(200);
        els.push(overlay);

        const panel = this.add.graphics();
        panel.fillStyle(0x3a1a1a, 0.95);
        panel.fillRoundedRect(width / 2 - 200, height / 2 - 100, 400, 200, 16);
        panel.lineStyle(3, 0xdd4444, 0.9);
        panel.strokeRoundedRect(width / 2 - 200, height / 2 - 100, 400, 200, 16);
        panel.setDepth(201);
        els.push(panel);

        els.push(this.add.text(width / 2, height / 2 - 55, '⏰ 时间到！', {
            fontSize: '30px', fontFamily: 'Microsoft YaHei', color: '#ff4444', fontStyle: 'bold',
        }).setOrigin(0.5).setDepth(202));

        els.push(this.add.text(width / 2, height / 2 - 5, '未在规定时间内完成所有焊接', {
            fontSize: '15px', fontFamily: 'Microsoft YaHei', color: '#ffaaaa',
        }).setOrigin(0.5).setDepth(202));

        const retryBtn = this.add.text(width / 2 + 60, height / 2 + 45, '🔧 重新挑战', {
            fontSize: '16px', fontFamily: 'Microsoft YaHei', color: '#ffffff',
            backgroundColor: '#883333', padding: { x: 20, y: 8 },
        }).setOrigin(0.5).setDepth(202).setInteractive({ useHandCursor: true });
        els.push(retryBtn);

        const menuBtn = this.add.text(width / 2 - 60, height / 2 + 45, '🏠 返回菜单', {
            fontSize: '16px', fontFamily: 'Microsoft YaHei', color: '#cccccc',
            backgroundColor: '#555566', padding: { x: 20, y: 8 },
        }).setOrigin(0.5).setDepth(202).setInteractive({ useHandCursor: true });
        els.push(menuBtn);

        retryBtn.on('pointerdown', () => {
            sound.playClick();
            this.scene.restart({ levelId: this.levelId });
        });
        menuBtn.on('pointerdown', () => {
            sound.playClick();
            this.scene.start('MenuScene');
        });
    }

    // --- 消耗锡丝 ---
    _consumeWire(holdTime) {
        // 1秒焊接 ≈ 34%，一管锡丝约焊 3 个焊点
        const consumed = 12 + holdTime * 22;
        this.solderWire = Math.max(0, this.solderWire - consumed);
        this._updateWireUI();

        if (this.solderWire <= 0) {
            this.showTip('🧵 锡丝用完了！点击「更换锡丝」补充');
        }
    }

    // --- 检查所有元件是否就位 ---
    _checkAllComponentsPlaced() {
        if (this.allComponentsPlaced) return;

        const level = this.levelData;
        const allPlaced = level.components.every((comp, i) => comp.placed);
        const allSoldered = this.pads.every(p => p.soldered);

        if (allPlaced && allSoldered && !this.powerTested) {
            this.allComponentsPlaced = true;
            this.powerBtn.setVisible(true);
            this.showTip('✅ 所有元件已焊接！点击「通电测试」');
            // 按钮弹入动画
            this.tweens.add({
                targets: this.powerBtn,
                scaleX: { from: 0.5, to: 1 },
                scaleY: { from: 0.5, to: 1 },
                duration: 300,
                ease: 'Back.easeOut'
            });
        }
    }

    // --- 通电测试 ---
    _runCircuitTest() {
        if (this.powerTested) return;
        this.powerTested = true;
        this.powerBtn.setVisible(false);

        sound.playClick();

        const level = this.levelData;
        let allCorrect = true;
        let problems = [];

        // 检查每个元件的放置和焊接
        level.components.forEach((comp, i) => {
            const pad = this.pads[comp.padIndex];
            if (!pad || pad.placedComponent !== i) {
                allCorrect = false;
                problems.push(`${comp.name || comp.type} 未放到正确位置`);
            } else if (pad.quality === 'cold') {
                allCorrect = false;
                problems.push(`${comp.name || comp.type} 虚焊（焊接时间太短）`);
            } else if (pad.quality === 'burnt') {
                allCorrect = false;
                problems.push(`${comp.name || comp.type} 过热损坏（焊接时间过长）`);
            }
        });

        if (allCorrect) {
            this._showSuccessOverlay();
        } else {
            this._showFailureOverlay(problems);
        }
    }

    // --- ✅ 通电成功覆盖层 ---
    _showSuccessOverlay() {
        const { width, height } = this.scale;
        const els = [];  // 统一管理所有 UI 元素，方便清理

        sound.playPowerOn();
        this.showTip('');

        // 半透明遮罩
        const overlay = this.add.graphics();
        overlay.fillStyle(0x000000, 0.6);
        overlay.fillRect(0, 0, width, height);
        overlay.setDepth(200);
        els.push(overlay);

        // 面板
        const panelW = 420, panelH = 280;
        const panel = this.add.graphics();
        panel.fillStyle(0x1a3a1a, 0.95);
        panel.fillRoundedRect(width / 2 - panelW / 2, height / 2 - panelH / 2, panelW, panelH, 16);
        panel.lineStyle(3, 0x44dd44, 0.9);
        panel.strokeRoundedRect(width / 2 - panelW / 2, height / 2 - panelH / 2, panelW, panelH, 16);
        panel.setDepth(201);
        els.push(panel);

        // LED 闪烁效果
        this._showPowerOnEffect();

        // 标题
        els.push(this.add.text(width / 2, height / 2 - 90, '⚡ 通电测试', {
            fontSize: '28px', fontFamily: 'Microsoft YaHei', color: '#ffffff', fontStyle: 'bold',
        }).setOrigin(0.5).setDepth(202));

        // 图标（弹入动画）
        const icon = this.add.text(width / 2, height / 2 - 40, '✅', {
            fontSize: '56px',
        }).setOrigin(0.5).setDepth(202).setScale(0);
        els.push(icon);
        this.tweens.add({
            targets: icon, scaleX: 1, scaleY: 1,
            duration: 400, ease: 'Back.easeOut',
        });

        // 文字
        els.push(this.add.text(width / 2, height / 2 + 15, '电路工作正常！', {
            fontSize: '20px', fontFamily: 'Microsoft YaHei', color: '#44dd44',
        }).setOrigin(0.5).setDepth(202));

        els.push(this.add.text(width / 2, height / 2 + 45, '所有焊点通过检测，电路功能完好 ✨', {
            fontSize: '13px', fontFamily: 'Microsoft YaHei', color: '#aaddaa',
        }).setOrigin(0.5).setDepth(202));

        // 查看成绩按钮
        const resultBtn = this.add.text(width / 2, height / 2 + 95, '📊 查看成绩', {
            fontSize: '18px', fontFamily: 'Microsoft YaHei', color: '#ffffff',
            backgroundColor: '#228833', padding: { x: 30, y: 10 },
        }).setOrigin(0.5).setDepth(202).setInteractive({ useHandCursor: true });
        els.push(resultBtn);

        resultBtn.on('pointerover', () => resultBtn.setStyle({ backgroundColor: '#33aa44' }));
        resultBtn.on('pointerout', () => resultBtn.setStyle({ backgroundColor: '#228833' }));
        resultBtn.on('pointerdown', () => {
            sound.playClick();
            els.forEach(obj => { if (obj && obj.destroy) obj.destroy(); });
            this._goToResult();
        });
    }

    // --- ❌ 通电失败覆盖层 ---
    _showFailureOverlay(problems) {
        const { width, height } = this.scale;
        const els = [];  // 统一管理所有 UI 元素

        sound.playShortCircuit();
        this._showSparkEffect();
        this.showTip('');

        // 半透明遮罩
        const overlay = this.add.graphics();
        overlay.fillStyle(0x000000, 0.6);
        overlay.fillRect(0, 0, width, height);
        overlay.setDepth(200);
        els.push(overlay);

        // 面板
        const panelW = 420, panelH = 300;
        const panel = this.add.graphics();
        panel.fillStyle(0x3a1a1a, 0.95);
        panel.fillRoundedRect(width / 2 - panelW / 2, height / 2 - panelH / 2, panelW, panelH, 16);
        panel.lineStyle(3, 0xdd4444, 0.9);
        panel.strokeRoundedRect(width / 2 - panelW / 2, height / 2 - panelH / 2, panelW, panelH, 16);
        panel.setDepth(201);
        els.push(panel);

        // 标题
        els.push(this.add.text(width / 2, height / 2 - 110, '⚡ 通电测试', {
            fontSize: '28px', fontFamily: 'Microsoft YaHei', color: '#ffffff', fontStyle: 'bold',
        }).setOrigin(0.5).setDepth(202));

        // 图标
        const icon = this.add.text(width / 2, height / 2 - 60, '💥', {
            fontSize: '48px',
        }).setOrigin(0.5).setDepth(202).setScale(0);
        els.push(icon);
        this.tweens.add({
            targets: icon, scaleX: 1, scaleY: 1,
            duration: 300, ease: 'Back.easeOut',
        });

        // 故障文字
        els.push(this.add.text(width / 2, height / 2 - 10, '电路故障！', {
            fontSize: '20px', fontFamily: 'Microsoft YaHei', color: '#ff4444',
        }).setOrigin(0.5).setDepth(202));

        // 问题列表
        const problemText = problems.slice(0, 3).map((p, i) => `  ${i + 1}. ${p}`).join('\n');
        els.push(this.add.text(width / 2, height / 2 + 35, problemText, {
            fontSize: '13px', fontFamily: 'Microsoft YaHei', color: '#ffaaaa', align: 'center',
            lineSpacing: 6,
        }).setOrigin(0.5).setDepth(202));

        // 按钮 Y 坐标
        const btnY = height / 2 + 100;

        // 重新测试按钮
        const retryBtn = this.add.text(width / 2 + 70, btnY, '🔧 重新测试', {
            fontSize: '16px', fontFamily: 'Microsoft YaHei', color: '#ffffff',
            backgroundColor: '#883333', padding: { x: 20, y: 8 },
        }).setOrigin(0.5).setDepth(202).setInteractive({ useHandCursor: true });
        els.push(retryBtn);

        // 返回菜单按钮
        const backBtn = this.add.text(width / 2 - 70, btnY, '🏠 返回菜单', {
            fontSize: '16px', fontFamily: 'Microsoft YaHei', color: '#cccccc',
            backgroundColor: '#555566', padding: { x: 20, y: 8 },
        }).setOrigin(0.5).setDepth(202).setInteractive({ useHandCursor: true });
        els.push(backBtn);

        // --- 按钮事件 ---
        retryBtn.on('pointerover', () => retryBtn.setStyle({ backgroundColor: '#aa4444' }));
        retryBtn.on('pointerout', () => retryBtn.setStyle({ backgroundColor: '#883333' }));
        retryBtn.on('pointerdown', () => {
            sound.playClick();
            this.scene.restart({ levelId: this.levelId });
        });

        backBtn.on('pointerover', () => backBtn.setStyle({ backgroundColor: '#666677' }));
        backBtn.on('pointerout', () => backBtn.setStyle({ backgroundColor: '#555566' }));
        backBtn.on('pointerdown', () => {
            sound.playClick();
            this.scene.start('MenuScene');
        });
    }

    // --- 通电成功效果（LED 发光等） ---
    _showPowerOnEffect() {
        const level = this.levelData;
        level.components.forEach(comp => {
            if (comp.type === 'led') {
                const pad = this.pads[comp.padIndex];
                if (pad) {
                    const glow = this.add.graphics();
                    glow.setDepth(199);
                    glow.fillStyle(0xff4444, 0.5);
                    glow.fillCircle(pad.x, pad.y, 35);
                    glow.fillStyle(0xff8888, 0.25);
                    glow.fillCircle(pad.x, pad.y, 55);
                    glow.fillStyle(0xffcccc, 0.1);
                    glow.fillCircle(pad.x, pad.y, 80);

                    this.tweens.add({
                        targets: glow,
                        alpha: { from: 1, to: 0.3 },
                        duration: 400,
                        yoyo: true,
                        repeat: -1,
                    });

                    // 5 秒后自动停止闪烁
                    this.time.delayedCall(5000, () => {
                        this.tweens.killTweensOf(glow);
                        glow.alpha = 0.2;
                    });
                }
            }
        });
    }

    // --- 短路火花效果 ---
    _showSparkEffect() {
        // 随机火花粒子
        for (let i = 0; i < 15; i++) {
            const spark = this.add.graphics();
            const sx = 300 + Math.random() * 200;
            const sy = 200 + Math.random() * 200;
            spark.fillStyle(0xffaa00, 1);
            spark.fillCircle(0, 0, 2 + Math.random() * 3);
            spark.setPosition(sx, sy);

            this.tweens.add({
                targets: spark,
                x: sx + (Math.random() - 0.5) * 80,
                y: sy + (Math.random() - 0.5) * 80,
                alpha: 0,
                duration: 300 + Math.random() * 400,
                ease: 'Power2',
                onComplete: () => spark.destroy()
            });
        }
    }

    // --- 进入结算 ---
    _goToResult() {
        // 保存进度
        const saved = this._loadProgress();
        const stars = this._calculateStars();
        if (!saved.stars) saved.stars = [];
        saved.stars[this.levelId - 1] = Math.max(saved.stars[this.levelId - 1] || 0, stars);
        if (this.levelId < 4) {
            saved.stars[this.levelId] = saved.stars[this.levelId] || 0; // 解锁下一关
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));

        this.scene.start('ResultScene', {
            levelId: this.levelId,
            score: this.score,
            stars: stars,
            padCount: this.pads.length,
        });
    }

    _calculateStars() {
        // 根据本关焊盘数量计算满分，按百分比评星
        const maxScore = this.pads.length * 100;
        const pct = maxScore > 0 ? this.score / maxScore : 0;
        if (pct >= 0.85) return 3;   // 需 85% 以上 → 三星
        if (pct >= 0.55) return 2;   // 需 55% 以上 → 二星
        return 1;                     // 完成即一星
    }

    _loadProgress() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
        } catch (e) {
            return {};
        }
    }

    // --- 工具方法 ---
    showTip(msg) {
        if (this.statusText) this.statusText.setText(msg);
    }
}

// ============================================================
// 焊接核心操作（从 GameScene 的输入事件调用）
// ============================================================

function startSoldering(scene, pointer) {
    const hitRadius = CONFIG.PAD.HIT_RADIUS * (scene.padScale || 1);
    for (let pad of scene.pads) {
        const dist = Phaser.Math.Distance.Between(pointer.x, pointer.y, pad.x, pad.y);
        if (dist < hitRadius && !pad.soldered) {
            if (pad.placedComponent === null) {
                scene.showTip('⚠️ 请先拖放元件到焊盘上再焊接');
                return;
            }
            if (scene.solderWire <= 0) {
                scene.showTip('🧵 锡丝已用完！请点击「更换锡丝」按钮');
                return;
            }
            scene.isSoldering = true;
            scene.currentPad = pad;
            scene.solderTimer = 0;

            // 温度警告：烙铁超温焊接敏感元件
            const comp = scene.levelData.components[pad.placedComponent];
            const compMaxTemp = comp.maxTemp || 400;
            const compName = comp.name || '元件';
            if (scene.ironTemp > compMaxTemp) {
                const overDeg = scene.ironTemp - compMaxTemp;
                scene.showTip(`⚠️ 烙铁${scene.ironTemp}°C 超过 ${compName} 耐温${compMaxTemp}°C！超出${overDeg}°C，极易损坏！`);
                // 状态栏闪烁警告
                if (scene.statusText) {
                    scene.tweens.add({
                        targets: scene.statusText,
                        alpha: { from: 1, to: 0.3 },
                        duration: 200,
                        yoyo: true,
                        repeat: 3,
                    });
                }
            } else {
                scene.showTip('🔥 焊接中... 按住不要松手！');
            }
            sound.startSoldering();
            return;
        }
    }
    scene.showTip('❌ 请点击焊盘位置开始焊接');
}

function finishSoldering(scene) {
    const S = CONFIG.SOLDER;
    const SC = CONFIG.SCORE;
    const tf = scene._getTempFactor();  // 全局温度修正系数
    let quality, scoreAdd, msg;

    // --- 获取当前元件的耐温属性 ---
    let compMaxTemp = 400;       // 默认很耐热
    let compSensitivity = 1.0;   // 默认正常敏感度
    let compName = '';
    if (scene.currentPad && scene.currentPad.placedComponent !== null) {
        const comp = scene.levelData.components[scene.currentPad.placedComponent];
        if (comp) {
            compMaxTemp = comp.maxTemp || 400;
            compSensitivity = comp.heatSensitivity || 1.0;
            compName = comp.name || '';
        }
    }

    // 根据温度调整时间阈值
    const sf = tf.speedFactor || 1;
    let minTime = S.MIN_TIME / sf;
    let maxTime = S.MAX_TIME * (tf.burnFactor || (1 / sf));
    const bestTime = S.BEST_TIME / sf;

    // --- 元件耐温修正：烙铁温度超过元件最大耐受温度 ---
    let goodBaseMultiplier = 1.0;
    if (scene.ironTemp > compMaxTemp) {
        // 超温越严重、元件越敏感 → 安全时间急剧缩短
        const overheat = (compMaxTemp / scene.ironTemp) ** (compSensitivity * 2.5);
        maxTime = maxTime * overheat;
        minTime = minTime * 0.7;  // 温度高锡融化更快
        // 降低最高可得分
        const tempPenalty = 1 - (scene.ironTemp - compMaxTemp) / (CONFIG.IRON.MAX_TEMP - compMaxTemp) * 0.6;
        goodBaseMultiplier = Math.max(0.3, tempPenalty);
    }

    if (scene.solderTimer < minTime) {
        quality = 'cold';
        scoreAdd = SC.COLD;
        msg = `❄️ 虚焊！(${scene.solderTimer.toFixed(1)}s) 锡未充分融化`;
        if (scene.ironTemp < CONFIG.IRON.OPTIMAL_LOW) msg += ' | 💡试试提高烙铁温度';
        sound.playCold();
    } else if (scene.solderTimer > maxTime) {
        quality = 'burnt';
        scoreAdd = SC.BURNT;
        msg = `🔥 ${compName}过热损坏！(${scene.solderTimer.toFixed(1)}s)`;
        if (scene.ironTemp > compMaxTemp) {
            msg += ` | ⚠烙铁${scene.ironTemp}°C超过元件耐温${compMaxTemp}°C`;
        }
        sound.playBurnt();
    } else {
        quality = 'good';
        const qf = tf.qualityFactor || 1;
        const goodBase = SC.GOOD_BASE * qf * goodBaseMultiplier;
        const accuracy = goodBase - Math.abs(scene.solderTimer - bestTime) * SC.ACCURACY_PENALTY;
        scoreAdd = Math.round(Math.max(accuracy, goodBase * 0.4));
        msg = `✅ 焊点完成！(${scene.solderTimer.toFixed(1)}s) +${scoreAdd}分`;
        if (goodBaseMultiplier < 1.0) {
            msg += ` | ⚠温度不匹配，得分降低`;
        }
        sound.playGood();
    }

    scene.currentPad.soldered = true;
    scene.currentPad.quality = quality;
    scene.score += scoreAdd;
    scene._consumeWire(scene.solderTimer);  // 消耗锡丝

    // 重绘
    scene.graphics.clear();
    drawPCB(scene.graphics, scene.pads, scene.levelData.pcb.traces);
    scene.pads.forEach(pad => {
        if (pad.soldered) {
            drawFinalSolderJoint(scene.graphics, pad.x, pad.y, pad.quality, scene.padScale);
        } else {
            drawPad(scene.graphics, pad.x, pad.y, false, scene.padScale);
        }
    });

    scene.scoreText.setText('⭐ ' + scene.score + ' 分');
    scene.showTip(msg);

    sound.stopSoldering();
    scene.isSoldering = false;
    scene.currentPad = null;
    scene.solderTimer = 0;
}

function updateStatus(scene) {
    if (!scene.isSoldering || !scene.statusText) return;

    // 获取当前元件耐温
    let compMaxTemp = 400;
    let compName = '';
    if (scene.currentPad && scene.currentPad.placedComponent !== null) {
        const comp = scene.levelData.components[scene.currentPad.placedComponent];
        if (comp) {
            compMaxTemp = comp.maxTemp || 400;
            compName = comp.name || '';
        }
    }

    const t = scene.solderTimer;
    const S = CONFIG.SOLDER;
    let hint, tempWarn = '';

    // 温度过高警告
    if (scene.ironTemp > compMaxTemp) {
        tempWarn = ` ⚠${compName}耐温${compMaxTemp}°C`;
    }

    if (t < S.MIN_TIME) {
        hint = '⚪ 锡丝融化中...';
    } else if (t < S.MAX_TIME) {
        const pct = Math.round(100 - Math.abs(t - S.BEST_TIME) * 67);
        hint = `🟢 质量 ${Math.max(pct, 60)}% — 松手！`;
    } else {
        hint = '🔴 过热！快松手！';
    }
    scene.statusText.setText(`🔥 焊接中 ${t.toFixed(1)}s | ${hint}${tempWarn}`);
}
