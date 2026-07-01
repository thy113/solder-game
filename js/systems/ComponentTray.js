// ============================================================
// 🧩 元件拖拽系统 — 侧边栏元件库 + 拖放 + 滚动
// ============================================================

class ComponentTray {
    constructor(scene, components) {
        this.scene = scene;
        this.components = components;
        this.isDragging = false;
        this.dragItem = null;
        this.dragGraphics = null;
        this.dragText = null;
        this.originIndex = null;
        this.cards = [];
        this.scrollY = 0;            // 滚动偏移
        this.maxScroll = 0;          // 最大滚动量
        this.trayElements = [];      // 托盘内的所有元素（用于滚动时更新位置）

        this._buildTray();
        this._setupDragEvents();
    }

    // --- 画出侧边栏元件库 ---
    _buildTray() {
        const scene = this.scene;
        const trayX = 5;
        const trayY = 80;
        const trayW = 70;
        const cardH = 68;
        const cardInnerW = trayW - 8;
        const cardGap = 6;
        const totalH = this.components.length * (cardH + cardGap) + 8;
        const viewH = Math.min(totalH, 480);  // 可视区域高度

        this.trayX = trayX;
        this.trayY = trayY;
        this.trayW = trayW;
        this.viewH = viewH;
        this.cardH = cardH;
        this.cardGap = cardGap;
        this.maxScroll = Math.max(0, totalH - viewH);

        // 可视区域遮罩（用 graphics 作裁剪边界）
        const maskShape = scene.make.graphics();
        maskShape.fillStyle(0xffffff, 1);
        maskShape.fillRect(trayX, trayY, trayW, viewH);
        const mask = maskShape.createGeometryMask();
        this.mask = mask;
        this.maskShape = maskShape;

        // 侧边栏背景（在遮罩内）
        const trayBg = scene.add.graphics();
        trayBg.fillStyle(0x1a1a33, 0.95);
        trayBg.fillRoundedRect(trayX, trayY, trayW, totalH, 8);
        trayBg.lineStyle(1, 0x444488, 0.6);
        trayBg.strokeRoundedRect(trayX, trayY, trayW, totalH, 8);
        trayBg.setMask(mask);
        this.trayBg = trayBg;

        // 标题
        const title = scene.add.text(trayX + trayW / 2, trayY + 10, '📦元件库', {
            fontSize: '11px', fontFamily: 'Microsoft YaHei', color: '#aaccff',
        }).setOrigin(0.5, 0);
        title.setMask(mask);
        this.titleText = title;

        // 每个元件卡片
        this.components.forEach((comp, i) => {
            const cy = trayY + 30 + i * (cardH + cardGap);
            comp.baseY = cy;       // 原始 Y（未滚动）
            comp.trayX = trayX + 4;
            comp.trayW = cardInnerW;
            comp.trayH = cardH;
            comp.placed = false;

            this._createDraggableCard(comp, i, trayX + 4, cy, cardInnerW, cardH, mask);
        });

        // 滚动条背景
        if (this.maxScroll > 0) {
            const scrollBg = scene.add.graphics();
            scrollBg.fillStyle(0x111122, 0.6);
            scrollBg.fillRoundedRect(trayX + trayW + 2, trayY, 6, viewH, 3);
            this.scrollBg = scrollBg;

            this.scrollThumb = scene.add.graphics();
            this._updateScrollThumb();
        }

        // 滚轮事件
        scene.input.on('wheel', (pointer, gameObjects, deltaX, deltaY) => {
            const inTray = pointer.x >= trayX && pointer.x <= trayX + trayW + 8
                        && pointer.y >= trayY && pointer.y <= trayY + viewH;
            if (!inTray) return;

            this.scrollY = Phaser.Math.Clamp(
                this.scrollY + deltaY * 0.5,
                0, this.maxScroll
            );
            this._applyScroll();
            if (this.scrollThumb) this._updateScrollThumb();
        });

        this.trayY = trayY;
        this.trayX = trayX;
    }

