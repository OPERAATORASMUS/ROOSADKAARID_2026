import {
  CanvasTexture, LinearFilter, Mesh, OrthographicCamera,
  PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector4, WebGLRenderer,
} from 'three';
import vertexShader from './shaders/fabric.vert?raw';
import fragmentShader from './shaders/fabric.frag?raw';

type Point = { x: number; y: number };

export class FabricArtwork {
  readonly entrance = { value: 1 };
  private readonly inkCanvas = document.createElement('canvas');
  private readonly ink = this.inkCanvas.getContext('2d')!;
  private readonly cutsCanvas = document.createElement('canvas');
  private readonly cuts = this.cutsCanvas.getContext('2d')!;
  private readonly pointer = new Vector2(0.5, 0.5);
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly inkTexture = new CanvasTexture(this.inkCanvas);
  private readonly cutsTexture = new CanvasTexture(this.cutsCanvas);
  private readonly geometry = new PlaneGeometry(2, 2);
  private readonly time = { value: 0 };
  private readonly motion = { value: 1 };
  private readonly printStrength = { value: 1 };
  private readonly themeGlitch = { value: 0 };
  private readonly themeBounds = { value: new Vector4() };
  private readonly resolution = { value: new Vector2(1, 1) };
  private readonly material: ShaderMaterial;
  private readonly resizeObserver: ResizeObserver;
  private readonly intersectionObserver: IntersectionObserver;
  private renderer: WebGLRenderer | null = null;
  private fallback: HTMLCanvasElement | null = null;
  private width = 1;
  private height = 1;
  private frame = 0;
  private lastFrame = 0;
  private enabled = true;
  private visible = true;
  private previous: Point | null = null;
  private previousTime = 0;
  private readonly lowPower = matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency <= 4;

