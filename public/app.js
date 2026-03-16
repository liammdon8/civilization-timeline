class TimelineController {
    constructor() {
        // DOM Elements
        this.track = document.getElementById('timeline-track');
        this.theater = document.getElementById('theater-section');
        this.yearAnchor = document.getElementById('active-year');
        this.themeText = document.getElementById('conflict-theme');
        
        this.cTitle = document.getElementById('china-title');
        this.cBg = document.getElementById('china-bg');
        this.wTitle = document.getElementById('world-title');
        this.wBg = document.getElementById('world-bg');
        this.obsText = document.getElementById('observation-text');
        this.obsBox = document.getElementById('bottom-insights');
        
        this.btnPrev = document.getElementById('btn-prev');
        this.btnNext = document.getElementById('btn-next');

        // Physics State
        this.currentX = 0;
        this.targetX = 0;
        this.isDragging = false;
        this.startX = 0;
        this.dragOffset = 0;
        this.lastDragX = 0;
        this.velocity = 0;
        this.isSnapping = false;

        // Haptic & Audio State
        this.lastTickYear = null;
        this.lastTickTime = 0;
        this.audioCtx = null;
        this.isAudioInitialized = false;
        this.wheelTimeout = null;

        // Zoom State (Pinch-to-zoom)
        this.basePxPerYear = window.innerWidth > 768 ? 15 : 8; // 响应式基准像素
        this.scaleMultiplier = 1.0; 
        this.minScale = 0.2; // 最多缩小到 5 年 1 像素级别
        this.maxScale = 3.0; // 放大查看细节
        
        // 初始触控点距离用于捏合缩放计算
        this.initialPinchDistance = null;
        this.initialScale = null;

        // Configuration
        this.baseYear = -800; // 扩展至春秋时期
        this.endYear = 2050;
        this.snapRadius = 40; // 磁吸范围

        this.activeNode = null;
        this.conflictYears = Object.keys(CONFLICT_NODES).map(Number).sort((a,b) => a - b);

        this.initTrack();
        this.bindEvents();
        this.loop();
        
        // 初始降落在一个有趣的历史节点
        this.jumpToYear(-221);
    }

    get pxPerYear() {
        return this.basePxPerYear * this.scaleMultiplier;
    }

    initAudio() {
        if (this.isAudioInitialized) return;
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.audioCtx = new AudioContext();
            this.isAudioInitialized = true;
        } catch (e) {
            console.warn('Web Audio API not supported');
        }
    }

    playTickSound(type = 'normal') {
        if (!this.audioCtx) return;
        
        // 限制触发频率，避免快速滑动时产生过多音频节点爆音
        const nowMs = Date.now();
        if (nowMs - this.lastTickTime < 20) return; 
        this.lastTickTime = nowMs;

        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume();
        }

        const osc = this.audioCtx.createOscillator();
        const gainNode = this.audioCtx.createGain();

        osc.connect(gainNode);
        gainNode.connect(this.audioCtx.destination);

        const now = this.audioCtx.currentTime;
        
        if (type === 'heavy') {
            // Node / Century (沉寂低音)
            osc.type = 'sine';
            osc.frequency.setValueAtTime(120, now);
            osc.frequency.exponentialRampToValueAtTime(30, now + 0.08);
            gainNode.gain.setValueAtTime(0.8, now);
            gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
            osc.start(now);
            osc.stop(now + 0.08);
        } else if (type === 'medium') {
            // Decade (中等阻尼)
            osc.type = 'sine';
            osc.frequency.setValueAtTime(250, now);
            osc.frequency.exponentialRampToValueAtTime(80, now + 0.05);
            gainNode.gain.setValueAtTime(0.3, now);
            gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
            osc.start(now);
            osc.stop(now + 0.05);
        } else {
            // Normal year (清脆微音)
            osc.type = 'sine';
            osc.frequency.setValueAtTime(500, now);
            osc.frequency.exponentialRampToValueAtTime(150, now + 0.02);
            gainNode.gain.setValueAtTime(0.05, now);
            gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.02);
            osc.start(now);
            osc.stop(now + 0.02);
        }
    }

    triggerHaptic(type = 'normal') {
        if (!navigator.vibrate) return;
        // 使用 try-catch 防止某些浏览器的安全策略阻止 vibrate
        try {
            if (type === 'heavy') {
                navigator.vibrate(15);
            } else if (type === 'medium') {
                navigator.vibrate(8);
            } else {
                navigator.vibrate(2);
            }
        } catch (e) {
            // 忽略不支持
        }
    }

    snapToNearest() {
        // 预测在没有任何摩擦力下的落点（或者当前落点）
        const predictedYearFloat = this.baseYear + (-this.targetX / this.pxPerYear);
        let bestYear = Math.round(predictedYearFloat);
        
        // 判断预判落点周围是否有历史大节点可以吸附
        for (let i = 0; i < this.conflictYears.length; i++) {
            const conflictYear = this.conflictYears[i];
            const distance = Math.abs(conflictYear - predictedYearFloat);
            
            // 磁吸范围随当前缩放等级略微调整，增强段落感
            if (distance < (this.snapRadius / this.pxPerYear) * 1.5) {
                const nodeWeight = CONFLICT_NODES[conflictYear].weight || 1;
                let isVisible = true;
                if(this.scaleMultiplier < 0.4 && nodeWeight >= 3) isVisible = false;
                if(this.scaleMultiplier < 0.7 && nodeWeight >= 4) isVisible = false;
                
                if (isVisible) {
                    bestYear = conflictYear;
                    break;
                }
            }
        }
        
        // 强制重置 targetX 使得当前年份一定会精准停在某个整数年或节点
        this.targetX = -((bestYear - this.baseYear) * this.pxPerYear);
        this.clampTarget();
    }

    // 更新视图级权重 (Semantic Zooming)
    updateMacroView() {
        if (this.scaleMultiplier < 0.4) {
            this.track.classList.add('super-macro-view');
            this.track.classList.add('macro-view');
        } else if (this.scaleMultiplier < 0.7) {
            this.track.classList.remove('super-macro-view');
            this.track.classList.add('macro-view');
        } else {
            this.track.classList.remove('super-macro-view');
            this.track.classList.remove('macro-view');
        }
    }

    // 重新计算并应用所有刻度的位置 (在 Zoom 时调用)
    applyScaleToTicks() {
        const pxy = this.pxPerYear;
        // 刻度
        const ticks = this.track.querySelectorAll('.tick-mark');
        ticks.forEach(tick => {
            const year = parseFloat(tick.getAttribute('data-year'));
            tick.style.left = `${(year - this.baseYear) * pxy}px`;
        });
        this.updateMacroView();
    }

    // 绘制刻度
    initTrack() {
        const fragment = document.createDocumentFragment();
        
        // 绘制基础十年刻度
        for (let y = this.baseYear; y <= this.endYear; y += 10) {
            const tick = document.createElement('div');
            tick.className = 'tick-mark';
            tick.setAttribute('data-year', y);
            
            if (y % 100 === 0) tick.classList.add('century');
            else if (y % 50 === 0) tick.classList.add('decade');

            if (y % 50 === 0) {
                const label = document.createElement('div');
                label.className = 'tick-label';
                // 公元前的显示处理
                label.innerText = y < 0 ? `BC${Math.abs(y)}` : y;
                tick.appendChild(label);
            }
            fragment.appendChild(tick);
        }

        // 渲染冲突节点
        for (let yearStr in CONFLICT_NODES) {
            const y = parseInt(yearStr);
            const data = CONFLICT_NODES[yearStr];
            
            const tick = document.createElement('div');
            tick.className = `tick-mark conflict weight-${data.weight}`;
            tick.setAttribute('data-year', y);
            
            const label = document.createElement('div');
            label.className = `tick-label conflict weight-${data.weight}`;
            label.innerText = y < 0 ? `BC${Math.abs(y)}` : y;
            tick.appendChild(label);

            fragment.appendChild(tick);
        }

        this.track.appendChild(fragment);
        this.applyScaleToTicks();
    }

    // 缩放核心算法，保持当前中心年份不动
    zoom(scaleDelta, centerYearFloat) {
        const oldPxy = this.pxPerYear;
        this.scaleMultiplier *= scaleDelta;
        
        // 限制缩放比例
        if (this.scaleMultiplier < this.minScale) this.scaleMultiplier = this.minScale;
        if (this.scaleMultiplier > this.maxScale) this.scaleMultiplier = this.maxScale;
        
        const newPxy = this.pxPerYear;
        
        // 计算缩放后，为了让中心年份 (centerYearFloat) 依然在屏幕中心，targetX 必须如何变化
        // 公式推导: centerYearFloat = baseYear + (-targetX / pxy)
        // targetX = -(centerYearFloat - baseYear) * pxy
        this.targetX = -(centerYearFloat - this.baseYear) * newPxy;
        // 瞬间同步 currentX 以避免缩放时发生剧烈平移闪烁
        this.currentX = this.targetX; 
        
        this.clampTarget();
        this.applyScaleToTicks();
    }

    bindEvents() {
        const section = document.getElementById('timeline-section');
        
        // 滚轮事件 (兼容触摸板双指缩放和普通滚轮)
        section.addEventListener('wheel', (e) => {
            e.preventDefault();
            this.initAudio();
            
            const currentYearFloat = this.baseYear + (-this.currentX / this.pxPerYear);
            
            // 触摸板捏合 (或者按住 Ctrl 滚轮)
            if (e.ctrlKey) {
                const zoomFactor = e.deltaY > 0 ? 0.95 : 1.05;
                this.zoom(zoomFactor, currentYearFloat);
            } else {
                // 普通滚动，转换为水平滑动
                if (this.isSnapping) this.isSnapping = false; 
                this.targetX -= (e.deltaY + e.deltaX) * 1.5;
                this.clampTarget();
                
                // 设置滚轮停止后的强制吸附
                clearTimeout(this.wheelTimeout);
                this.wheelTimeout = setTimeout(() => {
                    this.snapToNearest();
                }, 150);
            }
        }, { passive: false });

        // Touch Pinch-to-Zoom (多指触控)
        section.addEventListener('touchstart', (e) => {
            this.initAudio();
            if (e.touches.length === 2) {
                this.isDragging = false;
                const dx = e.touches[0].clientX - e.touches[1].clientX;
                const dy = e.touches[0].clientY - e.touches[1].clientY;
                this.initialPinchDistance = Math.hypot(dx, dy);
                this.initialScale = this.scaleMultiplier;
            }
        }, { passive: false });

        section.addEventListener('touchmove', (e) => {
            if (e.touches.length === 2 && this.initialPinchDistance) {
                e.preventDefault(); // 防止双指触发系统的刷新等
                const dx = e.touches[0].clientX - e.touches[1].clientX;
                const dy = e.touches[0].clientY - e.touches[1].clientY;
                const distance = Math.hypot(dx, dy);
                
                const ratio = distance / this.initialPinchDistance;
                const targetScale = this.initialScale * ratio;
                const zoomFactor = targetScale / this.scaleMultiplier;
                
                const currentYearFloat = this.baseYear + (-this.currentX / this.pxPerYear);
                this.zoom(zoomFactor, currentYearFloat);
            }
        }, { passive: false });

        section.addEventListener('touchend', (e) => {
            if (e.touches.length < 2) {
                this.initialPinchDistance = null;
            }
        });

        // 拖拽事件 (Pointer Events 处理单指/鼠标拖拽)
        section.addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'touch' && !e.isPrimary) return; // 忽略第二根手指的 pointer
            this.initAudio();
            this.isDragging = true;
            this.isSnapping = false;
            this.startX = e.clientX;
            this.lastDragX = e.clientX;
            this.dragOffset = this.targetX;
            section.setPointerCapture(e.pointerId);
            this.velocity = 0;
            
            // 清除之前的滚轮吸附
            clearTimeout(this.wheelTimeout);
        });

        section.addEventListener('pointermove', (e) => {
            if (!this.isDragging) return;
            const deltaX = e.clientX - this.startX;
            this.velocity = e.clientX - this.lastDragX;
            this.lastDragX = e.clientX;
            this.targetX = this.dragOffset + deltaX;
            this.clampTarget();
        });

        const endDrag = () => {
            if (!this.isDragging) return;
            this.isDragging = false;
            // 增加惯性乘数并预判落点
            this.targetX += this.velocity * 12;
            this.clampTarget();
            
            // 松手时计算最终落点并吸附到整数年或节点
            this.snapToNearest();
        };

        section.addEventListener('pointerup', endDrag);
        section.addEventListener('pointercancel', endDrag);

        // 纪元跃迁按钮逻辑
        if(this.btnNext) {
            this.btnNext.addEventListener('click', () => this.jumpToAdjacentNode(1));
            this.btnPrev.addEventListener('click', () => this.jumpToAdjacentNode(-1));
        }
    }

    jumpToAdjacentNode(direction) {
        const currentYearFloat = this.baseYear + (-this.currentX / this.pxPerYear);
        let targetNodeYear = null;

        if (direction === 1) { // Next
            targetNodeYear = this.conflictYears.find(y => y > currentYearFloat + 1);
            if (!targetNodeYear && this.conflictYears.length > 0) targetNodeYear = this.conflictYears[this.conflictYears.length - 1];
        } else { // Prev
            // Find backwards
            const revList = [...this.conflictYears].reverse();
            targetNodeYear = revList.find(y => y < currentYearFloat - 1);
            if (!targetNodeYear && this.conflictYears.length > 0) targetNodeYear = this.conflictYears[0];
        }

        if (targetNodeYear !== null) {
            this.jumpToYear(targetNodeYear);
        }
    }

    clampTarget() {
        const minX = -((this.endYear - this.baseYear) * this.pxPerYear);
        const maxX = 0;
        if (this.targetX > maxX) this.targetX = maxX;
        if (this.targetX < minX) this.targetX = minX;
    }

    jumpToYear(year) {
        this.targetX = -((year - this.baseYear) * this.pxPerYear);
        this.isSnapping = true; 
        this.clampTarget();
    }

    updateTheater(year) {
        if (CONFLICT_NODES[year]) {
            if (this.activeNode !== year) {
                this.activeNode = year;
                const data = CONFLICT_NODES[year];
                
                this.cTitle.innerText = data.china.title;
                this.cBg.innerText = data.china.desc;
                this.wTitle.innerText = data.world.title;
                this.wBg.innerText = data.world.desc;
                this.obsText.innerText = data.observation;
                this.themeText.innerText = data.theme;

                this.theater.classList.remove('idle');
                this.theater.classList.add('active');
                this.obsBox.classList.remove('fade-out');
            }
        } else {
            if (this.activeNode !== null) {
                this.activeNode = null;
                this.theater.classList.remove('active');
                this.theater.classList.add('idle');
                this.obsBox.classList.add('fade-out');
                this.themeText.innerText = "滑动或捏合时间轨穿越文明裂隙";
            }
        }
    }

    loop() {
        if (!this.isDragging) {
            this.currentX += (this.targetX - this.currentX) * 0.08; // 增加平滑度
        } else {
            this.currentX += (this.targetX - this.currentX) * 0.6;
        }

        const yearFloat = this.baseYear + (-this.currentX / this.pxPerYear);
        const currentYear = Math.round(yearFloat);
        
        // 触发阻尼音效和震动 (跨越整数年份时触发)
        if (this.lastTickYear !== null && this.lastTickYear !== currentYear) {
            // 当滑动速度或者正在强制吸附对齐时才触发，防止完全静止时的微小抖动误触
            if (Math.abs(this.targetX - this.currentX) > 0.1 || this.isDragging) {
                let type = 'normal';
                if (CONFLICT_NODES[currentYear]) {
                    type = 'heavy';
                } else if (currentYear % 100 === 0) {
                    type = 'heavy';
                } else if (currentYear % 10 === 0) {
                    type = 'medium';
                }
                this.playTickSound(type);
                this.triggerHaptic(type);
            }
        }
        this.lastTickYear = currentYear;

        // 显示年份 (处理公元前显示)
        const displayYear = currentYear < 0 ? `BC${Math.abs(currentYear)}` : currentYear;
        this.yearAnchor.innerText = displayYear;
        this.track.style.transform = `translate3d(${this.currentX}px, 0, 0)`;

        this.updateTheater(currentYear);

        requestAnimationFrame(() => this.loop());
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.timelineController = new TimelineController();
    
    const bgYear = document.getElementById('bg-year');
    if(bgYear) {
        document.addEventListener('mousemove', (e) => {
            const xOffset = (e.clientX / window.innerWidth - 0.5) * 60;
            const yOffset = (e.clientY / window.innerHeight - 0.5) * 60;
            bgYear.style.transform = `translate(calc(-50% + ${xOffset}px), calc(-50% + ${yOffset}px))`;
        });
        
        setInterval(() => {
            const text = document.getElementById('active-year').innerText;
            if(bgYear.innerText !== text) bgYear.innerText = text;
        }, 100);
    }
});