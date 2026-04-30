class Particle {
    constructor(container) {
        this.container = container;
        this.x = Math.random() * container.clientWidth;
        this.y = Math.random() * container.clientHeight;
        this.size = Math.random() * 2 + 0.5;
        this.speedX = (Math.random() - 0.5) * 0.5;
        this.speedY = (Math.random() - 0.5) * 0.5;
        this.opacity = Math.random() * 0.8 + 0.2;
        this.twinkleSpeed = Math.random() * 0.02 + 0.01;
        this.opacityDirection = Math.random() > 0.5 ? 1 : -1;
        
        this.element = document.createElement('div');
        this.element.style.position = 'absolute';
        this.element.style.width = this.size + 'px';
        this.element.style.height = this.size + 'px';
        this.element.style.backgroundColor = '#FFFFFF';
        this.element.style.borderRadius = '50%';
        this.element.style.pointerEvents = 'none';
        this.element.style.zIndex = '1';
        
        this.updatePosition();
        this.updateOpacity();
        
        container.appendChild(this.element);
    }
    
    updatePosition() {
        this.x += this.speedX;
        this.y += this.speedY;
        
        // 边界检查
        if (this.x < 0) {
            this.x = this.container.clientWidth;
        } else if (this.x > this.container.clientWidth) {
            this.x = 0;
        }
        
        if (this.y < 0) {
            this.y = this.container.clientHeight;
        } else if (this.y > this.container.clientHeight) {
            this.y = 0;
        }
        
        this.element.style.left = this.x + 'px';
        this.element.style.top = this.y + 'px';
    }
    
    updateOpacity() {
        this.opacity += this.twinkleSpeed * this.opacityDirection;
        
        if (this.opacity > 0.8) {
            this.opacityDirection = -1;
        } else if (this.opacity < 0.2) {
            this.opacityDirection = 1;
        }
        
        this.element.style.opacity = this.opacity;
    }
    
    update() {
        this.updatePosition();
        this.updateOpacity();
    }
}

class ParticleSystem {
    constructor(container, maxParticles = 200) {
        this.container = container;
        this.maxParticles = maxParticles;
        this.particles = [];
        
        this.init();
        this.animate();
    }
    
    init() {
        for (let i = 0; i < this.maxParticles; i++) {
            this.particles.push(new Particle(this.container));
        }
    }
    
    animate() {
        for (let particle of this.particles) {
            particle.update();
        }
        
        requestAnimationFrame(() => this.animate());
    }
}

// 初始化粒子系统
window.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('particles-container');
    if (container) {
        new ParticleSystem(container, 200);
    }
});