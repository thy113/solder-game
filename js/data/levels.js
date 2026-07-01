// ============================================================
// 📋 关卡配置数据 — 3关：电阻 → LED电路 → 555定时器
// ============================================================

const LEVELS = [
    // ==========================================================
    // 第1关：入门 — 电阻焊接
    // ==========================================================
    {
        id: 1,
        name: '入门：电阻焊接',
        description: '学习基础焊接，焊接 2 个电阻（无极性元件）',
        pcb: {
            traces: [
                { x1: 160, y1: 200, x2: 250, y2: 200 },
                { x1: 550, y1: 200, x2: 640, y2: 200 },
                { x1: 250, y1: 200, x2: 250, y2: 380 },
                { x1: 550, y1: 200, x2: 550, y2: 380 },
                { x1: 250, y1: 380, x2: 550, y2: 380 },
            ],
            pads: [
                { x: 250, y: 200, label: 'R1\n10kΩ', componentType: 'resistor', correctComponent: 0 },
                { x: 550, y: 200, label: 'R2\n1kΩ',  componentType: 'resistor', correctComponent: 1 },
            ],
        },
        components: [
            { type: 'resistor', name: 'R1 10kΩ', padIndex: 0, polar: false, value: '10kΩ',
                maxTemp: 400, heatSensitivity: 0.5,
                colors: ['棕','黑','橙','金'] },
            { type: 'resistor', name: 'R2 1kΩ',  padIndex: 1, polar: false, value: '1kΩ',
                maxTemp: 400, heatSensitivity: 0.5,
                colors: ['棕','黑','红','金'] },
        ],
    },

    // ==========================================================
    // 第2关：进阶 — LED 闪光电路
    // ==========================================================
    {
        id: 2,
        name: '进阶：LED闪光电路',
        description: '焊接 LED + 限流电阻 + 电容，注意极性！',
        pcb: {
            traces: [
                { x1: 160, y1: 180, x2: 250, y2: 180 },
                { x1: 250, y1: 180, x2: 250, y2: 350 },
                { x1: 250, y1: 350, x2: 400, y2: 350 },
                { x1: 400, y1: 180, x2: 400, y2: 350 },
                { x1: 550, y1: 180, x2: 640, y2: 180 },
                { x1: 400, y1: 180, x2: 550, y2: 180 },
                { x1: 250, y1: 180, x2: 250, y2: 120 },
                { x1: 400, y1: 350, x2: 550, y2: 350 },
                { x1: 550, y1: 180, x2: 550, y2: 350 },
            ],
            pads: [
                { x: 250, y: 180, label: 'R1\n220Ω',    componentType: 'resistor',  correctComponent: 0 },
                { x: 400, y: 180, label: 'LED1\n红色(+)', componentType: 'led',       correctComponent: 1 },
                { x: 550, y: 180, label: 'C1\n100μF(+)', componentType: 'capacitor', correctComponent: 2 },
            ],
        },
        components: [
            { type: 'resistor',  name: 'R1 220Ω',   padIndex: 0, polar: false, value: '220Ω',
                maxTemp: 400, heatSensitivity: 0.5 },
            { type: 'led',       name: 'LED1 红色',  padIndex: 1, polar: true,  value: '红色',
                maxTemp: 300, heatSensitivity: 1.5,
                polarityNote: '长脚(+)在上 | ⚠怕热' },
            { type: 'capacitor', name: 'C1 100μF',   padIndex: 2, polar: true,  value: '100μF',
                maxTemp: 280, heatSensitivity: 2.0,
                polarityNote: '白条纹(-)在下 | ⚠极怕热' },
        ],
    },

    // ==========================================================
    // 第3关：挑战 — 555 定时器闪光灯
    // ==========================================================
    {
        id: 3,
        name: '挑战：555定时器电路',
        description: '完整集成电路焊接，6个元件打造闪光灯',
        pcb: {
            traces: [
                // 上方电源走线
                { x1: 160, y1: 140, x2: 200, y2: 140 },
                { x1: 200, y1: 140, x2: 350, y2: 140 },
                { x1: 350, y1: 140, x2: 500, y2: 140 },
                { x1: 500, y1: 140, x2: 640, y2: 140 },
                // 下方地线
                { x1: 200, y1: 460, x2: 350, y2: 460 },
                { x1: 350, y1: 460, x2: 500, y2: 460 },
                { x1: 500, y1: 460, x2: 600, y2: 460 },
                // 垂直连接
                { x1: 200, y1: 140, x2: 200, y2: 460 },
                { x1: 500, y1: 140, x2: 500, y2: 460 },
                { x1: 350, y1: 140, x2: 350, y2: 300 },
                { x1: 350, y1: 340, x2: 350, y2: 460 },
            ],
            pads: [
                { x: 200, y: 200, label: 'R1\n1kΩ',      componentType: 'resistor',  correctComponent: 0 },
                { x: 350, y: 200, label: 'R2\n10kΩ',     componentType: 'resistor',  correctComponent: 1 },
                { x: 500, y: 200, label: 'C1\n10μF(+)',  componentType: 'capacitor', correctComponent: 2 },
                { x: 200, y: 380, label: 'C2\n100μF(+)', componentType: 'capacitor', correctComponent: 3 },
                { x: 350, y: 380, label: 'LED1\n红色(+)', componentType: 'led',       correctComponent: 4 },
                { x: 500, y: 380, label: 'IC1\nNE555',    componentType: 'ic',        correctComponent: 5 },
            ],
        },
        components: [
            { type: 'resistor',  name: 'R1 1kΩ',     padIndex: 0, polar: false, value: '1kΩ',
                maxTemp: 400, heatSensitivity: 0.5 },
            { type: 'resistor',  name: 'R2 10kΩ',    padIndex: 1, polar: false, value: '10kΩ',
                maxTemp: 400, heatSensitivity: 0.5 },
            { type: 'capacitor', name: 'C1 10μF',    padIndex: 2, polar: true,  value: '10μF',
                maxTemp: 290, heatSensitivity: 1.8,
                polarityNote: '负极(-)朝下 | ⚠怕热' },
            { type: 'capacitor', name: 'C2 100μF',   padIndex: 3, polar: true,  value: '100μF',
                maxTemp: 280, heatSensitivity: 2.0,
                polarityNote: '负极(-)朝下 | ⚠极怕热' },
            { type: 'led',       name: 'LED1 红色',   padIndex: 4, polar: true,  value: '红色',
                maxTemp: 300, heatSensitivity: 1.5,
                polarityNote: '长脚(+)在上 | ⚠怕热' },
            { type: 'ic',        name: 'IC1 NE555',   padIndex: 5, polar: true,  value: '555定时器',
                maxTemp: 320, heatSensitivity: 1.3,
                polarityNote: '半圆缺口朝上 | ⚠较敏感' },
        ],
    },

    // ==========================================================
    // 第4关：SMD 贴片焊接 — 高密度微型焊盘 + 限时
    // ==========================================================
    {
        id: 4,
        name: 'SMD：高密度贴片',
        description: '8个微型焊盘+60秒限时！手抖就完蛋',
        pcb: {
            padScale: 0.25,   // 焊盘缩小至 1/4
            timeLimit: 60,     // 限时 60 秒！
            traces: [
                // 上排横线
                { x1: 140, y1: 170, x2: 660, y2: 170 },
                // 下排横线
                { x1: 140, y1: 330, x2: 660, y2: 330 },
                // 中排横线
                { x1: 140, y1: 250, x2: 660, y2: 250 },
                // 竖线连接
                { x1: 200, y1: 170, x2: 200, y2: 330 },
                { x1: 340, y1: 170, x2: 340, y2: 330 },
                { x1: 480, y1: 170, x2: 480, y2: 330 },
            ],
            pads: [
                // 上排 4 个
                { x: 160, y: 170, label: 'R1', componentType: 'resistor',  correctComponent: 0 },
                { x: 270, y: 170, label: 'R2', componentType: 'resistor',  correctComponent: 1 },
                { x: 380, y: 170, label: 'C1', componentType: 'capacitor', correctComponent: 2 },
                { x: 490, y: 170, label: 'LED',componentType: 'led',       correctComponent: 3 },
                // 下排 4 个
                { x: 200, y: 330, label: 'R3', componentType: 'resistor',  correctComponent: 4 },
                { x: 310, y: 330, label: 'C2', componentType: 'capacitor', correctComponent: 5 },
                { x: 420, y: 330, label: 'R4', componentType: 'resistor',  correctComponent: 6 },
                { x: 530, y: 330, label: 'IC1',componentType: 'ic',        correctComponent: 7 },
            ],
        },
        components: [
            { type: 'resistor',  name: 'R1 1kΩ',     padIndex: 0, polar: false, value: '0805',
                maxTemp: 340, heatSensitivity: 1.0 },
            { type: 'resistor',  name: 'R2 10kΩ',    padIndex: 1, polar: false, value: '0805',
                maxTemp: 340, heatSensitivity: 1.0 },
            { type: 'capacitor', name: 'C1 0.1μF',   padIndex: 2, polar: false, value: '0603',
                maxTemp: 300, heatSensitivity: 1.5 },
            { type: 'led',       name: 'LED 绿色',    padIndex: 3, polar: true,  value: 'SMD',
                maxTemp: 280, heatSensitivity: 2.0,
                polarityNote: '缺口朝左 | ⚠极怕热' },
            { type: 'resistor',  name: 'R3 220Ω',    padIndex: 4, polar: false, value: '0805',
                maxTemp: 340, heatSensitivity: 1.0 },
            { type: 'capacitor', name: 'C2 10μF',    padIndex: 5, polar: false, value: '0805',
                maxTemp: 290, heatSensitivity: 1.6 },
            { type: 'resistor',  name: 'R4 47kΩ',    padIndex: 6, polar: false, value: '0603',
                maxTemp: 330, heatSensitivity: 1.1 },
            { type: 'ic',        name: 'IC1 SOP-8',   padIndex: 7, polar: true,  value: 'SOP-8',
                maxTemp: 300, heatSensitivity: 1.8,
                polarityNote: 'Pin1圆点朝左上 | ⚠很怕热' },
        ],
    },
];

// --- 根据 ID 获取关卡 ---
function getLevelById(id) {
    return LEVELS.find(lv => lv.id === id) || null;
}