    // --- 创建单个可拖拽元件卡片 ---
    _createDraggableCard(comp, index, x, baseY, w, h, mask) {
        const scene = this.scene;
        const card = scene.add.graphics();
        card.setMask(mask);

        card.fillStyle(0x222244, 0.9);
        card.fillRoundedRect(x, baseY, w, h, 6);
        card.lineStyle(1, 0x5566aa, 0.7);
        card.strokeRoundedRect(x, baseY, w, h, 6);

        // 元件符号
        drawComponentSymbol(card, comp.type, x + w / 2, baseY + 22, 0.75);

        // 名称
        const nameText = scene.add.text(x + w / 2, baseY + 44, comp.name || comp.type, {
            fontSize: '9px', fontFamily: 'Microsoft YaHei', color: '#cccccc', align: 'center',
        }).setOrigin(0.5, 0);
        nameText.setMask(mask);

        // 极性标记
        if (comp.polar) {
            const pText = scene.add.text(x + w / 2, baseY + 53, '⚠极性', {
                fontSize: '7px', fontFamily: 'Microsoft YaHei', color: '#ff9944', align: 'center',
            }).setOrigin(0.5, 0);
            pText.setMask(mask);
            comp._polarText = pText;
        }

        // 设为可拖拽
        card.setInteractive(
            new Phaser.Geom.Rectangle(x, baseY, w, h),
            Phaser.Geom.Rectangle.Contains
        );
        scene.input.setDraggable(card);

        card._compIndex = index;
        card._compData = comp;
        comp._card = card;
        comp._nameText = nameText;
        comp._x = x;
        comp._y = baseY;
        comp._w = w;
        comp._h = h;

        // 追踪以便滚动更新
        this.trayElements.push({ card, nameText, comp, type: 'card' });
        this.cards.push(card);
    }

    // --- 应用滚动偏移 ---
    _applyScroll() {
        const offset = -this.scrollY;
        this.trayBg.setY(offset);
        this.titleText.setY(this.trayY + 10 + offset);

        this.components.forEach((comp) => {
            const newY = comp.baseY + offset;
            comp._y = newY;

            // 更新 graphics（重画）
            const card = comp._card;
            if (card) {
                card.clear();
                if (comp.placed) {
                    card.fillStyle(0x224422, 0.9);
                    card.fillRoundedRect(comp._x, newY, comp._w, comp._h, 6);
                    card.lineStyle(2, 0x44dd44, 0.9);
                    card.strokeRoundedRect(comp._x, newY, comp._w, comp._h, 6);
                } else {
                    card.fillStyle(0x222244, 0.9);
                    card.fillRoundedRect(comp._x, newY, comp._w, comp._h, 6);
                    card.lineStyle(1, 0x5566aa, 0.7);
                    card.strokeRoundedRect(comp._x, newY, comp._w, comp._h, 6);
                }
                drawComponentSymbol(card, comp.type, comp._x + comp._w / 2, newY + 22, 0.75);

                // 直接更新碰撞区域，不重置交互状态（保留拖拽绑定）
                if (card.input && card.input.hitArea) {
                    card.input.hitArea.setTo(comp._x, newY, comp._w, comp._h);
                }
            }

            if (comp._nameText) comp._nameText.setY(newY + 44);
            if (comp._polarText) comp._polarText.setY(newY + 53);
        });
    }

    // --- 更新滚动条滑块 ---
    _updateScrollThumb() {
        if (!this.scrollThumb) return;
        const ratio = this.viewH / (this.viewH + this.maxScroll);
        const thumbH = Math.max(20, this.viewH * ratio);
        const thumbY = this.trayY + (this.scrollY / this.maxScroll) * (this.viewH - thumbH);

        this.scrollThumb.clear();
        this.scrollThumb.fillStyle(0x555588, 0.8);
        this.scrollThumb.fillRoundedRect(this.trayX + this.trayW + 2, thumbY, 6, thumbH, 3);
    }

