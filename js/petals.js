/**
 * Petals & Golden Sparkles Animation Canvas
 * Highly optimized for mobile devices (60fps, low power consumption)
 */
class PetalCanvas {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    if (!this.ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.animationFrame = null;
    this.petals = [];
    this.sparkles = [];
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.touchX = null;
    this.touchY = null;
    this.isTouchActive = false;
    
    // Adjust particle count for mobile vs desktop
    this.isMobile = window.innerWidth < 768;
    const lowPower = (navigator.hardwareConcurrency || 4) <= 4;
    this.petalCount = this.isMobile || lowPower ? 14 : 30;
    this.sparkleCount = this.isMobile || lowPower ? 10 : 24;

    this.init();
  }

  init() {
    this.resize();
    window.addEventListener('resize', () => this.resize());
    
    // Create petals
    for (let i = 0; i < this.petalCount; i++) {
      this.petals.push(this.createPetal(true));
    }

    // Create golden sparkles
    for (let i = 0; i < this.sparkleCount; i++) {
      this.sparkles.push(this.createSparkle(true));
    }

    // Interactive touch / mouse interaction
    const handleMove = (x, y) => {
      this.touchX = x;
      this.touchY = y;
      this.isTouchActive = true;
    };

    window.addEventListener('mousemove', (e) => handleMove(e.clientX, e.clientY));
    window.addEventListener('touchmove', (e) => {
      if (e.touches && e.touches[0]) {
        handleMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: true });

    window.addEventListener('touchend', () => {
      this.isTouchActive = false;
    });

    this.animate = this.animate.bind(this);
    this.animationFrame = requestAnimationFrame(this.animate);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        cancelAnimationFrame(this.animationFrame);
        this.animationFrame = null;
      } else if (this.animationFrame === null) {
        this.animationFrame = requestAnimationFrame(this.animate);
      }
    });
  }

  resize() {
    this.width = this.canvas.width = window.innerWidth;
    this.height = this.canvas.height = window.innerHeight;
  }

  createPetal(initial = false) {
    const colors = [
      'rgba(244, 185, 193, 0.85)', // Soft Rose
      'rgba(235, 148, 162, 0.8)',  // Blush Pink
      'rgba(249, 215, 219, 0.9)',  // Sakura Pink
      'rgba(224, 122, 140, 0.75)', // Deep Rose
      'rgba(255, 235, 238, 0.85)'  // White Rose
    ];

    return {
      x: Math.random() * this.width,
      y: initial ? Math.random() * this.height : -30,
      size: Math.random() * 12 + 10,
      color: colors[Math.floor(Math.random() * colors.length)],
      speedY: Math.random() * 1.2 + 0.8,
      speedX: Math.random() * 0.8 - 0.4,
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: (Math.random() - 0.5) * 0.03,
      flipSpeed: Math.random() * 0.03 + 0.01,
      flip: Math.random() * Math.PI,
      swayRange: Math.random() * 2 + 1,
      swaySpeed: Math.random() * 0.02 + 0.01,
      swayOffset: Math.random() * Math.PI * 2
    };
  }

  createSparkle(initial = false) {
    return {
      x: Math.random() * this.width,
      y: initial ? Math.random() * this.height : -10,
      size: Math.random() * 2.5 + 1,
      color: `rgba(212, 175, 55, ${Math.random() * 0.6 + 0.3})`, // Gold
      speedY: Math.random() * 0.6 + 0.3,
      speedX: (Math.random() - 0.5) * 0.3,
      alpha: Math.random(),
      alphaSpeed: (Math.random() * 0.03 + 0.01) * (Math.random() > 0.5 ? 1 : -1)
    };
  }

  animate() {
    this.ctx.clearRect(0, 0, this.width, this.height);

    // Draw Sparkles
    for (let i = 0; i < this.sparkles.length; i++) {
      const s = this.sparkles[i];
      s.y += s.speedY;
      s.x += s.speedX;
      s.alpha += s.alphaSpeed;

      if (s.alpha > 0.9 || s.alpha < 0.2) {
        s.alphaSpeed = -s.alphaSpeed;
      }

      if (s.y > this.height + 10) {
        this.sparkles[i] = this.createSparkle(false);
      }

      this.ctx.save();
      this.ctx.beginPath();
      this.ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      this.ctx.fillStyle = `rgba(229, 193, 88, ${Math.max(0.1, Math.min(1, s.alpha))})`;
      this.ctx.shadowBlur = 6;
      this.ctx.shadowColor = 'rgba(212, 175, 55, 0.8)';
      this.ctx.fill();
      this.ctx.restore();
    }

    // Draw Petals
    for (let i = 0; i < this.petals.length; i++) {
      const p = this.petals[i];
      p.y += p.speedY;
      p.x += p.speedX + Math.sin(p.y * p.swaySpeed + p.swayOffset) * 0.8;
      p.rotation += p.rotationSpeed;
      p.flip += p.flipSpeed;

      // Interaction with touch/mouse
      if (this.isTouchActive && this.touchX !== null) {
        const dx = p.x - this.touchX;
        const dy = p.y - this.touchY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 0 && dist < 90) {
          const force = (90 - dist) / 90;
          p.x += (dx / dist) * force * 5;
          p.y += (dy / dist) * force * 3;
        }
      }

      if (p.y > this.height + 40 || p.x < -40 || p.x > this.width + 40) {
        this.petals[i] = this.createPetal(false);
      }

      // Draw single petal with 3D flip distortion
      this.ctx.save();
      this.ctx.translate(p.x, p.y);
      this.ctx.rotate(p.rotation);
      this.ctx.scale(Math.sin(p.flip), 1);

      this.ctx.beginPath();
      this.ctx.moveTo(0, 0);
      this.ctx.bezierCurveTo(
        -p.size * 0.8, -p.size * 0.5,
        -p.size * 0.6, -p.size * 1.4,
        0, -p.size * 1.5
      );
      this.ctx.bezierCurveTo(
        p.size * 0.6, -p.size * 1.4,
        p.size * 0.8, -p.size * 0.5,
        0, 0
      );

      this.ctx.fillStyle = p.color;
      this.ctx.shadowBlur = 4;
      this.ctx.shadowColor = 'rgba(0,0,0,0.06)';
      this.ctx.fill();
      this.ctx.restore();
    }

    this.animationFrame = requestAnimationFrame(this.animate);
  }
}

window.PetalCanvas = PetalCanvas;