  constructor(private readonly host: HTMLElement, private readonly titleLines: readonly string[], private readonly theme: string) {
    this.inkTexture.minFilter = this.inkTexture.magFilter = LinearFilter;
    this.cutsTexture.minFilter = this.cutsTexture.magFilter = LinearFilter;
    this.inkTexture.generateMipmaps = this.cutsTexture.generateMipmaps = false;
    this.material = new ShaderMaterial({
      vertexShader, fragmentShader,
      uniforms: {
        uInk: { value: this.inkTexture },
        uCuts: { value: this.cutsTexture },
        uResolution: this.resolution,
        uPointer: { value: this.pointer },
        uTime: this.time,
        uMotion: this.motion,
        uPrintStrength: this.printStrength,
        uThemeGlitch: this.themeGlitch,
        uThemeBounds: this.themeBounds,
        uEntrance: this.entrance,
      },
      depthTest: false,
      depthWrite: false,
    });
    this.scene.add(new Mesh(this.geometry, this.material));

    try {
      this.renderer = new WebGLRenderer({
        antialias: false,
        alpha: false,
        preserveDrawingBuffer: true,
        powerPreference: this.lowPower ? 'low-power' : 'high-performance',
      });
      this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, this.lowPower ? 1 : 1.5));
      this.renderer.domElement.dataset.renderer = 'webgl';
      this.renderer.domElement.dataset.quality = this.lowPower ? 'light' : 'full';
      this.host.append(this.renderer.domElement);
      this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    } catch {
      this.createFallback();
    }

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.host);
    this.intersectionObserver = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      this.updateLoop();
    });
    this.intersectionObserver.observe(this.host);
    this.host.closest('.hero')?.addEventListener('pointermove', this.onPointer);
    this.host.closest('.hero')?.addEventListener('pointerleave', this.onPointerLeave);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.resize();
  }

  private createFallback() {
    this.fallback = document.createElement('canvas');
    this.fallback.dataset.renderer = '2d';
    this.host.replaceChildren(this.fallback);
    this.host.dataset.fallback = 'true';
  }

  private onContextLost = (event: Event) => {
    event.preventDefault();
    cancelAnimationFrame(this.frame);
    this.renderer?.dispose();
    this.renderer = null;
    this.createFallback();
    this.drawFallback();
  };

  resize() {
    const bounds = this.host.getBoundingClientRect();
    this.width = Math.max(1, bounds.width);
    this.height = Math.max(1, bounds.height);
    this.resolution.value.set(this.width, this.height);
    this.renderer?.setSize(this.width, this.height);
    const ratio = Math.min(2, 3072 / this.width);
    this.inkCanvas.width = Math.round(this.width * ratio);
    this.inkCanvas.height = Math.round(this.height * ratio);
    this.ink.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.drawInk();
    this.cutsCanvas.width = Math.min(960, Math.round(this.width));
    this.cutsCanvas.height = Math.round(this.cutsCanvas.width * this.height / this.width);
    this.clearCuts();
    this.inkTexture.needsUpdate = true;
    this.draw();
  }

  private drawInk() {
    const mobile = this.width <= 760;
    const compact = this.width <= 1100;
    const bounds = this.host.getBoundingClientRect();
    const actions = this.host.closest('.hero')?.querySelector('.hero-actions')?.getBoundingClientRect();
    const top = mobile ? Math.max(144, this.height * 0.20) : Math.max(157, this.height * 0.215);
    const bottom = Math.min(this.height * 0.78, (actions?.top ?? bounds.bottom - 170) - bounds.top - 27);
    const space = Math.max(160, bottom - top);
    const x = mobile ? this.width * 0.045 : this.width * 0.035;
    const lineWidth = this.width * (mobile ? 0.91 : compact ? 0.72 : 0.75);
    this.ink.clearRect(0, 0, this.width, this.height);
    this.paintText(this.titleLines[0], x, top, lineWidth, space * 0.35, '#f2e9ed');
    this.paintText(this.titleLines[1], mobile ? x + 7 : x + this.width * 0.06, top + space * 0.39, lineWidth * 0.97, space * 0.37, '#f2e9ed');
    this.paintText(this.titleLines[2], x + (mobile ? 3 : 6), top + space * 0.81, this.width * (mobile ? 0.40 : 0.23), space * 0.19, '#ff37a6');
    const theme = this.paintText(this.theme, this.width * (mobile ? 0.53 : 0.35), top + space * 0.81, this.width * (mobile ? 0.42 : 0.30), space * 0.19, '#ff37a6');
    this.themeBounds.value.set(
      (theme.x - 4) / this.width,
      1 - (theme.y + theme.height + 4) / this.height,
      (theme.x + theme.width + 4) / this.width,
      1 - (theme.y - 4) / this.height,
    );
  }

  private paintText(text: string, x: number, top: number, width: number, height: number, color: string) {
    this.ink.font = '400 100px "Redaction", Georgia, serif';
    const reference = this.ink.measureText(text);
    const fontSize = Math.min(width / reference.width, height / (reference.actualBoundingBoxAscent + reference.actualBoundingBoxDescent)) * 100;
    this.ink.font = `400 ${fontSize}px "Redaction", Georgia, serif`;
    this.ink.textBaseline = 'alphabetic';
    this.ink.fillStyle = color;
    const metrics = this.ink.measureText(text);
    this.ink.fillText(text, x, top + metrics.actualBoundingBoxAscent);
    return { x, y: top, width: metrics.width, height: metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent };
  }

  private drawFallback(showInk = true) {
    if (!this.fallback) return;
    this.fallback.width = this.width;
    this.fallback.height = this.height;
    const context = this.fallback.getContext('2d')!;
    context.fillStyle = '#100d12';
    context.fillRect(0, 0, this.width, this.height);
    context.lineWidth = 1;
    for (let y = this.height * 0.13; y < this.height * 0.86; y += 3) {
      context.strokeStyle = `rgba(255, 40, 151, ${0.14 + 0.25 * (0.5 + Math.sin(y * 0.025) * 0.5)})`;
      context.beginPath();
      for (let x = 0; x <= this.width; x += 6) {
        const dy = Math.sin(x / this.width * 8 + y * 0.004) * this.height * 0.055;
        if (x === 0) context.moveTo(x, y + dy);
        else context.lineTo(x, y + dy);
      }
      context.stroke();
    }
    context.strokeStyle = '#ff773f';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(0, this.height * 0.81);
    context.lineTo(this.width, this.height * 0.30);
    context.stroke();
    if (showInk) context.drawImage(this.inkCanvas, 0, 0, this.width, this.height);
  }

  snapshotFabric(): string | null {
    const canvas = document.createElement('canvas');
    canvas.width = Math.min(1280, Math.round(this.width));
    canvas.height = Math.round(canvas.width * this.height / this.width);
    const context = canvas.getContext('2d');
    if (!context) return null;

    // Reuse the exact cloth without its printed title; checkout needs no second live renderer.
    try {
      this.printStrength.value = 0;
      if (this.renderer) this.draw();
      else this.drawFallback(false);
      const source = this.renderer?.domElement ?? this.fallback;
      if (!source) return null;
      context.drawImage(source, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/webp', 0.86);
    } catch {
      return null;
    } finally {
      this.printStrength.value = 1;
      this.draw();
    }
  }

  private clearCuts() {
    this.cuts.fillStyle = '#000000';
    this.cuts.fillRect(0, 0, this.cutsCanvas.width, this.cutsCanvas.height);
    this.cutsTexture.needsUpdate = true;
    this.previous = null;
  }

  private onPointer: EventListener = (event) => {
    if (!this.enabled || !this.visible || !this.renderer) return;
    const pointer = event as PointerEvent;
    if ((pointer.target as Element).closest('a, button, label, input')) {
      this.previous = null;
      return;
    }
    const bounds = this.host.getBoundingClientRect();
    const point = { x: (pointer.clientX - bounds.left) / this.width, y: (pointer.clientY - bounds.top) / this.height };
    this.pointer.set(point.x, 1 - point.y);
    const now = performance.now();
    const previous = now - this.previousTime < 130 ? this.previous : null;
    if (previous) {
      this.cuts.strokeStyle = '#ffffff';
      this.cuts.lineWidth = Math.max(12, this.cutsCanvas.width * 0.022);
      this.cuts.lineCap = 'butt';
      this.cuts.lineJoin = 'bevel';
      this.cuts.beginPath();
      this.cuts.moveTo(previous.x * this.cutsCanvas.width, previous.y * this.cutsCanvas.height);
      this.cuts.lineTo(point.x * this.cutsCanvas.width, point.y * this.cutsCanvas.height);
      this.cuts.stroke();
      this.cutsTexture.needsUpdate = true;
    }
    this.previous = point;
    this.previousTime = now;
  };

  private onPointerLeave = () => { this.previous = null; };
  private onVisibility = () => this.updateLoop();

  setEffects(enabled: boolean) {
    this.enabled = enabled;
    this.motion.value = enabled ? 1 : 0;
    this.clearCuts();
    this.updateLoop();
    this.draw();
  }

  setThemeGlitch(active: boolean) {
    this.themeGlitch.value = active ? 1 : 0;
    this.draw();
  }

  draw() {
    if (this.renderer) this.renderer.render(this.scene, this.camera);
    else this.drawFallback();
  }

  private updateLoop() {
    cancelAnimationFrame(this.frame);
    this.lastFrame = 0;
    if (this.enabled && this.visible && !document.hidden && this.renderer) {
      this.frame = requestAnimationFrame(this.animate);
    }
  }

  private animate = (now: number) => {
    this.frame = requestAnimationFrame(this.animate);
    const elapsed = now - this.lastFrame;
    if (this.lastFrame && elapsed < (this.lowPower ? 32 : 16)) return;
    this.time.value += Math.min(elapsed / 1000, 0.05);
    this.lastFrame = now;
    this.cuts.fillStyle = 'rgba(0, 0, 0, 0.045)';
    this.cuts.fillRect(0, 0, this.cutsCanvas.width, this.cutsCanvas.height);
    this.cutsTexture.needsUpdate = true;
    this.draw();
  };

  destroy() {
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    this.intersectionObserver.disconnect();
    this.host.closest('.hero')?.removeEventListener('pointermove', this.onPointer);
    this.host.closest('.hero')?.removeEventListener('pointerleave', this.onPointerLeave);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.renderer?.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.inkTexture.dispose();
    this.cutsTexture.dispose();
    this.material.dispose();
    this.geometry.dispose();
    this.renderer?.dispose();
  }
}