    // --- 拖拽事件 ---
    _setupDragEvents() {
        const scene = this.scene;

        scene.input.on('dragstart', (pointer, gameObject) => {
            if (!gameObject._compData) return;
            const comp = gameObject._compData;
            if (comp.placed) return;

            this.isDragging = true;
            this.dragItem = comp;
            this.originIndex = gameObject._compIndex;

            // 原卡片变灰
            this._redrawCard(comp, 0x333333, 0.5, 0x333333);

            // 浮动预览
            this.dragGraphics = scene.add.graphics();
            this.dragText = scene.add.text(pointer.x, pointer.y + 24, comp.name || comp.type, {
                fontSize: '11px', fontFamily: 'Microsoft YaHei', color: '#ffffff',
                backgroundColor: '#222244cc', padding: { x: 4, y: 2 },
            }).setOrigin(0.5, 0).setDepth(100);

            this._drawDragPreview(pointer.x, pointer.y, comp);
            scene.showTip('🔽 拖到 PCB 对应焊盘上松手');
            sound.init();
        });

        scene.input.on('drag', (pointer, gameObject, dragX, dragY) => {
            if (!this.isDragging || !this.dragGraphics) return;
            this.dragGraphics.clear();
            this._drawDragPreview(pointer.x, pointer.y, this.dragItem);
            if (this.dragText) this.dragText.setPosition(pointer.x, pointer.y + 24);
        });

        scene.input.on('dragend', (pointer, gameObject) => {
            if (!this.isDragging) return;
            this._onDragEnd(pointer);
        });
    }

    // --- 拖拽结束处理 ---
    _onDragEnd(pointer) {
        const comp = this.dragItem;
        const scene = this.scene;

        if (this.dragGraphics) { this.dragGraphics.destroy(); this.dragGraphics = null; }
        if (this.dragText) { this.dragText.destroy(); this.dragText = null; }

        const targetPad = scene.pads[comp.padIndex];
        let success = false;

        if (targetPad) {
            const snapDist = 50 * (scene.padScale || 1);
            const dist = Phaser.Math.Distance.Between(pointer.x, pointer.y, targetPad.x, targetPad.y);
            if (dist < snapDist) {
                success = true;
                comp.placed = true;
                targetPad.placedComponent = this.originIndex;

                this._redrawCard(comp, 0x224422, 0.9, 0x44dd44, 2);
                comp._nameText.setColor('#88ff88');
                comp._card.disableInteractive();

                const padR = CONFIG.PAD.OUTER_RADIUS * (scene.padScale || 1);
                const glow = scene.add.graphics();
                glow.lineStyle(3, 0x44ff44, 0.9);
                glow.strokeCircle(targetPad.x, targetPad.y, padR + 5);
                scene.tweens.add({
                    targets: glow, alpha: { from: 1, to: 0.2 },
                    duration: 600, yoyo: true, repeat: 2,
                    onComplete: () => {
                        glow.clear();
                        glow.lineStyle(2, 0x44ff44, 0.5);
                        glow.strokeCircle(targetPad.x, targetPad.y, padR + 4);
                    }
                });

                scene.showTip(`✅ ${comp.name || comp.type} 就位！点击焊盘开始焊接`);
                sound.playSnap();
            }
        }

        if (!success) {
            this._redrawCard(comp, 0x222244, 0.9, 0x5566aa);
            comp._nameText.setColor('#cccccc');
            drawComponentSymbol(comp._card, comp.type, comp._x + comp._w / 2, comp._y + 22, 0.75);
            scene.showTip('❌ 请拖到 PCB 上对应焊盘的位置再松手');
        }

        this.isDragging = false;
        this.dragItem = null;
        this.originIndex = null;
    }

    // --- 重画卡片 ---
    _redrawCard(comp, fillColor, fillAlpha, lineColor, lineWidth = 1) {
        comp._card.clear();
        comp._card.fillStyle(fillColor, fillAlpha);
        comp._card.fillRoundedRect(comp._x, comp._y, comp._w, comp._h, 6);
        comp._card.lineStyle(lineWidth, lineColor, 0.7);
        comp._card.strokeRoundedRect(comp._x, comp._y, comp._w, comp._h, 6);
    }

    // --- 画拖拽预览 ---
    _drawDragPreview(x, y, comp) {
        const g = this.dragGraphics;
        g.fillStyle(0x334466, 0.9);
        g.fillRoundedRect(x - 25, y - 28, 50, 56, 8);
        g.lineStyle(1.5, 0x8899cc, 0.9);
        g.strokeRoundedRect(x - 25, y - 28, 50, 56, 8);
        drawComponentSymbol(g, comp.type, x, y, 1.2);
    }
}
