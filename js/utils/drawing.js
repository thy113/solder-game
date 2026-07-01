// ============================================================
// 🎨 绘图工具函数 — PCB、焊盘、焊锡、元件符号
// ============================================================

// --- 画 PCB 底板 ---
function drawPCB(g, pads, traces) {
    const C = CONFIG.COLORS;

    // PCB 主体
    g.fillStyle(C.PCB_DARK, 1);
    g.fillRoundedRect(80, 80, 640, 440, 12);

    // PCB 边框
    g.lineStyle(2, C.PCB_BORDER, 1);
    g.strokeRoundedRect(80, 80, 640, 440, 12);

    // 电路走线
    g.lineStyle(2, C.TRACE, 0.6);
    traces.forEach(t => {
        g.lineBetween(t.x1, t.y1, t.x2, t.y2);
    });
}

// --- 画单个焊盘（铜色圆环 + 中心孔） ---
function drawPad(g, x, y, isSoldered, scale = 1) {
    const C = CONFIG.COLORS;
    const P = CONFIG.PAD;
    const s = scale;

    // 外层铜箔
    g.fillStyle(C.PAD_COPPER, 1);
    g.fillCircle(x, y, P.OUTER_RADIUS * s);

    // 内层焊盘面
    g.fillStyle(isSoldered ? 0xc0c0c0 : C.PAD_INNER, 1);
    g.fillCircle(x, y, P.INNER_RADIUS * s);

    // 中心过孔（SMD 贴片没有过孔，缩小到 0）
    const holeR = s < 0.7 ? 0 : P.HOLE_RADIUS * s;
    g.fillStyle(C.PAD_HOLE, 1);
    g.fillCircle(x, y, holeR);
}

// --- 画焊接完成后的焊点 ---
function drawFinalSolderJoint(g, x, y, quality, scale = 1) {
    const C = CONFIG.COLORS;
    const s = scale;
    let solderColor, blobRadius;

    switch (quality) {
        case 'cold':
            solderColor = C.SOLDER_COLD;
            blobRadius = 10 * s;
            break;
        case 'good':
            solderColor = C.SOLDER_GOOD;
            blobRadius = 16 * s;
            break;
        case 'burnt':
            solderColor = C.SOLDER_BURNT;
            blobRadius = 20 * s;
            break;
        default:
            solderColor = 0xcccccc;
            blobRadius = 14 * s;
    }

    // 铜箔环
    g.fillStyle(C.PAD_COPPER, 1);
    g.fillCircle(x, y, CONFIG.PAD.OUTER_RADIUS * s);

    // 焊锡
    g.fillStyle(solderColor, 1);
    g.fillCircle(x, y, blobRadius);

    // 光泽高光
    if (quality === 'good') {
        g.fillStyle(C.HIGHLIGHT, 0.7);
        g.fillCircle(x - 5 * s, y - 5 * s, 4 * s);
    }

    // 过孔
    const holeR = s < 0.7 ? 0 : CONFIG.PAD.HOLE_RADIUS * s;
    g.fillStyle(C.PAD_HOLE, 1);
    g.fillCircle(x, y, holeR);
}

// --- 画焊接中的焊锡 blob（随时间变大变色） ---
function drawSolderingBlob(g, x, y, time, scale = 1) {
    const B = CONFIG.BLOB;
    const s = scale;
    const blobRadius = Math.min(B.MIN_RADIUS + time * B.GROW_SPEED, B.MAX_RADIUS) * s;
    const opacity = Math.min(0.4 + time * 0.6, 1);

    let color;
    if (time < 1.0) {
        const t = time / 1.0;
        color = Phaser.Display.Color.Interpolate.ColorWithColor(
            { r: 150, g: 150, b: 150 },
            { r: 220, g: 220, b: 230 },
            100, t
        );
    } else {
        const t = Math.min((time - 1.0) / 1.5, 1);
        color = Phaser.Display.Color.Interpolate.ColorWithColor(
            { r: 220, g: 220, b: 230 },
            { r: 180, g: 140, b: 60 },
            100, t
        );
    }

    const hexColor = Phaser.Display.Color.GetColor(
        Math.floor(color.r), Math.floor(color.g), Math.floor(color.b)
    );

    // 焊盘基底
    g.fillStyle(CONFIG.COLORS.PAD_COPPER, 1);
    g.fillCircle(x, y, CONFIG.PAD.OUTER_RADIUS * s);
    g.fillStyle(CONFIG.COLORS.PAD_INNER, 1);
    g.fillCircle(x, y, CONFIG.PAD.INNER_RADIUS * s);

    // 焊锡 blob
    g.fillStyle(hexColor, opacity);
    g.fillCircle(x, y, blobRadius);

    // 高光
    g.fillStyle(CONFIG.COLORS.HIGHLIGHT, 0.6);
    g.fillCircle(x - blobRadius * 0.3, y - blobRadius * 0.3, blobRadius * 0.25);

    // 过孔
    const holeR = s < 0.7 ? 0 : CONFIG.PAD.HOLE_RADIUS * s;
    g.fillStyle(CONFIG.COLORS.PAD_HOLE, 1);
    g.fillCircle(x, y, holeR);
}

// --- 画元件符号（焊盘旁边的小图标） ---
function drawComponentSymbol(g, type, x, y, scale = 1) {
    g.lineStyle(2, 0xffffff, 0.9);
    const s = scale;

    switch (type) {
        case 'resistor':
            // 锯齿折线
            g.beginPath();
            g.moveTo(x - 15 * s, y);
            for (let i = 0; i < 4; i++) {
                g.lineTo(x - 15 * s + (i + 0.5) * 7.5 * s, y - 8 * s * (i % 2 === 0 ? 1 : -1));
                g.lineTo(x - 15 * s + (i + 1) * 7.5 * s, y);
            }
            g.strokePath();
            break;
        case 'led':
            // 三角形箭头
            g.fillStyle(0xff3333, 1);
            g.fillTriangle(x + 8 * s, y, x - 8 * s, y - 8 * s, x - 8 * s, y + 8 * s);
            // 两条小横线（发光）
            g.lineStyle(1.5, 0xffff00, 0.8);
            g.lineBetween(x + 10 * s, y - 6 * s, x + 14 * s, y - 10 * s);
            g.lineBetween(x + 10 * s, y + 6 * s, x + 14 * s, y + 2 * s);
            break;
        case 'capacitor':
            // 两条平行竖线
            g.lineStyle(2.5, 0x4488ff, 1);
            g.lineBetween(x - 6 * s, y - 12 * s, x - 6 * s, y + 12 * s);
            g.lineBetween(x + 6 * s, y - 12 * s, x + 6 * s, y + 12 * s);
            break;
        case 'ic':
            // 矩形 + 引脚
            g.fillStyle(0x333333, 1);
            g.fillRect(x - 15 * s, y - 12 * s, 30 * s, 24 * s);
            g.lineStyle(1, 0x888888, 1);
            for (let i = 0; i < 4; i++) {
                const px = x - 12 * s + i * 8 * s;
                g.lineBetween(px, y - 12 * s, px, y - 18 * s);
                g.lineBetween(px, y + 12 * s, px, y + 18 * s);
            }
            break;
    }
}
